"use client";

import { useState } from "react";

export default function PaidCheckoutButton({ productId }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function startCheckout() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/payments/sslcommerz/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.href = "/login?next=" + encodeURIComponent("/product/" + productId);
        return;
      }
      if (!response.ok || !result.checkoutUrl) {
        throw new Error(result.error || "Sandbox checkout is not ready yet.");
      }
      const checkout = new URL(result.checkoutUrl);
      const host = checkout.hostname.toLowerCase();
      if (
        checkout.protocol !== "https:" ||
        !(host === "sslcommerz.com" || host.endsWith(".sslcommerz.com"))
      ) {
        throw new Error("Payment provider returned an invalid checkout address.");
      }
      window.location.assign(checkout.toString());
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not start checkout. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="free-claim-action">
      <button className="primary-button" onClick={startCheckout} disabled={busy}>
        {busy ? "Preparing secure checkout…" : "Continue to sandbox checkout"}
      </button>
      <p className="form-message" role="status">
        Sandbox testing only. A verified account phone number and sandbox merchant setup are required.
      </p>
      {message && <p className="form-message" role="alert">{message}</p>}
    </div>
  );
}
