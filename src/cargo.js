import fs from "node:fs";
import path from "node:path";
import { ASSETS_TOML } from "./constants.js";
import { editLines } from "./text.js";
import { readToml } from "./toml.js";

const NAME = "package.metadata.fusor";
const SECTION = `[${NAME}]`;

export function patchCargoToml(source) {
  const notes = [];
  const text = editLines(source, (lf) => patch(lf, notes));
  return { text, notes };
}

function patch(text, notes) {
  const toml = readToml(text);
  const table = toml.tables.find((entry) => entry.name === NAME);
  const hasAssetsTable = toml.tables.some((entry) => entry.name === `${NAME}.assets`);

  if (!table) {
    if (hasAssetsTable) return text;
    const metadata = toml.tables.find((entry) => entry.name === "package.metadata");
    if (metadata && /^\s*fusor\s*[.=]/m.test(toml.text.slice(metadata.start, metadata.end))) {
      notes.push(`kept fusor under [package.metadata]. Check that it sets ${ASSETS_TOML}`);
      return text;
    }
    notes.push(`added ${SECTION}`);
    const body = text.endsWith("\n") || text.length === 0 ? text : `${text}\n`;
    return `${body}\n${SECTION}\n${ASSETS_TOML}\n`;
  }

  // A header on the last line, with no newline after it, still needs one before the key.
  const head = text.slice(0, table.start);
  const section = text.slice(table.start, table.end).split("\n");
  const buildIndex = section.findIndex((line) => /^\s*assets-build\s*=/.test(line));
  if (buildIndex !== -1 && isRetiredAssetsBuild(section[buildIndex])) {
    section.splice(buildIndex, 1);
    notes.push("removed assets-build");
  }

  const assets = section.find((line) => /^\s*assets\s*[.=]/.test(line));
  if (!assets && !hasAssetsTable) {
    let insertAt = section.length;
    while (insertAt > 0 && section[insertAt - 1].trim() === "") insertAt--;
    section.splice(insertAt, 0, ASSETS_TOML);
    notes.push(`set ${ASSETS_TOML}`);
  } else if (assets && /^\s*assets\s*=\s*["']/.test(assets)) {
    notes.push(
      'kept assets as a directory string. Fusor 0.1.6 wants assets = { "/" = "public" }',
    );
  }
  const gap = head.endsWith("\n") ? "" : "\n";
  return `${head}${gap}${section.join("\n")}${text.slice(table.end)}`;
}

/** `tesso build` no longer exists, so drop the hook init used to write. */
function isRetiredAssetsBuild(line) {
  const compact = line.replace(/\s+/g, "");
  return (
    compact === 'assets-build=["npx","tesso-ui","build"]' ||
    compact === 'assets-build=["npx","fusor-tokens","build"]'
  );
}

/** The `tailwind` path in `[package.metadata.fusor]`, or null when unset. */
export function readFusorTailwind(source) {
  return readFusorString(source, "tailwind");
}

/** The `<link>` for a stylesheet in `public/`, under the app's `base-path`. */
export function stylesheetLink(cwd, name) {
  const file = path.join(cwd, "Cargo.toml");
  const base = (fs.existsSync(file) && readFusorString(fs.readFileSync(file, "utf8"), "base-path")) || "/";
  return `<link rel="stylesheet" href="${base.endsWith("/") ? base : `${base}/`}${name}" />`;
}

function readFusorString(source, key) {
  const { text, tables } = readToml(source);
  const table = tables.find((entry) => entry.name === NAME);
  if (!table) return null;
  return new RegExp(`^\\s*${key}\\s*=\\s*["']([^"']+)["']`, "m").exec(text.slice(table.start, table.end))?.[1] ?? null;
}

export function patchCargoFile(cwd) {
  const file = path.join(cwd, "Cargo.toml");
  if (!fs.existsSync(file)) {
    return { file, notes: ["no Cargo.toml found. Add [package.metadata.fusor] when the Fusor app exists"] };
  }
  const source = fs.readFileSync(file, "utf8");
  const { text, notes } = patchCargoToml(source);
  if (text !== source) fs.writeFileSync(file, text);
  return { file, notes: notes.length ? notes : ["Cargo.toml already wired"] };
}
