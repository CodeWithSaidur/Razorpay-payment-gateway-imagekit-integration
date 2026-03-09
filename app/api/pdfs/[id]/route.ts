import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { getPdfById, updatePdf, deletePdf } from "@/lib/pdfStore";
import { verifyAdminFromCookies } from "@/lib/adminAuth";
import { deleteFromImageKit, uploadPdfToImageKit } from "@/lib/imagekit";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params;
  const pdf = getPdfById(id);
  if (!pdf) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }
  return NextResponse.json(pdf);
}

export async function PUT(request: NextRequest, { params }: RouteContext) {
  const { id } = await params;

  if (!(await verifyAdminFromCookies())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const existing = getPdfById(id);
  if (!existing) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  const formData = await request.formData();
  const title = formData.get("title") as string | null;
  const description = formData.get("description") as string | null;
  const priceValue = formData.get("price") as string | null;
  const file = formData.get("file");

  let price: number | undefined;
  if (priceValue !== null && priceValue !== undefined && priceValue !== "") {
    const parsed = Number(priceValue);
    if (Number.isFinite(parsed)) {
      price = parsed;
    }
  }

  if (file && file instanceof File) {
    if (file.type !== "application/pdf") {
      return NextResponse.json(
        { message: "Only PDF files are allowed" },
        { status: 400 }
      );
    }

    const safeName = file.name.replace(/\s+/g, "_");
    const uploaded = await uploadPdfToImageKit({
      file,
      fileName: safeName,
      folder: "/intpay/pdfs",
    });

    if (existing.imagekitFileId) {
      try {
        await deleteFromImageKit(existing.imagekitFileId);
      } catch {
        // ignore old file delete failures; metadata will still point to the new file
      }
    } else {
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      const oldFilePath = path.join(uploadsDir, existing.fileName);
      try {
        await fs.unlink(oldFilePath);
      } catch {
        // ignore missing local file
      }
    }

    const updated = updatePdf(id, {
      title: title ?? undefined,
      description: description ?? undefined,
      price,
      fileName: uploaded.fileName,
      originalName: file.name,
      imagekitFileId: uploaded.fileId,
      fileUrl: uploaded.url,
    });

    if (!updated) {
      return NextResponse.json({ message: "Not found" }, { status: 404 });
    }

    return NextResponse.json(updated);
  }

  const updated = updatePdf(id, {
    title: title ?? undefined,
    description: description ?? undefined,
    price,
  });

  if (!updated) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const { id } = await params;

  if (!(await verifyAdminFromCookies())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const existing = getPdfById(id);
  if (!existing) {
    return NextResponse.json({ message: "Not found" }, { status: 404 });
  }

  if (existing.imagekitFileId) {
    try {
      await deleteFromImageKit(existing.imagekitFileId);
    } catch {
      // ignore remote delete failures
    }
  } else {
    const uploadsDir = path.join(process.cwd(), "public", "uploads");
    const filePath = path.join(uploadsDir, existing.fileName);
    try {
      await fs.unlink(filePath);
    } catch {
      // ignore missing local file
    }
  }

  deletePdf(id);

  return NextResponse.json({ success: true });
}
