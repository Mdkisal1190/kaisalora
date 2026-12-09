import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import AdminPanel from "./panel";
import "./admin.css";

export const metadata = { title: "Admin review | KAISALORA" };

export default async function AdminPage() {
  if (!isSupabaseConfigured) return <main className="page-shell"><section className="empty-state"><h1>Admin workspace is not configured</h1><Link href="/">Back home</Link></section></main>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") redirect("/dashboard");

  const [{ data: products }, { data: publishedProducts }, { data: recentOrders }, { data: recentUsers }, { data: categories }] = await Promise.all([
    supabase.from("products").select("id,title,description,price,currency,seller_id,created_at").eq("status", "pending").order("created_at", { ascending: true }),
    supabase.from("products").select("id,title,description,price,currency,published_at").eq("status", "published").order("published_at", { ascending: false }).limit(30),
    supabase.from("orders").select("id,customer_id,total_amount,currency,status,created_at").order("created_at", { ascending: false }).limit(30),
    supabase.from("profiles").select("id,display_name,role,created_at").order("created_at", { ascending: false }).limit(30),
    supabase.from("categories").select("id,name").order("sort_order", { ascending: true })
  ]);

  const pendingIds = (products || []).map(product => product.id);
  let reviewProducts = products || [];
  if (pendingIds.length) {
    const { data: files } = await supabase.from("product_files")
      .select("product_id,storage_path,file_name,file_size,mime_type")
      .in("product_id", pendingIds);
    const fileByProduct = new Map();
    for (const file of files || []) {
      const { data: signed } = await supabase.storage.from("digital-products").createSignedUrl(file.storage_path, 300);
      fileByProduct.set(file.product_id, {
        file_name: file.file_name,
        file_size: file.file_size,
        mime_type: file.mime_type,
        file_url: signed?.signedUrl || null
      });
    }
    reviewProducts = reviewProducts.map(product => ({ ...product, ...(fileByProduct.get(product.id) || {}) }));
  }

  return <main className="page-shell">
    <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/dashboard">My account</Link><Link href="/admin/reports">Product reports</Link><Link href="/explore">Storefront</Link></nav><span className="creator-store-name">Administrator</span></header>
    <section className="page-intro"><div className="eyebrow">MARKETPLACE CONTROL</div><h1>Admin Control Room</h1><p>Manage KAISALORA's published catalogue and review product records.</p></section>
    <AdminPanel initialProducts={reviewProducts} initialPublishedProducts={publishedProducts || []} initialOrders={recentOrders || []} initialUsers={recentUsers || []} categories={categories || []} />
  </main>;
}
