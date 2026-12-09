import { NextResponse } from "next/server";

export const runtime = "nodejs";

// Intentionally fail closed until the payment RPCs, order schema and provider
// verification flow have been migrated and tested against the live database.
export async function POST() {
  return NextResponse.json(
    { error: "Paid checkout is temporarily unavailable while secure order processing is being completed." },
    { status: 503 }
  );
}
