import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Conversation | KAISALORA" };

export default async function ConversationPage() {
  if (!isSupabaseConfigured) {
    return <main className="page-shell"><section className="empty-state"><h1>Messaging is being prepared</h1><Link href="/">Back home</Link></section></main>;
  }
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/messages");

  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/messages">Inbox</Link><Link href="/dashboard">My account</Link></nav>
      </header>
      <section className="empty-state">
        <h1>Messaging is coming later</h1>
        <p>Private conversations will open after the required database tables and access controls are ready.</p>
        <Link className="primary-button" href="/messages">Back to inbox</Link>
      </section>
    </main>
  );
}
