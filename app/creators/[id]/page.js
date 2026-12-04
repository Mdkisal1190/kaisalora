"import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import StartConversationButton from "@/app/messages/start-conversation-button";

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) return { title: "Creator | KAISALORA" };
  const supabase = await createClient();
  const { data } = await supabase.from("creators").select("store_name,bio").eq("id", id).eq("application_status", "approved").maybeSingle();
  return { title: data?.store_name ? `${data.store_name} | KAISALORA` : "Creator | KAISALORA", description: data?.bio || "Discover digital products from this KAISALORA creator." };
}

export default async function CreatorPublicProfilePage({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) return <main className="page-shell"><section className="empty-state"><h1>Creator profiles are being prepared</h1><Link href="/">Back home</Link></section></main>;
  const supabase = await createClient();
  const [{ data: creator }, { data: products }, { data: { user } }] = await Promise.all([
    supabase.from("creators").select("id,store_name,bio,website,avatar_url,is_verified,skills,country,portfolio_url,created_at").eq("id", id).eq("application_status", "approved").maybeSingle(),
    supabase.from("products").select("id,title,description,price,currency,thumbnail_url,created_at").eq("seller_id", id).eq("status", "published").order("created_at", { ascending: false }).limit(60),
    supabase.auth.getUser()
  ]);
  if (!creator) notFound();
  const safeLink = value => {
    try { const parsed = new URL(value); return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : null; }
    catch { return null; }
  };
  const website = safeLink(creator.website);
  const portfolio = safeLink(creator.portfolio_url);
  const memberSince = creator.created_at ? new Date(creator.created_at).toLocaleDateString("en", { month: "long", year: "numeric" }) : "KAISALORA member";
  const initials = (creator.store_name || "K").trim().slice(0, 1).toUpperCase();
  const isOwnProfile = user?.id === creator.id;

  return <main className="page-shell creator-public-page creator-marketplace-profile">
    <header className="site-header">
      <Link className="logo" href="/">KAISALORA<span>.</span></Link>
      <nav><Link href="/explore">Explore</Link><Link href="/creators">Creators</Link><Link href="/messages">Messages</Link><Link href="/sell">Sell</Link></nav>
      <Link className="login-button" href="/dashboard">My account</Link>
    </header>

    <div className="creator-profile-cover"><span>CREATOR PROFILE</span></div>
    <section className="creator-profile-layout">
      <div className="creator-profile-main">
        <section className="creator-profile-card">
          <div className="creator-profile-identity">
            <div className="creator-public-avatar creator-profile-avatar">{creator.avatar_url ? <img src={creator.avatar_url} alt={creator.store_name + " profile"} /> : <span>{initials}</span>}</div>
            <div className="creator-profile-name">
              <div className="eyebrow">KAISALORA CREATOR</div>
              <h1>{creator.store_name || "KAISALORA Creator"}{creator.is_verified && <span className="creator-verified">Verified creator</span>}</h1>
              <p>{creator.country || "Digital creator"} <span>·</span> Member since {memberSince}</p>
            </div>
          </div>
          <div className="creator-profile-stats">
            <div><strong>{products?.length || 0}</strong><span>Published products</span></div>
            <div><strong>{creator.skills?.length || 0}</strong><span>Listed skills</span></div>
            <div><strong>{creator.is_verified ? "Verified" : "Creator"}</strong><span>Account status</span></div>
          </div>
        </section>

        <section className="creator-profile-section">
          <div className="creator-profile-section-title"><h2>About this creator</h2>{isOwnProfile && <Link href="/creator">Edit profile</Link>}</div>
          <p className="creator-profile-bio">{creator.bio || "This creator shares practical digital resources on KAISALORA. Check out the published products below."}</p>
          {creator.skills?.length > 0 && <div className="creator-profile-skills-block"><h3>Skills and expertise</h3><div className="creator-public-skills">{creator.skills.map(skill => <span key={skill}>{skill}</span>)}</div></div>}
          {(website || portfolio) && <div className="creator-profile-external-links"><h3>More from this creator</h3>{website && <a href={website} target="_blank" rel="noopener noreferrer">Personal website ↗</a>}{portfolio && <a href={portfolio} target="_blank" rel="noopener noreferrer">Portfolio ↗</a>}</div>}
        </section>

        <section className="creator-public-products creator-profile-section">
          <div className="section-heading"><div><div className="eyebrow">CREATOR PORTFOLIO</div><h2>Published products</h2></div><span>{products?.length || 0} items</span></div>
          {!products?.length ? <div className="empty-state"><h2>No published products yet</h2><p>New products from this creator will appear here after approval.</p></div> : (
            <div className="home-product-grid">
              {products.map(product => <Link className="home-product-card" href={`/product/${product.id}`} key={product.id}>
                <div className="home-product-image">{product.thumbnail_url ? <img src={product.thumbnail_url} alt={product.title + " cover"} loading="lazy" /> : <div className="home-product-placeholder">K.</div>}</div>
                <div className="home-product-info"><span>DIGITAL DOWNLOAD</span><h3>{product.title}</h3><strong>{Number(product.price) === 0 ? "Free" : `${product.currency || "USD"} ${product.price}`}</strong></div>
              </Link>)}
            </div>
          )}
        </section>
      </div>

      <aside className="creator-profile-sidebar">
        <div className="creator-contact-card">
          <div className="eyebrow">CONNECT WITH CREATOR</div>
          <h2>Have a question?</h2>
          <p>Send a private message to ask about a product or discuss your requirements.</p>
          {!isOwnProfile && <StartConversationButton creatorId={creator.id} currentUserId={user?.id || null} />}
          {isOwnProfile && <Link className="primary-button" href="/creator">Manage your profile</Link>}
          <div className="creator-contact-divider"></div>
          <div className="creator-contact-facts"><span><b>Member since</b>{memberSince}</span><span><b>Published products</b>{products?.length || 0}</span><span><b>Profile status</b>{creator.is_verified ? "Verified" : "Public creator"}</span></div>
        </div>
        <div className="creator-profile-safety"><strong><span>✓</span> Shop with confidence</strong><p>Keep conversations and product questions inside KAISALORA. Only purchase through the platform.</p></div>
      </aside>
    </section>
    <footer className="home-footer"><Link className="logo" href="/">KAISALORA<span>.</span></Link><p>Create. Discover. Sell.</p><Link href="/creators">All creators</Link></footer>
  </main>;
}
