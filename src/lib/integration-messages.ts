import { isBffErrorCode, type BffErrorCode } from "../contracts/bff/errors.ts";
import ptBR from "../utils/integration.pt-BR.json" with { type: "json" };

const catalogs = {
  "pt-BR": ptBR,
} satisfies Record<string, Record<BffErrorCode, string>>;

export function integrationErrorMessage(code: unknown, locale: keyof typeof catalogs = "pt-BR"): string {
  const catalog = Object.hasOwn(catalogs, locale) ? catalogs[locale] : ptBR;
  return catalog[isBffErrorCode(code) ? code : "INTERNAL_ERROR"];
}
