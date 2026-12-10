"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function CreatorProfileEditor({ initialProfile, userId }) {
  const [storeName, setStoreName] = useState(initialProfile?.store_name || "");
  const [bio, setBio] = useState(initialProfile?.bio || "");
  const [website, setWebsite] = useState(initialProfile?.website || "");
  const [skills, setSkills] = useState((initialProfile?.skills || []).join(", "));
  const [country, setCountry] = useState(initialProfile?.country || "");
  const [portfolioUrl, setPortfolioUrl] = useState(initialProfile?.portfolio_url || "");
  const [avatarUrl, setAvatarUrl] = useState(initialProfile?.avatar_url || "");
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function uploadAvatar(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!AVATAR_TYPES.has(file.type) || file.size > MAX_AVATAR_SIZE) {
      setMessage("Profile photo JPG, PNG ya WEBP honi chahiye aur 5 MB se chhoti.");
      event.target.value = "";
      return;
    }
    setAvatarBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user || user.id !== userId) throw new Error("Please sign in again.");
      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = user.id + "/creator-avatar/" + crypto.randomUUID() + "." + ext;
      const { error: uploadError } = await supabase.storage.from("product-media").upload(path, file, {
        upsert: false, contentType: file.type, cacheControl: "31536000"
      });
      if (uploadError) throw uploadError;
      const url = supabase.storage.from("product-media").getPublicUrl(path).data.publicUrl;
      const { error: updateError } = await supabase.from("creators").update({ avatar_url: url }).eq("id", user.id);
      if (updateError) throw updateError;
      setAvatarUrl(url);
      setMessage("Profile picture upload ho gayi.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Profile photo upload nahi ho saki.");
    } finally {
      setAvatarBusy(false);
      event.target.value = "";
    }
  }

  async function removeAvatar() {
    setAvatarBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user || user.id !== userId) throw new Error("Please sign in again.");
      const { error } = await supabase.from("creators").update({ avatar_url: null }).eq("id", user.id);
      if (error) throw error;
      setAvatarUrl("");
      setMessage("Profile photo removed. Your initials will be shown instead.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Profile photo could not be removed.");
    } finally {
      setAvatarBusy(false);
    }
  }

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
      const cleanSkills = [...new Set(skills.split(",").map(item => item.trim()).filter(Boolean))].slice(0, 12);
      const { error } = await supabase.from("creators").update({
        store_name: storeName.trim(),
        bio: bio.trim() || null,
        website: website.trim() || null,
        skills: cleanSkills,
        country: country.trim() || null,
        portfolio_url: portfolioUrl.trim() || null
      }).eq("id", user.id);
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
        <div><div className="eyebrow">YOUR PUBLIC PAGE</div><h2>Creator profile</h2><p>Make your public store look professional. Only share details you want visitors to see.</p></div>
        <Link className="secondary-button" href={`/creators/${userId}`}>View public profile ↗</Link>
      </div>
      <form className="creator-profile-form" onSubmit={save}>
        <div className="creator-avatar-editor">
          {avatarUrl ? <img src={avatarUrl} alt="Creator profile" /> : <span>{(storeName || "K").slice(0, 1).toUpperCase()}</span>}
          <div><strong>Profile picture</strong><small>JPG, PNG or WEBP · Maximum 5 MB. Public profile photo — upload only an image you are comfortable sharing publicly.</small><label className="creator-avatar-picker">{avatarBusy ? "Please wait…" : "Upload photo"}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={avatarBusy} onChange={uploadAvatar} /></label>{avatarUrl ? <button className="secondary-button" type="button" disabled={avatarBusy} onClick={removeAvatar}>Remove photo</button> : null}</div>
        </div>
        <label>Public store name<input value={storeName} onChange={event=>setStoreName(event.target.value)} required minLength={2} maxLength={80} /></label>
        <label>About your store<textarea value={bio} onChange={event=>setBio(event.target.value)} rows={4} maxLength={1000} placeholder="Tell visitors what you create and who your products help." /></label>
        <label>Skills <small>Separate skills with commas (maximum 12)</small><input value={skills} onChange={event=>setSkills(event.target.value)} maxLength={400} placeholder="Excel, Graphic Design, Spreadsheets" /></label>
        <label>Country<input value={country} onChange={event=>setCountry(event.target.value)} maxLength={80} placeholder="Bangladesh" /></label>
        <label>Portfolio link (optional)<input type="url" value={portfolioUrl} onChange={event=>setPortfolioUrl(event.target.value)} maxLength={300} placeholder="https://example.com/portfolio" /></label>
        <label>Website (optional)<input type="url" value={website} onChange={event=>setWebsite(event.target.value)} maxLength={300} placeholder="https://example.com" /></label>
        <button className="primary-button" disabled={busy || avatarBusy}>{busy ? "Saving…" : "Save public profile"}</button>
        {message && <p className="form-message" role="status">{message}</p>}
      </form>
    </section>
  );
}
