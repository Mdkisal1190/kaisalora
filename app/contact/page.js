export const metadata = {
  title: "Contact — KAISALORA",
  description: "Get help with your KAISALORA account, downloads and creator listings.",
};

const topics = [
  {
    title: "Downloads and purchases",
    detail: "Open My account and check My purchases & downloads. If a download link has expired, request a fresh link from the relevant item.",
    href: "/dashboard",
    action: "Open my account",
  },
  {
    title: "Creator listings",
    detail: "Visit Creator Workspace to review your submitted products and their current status.",
    href: "/creator",
    action: "Open Creator Workspace",
  },
  {
    title: "General questions",
    detail: "Check the Help & FAQ page for answers about browsing, free claims, downloads and product submissions.",
    href: "/help",
    action: "Read Help & FAQ",
  },
];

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
        <h1>How can we help?</h1>
        <p>Find the right place to get help with your account, downloads or creator listings.</p>
      </section>

      <section className="content-panel" aria-label="Support topics">
        <div className="help-notice">
          <strong>Support contact channel</strong>
          <p>Direct email and contact-form support are not available yet. We do not want to show you a form that cannot send your message. In the meantime, use the support paths below.</p>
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
          <p>Never share your password, one-time code or payment credentials when asking for help. For an order issue, keep the product name and order reference handy.</p>
        </div>
      </section>

      <footer className="home-footer">
        <a className="logo" href="/">KAISALORA<span>.</span></a>
        <p>Create. Discover. Sell.</p>
        <div><a href="/explore">Explore</a><a href="/sell">Sell</a><a href="/help">Help</a><a href="/contact">Contact</a></div>
        <small>© 2026 KAISALORA. All rights reserved.</small>
      </footer>
    </main>
  );
}
