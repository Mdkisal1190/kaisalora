import Link from "next/link";

export const metadata = {
  title: "Sell worldwide | KAISALORA",
  description: "KAISALORA&apos;s goal is to welcome digital creators from around the world. Seller onboarding is being prepared.",
};

export default function SellPage() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/">Home</Link></nav>
        <Link className="login-button" href="/login">Sign in</Link>
      </header>
      <section className="page-intro">
        <div className="eyebrow">A WORLDWIDE CREATOR COMMUNITY</div>
        <h1>Share your digital work with the world.</h1>
        <p>KAISALORA&apos;s goal is to welcome creators and digital-product sellers from every country, so they can reach buyers around the world.</p>
        <div className="help-notice">
          <strong>Seller onboarding is not open yet</strong>
          <p>We are preparing creator approval, marketplace rules, supported-country checks, payment settlement and payouts before accepting public seller registrations. No country is being promised as payment-ready today.</p>
        </div>
        <p>Our primary website language is English. When global seller onboarding opens, eligibility and payout options will be clearly explained for each supported country.</p>
        <Link className="primary-button" href="/explore">Explore products</Link>
      </section>
    </main>
  );
}
