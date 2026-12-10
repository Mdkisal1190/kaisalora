import Link from "next/link";

export const metadata = {
  title: "Contact — KAISALORA",
  description: "Find the current support information and marketplace status for KAISALORA.",
};

const topics = [
  {
    title: "Downloads and purchases",
    detail: "Open My account and check My purchases & downloads. Keep your order reference and product name ready.",
    href: "/dashboard",
    action: "Open my account",
  },
  {
    title: "Creator applications",
    detail: "Public creator registration and product uploads are not open yet. Read the current selling status before preparing an application.",
    href: "/sell",
    action: "View selling status",
  },
  {
    title: "General questions",
    detail: "Check the Help & FAQ page for current information about browsing, accounts, downloads and marketplace availability.",
    href: "/help",
    action: "Read Help & FAQ",
  },
];

export default function ContactPage() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/sell">Sell</Link><Link href="/help">Help</Link></nav>
        <Link className="login-button" href="/dashboard">My account</Link>
      </header>

      <section className="page-heading">
        <div className="eyebrow">KAISALORA SUPPORT</div>
        <h1>Support information.</h1>
        <p>KAISALORA is preparing an official business support channel before public commercial launch.</p>
      </section>

      <section className="content-panel" aria-label="KAISALORA support information">
        <div className="help-notice">
          <strong>Official support contact is being prepared</strong>
          <p>We will publish a dedicated business contact channel after the marketplace&apos;s operating arrangements are finalized. Until then, use the Help &amp; FAQ page for current feature information. Do not send money, passwords, one-time codes or identity documents to unofficial accounts claiming to represent KAISALORA.</p>
          <Link className="text-link" href="/help">Read Help &amp; FAQ ↗</Link>
        </div>

        <div className="help-topic">
          <div className="help-questions">
            {topics.map((topic) => (
              <article className="help-question" key={topic.title}>
                <h2>{topic.title}</h2>
                <p>{topic.detail}</p>
                <Link className="text-link" href={topic.href}>{topic.action} ↗</Link>
              </article>
            ))}
          </div>
        </div>

        <div className="help-notice">
          <strong>Keep your account safe</strong>
          <p>Never share your password, one-time code or full payment credentials. For an order issue, keep only the product name and order reference ready.</p>
        </div>
      </section>

      <footer className="home-footer">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <p>Create. Discover. Sell.</p>
        <div><Link href="/explore">Explore</Link><Link href="/sell">Sell</Link><Link href="/help">Help</Link><Link href="/contact">Contact</Link><Link href="/trust">Trust &amp; Safety</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div>
        <small>© 2026 KAISALORA. All rights reserved.</small>
      </footer>
    </main>
  );
}
