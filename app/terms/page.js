import Link from "next/link";

export const metadata = {
  title: "Terms of Service — KAISALORA",
  description: "Read the basic rules for using the KAISALORA digital-products marketplace.",
};

const sections = [
  ["1. About these terms", "These terms govern access to the KAISALORA website and its digital marketplace features. By using the site, you agree to follow these terms and applicable laws. If you do not agree, do not use the service."],
  ["2. Eligibility and accounts", "You must be legally able to agree to these terms in your location. If you are under the age of legal capacity, you may use account or creator features only with a parent or legal guardian's involvement and permission, where allowed by law. Keep your sign-in details secure, provide accurate information and tell support if you suspect unauthorized account access. Never share your password or one-time codes."],
  ["3. Marketplace status and availability", "KAISALORA may change, suspend or remove features, listings or access to protect users, comply with law or maintain the service. Product availability, descriptions and prices are shown on the relevant product page and may change before an order is completed. The marketplace is provided subject to availability."],
  ["4. Digital products and downloads", "Products are digital; no physical item is shipped. Access is provided only where the site confirms an eligible free claim or completed purchase. Download links may be temporary and may need to be requested again from your account. Do not share, resell, redistribute or publicly post a product file unless its creator's license expressly permits it."],
  ["5. Payments and orders", "Paid online checkout is currently disabled. A displayed price is not a completed sale, and a pending, failed or cancelled payment is not a paid order. Do not send payment outside an enabled checkout flow or rely on messages claiming otherwise. If paid checkout is launched later, additional payment, cancellation and refund terms will be displayed before payment."],
  ["6. Creator submissions", "If creator submissions are available to you, you must have the rights and permissions needed to upload each product, cover image, name and description. You retain ownership of your content, but grant KAISALORA permission to host, store, display, review and distribute it as needed to operate and promote its listing on the service. You are responsible for accurate descriptions, lawful content and any license terms you offer buyers. Listings may be reviewed, rejected, unpublished or removed."],
  ["7. Prohibited use", "Do not upload or distribute unlawful, infringing, deceptive, malicious, harmful or privacy-violating content. Do not attempt to bypass access controls, interfere with the site, misuse downloads, impersonate others, manipulate orders or use the service to violate another person's rights."],
  ["8. Intellectual property and reports", "KAISALORA's name, branding and site design are protected by applicable intellectual-property laws. If you believe content on the marketplace infringes your rights, contact support with the relevant listing and an explanation of your claim. We may restrict access while reviewing a report."],
  ["9. Disclaimers and liability", "The marketplace is provided on an 'as available' basis to the extent permitted by law. We do not guarantee uninterrupted access, error-free operation or that every product will meet every user's needs. Nothing in these terms excludes rights or remedies that cannot legally be excluded. To the extent permitted by law, KAISALORA is not responsible for indirect or consequential losses arising from use of the service."],
  ["10. Suspension and termination", "We may restrict or suspend accounts or listings where we reasonably believe these terms or applicable law have been breached, or where necessary to protect the service and its users. You may stop using the site at any time."],
  ["11. Governing law and updates", "These terms are intended to be interpreted consistently with applicable laws of Bangladesh, without taking away mandatory consumer or other legal protections that apply to you. We may update these terms as the service develops; the latest version will be posted here."],
];

export default function TermsPage() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/help">Help</Link><Link href="/contact">Contact</Link></nav>
        <Link className="login-button" href="/dashboard">My account</Link>
      </header>
      <section className="page-heading">
        <p className="eyebrow">KAISALORA POLICIES</p>
        <h1>Terms of Service</h1>
        <p>Basic rules for accounts, digital products and marketplace use.</p>
        <p className="muted">Effective date: 3 December 2026</p>
      </section>
      <article className="content-panel">
        <p><strong>Please read these terms carefully.</strong> They are a starter policy for the current marketplace and should be reviewed by a qualified Bangladesh lawyer before commercial launch.</p>
        {sections.map(([heading, body]) => <section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
        <p>Questions? Visit <Link href="/contact">Contact</Link> or <Link href="/help">Help & FAQ</Link>.</p>
      </article>
      <footer className="site-footer"><span>© 2026 KAISALORA</span><nav><Link href="/privacy">Privacy</Link><Link href="/help">Help</Link><Link href="/contact">Contact</Link></nav></footer>
    </main>
  );
}
