"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ManualPayment({ productId, amount, currency, bkashNumber, paymentInstructions = "" }) {
  const [orderId, setOrderId] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  async function createOrder() {
    if (!bkashNumber || busy) return;
    setBusy(true);
    setMessage("");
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
    } finally {
      setBusy(false);
    }
  }

  async function submitTransaction(event) {
    event.preventDefault();
    if (!orderId || busy || submitted) return;
    setBusy(true);
    setMessage("");
    try {
      const { error } = await createClient().rpc("app_submit_manual_bkash_payment", {
        p_order_id: orderId,
        p_transaction_id: transactionId.trim(),
      });
      if (error) throw error;
      setSubmitted(true);
      setMessage("Transaction ID submitted. Your download will unlock after the administrator verifies the payment.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not submit the transaction ID.");
    } finally {
      setBusy(false);
    }
  }

  if (!bkashNumber) {
    return <div className="free-claim-action">
      <button className="primary-button" disabled>Manual payment is not configured yet</button>
      <p className="form-message">KAISALORA will show payment instructions after an approved business bKash number is configured.</p>
    </div>;
  }

  if (submitted) {
    return <div className="free-claim-action">
      <p className="form-message" role="status">{message}</p>
      <a className="secondary-button" href="/dashboard">View my account</a>
    </div>;
  }

  return <div className="free-claim-action">
    {!orderId ? <>
      <button className="primary-button" onClick={createOrder} disabled={busy}>
        {busy ? "Preparing order…" : "Continue with bKash"}
      </button>
      <p className="form-message">You will see the approved KAISALORA payment number and exact amount before submitting your transaction ID.</p>
    </> : <>
      <div className="checkout-instructions">
        <strong>Pay using the approved KAISALORA bKash business account</strong>
        <p>Payment number: <strong>{bkashNumber}</strong></p>\n        {paymentInstructions ? <p>{paymentInstructions}</p> : null}
        <p>Exact amount: <strong>{currency} {Number(amount).toLocaleString("en-BD", { maximumFractionDigits: 2 })}</strong></p>
        <p>Order: <strong>{orderId.slice(0, 8).toUpperCase()}</strong></p>
        <p>Complete the payment using the payment method supported by this business account. Keep your transaction ID.</p>
      </div>
      <form onSubmit={submitTransaction}>
        <label className="manual-payment-label" htmlFor="bkash-transaction-id">bKash Transaction ID</label>
        <input
          id="bkash-transaction-id"
          className="manual-payment-input"
          value={transactionId}
          onChange={event => setTransactionId(event.target.value)}
          placeholder="Enter transaction ID"
          minLength={6}
          maxLength={80}
          required
          autoComplete="off"
        />
        <button className="primary-button" type="submit" disabled={busy || transactionId.trim().length < 6}>
          {busy ? "Submitting…" : "Submit payment for verification"}
        </button>
      </form>
    </>}
    {message && <p className="form-message" role="alert">{message}</p>}
  </div>;
}
