import { NextRequest, NextResponse } from "next/server";
import { createAdminToken } from "@/lib/adminAuth";

const TOKEN_COOKIE_NAME = "admin_token";

export async function POST(request: NextRequest) {
  const { username, password } = (await request.json()) as {
    username?: string;
    password?: string;
  };

  const envUser = process.env.ADMIN_USERNAME;
  const envPass = process.env.ADMIN_PASSWORD;

  if (!envUser || !envPass) {
    return NextResponse.json(
      { message: "Admin credentials are not configured" },
      { status: 500 }
    );
  }

  if (username !== envUser || password !== envPass) {
    return NextResponse.json({ message: "Invalid credentials" }, { status: 401 });
  }

  const token = createAdminToken();

  const response = NextResponse.json({ success: true });
  response.cookies.set(TOKEN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24, // 1 day
  });

  return response;
}

