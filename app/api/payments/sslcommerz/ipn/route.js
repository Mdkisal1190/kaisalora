import { NextResponse } from "next/server";

// Fail closed: the existing IPN implementation expects legacy payment columns
// and RPCs that are not present in the live Supabase schema. Re-enable only
// after the reconciled payment migration and sandbox validation are complete.
export const runtime = "nodejs";

export async function POST() {
  return NextResponse.json(
    { error: "Payment notifications are temporarily disabled while secure payment processing is being aligned with the live order database." },
    { status: 503 }
  );
}
