import { NextResponse } from "next/server";
import { verifyAdminFromCookies } from "@/lib/adminAuth";

export async function GET() {
  const ok = await verifyAdminFromCookies();
  if (!ok) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true });
}
