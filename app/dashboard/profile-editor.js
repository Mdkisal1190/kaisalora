"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function BuyerProfileEditor({ userId, initialName = "", initialAvatarUrl = "" }) {
  const [displayName, setDisplayName] = useState(initialName);
  const [avatarUrl, setAvatarUrl] = useState(initialAvatarUrl);
  const [busy, setBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function uploadPhoto(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!AVATAR_TYPES.has(file.type) || file.size > MAX_AVATAR_SIZE) {
      setMessage("Profile photo must be JPG, PNG or WEBP and no larger than 5 MB.");
      event.target.value = "";
      return;
    }
    setPhotoBusy(true);
    setMessage("");
    let uploadedPath = "";
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user || user.id !== userId) throw new Error("Please sign in again.");
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      uploadedPath = user.id + "/profile-avatar/" + crypto.randomUUID() + "." + ext;
      const { error: uploadError } = await supabase.storage.from("product-media").upload(uploadedPath, file, {
        upsert: false, contentType: file.type, cacheControl: "31536000"
      });
      if (uploadError) throw uploadError;
      const url = supabase.storage.from("product-media").getPublicUrl(uploadedPath).data.publicUrl;
      const { error: updateError } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
      if (updateError) throw updateError;
      setAvatarUrl(url);
      setMessage("Profile photo updated.");
    } catch (error) {
      if (uploadedPath) await createClient().storage.from("product-media").remove([uploadedPath]);
      setMessage(error instanceof Error ? error.message : "Profile photo could not be uploaded.");
    } finally {
      setPhotoBusy(false);
      event.target.value = "";
    }
  }

  async function removePhoto() {
    setPhotoBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user || user.id !== userId) throw new Error("Please sign in again.");
      const { error } = await supabase.from("profiles").update({ avatar_url: null }).eq("id", user.id);
      if (error) throw error;
      setAvatarUrl("");
      setMessage("Profile photo removed. Your initials will be shown instead.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Profile photo could not be removed.");
    } finally {
      setPhotoBusy(false);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    const cleanName = displayName.trim();
    if (cleanName.length < 2 || cleanName.length > 80) {
      setMessage("Display name must be between 2 and 80 characters.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user || user.id !== userId) throw new Error("Please sign in again.");
      const { error } = await supabase.from("profiles").update({ display_name: cleanName }).eq("id", user.id);
      if (error) throw error;
      setMessage("Your profile has been saved.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Profile could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="creator-profile-editor buyer-profile-editor">
      <div className="creator-profile-editor-heading">
        <div><div className="eyebrow">YOUR ACCOUNT</div><h2>Profile & picture</h2><p>Choose any profile photo you like. No gender setting is needed.</p></div>
      </div>
      <form className="creator-profile-form" onSubmit={saveProfile}>
        <div className="creator-avatar-editor">
          {avatarUrl ? <img src={avatarUrl} alt="Your profile" /> : <span>{(displayName || "K").trim().slice(0, 1).toUpperCase()}</span>}
          <div>
            <strong>Profile picture</strong>
            <small>JPG, PNG or WEBP · Maximum 5 MB. Profile photos are publicly accessible; do not upload private images.</small>
            <label className="creator-avatar-picker">{photoBusy ? "Please wait…" : "Upload photo"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={photoBusy} onChange={uploadPhoto} /></label>
            {avatarUrl ? <button className="secondary-button" type="button" disabled={photoBusy} onClick={removePhoto}>Remove photo</button> : null}
          </div>
        </div>
        <label>Display name<input value={displayName} onChange={event => setDisplayName(event.target.value)} minLength={2} maxLength={80} required /></label>
        <button className="primary-button" disabled={busy || photoBusy}>{busy ? "Saving…" : "Save profile"}</button>
        {message ? <p className="form-message" role="status">{message}</p> : null}
      </form>
    </section>
  );
}
