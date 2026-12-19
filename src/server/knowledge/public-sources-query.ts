import "server-only";

import { sourceClasses, sourceOwners } from "../../contracts/bff/public-sources.ts";
import { BffFault } from "../http/errors.ts";
import { readPublicCollectionSelection } from "./public-career-query.ts";

export function readPublicSourceSelection(input: unknown, zeroBased = false) {
  const selection = readPublicCollectionSelection(input, zeroBased);
  if ("query" in selection) {
    const { filter, tag } = selection.query;
    if ((filter && !sourceClasses.some(value => value === filter)) ||
        (tag && !sourceOwners.some(value => value === tag))) throw new BffFault("REQUEST_INVALID");
  }
  return selection;
}
