import { NextRequest, NextResponse } from "next/server";
import { getPdfById } from "@/lib/pdfStore";
import { grantPaidAccessToPdf } from "@/lib/paymentAccess";
import {
  getRazorpayOrder,
  getRazorpayPayment,
  verifyRazorpaySignature,
} from "@/lib/razorpay";

export const dynamic = "force-dynamic";

type VerifyPaymentRequestBody = {
  pdfId?: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
};

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as VerifyPaymentRequestBody;
  const pdfId = typeof body.pdfId === "string" ? body.pdfId.trim() : "";
  const orderId =
    typeof body.razorpay_order_id === "string"
      ? body.razorpay_order_id.trim()
      : "";
  const paymentId =
    typeof body.razorpay_payment_id === "string"
      ? body.razorpay_payment_id.trim()
      : "";
  const signature =
    typeof body.razorpay_signature === "string"
      ? body.razorpay_signature.trim()
      : "";

  if (!pdfId || !orderId || !paymentId || !signature) {
    return NextResponse.json(
      { message: "pdfId, order id, payment id and signature are required" },
      { status: 400 }
    );
  }

  const pdf = getPdfById(pdfId);
  if (!pdf) {
    return NextResponse.json({ message: "PDF not found" }, { status: 404 });
  }

  if (!pdf.price || pdf.price <= 0) {
    await grantPaidAccessToPdf(pdf.id);
    return NextResponse.json({
      success: true,
      downloadUrl: `/api/pdfs/${pdf.id}/download`,
    });
  }

  const signatureValid = verifyRazorpaySignature({
    orderId,
    paymentId,
    signature,
  });

  if (!signatureValid) {
    return NextResponse.json(
      { message: "Invalid payment signature" },
      { status: 401 }
    );
  }

  try {
    const [order, payment] = await Promise.all([
      getRazorpayOrder(orderId),
      getRazorpayPayment(paymentId),
    ]);

    const expectedAmountInMinorUnit = Math.round(pdf.price * 100);

    if (order.amount !== expectedAmountInMinorUnit) {
      return NextResponse.json(
        { message: "Order amount does not match PDF price" },
        { status: 400 }
      );
    }

    if (payment.order_id !== orderId) {
      return NextResponse.json(
        { message: "Payment is not linked to the expected order" },
        { status: 400 }
      );
    }

    if (payment.amount !== expectedAmountInMinorUnit) {
      return NextResponse.json(
        { message: "Payment amount mismatch" },
        { status: 400 }
      );
    }

    const status = payment.status.toLowerCase();
    if (!(payment.captured || status === "authorized" || status === "captured")) {
      return NextResponse.json(
        { message: "Payment is not captured/authorized" },
        { status: 400 }
      );
    }

    await grantPaidAccessToPdf(pdf.id);

    return NextResponse.json({
      success: true,
      downloadUrl: `/api/pdfs/${pdf.id}/download`,
    });
  } catch (error) {
    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Failed to verify payment",
      },
      { status: 500 }
    );
  }
}
