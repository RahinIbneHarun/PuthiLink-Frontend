import { NextRequest } from "next/server";
import { forwardAuthRequest } from "@/lib/auth/backend-proxy";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.email !== "string" || typeof body.password !== "string") {
    return Response.json({ message: "Email and password are required." }, { status: 400 });
  }

  if (typeof body.firstName !== "string" || typeof body.lastName !== "string") {
    return Response.json({ message: "First name and last name are required." }, { status: 400 });
  }

  return forwardAuthRequest("register", {
    firstName: body.firstName.trim(),
    lastName: body.lastName.trim(),
    email: body.email,
    password: body.password,
  });
}
