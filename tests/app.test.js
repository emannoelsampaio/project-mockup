const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { addContact, sendMessage, focusSelectedConversation, focusAfterConversationSelection } = require("../app.js");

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

test("adds a contact with trimmed name, phone, and email", () => {
  const items = [];
  const contact = addContact(items, { name: " Ana ", phone: " 555 ", email: " ana@example.com " });
  assert.equal(contact.name, "Ana");
  assert.equal(contact.phone, "555");
  assert.equal(contact.email, "ana@example.com");
  assert.deepEqual(items, [contact]);
});

test("does not add a contact with a blank field", () => {
  const items = [];
  assert.equal(addContact(items, { name: " ", phone: "555", email: "ana@example.com" }), null);
  assert.deepEqual(items, []);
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

test("uses a blue palette and a full-width WhatsApp container", () => {
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(styles, /--brand-primary:\s*#1769aa;/);
  assert.doesNotMatch(styles, /--green\b/);
  assert.match(styles, /\.app-shell\s*\{[^}]*\bwidth:\s*100%;/);
});

test("fills the viewport and lets the conversation list use remaining height", () => {
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(styles, /\.app-shell\s*\{[^}]*height:\s*100vh;[^}]*height:\s*100dvh;/);
  assert.match(styles, /\.conversation-list\s*\{[^}]*flex:\s*1;[^}]*min-height:\s*0;[^}]*overflow-y:\s*auto;/);
});

test("avoids green remnants and horizontal overflow on narrow viewports", () => {
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.doesNotMatch(styles, /#f7fbf9|#23392d18/i);
  assert.match(styles, /\.composer\s*\{[^}]*background:\s*#f7faff;/);
  assert.doesNotMatch(styles, /min-width:\s*320px/);
});

test("styles the contact dialog for focus, overlay, and narrow viewports", () => {
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(styles, /\.contact-dialog::backdrop\s*\{[^}]*backdrop-filter:\s*blur/);
  assert.match(styles, /\.contact-dialog input:focus-visible\s*\{/);
  assert.match(styles, /@media \(max-width: 480px\)/);
});
