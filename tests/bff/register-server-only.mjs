import "../support/register-next-server-only.mjs";

// Uma regressão que use fetch global nunca faz rede na suíte offline.
globalThis.fetch = async () => { throw new Error("Network is disabled in offline BFF tests"); };
