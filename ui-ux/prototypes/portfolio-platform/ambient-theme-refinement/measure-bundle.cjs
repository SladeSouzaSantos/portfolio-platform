const fs = require("node:fs/promises");
const path = require("node:path");
const zlib = require("node:zlib");
const root = path.resolve(__dirname, "../../../..");
(async () => {
  const directory = path.join(root, ".next/static/chunks");
  const chunks = [];
  for (const name of await fs.readdir(directory)) {
    if (!name.endsWith(".js")) continue;
    const buffer = await fs.readFile(path.join(directory, name));
    if (buffer.includes(Buffer.from("u_distortion"))) chunks.push({ file: name, bytes: buffer.length, gzipBytes: zlib.gzipSync(buffer).length });
  }
  const result = { rendererChunks: chunks, baselineAvailable: false, note: "Tamanho dos chunks que contêm o shader, não diferença total de bundle nem benchmark de produção." };
  await fs.writeFile(path.join(__dirname, "bundle-results.json"), JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify(result));
})();
