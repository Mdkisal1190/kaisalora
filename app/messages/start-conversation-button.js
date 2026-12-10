"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function StartConversationButton({ creatorId, currentUserId, productId = null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (currentUserId === creatorId) return null;

  async function start() {
    setBusy(true); setError("");
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { const nextPath = productId ? "/product/" + productId : "/creators/" + creatorId; router.push("/login?next=" + encodeURIComponent(nextPath)); return; }
      const { data: existing, error: findError } = await supabase.from("conversations")
        .select("id").eq("customer_id", user.id).eq("creator_id", creatorId).maybeSingle();
      if (findError) throw findError;
      let conversationId = existing?.id;
      if (!conversationId) {
        const { data, error: createError } = await supabase.from("conversations")
          .insert({ customer_id: user.id, creator_id: creatorId })
          .select("id").single();
        if (createError && createError.code !== "23505") throw createError;
        if (data?.id) conversationId = data.id;
        else {
          const { data: retry, error: retryError } = await supabase.from("conversations")
            .select("id").eq("customer_id", user.id).eq("creator_id", creatorId).single();
          if (retryError) throw retryError;
          conversationId = retry.id;
        }
      }
      router.push("/messages/" + conversationId + (productId ? "?product=" + encodeURIComponent(productId) : ""));
    } catch (e) { setError(e?.message || "Could not open this conversation."); }
    finally { setBusy(false); }
  }

  return <div className="message-start-wrap"><button type="button" className="primary-button message-start-button" onClick={start} disabled={busy}>{busy ? "Opening chat…" : "Message seller"}</button>{error && <small className="form-message">{error}</small>}</div>;
}
