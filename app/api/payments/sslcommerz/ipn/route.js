import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";

export async function POST(request) {
  // IPN processing is sandbox-only until a properly approved merchant setup exists.
  if (process.env.SSLCOMMERZ_MODE !== "sandbox") {
    return NextResponse.json({ error: "Payment notifications are disabled." }, { status: 503 });
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  if (!storeId || !storePassword) return NextResponse.json({ error: "Not configured." }, { status: 503 });

  let form;
  try { form = await request.formData(); } catch { return NextResponse.json({ error: "Invalid notification." }, { status: 400 }); }
  const valId = String(form.get("val_id") || "");
  const receivedTranId = String(form.get("tran_id") || "");
  if (!valId || !receivedTranId) return NextResponse.json({ error: "Missing transaction reference." }, { status: 400 });

  const validationUrl = new URL("https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php");
  validationUrl.searchParams.set("val_id", valId);
  validationUrl.searchParams.set("store_id", storeId);
  validationUrl.searchParams.set("store_passwd", storePassword);
  validationUrl.searchParams.set("format", "json");

  let validation;
  try {
    const response = await fetch(validationUrl, { cache: "no-store" });
    if (!response.ok) return NextResponse.json({ error: "Provider validation unavailable." }, { status: 502 });
    validation = await response.json();
  } catch {
    return NextResponse.json({ error: "Provider validation unavailable." }, { status: 502 });
  }

  const status = String(validation?.status || "").toUpperCase();
  if (validation?.APIConnect !== "DONE"
      || String(validation?.val_id || "") !== valId
      || !["VALID", "VALIDATED"].includes(status)
      || String(validation?.tran_id || "") !== receivedTranId
      || String(validation?.risk_level || "1") !== "0") {
    return NextResponse.json({ error: "Transaction did not pass validation." }, { status: 400 });
  }

  let admin;
  try { admin = createAdminClient(); } catch {
    return NextResponse.json({ error: "Payment server is not configured." }, { status: 503 });
  }

  const { data: order, error: orderError } = await admin
    .from("orders")
    .select("id,total_amount,currency,status,payment_provider,payment_reference")
    .eq("payment_provider", "sslcommerz")
    .eq("payment_reference", receivedTranId)
    .maybeSingle();

  if (orderError || !order) return NextResponse.json({ error: "Matching order not found." }, { status: 404 });

  const paidAmount = Number(validation.amount);
  const orderAmount = Number(order.total_amount);
  const paidCurrency = String(validation.currency_type || validation.currency || "").toUpperCase();
  if (!Number.isFinite(paidAmount)
      || paidAmount !== orderAmount
      || paidCurrency !== String(order.currency || "").toUpperCase()) {
    return NextResponse.json({ error: "Payment amount or currency does not match the order." }, { status: 400 });
  }

  const { error: eventError } = await admin.from("payment_webhook_events").insert({
    provider: "sslcommerz",
    provider_event_id: valId,
    order_id: order.id,
    processing_status: "received",
  });
  if (eventError) {
    // Retry a previously recorded but unfinished event; the database payment RPC is idempotent.
    const { data: priorEvent, error: priorEventError } = await admin
      .from("payment_webhook_events")
      .select("id,processing_status")
      .eq("provider", "sslcommerz")
      .eq("provider_event_id", valId)
      .maybeSingle();
    if (priorEventError || !priorEvent) {
      if (order.status === "paid") return NextResponse.json({ received: true, duplicate: true });
      return NextResponse.json({ error: "Notification could not be recorded." }, { status: 500 });
    }
    if (order.status === "paid" && priorEvent.processing_status === "processed") {
      return NextResponse.json({ received: true, duplicate: true });
    }
  }

  const { data: markedPaid, error: markError } = await admin.rpc("app_mark_order_paid_from_verified_gateway", {
    p_order_id: order.id,
    p_provider: "sslcommerz",
    p_transaction_id: receivedTranId,
    p_amount: paidAmount,
    p_currency: paidCurrency,
  });

  if (markError || !markedPaid) {
    await admin.from("payment_webhook_events")
      .update({ processing_status: "failed" })
      .eq("provider", "sslcommerz")
      .eq("provider_event_id", valId);
    return NextResponse.json({ error: "Verified payment could not be applied to the order." }, { status: 409 });
  }

  await admin.from("payment_webhook_events")
    .update({ processing_status: "processed", processed_at: new Date().toISOString() })
    .eq("provider", "sslcommerz")
    .eq("provider_event_id", valId);

  return NextResponse.json({ received: true });
}
