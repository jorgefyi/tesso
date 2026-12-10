import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOKEN_IDS } from "../src/tokens-css.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const wave2 = path.join(root, "registry", "_wave2");
const outDir = path.join(root, "registry");

function cssVariablesFrom(css) {
  const found = new Set();
  for (const match of css.matchAll(/var\((--[A-Za-z0-9-]+)/g)) {
    const id = match[1].slice(2);
    if (TOKEN_IDS.includes(id)) found.add(match[1]);
  }
  return [...found].sort();
}

const components = [
  {
    name: "select",
    title: "Select",
    description:
      "Native single-choice select with sm/md/lg sizes, invalid state, and a focus ring. Options are children; the value is a Signal<String>.",
    dependencies: [],
    files: [
      ["web/components/select.html", "select.html"],
      ["src/select.rs", "select.rs"],
    ],
    css: "select.css",
    marker: "select",
    rustModules: [{ module: "select", use: "use crate::select::Select;" }],
  },
  {
    name: "radio-group",
    title: "Radio Group",
    description:
      "Fieldset with a legend and styled radios that share one Signal<String>. Arrow keys move between options natively.",
    dependencies: [],
    files: [
      ["web/components/radio_group.html", "radio_group.html"],
      ["web/components/radio.html", "radio.html"],
      ["src/radio_group.rs", "radio_group.rs"],
      ["src/radio.rs", "radio.rs"],
    ],
    css: "radio-group.css",
    marker: "radio-group",
    rustModules: [
      { module: "radio_group", use: "use crate::radio_group::RadioGroup;" },
      { module: "radio", use: "use crate::radio::Radio;" },
    ],
  },
  {
    name: "tabs",
    title: "Tabs",
    description:
      "Tablist, tab, and tabpanel driven by a selected Signal<String>, with roving focus and Arrow/Home/End keys.",
    dependencies: [],
    files: [
      ["web/components/tab_list.html", "tab_list.html"],
      ["web/components/tab.html", "tab.html"],
      ["web/components/tab_panel.html", "tab_panel.html"],
      ["src/tab_list.rs", "tab_list.rs"],
      ["src/tab.rs", "tab.rs"],
      ["src/tab_panel.rs", "tab_panel.rs"],
    ],
    css: "tabs.css",
    marker: "tabs",
    rustModules: [
      { module: "tab_list", use: "use crate::tab_list::TabList;" },
      { module: "tab", use: "use crate::tab::Tab;" },
      { module: "tab_panel", use: "use crate::tab_panel::TabPanel;" },
    ],
    cargo: {
      webSysFeatures: ["Element", "Event", "EventTarget", "HtmlElement", "KeyboardEvent", "Node", "NodeList"],
    },
  },
  {
    name: "toast",
    title: "Toast",
    description:
      "Transient message in a fixed live region with a Dismiss button, Escape, and an optional auto-dismiss timer. Opened via a Signal<bool>.",
    dependencies: [],
    files: [
      ["web/components/toast.html", "toast.html"],
      ["src/toast.rs", "toast.rs"],
    ],
    css: "toast.css",
    marker: "toast",
    rustModules: [{ module: "toast", use: "use crate::toast::Toast;" }],
    cargo: {
      webSysFeatures: ["Window", "Event", "EventTarget", "KeyboardEvent"],
    },
  },
  {
    name: "progress",
    title: "Progress",
    description: "Native progress bar driven by a Signal<f64>, with an indeterminate state.",
    dependencies: [],
    files: [
      ["web/components/progress.html", "progress.html"],
      ["src/progress.rs", "progress.rs"],
    ],
    css: "progress.css",
    marker: "progress",
    rustModules: [{ module: "progress", use: "use crate::progress::Progress;" }],
  },
  {
    name: "link",
    title: "Link",
    description:
      "Styled anchor with default and muted variants, a focus ring, and an external option that opens a new tab.",
    dependencies: [],
    files: [
      ["web/components/link.html", "link.html"],
      ["src/link.rs", "link.rs"],
    ],
    css: "link.css",
    marker: "link",
    rustModules: [{ module: "link", use: "use crate::link::Link;" }],
  },
  {
    name: "skeleton",
    title: "Skeleton",
    description: "CSS pulse placeholder in text, rect, and circle shapes for content that is loading.",
    dependencies: [],
    files: [
      ["web/components/skeleton.html", "skeleton.html"],
      ["src/skeleton.rs", "skeleton.rs"],
    ],
    css: "skeleton.css",
    marker: "skeleton",
    rustModules: [{ module: "skeleton", use: "use crate::skeleton::Skeleton;" }],
  },
];

function read(dir, file) {
  return fs.readFileSync(path.join(wave2, dir, file), "utf8").replace(/\r\n/g, "\n");
}

for (const spec of components) {
  const dir = spec.name;
  const cssContent = read(dir, spec.css);
  const json = {
    name: spec.name,
    title: spec.title,
    description: spec.description,
    dependencies: spec.dependencies,
    cssVariables: cssVariablesFrom(cssContent),
    tessoUi: "0.5.0",
    fusor: "0.1.7",
    files: spec.files.map(([target, file]) => ({
      target,
      content: read(dir, file),
    })),
    css: {
      target: "public/tesso.css",
      marker: spec.marker,
      content: cssContent,
    },
    rustModules: spec.rustModules,
  };
  if (spec.cargo) json.cargo = spec.cargo;
  const out = path.join(outDir, `${spec.name}.json`);
  fs.writeFileSync(out, `${JSON.stringify(json, null, 2)}\n`);
  console.log("wrote", path.relative(root, out));
}
