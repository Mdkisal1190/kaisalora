import test from "node:test";
import assert from "node:assert/strict";
import { isIncomingMessageInsert } from "../app/messages/message-utils.mjs";

test("marks a newly inserted message from the other participant as incoming", () => {
  assert.equal(isIncomingMessageInsert({
    eventType: "INSERT",
    new: { sender_id: "seller-user" }
  }, "buyer-user"), true);
});

test("does not treat the current user's own message as incoming", () => {
  assert.equal(isIncomingMessageInsert({
    eventType: "INSERT",
    new: { sender_id: "buyer-user" }
  }, "buyer-user"), false);
});

test("does not mark updates or malformed events as incoming", () => {
  assert.equal(isIncomingMessageInsert({
    eventType: "UPDATE",
    new: { sender_id: "seller-user" }
  }, "buyer-user"), false);
  assert.equal(isIncomingMessageInsert({ eventType: "INSERT", new: {} }, "buyer-user"), false);
});
