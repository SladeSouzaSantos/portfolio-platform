const path = require("node:path");
const { createRequire } = require("node:module");
const workspaceRequire = createRequire(path.resolve(__dirname, "../../../../package.json"));
const ts = workspaceRequire("typescript");

module.exports = function transpile(source) {
  return ts.transpileModule(source, {
    fileName: this.resourcePath,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
};
