"use client";

import { useState } from "react";
import Link from "next/link";
import CreatorProfileEditor from "./profile-editor";
import { createClient } from "@/lib/supabase/client";
import { CURRENCY_CODES } from "@/lib/currency.mjs";

const MAX_FILE_SIZE = 50 * 1024 * 1024;
const MAX_COVER_SIZE = 5 * 1024 * 1024;
const COVER_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
async function uploadCover(supabase, userId, productId, cover) {
  const ext = cover.type === "image/png" ? "png" : cover.type === "image/webp" ? "webp" : "jpg";
  const path = `${userId}/${productId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("product-media").upload(path, cover, { upsert: false, contentType: cover.type, cacheControl: "31536000" });
  if (error) throw error;
  return supabase.storage.from("product-media").getPublicUrl(path).data.publicUrl;
}
const MIME_BY_EXTENSION = {
  pdf: "application/pdf", zip: "application/zip", csv: "text/csv", txt: "text/plain",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  doc: "application/msword", xls: "application/vnd.ms-excel", ppt: "application/vnd.ms-powerpoint",
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif"
};
const ALLOWED_MIME_TYPES = new Set(Object.values(MIME_BY_EXTENSION));

function getSafeContentType(file) {
  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  return (file.type && ALLOWED_MIME_TYPES.has(file.type)) ? file.type : MIME_BY_EXTENSION[extension] || "";
}

function makeSlug(value) {
  const base = value.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 54) || "digital-product";
  return base + "-" + crypto.randomUUID().slice(0, 8);
}

export default function CreatorWorkspace({ categories, initialProducts, initialEarnings = [], initialPayouts = [], storeName, creatorProfile, userId }) {
  const [products, setProducts] = useState(initialProducts);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "");
  const [price, setPrice] = useState("0");
  const [currency, setCurrency] = useState("USD");
  const [file, setFile] = useState(null);
  const [cover, setCover] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [coverBusy, setCoverBusy] = useState("");
  function chooseCover(next) { setCover(next); setCoverPreview(next ? URL.createObjectURL(next) : ""); }
  async function changeExistingCover(product, next) {
    if (!next) return;
    if (!COVER_TYPES.has(next.type) || next.size > MAX_COVER_SIZE) { setMessage("Cover image must be JPG, PNG or WEBP and no larger than 5 MB."); return; }
    setCoverBusy(product.id); setMessage("");
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const url = await uploadCover(supabase, user.id, product.id, next);
      const { data, error } = await supabase.from("products").update({ thumbnail_url: url }).eq("id", product.id).select("id,status").single();
      if (error) throw error;
      setProducts(items => items.map(item => item.id === product.id ? { ...item, thumbnail_url: url, status: data.status || item.status } : item));
      setMessage(data.status === "pending" ? "Cover saved. This product needs admin approval before the new cover goes live." : "Cover image updated.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Cover upload failed."); }
    finally { setCoverBusy(""); }
  }
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setMessage("");
    if (!file) { setMessage("Please choose the digital product file."); return; }
    if (cover && (!COVER_TYPES.has(cover.type) || cover.size > MAX_COVER_SIZE)) { setMessage("Cover image must be JPG, PNG or WEBP and no larger than 5 MB."); return; }
    if (file.size > MAX_FILE_SIZE) { setMessage("File is larger than the 50 MB limit."); return; }
    if (!getSafeContentType(file)) { setMessage("Allowed files: PDF, ZIP, CSV, TXT, Word, Excel, PowerPoint, PNG, JPG, WEBP or GIF."); return; }
    if (!categories.length || !categoryId) { setMessage("No product categories are available yet."); return; }
    const amount = Number(price);
    if (!Number.isFinite(amount) || amount < 0) { setMessage("Enter a valid non-negative price."); return; }

    setBusy(true);
    const supabase = createClient();
    let productId = null;
    let storagePath = null;
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) { window.location.href = "/login?next=/creator"; return; }

      const { data: product, error: productError } = await supabase.from("products").insert({
        seller_id: user.id,
        title: title.trim(),
        description: description.trim(),
        category_id: categoryId,
        price: amount,
        currency,
        slug: makeSlug(title),
        status: "draft"
      }).select("id,title,status,price,currency,created_at").single();
      if (productError) throw productError;
      productId = product.id;
      const thumbnailUrl = cover ? await uploadCover(supabase, user.id, product.id, cover) : null;

      const safeName = file.name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-100) || "download";
      storagePath = productId + "/" + crypto.randomUUID() + "-" + safeName;
      const { error: uploadError } = await supabase.storage.from("digital-products").upload(storagePath, file, {
        upsert: false,
        contentType: getSafeContentType(file)
      });
      if (uploadError) throw uploadError;

      const { error: metadataError } = await supabase.from("product_files").insert({
        product_id: productId,
        storage_path: storagePath,
        file_name: file.name.slice(0, 255),
        file_size: file.size,
        mime_type: getSafeContentType(file)
      });
      if (metadataError) {
        await supabase.storage.from("digital-products").remove([storagePath]);
        throw metadataError;
      }

      const { error: reviewError } = await supabase.from("products").update({ thumbnail_url: thumbnailUrl, status: "pending" }).eq("id", productId);
      if (reviewError) throw reviewError;

      setProducts(current => [{ ...product, thumbnail_url: thumbnailUrl, status: "pending" }, ...current]);
      setTitle("");
      setDescription("");
      setPrice("0");
      setFile(null);
      chooseCover(null);
      const coverInput = document.getElementById("creator-cover-file");
      if (coverInput) coverInput.value = "";
      const input = document.getElementById("creator-product-file");
      if (input) input.value = "";
      setMessage("Product uploaded and sent for admin review. It will appear publicly after approval.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const publishedCount = products.filter(item => item.status === "published").length;
  const pendingCount = products.filter(item => item.status === "pending").length;
  const moneyTotals = initialEarnings.reduce((totals, item) => {
    const currency = (item.currency || "USD").toUpperCase();
    totals[currency] ||= { pending: 0, available: 0, paid: 0 };
    if (Object.prototype.hasOwnProperty.call(totals[currency], item.status)) {
      totals[currency][item.status] += Number(item.creator_amount || 0);
    }
    return totals;
  }, {});
  const formatMoney = (amount, currency) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(amount || 0);
  function readableSize(bytes) {
    if (!Number.isFinite(bytes)) return "";
    return bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  return <main className="page-shell creator-page">
    <header className="site-header creator-header">
      <Link className="logo" href="/">KAISALORA<span>.</span></Link>
      <nav><Link href="/explore">Explore</Link><Link href="/creators">Creators</Link><Link href="/messages">Messages</Link><Link href={`/creators/${userId}`}>Public profile</Link><Link href="/dashboard">My account</Link><Link href="/admin">Admin</Link></nav>
      <span className="creator-store-name">{storeName}</span>
    </header>

    <section className="creator-intro">
      <div>
        <div className="eyebrow">CREATOR WORKSPACE</div>
        <h1>Your digital store<span>.</span></h1>
        <p>Publish useful digital products. Add a clear cover, upload the customer file, and send it to admin review.</p>
      </div>
      <div className="creator-intro-note"><span className="creator-live-dot"></span> YOUR STORE, YOUR WORK</div>
    </section>

    <section className="creator-overview" aria-label="Store overview">
      <article><span>ALL PRODUCTS</span><strong>{products.length}</strong><small>In your catalogue</small></article>
      <article><span>PUBLISHED</span><strong>{publishedCount}</strong><small>Visible in Explore</small></article>
      <article><span>UNDER REVIEW</span><strong>{pendingCount}</strong><small>Waiting for admin approval</small></article>
    </section>

    <section className="creator-earnings-panel" aria-label="Creator earnings">
      <div className="creator-earnings-heading"><div><div className="eyebrow">YOUR REVENUE</div><h2>Earnings & payouts</h2><p>Creator earnings are recorded after verified paid orders. Payouts are not active yet.</p></div><span className="creator-commission-tag">10% platform fee</span></div>
      {Object.keys(moneyTotals).length ? <div className="creator-earnings-grid">{Object.entries(moneyTotals).map(([currency, totals]) => <article className="creator-earnings-currency" key={currency}><strong>{currency}</strong><div><span>Pending</span><b>{formatMoney(totals.pending, currency)}</b></div><div><span>Available</span><b>{formatMoney(totals.available, currency)}</b></div><div><span>Paid out</span><b>{formatMoney(totals.paid, currency)}</b></div></article>)}</div> : <div className="creator-earnings-empty">No paid-sale earnings yet. Your earnings will appear here after a verified purchase.</div>}
      <div className="creator-payout-history"><div className="creator-payout-title"><strong>Payout history</strong><span>{initialPayouts.length} records</span></div>
        {initialPayouts.length ? <div className="creator-payout-list">{initialPayouts.map(item => <article key={item.id}><div><strong>{formatMoney(Number(item.amount), (item.currency || "USD").toUpperCase())}</strong><small>{new Date(item.requested_at).toLocaleDateString()}</small></div><span className={"status-pill status-" + item.status}>{item.status}</span></article>)}</div> : <p className="creator-earnings-empty">No payout records yet.</p>}
      </div>
    </section>

    <section className="creator-guide">
      <div><b>01</b><span><strong>Prepare</strong><small>Title, category and price</small></span></div>
      <div><b>02</b><span><strong>Upload</strong><small>Cover image and product file</small></span></div>
      <div><b>03</b><span><strong>Get reviewed</strong><small>Approved products go public</small></span></div>
    </section>

    <CreatorProfileEditor initialProfile={creatorProfile} userId={userId} />

    <section className="creator-layout creator-layout-premium">
      <form className="creator-form creator-form-premium" onSubmit={submit}>
        <div className="creator-form-heading"><div><div className="eyebrow">NEW LISTING</div><h2>Upload a product</h2><p>Give customers a clear idea of what they will receive.</p></div><span className="creator-step-tag">STEP 01</span></div>
        <label>Product title<input value={title} onChange={e=>setTitle(e.target.value)} required minLength={3} maxLength={120} placeholder="Example: Small Business Tracker" /></label>
        <label>Category<select value={categoryId} onChange={e=>setCategoryId(e.target.value)} required>{categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <div className="creator-price-row"><label>Price<input type="number" min="0" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} required /></label><label>Listing currency<select value={currency} onChange={e=>setCurrency(e.target.value)}>{CURRENCY_CODES.map(code=><option value={code} key={code}>{code}</option>)}</select><small className="field-hint">This is your original listing currency. Buyers may see an indicative converted price.</small></label></div>
        <label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={5} maxLength={5000} placeholder="Explain what is included, who it helps and how customers can use it." /></label>

        <div className="creator-upload-block">
          <div className="creator-upload-heading"><span className="creator-upload-icon">01</span><span><strong>Product cover image</strong><small>Optional · JPG, PNG or WEBP · Up to 5 MB</small></span></div>
          <label className="creator-file-picker">Choose cover image<input id="creator-cover-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>chooseCover(e.target.files?.[0] || null)} /></label>
          {coverPreview ? <div className="cover-preview-wrap"><img className="cover-preview" src={coverPreview} alt="Selected product cover preview" /><div className="creator-selected-file"><span>{cover?.name}</span><small>{cover ? readableSize(cover.size) : ""}</small></div><button type="button" className="text-button" onClick={()=>{chooseCover(null);const el=document.getElementById("creator-cover-file");if(el)el.value="";}}>Remove cover</button></div> : <p className="creator-upload-hint">A good cover helps customers understand your product before opening its page.</p>}
        </div>

        <div className="creator-upload-block">
          <div className="creator-upload-heading"><span className="creator-upload-icon">02</span><span><strong>Digital product file</strong><small>Required · Maximum 50 MB</small></span></div>
          <label className="creator-file-picker">Choose product file<input id="creator-product-file" type="file" accept=".pdf,.zip,.csv,.txt,.xlsx,.docx,.pptx,.doc,.xls,.ppt,.png,.jpg,.jpeg,.webp,.gif" required onChange={e=>setFile(e.target.files?.[0] || null)} /></label>
          {file ? <div className="creator-selected-file creator-selected-file-box"><span>{file.name}</span><small>{readableSize(file.size)}</small></div> : <p className="creator-upload-hint">PDF, ZIP, CSV, TXT, Word, Excel, PowerPoint and image files. Your original file stays private.</p>}
        </div>

        <button className="primary-button auth-submit creator-submit" disabled={busy}>{busy ? "Uploading securely…" : "Upload product for review"}</button>
        {message && <p className="form-message" role="status">{message}</p>}
        <p className="creator-security-note">Secure upload · Private customer files · Admin approval before publishing</p>
      </form>

      <section className="creator-products creator-products-premium">
        <div className="creator-products-heading"><div><div className="eyebrow">YOUR CATALOGUE</div><h2>Your products</h2><p>Manage covers and check each product&apos;s review status.</p></div><span className="creator-count">{products.length} items</span></div>
        {!products.length ? <div className="empty-state creator-empty"><h3>Your store starts here</h3><p>Your submitted products will appear in this space.</p></div> : <div className="creator-product-list">{products.map(product=><article className="creator-product-row creator-product-card" key={product.id}>
          <div className="creator-product-info">{product.thumbnail_url ? <img className="creator-product-thumb" src={product.thumbnail_url} alt="" /> : <div className="creator-product-thumb creator-product-thumb-empty">K.</div>}
            <div className="creator-product-details"><strong>{product.title}</strong><span>{product.currency || "USD"} {product.price} · {new Date(product.created_at).toLocaleDateString()}</span>
              <label className="cover-change-label">Add or change cover<input type="file" accept="image/jpeg,image/png,image/webp" disabled={coverBusy===product.id} onChange={e=>{changeExistingCover(product,e.target.files?.[0]);e.target.value="";}}/></label>
            </div>
          </div>
          <span className={"status-pill status-" + product.status}>{coverBusy===product.id ? "uploading" : product.status}</span>
        </article>)}</div>}
        <div className="creator-review-reminder"><strong>What happens next?</strong><p>New uploads and cover changes may need admin approval. Once approved, your product can appear in the public Explore marketplace.</p><Link href="/explore">View public marketplace ↗</Link></div>
      </section>
    </section>
    <footer className="creator-footer"><strong>KAISALORA.</strong><span>Create. Discover. Sell.</span><Link href="/">Back to home</Link></footer>
  </main>;
}
