import { NextRequest } from "next/server";
import { forwardAuthRequest } from "@/lib/auth/backend-proxy";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.token !== "string" || typeof body.password !== "string") {
    return Response.json({ message: "Token and new password are required." }, { status: 400 });
  }
  return forwardAuthRequest("reset-password", { token: body.token, password: body.password });
}
