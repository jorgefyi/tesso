/** The landing page's token editor. It edits a copy of tokens.css and runs `tesso check` on it. */
import { checkTokensCss, contrastRatio, parseOklch } from "/check/css-tokens.js";
import { DARK_COLORS, LIGHT_COLORS, renderTokensCss } from "/check/tokens-css.js";

const html = document.documentElement;
const RADIUS = Number(/--radius: ([\d.]+)rem/.exec(renderTokensCss())[1]);
const themes = {
  light: { colors: LIGHT_COLORS, edited: null },
  dark: { colors: DARK_COLORS, edited: null },
};
let radius = RADIUS;

const current = () => themes[html.classList.contains("dark") ? "dark" : "light"];
const primary = (theme) => theme.edited ?? theme.colors.primary;

function editedCss() {
  const [light, dark] = renderTokensCss().split("\n.dark {");
  const set = (css, theme) => css.replace(/--primary: [^;]+/, `--primary: ${primary(theme)}`);
  return `${set(light, themes.light).replace(/--radius: [^;]+/, `--radius: ${radius}rem`)}\n.dark {${set(dark, themes.dark)}`;
}

function show(editor) {
  const theme = current();
  const { l, c, h } = parseOklch(primary(theme));
  const values = { l: +(l * 100).toFixed(1), c, h, radius };
  for (const input of editor.querySelectorAll("[data-edit]")) input.value = values[input.dataset.edit];

  const override = (name, value) => (value ? html.style.setProperty(name, value) : html.style.removeProperty(name));
  override("--primary", theme.edited);
  override("--radius", radius === RADIUS ? null : `${radius}rem`);
  editor.querySelector("[data-edit-css]").textContent = `--primary: ${primary(theme)};\n--radius: ${radius}rem;`;

  const { errors, summary } = checkTokensCss(editedCss(), { outFile: "public/tokens.css" });
  const ratio = contrastRatio(parseOklch(theme.colors["primary-foreground"]), parseOklch(primary(theme)));
  const result = document.querySelector("[data-check-result]");
  const word = errors.length ? "Fail" : "Pass";
  // Only a change is announced, not every step of the slider.
  if (result.textContent !== word) result.textContent = word;
  result.toggleAttribute("data-failed", errors.length > 0);
  document.querySelector("[data-check-ratio]").textContent = `${ratio.toFixed(2)}:1`;
  document.querySelector("[data-check-output]").textContent = errors.length ? errors.join("\n") : summary;
}

function start(editor) {
  editor.addEventListener("input", ({ target }) => {
    const field = target.dataset.edit;
    if (!field) return;
    if (field === "radius") radius = Number(target.value);
    else {
      const value = (name) => Number(editor.querySelector(`[data-edit="${name}"]`).value);
      // A gray has no hue, so give it some chroma when the hue moves.
      const chroma = field === "h" && value("c") === 0 ? 0.15 : value("c");
      current().edited = `oklch(${value("l")}% ${chroma} ${value("h")})`;
    }
    show(editor);
  });
  editor.querySelector("[data-edit-reset]").addEventListener("click", () => {
    themes.light.edited = themes.dark.edited = null;
    radius = RADIUS;
    show(editor);
  });
  new MutationObserver(() => show(editor)).observe(html, { attributeFilter: ["class"] });
  show(editor);
}

// The app adds the page after this script can run.
const find = () => document.querySelector("[data-token-editor]");
if (find()) start(find());
else {
  const observer = new MutationObserver(() => {
    if (!find() || !document.querySelector("[data-check-output]")) return;
    observer.disconnect();
    start(find());
  });
  observer.observe(document.body, { childList: true, subtree: true });
}
