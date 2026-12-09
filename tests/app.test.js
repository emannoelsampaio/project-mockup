const test = require("node:test");
const assert = require("node:assert/strict");
const { sendMessage, focusSelectedConversation, focusAfterConversationSelection } = require("../app.js");

test("adds a non-empty message without removing chat history", () => {
  const conversations = [{ id: "a", messages: [{ text: "anterior" }] }, { id: "b", messages: [] }];
  const message = sendMessage(conversations, "a", " nova mensagem ");
  assert.equal(message.text, "nova mensagem");
  assert.equal(message.direction, "sent");
  assert.deepEqual(conversations[0].messages.map((item) => item.text), ["anterior", "nova mensagem"]);
  assert.equal(conversations[1].messages.length, 0);
});

test("ignores an empty message", () => {
  const conversations = [{ id: "a", messages: [] }];
  assert.equal(sendMessage(conversations, "a", "   "), null);
  assert.equal(conversations[0].messages.length, 0);
});

test("restores focus to the selected conversation button", () => {
  let focused = false;
  focusSelectedConversation({ querySelector: () => ({ focus: () => { focused = true; } }) });
  assert.equal(focused, true);
});

test("focuses the visible back control after selecting a conversation on mobile", () => {
  let backButtonFocused = false;
  const backButton = { focus: () => { backButtonFocused = true; } };
  focusAfterConversationSelection({}, backButton, true);
  assert.equal(backButtonFocused, true);
});

test("keeps focus on the selected conversation on wider screens", () => {
  let focused = false;
  const list = { querySelector: () => ({ focus: () => { focused = true; } }) };
  focusAfterConversationSelection(list, {}, false);
  assert.equal(focused, true);
});
