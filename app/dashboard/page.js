import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import SignOutButton from "@/app/sign-out";

export const metadata = { title: "My account | KAISALORA" };

export default async function DashboardPage() {
  if (!isSupabaseConfigured) return <main className="page-shell"><section className="empty-state"><h1>Account setup is pending</h1><p>Sign-in will be available when the marketplace environment is configured.</p><Link href="/">Back home</Link></section></main>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const [{ data: profile }, { data: orders, error }] = await Promise.all([
    supabase.from("profiles").select("display_name,role").eq("id", user.id).maybeSingle(),
    supabase.from("orders").select("id,status,total_amount,currency,created_at").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(20)
  ]);
  return <main className="page-shell">
    <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/explore">Explore</Link><Link href="/sell">Sell</Link>{["creator","admin"].includes(profile?.role || "") && <Link href="/creator">Creator workspace</Link>}{profile?.role === "admin" && <Link href="/admin">Admin</Link>}</nav><SignOutButton /></header>
    <section className="page-intro"><div className="eyebrow">YOUR KAISALORA ACCOUNT</div><h1>Welcome{profile?.display_name ? `, ${profile.display_name}` : ""}</h1><p>{user.email}</p></section>
    <section className="dashboard-section"><div className="section-heading"><div><div className="eyebrow">ACCOUNT ACTIVITY</div><h2>My purchases</h2></div><Link className="secondary-button" href="/explore">Explore products</Link></div>
      {error ? <p className="form-message">Purchase history is temporarily unavailable.</p> : !orders?.length ? <div className="empty-state"><h2>No purchases yet</h2><p>Your completed purchases will appear here.</p><Link className="primary-button" href="/explore">Explore products</Link></div> :
      <div className="orders-list">{orders.map(order=><article className="order-row" key={order.id}><div><strong>Order {order.id.slice(0,8).toUpperCase()}</strong><span>{new Date(order.created_at).toLocaleDateString("en-US")}</span></div><div className="order-total">{order.currency || "USD"} {order.total_amount}</div><span className="order-status">{order.status}</span></article>)}</div>}
    </section>
  </main>;
}
