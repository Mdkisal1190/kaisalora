import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import SignOutButton from "@/app/sign-out";
import BuyerProfileEditor from "./profile-editor";
import CreatorProfileEditor from "@/app/creator/profile-editor";

export const metadata = { title: "My account | KAISALORA" };

export default async function DashboardPage() {
  if (!isSupabaseConfigured) return <main className="page-shell"><section className="empty-state"><h1>Account setup is pending</h1><p>Sign-in will be available when the marketplace environment is configured.</p><Link href="/">Back home</Link></section></main>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: orders, error }, { data: creatorProfile }] = await Promise.all([
    supabase.from("profiles").select("display_name,role,avatar_url").eq("id", user.id).maybeSingle(),
    supabase.from("orders").select("id,status,total_amount,currency,created_at").eq("customer_id", user.id).order("created_at", { ascending: false }).limit(20),
    supabase.from("creators").select("id,store_name,bio,website,skills,country,portfolio_url,avatar_url").eq("id", user.id).maybeSingle()
  ]);

  let purchaseItems = [];
  const completedOrders = (orders || []).filter(order => order.status === "paid");
  if (!error && completedOrders.length) {
    const orderIds = completedOrders.map(order => order.id);
    const { data: items } = await supabase.from("order_items").select("id,order_id,product_id,price_at_purchase").in("order_id", orderIds);
    const productIds = [...new Set((items || []).map(item => item.product_id).filter(Boolean))];
    if (productIds.length) {
      const [{ data: products }, { data: files }] = await Promise.all([
        supabase.from("products").select("id,title").in("id", productIds),
        supabase.from("product_files").select("id,product_id,storage_path,file_name,file_size,mime_type").in("product_id", productIds)
      ]);
      const productById = new Map((products || []).map(product => [product.id, product]));
      const filesByProduct = new Map();
      for (const file of files || []) {
        const { data: signed } = await supabase.storage.from("digital-products").createSignedUrl(file.storage_path, 300, { download: file.file_name || true });
        const list = filesByProduct.get(file.product_id) || [];
        list.push({ ...file, signedUrl: signed?.signedUrl || null });
        filesByProduct.set(file.product_id, list);
      }
      purchaseItems = (items || []).map(item => ({
        ...item,
        product: productById.get(item.product_id) || { title: item.product_title },
        files: filesByProduct.get(item.product_id) || []
      }));
    }
  }

  const completedOrderIds = new Set(completedOrders.map(order => order.id));
  const visibleOrders = (orders || []).map(order => ({
    ...order,
    products: purchaseItems.filter(item => item.order_id === order.id)
  }));

  return <main className="page-shell">
    <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/explore">Explore</Link><Link href="/messages">Messages</Link><Link href="/sell">Sell</Link>{profile?.role === "admin" && <Link href="/admin">Admin</Link>}</nav><SignOutButton /></header>
    <section className="page-intro"><div className="eyebrow">YOUR KAISALORA ACCOUNT</div><h1>Welcome{profile?.display_name ? `, ${profile.display_name}` : ""}</h1><p>{user.email}</p></section>
    <BuyerProfileEditor userId={user.id} initialName={profile?.display_name || ""} initialAvatarUrl={profile?.avatar_url || ""} />
    {creatorProfile ? <CreatorProfileEditor userId={user.id} initialProfile={creatorProfile} /> : null}
    <section className="dashboard-section"><div className="section-heading"><div><div className="eyebrow">ACCOUNT ACTIVITY</div><h2>My purchases & downloads</h2></div><Link className="secondary-button" href="/explore">Explore products</Link></div>
      {error ? <p className="form-message">Purchase history is temporarily unavailable.</p> : !orders?.length ? <div className="empty-state"><h2>No purchases yet</h2><p>Free products you claim and completed purchases will appear here.</p><Link className="primary-button" href="/explore">Explore products</Link></div> :
      <div className="orders-list">{visibleOrders.map(order=><article className="order-row order-row-expanded" key={order.id}>
        <div><strong>Order {order.id.slice(0,8).toUpperCase()}</strong><span>{new Date(order.created_at).toLocaleDateString("en-US")}</span></div>
        <div className="order-total">{order.currency || "BDT"} {order.total_amount}</div>
        <span className="order-status">{order.status}</span>
        {completedOrderIds.has(order.id) && order.products.length > 0 && <div className="order-downloads">{order.products.map(item=><div className="download-product" key={item.id}><strong>{item.product?.title || "Digital product"}</strong>{item.files.length ? item.files.map(file=><div className="download-file" key={file.id}>{file.signedUrl ? <a className="download-link" href={file.signedUrl}>Download {file.file_name || "file"}</a> : <span className="muted">Download link temporarily unavailable</span>}<span className="field-hint">{Math.ceil((file.file_size || 0) / 1024)} KB · secure link expires in 5 minutes</span></div>) : <span className="muted">No download file is attached yet.</span>}</div>)}</div>}
      </article>)}</div>}
    </section>
  </main>;
}
