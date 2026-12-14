const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

class Element {
  constructor() {
    this.children = [];
    this.attributes = new Map();
    this.listeners = new Map();
    this.hidden = false;
    this.disabled = false;
    this.value = "";
    this._text = "";
  }
  get textContent() {
    return this._text + this.children.map((child) => typeof child === "string" ? child : child.textContent).join("");
  }
  set textContent(value) {
    this._text = String(value);
    this.children = [];
  }
  append(...items) { this.children.push(...items); }
  replaceChildren(...items) { this._text = ""; this.children = items; }
  setAttribute(name, value) { this.attributes.set(name, String(value)); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  addEventListener(name, callback) { this.listeners.set(name, callback); }
  emit(name) { return this.listeners.get(name)?.(); }
  closest() { return this.parentSection; }
  focus() { this.focused = true; }
}

function createHarness() {
  const page = new Element();
  const updatesSection = new Element();
  const friendsSection = new Element();
  const elements = new Map();
  const selectors = new Map();
  const requests = [];
  const add = (id) => {
    const element = new Element();
    elements.set(id, element);
    return element;
  };
  selectors.set(".orkut-updates", updatesSection);
  selectors.set("#update-text", add("update-text"));
  selectors.set("#post-update", add("post-update"));
  selectors.set("#cancel-update", add("cancel-update"));
  selectors.set("#compose-status", add("compose-status"));
  selectors.set("#updates-status", add("updates-status"));
  selectors.set("#updates-list", add("updates-list"));
  selectors.set(".orkut-empty", add("empty-state"));
  const search = add("friends-search");
  search.parentSection = friendsSection;
  selectors.set("#friends-search", search);
  const friendsHeading = add("friends-heading");
  friendsHeading.textContent = "amigos (0)";
  selectors.set("#friends-heading", friendsHeading);
  selectors.set("#friends-status", add("friends-status"));
  selectors.set("#friends-list", add("friends-list"));
  page.querySelector = (selector) => selectors.get(selector) ?? null;
  const document = {
    getElementById: (id) => id === "orkut-page" ? page : elements.get(id) ?? add(id),
    createElement: () => new Element()
  };
  const fetch = (url, options = {}) => new Promise((resolve) => {
    requests.push({ url, options, respond(payload, status = 200) {
      resolve({ ok: status >= 200 && status < 300, json: async () => payload });
    } });
  });
  vm.runInNewContext(fs.readFileSync(require.resolve("../app.js"), "utf8"), {
    document, fetch, AbortController, Date,
    setTimeout(callback) { callback(); return 1; },
    clearTimeout() {}
  });
  return { elements, requests, updatesSection, friendsSection };
}

async function flush() {
  await new Promise((resolve) => setImmediate(resolve));
}

test("loads the feed and friends through the API and renders returned data", async () => {
  const app = createHarness();
  assert.equal(app.requests[0].url, "/api/updates");
  assert.equal(app.requests[1].url, "/api/friends?query=");
  assert.equal(app.updatesSection.getAttribute("aria-busy"), "true");
  assert.equal(app.elements.get("updates-status").textContent, "Carregando atualizações…");
  assert.equal(app.elements.get("friends-status").textContent, "Carregando amigos…");
  app.requests[0].respond({ data: [{ id: "u1", text: "Olá, amigos!", createdAt: "2026-01-02T12:00:00.000Z" }] });
  app.requests[1].respond({ data: [{ id: "f1", name: "Ana Costa" }], meta: { total: 1 } });
  await flush();
  assert.match(app.elements.get("updates-list").textContent, /Olá, amigos!/);
  assert.equal(app.elements.get("empty-state").hidden, true);
  assert.equal(app.elements.get("friends-list").textContent, "Ana Costa");
  assert.equal(app.elements.get("friends-heading").textContent, "amigos (1)");
  assert.equal(app.updatesSection.getAttribute("aria-busy"), "false");
  assert.equal(app.elements.get("updates-status").textContent, "");
});

test("posts an update from the POST response and blocks empty input", async () => {
  const app = createHarness();
  app.requests[0].respond({ data: [] });
  app.requests[1].respond({ data: [], meta: { total: 0 } });
  await flush();
  const input = app.elements.get("update-text");
  const button = app.elements.get("post-update");
  input.value = "   ";
  await button.emit("click");
  assert.equal(app.requests.length, 2);
  assert.equal(input.focused, true);
  assert.match(app.elements.get("compose-status").textContent, /Escreva uma atualização/);

  input.value = "Meu primeiro recado";
  const posting = button.emit("click");
  assert.equal(app.requests[2].url, "/api/updates");
  assert.equal(app.requests[2].options.method, "POST");
  assert.deepEqual(JSON.parse(app.requests[2].options.body), { text: "Meu primeiro recado" });
  assert.equal(button.disabled, true);
  assert.equal(app.elements.get("compose-status").textContent, "Publicando…");
  app.requests[2].respond({ data: { id: "u1", text: "Meu primeiro recado", createdAt: "2026-01-02T12:00:00.000Z" } }, 201);
  await posting;
  assert.equal(app.requests.length, 3);
  assert.match(app.elements.get("updates-list").textContent, /Meu primeiro recado/);
  assert.equal(app.elements.get("empty-state").hidden, true);
  assert.equal(app.updatesSection.getAttribute("aria-busy"), "false");
  assert.equal(input.value, "");
  assert.equal(button.disabled, false);
  assert.equal(app.elements.get("compose-status").textContent, "Atualização publicada.");
});

test("preserves a draft typed while a post is pending", async () => {
  const app = createHarness();
  app.requests[1].respond({ data: [], meta: { total: 0 } });
  const input = app.elements.get("update-text");
  input.value = "Texto enviado";
  const posting = app.elements.get("post-update").emit("click");
  input.value = "Novo rascunho";
  app.requests[2].respond({ data: { id: "u1", text: "Texto enviado", createdAt: "2026-01-02T12:00:00.000Z" } }, 201);
  await posting;
  assert.equal(input.value, "Novo rascunho");
});

test("merges a pending feed response with a successful post", async () => {
  const app = createHarness();
  app.requests[1].respond({ data: [], meta: { total: 0 } });

  const input = app.elements.get("update-text");
  input.value = "Publicação recente";
  const posting = app.elements.get("post-update").emit("click");
  app.requests[2].respond({ data: { id: "u1", text: "Publicação recente", createdAt: "2026-01-02T12:00:00.000Z" } }, 201);
  await posting;
  assert.match(app.elements.get("updates-list").textContent, /Publicação recente/);
  assert.equal(app.updatesSection.getAttribute("aria-busy"), "true");

  app.requests[0].respond({ data: [{ id: "old", text: "Atualização existente", createdAt: "2026-01-01T12:00:00.000Z" }] });
  await flush();
  assert.match(app.elements.get("updates-list").textContent, /Publicação recente/);
  assert.match(app.elements.get("updates-list").textContent, /Atualização existente/);
  assert.equal(app.elements.get("updates-status").textContent, "");
  assert.equal(app.updatesSection.getAttribute("aria-busy"), "false");
});

test("searches friends and reflects API results and count", async () => {
  const app = createHarness();
  app.requests[0].respond({ data: [] });
  app.requests[1].respond({ data: [], meta: { total: 0 } });
  await flush();
  const search = app.elements.get("friends-search");
  search.value = "Ana Silva&";
  search.emit("input");
  assert.equal(app.requests[2].url, "/api/friends?query=Ana%20Silva%26");
  assert.equal(app.friendsSection.getAttribute("aria-busy"), "true");
  assert.equal(app.elements.get("friends-status").textContent, "Carregando amigos…");
  app.requests[2].respond({ data: [{ id: "f1", name: "Ana Silva" }, { id: "f2", name: "Ana Souza" }], meta: { total: 2 } });
  await flush();
  assert.deepEqual(app.elements.get("friends-list").children.map((friend) => friend.textContent), ["Ana Silva", "Ana Souza"]);
  assert.equal(app.elements.get("friends-heading").textContent, "amigos (2)");
  assert.equal(app.elements.get("friends-status").textContent, "");
  assert.equal(app.friendsSection.getAttribute("aria-busy"), "false");
});

test("shows API errors locally and leaves other sections available", async () => {
  const app = createHarness();
  app.requests[0].respond({ error: "Falha controlada no feed" }, 500);
  app.requests[1].respond({ error: "Falha controlada na busca" }, 500);
  await flush();
  assert.match(app.elements.get("updates-status").textContent, /Falha controlada no feed/);
  assert.match(app.elements.get("friends-status").textContent, /Falha controlada na busca/);
  assert.equal(app.updatesSection.getAttribute("aria-busy"), "false");
  assert.equal(app.friendsSection.getAttribute("aria-busy"), "false");

  app.elements.get("update-text").value = "Publicação que falha";
  const posting = app.elements.get("post-update").emit("click");
  app.requests[2].respond({ error: "Falha controlada ao publicar" }, 500);
  await posting;
  assert.match(app.elements.get("compose-status").textContent, /Falha controlada ao publicar/);
  assert.equal(app.elements.get("update-text").value, "Publicação que falha");
  assert.equal(app.elements.get("post-update").disabled, false);
  assert.equal(app.elements.get("friends-heading").textContent, "amigos (0)");
});
