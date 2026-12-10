const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("keeps message and contact controls presentation-only", () => {
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  assert.doesNotMatch(app, /function (?:addContact|sendMessage)\b/);
  assert.doesNotMatch(app, /\b(?:addContact|sendMessage)\(/);
  assert.match(html, /<button class="contact-add-button"[^>]*type="button"/);
  assert.match(html, /<button class="send-button" type="button">Enviar<\/button>/);
  assert.doesNotMatch(html, /<dialog\b|<form\b/);
});

test("uses a green palette and a full-width WhatsApp container", () => {
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(styles, /--brand-primary:\s*#128c7e;/);
  assert.match(styles, /\.app-shell\s*\{[^}]*\bwidth:\s*100%;/);
  assert.match(styles, /\.sidebar-header h1\s*\{[^}]*font-family:\s*Georgia,\s*"Times New Roman",\s*serif;/);
});

test("includes the conversation search, action icons, and attachment control", () => {
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  assert.match(html, /placeholder="Buscar conversa\.\.\."/);
  assert.match(html, /aria-label="Buscar na conversa"/);
  assert.match(html, /aria-label="Mais opções"/);
  assert.match(html, /aria-label="Anexar arquivo"/);
});

test("renders the date separator and read receipt for sent messages", () => {
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  assert.match(app, /dateSeparator\.textContent = "Hoje"/);
  assert.match(app, /receipt\.textContent = "✓✓"/);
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

test("keeps both regions visible side by side at narrow widths", () => {
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  assert.match(styles, /grid-template-columns:\s*minmax\(160px,\s*45%\)\s*minmax\(0,\s*1fr\)/);
  assert.match(styles, /@media \(max-width: 400px\)/);
  assert.match(styles, /@media \(max-width: 400px\) \{[\s\S]*?\.contact-add-button \{[^}]*width: 100%;[^}]*min-width: 0;[^}]*justify-content: center;/);
  assert.doesNotMatch(styles, /\.chat-panel\s*\{\s*display:\s*none/);
  assert.doesNotMatch(styles, /back-button/);
  assert.doesNotMatch(html, /back-button|Voltar para conversas/);
  assert.doesNotMatch(app, /backButton|focusAfterConversationSelection|mobile-chat-open/);
});

test("shows the requested conversation list time and online status", () => {
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(app, /listTime: "13:45"/);
  assert.match(app, /listStatus: "OnLine"/);
  assert.match(app, /if \(conversation\.listStatus\) timestamp\.className = "online-status"/);
  assert.match(styles, /\.conversation-meta \.online-status \{ color: #128c7e; font-weight: 700; \}/);
});

test("uses a light green background for sent messages", () => {
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(styles, /\.message\.sent\s*\{[^}]*background:\s*#d9f3e5;/);
});
