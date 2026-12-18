import "server-only";

import { competencyBases, competencyKinds, courseStatuses, type PublicLearningArea } from "../../contracts/bff/public-learning.ts";
import { BffFault } from "../http/errors.ts";
import { readPublicCollectionSelection } from "./public-career-query.ts";

export function readPublicLearningSelection(area: PublicLearningArea, input: unknown, zeroBased = false) {
  const selection = readPublicCollectionSelection(input, zeroBased);
  if ("id" in selection) return selection;
  const { filter, tag } = selection.query;
  const filters = area === "courses" ? courseStatuses : competencyKinds;
  if ((filter && !filters.some(value => value === filter)) ||
      (area === "competencies" && tag && !competencyBases.some(value => value === tag))) {
    throw new BffFault("REQUEST_INVALID");
  }
  return selection;
}
