import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Messages | KAISALORA" };

export default async function MessagesPage() {
  if (!isSupabaseConfigured) return <main className="page-shell"><section className="empty-state"><h1>Messages unavailable</h1><Link href="/">Home</Link></section></main>;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/messages");
  const { data: conversations, error } = await supabase.from("conversations")
    .select("id,customer_id,creator_id,created_at,last_message_at")
    .or("customer_id.eq." + user.id + ",creator_id.eq." + user.id)
    .order("last_message_at", { ascending: false }).limit(100);
  const rows = conversations || [];
  const otherIds = [...new Set(rows.map(c => c.customer_id === user.id ? c.creator_id : c.customer_id))];
  const [{ data: creators }, { data: profiles }, { data: allMessages }] = await Promise.all([
    otherIds.length ? supabase.from("creators").select("id,store_name,avatar_url").in("id", otherIds) : Promise.resolve({data:[]}),
    otherIds.length ? supabase.from("profiles").select("id,display_name,avatar_url").in("id", otherIds) : Promise.resolve({data:[]}),
    rows.length ? supabase.from("messages").select("id,conversation_id,sender_id,body,created_at,read_at").in("conversation_id", rows.map(c=>c.id)).order("created_at", {ascending:false}).limit(500) : Promise.resolve({data:[]})
  ]);
  const creatorMap = new Map((creators || []).map(x=>[x.id,x]));
  const profileMap = new Map((profiles || []).map(x=>[x.id,x]));
  const latest = new Map();
  const unread = new Map();
  for (const m of allMessages || []) {
    if (!latest.has(m.conversation_id)) latest.set(m.conversation_id,m);
    if (m.sender_id !== user.id && !m.read_at) unread.set(m.conversation_id,(unread.get(m.conversation_id)||0)+1);
  }
  return <main className="page-shell messages-page">
    <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/explore">Explore</Link><Link href="/creators">Creators</Link><Link href="/dashboard">My account</Link></nav></header>
    <section className="messages-inbox">
      <div className="messages-heading"><div className="eyebrow">YOUR PRIVATE CONVERSATIONS</div><h1>Inbox<span>.</span></h1><p>All your customer and creator conversations in one place.</p></div>
      {error ? <div className="empty-state"><h2>Inbox could not load</h2><p>{error.message}</p></div> : !rows.length ? <div className="empty-state"><h2>No messages yet</h2><p>Visit a creator profile and select Message creator to start a conversation.</p><Link className="primary-button" href="/creators">Discover creators</Link></div> :
      <div className="conversation-list">{rows.map(c=>{
        const otherId=c.customer_id===user.id?c.creator_id:c.customer_id;
        const person=creatorMap.get(otherId)||profileMap.get(otherId)||{};
        const name=person.store_name||person.display_name||"KAISALORA member";
        const last=latest.get(c.id);
        const count=unread.get(c.id)||0;
        return <Link className="conversation-row" href={"/messages/"+c.id} key={c.id}>
          <div className="conversation-avatar">{person.avatar_url?<img src={person.avatar_url} alt=""/>:<span>{name.slice(0,1).toUpperCase()}</span>}</div>
          <div className="conversation-copy"><strong>{name}</strong><p>{last?(last.sender_id===user.id?"You: ":"")+last.body:"Conversation started — say hello."}</p></div>
          <div className="conversation-meta"><time>{new Date(last?.created_at||c.last_message_at).toLocaleDateString()}</time>{count>0&&<b>{count}</b>}</div>
        </Link>;
      })}</div>}
    </section>
  </main>;
}
