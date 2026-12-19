import Link from "next/link";

export const metadata = {
  title: "You're offline — KAISALORA",
  description: "Reconnect to the internet to continue using KAISALORA.",
};

export default function OfflinePage() {
  return (
    <main className="home-page" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: "2rem" }}>
      <section style={{ maxWidth: "34rem", textAlign: "center" }}>
        <p className="eyebrow">KAISALORA</p>
        <h1>You're offline</h1>
        <p>Your internet connection is unavailable. Reconnect and try again. Private account pages, orders and downloads are never stored for offline access.</p>
        <Link className="primary-button" href="/">Try again</Link>
      </section>
    </main>
  );
}
