"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ManualPayment({ productId, amount, currency, bkashNumber = "", nagadNumber = "", paymentInstructions = "" }) {
  const [method, setMethod] = useState(bkashNumber ? "bkash" : "nagad");
  const [orderId, setOrderId] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const receivingNumber = method === "bkash" ? bkashNumber : nagadNumber;
  const hasMethod = Boolean(receivingNumber);

  async function createOrder() {
    if (!hasMethod || busy) return;
    setBusy(true); setMessage("");
    try {
      const { data, error } = await createClient().rpc("app_create_pending_paid_order", { p_product_id: productId });
      if (error) throw error;
      if (!data) throw new Error("Could not create your order. Please try again.");
      setOrderId(data);
    } catch (error) {
      if (/sign in|required/i.test(error?.message || "")) {
        window.location.href = "/login?next=" + encodeURIComponent("/product/" + productId);
        return;
      }
      setMessage(error instanceof Error ? error.message : "Could not create your order.");
    } finally { setBusy(false); }
  }

  async function submitTransaction(event) {
    event.preventDefault();
    if (!orderId || busy || submitted) return;
    setBusy(true); setMessage("");
    try {
      const { error } = await createClient().rpc("app_submit_manual_payment", {
        p_order_id: orderId,
        p_transaction_id: transactionId.trim(),
        p_payment_method: method
      });
      if (error) throw error;
      setSubmitted(true);
      setMessage("Transaction ID submitted. Your download will unlock after the administrator verifies the payment.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit the transaction ID.");
    } finally { setBusy(false); }
  }

  if (currency !== "BDT") {
    return <div className="free-claim-action"><button className="primary-button" disabled>Manual wallet payment unavailable</button><p className="form-message">bKash and Nagad manual payments currently support BDT-priced products only.</p></div>;
  }
  if (!bkashNumber && !nagadNumber) {
    return <div className="free-claim-action"><button className="primary-button" disabled>Payment not configured</button><p className="form-message">The store administrator must configure an approved business merchant account before checkout.</p></div>;
  }
  if (submitted) {
    return <div className="free-claim-action"><p className="form-message" role="status">{message}</p><a className="secondary-button" href="/dashboard">View my account</a></div>;
  }

  return <div className="free-claim-action">
    {!orderId ? <>
      <label className="manual-payment-label" htmlFor="manual-payment-method">Payment method</label>
      <select id="manual-payment-method" className="manual-payment-input" value={method} onChange={event => setMethod(event.target.value)}>
        {bkashNumber ? <option value="bkash">bKash</option> : null}
        {nagadNumber ? <option value="nagad">Nagad</option> : null}
      </select>
      <button className="primary-button" onClick={createOrder} disabled={busy || !hasMethod}>
        {busy ? "Preparing order…" : "Continue with " + (method === "bkash" ? "bKash" : "Nagad")}
      </button>
      <p className="form-message">Use only the approved KAISALORA business/merchant account. Your download unlocks after admin verification.</p>
    </> : <>
      <div className="checkout-instructions">
        <strong>Pay using the approved KAISALORA {method === "bkash" ? "bKash" : "Nagad"} business account</strong>
        <p>Payment number: <strong>{receivingNumber}</strong></p>
        {paymentInstructions ? <p>{paymentInstructions}</p> : null}
        <p>Exact amount: <strong>{currency} {Number(amount).toLocaleString("en-BD", { maximumFractionDigits: 2 })}</strong></p>
        <p>Order: <strong>{orderId.slice(0, 8).toUpperCase()}</strong></p>
        <p>Complete payment using the provider&apos;s supported business payment flow and keep the transaction ID.</p>
      </div>
      <form onSubmit={submitTransaction}>
        <label className="manual-payment-label" htmlFor="wallet-transaction-id">{method === "bkash" ? "bKash" : "Nagad"} Transaction ID</label>
        <input id="wallet-transaction-id" className="manual-payment-input" value={transactionId} onChange={event => setTransactionId(event.target.value)} placeholder="Enter transaction ID" minLength={6} maxLength={80} required autoComplete="off" />
        <button className="primary-button" type="submit" disabled={busy || transactionId.trim().length < 6}>{busy ? "Submitting…" : "Submit payment for verification"}</button>
      </form>
    </>}
    {message && <p className="form-message" role="alert">{message}</p>}
  </div>;
}
