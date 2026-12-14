const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { createServer } = require("../server");

async function withServer(run, initialData = { updates: [], friends: [] }) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), "orkut-api-"));
  const dataFile = path.join(directory, "store.json");
  await fs.writeFile(dataFile, JSON.stringify(initialData));
  const server = createServer({ dataFile });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    await fs.rm(directory, { recursive: true, force: true });
  }
}

test("returns an empty feed and empty friend search without seed data", async () => {
  await withServer(async (baseUrl) => {
    const updates = await fetch(`${baseUrl}/api/updates`);
    assert.equal(updates.status, 200);
    assert.deepEqual((await updates.json()).data, []);

    const friends = await fetch(`${baseUrl}/api/friends?query=ana`);
    assert.equal(friends.status, 200);
    assert.deepEqual(await friends.json(), { data: [], meta: { total: 0 } });
  });
});

test("filters available friends by query and returns the matching total", async () => {
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/friends?query=ANA`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
      data: [{ id: "friend-1", name: "Ana Souza" }],
      meta: { total: 1 }
    });
  }, { updates: [], friends: [{ id: "friend-1", name: "Ana Souza" }, { id: "friend-2", name: "Bruno Lima" }] });
});

test("creates valid updates, persists them, and rejects invalid text with 422", async () => {
  await withServer(async (baseUrl) => {
    for (const text of ["", "   ", "x".repeat(2001)]) {
      const invalid = await fetch(`${baseUrl}/api/updates`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text })
      });
      assert.equal(invalid.status, 422);
    }

    const createdResponse = await fetch(`${baseUrl}/api/updates`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "  Olá, amigos!  " })
    });
    assert.equal(createdResponse.status, 201);
    const created = (await createdResponse.json()).data;
    assert.equal(created.text, "Olá, amigos!");
    assert.ok(created.id);
    assert.ok(Number.isFinite(Date.parse(created.createdAt)));

    const feed = await fetch(`${baseUrl}/api/updates`);
    assert.deepEqual((await feed.json()).data, [created]);
  });
});

test("serves only the frontend files and rejects malformed JSON", async () => {
  await withServer(async (baseUrl) => {
    const page = await fetch(baseUrl);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /id="orkut-page"/);

    const malformed = await fetch(`${baseUrl}/api/updates`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{"
    });
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).error, "JSON inválido.");

    const privateFile = await fetch(`${baseUrl}/data/orkut.json`);
    assert.equal(privateFile.status, 404);
  });
});
