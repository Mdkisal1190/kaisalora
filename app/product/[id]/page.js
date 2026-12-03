import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import FreeClaimButton from "./free-claim-button";

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) return { title: "Product | KAISALORA" };
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("title").eq("id", id).eq("status", "published").maybeSingle();
  return { title: data?.title ? `${data.title} | KAISALORA` : "Product | KAISALORA" };
}

export default async function ProductPage({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) {
    return <main className="page-shell"><header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><Link href="/explore">Explore</Link></header><section className="empty-state"><h1>Marketplace is being prepared</h1><p>Product information will be available once the marketplace is connected.</p></section></main>;
  }
  const supabase = await createClient();
  const { data: product, error } = await supabase.from("products")
    .select("id,title,description,price,currency,created_at,seller_id,thumbnail_url")
    .eq("id", id).eq("status", "published").maybeSingle();
  if (error || !product) notFound();
  const { data: { user } } = await supabase.auth.getUser();

  return <main className="page-shell">
    <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/explore">Explore</Link><Link href="/sell">Sell</Link></nav>{user ? <Link className="login-button" href="/dashboard">My account</Link> : <Link className="login-button" href={"/login?next=" + encodeURIComponent("/product/" + id)}>Sign in</Link>}</header>
    <section className="product-detail">
      <div className="product-detail-media">{product.thumbnail_url ? <img src={product.thumbnail_url} alt={product.title + " cover"} /> : <div className="product-detail-art"><span>K.</span><small>KAISALORA DIGITAL PRODUCT</small></div>}</div>
      <div className="product-detail-copy"><div className="eyebrow">DIGITAL PRODUCT</div><h1>{product.title}</h1><div className="product-detail-price">{Number(product.price) === 0 ? "Free" : `${product.currency || "USD"} ${product.price}`}</div><p>{product.description || "A digital resource from the KAISALORA marketplace."}</p>{Number(product.price) === 0 ? <div className="purchase-notice"><strong>Free digital product</strong><span>Claim it securely and access your private download from your account.</span></div> : <div className="purchase-notice"><strong>Paid checkout is not enabled yet.</strong><span>No payment will be requested on this page. Secure paid checkout will be added after a supported payment provider is configured.</span></div>}{Number(product.price) === 0 ? <FreeClaimButton productId={product.id} /> : <p className="muted">Paid checkout is not available yet.</p>}<p className="muted"><Link href="/explore">← Back to explore</Link></p></div>
    </section>
  </main>;
}
