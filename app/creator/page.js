import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Creator workspace | KAISALORA" };

export default async function CreatorPage() {
  if (!isSupabaseConfigured) {
    return <main className="page-shell"><section className="empty-state"><h1>Creator workspace is being prepared</h1><p>Marketplace setup is not complete yet.</p><Link href="/">Back home</Link></section></main>;
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/creator");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role,display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profile?.role === "admin") redirect("/admin");

  // The live database does not yet contain the approved creator profile,
  // earnings, or payout tables. Keep uploads closed instead of querying
  // missing tables or allowing writes against the incompatible schema.
  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/dashboard">My account</Link></nav>
      </header>
      <section className="page-intro">
        <div className="eyebrow">CREATOR WORKSPACE</div>
        <h1>Creator selling is being prepared.</h1>
        <p>KAISALORA is currently owner-managed. Public creator registration, product uploads, earnings and payouts will open after the creator database, approval process and secure order ledger are ready.</p>
        <p>Your customer account remains available. No creator application or payout information is being collected yet.</p>
        <Link className="primary-button" href="/explore">Explore KAISALORA</Link>
        <Link className="secondary-button" href="/dashboard">Back to my account</Link>
      </section>
    </main>
  );
}
