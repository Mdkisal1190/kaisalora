import { NextResponse } from "next/server";

export async function GET(request) {
  return NextResponse.redirect(new URL("/dashboard?payment=failed", request.url), { status: 303 });
}
