import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GROUPS } from "./build-docs.mjs";

const siteDir = path.dirname(fileURLToPath(import.meta.url));
const registryDir = path.resolve(siteDir, "../registry");
const outDir = path.join(siteDir, "public", "r");

fs.mkdirSync(outDir, { recursive: true });
const names = fs
  .readdirSync(registryDir)
  .filter((name) => name.endsWith(".json") && name !== "index.json")
  .sort();

const groupOf = (name) => Object.keys(GROUPS).find((group) => GROUPS[group].includes(name));

const components = [];
for (const filename of names) {
  const source = path.join(registryDir, filename);
  const json = JSON.parse(fs.readFileSync(source, "utf8"));
  fs.copyFileSync(source, path.join(outDir, filename));
  components.push({
    name: json.name,
    kind: json.kind ?? "component",
    title: json.title,
    description: json.description,
    dependencies: json.dependencies ?? [],
    group: groupOf(json.name),
    fusor: json.fusor,
    tessoUi: json.tessoUi,
    webSysFeatures: json.cargo?.webSysFeatures ?? [],
    docsUrl: `https://tesso.fyi/docs/${json.name}`,
  });
}

const index = {
  registry: "https://tesso.fyi/r/",
  components,
};
fs.writeFileSync(path.join(outDir, "index.json"), `${JSON.stringify(index, null, 2)}\n`);

// `tesso init` names this URL in tesso.config.json.
fs.copyFileSync(path.join(siteDir, "../schema.json"), path.join(siteDir, "public", "schema.json"));

// The landing page runs the CLI's own token check. These modules use no Node APIs.
const checkDir = path.join(siteDir, "public", "check");
fs.mkdirSync(checkDir, { recursive: true });
for (const file of ["css-tokens.js", "names.js", "text.js", "tokens-css.js"]) {
  fs.copyFileSync(path.join(siteDir, "../src", file), path.join(checkDir, file));
}
