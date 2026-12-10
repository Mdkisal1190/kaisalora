import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import FreeClaimButton from "./free-claim-button";
import StartConversationButton from "../../messages/start-conversation-button";
import { CurrencySelector, Money } from "@/components/currency-provider";

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) return { title: "Product | KAISALORA" };
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("title,description").eq("id", id).eq("status", "published").maybeSingle();
  return {
    title: data?.title ? `${data.title} | KAISALORA` : "Product | KAISALORA",
    description: data?.description || "Discover useful digital products on KAISALORA.",
  };
}

export default async function ProductPage({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) {
    return <main className="page-shell"><header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><Link href="/explore">Explore</Link></header><section className="empty-state"><h1>Marketplace is being prepared</h1><p>Product information will be available once the marketplace is connected.</p></section></main>;
  }

  const supabase = await createClient();
  const { data: product, error } = await supabase.from("products")
    .select("id,title,description,price,currency,created_at,seller_id,thumbnail_url")
    .eq("id", id).eq("status", "published").maybeSingle();
  if (error || !product) notFound();

  const [{ data: { user } }, { data: creator }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("creators").select("id,store_name").eq("id", product.seller_id).eq("application_status", "approved").maybeSingle()
  ]);
  const coverUrl = product.thumbnail_url || null;
  const isFree = Number(product.price) === 0;

  return <main className="page-shell product-page">
    <header className="site-header product-header">
      <Link className="logo" href="/">KAISALORA<span>.</span></Link>
      <nav><Link href="/explore">Explore</Link><Link href="/messages">Messages</Link><Link href="/sell">Sell on KAISALORA</Link><Link href="/trust">Trust &amp; Safety</Link></nav>
      <CurrencySelector />
      {user ? <Link className="login-button" href="/dashboard">My account</Link> : <Link className="login-button" href={`/login?next=${encodeURIComponent("/product/" + id)}`}>Sign in</Link>}
    </header>
    <div className="product-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/explore">Explore</Link><span>/</span><span>{product.title}</span></div>
    <section className="product-detail product-detail-premium">
      <div className="product-detail-visual">
        <div className="product-detail-media">
          {coverUrl ? <img src={coverUrl} alt={product.title + " cover"} /> : <div className="product-detail-art"><span>K.</span><small>KAISALORA DIGITAL PRODUCT</small></div>}
        </div>
        <div className="product-visual-caption"><span className="product-live-dot" /> DIGITAL DOWNLOAD <span>•</span> INSTANT ACCESS</div>
      </div>
      <div className="product-detail-copy product-detail-premium-copy">
        <div className="eyebrow">THE KAISALORA MARKETPLACE</div>
        <h1>{product.title}</h1>
        <div className="product-detail-price"><Money amount={product.price} currency={product.currency || "BDT"} /></div>
        <p className="product-long-description">{product.description || "A useful digital resource from the KAISALORA marketplace."}</p>
        <div className="product-benefits">
          <div><span>✓</span><p><strong>Digital product</strong><small>No physical item will be shipped.</small></p></div>
          <div><span>✓</span><p><strong>Secure access</strong><small>Files are delivered through your KAISALORA account.</small></p></div>
          <div><span>✓</span><p><strong>Made to be useful</strong><small>Explore the product details before continuing.</small></p></div>
        </div>
        {isFree
          ? <div className="product-checkout-panel"><div><strong>Free claim is being prepared</strong><small>Free products will be claimable after the secure order system is aligned with the live database.</small></div><FreeClaimButton /></div>
          : <div className="product-checkout-panel"><div><strong>Paid checkout is being prepared</strong><small>Payments are temporarily unavailable while order and payment security are aligned. No payment will be collected yet.</small></div><button className="primary-button" disabled>Coming soon</button></div>}
        {creator ? <div className="product-creator-contact"><span>Questions about this creator’s products?</span><strong>{creator.store_name || "KAISALORA Creator"}</strong><Link className="product-seller-profile-link" href={"/creators/" + creator.id}>View seller profile and all products ↗</Link><small>Opens a general creator chat; this product is not automatically attached to the conversation yet.</small><StartConversationButton creatorId={creator.id} currentUserId={user?.id || null} /></div> : null}
        <Link className="product-back-link" href="/explore">← Back to all products</Link>
      </div>
    </section>
    <section className="product-trust-strip"><div><strong>CREATE.</strong><span>Tools for your next idea.</span></div><div><strong>DISCOVER.</strong><span>Find practical digital resources.</span></div><div><strong>SELL.</strong><span>Share your work with the world.</span></div></section>
    <footer className="product-page-footer"><Link className="logo" href="/">KAISALORA<span>.</span></Link><span>Create. Discover. Sell.</span><Link href="/trust">Trust &amp; Safety</Link><Link href="/explore">Explore marketplace ↗</Link></footer>
  </main>;
}
