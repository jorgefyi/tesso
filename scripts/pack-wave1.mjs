import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOKEN_IDS } from "../src/tokens-css.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const wave1 = path.join(root, "registry", "_wave1");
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
    name: "theme-toggle",
    title: "Theme Toggle",
    description:
      "Icon button that toggles .dark on html and persists theme in localStorage. Shows moon in light mode and sun in dark mode. Sizes: sm, md, lg. Depends on button styles.",
    dependencies: ["button"],
    cssVariables: [
      "--foreground",
      "--space-1",
      "--space-2",
      "--space-3",
      "--space-5",
      "--space-6",
    ],
    files: [
      ["web/components/theme_toggle.html", "theme_toggle.html"],
      ["src/theme.rs", "theme.rs"],
      ["src/theme_toggle.rs", "theme_toggle.rs"],
    ],
    css: "theme-toggle.css",
    marker: "theme-toggle",
    rustModules: [{ module: "theme" }, { module: "theme_toggle", use: "use crate::theme_toggle::ThemeToggle;" }],
    cargo: {
      webSysFeatures: ["Window", "Document", "Element", "DomTokenList", "Storage"],
    },
  },
  {
    name: "input",
    title: "Input",
    description:
      "Single-line text field with sm/md/lg sizes, invalid state, and a visible focus ring. Controlled via a Signal<String>.",
    dependencies: [],
    cssVariables: [
      "--background",
      "--foreground",
      "--muted-foreground",
      "--border",
      "--input",
      "--ring",
      "--destructive",
      "--radius",
    ],
    files: [
      ["web/components/input.html", "input.html"],
      ["src/input.rs", "input.rs"],
    ],
    css: "input.css",
    marker: "input",
    rustModules: [{ module: "input", use: "use crate::input::Input;" }],
    cargo: {
      webSysFeatures: ["Event", "EventTarget", "HtmlInputElement"],
    },
  },
  {
    name: "label",
    title: "Label",
    description: "Accessible label for a form control, with an optional required marker.",
    dependencies: [],
    cssVariables: ["--foreground", "--destructive"],
    files: [
      ["web/components/label.html", "label.html"],
      ["src/label.rs", "label.rs"],
    ],
    css: "label.css",
    marker: "label",
    rustModules: [{ module: "label", use: "use crate::label::Label;" }],
  },
  {
    name: "textarea",
    title: "Textarea",
    description:
      "Multi-line text field matching Input tokens and focus treatment. Controlled via a Signal<String>.",
    dependencies: [],
    cssVariables: [
      "--background",
      "--foreground",
      "--muted-foreground",
      "--border",
      "--input",
      "--ring",
      "--destructive",
      "--radius",
    ],
    files: [
      ["web/components/textarea.html", "textarea.html"],
      ["src/textarea.rs", "textarea.rs"],
    ],
    css: "textarea.css",
    marker: "textarea",
    rustModules: [{ module: "textarea", use: "use crate::textarea::Textarea;" }],
    cargo: {
      webSysFeatures: ["Event", "EventTarget", "HtmlTextAreaElement"],
    },
  },
  {
    name: "checkbox",
    title: "Checkbox",
    description:
      "Styled checkbox with a label slot. Controlled via a Signal<bool>.",
    dependencies: [],
    cssVariables: [
      "--background",
      "--foreground",
      "--primary",
      "--primary-foreground",
      "--input",
      "--ring",
      "--radius",
    ],
    files: [
      ["web/components/checkbox.html", "checkbox.html"],
      ["src/checkbox.rs", "checkbox.rs"],
    ],
    css: "checkbox.css",
    marker: "checkbox",
    rustModules: [{ module: "checkbox", use: "use crate::checkbox::Checkbox;" }],
    cargo: {
      webSysFeatures: ["Event", "EventTarget", "HtmlInputElement"],
    },
  },
  {
    name: "switch",
    title: "Switch",
    description:
      "On/off switch with role=switch and a label slot. Controlled via a Signal<bool>.",
    dependencies: [],
    cssVariables: [
      "--background",
      "--foreground",
      "--primary",
      "--primary-foreground",
      "--muted",
      "--border",
      "--ring",
      "--radius",
    ],
    files: [
      ["web/components/switch.html", "switch.html"],
      ["src/switch.rs", "switch.rs"],
    ],
    css: "switch.css",
    marker: "switch",
    rustModules: [{ module: "switch", use: "use crate::switch::Switch;" }],
  },
  {
    name: "badge",
    title: "Badge",
    description:
      "Compact status label with default, secondary, outline, and danger variants.",
    dependencies: [],
    cssVariables: [
      "--primary",
      "--primary-foreground",
      "--secondary",
      "--secondary-foreground",
      "--foreground",
      "--background",
      "--border",
      "--destructive",
      "--radius",
    ],
    files: [
      ["web/components/badge.html", "badge.html"],
      ["src/badge.rs", "badge.rs"],
    ],
    css: "badge.css",
    marker: "badge",
    rustModules: [{ module: "badge", use: "use crate::badge::Badge;" }],
  },
  {
    name: "alert",
    title: "Alert",
    description:
      "Inline status banner with title, body slot, and info/success/warning/danger variants.",
    dependencies: [],
    cssVariables: [
      "--foreground",
      "--background",
      "--border",
      "--muted",
      "--destructive",
      "--primary",
      "--radius",
    ],
    files: [
      ["web/components/alert.html", "alert.html"],
      ["src/alert.rs", "alert.rs"],
    ],
    css: "alert.css",
    marker: "alert",
    rustModules: [{ module: "alert", use: "use crate::alert::Alert;" }],
  },
  {
    name: "separator",
    title: "Separator",
    description: "Horizontal or vertical rule for grouping content.",
    dependencies: [],
    cssVariables: ["--border"],
    files: [
      ["web/components/separator.html", "separator.html"],
      ["src/separator.rs", "separator.rs"],
    ],
    css: "separator.css",
    marker: "separator",
    rustModules: [{ module: "separator", use: "use crate::separator::Separator;" }],
  },
  {
    name: "spinner",
    title: "Spinner",
    description: "CSS-only loading indicator with sm/md/lg sizes and a visually hidden label.",
    dependencies: [],
    cssVariables: ["--primary", "--border"],
    files: [
      ["web/components/spinner.html", "spinner.html"],
      ["src/spinner.rs", "spinner.rs"],
    ],
    css: "spinner.css",
    marker: "spinner",
    rustModules: [{ module: "spinner", use: "use crate::spinner::Spinner;" }],
  },
];

function read(dir, file) {
  return fs.readFileSync(path.join(wave1, dir, file), "utf8");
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
