import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import ExploreBrowser from "./explore-browser";

export const metadata = {
  title: "Explore digital products | KAISALORA",
  description: "Discover useful digital templates, guides and creative resources on KAISALORA."
};

export default async function ExplorePage() {
  let products = [];
  let unavailable = false;
  let signedIn = false;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const [{ data: { user } }, { data, error }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from("products")
        .select("id,title,description,price,currency,cover_image_path")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(60)
    ]);
    signedIn = Boolean(user);
    if (error) unavailable = true;
    else {
      const rows = data || [];
      const coverPaths = [...new Set(rows.map(product => product.cover_image_path).filter(Boolean))];
      let coverByPath = new Map();
      if (coverPaths.length) {
        const { data: signedCovers } = await supabase.storage
          .from("kaisalvora-media")
          .createSignedUrls(coverPaths, 3600);
        coverByPath = new Map((signedCovers || []).map(item => [item.path, item.signedUrl]));
      }
      products = rows.map(product => ({
        ...product,
        cover_url: product.cover_image_path ? coverByPath.get(product.cover_image_path) || null : null,
      }));
    }
  } else unavailable = true;

  return (
    <main className="page-shell explore-page">
      <header className="site-header explore-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/">Home</Link><Link href="/creators">Creators</Link><Link href="/sell">Sell on KAISALORA</Link></nav>
        <Link className="login-button" href={signedIn ? "/dashboard" : "/login"}>{signedIn ? "My account" : "Sign in"}</Link>
      </header>

      <section className="explore-hero">
        <div className="eyebrow">THE KAISALORA MARKETPLACE</div>
        <h1>Find your next <span>great idea.</span></h1>
        <p>Discover practical digital products made to help you learn, create and grow.</p>
        <div className="explore-hero-note"><span>CURATED DIGITAL RESOURCES</span><i /> <span>INSTANT ACCESS TO FREE ITEMS</span></div>
        <div className="explore-hero-orb" />
      </section>

      {unavailable ? (
        <section className="empty-state"><h2>Marketplace is being prepared</h2><p>Product browsing will appear here when the marketplace database is connected.</p></section>
      ) : products.length === 0 ? (
        <section className="empty-state"><h2>New ideas are coming</h2><p>No published products yet. Check back soon.</p><Link className="primary-button" href="/sell">Learn about selling</Link></section>
      ) : (
        <div className="explore-catalogue">
          <ExploreBrowser products={products} />
        </div>
      )}

      <footer className="explore-footer"><Link className="logo" href="/">KAISALORA<span>.</span></Link><span>Create. Discover. Sell.</span><Link href="/sell">Start selling</Link></footer>
    </main>
  );
}
