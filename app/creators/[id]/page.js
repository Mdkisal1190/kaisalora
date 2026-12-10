import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import StartConversationButton from "../../messages/start-conversation-button";

function safeExternalUrl(value) {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : null;
  } catch {
    return null;
  }
}

function formatPrice(product) {
  if (Number(product.price) === 0) return "Free";
  return `${product.currency || "USD"} ${Number(product.price).toLocaleString("en", { maximumFractionDigits: 2 })}`;
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) return { title: "Creator | KAISALORA" };
  const supabase = await createClient();
  const { data } = await supabase.from("creators")
    .select("store_name,bio")
    .eq("id", id)
    .eq("application_status", "approved")
    .maybeSingle();
  return {
    title: data?.store_name ? `${data.store_name} | KAISALORA Creators` : "Creator | KAISALORA",
    description: data?.bio || "Discover digital products from a KAISALORA creator."
  };
}

export default async function CreatorProfilePage({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) {
    return <main className="page-shell"><section className="empty-state"><h1>Creator profiles are being prepared</h1><Link href="/creators">Back to creators</Link></section></main>;
  }

  const supabase = await createClient();
  const [{ data: creator, error: creatorError }, { data: { user } }] = await Promise.all([
    supabase.from("creators")
      .select("id,store_name,bio,website,avatar_url,is_verified,skills,country,portfolio_url")
      .eq("id", id)
      .eq("application_status", "approved")
      .maybeSingle(),
    supabase.auth.getUser()
  ]);

  if (creatorError || !creator) notFound();

  const { data: products, error: productsError } = await supabase.from("products")
    .select("id,title,description,price,currency,thumbnail_url,created_at")
    .eq("seller_id", creator.id)
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .limit(60);

  const website = safeExternalUrl(creator.website);
  const portfolio = safeExternalUrl(creator.portfolio_url);
  const productRows = products || [];

  return (
    <main className="page-shell creator-marketplace-profile">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/creators">Creators</Link><Link href="/messages">Messages</Link></nav>
        <Link className="login-button" href={user ? "/dashboard" : "/login"}>{user ? "My account" : "Sign in"}</Link>
      </header>

      <div className="creator-profile-cover"><span>KAISALORA CREATOR STORE</span></div>
      <div className="creator-profile-layout">
        <div className="creator-profile-main">
          <section className="creator-profile-card">
            <div className="creator-profile-identity">
              <div className="creator-avatar creator-profile-avatar">
                {creator.avatar_url ? <img src={creator.avatar_url} alt="" /> : <span>{(creator.store_name || "K").slice(0, 1).toUpperCase()}</span>}
              </div>
              <div className="creator-profile-name">
                <div className="eyebrow">CREATOR STORE</div>
                <h1>{creator.store_name || "KAISALORA Creator"} {creator.is_verified ? <span className="creator-verified-mark" aria-label="Verified creator">✓</span> : null}</h1>
                <p>{creator.country ? creator.country : "Global creator"} <span>·</span> Digital products on KAISALORA</p>
              </div>
            </div>
            <div className="creator-profile-stats">
              <div><strong>{productRows.length}</strong><span>Published products</span></div>
              <div><strong>Worldwide</strong><span>Digital marketplace</span></div>
            </div>
          </section>

          <section className="creator-profile-section">
            <h2>About this creator</h2>
            <p className="creator-profile-bio">{creator.bio || "This creator has not added a store description yet."}</p>
            {Array.isArray(creator.skills) && creator.skills.length ? <div className="creator-profile-skills-block"><h3>Skills and focus</h3><div className="creator-profile-skills">{creator.skills.slice(0, 12).map(skill => <span key={skill}>{skill}</span>)}</div></div> : null}
            {website || portfolio ? <div className="creator-profile-external-links"><h3>More from this creator</h3>{website ? <a href={website} target="_blank" rel="noopener noreferrer">Website ↗</a> : null}{portfolio ? <a href={portfolio} target="_blank" rel="noopener noreferrer">Portfolio ↗</a> : null}</div> : null}
          </section>

          <section className="creator-profile-section creator-public-products">
            <div className="creator-profile-section-title"><h2>Published products</h2><span>{productRows.length} items</span></div>
            {productsError ? <div className="empty-state"><p>Products could not be loaded right now.</p></div> : productRows.length ? (
              <div className="home-product-grid">
                {productRows.map(product => (
                  <Link className="product-card" href={"/product/" + product.id} key={product.id}>
                    <div className="product-card-media">
                      {product.thumbnail_url ? <img src={product.thumbnail_url} alt={product.title + " cover"} loading="lazy" /> : <div className="product-art"><span>K.</span><small>KAISALORA DIGITAL PRODUCT</small></div>}
                    </div>
                    <div className="product-card-copy">
                      <h2>{product.title}</h2>
                      <p>{product.description || "A digital product from this creator."}</p>
                      <div className="explore-card-bottom"><strong>{formatPrice(product)}</strong><span>View details ↗</span></div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : <div className="empty-state"><h3>No published products yet</h3><p>Published products from this creator will appear here.</p></div>}
          </section>
        </div>

        <aside className="creator-profile-sidebar">
          <section className="creator-contact-card">
            <div className="eyebrow">CONTACT THE CREATOR</div>
            <h2>Have a product question?</h2>
            <p>Start a private conversation with this approved creator about their digital products.</p>
            <StartConversationButton creatorId={creator.id} currentUserId={user?.id || null} />
            <div className="creator-contact-divider" />
            <div className="creator-contact-facts"><span><b>Marketplace</b> KAISALORA</span><span><b>Product type</b> Digital downloads</span><span><b>Profile</b> Public creator store</span></div>
          </section>
          <section className="creator-profile-safety"><strong><span>✓</span> Shop with care</strong><p>Review product details before claiming or purchasing. KAISALORA payments and payouts remain subject to availability and approval.</p></section>
        </aside>
      </div>
      <footer className="explore-footer"><Link className="logo" href="/">KAISALORA<span>.</span></Link><span>Create. Discover. Sell.</span><Link href="/explore">Explore products</Link></footer>
    </main>
  );
}
