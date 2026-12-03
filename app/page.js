import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

const categories = [
  "Templates",
  "Ebooks & Guides",
  "Graphics & Design",
  "AI Prompts",
  "Courses",
  "Software & Tools",
];

const features = [
  {
    number: "01",
    title: "Discover",
    description: "Explore digital products made to inspire your next idea.",
  },
  {
    number: "02",
    title: "Create",
    description: "Turn your knowledge and creativity into digital products.",
  },
  {
    number: "03",
    title: "Sell",
    description: "Build your digital store and reach customers worldwide.",
  },
];

export const metadata = {
  title: "KAISALORA — Create. Discover. Sell.",
  description: "Discover, create and sell digital products with KAISALORA.",
};

export default async function Home() {
  let user = null;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    user = data?.user || null;
  }

  return (
    <main>
      <header className="site-header">
        <a className="logo" href="/">KAISALORA<span>.</span></a>
        <nav>
          <a href="/explore">Explore</a>
          <a href="#categories">Categories</a>
          <a href="/sell">Sell on KAISALORA</a>
        </nav>
        <a className="login-button" href={user ? "/dashboard" : "/login"}>
          {user ? "My account" : "Sign in"}
        </a>
      </header>

      <section className="hero">
        <div className="eyebrow">THE GLOBAL DIGITAL MARKETPLACE</div>
        <h1>
          Your next big idea
          <br />
          starts <span>digitally.</span>
        </h1>
        <p>
          Discover useful digital products, unlock creativity,
          and share what you create with the world.
        </p>
        <div className="hero-actions">
          <a className="primary-button" href="/explore">Explore marketplace ↗</a>
          <a className="secondary-button" href="/sell">Start selling</a>
        </div>
        <div className="hero-note">CREATE. DISCOVER. SELL.</div>
      </section>

      <section className="section" id="categories">
        <div className="section-heading">
          <div>
            <div className="eyebrow">FIND YOUR NEXT RESOURCE</div>
            <h2>Explore categories</h2>
          </div>
          <span className="muted">Made for curious minds.</span>
        </div>
        <div className="category-grid">
          {categories.map((category, index) => (
            <a className="category-card" href="/explore" key={category}>
              <span className="category-number">0{index + 1}</span>
              <h3>{category}</h3>
              <span className="category-arrow">↗</span>
            </a>
          ))}
        </div>
      </section>

      <section className="section process" id="explore">
        <div className="eyebrow">SIMPLE BY DESIGN</div>
        <h2>One marketplace.<br />Endless possibilities.</h2>
        <div className="feature-grid">
          {features.map((feature) => (
            <article className="feature-card" key={feature.number}>
              <span>{feature.number}</span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="sell-section" id="sell">
        <div className="eyebrow">YOUR IDEAS HAVE VALUE</div>
        <h2>Made something useful?</h2>
        <p>Turn your digital creations into products people can discover.</p>
        <a className="primary-button" href="/sell">Become a creator ↗</a>
      </section>

      <footer>
        <a className="logo" href="/">KAISALORA<span>.</span></a>
        <p>Create. Discover. Sell.</p>
        <p>© 2026 KAISALORA. All rights reserved.</p>
      </footer>
    </main>
  );
}
