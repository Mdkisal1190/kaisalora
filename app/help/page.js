import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = {
  title: "Help & FAQ — KAISALORA",
  description: "Find answers about discovering, downloading and selling digital products on KAISALORA.",
};

const topics = [
  {
    title: "Using the marketplace",
    items: [
      ["How do I find a product?", "Open Explore, browse the available products, or use the search box. You can sort products by newest or by price."],
      ["What am I buying?", "KAISALORA lists digital products such as templates, guides and other downloadable resources. No physical item is shipped."],
    ],
  },
  {
    title: "Purchases and downloads",
    items: [
      ["Can I pay online right now?", "Paid checkout is not enabled yet. Product pages show a notice when online payment is unavailable. You will not be charged through those pages."],
      ["How do free downloads work?", "Sign in, open an eligible free product and use its free-claim option. After a successful claim, the item appears in My account under purchases and downloads."],
      ["Where can I find my files?", "Sign in and open My account. Your eligible purchases and free claims appear under My purchases & downloads. Use the download link shown there."],
      ["Why does a download link expire?", "Download links are temporary for security. If a link expires, return to My account and request the download again from the relevant purchase."],
      ["Can I download a paid product?", "Only after paid checkout is launched and the order is confirmed as paid. Do not treat a pending or failed payment as a completed purchase."],
    ],
  },
];

export default async function HelpPage() {
  let settings = null;
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    const { data } = await supabase.from("site_settings").select("support_email,whatsapp_number").eq("id", 1).maybeSingle();
    settings = data || null;
  }
  const whatsappDigits = (settings?.whatsapp_number || "").replace(/\\D/g, "");
  return (
    <main className="page-shell">
      <header className="site-header">
        <a className="logo" href="/">KAISALORA<span>.</span></a>
        <nav><a href="/explore">Explore</a><a href="/sell">Sell</a><a href="/contact">Contact</a></nav>
        <a className="login-button" href="/dashboard">My account</a>
      </header>

      <section className="page-heading">
        <div className="eyebrow">KAISALORA SUPPORT</div>
        <h1>Help &amp; frequently asked questions.</h1>
        <p>Clear answers about discovering products, accessing downloads and sharing your own work.</p>
      </section>

      <section className="content-panel" aria-label="Help topics">
        <div className="help-notice">
          <strong>Payment status</strong>
          <p>Paid online checkout is currently unavailable. You will not be charged on product pages while this notice is shown.</p>
        </div>
        {(settings?.support_email || whatsappDigits) ? <section className="help-topic help-contact-settings"><div className="eyebrow">CONTACT SUPPORT</div><h2>Need more help?</h2><div className="help-support-links">{settings?.support_email ? <a href={`mailto:${settings.support_email}`}>Email: {settings.support_email}</a> : null}{whatsappDigits ? <a href={`https://wa.me/${whatsappDigits}`} target="_blank" rel="noreferrer">WhatsApp support</a> : null}</div></section> : null}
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
        <a className="logo" href="/">KAISALORA<span>.</span></a>
        <p>KAISALORA digital shop.</p>
        <div><a href="/explore">Explore</a><a href="/sell">Sell</a><a href="/help">Help</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div>
        <small>© 2026 KAISALORA. All rights reserved.</small>
      </footer>
    </main>
  );
}
