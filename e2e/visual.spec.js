import { expect, test } from "@playwright/test";
import { GROUPS } from "../site/build-docs.mjs";
import { openDocs } from "./helpers.js";

// Each system draws text a little differently, so the reference screenshots are from CI.
// CONTRIBUTING.md says how to update them.
test.skip(process.platform !== "linux", "the reference screenshots are from Linux");

/** Both themes, because most mistakes in a color show in only one. */
async function expectScreenshots(page, locator, name) {
  // Not over what the test pressed last, which would show its hover style.
  await page.mouse.move(0, 0);
  const html = page.locator("html");
  for (const theme of ["light", "dark"]) {
    await html.evaluate((element, dark) => element.classList.toggle("dark", dark), theme === "dark");
    await expect.soft(locator).toHaveScreenshot(`${name}-${theme}.png`);
  }
}

for (const name of Object.values(GROUPS).flat()) {
  test(name, async ({ page }) => {
    const docs = await openDocs(page, name);
    await expectScreenshots(page, docs.locator(".docs-demo-stage").first(), name);
  });
}

test("menu, open", async ({ page }) => {
  const docs = await openDocs(page, "menu");
  await docs.getByRole("button", { name: "Actions", exact: true }).click();
  await expectScreenshots(page, docs.getByRole("menu"), "menu-open");
});

test("dialog, open", async ({ page }) => {
  const docs = await openDocs(page, "dialog");
  await docs.getByRole("button", { name: "Open dialog" }).click();
  await expectScreenshots(page, page.getByRole("dialog").locator(".tesso-dialog-panel"), "dialog-open");
});

test("sheet, open", async ({ page }) => {
  const docs = await openDocs(page, "sheet");
  await docs.getByRole("button", { name: "Open invoice" }).click();
  await expectScreenshots(page, page.getByRole("dialog").locator(".tesso-dialog-panel"), "sheet-open");
});

test("data-table, with a selection", async ({ page }) => {
  const docs = await openDocs(page, "data-table");
  await docs.getByRole("checkbox", { name: "Select INV-1048" }).check();
  await expectScreenshots(page, docs.locator(".tesso-data-table"), "data-table-selected");
});

test("settings, with an error", async ({ page }) => {
  const docs = await openDocs(page, "settings");
  await docs.getByRole("textbox", { name: "Name" }).fill("");
  await docs.getByRole("button", { name: "Save changes" }).click();
  await expectScreenshots(page, docs.locator(".tesso-settings"), "settings-error");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 } });
  for (const name of ["app-shell", "data-table", "pagination", "settings", "sign-in"]) {
    test(name, async ({ page }) => {
      const docs = await openDocs(page, name);
      await expectScreenshots(page, docs.locator(".docs-demo-stage").first(), `${name}-phone`);
    });
  }
});
