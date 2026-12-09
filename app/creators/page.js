import Link from "next/link";

export const metadata = {
  title: "Creators | KAISALORA",
  description: "Creator registration is being prepared for the KAISALORA digital marketplace.",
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
        <div className="eyebrow">KAISALORA CREATOR COMMUNITY</div>
        <h1>Creator marketplace is being prepared.</h1>
        <p>KAISALORA is currently owner-managed. Creator applications, public listings, earnings and payouts will open after the approval process, database permissions and settlement model are ready.</p>
        <p>No creator application or payout information is being collected yet.</p>
        <Link className="primary-button" href="/explore">Explore KAISALORA</Link>
        <Link className="secondary-button" href="/sell">Learn about selling</Link>
      </section>
    </main>
  );
}
