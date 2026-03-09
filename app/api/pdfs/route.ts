import { NextRequest, NextResponse } from "next/server";
import { getAllPdfs, createPdf } from "@/lib/pdfStore";
import { verifyAdminFromCookies } from "@/lib/adminAuth";
import { uploadPdfToImageKit } from "@/lib/imagekit";

export const dynamic = "force-dynamic";

export async function GET() {
  const items = getAllPdfs();
  return NextResponse.json(items);
}

export async function POST(request: NextRequest) {
  if (!(await verifyAdminFromCookies())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const title = (formData.get("title") ?? "") as string;
  const description = (formData.get("description") ?? "") as string;
  const priceValue = formData.get("price");
  const file = formData.get("file");

  if (!title || !file || !(file instanceof File)) {
    return NextResponse.json(
      { message: "Title and PDF file are required" },
      { status: 400 }
    );
  }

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

  const price =
    typeof priceValue === "string" && priceValue.trim().length > 0
      ? Number(priceValue)
      : 0;

  const created = createPdf({
    title,
    description,
    price: Number.isFinite(price) ? price : 0,
    fileName: uploaded.fileName,
    originalName: file.name,
    imagekitFileId: uploaded.fileId,
    fileUrl: uploaded.url,
  });

  return NextResponse.json(created, { status: 201 });
}
