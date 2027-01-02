import fs from "node:fs";
import path from "node:path";
import { patchCargoToml, readFusorTailwind } from "../cargo.js";
import { readConfig } from "../config.js";
import { ASSETS_TOML, CONFIG_FILENAME } from "../constants.js";
import { checkTokensCss } from "../css-tokens.js";
import { inspectHead } from "../head.js";
import { SHARED_TARGETS, cssState, fileState, installedComponents, readWebSys } from "../install.js";
import { ADDED_COLOR_IDS, STATUS_COLOR_IDS } from "../names.js";
import { describeOverride, findOverrides } from "../overrides.js";
import { assertInstallable, listComponents, loadComponents, resolveRegistry } from "../registry.js";

/** Read the app and report what is wrong. Writes nothing. Returns whether it found no errors. */
export async function doctorCommand(cwd, { stdout, registry }) {
  const report = { errors: [], warnings: [], ok: [] };
  const config = checkConfig(cwd, report);
  if (config) checkTokens(cwd, config, report);
  const installed = installedComponents(cwd);
  const items = await loadInstalled(cwd, config, installed, registry, report);
  checkCargo(cwd, config, items, report);
  checkHead(cwd, config, installed, items, report);
  checkTailwind(cwd, report);
  checkOverrides(cwd, items, report);
  checkComponents(cwd, items, report);

  const lines = ["tesso doctor"];
  for (const [title, entries] of [["Errors", report.errors], ["Warnings", report.warnings], ["OK", report.ok]]) {
    if (entries.length) lines.push("", `${title}:`, ...entries.map((entry) => `  ${entry}`));
  }
  const count = (list, word) => `${list.length} ${word}${list.length === 1 ? "" : "s"}`;
  lines.push("", `${count(report.errors, "error")}, ${count(report.warnings, "warning")}`);
  stdout.write(`${lines.join("\n")}\n`);
  return report.errors.length === 0;
}

function checkConfig(cwd, { errors, ok }) {
  try {
    const config = readConfig(cwd);
    ok.push(`${CONFIG_FILENAME} is valid`);
    return config;
  } catch (error) {
    errors.push(error.message);
    return null;
  }
}

function checkTokens(cwd, config, { errors, warnings, ok }) {
  const file = path.resolve(cwd, config.outFile);
  if (!fs.existsSync(file)) {
    errors.push(`Missing ${config.outFile}. Run tesso init to write it.`);
    return;
  }
  const result = checkTokensCss(fs.readFileSync(file, "utf8"), config);
  errors.push(...result.errors);
  warnings.push(...(result.warnings ?? []));
  if (result.errors.length === 0) ok.push(`${config.outFile} passes tesso check`);
}

/** The registry's version of every installed component, or an empty list when it cannot be read. */
async function loadInstalled(cwd, config, installed, registry, { warnings, ok }) {
  if (installed.length === 0) {
    ok.push("no components installed yet");
    return [];
  }
  if (!config && !registry) {
    warnings.push(`Components were not checked, because ${CONFIG_FILENAME} names the registry.`);
    return [];
  }
  try {
    const source = resolveRegistry(registry ?? config.registry, cwd);
    const known = new Set((await listComponents(source)).map((item) => item.name));
    const unknown = installed.filter((name) => !known.has(name));
    const items = await loadComponents(source, installed.filter((name) => known.has(name)));
    if (unknown.length) warnings.push(`Not in this registry, so not checked: ${unknown.join(", ")}.`);
    return items.filter((item) => installed.includes(item.name));
  } catch (error) {
    warnings.push(`Components were not checked. ${error.message}`);
    return [];
  }
}

function checkCargo(cwd, config, items, { errors, warnings, ok }) {
  const file = path.join(cwd, "Cargo.toml");
  if (!fs.existsSync(file)) return;
  const source = fs.readFileSync(file, "utf8");
  const before = errors.length + warnings.length;

  // What init would change here is what is missing.
  for (const note of patchCargoToml(source).notes) {
    if (/^(?:added|set) /.test(note)) {
      errors.push(`Cargo.toml has no assets in [package.metadata.fusor]. Run tesso init, or set ${ASSETS_TOML}.`);
    } else if (note.startsWith("removed ")) warnings.push("Cargo.toml still has the old assets-build hook. Run tesso init to remove it.");
    else warnings.push(`Cargo.toml: ${note}.`);
  }

  if (items.length) {
    try {
      // Only the Fusor version: checkTokens covers the tokens, and a newer CLI is not the app's problem.
      const fusorOnly = items.map((item) => ({ ...item, tessoUi: "0.0.0", cssVariables: [] }));
      assertInstallable(cwd, { outFile: config?.outFile ?? "public/tokens.css" }, fusorOnly);
    } catch (error) {
      errors.push(...error.message.split("\n"));
    }
  }

  const webSys = readWebSys(source);
  const needed = new Map();
  for (const item of items) {
    for (const feature of item.cargo?.webSysFeatures ?? []) {
      if (!webSys?.features.has(feature)) needed.set(feature, [...(needed.get(feature) ?? []), item.name]);
    }
  }
  if (needed.size) {
    const features = [...needed.keys()].join(", ");
    const names = [...new Set([...needed.values()].flat())].join(", ");
    if (webSys?.workspace) {
      warnings.push(`web-sys is inherited from the workspace. Check that the workspace Cargo.toml enables these features for ${names}: ${features}.`);
    } else errors.push(`Cargo.toml does not enable these web-sys features for ${names}: ${features}.`);
  }
  if (errors.length + warnings.length === before) ok.push("Cargo.toml is set up");
}

function checkHead(cwd, config, installed, items, { warnings, ok }) {
  const page = inspectHead(cwd);
  if (!page) return;
  const before = warnings.length;
  if (config && !page.links(config.outFile)) warnings.push(`${page.label} does not link ${config.outFile}. Run tesso init.`);
  if (installed.length && !page.links("tesso.css")) {
    warnings.push(`${page.label} does not link tesso.css, so components have no styles. Run tesso add ${installed[0]} to link it.`);
  }
  for (const item of items) {
    if (item.head && !page.has(item)) {
      warnings.push(`${page.label} is missing the ${item.name} script that runs before first paint. Run tesso add ${item.name} to add it.`);
    }
  }
  if (warnings.length === before) ok.push(`${page.label} has the links it needs`);
}

function checkTailwind(cwd, { warnings, ok }) {
  const cargo = path.join(cwd, "Cargo.toml");
  const label = fs.existsSync(cargo) && readFusorTailwind(fs.readFileSync(cargo, "utf8"));
  if (!label) return;
  const file = path.resolve(cwd, label);
  const css = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
  const bridge = /\/\* tesso:theme \*\/\s*@theme inline \{([\s\S]*?)\}/.exec(css)?.[1];
  if (bridge == null) {
    warnings.push(`${label} has no Tesso theme bridge, so Tailwind does not know the tokens. Run tesso init.`);
    return;
  }
  const missing = [...STATUS_COLOR_IDS, ...ADDED_COLOR_IDS].map((id) => `--color-${id}`).filter((name) => !bridge.includes(`${name}:`));
  if (missing.length) warnings.push(`The Tesso theme bridge in ${label} is from an older version, without ${missing.join(", ")}. Run tesso init to update it.`);
  else ok.push(`${label} has the Tailwind bridge`);
}

function checkOverrides(cwd, items, { warnings, ok }) {
  if (items.length === 0) return;
  const found = findOverrides(cwd, items);
  warnings.push(...found.map(describeOverride));
  if (found.length === 0) ok.push("no app styles override components");
}

function checkComponents(cwd, items, { errors, warnings, ok }) {
  const groups = { current: [], old: [], edited: [] };
  for (const item of items) {
    const states = item.files.map((file) => ({ label: file.target, state: fileState(cwd, item, file) }));
    if (item.css) states.push({ label: `its styles in ${item.css.target}`, state: cssState(cwd, item) });
    const labels = (wanted) => states.filter(({ state }) => state === wanted).map(({ label }) => label);
    const missing = labels("missing");
    const edited = labels("edited");
    const old = labels("old");
    // An older version can lack files that a later one added, and `add` would mix the two.
    // Shared files do not count as current: adding another component brings them up to date.
    const outdated = old.length > 0 && labels("current").every((label) => SHARED_TARGETS.has(label));
    if (missing.length && !outdated) errors.push(`${item.name} is missing ${missing.join(", ")}. Run tesso add ${item.name}.`);
    else if (edited.length) groups.edited.push(`${item.name} (${edited.join(", ")})`);
    else groups[old.length ? "old" : "current"].push(item.name);
  }
  if (groups.current.length) ok.push(`${groups.current.length} up to date: ${groups.current.join(", ")}`);
  if (groups.edited.length) ok.push(`${groups.edited.length} edited or different from the registry: ${groups.edited.join(", ")}`);
  if (groups.old.length) warnings.push(`${groups.old.length} old: ${groups.old.join(", ")}. Run tesso update.`);
}
