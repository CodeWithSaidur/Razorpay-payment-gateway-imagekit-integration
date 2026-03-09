import { NextRequest, NextResponse } from "next/server";
import { getPdfById } from "@/lib/pdfStore";
import {
  createRazorpayOrder,
  getRazorpayCurrency,
  getRazorpayKeyId,
} from "@/lib/razorpay";

export const dynamic = "force-dynamic";

type CreateOrderRequestBody = {
  pdfId?: string;
};

function buildReceipt(pdfId: string): string {
  const compactId = pdfId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10);
  const ts = Date.now().toString(36);
  return `pdf_${compactId}_${ts}`.slice(0, 40);
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as CreateOrderRequestBody;
  const pdfId = typeof body.pdfId === "string" ? body.pdfId.trim() : "";

  if (!pdfId) {
    return NextResponse.json({ message: "pdfId is required" }, { status: 400 });
  }

  const pdf = getPdfById(pdfId);
  if (!pdf) {
    return NextResponse.json({ message: "PDF not found" }, { status: 404 });
  }

  if (!pdf.price || pdf.price <= 0) {
    return NextResponse.json(
      { message: "This PDF is free and does not require payment" },
      { status: 400 }
    );
  }

  const amountInMinorUnit = Math.round(pdf.price * 100);
  if (amountInMinorUnit <= 0) {
    return NextResponse.json(
      { message: "Invalid PDF price configured" },
      { status: 400 }
    );
  }

  try {
    const order = await createRazorpayOrder({
      amountInMinorUnit,
      currency: getRazorpayCurrency(),
      receipt: buildReceipt(pdf.id),
      notes: {
        pdfId: pdf.id,
        title: pdf.title,
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: getRazorpayKeyId(),
      title: pdf.title,
    });
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Failed to create Razorpay order",
      },
      { status: 500 }
    );
  }
}
