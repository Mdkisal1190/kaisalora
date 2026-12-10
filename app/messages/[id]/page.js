import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Chat from "../chat";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Conversation | KAISALORA" };

export default async function ConversationPage({ params, searchParams }) {
  if (!isSupabaseConfigured) {
    return <main className="page-shell"><section className="empty-state"><h1>Messaging is being prepared</h1><Link href="/">Back home</Link></section></main>;
  }

  const { id } = await params;
  const query = await searchParams;
  const requestedProductId = typeof query?.product === "string" ? query.product : null;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=" + encodeURIComponent("/messages/" + id));

  // RLS returns no row to anyone who is not one of the two participants.
  const { data: conversation, error: conversationError } = await supabase
    .from("conversations")
    .select("id,customer_id,creator_id")
    .eq("id", id)
    .maybeSingle();

  if (conversationError || !conversation) notFound();

  const isCreator = conversation.creator_id === user.id;
  if (!isCreator && conversation.customer_id !== user.id) notFound();

  const { data: counterpartProfiles, error: counterpartError } = await supabase
    .rpc("get_my_conversation_counterpart_profiles");
  const counterpart = (counterpartProfiles || []).find((profile) => profile.conversation_id === conversation.id);
  if (counterpartError) {
    return <main className="page-shell messages-page"><header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/messages">Inbox</Link><Link href="/dashboard">My account</Link></nav></header><section className="empty-state"><h1>Conversation profile could not load</h1><p>Please return to your inbox and try again.</p><Link className="primary-button" href="/messages">Back to inbox</Link></section></main>;
  }
  const otherName = counterpart?.display_name || (isCreator ? "Buyer" : "Seller");
  const otherAvatar = counterpart?.avatar_url || null;

  const { data: productContextRow } = requestedProductId && !isCreator
    ? await supabase.from("products").select("id,title,thumbnail_url,price,currency").eq("id", requestedProductId).eq("seller_id", conversation.creator_id).eq("status", "published").maybeSingle()
    : { data: null };

  const productContext = productContextRow ? {
    id: productContextRow.id,
    title: productContextRow.title,
    thumbnailUrl: productContextRow.thumbnail_url,
    price: productContextRow.price,
    currency: productContextRow.currency
  } : null;

  const { data: initialMessages, error: messagesError } = await supabase
    .from("messages")
    .select("id,conversation_id,sender_id,body,created_at,read_at,attachment_path,attachment_name,attachment_mime,attachment_size")
    .eq("conversation_id", conversation.id)
    .order("created_at", { ascending: true })
    .limit(300);

  if (messagesError) {
    return <main className="page-shell messages-page"><header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/messages">Inbox</Link><Link href="/dashboard">My account</Link></nav></header><section className="empty-state"><h1>Conversation could not load</h1><p>Please return to your inbox and try again.</p><Link className="primary-button" href="/messages">Back to inbox</Link></section></main>;
  }

  return (
    <Chat
      conversationId={conversation.id}
      currentUserId={user.id}
      otherName={otherName}
      otherAvatar={otherAvatar}
      productContext={productContext}
      initialMessages={initialMessages || []}
      isCreator={isCreator}
    />
  );
}
