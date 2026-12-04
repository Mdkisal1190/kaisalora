import Link from "next/link";

export const metadata = { title: "Selling | KAISALORA" };

export default function SellPage() {
  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/">Home</Link></nav>
        <Link className="login-button" href="/login">Sign in</Link>
      </header>
      <section className="page-intro">
        <div className="eyebrow">KAISALORA STORE</div>
        <h1>Our store is currently owner-managed.</h1>
        <p>KAISALORA is currently selling products published by its owner. Creator applications and public seller registrations are not open.</p>
        <Link className="primary-button" href="/explore">Explore products</Link>
      </section>
    </main>
  );
}
