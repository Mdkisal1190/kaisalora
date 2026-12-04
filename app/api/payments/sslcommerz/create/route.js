import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

function jsonError(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request) {
  // This project is intentionally limited to sandbox integration for now.
  // Live merchant processing must not be enabled from this route.
  if (process.env.SSLCOMMERZ_MODE !== "sandbox") {
    return jsonError("Paid checkout is not enabled.", 503);
  }

  const storeId = process.env.SSLCOMMERZ_STORE_ID;
  const storePassword = process.env.SSLCOMMERZ_STORE_PASSWORD;
  if (!storeId || !storePassword) {
    return jsonError("Sandbox payment credentials are not configured.", 503);
  }

  let body;
  try { body = await request.json(); } catch { return jsonError("Invalid request."); }
  const productId = typeof body?.productId === "string" ? body.productId : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(productId)) {
    return jsonError("Invalid product.");
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return jsonError("Please sign in before checkout.", 401);

  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id,title,description,price,currency,status,seller_id")
    .eq("id", productId)
    .eq("status", "published")
    .maybeSingle();
  if (productError || !product) return jsonError("Product is not available.", 404);
  if (Number(product.price) <= 0) return jsonError("Use the free claim option for free products.");
  if (product.seller_id === user.id) return jsonError("You cannot purchase your own product.");

  // Only accept a phone number confirmed by Supabase Auth; metadata alone is untrusted.
  const phone = user.phone;
  if (!user.phone_confirmed_at || !phone || !/^\+?[0-9]{8,15}$/.test(String(phone).replace(/[\s()-]/g, ""))) {
    return jsonError("A phone number verified by your account is required for sandbox checkout.");
  }

  const { data: orderId, error: orderError } = await supabase.rpc("app_create_pending_paid_order", {
    p_product_id: product.id,
  });
  if (orderError || !orderId) return jsonError("Could not create a pending order.", 500);

  const transactionId = orderId.replaceAll("-", "").slice(0, 30);
  const { data: order, error: orderReadError } = await supabase
    .from("orders")
    .select("id,total_amount,currency")
    .eq("id", orderId)
    .eq("customer_id", user.id)
    .single();
  if (orderReadError || !order) {
    await supabase.rpc("app_cancel_own_pending_order", { p_order_id: orderId });
    return jsonError("Could not verify the order.", 500);
  }

  const { data: referenceSaved, error: referenceError } = await supabase.rpc("app_set_pending_payment_reference", {
    p_order_id: orderId,
    p_provider: "sslcommerz",
    p_transaction_id: transactionId,
  });
  if (referenceError || !referenceSaved) {
    await supabase.rpc("app_cancel_own_pending_order", { p_order_id: orderId });
    return jsonError("Could not prepare the payment reference.", 500);
  }

  // Never derive provider callback URLs from the incoming Host header.
  // Keep callbacks pinned to the canonical production Worker domain.
  const origin = "https://kaisalora.mdayas9269.workers.dev";
  const form = new URLSearchParams({
    store_id: storeId,
    store_passwd: storePassword,
    total_amount: String(order.total_amount),
    currency: String(order.currency || "BDT"),
    tran_id: transactionId,
    success_url: origin + "/api/payments/sslcommerz/return",
    fail_url: origin + "/api/payments/sslcommerz/fail",
    cancel_url: origin + "/api/payments/sslcommerz/cancel",
    ipn_url: origin + "/api/payments/sslcommerz/ipn",
    cus_name: String(user.user_metadata?.display_name || user.email || "KAISALORA customer").slice(0, 50),
    cus_email: String(user.email || "").slice(0, 50),
    cus_phone: String(phone).replace(/[\s()-]/g, "").slice(0, 20),
    product_name: String(product.title).slice(0, 100),
    product_category: "Digital products",
    product_profile: "non-physical-goods",
    shipping_method: "NO",
    num_of_item: "1",
    value_a: orderId,
  });

  let gateway;
  try {
    const response = await fetch("https://sandbox-gw.sslcommerz.com/gwprocess/v4/api.php", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: form,
      cache: "no-store",
    });
    gateway = await response.json();
  } catch {
    gateway = null;
  }

  if (!gateway?.GatewayPageURL || gateway.status !== "SUCCESS") {
    await supabase.rpc("app_cancel_own_pending_order", { p_order_id: orderId });
    return jsonError("Sandbox checkout could not be started.", 502);
  }

  return NextResponse.json({ checkoutUrl: gateway.GatewayPageURL });
}
