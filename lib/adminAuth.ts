import crypto from "crypto";
import { cookies } from "next/headers";

const TOKEN_COOKIE_NAME = "admin_token";

function getSecret() {
  const username = process.env.ADMIN_USERNAME ?? "";
  const password = process.env.ADMIN_PASSWORD ?? "";
  const secret = process.env.ADMIN_TOKEN_SECRET ?? "";

  if (!username || !password || !secret) {
    throw new Error("Admin credentials are not configured in environment");
  }

  return username + ":" + password + ":" + secret;
}

function computeToken(): string {
  const base = getSecret();
  return crypto.createHash("sha256").update(base).digest("hex");
}

export function createAdminToken(): string {
  return computeToken();
}

export async function verifyAdminFromCookies(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_COOKIE_NAME)?.value;
  if (!token) return false;
  return token === computeToken();
}

export async function clearAdminCookie() {
  const cookieStore = await cookies();
  cookieStore.set(TOKEN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function setAdminCookie() {
  const token = computeToken();
  const cookieStore = await cookies();
  cookieStore.set(TOKEN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24, // 1 day
  });
}
