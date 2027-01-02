import { expect, test } from "@playwright/test";
import { expectAccessible, openDocs } from "./helpers.js";

test("Sign In marks what is missing, focuses it, and shows what the server says", async ({ page }) => {
  const docs = await openDocs(page, "sign-in");
  const email = docs.getByRole("textbox", { name: "Email" });
  const password = docs.getByLabel("Password");
  const button = docs.getByRole("button", { name: "Sign in" });
  await expect(email).not.toHaveAttribute("aria-invalid", "true");

  await button.click();
  await expect(email).toBeFocused();
  await expect(email).toHaveAccessibleDescription("Enter your email address");
  await expect(password).toHaveAccessibleDescription("Enter your password");

  await email.fill("ada@example.com");
  await expect(email).not.toHaveAttribute("aria-invalid", "true");
  await page.keyboard.press("Enter");
  await expect(password).toBeFocused();

  await password.fill("difference engine");
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-busy", "true");
  await expect(docs.getByRole("alert").filter({ visible: true })).toHaveText("No account matches that email and password.");
  await expect(button).not.toHaveAttribute("aria-busy");
});

test.describe("Data Table", () => {
  const open = async (page) => {
    const docs = (await openDocs(page, "data-table")).locator(".tesso-data-table");
    const rows = docs.locator("tbody tr");
    await expect(rows).toHaveCount(8);
    return { docs, rows, names: docs.locator(".tesso-data-table-name") };
  };

  test("the tabs, the search, and the pages narrow the list", async ({ page }) => {
    const { docs, rows, names } = await open(page);
    await expect(docs.getByText("$10,500.50 outstanding, $3,820.50 of it overdue")).toBeVisible();
    await docs.getByRole("button", { name: "Next" }).click();
    await expect(rows).toHaveCount(4);

    await docs.getByRole("tab", { name: "Overdue" }).click();
    await expect(rows).toHaveCount(3);
    await expect(docs.getByRole("tabpanel", { name: "Overdue" })).toBeVisible();
    await docs.getByRole("searchbox", { name: "Search invoices" }).fill("atlas");
    await expect(names).toHaveText(["Atlas Cycles"]);

    await docs.getByRole("searchbox").fill("nobody");
    await expect(docs.getByRole("heading", { name: "No invoices match" })).toBeVisible();
    await expect(docs.getByRole("table")).toBeHidden();
    await docs.getByRole("button", { name: "Clear filters" }).click();
    await expect(rows).toHaveCount(8);
    await expect(docs.getByRole("searchbox")).toBeFocused();
  });

  test("a header sorts the whole list, and goes back to the first page", async ({ page }) => {
    const { docs, rows, names } = await open(page);
    await docs.getByRole("button", { name: "Next" }).click();
    await docs.getByRole("button", { name: "Amount" }).click();
    await expect(rows).toHaveCount(8);
    await expect(names.first()).toHaveText("Copper & Pine");
    await docs.getByRole("button", { name: "Amount" }).click();
    await expect(names.first()).toHaveText("Oak Street Clinic");
    await expect(docs.getByRole("columnheader", { name: "Amount" })).toHaveAttribute("aria-sort", "descending");
  });

  test("the first box selects the page, and the bar acts on what is selected", async ({ page }) => {
    const { docs, rows } = await open(page);
    const all = docs.getByRole("checkbox", { name: "Select all on this page" });
    const first = docs.getByRole("checkbox", { name: "Select INV-1048" });
    await first.check();
    expect(await first.evaluate((box) => getComputedStyle(box).display), "the box still draws its check").toBe("inline-grid");
    await expect(docs.getByText("1 selected")).toBeVisible();
    await expect(docs.getByRole("searchbox")).toBeHidden();
    expect(await all.evaluate((box) => [box.checked, box.indeterminate])).toEqual([false, true]);

    await all.click();
    await expect(docs.getByText("8 selected")).toBeVisible();
    await expect(all).toBeChecked();
    await docs.getByRole("button", { name: "Next" }).click();
    await expect(all).not.toBeChecked();
    await all.check();
    await expect(docs.getByText("12 selected")).toBeVisible();
    await all.uncheck();
    await expect(docs.getByText("8 selected")).toBeVisible();

    await docs.getByRole("button", { name: "Mark as paid" }).click();
    await expect(docs.getByRole("tab", { name: "Paid" })).toHaveText("Paid 11");
    await expect(docs.getByText(/selected/).filter({ visible: true })).toHaveCount(0);
    await expect(docs.getByRole("tabpanel")).toBeFocused();

    await rows.first().getByRole("checkbox").check();
    await docs.getByRole("tab", { name: "Paid" }).click();
    await docs.getByRole("tab", { name: "All" }).click();
    await expect(docs.getByRole("searchbox")).toBeVisible();
  });

  test("a row's menu marks it as paid, and deletes it after asking", async ({ page }) => {
    const { docs, rows } = await open(page);
    const menu = docs.getByRole("button", { name: "Actions for INV-1048" });
    await menu.click();
    await page.getByRole("menuitem", { name: "Mark as paid" }).click();
    await expect(rows.first().locator(".tesso-badge")).toHaveText("Paid");
    await expect(rows.first().locator(".tesso-badge")).toHaveClass(/tesso-badge-success/);
    await expect(menu).toBeFocused();

    await menu.click();
    await expect(page.getByRole("menuitem", { name: "Mark as paid" })).toBeDisabled();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    const dialog = page.getByRole("dialog", { name: "Delete INV-1048?" });
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(menu).toBeFocused();

    await menu.click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(docs.getByRole("tab", { name: "All" })).toHaveText("All 11");
    await expect(docs.getByRole("tabpanel")).toBeFocused();
  });

  test("a phone shows the due date under the customer, and nothing is cut off", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    const { docs, rows } = await open(page);
    await expect(docs.getByRole("columnheader", { name: "Issued" })).toBeHidden();
    await expect(rows.first().getByText("Due Jan 29")).toBeVisible();
    // The docs leave less room than an app does.
    await docs.evaluate((screen) => document.body.replaceChildren(screen));
    const table = page.locator(".tesso-data-table .tesso-table");
    expect(await table.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  });
});

test.describe("Settings", () => {
  const open = async (page) => {
    const docs = await openDocs(page, "settings");
    return { docs, name: docs.getByLabel("Name"), save: docs.getByRole("button", { name: "Save changes" }) };
  };

  test("the bar shows while something differs, and Discard puts it back", async ({ page }) => {
    const { docs, name, save } = await open(page);
    const mentions = docs.getByRole("switch", { name: "Mentions" });
    await expect(mentions).toHaveAccessibleDescription("When someone writes your name");
    await expect(save).toBeHidden();
    await mentions.click();
    await expect(save).toBeVisible();
    await expect(docs.getByRole("status").filter({ hasText: "You have unsaved changes" })).toBeVisible();
    await mentions.click();
    await expect(save).toBeHidden();

    await name.fill("Ada");
    await docs.getByLabel("Time zone").selectOption("Tokyo");
    await docs.getByLabel("Sunday").check();
    await docs.getByRole("button", { name: "Discard" }).click();
    await expect(name).toHaveValue("Ines Moreau");
    await expect(docs.getByLabel("Time zone")).toHaveValue("Europe/Paris");
    await expect(docs.getByLabel("Monday")).toBeChecked();
    await expect(save).toBeHidden();
    await expect(docs.getByRole("heading", { name: "Settings", level: 1 }).last()).toBeFocused();
  });

  test("Save checks the fields, waits, and keeps what is typed in the meantime", async ({ page }) => {
    const { docs, name, save } = await open(page);
    const email = docs.getByRole("textbox", { name: "Email" });
    const { height } = await email.boundingBox();
    await name.fill(" ");
    await save.click();
    await expect(name).toBeFocused();
    await expect(name).toHaveAccessibleDescription("Enter your name");
    expect((await email.boundingBox()).height, "an error does not stretch the field beside it").toBe(height);

    await name.fill("Ada");
    await save.click();
    await expect(save).toHaveAttribute("aria-busy", "true");
    await expect(save).toBeHidden();
    await expect(name).toHaveValue("Ada");

    await name.fill("Ada L");
    await save.click();
    await name.fill("Ada Lovelace");
    await expect(save).not.toHaveAttribute("aria-busy");
    await expect(save).toBeVisible();
    await expect(name).toHaveValue("Ada Lovelace");
  });

  test("deleting the account asks first", async ({ page }) => {
    const { docs } = await open(page);
    await docs.getByRole("button", { name: "Delete account" }).click();
    const dialog = page.getByRole("dialog", { name: "Delete your account?" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Keep account" }).click();
    await expect(dialog).toBeHidden();
  });
});

test("Sign In has a second column only where there is room", async ({ page }) => {
  const docs = await openDocs(page, "sign-in");
  const art = docs.locator(".tesso-sign-in-art");
  await expect(art).toBeHidden();
  await docs.locator(".tesso-sign-in").evaluate((element) => document.body.replaceChildren(element));
  await expect(page.locator(".tesso-sign-in-art")).toBeVisible();
});

for (const name of ["sign-in", "data-table", "settings"]) {
  test(`axe passes /docs/${name} in light and dark`, async ({ page }) => {
    await openDocs(page, name);
    await expectAccessible(page);
  });
}
