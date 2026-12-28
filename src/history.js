import { createHash } from "node:crypto";
import { toLf } from "./text.js";

/** A short id for one version of a file. Line endings and outer whitespace do not count. */
export function fingerprint(text) {
  return createHash("sha256").update(toLf(text).trim()).digest("hex").slice(0, 12);
}

/**
 * Whether the registry shipped this exact text before. `history` maps each target,
 * and "css", to the fingerprints of every version. Other registries can leave it out.
 */
export function isPastVersion(item, key, text) {
  return item.history?.[key]?.includes(fingerprint(text)) ?? false;
}
