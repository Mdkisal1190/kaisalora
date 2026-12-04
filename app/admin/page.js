import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import AdminPanel from "./panel";

export const metadata = { title: "Admin review | KAISALORA" };

export default async function AdminPage() {
  if (!isSupabaseConfigured) return <main className="page-shell"><section className="empty-state"><h1>Admin workspace is not configured</h1><Link href="/">Back home</Link></section></main>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") redirect("/dashboard");

  const [{ data: creators }, { data: products }, { data: publishedProducts }, { data: stats }, { data: platformEarnings }] = await Promise.all([
    supabase.from("creators").select("id,store_name,bio,created_at,application_status").eq("application_status", "pending").order("created_at", { ascending: true }),
    supabase.from("products").select("id,title,description,price,currency,seller_id,created_at").eq("status", "pending").order("created_at", { ascending: true }),
    supabase.from("products").select("id,title,description,price,currency,published_at").eq("status", "published").order("published_at", { ascending: false }).limit(30),
    supabase.rpc("app_admin_stats"),
    supabase.from("creator_earnings").select("id,platform_fee,currency,status,created_at").neq("status", "reversed").order("created_at", { ascending: false }).limit(500)
  ]);

  const { data: manualPayments } = await supabase.from("manual_payment_submissions")
    .select("id,order_id,customer_id,transaction_id,amount,currency,status,created_at")
    .eq("status", "submitted")
    .order("created_at", { ascending: true });
  const manualOrderIds = (manualPayments || []).map(payment => payment.order_id);
  let paymentReviews = manualPayments || [];
  if (manualOrderIds.length) {
    const [{ data: paymentOrders }, { data: paymentItems }] = await Promise.all([
      supabase.from("orders").select("id,total_amount,currency,created_at").in("id", manualOrderIds),
      supabase.from("order_items").select("order_id,products(title)").in("order_id", manualOrderIds)
    ]);
    const orderById = new Map((paymentOrders || []).map(order => [order.id, order]));
    const titleByOrder = new Map((paymentItems || []).map(item => [item.order_id, item.products?.title || "Digital product"]));
    paymentReviews = paymentReviews.map(payment => ({
      ...payment,
      order: orderById.get(payment.order_id) || null,
      product_title: titleByOrder.get(payment.order_id) || "Digital product"
    }));
  }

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
    <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/dashboard">My account</Link><Link href="/creator">Creator workspace</Link></nav><span className="creator-store-name">Administrator</span></header>
    <section className="page-intro"><div className="eyebrow">MARKETPLACE CONTROL</div><h1>Admin review</h1><p>Review creator applications and digital products before they are listed publicly.</p></section>
    <AdminPanel initialCreators={creators || []} initialProducts={reviewProducts} initialPublishedProducts={publishedProducts || []} initialPlatformEarnings={platformEarnings || []} initialManualPayments={paymentReviews} stats={stats || null} />
  </main>;
}
