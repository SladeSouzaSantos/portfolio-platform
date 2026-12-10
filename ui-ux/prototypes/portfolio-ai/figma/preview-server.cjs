// Visualizador estático de protótipos. Não é servidor da aplicação nem API de negócio.
const http = require("node:http");
const fs = require("node:fs/promises");
const path = require("node:path");

const artifactRoot = __dirname;
const projectRoot = path.resolve(artifactRoot, "../../../..");
const contentTypes = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".json": "application/json; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
};

const server = http.createServer(async (request, response) => {
  try {
    if (request.method !== "GET" && request.method !== "HEAD") {
      response.writeHead(405);
      response.end();
      return;
    }

    const url = new URL(request.url, "http://127.0.0.1:4318");
    let target;
    if (url.pathname === "/tokens.css") {
      target = path.join(projectRoot, "src/styles/design-tokens.css");
    } else if (url.pathname === "/stitch.html") {
      target = path.join(projectRoot, "ui-ux/prototypes/portfolio-ai/stitch/career_assistant.html");
    } else {
      const pathname = url.pathname === "/" ? "/review.html" : url.pathname;
      target = path.resolve(artifactRoot, `.${decodeURIComponent(pathname)}`);
      if (!target.startsWith(artifactRoot + path.sep)) throw new Error("Outside prototype directory");
    }

    const body = await fs.readFile(target);
    response.writeHead(200, {
      "Content-Type": contentTypes[path.extname(target)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(404);
    response.end("Referência não encontrada.");
  }
});

server.on("error", (error) => {
  console.error(error.code === "EADDRINUSE" ? "A porta 4318 está ocupada. Encerre o visualizador anterior." : error.message);
  process.exitCode = 1;
});

server.listen(4318, "127.0.0.1", () => {
  console.log("Referências visuais: http://127.0.0.1:4318/review.html");
});
