import { NextRequest } from "next/server";
import { forwardAuthRequest } from "@/lib/auth/backend-proxy";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== "string") {
    return Response.json({ message: "Email is required." }, { status: 400 });
  }
  return forwardAuthRequest("forgot-password", { email: body.email });
}
