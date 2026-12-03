"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function CreatorProfileEditor({ initialProfile, userId }) {
  const [storeName, setStoreName] = useState(initialProfile?.store_name || "");
  const [bio, setBio] = useState(initialProfile?.bio || "");
  const [website, setWebsite] = useState(initialProfile?.website || "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function save(event) {
    event.preventDefault();
    setMessage("");
    if (!storeName.trim()) {
      setMessage("Please enter your public store name.");
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user || user.id !== userId) throw new Error("Please sign in again.");
      const { error } = await supabase
        .from("creators")
        .update({
          store_name: storeName.trim(),
          bio: bio.trim() || null,
          website: website.trim() || null
        })
        .eq("id", user.id);
      if (error) throw error;
      setMessage("Your public creator profile has been saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your profile. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="creator-profile-editor">
      <div className="creator-profile-editor-heading">
        <div><div className="eyebrow">YOUR PUBLIC PAGE</div><h2>Creator profile</h2><p>These details are visible to visitors. Keep personal contact and account details private.</p></div>
        <Link className="secondary-button" href={`/creators/${userId}`}>View public profile ↗</Link>
      </div>
      <form className="creator-profile-form" onSubmit={save}>
        <label>Public store name<input value={storeName} onChange={event=>setStoreName(event.target.value)} required minLength={2} maxLength={80} /></label>
        <label>About your store<textarea value={bio} onChange={event=>setBio(event.target.value)} rows={4} maxLength={1000} placeholder="Tell visitors what you create and who your products help." /></label>
        <label>Website (optional)<input type="url" value={website} onChange={event=>setWebsite(event.target.value)} maxLength={300} placeholder="https://example.com" /></label>
        <button className="primary-button" disabled={busy}>{busy ? "Saving…" : "Save public profile"}</button>
        {message && <p className="form-message" role="status">{message}</p>}
      </form>
    </section>
  );
}
