"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function FreeClaimButton({ productId }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function claim() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        window.location.href = "/login?next=" + encodeURIComponent("/product/" + productId);
        return;
      }
      const { error } = await supabase.rpc("app_claim_free_product", { p_product: productId });
      if (error) throw error;
      setMessage("Added to your purchases. Opening your downloads…");
      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(error?.message || (error instanceof Error ? error.message : "Could not add this product. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return <div className="free-claim-action"><button className="primary-button" onClick={claim} disabled={busy}>{busy ? "Adding…" : "Get free product"}</button>{message && <p className="form-message" role="status">{message}</p>}</div>;
}
