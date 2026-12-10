import Link from "next/link";

export const metadata = {
  title: "Global creator community | KAISALORA",
  description: "KAISALORA aims to welcome creators from around the world. Registration is being prepared.",
};

export default function CreatorsPage() {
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
        <p>KAISALORA&apos;s long-term goal is to let digital creators from every country share original products with buyers worldwide. English is our primary website language.</p>
        <div className="help-notice">
          <strong>Creator registration is being prepared</strong>
          <p>Applications, public listings, earnings and payouts are not open yet. We must first complete creator approval, country eligibility, payment settlement, legal and buyer-protection requirements.</p>
        </div>
        <p>We will publish supported countries and payout methods before opening seller registration. No application or payout information is being collected on this page.</p>
        <Link className="primary-button" href="/explore">Explore KAISALORA</Link>
        <Link className="secondary-button" href="/sell">Learn about selling</Link>
      </section>
    </main>
  );
}
