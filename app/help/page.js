import Link from "next/link";

export const metadata = {
  title: "Help & FAQ — KAISALORA",
  description: "Find answers about discovering products and accessing eligible digital downloads on KAISALORA.",
};

const topics = [
  {
    title: "Using the marketplace",
    items: [
      ["How do I find a product?", "Open Explore, browse the published products, or use the search box. You can sort products by newest or by price."],
      ["What am I buying?", "KAISALORA lists digital products such as templates, guides and other downloadable resources. No physical item is shipped."],
      ["Can I sell products as a creator?", "Public creator registration and uploads are not open yet. KAISALORA is currently owner-managed while creator approval, storage and payout systems are being prepared."],
    ],
  },
  {
    title: "Purchases and downloads",
    items: [
      ["Can I pay online right now?", "Paid checkout is not enabled. Product pages show a notice while payments are being prepared. You will not be charged through those pages."],
      ["Can I claim free products right now?", "Free claims are temporarily unavailable while the secure order process is being aligned with the live database."],
      ["Where can I find my files?", "Sign in and open My account. Eligible completed purchases with downloadable files appear under My purchases & downloads."],
      ["Why does a download link expire?", "Download links are temporary for security. If a link expires, return to My account and open the relevant completed purchase to request a fresh link."],
      ["Can I download a paid product?", "Only after paid checkout is officially enabled and the order is marked completed after server-side payment verification."],
    ],
  },
  {
    title: "Accounts and support",
    items: [
      ["Are private messages available?", "The messaging feature is not available yet because its database tables and access policies are still being prepared."],
      ["How can I contact support?", "Use the Contact page. Never share your password, one-time code or private payment credentials."],
    ],
  },
];

export default function HelpPage() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/sell">Sell</Link><Link href="/contact">Contact</Link></nav>
        <Link className="login-button" href="/dashboard">My account</Link>
      </header>

      <section className="page-heading">
        <div className="eyebrow">KAISALORA SUPPORT</div>
        <h1>Help &amp; frequently asked questions.</h1>
        <p>Clear answers about browsing, accounts and digital downloads.</p>
      </section>

      <section className="content-panel" aria-label="Help topics">\n        <div className="help-notice"><strong>Creator and buyer fairness</strong><p>Read how KAISALORA plans to handle product reports, copyright concerns, honest reviews and disputes fairly.</p><Link className="text-link" href="/trust">Read Trust &amp; Safety standards ↗</Link></div>
        <div className="help-notice">
          <strong>Marketplace status</strong>
          <p>Browsing published products and account access are available. Paid checkout, free claims, creator registration and private messaging are not enabled yet.</p>
        </div>
        {topics.map((topic, index) => (
          <section className="help-topic" key={topic.title}>
            <div className="eyebrow">0{index + 1}</div>
            <h2>{topic.title}</h2>
            <div className="help-questions">
              {topic.items.map(([question, answer]) => (
                <details className="help-question" key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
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
