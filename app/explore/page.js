import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Explore digital products | KAISALORA" };

export default async function ExplorePage() {
  let products = [];
  let unavailable = false;
  let signedIn = false;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const [{ data: { user } }, { data, error }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from("products")
        .select("id,title,description,price,currency,thumbnail_url")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(24)
    ]);
    signedIn = Boolean(user);
    if (error) unavailable = true;
    else products = data || [];
  } else unavailable = true;

  return (
    <main className="page-shell">
      <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/">Home</Link><Link href="/sell">Sell</Link></nav><Link className="login-button" href={signedIn ? "/dashboard" : "/login"}>{signedIn ? "My account" : "Sign in"}</Link></header>
      <section className="page-intro"><div className="eyebrow">DISCOVER SOMETHING USEFUL</div><h1>Explore digital products</h1><p>Find templates, guides, design resources and tools for your next idea.</p></section>
      {unavailable ? <section className="empty-state"><h2>Marketplace is being prepared</h2><p>Product browsing will appear here when the marketplace database is connected.</p></section> :
        products.length === 0 ? <section className="empty-state"><h2>New ideas are coming</h2><p>No published products yet. Check back soon.</p><Link className="primary-button" href="/sell">Become a creator</Link></section> :
        <section className="product-grid">{products.map(product=><Link className="product-card" href={`/product/${product.id}`} key={product.id}><div className="product-card-media">{product.thumbnail_url ? <img src={product.thumbnail_url} alt={product.title + " cover"} loading="lazy" /> : <div className="product-art"><span>K.</span><small>KAISALORA DIGITAL PRODUCT</small></div>}</div><div className="product-card-copy"><span className="product-card-kicker">DIGITAL DOWNLOAD</span><h2>{product.title}</h2><p>{product.description || "A digital resource from the KAISALORA marketplace."}</p><strong>{Number(product.price) === 0 ? "Free" : `${product.currency || "USD"} ${product.price}`}</strong></div></Link>)}</section>}
    </main>
  );
}
