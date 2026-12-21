import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    "**/.next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Referências visuais exportadas não são código da aplicação.
    "ui-ux/prototypes/**",
    "infra/{dev,identity}/.local/**/ui-ux/prototypes/**",
    // Somente saídas geradas de builds preservados em laboratórios locais.
    "infra/{dev,identity}/.local/**/{out,build}/**",
  ]),
]);

export default eslintConfig;
