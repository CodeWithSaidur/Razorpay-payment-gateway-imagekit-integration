import crypto from "crypto";

const RAZORPAY_API_BASE_URL = "https://api.razorpay.com/v1";

type RazorpayOrder = {
  id: string;
  amount: number;
  currency: string;
  status: string;
  notes?: Record<string, string>;
};

type RazorpayPayment = {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  captured: boolean;
};

function getRazorpayConfig() {
  const keyId =
    process.env.RAZORPAY_TEST_API_KEY ??
    process.env.Razorpay_Test_API_Key ??
    process.env.RAZORPAY_KEY_ID ??
    process.env.RAZERPAY_KEY_ID ??
    process.env.REZERPAY_KEY_ID ??
    process.env.Rezerpay_KeyId ??
    process.env.Razorpay_KeyId;
  const keySecret =
    process.env.RAZORPAY_TEST_KEY_SECRET ??
    process.env.Razorpay_Test_Key_Secret ??
    process.env.RAZORPAY_KEY_SECRET ??
    process.env.RAZERPAY_KEY_SECRET ??
    process.env.REZERPAY_KEY_SECRET ??
    process.env.Rezerpay_KeySecret ??
    process.env.Razorpay_KeySecret;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay key id/secret are not configured in environment");
  }

  return {
    keyId: keyId.trim(),
    keySecret: keySecret.trim(),
  };
}

function getAuthHeaderValue() {
  const { keyId, keySecret } = getRazorpayConfig();
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

async function razorpayRequest<T>(
  endpoint: string,
  init: RequestInit
): Promise<T> {
  const res = await fetch(`${RAZORPAY_API_BASE_URL}${endpoint}`, {
    ...init,
    headers: {
      Authorization: getAuthHeaderValue(),
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Razorpay request failed (${res.status}): ${body}`);
  }

  return (await res.json()) as T;
}

export function getRazorpayKeyId(): string {
  return getRazorpayConfig().keyId;
}

export function getRazorpayCurrency(): string {
  return (process.env.RAZORPAY_CURRENCY ?? "INR").toUpperCase();
}

export async function createRazorpayOrder(input: {
  amountInMinorUnit: number;
  receipt: string;
  currency?: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> {
  return razorpayRequest<RazorpayOrder>("/orders", {
    method: "POST",
    body: JSON.stringify({
      amount: input.amountInMinorUnit,
      currency: (input.currency ?? getRazorpayCurrency()).toUpperCase(),
      receipt: input.receipt,
      notes: input.notes ?? {},
    }),
  });
}

export async function getRazorpayOrder(orderId: string): Promise<RazorpayOrder> {
  return razorpayRequest<RazorpayOrder>(`/orders/${encodeURIComponent(orderId)}`, {
    method: "GET",
  });
}

export async function getRazorpayPayment(
  paymentId: string
): Promise<RazorpayPayment> {
  return razorpayRequest<RazorpayPayment>(
    `/payments/${encodeURIComponent(paymentId)}`,
    { method: "GET" }
  );
}

export function verifyRazorpaySignature(input: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const { keySecret } = getRazorpayConfig();
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${input.orderId}|${input.paymentId}`)
    .digest("hex");

  const expectedBuffer = Buffer.from(expected);
  const signatureBuffer = Buffer.from(input.signature);
  if (expectedBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
}
