import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = {
  title: "Creators | KAISALORA",
  description: "Meet creators and discover their published digital products on KAISALORA."
};

export default async function CreatorsPage() {
  let creators = [];
  let unavailable = false;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("creators")
      .select("id,store_name,bio,avatar_url,is_verified")
      .eq("application_status", "approved")
      .order("created_at", { ascending: false })
      .limit(60);
    if (error) unavailable = true;
    else creators = data || [];
  } else unavailable = true;

  return (
    <main className="page-shell creators-page">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/">Home</Link><Link href="/explore">Explore</Link><Link href="/sell">Sell on KAISALORA</Link></nav>
        <Link className="login-button" href="/dashboard">My account</Link>
      </header>
      <section className="creators-hero">
        <div className="eyebrow">THE PEOPLE BEHIND THE PRODUCTS</div>
        <h1>Meet the <span>creators.</span></h1>
        <p>Discover independent creators and explore the digital products they share with the world.</p>
      </section>
      {unavailable ? (
        <section className="empty-state"><h2>Creators are temporarily unavailable</h2><p>Please try again later.</p></section>
      ) : creators.length === 0 ? (
        <section className="empty-state"><h2>Creator profiles are on the way</h2><p>Approved creators will appear here.</p></section>
      ) : (
        <section className="creator-directory-grid">
          {creators.map(creator => (
            <Link className="creator-directory-card" href={`/creators/${creator.id}`} key={creator.id}>
              <div className="creator-directory-avatar">{creator.avatar_url ? <img src={creator.avatar_url} alt="" /> : <span>{(creator.store_name || "K").slice(0,1).toUpperCase()}</span>}</div>
              <div className="creator-directory-copy">
                <h2>{creator.store_name || "KAISALORA Creator"}{creator.is_verified && <span className="creator-verified">Verified</span>}</h2>
                <p>{creator.bio || "Discover this creator's published digital products."}</p>
                <span className="creator-directory-link">View creator profile ↗</span>
              </div>
            </Link>
          ))}
        </section>
      )}
      <footer className="explore-footer"><Link className="logo" href="/">KAISALORA<span>.</span></Link><span>Create. Discover. Sell.</span><Link href="/explore">Explore products</Link></footer>
    </main>
  );
}
