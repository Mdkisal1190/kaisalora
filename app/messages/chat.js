"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isIncomingMessageInsert } from "./message-utils.mjs";

const MAX_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

export default function Chat({ conversationId, currentUserId, otherName, otherAvatar, initialMessages, isCreator, productContext = null }) {
  const [messages, setMessages] = useState(initialMessages || []);
  const [contextPending, setContextPending] = useState(Boolean(productContext));
  const [draft, setDraft] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [blockedByMe, setBlockedByMe] = useState(false);
  const [reportingId, setReportingId] = useState("");
  const bottom = useRef(null);
  const fileInput = useRef(null);
  const supabaseRef = useRef(null);

  async function refreshMessages(client) {
    const { data, error } = await client.from("messages")
      .select("id,conversation_id,sender_id,body,created_at,read_at,attachment_path,attachment_name,attachment_mime,attachment_size")
      .eq("conversation_id", conversationId).order("created_at", { ascending: true }).limit(300);
    if (error || !data) return;
    const withLinks = await Promise.all(data.map(async (message) => {
      if (!message.attachment_path) return message;
      const { data: signed } = await client.storage.from("message-attachments").createSignedUrl(message.attachment_path, 3600);
      return { ...message, attachment_url: signed?.signedUrl || null };
    }));
    setMessages(withLinks);
  }

  async function markIncomingMessagesRead(client) {
    const { error } = await client.from("messages").update({ read_at: new Date().toISOString() })
      .eq("conversation_id", conversationId)
      .neq("sender_id", currentUserId)
      .is("read_at", null);
    if (error) {
      setNotice("Messages loaded, but read status could not be updated. Please refresh and try again.");
    }
    await refreshMessages(client);
  }

  useEffect(() => {
    const client = createClient();
    supabaseRef.current = client;
    markIncomingMessagesRead(client);
    const channel = client.channel("conversation-" + conversationId)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: "conversation_id=eq." + conversationId }, (payload) => {
        if (isIncomingMessageInsert(payload, currentUserId)) {
          markIncomingMessagesRead(client);
        } else {
          refreshMessages(client);
        }
      })
      .subscribe();
    async function checkConversationBlock() {
      const { data: conversation } = await client.from("conversations")
        .select("customer_id,creator_id").eq("id", conversationId).maybeSingle();
      if (!conversation) { setBlocked(true); return; }
      const otherId = conversation.customer_id === currentUserId ? conversation.creator_id : conversation.customer_id;
      const [outgoing, incoming] = await Promise.all([
        client.from("message_blocks").select("id").eq("blocker_id", currentUserId).eq("blocked_id", otherId).limit(1),
        client.from("message_blocks").select("id").eq("blocker_id", otherId).eq("blocked_id", currentUserId).limit(1)
      ]);
      setBlockedByMe(Boolean(outgoing.data?.length));
      setBlocked(Boolean(outgoing.data?.length || incoming.data?.length));
    }
    checkConversationBlock();
    return () => { client.removeChannel(channel); };
  }, [conversationId, currentUserId]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  function chooseFile(event) {
    const file = event.target.files?.[0] || null;
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      setNotice("Only JPG, PNG, WEBP images or PDF files are allowed.");
      event.target.value = "";
      return;
    }
    if (file.size > MAX_ATTACHMENT_SIZE) {
      setNotice("File must be smaller than 10 MB.");
      event.target.value = "";
      return;
    }
    setNotice("");
    setSelectedFile(file);
  }

  async function send(event) {
    event.preventDefault();
    const body = draft.trim();
    if ((!body && !selectedFile) || busy || blocked) return;
    if (body.length > 5000) { setNotice("Keep your message under 5,000 characters."); return; }
    setBusy(true); setNotice("");
    const client = supabaseRef.current || createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user || user.id !== currentUserId) {
      setNotice("Please sign in again."); setBusy(false); return;
    }

    let attachment = null;
    let uploadedPath = null;
    try {
      if (selectedFile) {
        const ext = selectedFile.type === "image/jpeg" ? "jpg" :
          selectedFile.type === "image/png" ? "png" :
          selectedFile.type === "image/webp" ? "webp" : "pdf";
        uploadedPath = conversationId + "/" + user.id + "/" + crypto.randomUUID() + "." + ext;
        const { error: uploadError } = await client.storage.from("message-attachments")
          .upload(uploadedPath, selectedFile, { contentType: selectedFile.type, upsert: false });
        if (uploadError) throw uploadError;
        attachment = {
          attachment_path: uploadedPath,
          attachment_name: selectedFile.name.slice(0, 240),
          attachment_mime: selectedFile.type,
          attachment_size: selectedFile.size
        };
      }
      const contextIntro = productContext && contextPending
        ? `About this product: ${productContext.title} (/product/${productContext.id})`
        : "";
      const messageBody = [contextIntro, body || (selectedFile ? "Shared an attachment." : "")].filter(Boolean).join("\n\n") || "Attachment";
      const { error } = await client.from("messages").insert({
        conversation_id: conversationId,
        sender_id: user.id,
        body: messageBody,
        ...(attachment || {})
      });
      if (error) throw error;
      setDraft("");
      setSelectedFile(null);
      if (contextIntro) setContextPending(false);
      if (fileInput.current) fileInput.current.value = "";
      await refreshMessages(client);
    } catch (e) {
      if (uploadedPath) await client.storage.from("message-attachments").remove([uploadedPath]);
      setNotice(e?.message || "Message could not be sent.");
    } finally { setBusy(false); }
  }

  async function blockUser() {
    if (!confirm("Do you want to block this user? New messages in this conversation will be stopped.")) return;
    const client = supabaseRef.current || createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user || user.id !== currentUserId) { setNotice("Please sign in again."); return; }
    const { data: conversation, error: conversationError } = await client.from("conversations")
      .select("customer_id,creator_id").eq("id", conversationId).maybeSingle();
    if (conversationError || !conversation) { setNotice("Conversation not found. Refresh and try again."); return; }
    if (![conversation.customer_id, conversation.creator_id].includes(user.id)) {
      setNotice("You cannot block users outside this conversation."); return;
    }
    const blockedId = conversation.customer_id === user.id ? conversation.creator_id : conversation.customer_id;
    const { error } = await client.from("message_blocks").insert({ blocker_id: user.id, blocked_id: blockedId });
    if (error && error.code !== "23505") setNotice(error.message);
    else { setBlocked(true); setBlockedByMe(true); setNotice("User blocked."); }
  }

  async function unblockUser() {
    const client = supabaseRef.current || createClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user || user.id !== currentUserId) { setNotice("Please sign in again."); return; }
    const { data: conversation, error: conversationError } = await client.from("conversations")
      .select("customer_id,creator_id").eq("id", conversationId).maybeSingle();
    if (conversationError || !conversation) { setNotice("Conversation not found. Refresh and try again."); return; }
    const blockedId = conversation.customer_id === user.id ? conversation.creator_id : conversation.customer_id;
    const { error } = await client.from("message_blocks").delete()
      .eq("blocker_id", user.id).eq("blocked_id", blockedId);
    if (error) { setNotice(error.message || "User could not be unblocked."); return; }
    const { data: incoming } = await client.from("message_blocks").select("id")
      .eq("blocker_id", blockedId).eq("blocked_id", user.id).limit(1);
    setBlockedByMe(false);
    setBlocked(Boolean(incoming?.length));
    setNotice(incoming?.length ? "Your block was removed, but this user has blocked you." : "User unblocked.");
  }

  async function reportMessage(messageId) {
    if (reportingId) return;
    const reason = window.prompt("Enter a reason for this report (3–1,000 characters):");
    if (reason === null) return;
    const cleanReason = reason.trim();
    if (cleanReason.length < 3) { setNotice("Report reason must be at least 3 characters."); return; }
    if (cleanReason.length > 1000) { setNotice("Keep the report reason under 1,000 characters."); return; }
    setReportingId(messageId);
    const client = supabaseRef.current || createClient();
    try {
      const { data: { user } } = await client.auth.getUser();
      if (!user || user.id !== currentUserId) { setNotice("Please sign in again."); return; }
      const { error } = await client.from("message_reports").insert({
        reporter_id: user.id, message_id: messageId, reason: cleanReason
      });
      if (error?.code === "23505") setNotice("You have already reported this message.");
      else setNotice(error ? error.message : "Report submitted.");
    } catch (error) {
      setNotice(error?.message || "Report could not be submitted.");
    } finally {
      setReportingId("");
    }
  }

  return <main className="page-shell messages-page">
    <header className="site-header"><Link className="logo" href="/">KAISALORA<span>.</span></Link><nav><Link href="/messages">Inbox</Link><Link href="/dashboard">My account</Link></nav></header>
    <section className="chat-shell">
      <div className="chat-topbar"><Link href="/messages" className="chat-back">← Inbox</Link><div className="chat-person">{otherAvatar ? <img src={otherAvatar} alt="" /> : <span>{(otherName || "K").slice(0,1).toUpperCase()}</span>}<div><strong>{otherName || (isCreator ? "Buyer" : "Seller")}</strong><small>KAISALORA messages</small></div></div><button type="button" className="chat-more" onClick={blockedByMe ? unblockUser : blockUser} disabled={blocked && !blockedByMe}>{blockedByMe ? "Unblock" : blocked ? "Blocked" : "Block"}</button></div>
      {productContext && <Link className="chat-product-context" href={"/product/" + productContext.id}>
        {productContext.thumbnailUrl ? <img src={productContext.thumbnailUrl} alt="" /> : <span className="chat-product-placeholder">K.</span>}
        <span><small>{contextPending ? "YOUR MESSAGE WILL INCLUDE THIS PRODUCT" : "PRODUCT CONTEXT"}</small><strong>{productContext.title}</strong><em>View product ↗</em></span>
      </Link>}
      <div className="chat-messages">
        {!messages.length && <div className="chat-empty"><strong>Start the conversation</strong><p>Introduce yourself and ask your question.</p></div>}
        {messages.map(message => <article className={"chat-bubble " + (message.sender_id === currentUserId ? "mine" : "theirs")} key={message.id}>
          {message.body !== "Attachment" && <p>{message.body}</p>}
          {message.attachment_path && <div className="chat-attachment">
            {message.attachment_mime?.startsWith("image/") && message.attachment_url && <a href={message.attachment_url} target="_blank" rel="noreferrer"><img src={message.attachment_url} alt={message.attachment_name || "Shared image"} /></a>}
            <div className="chat-attachment-info"><span>Attachment: {message.attachment_name || "File"}</span><small>{Math.max(1, Math.round((message.attachment_size || 0) / 1024))} KB</small>{message.attachment_url ? <a href={message.attachment_url} target="_blank" rel="noreferrer" download={message.attachment_name || undefined}>Open / Download</a> : <small>File unavailable</small>}</div>
          </div>}
          <div className="chat-message-meta"><time>{new Date(message.created_at).toLocaleString()}</time>{message.sender_id === currentUserId ? <span>{message.read_at ? "Seen" : "Sent"}</span> : <button type="button" onClick={() => reportMessage(message.id)} disabled={Boolean(reportingId)}>{reportingId === message.id ? "Reporting…" : "Report"}</button>}</div>
        </article>)}
        <div ref={bottom} />
      </div>
      {notice && <p className="chat-notice" role="status">{notice}</p>}
      <form className="chat-compose chat-compose-attachments" onSubmit={send}>
        <div className="chat-compose-tools">
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={chooseFile} disabled={blocked || busy} />
          {selectedFile && <span className="chat-selected-file">{selectedFile.name} <button type="button" onClick={() => { setSelectedFile(null); if (fileInput.current) fileInput.current.value = ""; }}>Remove</button></span>}
          <small>JPG, PNG, WEBP, PDF · Max 10 MB</small>
        </div>
        <textarea value={draft} onChange={e=>setDraft(e.target.value)} rows={2} maxLength={5000} placeholder={blocked ? "You blocked this user." : "Write a message…"} disabled={blocked || busy} />
        <button className="primary-button" disabled={blocked || busy || (!draft.trim() && !selectedFile)}>{busy ? "Sending…" : "Send"}</button>
      </form>
    </section>
  </main>;
}
