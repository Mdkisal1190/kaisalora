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

  const [{ data: products }, { data: publishedProducts }, { data: stats }, { data: settings }, { data: recentOrders }, { data: recentUsers }] = await Promise.all([
    supabase.from("products").select("id,title,description,price,currency,seller_id,created_at").eq("status", "pending").order("created_at", { ascending: true }),
    supabase.from("products").select("id,title,description,price,currency,published_at").eq("status", "published").order("published_at", { ascending: false }).limit(30),
    supabase.rpc("app_admin_stats"),
    supabase.from("site_settings").select("announcement_text,hero_title,hero_description,tagline,support_email,whatsapp_number,site_name,logo_url,primary_color,accent_color,default_currency,bkash_number,nagad_number,payment_instructions,ads_enabled,ads_provider,ads_publisher_id,ads_header_slot,ads_home_slot,ads_product_slot,footer_text").eq("id", 1).maybeSingle(),
    supabase.from("orders").select("id,customer_id,total_amount,currency,status,payment_provider,created_at,paid_at").order("created_at", { ascending: false }).limit(30),
    supabase.from("profiles").select("id,display_name,role,created_at").order("created_at", { ascending: false }).limit(30)
  ]);

  const { data: manualPayments } = await supabase.from("manual_payment_submissions")
    .select("id,order_id,customer_id,transaction_id,amount,currency,payment_method,status,created_at")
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
    <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/dashboard">My account</Link><Link href="/explore">Storefront</Link></nav><span className="creator-store-name">Administrator</span></header>
    <section className="page-intro"><div className="eyebrow">MARKETPLACE CONTROL</div><h1>Admin Control Room</h1><p>Manage your KAISALORA storefront, products, orders and website settings.</p></section>
    <AdminPanel initialProducts={reviewProducts} initialPublishedProducts={publishedProducts || []} initialManualPayments={paymentReviews} initialSettings={settings || {}} initialOrders={recentOrders || []} initialUsers={recentUsers || []} stats={stats || null} />
  </main>;
}
