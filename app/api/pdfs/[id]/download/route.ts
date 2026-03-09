import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";
import { getPdfById } from "@/lib/pdfStore";
import { hasPaidAccessToPdf } from "@/lib/paymentAccess";
import { verifyAdminFromCookies } from "@/lib/adminAuth";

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

  if (pdf.price > 0) {
    const [hasPaidAccess, isAdmin] = await Promise.all([
      hasPaidAccessToPdf(pdf.id),
      verifyAdminFromCookies(),
    ]);

    if (!hasPaidAccess && !isAdmin) {
      return NextResponse.json(
        { message: "Payment required for this PDF", paymentRequired: true },
        { status: 402 }
      );
    }
  }

  if (pdf.fileUrl) {
    try {
      const upstream = await fetch(pdf.fileUrl);
      if (!upstream.ok) {
        return NextResponse.json({ message: "File not found" }, { status: 404 });
      }

      const buffer = Buffer.from(await upstream.arrayBuffer());
      const contentType =
        upstream.headers.get("content-type") ?? "application/pdf";

      return new NextResponse(buffer, {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Disposition": `attachment; filename="${encodeURIComponent(
            pdf.originalName
          )}"`,
        },
      });
    } catch {
      return NextResponse.json(
        { message: "Failed to download file from storage" },
        { status: 502 }
      );
    }
  }

  const filePath = path.join(process.cwd(), "public", "uploads", pdf.fileName);

  try {
    const buffer = await fs.readFile(filePath);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(
          pdf.originalName
        )}"`,
      },
    });
  } catch {
    return NextResponse.json({ message: "File not found" }, { status: 404 });
  }
}
