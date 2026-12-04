import HomeHeader from "./home-header";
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
  { number: "01", title: "Discover", description: "Find practical digital resources for your next project." },
  { number: "02", title: "Create", description: "Package your knowledge and creativity into useful products." },
  { number: "03", title: "Sell", description: "Build your creator space and share your work with the world." },
];

export const metadata = {
  title: "KAISALORA — Create. Discover. Sell.",
  description: "Discover useful digital products and share what you create with the world.",
};

export default async function Home() {
  let user = null;
  let products = [];
  let siteSettings = null;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const [{ data: authData }, { data }, { data: settings }] = await Promise.all([
      supabase.auth.getUser(),
      supabase.from("products")
        .select("id,title,description,price,currency,thumbnail_url")
        .eq("status", "published")
        .order("created_at", { ascending: false })
        .limit(3),
      supabase.from("site_settings")
        .select("announcement_text,hero_title,hero_description,tagline,site_name,logo_url,primary_color,accent_color,footer_text")
        .eq("id", 1)
        .maybeSingle(),
    ]);
    user = authData?.user || null;
    products = data || [];
    siteSettings = settings || null;
  }

  return (
    <main className="home-page" style={{ "--site-primary": siteSettings?.primary_color || "#111827", "--site-accent": siteSettings?.accent_color || "#8B5CF6" }}>
      <HomeHeader user={!!user} siteName={siteSettings?.site_name || "KAISALORA"} logoUrl={siteSettings?.logo_url || ""} />
      {siteSettings?.announcement_text ? <div className="home-announcement" role="status">{siteSettings.announcement_text}</div> : null}

      <section className="hero home-hero">
        <div className="hero-orbit hero-orbit-one" />
        <div className="hero-orbit hero-orbit-two" />
        <div className="hero-content">
          <div className="hero-badge"><span /> {siteSettings?.site_name || "KAISALORA"} · THE GLOBAL DIGITAL MARKETPLACE</div>
          <h1>{siteSettings?.hero_title || "Good ideas deserve to go further."}</h1>
          <p>{siteSettings?.hero_description || "Discover useful digital products, find tools for your next idea, and share what you create with the world."}</p>
          <div className="hero-actions">
            <a className="primary-button" href="/explore">Explore marketplace <span>↗</span></a>
            <a className="secondary-button" href="/sell">Start selling</a>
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
          <a className="text-link" href="/explore">Browse marketplace ↗</a>
        </div>
        <div className="category-grid home-category-grid">
          {categories.map((category) => (
            <a className="category-card home-category-card" href="/explore" key={category.name}>
              <span className="category-number">{category.mark}</span>
              <h3>{category.name}</h3>
              <p>{category.detail}</p>
              <span className="category-arrow">↗</span>
            </a>
          ))}
        </div>
      </section>

      {products.length > 0 && (
        <section className="home-section home-featured">
          <div className="section-heading">
            <div><div className="eyebrow">A GOOD PLACE TO BEGIN</div><h2>Featured discoveries</h2></div>
            <a className="text-link" href="/explore">See all products ↗</a>
          </div>
          <div className="home-product-grid">
            {products.map((product) => (
              <a className="home-product-card" href={`/product/${product.id}`} key={product.id}>
                <div className="home-product-image">{product.thumbnail_url ? <img src={product.thumbnail_url} alt={product.title + " cover"} loading="lazy" /> : <div className="home-product-placeholder">K.</div>}</div>
                <div className="home-product-info"><span>DIGITAL DOWNLOAD</span><h3>{product.title}</h3><strong>{Number(product.price) === 0 ? "Free" : `${product.currency || "USD"} ${product.price}`}</strong></div>
              </a>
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
        <p>Start with one useful idea. Build it into a digital product and let the world discover it.</p>
        <a className="primary-button" href="/sell">Become a creator <span>↗</span></a>
      </section>

      <footer className="home-footer">
        <a className="logo" href="/">{siteSettings?.logo_url ? <img src={siteSettings.logo_url} alt={siteSettings?.site_name || "KAISALORA"} style={{ maxHeight: 36, maxWidth: 180, objectFit: "contain" }} /> : <>{siteSettings?.site_name || "KAISALORA"}<span>.</span></>}</a>
        <p>{siteSettings?.tagline || "Create. Discover. Sell."}</p>
        <div><a href="/explore">Explore</a><a href="/creators">Creators</a><a href="/sell">Sell</a><a href="/help">Help</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
        <small>{siteSettings?.footer_text || `© 2026 ${siteSettings?.site_name || "KAISALORA"}. All rights reserved.`}</small>
      </footer>
    </main>
  );
}
