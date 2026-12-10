import HomeHeader from "./home-header";
import Link from "next/link";
import { Money } from "@/components/currency-provider";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const categories = [
  { name: "Templates", mark: "01", detail: "Organize work and ideas" },
  { name: "Ebooks & Guides", mark: "02", detail: "Learn something useful" },
  { name: "Graphics & Design", mark: "03", detail: "Creative assets and visuals" },
  { name: "AI Prompts", mark: "04", detail: "Ideas for AI workflows" },
  { name: "Courses", mark: "05", detail: "Build new skills" },
  { name: "Software & Tools", mark: "06", detail: "Tools for getting things done" },
];

const features = [
  { number: "01", title: "Discover", description: "Explore digital products and ideas from a marketplace built for a worldwide audience." },
  { number: "02", title: "Create", description: "Creators everywhere will be able to share original work with a global community." },
  { number: "03", title: "Sell", description: "Our goal is to help creators reach buyers around the world when seller onboarding and payouts are ready." },
];

export const metadata = {
  title: "KAISALORA — Create. Discover. Sell.",
  description: "A global digital marketplace vision connecting buyers and creators around the world. Discover useful digital products from KAISALORA.",
};

export default async function Home() {
  let user = null;
  let products = [];
  let siteSettings = {
    site_name: "KAISALORA",
    hero_title: "Good ideas deserve to go further.",
    hero_description: "Discover useful digital products, find tools for your next idea, and share what you create with the world.",
    tagline: "Create. Discover. Sell.",
  };

  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const [{ data: authData }, { data: productRows }, { data: homepageRow }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from("products")
        .select("id,title,description,price,currency,thumbnail_url")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(3),
      supabase.from("site_settings")
        .select("site_name,announcement_text,hero_title,hero_description,tagline")
        .eq("id", 1)
        .maybeSingle(),
    ]);

    user = authData?.user || null;
    siteSettings = { ...siteSettings, ...(homepageRow || {}) };
    products = (productRows || []).map(product => ({ ...product, cover_url: product.thumbnail_url || null }));
  }

  return (
    <main className="home-page">
      <HomeHeader user={!!user} siteName={siteSettings.site_name} />
      {siteSettings.announcement_text ? <div className="home-announcement" role="status">{siteSettings.announcement_text}</div> : null}

      <section className="hero home-hero">
        <div className="hero-orbit hero-orbit-one" />
        <div className="hero-orbit hero-orbit-two" />
        <div className="hero-content">
          <div className="hero-badge"><span /> KAISALORA · THE GLOBAL DIGITAL MARKETPLACE</div>
          <h1>{siteSettings.hero_title}</h1>
          <p>{siteSettings.hero_description}</p>
          <p className="global-market-note">For buyers and creators around the world. English is our primary language.</p>
          <div className="hero-actions">
            <Link className="primary-button" href="/explore">Explore marketplace <span>↗</span></Link>
          </div>
          <div className="hero-proof"><span>CREATE</span><i /> <span>DISCOVER</span><i /> <span>SELL</span></div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="visual-glow" />
          <div className="visual-window">
            <div className="visual-window-top"><span /><span /><span /><b>KAISALORA MARKETPLACE</b></div>
            <div className="visual-window-body">
              <div className="visual-kicker">A WORLD OF DIGITAL IDEAS</div>
              <div className="visual-heading">Make your next<br /><em>move count.</em></div>
              <div className="visual-lines"><span /><span /><span /></div>
              <div className="visual-mini-grid"><div>✳<small>CREATE</small></div><div>⌕<small>DISCOVER</small></div><div>↗<small>GROW</small></div></div>
            </div>
          </div>
          <div className="floating-chip chip-top">✦ Made for creators</div>
          <div className="floating-chip chip-bottom">Digital goods. Global ideas.</div>
        </div>
      </section>

      <section className="home-section home-categories" id="categories">
        <div className="section-heading">
          <div><div className="eyebrow">FIND YOUR NEXT RESOURCE</div><h2>Explore by category</h2></div>
          <Link className="text-link" href="/explore">Browse marketplace ↗</Link>
        </div>
        <div className="category-grid home-category-grid">
          {categories.map((category) => (
            <Link className="category-card home-category-card" href="/explore" key={category.name}>
              <span className="category-number">{category.mark}</span>
              <h3>{category.name}</h3>
              <p>{category.detail}</p>
              <span className="category-arrow">↗</span>
            </Link>
          ))}
        </div>
      </section>

      {products.length > 0 && (
        <section className="home-section home-featured">
          <div className="section-heading">
            <div><div className="eyebrow">A GOOD PLACE TO BEGIN</div><h2>Featured discoveries</h2></div>
            <Link className="text-link" href="/explore">See all products ↗</Link>
          </div>
          <div className="home-product-grid">
            {products.map((product) => (
              <Link className="home-product-card" href={`/product/${product.id}`} key={product.id}>
                <div className="home-product-image">{product.cover_url ? <img src={product.cover_url} alt={product.title + " cover"} loading="lazy" /> : <div className="home-product-placeholder">K.</div>}</div>
                <div className="home-product-info"><span>DIGITAL DOWNLOAD</span><h3>{product.title}</h3><strong><Money amount={product.price} currency={product.currency || "USD"} /></strong></div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="home-section home-process">
        <div className="eyebrow">SIMPLE BY DESIGN</div>
        <h2>One marketplace.<br /><span>Endless possibilities.</span></h2>
        <div className="feature-grid home-feature-grid">
          {features.map((feature) => (
            <article className="feature-card home-feature-card" key={feature.number}>
              <span>{feature.number}</span><h3>{feature.title}</h3><p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-creator-cta">
        <div className="cta-orb" />
        <div className="eyebrow">YOUR IDEAS HAVE VALUE</div>
        <h2>Make something<br /><span>worth sharing.</span></h2>
        <p>Build an original digital product and, as our marketplace grows, reach people and creators around the world.</p>
        <Link className="primary-button" href="/sell">Become a creator <span>↗</span></Link>
      </section>

      <footer className="home-footer">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <p>{siteSettings.tagline}</p>
        <div><Link href="/explore">Explore</Link><Link href="/creators">Creators</Link><Link href="/help">Help Center</Link><Link href="/contact">Contact Support</Link><Link href="/trust">Trust &amp; Safety</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div>
        <small>© 2026 KAISALORA. All rights reserved.</small>
      </footer>
    </main>
  );
}
