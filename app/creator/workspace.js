"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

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

export default function CreatorWorkspace({ categories, initialProducts, storeName }) {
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

  return <main className="page-shell">
    <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/explore">Explore</Link><Link href="/dashboard">My account</Link><Link href="/admin">Admin</Link></nav><span className="creator-store-name">{storeName}</span></header>
    <section className="page-intro"><div className="eyebrow">CREATOR WORKSPACE</div><h1>Your digital store</h1><p>Upload a product file, add an optional cover image, set its price and submit it for review. Products are public only after admin approval.</p></section>
    <section className="creator-layout">
      <form className="creator-form" onSubmit={submit}>
        <h2>Upload a product</h2>
        <label>Product title<input value={title} onChange={e=>setTitle(e.target.value)} required minLength={3} maxLength={120} placeholder="Example: Small Business Tracker" /></label>
        <label>Category<select value={categoryId} onChange={e=>setCategoryId(e.target.value)} required>{categories.map(category=><option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
        <div className="creator-price-row"><label>Price<input type="number" min="0" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} required /></label><label>Currency<select value={currency} onChange={e=>setCurrency(e.target.value)}><option value="USD">USD</option><option value="BDT">BDT</option></select></label></div>
        <label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)} rows={5} maxLength={5000} placeholder="Explain what the customer receives." /></label>
        <label>Product cover image (optional)<input id="creator-cover-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>chooseCover(e.target.files?.[0] || null)} /><span className="field-hint">JPG, PNG or WEBP · Maximum 5 MB. Appears on Explore and the product page.</span></label>
        {coverPreview && <div className="cover-preview-wrap"><img className="cover-preview" src={coverPreview} alt="Selected product cover preview" /><button type="button" className="text-button" onClick={()=>{chooseCover(null);const el=document.getElementById("creator-cover-file");if(el)el.value="";}}>Remove cover</button></div>}
        <label>Digital product file<input id="creator-product-file" type="file" accept=".pdf,.zip,.csv,.txt,.xlsx,.docx,.pptx,.doc,.xls,.ppt,.png,.jpg,.jpeg,.webp,.gif" required onChange={e=>setFile(e.target.files?.[0] || null)} /><span className="field-hint">Maximum 50 MB. PDF, ZIP, spreadsheet, document and image files. Files stay private until a customer is eligible to download.</span></label>
        <button className="primary-button auth-submit" disabled={busy}>{busy ? "Uploading securely…" : "Upload and submit for review"}</button>
        {message && <p className="form-message" role="status">{message}</p>}
      </form>
      <section className="creator-products"><div className="section-heading"><div><div className="eyebrow">YOUR CATALOGUE</div><h2>Your products</h2></div><span className="muted">{products.length} items</span></div>
        {!products.length ? <div className="empty-state"><h3>No products yet</h3><p>Your uploaded products will appear here.</p></div> : <div className="creator-product-list">{products.map(product=><article className="creator-product-row" key={product.id}><div className="creator-product-info">{product.thumbnail_url ? <img className="creator-product-thumb" src={product.thumbnail_url} alt="" /> : <div className="creator-product-thumb creator-product-thumb-empty">K.</div>}<div><strong>{product.title}</strong><span>{product.currency || "USD"} {product.price} · {new Date(product.created_at).toLocaleDateString()}</span><label className="cover-change-label">Add/change cover<input type="file" accept="image/jpeg,image/png,image/webp" disabled={coverBusy===product.id} onChange={e=>changeExistingCover(product,e.target.files?.[0])}/></label></div></div><span className={"status-pill status-" + product.status}>{coverBusy===product.id ? "uploading" : product.status}</span></article>)}</div>}
      </section>
    </section>
  </main>;
}
