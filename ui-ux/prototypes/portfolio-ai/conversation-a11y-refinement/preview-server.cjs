const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const http = require("node:http");
const { createRequire } = require("node:module");
const workspace = path.resolve(__dirname, "../../../..");
const workspaceRequire = createRequire(path.join(workspace, "package.json"));
const { webpack } = workspaceRequire("next/dist/compiled/webpack/webpack");
const output = fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-ai-preview-"));
const clearOutput = () => {
  const bundle = path.join(output, "preview.js");
  if (fs.existsSync(bundle)) fs.unlinkSync(bundle);
  if (fs.existsSync(output)) fs.rmdirSync(output);
};
const compiler = webpack({
  mode: "development", devtool: false, target: "web",
  entry: path.join(__dirname, "preview.tsx"),
  output: { path: output, filename: "preview.js" },
  resolve: { extensions: [".tsx", ".ts", ".js"], alias: { "@": path.join(workspace, "src") } },
  module: { rules: [{ test: /\.tsx?$/, exclude: /node_modules/, use: path.join(__dirname, "tsx-loader.cjs") }] },
});

compiler.run((error, stats) => {
  compiler.close(() => {
    if (error || stats.hasErrors()) {
      console.error(error || stats.toString({ all: false, errors: true }));
      clearOutput();
      process.exitCode = 1;
      return;
    }
    const chunks = path.join(workspace, ".next/static/chunks");
    const css = fs.readdirSync(chunks).filter((file) => file.endsWith(".css"));
    if (!css.length) throw new Error("Execute yarn build antes de iniciar a prévia.");
    const server = http.createServer((request, response) => {
      const pathname = new URL(request.url, "http://localhost").pathname;
      const routes = {
        "/": [path.join(__dirname, "index.html"), "text/html; charset=utf-8"],
        "/preview.js": [path.join(output, "preview.js"), "text/javascript; charset=utf-8"],
        "/preview.css": [path.join(__dirname, "preview.css"), "text/css; charset=utf-8"],
      };
      if (pathname === "/styles.css") {
        try {
          const current = fs.readdirSync(chunks).filter((file) => file.endsWith(".css"));
          const body = current.map((file) => fs.readFileSync(path.join(chunks, file), "utf8")).join("\n");
          response.writeHead(200, { "Content-Type": "text/css; charset=utf-8" });
          response.end(body);
        } catch {
          response.writeHead(503, { "Content-Type": "text/plain; charset=utf-8" });
          response.end("Aguarde o build e recarregue a prévia.");
        }
      } else if (routes[pathname]) {
        response.writeHead(200, { "Content-Type": routes[pathname][1] });
        response.end(fs.readFileSync(routes[pathname][0]));
      } else {
        response.writeHead(pathname === "/favicon.ico" ? 204 : 404);
        response.end();
      }
    });
    server.listen(Number(process.argv[2] || 3100), "127.0.0.1", () => {
      console.log(`Prévia isolada: http://localhost:${server.address().port}`);
    });
    server.once("error", (error) => {
      console.error(`Não foi possível iniciar a prévia: ${error.message}`);
      clearOutput();
      process.exitCode = 1;
    });
    const stop = () => server.close(() => {
      clearOutput();
      process.exit();
    });
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
  });
});
