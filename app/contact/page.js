export const metadata = {
  title: "Contact — KAISALORA",
  description: "Contact KAISALORA support about accounts, downloads and marketplace questions.",
};

const topics = [
  {
    title: "Downloads and purchases",
    detail: "Open My account and check My purchases & downloads. Keep your order reference and product name ready if you contact support.",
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

const whatsappUrl =
  "https://wa.me/8801581764434?text=" +
  encodeURIComponent("Hello KAISALORA Support, I need help with: ");

const emailUrl =
  "mailto:mdayas9269@gmail.com?subject=" +
  encodeURIComponent("KAISALORA Support Request");

export default function ContactPage() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <a className="logo" href="/">KAISALORA<span>.</span></a>
        <nav><a href="/explore">Explore</a><a href="/sell">Sell</a><a href="/help">Help</a></nav>
        <a className="login-button" href="/dashboard">My account</a>
      </header>

      <section className="page-heading">
        <div className="eyebrow">KAISALORA SUPPORT</div>
        <h1>Talk to our support team.</h1>
        <p>Choose WhatsApp for a direct chat or email for a written support request.</p>
      </section>

      <section className="content-panel" aria-label="Contact KAISALORA support">
        <div className="help-topic">
          <div className="help-questions">
            <article className="help-question">
              <h2>WhatsApp support</h2>
              <p>Start a WhatsApp conversation with KAISALORA support. A message will be prepared for you to review and send.</p>
              <a className="text-link" href={whatsappUrl} target="_blank" rel="noopener noreferrer">Chat on WhatsApp ↗</a>
              <p><strong>01581-764434</strong></p>
            </article>
            <article className="help-question">
              <h2>Email support</h2>
              <p>Send us details about your account, purchase or marketplace question by email.</p>
              <a className="text-link" href={emailUrl}>Email KAISALORA ↗</a>
              <p><strong>mdayas9269@gmail.com</strong></p>
            </article>
          </div>
        </div>

        <div className="help-topic">
          <div className="help-questions">
            {topics.map((topic) => (
              <article className="help-question" key={topic.title}>
                <h2>{topic.title}</h2>
                <p>{topic.detail}</p>
                <a className="text-link" href={topic.href}>{topic.action} ↗</a>
              </article>
            ))}
          </div>
        </div>

        <div className="help-notice">
          <strong>Keep your account safe</strong>
          <p>Never share your password, one-time code or full payment credentials. KAISALORA support will not ask you to send these. For an order issue, include only the product name and order reference.</p>
        </div>
      </section>

      <footer className="home-footer">
        <a className="logo" href="/">KAISALORA<span>.</span></a>
        <p>Create. Discover. Sell.</p>
        <div><a href="/explore">Explore</a><a href="/sell">Sell</a><a href="/help">Help</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
        <small>© 2026 KAISALORA. All rights reserved.</small>
      </footer>
    </main>
  );
}
