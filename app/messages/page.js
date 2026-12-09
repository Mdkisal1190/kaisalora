import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Messages | KAISALORA" };

export default async function MessagesPage() {
  if (!isSupabaseConfigured) {
    return <main className="page-shell"><section className="empty-state"><h1>Messaging is being prepared</h1><Link href="/">Back home</Link></section></main>;
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/messages");

  return (
    <main className="page-shell messages-page">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/sell">Sell</Link><Link href="/dashboard">My account</Link></nav>
      </header>
      <section className="messages-inbox">
        <div className="messages-heading">
          <div className="eyebrow">KAISALORA MESSAGES</div>
          <h1>Inbox<span>.</span></h1>
          <p>Private conversations are not enabled yet.</p>
        </div>
        <div className="empty-state">
          <h2>Messaging is coming later</h2>
          <p>We are preparing the conversation database and privacy controls before opening customer and creator messaging.</p>
          <Link className="primary-button" href="/explore">Explore products</Link>
        </div>
      </section>
    </main>
  );
}
