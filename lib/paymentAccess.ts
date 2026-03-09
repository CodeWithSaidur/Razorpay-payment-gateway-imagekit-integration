import { cookies } from "next/headers";

const PAID_PDFS_COOKIE_NAME = "paid_pdfs";
const PAID_PDFS_COOKIE_MAX_AGE = 60 * 60 * 24 * 30; // 30 days
const MAX_TRACKED_PDFS = 100;

function parsePaidPdfIds(rawValue: string | undefined): string[] {
  if (!rawValue) return [];

  return rawValue
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export async function hasPaidAccessToPdf(pdfId: string): Promise<boolean> {
  const cookieStore = await cookies();
  const rawValue = cookieStore.get(PAID_PDFS_COOKIE_NAME)?.value;
  const paidIds = parsePaidPdfIds(rawValue);
  return paidIds.includes(pdfId);
}

export async function grantPaidAccessToPdf(pdfId: string): Promise<void> {
  const cookieStore = await cookies();
  const rawValue = cookieStore.get(PAID_PDFS_COOKIE_NAME)?.value;
  const paidIds = parsePaidPdfIds(rawValue);

  if (!paidIds.includes(pdfId)) {
    paidIds.unshift(pdfId);
  }

  const compactIds = paidIds.slice(0, MAX_TRACKED_PDFS);

  cookieStore.set(PAID_PDFS_COOKIE_NAME, compactIds.join(","), {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: PAID_PDFS_COOKIE_MAX_AGE,
  });
}
