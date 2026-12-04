"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function Chat({ conversationId, currentUserId, otherName, otherAvatar, initialMessages, isCreator }) {
  const router = useRouter();
  const [messages, setMessages] = useState(initialMessages || []);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [blocked, setBlocked] = useState(false);
  const bottom = useRef(null);
  const supabaseRef = useRef(null);

  async function refreshMessages(client) {
    const { data, error } = await client.from("messages").select("id,conversation_id,sender_id,body,created_at,read_at")
      .eq("conversation_id", conversationId).order("created_at", { ascending: true }).limit(300);
    if (!error && data) setMessages(data);
  }

  useEffect(() => {
    const client = createClient();
    supabaseRef.current = client;
    client.from("messages").update({ read_at: new Date().toISOString() })
      .eq("conversation_id", conversationId).neq("sender_id", currentUserId).is("read_at", null)
      .then(() => refreshMessages(client));
    const channel = client.channel("conversation-" + conversationId)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: "conversation_id=eq." + conversationId }, () => refreshMessages(client))
      .subscribe();
    client.from("message_blocks").select("id").eq("blocker_id", currentUserId).then(({ data }) => setBlocked(Boolean(data?.length)));
    return () => { client.removeChannel(channel); };
  }, [conversationId, currentUserId]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  async function send(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || busy || blocked) return;
    if (body.length > 5000) { setNotice("Message 5,000 characters se chhota rakho."); return; }
    setBusy(true); setNotice("");
    const client = supabaseRef.current || createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user || user.id !== currentUserId) { setNotice("Please sign in again."); setBusy(false); return; }
    const { error } = await client.from("messages").insert({ conversation_id: conversationId, sender_id: user.id, body });
    if (error) setNotice(error.message || "Message send nahi hua.");
    else { setDraft(""); await refreshMessages(client); }
    setBusy(false);
  }

  async function blockUser() {
    if (!confirm("Is user ko block karna hai? Is conversation mein naye messages band ho jayenge.")) return;
    const client = supabaseRef.current || createClient();
    const { data: conversation } = await client.from("conversations").select("customer_id,creator_id").eq("id", conversationId).single();
    if (!conversation) return;
    const blockedId = conversation.customer_id === currentUserId ? conversation.creator_id : conversation.customer_id;
    const { error } = await client.from("message_blocks").insert({ blocker_id: currentUserId, blocked_id: blockedId });
    if (error && error.code !== "23505") setNotice(error.message);
    else { setBlocked(true); setNotice("User blocked."); }
  }

  async function reportMessage(messageId) {
    const reason = window.prompt("Report karne ka reason likho:");
    if (!reason || reason.trim().length < 3) return;
    const client = supabaseRef.current || createClient();
    const { error } = await client.from("message_reports").insert({ reporter_id: currentUserId, message_id: messageId, reason: reason.trim() });
    setNotice(error ? error.message : "Report submit ho gayi.");
  }

  return <main className="page-shell messages-page">
    <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/messages">Inbox</Link><Link href="/dashboard">My account</Link></nav></header>
    <section className="chat-shell">
      <div className="chat-topbar"><Link href="/messages" className="chat-back">← Inbox</Link><div className="chat-person">{otherAvatar ? <img src={otherAvatar} alt="" /> : <span>{(otherName || "K").slice(0,1).toUpperCase()}</span>}<div><strong>{otherName || (isCreator ? "Customer" : "Creator")}</strong><small>KAISALORA messages</small></div></div><button type="button" className="chat-more" onClick={blockUser} disabled={blocked}>{blocked ? "Blocked" : "Block"}</button></div>
      <div className="chat-messages">
        {!messages.length && <div className="chat-empty"><strong>Start the conversation</strong><p>Introduce yourself and ask your question.</p></div>}
        {messages.map(message => <article className={"chat-bubble " + (message.sender_id === currentUserId ? "mine" : "theirs")} key={message.id}>
          <p>{message.body}</p><div className="chat-message-meta"><time>{new Date(message.created_at).toLocaleString()}</time>{message.sender_id === currentUserId ? <span>{message.read_at ? "Seen" : "Sent"}</span> : <button type="button" onClick={() => reportMessage(message.id)}>Report</button>}</div>
        </article>)}
        <div ref={bottom} />
      </div>
      {notice && <p className="chat-notice" role="status">{notice}</p>}
      <form className="chat-compose" onSubmit={send}><textarea value={draft} onChange={e=>setDraft(e.target.value)} rows={2} maxLength={5000} placeholder={blocked ? "You blocked this user." : "Write a message…"} disabled={blocked || busy} /><button className="primary-button" disabled={blocked || busy || !draft.trim()}>{busy ? "Sending…" : "Send message"}</button></form>
    </section>
  </main>;
}
