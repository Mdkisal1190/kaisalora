import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

export const metadata = { title: "Messages | KAISALORA" };

function previewText(message) {
  if (!message) return "No messages yet — say hello.";
  return message.body === "Attachment" ? "Shared an attachment" : message.body;
}

export default async function MessagesPage() {
  if (!isSupabaseConfigured) {
    return <main className="page-shell"><section className="empty-state"><h1>Messaging is being prepared</h1><Link href="/">Back home</Link></section></main>;
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=/messages");

  // A creator row identifies which side of the conversation list this user occupies.
  const { data: creatorRecord } = await supabase
    .from("creators")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();
  const isCreator = Boolean(creatorRecord);

  const { data: conversations, error: conversationsError } = await supabase
    .from("conversations")
    .select("id,customer_id,creator_id,created_at,last_message_at")
    .or(`customer_id.eq.${user.id},creator_id.eq.${user.id}`)
    .order("last_message_at", { ascending: false, nullsFirst: false })
    .limit(100);

  if (conversationsError) {
    return <main className="page-shell messages-page"><header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/explore">Explore</Link><Link href="/dashboard">My account</Link></nav></header><section className="messages-inbox"><div className="messages-heading"><div className="eyebrow">KAISALORA MESSAGES</div><h1>Inbox<span>.</span></h1></div><div className="empty-state"><h2>Inbox could not load</h2><p>Please refresh the page. Your conversations have not been changed.</p></div></section></main>;
  }

  const rows = conversations || [];
  const ids = rows.map((row) => row.id);
  const creatorIds = [...new Set(rows.filter((row) => row.creator_id !== user.id).map((row) => row.creator_id))];

  const [{ data: latestMessages }, { data: creatorProfiles }] = await Promise.all([
    ids.length
      ? supabase.from("messages").select("conversation_id,body,created_at,sender_id").in("conversation_id", ids).order("created_at", { ascending: false }).limit(300)
      : Promise.resolve({ data: [] }),
    !isCreator && creatorIds.length
      ? supabase.from("creators").select("id,store_name,avatar_url").in("id", creatorIds)
      : Promise.resolve({ data: [] })
  ]);

  const latestByConversation = new Map();
  for (const message of latestMessages || []) {
    if (!latestByConversation.has(message.conversation_id)) latestByConversation.set(message.conversation_id, message);
  }
  const creatorById = new Map((creatorProfiles || []).map((creator) => [creator.id, creator]));

  return (
    <main className="page-shell messages-page">
      <header className="site-header">
        <Link className="logo" href="/">KAISALORA<span>.</span></Link>
        <nav><Link href="/explore">Explore</Link><Link href="/sell">Sell</Link><Link href="/dashboard">My account</Link></nav>
      </header>
      <section className="messages-inbox">
        <div className="messages-heading">
          <div className="eyebrow">KAISALORA MESSAGES</div>
          <h1>Inbox<span>.</span></h1>
          <p>Your private conversations with creators and customers.</p>
        </div>
        {rows.length ? (
          <div className="conversation-list">
            {rows.map((conversation) => {
              const isCreatorSide = conversation.creator_id === user.id;
              const creator = creatorById.get(conversation.creator_id);
              const name = isCreatorSide ? "Customer" : (creator?.store_name || "Creator");
              const avatar = isCreatorSide ? null : creator?.avatar_url;
              const lastMessage = latestByConversation.get(conversation.id);
              const timestamp = lastMessage?.created_at || conversation.last_message_at || conversation.created_at;
              return (
                <Link className="conversation-row" href={"/messages/" + conversation.id} key={conversation.id}>
                  <span className="conversation-avatar">{avatar ? <img src={avatar} alt="" /> : name.slice(0, 1).toUpperCase()}</span>
                  <span className="conversation-copy"><strong>{name}</strong><p>{previewText(lastMessage)}</p></span>
                  <span className="conversation-meta"><time>{timestamp ? new Date(timestamp).toLocaleDateString() : ""}</time></span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <h2>Your inbox is empty</h2>
            <p>When you contact a creator or a customer contacts your creator store, the conversation will appear here.</p>
            <Link className="primary-button" href={isCreator ? "/sell" : "/explore"}>{isCreator ? "Open creator workspace" : "Explore products"}</Link>
          </div>
        )}
      </section>
    </main>
  );
}
