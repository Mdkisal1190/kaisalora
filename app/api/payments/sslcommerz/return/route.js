import { NextResponse } from "next/server";

export async function GET(request) {
  // A provider return is not proof of payment. The dashboard reads the database.
  return NextResponse.redirect(new URL("/dashboard?payment=processing", request.url), { status: 303 });
}
