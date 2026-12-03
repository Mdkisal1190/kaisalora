import Link from "next/link";

export const metadata = {
  title: "Privacy Policy — KAISALORA",
  description: "Learn how KAISALORA handles account, marketplace and support information.",
};

const sections = [
  ["1. Who we are", "KAISALORA is a digital-products marketplace operated from Bangladesh. For privacy questions, contact mdayas9269@gmail.com or WhatsApp +880 1581-764434."],
  ["2. Information we handle", "Depending on how you use the site, we may process account details such as your email address and display name; product listings and creator submissions; purchase, free-claim and download records; and messages you send to support. Do not send passwords, one-time codes, full payment-card details or other sensitive credentials to support."],
  ["3. Why we use information", "We use information to create and secure accounts, operate the marketplace, review listings, record claims and orders, provide eligible downloads, prevent abuse, respond to support requests and maintain the service."],
  ["4. Service providers", "The site relies on third-party infrastructure providers for hosting, database, authentication and file storage, including Cloudflare and Supabase. Those providers process information as needed to provide their services and under their own terms and privacy notices. If online payments are introduced, the relevant payment provider and its privacy terms will also apply."],
  ["5. Payments", "At the time of this policy, paid online checkout is not enabled on KAISALORA. Do not send money to anyone claiming that a disabled checkout is active. If payment processing is introduced later, this policy will be updated to describe the relevant data handling."],
  ["6. Cookies and similar technology", "Essential cookies or similar browser storage may be used to keep you signed in, protect sessions and make core site features work. Blocking these may prevent account features from working correctly. This policy does not claim that optional advertising or analytics cookies are used."],
  ["7. Retention and security", "We keep information for as long as reasonably needed to operate the service, maintain transaction and security records, resolve disputes and meet legal obligations. We use access controls and security measures, but no internet service can guarantee absolute security."],
  ["8. Your choices and requests", "You may contact us to ask about access, correction or deletion of personal information. We may need to verify that a request is yours and may retain information where required for security, accounting or legal reasons. Some information may also remain in backups for a limited period."],
  ["9. Children and account eligibility", "The marketplace is not designed for children who cannot legally agree to its terms. If you are under the age of legal capacity where you live, use account or creator features only with the involvement and permission of a parent or legal guardian, where permitted by law."],
  ["10. Changes", "We may update this policy as the marketplace changes. The latest version will be posted on this page with its effective date."],
];

export default function PrivacyPage() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/help">Help</Link><Link href="/contact">Contact</Link></nav>
        <Link className="login-button" href="/dashboard">My account</Link>
      </header>
      <section className="page-heading">
        <p className="eyebrow">KAISALORA POLICIES</p>
        <h1>Privacy Policy</h1>
        <p>How information is used to operate and protect the marketplace.</p>
        <p className="muted">Effective date: 3 December 2026</p>
      </section>
      <article className="content-panel">
        <p><strong>Plain-language overview:</strong> We use the information needed to run accounts, listings, orders, downloads and support. We do not ask you to share passwords or one-time codes with us.</p>
        {sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
        <p>Questions? Visit <Link href="/contact">Contact</Link> or <Link href="/help">Help & FAQ</Link>.</p>
      </article>
      <footer className="site-footer"><span>© 2026 KAISALORA</span><nav><Link href="/terms">Terms</Link><Link href="/help">Help</Link><Link href="/contact">Contact</Link></nav></footer>
    </main>
  );
}
