import { NextRequest } from "next/server";
import { forwardAuthRequest } from "@/lib/auth/backend-proxy";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.token !== "string") {
    return Response.json({ message: "Verification token is required." }, { status: 400 });
  }
  return forwardAuthRequest("verify-email", { token: body.token });
}
