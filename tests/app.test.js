const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("renders the Orkut home layout", () => {
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(html, /id="orkut-page"/);
  assert.match(html, /Início[\s\S]*Perfil[\s\S]*Scraps[\s\S]*Comunidades[\s\S]*Aplicativos[\s\S]*Menu[\s\S]*Sair/);
  assert.match(html, /Clique para deixar um recado para seus amigos, para postar uma foto, vídeo e mais\./);
  assert.match(html, /Postar[\s\S]*Cancelar/);
  assert.match(html, /Atualizações de: todos[\s\S]*Sem atualizações[\s\S]*mostrar mais/);
  assert.match(html, /Visitantes recentes[\s\S]*amigos \(0\)[\s\S]*buscar amigos/);
  assert.match(html, /Uma local, por ex\. Nova Iorque/);
  assert.match(html, /Uma instituição de ensino, por ex\. Harvard/);
  assert.match(html, /Uma pessoa, por ex\. Adriana Lima/);
  assert.match(html, /techTudo\.com\.br/);
  assert.match(styles, /#orkut-page \{[^}]*background: #e5e5e5/);
  assert.match(styles, /\.orkut-header \{[^}]*background: #d4e4f5/);
});

test("keeps message and contact controls presentation-only", () => {
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  assert.doesNotMatch(app, /function (?:addContact|sendMessage)\b/);
  assert.doesNotMatch(app, /\b(?:addContact|sendMessage)\(/);
  assert.match(html, /<button class="contact-add-button"[^>]*type="button"/);
  assert.match(html, /<button class="send-button" type="button">Enviar<\/button>/);
  assert.doesNotMatch(html, /<dialog\b|<form\b/);
});

test("keeps unconfirmed contacts visible without opening or inventing message history", () => {
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  assert.match(app, /button\.disabled = conversation\.id !== selectedConversationId;/);
  assert.doesNotMatch(app, /A apresentação ficou pronta|Vamos tomar um café esta semana|Combinado! ☕/);
});

test("uses a green palette and a full-width WhatsApp container", () => {
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(styles, /--brand-primary:\s*#0b3d2e;/);
  assert.match(styles, /\.app-shell\s*\{[^}]*\bwidth:\s*100%;/);
  assert.match(styles, /\.sidebar-header h1\s*\{[^}]*font-family:\s*Georgia,\s*"Times New Roman",\s*serif;/);
});

test("includes the conversation search, action icons, and attachment control", () => {
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  assert.match(html, /placeholder="Buscar conversas"/);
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
  assert.match(styles, /\.composer\s*\{[^}]*background:\s*#fff;/);
  assert.doesNotMatch(styles, /min-width:\s*320px/);
});

test("keeps all three regions in explicit columns at narrow widths", () => {
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  assert.match(styles, /grid-template-columns:\s*minmax\(160px,\s*45%\)\s*minmax\(360px,\s*1fr\)\s*220px/);
  assert.match(styles, /@media \(max-width: 799px\) \{\s*#app-shell \{[^}]*overflow-x: auto;/);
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
  assert.match(app, /id: "leo", name: "Leo Martins", listTime: "Ontem"/);
  assert.match(app, /if \(conversation\.listStatus\) timestamp\.className = "online-status"/);
  assert.match(styles, /\.conversation-meta \.online-status \{ color: #128c7e; font-weight: 700; \}/);
});

test("uses a light green background for sent messages", () => {
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(styles, /\.message\.sent\s*\{[^}]*background:\s*#d2e3d9;/);
});

test("matches Maya's conversation content and reference proportions", () => {
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(app, /id: "maya", name: "Maya Costa"/);
  assert.match(app, /text: "Foi ótimo, obrigado 😄"/);
  assert.match(styles, /grid-template-columns: 264px minmax\(0, 1fr\) 264px/);
  assert.match(styles, /background-image: none;/);
});

test("renders the three-column demo and the requested conversation details", () => {
  const html = fs.readFileSync(require.resolve("../index.html"), "utf8");
  const app = fs.readFileSync(require.resolve("../app.js"), "utf8");
  const styles = fs.readFileSync(require.resolve("../styles.css"), "utf8");
  assert.match(html, /DEMONSTRAÇÃO LOCAL/);
  assert.match(html, /Buscar conversas/);
  assert.match(html, /Mídia e documentos[\s\S]*12 Itens/);
  assert.match(html, /\(55\) 11 99842-1024/);
  assert.match(html, /Product Designer • Disponível para café ☕/);
  assert.match(html, /Tudo ótimo por aqui![\s\S]*Vamos marcar um café\?[\s\S]*Já ouço o áudio/);
  assert.match(app, /time: "14:20"/);
  assert.match(app, /time: "14:21"/);
  assert.match(app, /time: "14:22"/);
  assert.match(app, /Maya Costa\\nOi! Como foi o seu dia\\?/);
  assert.match(styles, /grid-template-columns: minmax\(220px, 25%\) minmax\(360px, 1fr\) minmax\(220px, 25%\)/);
});
