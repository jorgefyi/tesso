import { blank } from "./text.js";

/**
 * Tables of a Cargo.toml: `{ name, start, end }`, where start and end bound the
 * lines under the header. Comments are blanked in `text`, and its indexes match
 * the source. Enough to edit a manifest without a TOML parser.
 */
export function readToml(source) {
  const text = source.replace(/"(?:\\.|[^"\\\n])*"|'[^'\n]*'|#[^\n]*/g, (match) =>
    match.startsWith("#") ? blank(match, /.+/) : match,
  );
  const tables = [];
  for (const match of text.matchAll(/^[ \t]*\[\[?([^[\]\n]+)\]\]?[ \t]*$/gm)) {
    const previous = tables.at(-1);
    if (previous) previous.end = match.index;
    const name = match[1].replace(/["'\s]/g, "");
    tables.push({ name, start: Math.min(match.index + match[0].length + 1, text.length), end: text.length });
  }
  return { text, tables };
}

/**
 * Where a crate is declared: `{ kind, start, end, value }`. Kind is "table" for
 * `[dependencies.name]`, "inline" for `{ … }`, "string" for a bare version, and
 * "other" for forms such as `name.workspace = true`. Null when it is not there.
 */
export function findDependency({ text, tables }, name) {
  for (const table of tables) {
    const found = /^(?:target\..+\.)?dependencies(?:\.(.+))?$/.exec(table.name);
    if (!found) continue;
    if (found[1] === name) {
      return { kind: "table", start: table.start, end: table.end, value: text.slice(table.start, table.end) };
    }
    if (found[1]) continue;
    const body = text.slice(table.start, table.end);
    const key = new RegExp(`^[ \\t]*["']?${name}["']?[ \\t]*(?:=[ \\t]*|(?=\\.))`, "m").exec(body);
    if (!key) continue;
    const start = table.start + key.index + key[0].length;
    const rest = text.slice(start, table.end);
    const inline = /^\{(?:"[^"]*"|'[^']*'|[^"'}])*\}/.exec(rest);
    if (inline) return { kind: "inline", start, end: start + inline[0].length, value: inline[0] };
    const string = /^(["'])(.*?)\1/.exec(rest);
    if (string) return { kind: "string", start, end: start + string[0].length, value: string[2] };
    return { kind: "other", start, end: start, value: "" };
  }
  return null;
}
