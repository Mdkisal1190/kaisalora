import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = {
  title: "Global creator community | KAISALORA",
  description: "Discover approved digital-product creators on KAISALORA. Public seller registration is being prepared.",
};

export default async function CreatorsPage() {
  let creators = [];
  let unavailable = false;

  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data, error } = await supabase.from("creators")
      .select("id,store_name,bio,avatar_url,country,is_verified")
      .eq("application_status", "approved")
      .order("store_name", { ascending: true })
      .limit(60);
    if (error) unavailable = true;
    else creators = data || [];
  } else unavailable = true;

  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/sell">Sell</Link><Link href="/help">Help</Link></nav>
        <Link className="login-button" href="/dashboard">My account</Link>
      </header>
      <section className="page-intro">
        <div className="eyebrow">CREATORS AROUND THE WORLD</div>
        <h1>A global marketplace starts with creators everywhere.</h1>
        <p>Discover approved creators and their published digital products. English is our primary website language.</p>
        <div className="help-notice">
          <strong>Public seller registration is not open yet</strong>
          <p>Applications, public seller onboarding, earnings and payouts remain gated while country eligibility, legal requirements, payment settlement and buyer protection are prepared. Existing approved public creator profiles may be browsed below.</p>
        </div>
      </section>

      {unavailable ? (
        <section className="empty-state"><h2>Creator directory is being prepared</h2><p>Creator profiles will appear when the marketplace database is available.</p></section>
      ) : creators.length ? (
        <section className="creator-directory-grid" aria-label="Approved KAISALORA creators">
          {creators.map(creator => (
            <Link className="creator-profile-card creator-directory-card" href={"/creators/" + creator.id} key={creator.id}>
              <div className="creator-profile-identity">
                <div className="creator-avatar creator-profile-avatar">
                  {creator.avatar_url ? <img src={creator.avatar_url} alt="" loading="lazy" /> : <span>{(creator.store_name || "K").slice(0, 1).toUpperCase()}</span>}
                </div>
                <div className="creator-profile-name">
                  <div className="eyebrow">APPROVED CREATOR</div>
                  <h2>{creator.store_name || "KAISALORA Creator"} {creator.is_verified ? <span className="creator-verified-mark" aria-label="Verified creator">✓</span> : null}</h2>
                  <p>{creator.country || "Global creator"}</p>
                </div>
              </div>
              <p className="creator-directory-bio">{creator.bio || "Explore this creator’s digital products and public store."}</p>
              <span className="creator-directory-link">View creator store ↗</span>
            </Link>
          ))}
        </section>
      ) : (
        <section className="empty-state"><h2>Creator stores are coming</h2><p>Approved public creator profiles will appear here when available.</p><Link className="primary-button" href="/explore">Explore products</Link></section>
      )}
      <footer className="explore-footer"><Link className="logo" href="/">KAISALORA<span>.</span></Link><span>Create. Discover. Sell.</span><Link href="/sell">Learn about selling</Link></footer>
    </main>
  );
}
