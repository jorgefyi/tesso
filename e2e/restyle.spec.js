import { expect, test } from "@playwright/test";
import { audit, expectPopover, openDocs } from "./helpers.js";

const style = (locator, name, pseudo) =>
  locator.evaluate((element, [property, part]) => getComputedStyle(element, part)[property], [name, pseudo]);

test.describe("content that changes", () => {
  test("Alert follows live_variant and live_title, with the right role", async ({ page }) => {
    const docs = await openDocs(page, "alert");
    const alert = docs.locator(".docs-demo-stage .tesso-alert").last();
    const next = docs.getByRole("button", { name: "Next step" });
    for (const [title, variant, role] of [
      ["Deploying", "info", "status"],
      ["Your site is live", "success", "status"],
      ["The deploy failed", "danger", "alert"],
      ["Deploying", "info", "status"],
    ]) {
      await expect(alert.locator(".tesso-alert-title")).toHaveText(title);
      await expect(alert).toHaveClass(`tesso-alert tesso-alert-${variant}`);
      await expect(alert).toHaveAttribute("role", role);
      await next.click();
    }
    // The fixed inputs still work.
    const fixed = docs.locator(".docs-demo-stage .tesso-alert").nth(1);
    await expect(fixed).toHaveClass("tesso-alert tesso-alert-warning");
    await expect(fixed.locator(".tesso-alert-title")).toHaveText("Heads up");
  });

  test("Badge follows live_variant", async ({ page }) => {
    const docs = await openDocs(page, "badge");
    const badge = docs.locator(".docs-demo-stage .tesso-badge").last();
    await expect(badge).toHaveText("Deploying");
    await expect(badge).toHaveClass("tesso-badge tesso-badge-info");
    await docs.getByRole("button", { name: "Next step" }).click();
    await expect(badge).toHaveText("Live");
    await expect(badge).toHaveClass("tesso-badge tesso-badge-success");
  });

  test("Card follows live_title and live_description, and hides an empty one", async ({ page }) => {
    const docs = await openDocs(page, "card");
    const card = docs.locator(".docs-demo-stage .tesso-card").last();
    const description = card.locator(".tesso-card-description");
    await expect(card.getByRole("heading")).toHaveText("Deploying");
    await expect(description).toHaveText("It takes about a minute.");
    const next = card.getByRole("button", { name: "Next step" });
    await next.click();
    await next.click();
    await expect(card.getByRole("heading")).toHaveText("The deploy failed");
    await expect(description).toBeHidden();
  });
});

test("the selected tab, and a selected row, have a line in the primary color", async ({ page }) => {
  let docs = await openDocs(page, "tabs");
  const primary = await style(docs.getByRole("tab", { name: "Account" }), "color");
  const tab = docs.getByRole("tab", { name: "Password" });
  expect(await style(tab, "content", "::after")).toBe("none");
  await tab.click();
  expect(await style(tab, "height", "::after")).toBe("2px");
  await page.evaluate(() => document.documentElement.style.setProperty("--primary", "rgb(10, 20, 30)"));
  expect(await style(tab, "backgroundColor", "::after")).toBe("rgb(10, 20, 30)");
  expect(primary).not.toBe("rgb(10, 20, 30)");

  docs = await openDocs(page, "table");
  await page.evaluate(() => document.documentElement.style.setProperty("--primary", "rgb(10, 20, 30)"));
  const row = docs.getByRole("row", { name: /Juniper Books/ });
  const cell = row.getByRole("cell").first();
  await expect(row).toHaveAttribute("aria-selected", "false");
  expect(await style(cell, "content", "::before")).toBe("none");
  await docs.getByRole("checkbox", { name: "Select Juniper Books" }).check();
  await expect(row).toHaveAttribute("aria-selected", "true");
  expect(await style(cell, "width", "::before")).toBe("2px");
  expect(await style(cell, "left", "::before")).toBe("0px");
  expect(await style(cell, "backgroundColor", "::before")).toBe("rgb(10, 20, 30)");

  // The leading edge is on the right in a right-to-left page.
  await page.evaluate(() => { document.documentElement.dir = "rtl"; });
  expect(await style(cell, "right", "::before")).toBe("0px");
});

test("a sorted column shows the arrow for its order", async ({ page }) => {
  const docs = await openDocs(page, "table");
  const header = (name) => docs.getByRole("columnheader", { name });
  const mask = (name) => style(header(name).locator(".tesso-sort-icon"), "maskImage");
  const ascending = await mask("Customer");
  const unsorted = await mask("Amount");
  expect(ascending).not.toBe(unsorted);

  await header("Customer").getByRole("button").click();
  await expect(header("Customer")).toHaveAttribute("aria-sort", "descending");
  expect([ascending, unsorted]).not.toContain(await mask("Customer"));
  await header("Amount").getByRole("button").click();
  expect(await mask("Customer")).toBe(unsorted);
  expect(await mask("Amount")).toBe(ascending);
});

test("a tab list that is too wide scrolls to the focused tab", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const docs = await openDocs(page, "tabs");
  const list = docs.getByRole("tablist");
  await list.evaluate((element) => { element.style.width = "160px"; });
  await docs.getByRole("tab", { name: "Account" }).focus();
  await page.keyboard.press("End");
  await expect(docs.getByRole("tab", { name: "Notifications" })).toBeFocused();
  await expect.poll(() => list.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  expect(await list.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
});

test("only what floats has a shadow, and nothing has a gradient", async ({ page }) => {
  await openDocs(page, "card");
  const found = await page.evaluate(() => {
    const names = ["card", "alert", "badge", "table", "skeleton", "spinner-disc", "separator", "link"];
    return names.flatMap((name) =>
      [...document.querySelectorAll(`.tesso-${name}`)].flatMap((element) => {
        const { boxShadow, backgroundImage } = getComputedStyle(element);
        return boxShadow === "none" && backgroundImage === "none" ? [] : [name];
      }),
    );
  });
  expect(found).toEqual([]);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("tabs, menu items, and sort buttons are 44px tall", async ({ page }) => {
    const height = async (locator) => (await locator.boundingBox()).height;
    let docs = await openDocs(page, "tabs");
    expect(await height(docs.getByRole("tab").first())).toBeGreaterThanOrEqual(44);
    docs = await openDocs(page, "table");
    expect(await height(docs.locator(".tesso-sort").first())).toBeGreaterThanOrEqual(44);
    docs = await openDocs(page, "menu");
    await docs.getByRole("button", { name: "Actions", exact: true }).click();
    expect(await height(page.getByRole("menuitem", { name: "Rename" }))).toBeGreaterThanOrEqual(44);
  });
});

test.describe("contrast of what is not on the page at first", () => {
  for (const theme of ["light", "dark"]) {
    test(`toasts, a danger menu item, and a failed deploy in ${theme}`, async ({ page }) => {
      const dark = () => page.evaluate((on) => document.documentElement.classList.toggle("dark", on), theme === "dark");
      let docs = await openDocs(page, "menu");
      await dark();
      await docs.getByRole("button", { name: "Actions", exact: true }).click();
      const item = page.getByRole("menuitem", { name: "Delete" });
      await expectPopover(page.getByRole("menu").first(), true);
      await item.hover();
      expect.soft(await audit(page), "menu").toEqual([]);

      docs = await openDocs(page, "toast");
      await dark();
      for (const name of ["Info", "Success", "Warning", "Danger"]) await docs.getByRole("button", { name, exact: true }).click();
      await page.locator(".tesso-toast").last().hover();
      expect.soft(await audit(page), "toasts").toEqual([]);

      docs = await openDocs(page, "alert");
      await dark();
      const next = docs.getByRole("button", { name: "Next step" });
      await next.click();
      await next.click();
      await expect(docs.getByRole("alert")).toBeVisible();
      expect.soft(await audit(page), "alert").toEqual([]);
    });
  }
});
