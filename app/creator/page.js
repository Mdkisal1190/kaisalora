import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import CreatorWorkspace from "./workspace";

export const metadata = { title: "Creator workspace | KAISALORA" };

export default async function CreatorPage() {
  if (!isSupabaseConfigured) return <main className="page-shell"><section className="empty-state"><h1>Creator workspace is being prepared</h1><p>Marketplace setup is not complete yet.</p><Link href="/">Back home</Link></section></main>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/creator");

  const [{ data: profile }, { data: application }, { data: categories }, { data: products }, { data: earnings }, { data: payouts }] = await Promise.all([
    supabase.from("profiles").select("role,display_name").eq("id", user.id).maybeSingle(),
    supabase.from("creators").select("id,application_status,store_name,bio,website,avatar_url,is_verified,skills,country,portfolio_url,created_at").eq("id", user.id).maybeSingle(),
    supabase.from("categories").select("id,name").order("sort_order", { ascending: true }),
    supabase.from("products").select("id,title,status,price,currency,created_at,thumbnail_url").eq("seller_id", user.id).order("created_at", { ascending: false }).limit(30),
    supabase.from("creator_earnings").select("id,creator_amount,currency,status,created_at").eq("creator_id", user.id).order("created_at", { ascending: false }).limit(100),
    supabase.from("creator_payouts").select("id,amount,currency,status,requested_at,processed_at").eq("creator_id", user.id).order("requested_at", { ascending: false }).limit(50)
  ]);

  if (!["creator", "admin"].includes(profile?.role || "")) {
    if (application?.application_status === "pending") {
      return <main className="page-shell"><header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><Link href="/dashboard">My account</Link></header><section className="empty-state"><div className="eyebrow">CREATOR APPLICATION</div><h1>Application under review</h1><p>Your creator application is pending approval. The upload workspace will unlock after approval.</p><Link className="primary-button" href="/dashboard">Back to account</Link></section></main>;
    }
    redirect("/sell");
  }

  return <CreatorWorkspace
    categories={categories || []}
    initialProducts={products || []}
    initialEarnings={earnings || []}
    initialPayouts={payouts || []}
    storeName={application?.store_name || profile?.display_name || "My store"}
    creatorProfile={application || { store_name: profile?.display_name || "My store", bio: "", website: "", avatar_url: null, is_verified: false, skills: [], country: "", portfolio_url: "" }}
    userId={user.id}
  />;
}
