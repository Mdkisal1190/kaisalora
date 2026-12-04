import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import Chat from "../chat";

export const metadata = { title: "Conversation | KAISALORA" };

export default async function ConversationPage({ params }) {
  const { id } = await params;
  if (!isSupabaseConfigured) notFound();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=" + encodeURIComponent("/messages/" + id));
  const { data: conversation, error } = await supabase.from("conversations")
    .select("id,customer_id,creator_id").eq("id", id).maybeSingle();
  if (error || !conversation || ![conversation.customer_id,conversation.creator_id].includes(user.id)) notFound();
  const isCreator = user.id === conversation.creator_id;
  const otherId = isCreator ? conversation.customer_id : conversation.creator_id;
  const [{ data: creator }, { data: profile }, { data: messages }] = await Promise.all([
    supabase.from("creators").select("store_name,avatar_url").eq("id", otherId).maybeSingle(),
    supabase.from("profiles").select("display_name,avatar_url").eq("id", otherId).maybeSingle(),
    supabase.from("messages").select("id,conversation_id,sender_id,body,created_at,read_at,attachment_path,attachment_name,attachment_mime,attachment_size").eq("conversation_id", id).order("created_at", {ascending:true}).limit(300)
  ]);
  const otherName = creator?.store_name || profile?.display_name || "KAISALORA member";
  const otherAvatar = creator?.avatar_url || profile?.avatar_url || null;
  return <Chat conversationId={id} currentUserId={user.id} otherName={otherName} otherAvatar={otherAvatar} initialMessages={messages||[]} isCreator={isCreator}/>;
}
