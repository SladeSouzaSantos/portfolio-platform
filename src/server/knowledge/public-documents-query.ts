import "server-only";

import { documentClasses } from "../../contracts/bff/public-documents.ts";
import { BffFault } from "../http/errors.ts";
import { readPublicCollectionSelection } from "./public-career-query.ts";

export function readPublicDocumentSelection(input: unknown, zeroBased = false) {
  const selection = readPublicCollectionSelection(input, zeroBased);
  if ("query" in selection) {
    const { filter, tag } = selection.query;
    if (tag || (filter && !documentClasses.some(value => value === filter))) throw new BffFault("REQUEST_INVALID");
  }
  return selection;
}
