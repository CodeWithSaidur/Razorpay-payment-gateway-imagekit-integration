"use client";

import { useMemo, useState } from "react";

type PdfCheckoutButtonProps = {
  pdfId: string;
  title: string;
  price: number;
  paidLabel?: string;
  freeLabel?: string;
  showPriceInPaidLabel?: boolean;
  containerClassName?: string;
  className?: string;
  freeClassName?: string;
  errorClassName?: string;
};

type CreateOrderResponse = {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string;
  title: string;
};

type VerifyPaymentResponse = {
  success: boolean;
  downloadUrl?: string;
};

type RazorpayHandlerResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayHandlerResponse) => void | Promise<void>;
  modal?: {
    ondismiss?: () => void;
  };
  theme?: {
    color?: string;
  };
};

type RazorpayInstance = {
  open: () => void;
  on: (event: "payment.failed", callback: () => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

let checkoutScriptPromise: Promise<void> | null = null;

function loadCheckoutScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Razorpay checkout is only available in browser"));
  }

  if (window.Razorpay) {
    return Promise.resolve();
  }

  if (checkoutScriptPromise) {
    return checkoutScriptPromise;
  }

  checkoutScriptPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error("Failed to load Razorpay checkout script"));
    document.body.appendChild(script);
  });

  return checkoutScriptPromise;
}

function triggerDownload(url: string) {
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export default function PdfCheckoutButton(props: PdfCheckoutButtonProps) {
  const {
    pdfId,
    title,
    price,
    paidLabel = "Buy Now",
    freeLabel = "Download",
    showPriceInPaidLabel = true,
    containerClassName = "flex flex-col items-end gap-1",
    className,
    freeClassName,
    errorClassName = "text-[11px] text-red-600",
  } = props;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formattedPrice = useMemo(() => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(price);
  }, [price]);

  const handlePaidCheckout = async () => {
    setBusy(true);
    setError(null);

    try {
      const orderRes = await fetch("/api/payments/razorpay/order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ pdfId }),
      });

      const orderBody = (await orderRes.json().catch(() => ({}))) as {
        message?: string;
      } & Partial<CreateOrderResponse>;

      if (!orderRes.ok) {
        throw new Error(orderBody.message ?? "Failed to create payment order");
      }

      if (
        !orderBody.orderId ||
        !orderBody.amount ||
        !orderBody.currency ||
        !orderBody.keyId
      ) {
        throw new Error("Payment order response is incomplete");
      }

      await loadCheckoutScript();
      if (!window.Razorpay) {
        throw new Error("Razorpay checkout is unavailable");
      }

      const instance = new window.Razorpay({
        key: orderBody.keyId,
        amount: orderBody.amount,
        currency: orderBody.currency,
        name: "IntPay",
        description: `Purchase ${title}`,
        order_id: orderBody.orderId,
        modal: {
          ondismiss: () => setBusy(false),
        },
        theme: {
          color: "#18181b",
        },
        handler: async (response) => {
          try {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                pdfId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyBody = (await verifyRes.json().catch(() => ({}))) as {
              message?: string;
            } & Partial<VerifyPaymentResponse>;

            if (!verifyRes.ok || !verifyBody.success) {
              throw new Error(verifyBody.message ?? "Payment verification failed");
            }

            const downloadUrl = verifyBody.downloadUrl ?? `/api/pdfs/${pdfId}/download`;
            setBusy(false);
            triggerDownload(downloadUrl);
          } catch (verifyError) {
            setError(
              verifyError instanceof Error
                ? verifyError.message
                : "Payment verification failed"
            );
            setBusy(false);
          }
        },
      });

      instance.on("payment.failed", () => {
        setError("Payment failed. Please try again.");
        setBusy(false);
      });

      instance.open();
    } catch (checkoutError) {
      setError(
        checkoutError instanceof Error
          ? checkoutError.message
          : "Unable to start checkout"
      );
      setBusy(false);
    }
  };

  if (price <= 0) {
    return (
      <a
        href={`/api/pdfs/${pdfId}/download`}
        className={
          freeClassName ??
          "inline-flex items-center justify-center rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800"
        }
      >
        {freeLabel}
      </a>
    );
  }

  const paidButtonText = busy
    ? "Starting payment..."
    : showPriceInPaidLabel
      ? `${paidLabel} (${formattedPrice})`
      : paidLabel;

  return (
    <div className={containerClassName}>
      <button
        type="button"
        disabled={busy}
        onClick={handlePaidCheckout}
        className={
          className ??
          "inline-flex items-center justify-center rounded-full bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60"
        }
      >
        {paidButtonText}
      </button>
      {error && <p className={errorClassName}>{error}</p>}
    </div>
  );
}
