import { registerHooks, createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
// Reproduz no runner Node o alias e as condições do marker original do Next.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier !== "server-only") return nextResolve(specifier, context);
    const entry = context.conditions.includes("react-server") ? "empty.js" : "index.js";
    return { url: pathToFileURL(require.resolve(`next/dist/compiled/server-only/${entry}`)).href, shortCircuit: true };
  },
});
