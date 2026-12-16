import { registerHooks, createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
// Somente no runner Node: reproduz o alias e as condições do marker já incluído no Next.
// Não substitui o marker por um stub: a condição default continua lançando o erro original.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier !== "server-only") return nextResolve(specifier, context);
    const entry = context.conditions.includes("react-server") ? "empty.js" : "index.js";
    return { url: pathToFileURL(require.resolve(`next/dist/compiled/server-only/${entry}`)).href, shortCircuit: true };
  },
});

// Uma regressão que use fetch global nunca faz rede na suíte offline.
globalThis.fetch = async () => { throw new Error("Network is disabled in offline BFF tests"); };
