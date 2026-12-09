import Link from "next/link";

export const metadata = {
  title: "Trust & Safety — KAISALORA",
  description: "KAISALORA's marketplace standards for creator fairness, buyer safety, content rights and dispute handling.",
};

const principles = [
  {
    title: "Fair treatment for creators",
    body: "A complaint is an allegation, not a finding. KAISALORA should not publicly label a creator dishonest or publish accusations before a fair review. A creator should be told the specific concern, given a reasonable chance to respond and allowed to provide relevant evidence, except where a temporary restriction is necessary to prevent immediate harm or comply with law.",
  },
  {
    title: "Buyer protection",
    body: "Product pages should describe the digital item accurately, including what files are included, compatibility or format limits, and any important usage restrictions. Buyers should receive access only after the relevant order is confirmed by the marketplace. Paid checkout and creator payouts are not currently enabled.",
  },
  {
    title: "Original work and copyright",
    body: "Creators must upload work they own or are authorized to distribute. Copied templates, stolen artwork, pirated software, unauthorized brand assets and misleading claims are not allowed. A rights complaint should identify the work, the listing and the basis for the claim. Content may be temporarily restricted while a credible rights claim is reviewed.",
  },
  {
    title: "Honest listings and reviews",
    body: "Listings must not promise results that the product cannot reasonably deliver, hide important limitations or impersonate another creator or brand. Reviews, when enabled, should come from genuine completed buyers and describe their own experience. Fake, paid-for, retaliatory, threatening or knowingly misleading reviews should not be allowed. Creators must not threaten buyers for giving honest feedback.",
  },
  {
    title: "Scams, abuse and account safety",
    body: "Impersonation, phishing, malware, deceptive payment requests, manipulation of orders, harassment, threats and attempts to bypass access controls are prohibited. Never send passwords, one-time codes or full payment credentials to someone claiming to be support.",
  },
  {
    title: "Private and evidence-based review",
    body: "Reports and disputes should be handled privately by an authorized reviewer. Decisions should rely on relevant evidence, not popularity, pressure or public arguments. Personal information and private messages should not be posted publicly. Only the minimum information needed to investigate should be requested.",
  },
];

const process = [
  ["1. Receive a report", "The reporter identifies the product or account, selects the issue and explains what happened. Supporting evidence should be relevant and must not expose passwords, payment credentials or unrelated private information."],
  ["2. Initial safety check", "A reviewer checks whether temporary action is needed to protect buyers, creators, intellectual property or the service while the matter is assessed. Any temporary restriction is a precaution, not a public finding of wrongdoing."],
  ["3. Give both sides a fair chance", "Where appropriate, the affected creator or buyer is told the concern and can provide a response or supporting material. Urgent legal, security or safety cases may require limited disclosure."],
  ["4. Make a reasoned decision", "The reviewer considers the available evidence and applies the same rules consistently. Possible outcomes include no action, a correction request, listing restriction, refund review where an eligible payment exists, account action or referral to the relevant rights holder or authority."],
  ["5. Explain and allow an appeal", "The parties should receive a concise explanation of the outcome and how to request a review by a different authorized reviewer, where available. Retaliation for making a good-faith report or appeal is prohibited."],
];

export default function TrustPage() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/sell">Sell</Link><Link href="/help">Help</Link></nav>
        <Link className="login-button" href="/contact">Contact</Link>
      </header>

      <section className="page-heading">
        <div className="eyebrow">KAISALORA MARKETPLACE STANDARDS</div>
        <h1>Trust, safety &amp; fair treatment.</h1>
        <p>A marketplace should protect buyers without treating creators unfairly. These standards explain the rules KAISALORA intends to apply as creator selling and marketplace support are introduced.</p>
      </section>

      <section className="content-panel" aria-label="Trust and safety standards">
        <div className="help-notice">
          <strong>Current operating status</strong>
          <p>Creator registration, paid checkout, public reviews and private messaging are not currently open. This page sets the standards for a future creator marketplace; it does not mean a live report, appeal or dispute-submission system is already available. The official support channel is still being prepared.</p>
          <Link className="text-link" href="/contact">View current support information ↗</Link>
        </div>

        <section className="help-topic">
          <div className="eyebrow">OUR PRINCIPLES</div>
          <h2>Rules for everyone</h2>
          <div className="help-questions">
            {principles.map((item) => (
              <article className="help-question" key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="help-topic">
          <div className="eyebrow">FAIR REVIEW PROCESS</div>
          <h2>How a report should be handled</h2>
          <div className="help-questions">
            {process.map(([title, body]) => (
              <article className="help-question" key={title}>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>

        <div className="help-notice">
          <strong>No public shaming or retaliation</strong>
          <p>Do not use public posts, product reviews or messages to threaten, harass or organize attacks against another user. A report must not be treated as proof. Deliberately false reports and retaliation may themselves be reviewed under the marketplace rules.</p>
        </div>

        <p>These standards are an operational policy draft, not a guarantee that fraud, disputes or reputational harm can always be prevented. They must be reviewed alongside the final seller agreement, refund rules, privacy process and applicable law before creator sales open.</p>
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
