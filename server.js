const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");

const ROOT = __dirname;
const MAX_BODY_BYTES = 32 * 1024;
const MAX_UPDATE_LENGTH = 2000;
const PUBLIC_FILES = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/app.js", ["app.js", "text/javascript; charset=utf-8"]],
  ["/styles.css", ["styles.css", "text/css; charset=utf-8"]]
]);

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function sendJson(response, status, payload) {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  response.end(JSON.stringify(payload));
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let rejected = false;
    request.on("data", (chunk) => {
      if (rejected) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        rejected = true;
        chunks.length = 0;
        reject(new HttpError(413, "Corpo da requisição muito grande."));
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      if (rejected) return;
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(new HttpError(400, "JSON inválido."));
      }
    });
    request.on("error", (error) => {
      if (!rejected) reject(error);
    });
  });
}

function createServer({ dataFile = path.join(ROOT, "data", "orkut.json") } = {}) {
  let writes = Promise.resolve();
  const serialize = (operation) => {
    const current = writes.then(operation);
    writes = current.catch(() => {});
    return current;
  };

  async function readData() {
    try {
      const content = await fs.readFile(dataFile, "utf8");
      const data = JSON.parse(content);
      if (!data || !Array.isArray(data.updates) || !Array.isArray(data.friends)) {
        throw new Error("Invalid local data structure");
      }
      return data;
    } catch (error) {
      if (error.code === "ENOENT") return { updates: [], friends: [] };
      throw error;
    }
  }

  async function saveData(data) {
    await fs.mkdir(path.dirname(dataFile), { recursive: true });
    const temporaryFile = `${dataFile}.${process.pid}.${crypto.randomUUID()}.tmp`;
    await fs.writeFile(temporaryFile, JSON.stringify(data), { encoding: "utf8", flag: "wx" });
    await fs.rename(temporaryFile, dataFile);
  }

  async function handle(request, response) {
    const url = new URL(request.url, "http://127.0.0.1");
    if (url.pathname === "/api/updates" && request.method === "GET") {
      const data = await serialize(readData);
      sendJson(response, 200, { data: data.updates });
      return;
    }
    if (url.pathname === "/api/updates" && request.method === "POST") {
      const body = await readJsonBody(request);
      if (!body || typeof body.text !== "string" || !body.text.trim() || body.text.length > MAX_UPDATE_LENGTH) {
        throw new HttpError(422, `O texto deve conter entre 1 e ${MAX_UPDATE_LENGTH} caracteres.`);
      }
      const update = {
        id: crypto.randomUUID(),
        text: body.text.trim(),
        createdAt: new Date().toISOString()
      };
      const data = await serialize(async () => {
        const current = await readData();
        current.updates.unshift(update);
        await saveData(current);
        return update;
      });
      sendJson(response, 201, { data });
      return;
    }
    if (url.pathname === "/api/friends" && request.method === "GET") {
      const query = (url.searchParams.get("query") || "").trim().toLocaleLowerCase("pt-BR");
      const data = await serialize(readData);
      const friends = data.friends.filter((friend) => friend.name.toLocaleLowerCase("pt-BR").includes(query));
      sendJson(response, 200, { data: friends, meta: { total: friends.length } });
      return;
    }

    if (url.pathname.startsWith("/api/")) {
      const knownRoute = url.pathname === "/api/updates" || url.pathname === "/api/friends";
      sendJson(response, knownRoute ? 405 : 404, { error: knownRoute ? "Método não permitido." : "Rota não encontrada." });
      return;
    }

    const file = PUBLIC_FILES.get(url.pathname);
    if (!file || request.method !== "GET" && request.method !== "HEAD") {
      sendJson(response, 404, { error: "Recurso não encontrado." });
      return;
    }
    const content = await fs.readFile(path.join(ROOT, file[0]));
    response.writeHead(200, { "content-type": file[1], "content-length": content.length });
    response.end(request.method === "HEAD" ? undefined : content);
  }

  return http.createServer((request, response) => {
    handle(request, response).catch((error) => {
      if (response.headersSent) {
        response.destroy(error);
        return;
      }
      if (error instanceof HttpError) {
        sendJson(response, error.status, { error: error.message });
        return;
      }
      sendJson(response, 500, { error: "Erro interno do servidor." });
    });
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const server = createServer();
  server.listen(port, "127.0.0.1", () => {
    process.stdout.write(`Orkut disponível em http://127.0.0.1:${port}\n`);
  });
}

module.exports = { createServer };
