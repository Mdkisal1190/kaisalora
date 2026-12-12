export function isIncomingMessageInsert(payload, currentUserId) {
  return payload?.eventType === "INSERT"
    && typeof payload.new?.sender_id === "string"
    && payload.new.sender_id !== currentUserId;
}
