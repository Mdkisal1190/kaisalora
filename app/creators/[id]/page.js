import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) return { title: "Creator | KAISALORA" };
  const supabase = await createClient();
  const { data } = await supabase.from("creators").select("store_name").eq("id", id).eq("application_status", "approved").maybeSingle();
  return { title: data?.store_name ? `${data.store_name} | KAISALORA` : "Creator | KAISALORA" };
}

export default async function CreatorPublicProfilePage({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) return <main className="page-shell"><section className="empty-state"><h1>Creator profiles are being prepared</h1><Link href="/">Back home</Link></section></main>;
  const supabase = await createClient();
  const [{ data: creator }, { data: products }] = await Promise.all([
    supabase.from("creators").select("id,store_name,bio,website,avatar_url,is_verified").eq("id", id).eq("application_status", "approved").maybeSingle(),
    supabase.from("products").select("id,title,description,price,currency,thumbnail_url").eq("seller_id", id).eq("status", "published").order("created_at", { ascending: false }).limit(60)
  ]);
  if (!creator) notFound();
  const safeWebsite = (() => {
    try {
      const parsed = new URL(creator.website);
      return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : null;
    } catch { return null; }
  })();

  return (
    <main className="page-shell creator-public-page">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/creators">Creators</Link><Link href="/sell">Sell</Link></nav>
        <Link className="login-button" href="/dashboard">My account</Link>
      </header>
      <section className="creator-public-hero">
        <div className="creator-public-avatar">{creator.avatar_url ? <img src={creator.avatar_url} alt="" /> : <span>{(creator.store_name || "K").slice(0,1).toUpperCase()}</span>}</div>
        <div className="creator-public-copy">
          <div className="eyebrow">KAISALORA CREATOR</div>
          <h1>{creator.store_name || "KAISALORA Creator"}{creator.is_verified && <span className="creator-verified">Verified</span>}</h1>
          <p>{creator.bio || "This creator shares practical digital resources on KAISALORA."}</p>
          {safeWebsite && <a className="creator-website-link" href={safeWebsite} target="_blank" rel="noopener noreferrer">Visit website ↗</a>}
        </div>
      </section>
      <section className="creator-public-products">
        <div className="section-heading"><div><div className="eyebrow">MADE BY THIS CREATOR</div><h2>Published products</h2></div><span>{products?.length || 0} products</span></div>
        {!products?.length ? <div className="empty-state"><h2>No published products yet</h2><p>New products from this creator will appear here after approval.</p></div> : (
          <div className="home-product-grid">
            {products.map(product => (
              <Link className="home-product-card" href={`/product/${product.id}`} key={product.id}>
                <div className="home-product-image">{product.thumbnail_url ? <img src={product.thumbnail_url} alt={product.title + " cover"} loading="lazy" /> : <div className="home-product-placeholder">K.</div>}</div>
                <div className="home-product-info"><span>DIGITAL DOWNLOAD</span><h3>{product.title}</h3><strong>{Number(product.price) === 0 ? "Free" : `${product.currency || "USD"} ${product.price}`}</strong></div>
              </Link>
            ))}
          </div>
        )}
      </section>
      <footer className="home-footer"><Link className="logo" href="/">KAISALORA<span>.</span></Link><p>Create. Discover. Sell.</p><Link href="/creators">All creators</Link></footer>
    </main>
  );
}
