import { NextResponse } from "next/server";

const backendUrl = (
  process.env.API_BASE_URL ||
  process.env.API_PROXY_TARGET ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:5001"
).replace(/\/$/, "");

export async function forwardAuthRequest(path: string, body: unknown) {
  try {
    const response = await fetch(`${backendUrl}/auth/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const responseText = await response.text();
    let data: unknown = {};
    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      data = {
        message: `Backend returned ${response.status} ${response.statusText || "an unreadable response"}.`,
      };
    }
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: "The authentication service is unavailable. Please try again." },
      { status: 503 },
    );
  }
}
