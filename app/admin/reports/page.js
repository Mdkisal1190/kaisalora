import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import ProductReportQueue from "./report-queue";
import "../admin.css";

export const metadata = { title: "Product reports | KAISALORA" };

export default async function ProductReportsPage() {
  if (!isSupabaseConfigured) redirect("/");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/reports");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") redirect("/dashboard");

  const { data: reports, error } = await supabase
    .from("product_reports")
    .select("id,product_id,reporter_id,reason,details,status,admin_note,created_at,products(title)")
    .order("created_at", { ascending: true })
    .limit(100);

  return (
    <main className="page-shell">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/admin">Admin Control Room</Link><Link href="/explore">Storefront</Link></nav>
        <span className="creator-store-name">Administrator</span>
      </header>
      <section className="page-intro">
        <div className="eyebrow">PRIVATE MODERATION QUEUE</div>
        <h1>Product reports</h1>
        <p>Review buyer concerns privately. A report is not proof; use relevant evidence and a fair, reasoned outcome.</p>
      </section>
      {error ? (
        <section className="empty-state"><h2>Report queue is not ready</h2><p>{error.message}</p><p>Apply the product reporting database change before using this page.</p></section>
      ) : (
        <ProductReportQueue initialReports={reports || []} />
      )}
    </main>
  );
}
