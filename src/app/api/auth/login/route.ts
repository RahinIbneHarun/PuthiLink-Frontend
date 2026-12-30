import { NextRequest, NextResponse } from "next/server";
import { forwardAuthRequest } from "@/lib/auth/backend-proxy";
import { demoAuthUser, demoSessionCookie, hasValidDemoCredentials } from "@/lib/demo-auth";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
    return NextResponse.json({ message: "Email and password are required." }, { status: 400 });
  }

  const response = await forwardAuthRequest("login", {
    email: body.email,
    password: body.password,
  });
  const data = await response.clone().json().catch(() => ({}));

  if (!response.ok) {
    if (hasValidDemoCredentials(body.email, body.password)) {
      const demoResponse = NextResponse.json({ authenticated: true, user: demoAuthUser });
      demoResponse.cookies.set(demoSessionCookie);
      return demoResponse;
    }
    return response;
  }

  if (typeof data.access_token !== "string") {
    return NextResponse.json({ message: "Login service returned no access token." }, { status: 502 });
  }

  const authResponse = NextResponse.json({ message: data.message ?? "Login successful" });
  authResponse.cookies.set("auth_server_access_token", data.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
  return authResponse;
}
