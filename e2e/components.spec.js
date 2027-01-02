import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

/** Opens a docs page and returns its section. Every page is in one document, so tests stay inside theirs. */
async function openDocs(page, name) {
  await page.goto(`/docs/${name}`);
  const section = page.locator(`section[data-page="${name}"]`);
  await expect(section.locator(".docs-demo-stage").first()).toBeVisible();
  return section;
}

const isPopoverOpen = (locator) => locator.evaluate((element) => element.matches(":popover-open"));
const visibleOptions = (listbox) => listbox.locator('[role="option"]:not([hidden])');
const expectPopover = (locator, open) => expect.poll(() => isPopoverOpen(locator)).toBe(open);

test("A loading Button keeps focus and does not submit its form", async ({ page }) => {
  await page.clock.install();
  const docs = await openDocs(page, "button");
  await page.clock.pauseAt(Date.now() + 60_000);
  const form = docs.locator(".docs-demo-stage form");
  const button = form.getByRole("button", { name: "Save" });
  const saved = form.getByRole("status");
  await expect(saved).toHaveText("Saved 0 times");

  await button.focus();
  await page.keyboard.press("Enter");
  await expect(saved).toHaveText("Saved 1 times");
  await expect(button).toHaveAttribute("aria-busy", "true");
  await expect(button).toHaveAttribute("aria-disabled", "true");
  await expect(button).toBeFocused();

  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  // Playwright waits for aria-disabled to go away before a plain click.
  await button.click({ force: true });
  await expect(saved).toHaveText("Saved 1 times");
  await expect(button).toBeFocused();

  await page.clock.runFor(2000);
  await expect(button).not.toHaveAttribute("aria-busy");
  await page.keyboard.press("Enter");
  await expect(saved).toHaveText("Saved 2 times");
});

test("Link marks the current page and leaves the click to the router", async ({ page }) => {
  const docs = await openDocs(page, "link");
  const demo = docs.locator(".docs-demo-stage");
  const current = demo.getByRole("link", { name: "This page" });
  await expect(current).toHaveAttribute("aria-current", "page");
  await expect(current).toHaveAttribute("data-fusor-link", "");
  const plain = demo.getByRole("link", { name: "Button docs" });
  await expect(plain).not.toHaveAttribute("aria-current");
  await expect(plain).not.toHaveAttribute("data-fusor-link");
});

test.describe("Dialog", () => {
  test("with dismissible off, only its Close button closes it", async ({ page }) => {
    const docs = await openDocs(page, "dialog");
    const trigger = docs.getByRole("button", { name: "Open one that stays" });
    const dialog = page.getByRole("dialog", { name: "Before you go on" });
    await trigger.click();
    await expect(dialog).toBeVisible();

    // Chrome lets a second Escape past a canceled one, so press it twice.
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeVisible();
    await page.mouse.click(5, 5);
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Close" }).click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("opens as a modal, and Escape closes it and returns focus", async ({ page }) => {
    const docs = await openDocs(page, "dialog");
    const trigger = docs.getByRole("button", { name: "Open dialog" });
    const dialog = page.locator("dialog[data-tesso-dialog]").first();
    await expect(dialog).not.toHaveAttribute("open");

    await trigger.click();
    await expect(dialog).toHaveAttribute("open");
    await expect(dialog).toBeVisible();
    await expect(dialog).toHaveAttribute("role", "dialog");
    await expect(dialog).toHaveAttribute("aria-modal", "true");
    await expect(dialog).toHaveAccessibleName("Dialog");
    expect(await dialog.evaluate((element) => element.matches(":modal"))).toBe(true);
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);

    await page.keyboard.press("Escape");
    await expect(dialog).not.toHaveAttribute("open");
    await expect(trigger).toBeFocused();
  });

  test("closes from the backdrop and from its Close button, and opens again", async ({ page }) => {
    const docs = await openDocs(page, "dialog");
    const trigger = docs.getByRole("button", { name: "Open dialog" });
    const dialog = page.locator("dialog[data-tesso-dialog]").first();

    await trigger.click();
    await expect(dialog).toHaveAttribute("open");
    // A click inside the panel leaves it open.
    await dialog.getByRole("heading", { name: "Dialog" }).click();
    await expect(dialog).toHaveAttribute("open");
    await page.mouse.click(5, 5);
    await expect(dialog).not.toHaveAttribute("open");
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(dialog).toHaveAttribute("open");
    await dialog.locator(".tesso-dialog-close").click();
    await expect(dialog).not.toHaveAttribute("open");
    await expect(trigger).toBeFocused();
  });
});

test("Menu opens, moves focus with the keyboard, and Escape returns focus", async ({ page }) => {
  const docs = await openDocs(page, "menu");
  const trigger = docs.locator('.docs-demo-stage button[aria-haspopup="menu"]').first();
  const menu = page.locator(`[id="${await trigger.getAttribute("popovertarget")}"]`);
  const item = (name) => menu.getByRole("menuitem", { name });
  await expect(menu).toHaveAttribute("role", "menu");
  await expectPopover(menu, false);

  await trigger.click();
  await expectPopover(menu, true);
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(item("Rename")).toBeFocused();

  await page.keyboard.press("ArrowDown");
  await expect(item("Open dialog")).toBeFocused();
  // Archive is disabled, so the arrow passes over it.
  await page.keyboard.press("ArrowDown");
  await expect(item("Delete")).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(item("Open dialog")).toBeFocused();
  await page.keyboard.press("r");
  await expect(item("Rename")).toBeFocused();

  await page.keyboard.press("Escape");
  await expectPopover(menu, false);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
});

test("Tabs move selection, tabindex, and the visible panel with the keyboard", async ({ page }) => {
  const docs = await openDocs(page, "tabs");
  const demo = docs.locator(".docs-demo-stage").first();
  const names = ["Account", "Password", "Notifications"];
  const tabs = demo.getByRole("tab");
  await expect(tabs).toHaveText(names);

  const expectSelected = async (selected) => {
    for (const name of names) {
      const tab = demo.getByRole("tab", { name });
      const active = name === selected;
      await expect(tab).toHaveAttribute("aria-selected", String(active));
      await expect(tab).toHaveAttribute("tabindex", active ? "0" : "-1");
      const panel = demo.locator(`[id="${await tab.getAttribute("aria-controls")}"]`);
      await expect(panel).toHaveAttribute("role", "tabpanel");
      await expect(panel).toHaveJSProperty("hidden", !active);
      if (active) await expect(tab).toBeFocused();
    }
  };

  await tabs.first().focus();
  await expectSelected("Account");
  for (const [key, selected] of [
    ["ArrowRight", "Password"],
    ["ArrowLeft", "Account"],
    ["End", "Notifications"],
    ["Home", "Account"],
  ]) {
    await page.keyboard.press(key);
    await expectSelected(selected);
  }
});

test.describe("Toast", () => {
  test("a single toast shows in its live region, and Dismiss or Escape hides it", async ({ page }) => {
    const docs = await openDocs(page, "toast");
    const show = docs.getByRole("button", { name: "Show toast" });
    const region = page.locator(".tesso-toast-region");
    const toast = region.locator(".tesso-toast");
    // The region is there before the message, so screen readers announce it.
    await expect(region).toHaveAttribute("role", "status");
    await expect(toast).toBeHidden();

    await show.click();
    await expect(toast).toBeVisible();
    await expect(toast).toContainText("Saved");
    await expect(toast).toContainText("Your settings were updated.");
    await toast.getByRole("button", { name: "Dismiss" }).click();
    await expect(toast).toBeHidden();

    await show.click();
    await expect(toast).toBeVisible();
    await toast.getByRole("button", { name: "Dismiss" }).focus();
    await page.keyboard.press("Escape");
    await expect(toast).toBeHidden();
  });

  test("Toaster keeps keyboard focus in the toasts, then gives it back", async ({ page }) => {
    await page.clock.install();
    const docs = await openDocs(page, "toast");
    await page.clock.pauseAt(Date.now() + 60_000);
    const toasts = page.locator(".tesso-toaster .tesso-toast");
    const dismiss = (title) => toasts.filter({ hasText: title }).getByRole("button", { name: "Dismiss" });
    for (const name of ["Info", "Success", "Warning"]) {
      await docs.getByRole("button", { name, exact: true }).click();
    }
    const opener = docs.getByRole("button", { name: "Warning", exact: true });
    await expect(opener).toBeFocused();

    await dismiss("Changes saved").focus();
    await page.keyboard.press("Escape");
    await expect(toasts).toHaveCount(2);
    await expect(dismiss("Storage almost full")).toBeFocused();
    // Nothing comes after this one, so focus goes to the one before.
    await page.keyboard.press("Enter");
    await expect(toasts).toHaveCount(1);
    await expect(dismiss("Update available")).toBeFocused();
    // Focus holds the timer.
    await page.clock.runFor(6000);
    await expect(toasts).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(toasts).toHaveCount(0);
    await expect(opener).toBeFocused();
  });

  test("clicking Dismiss gives focus back and lets the other toasts time out", async ({ page }) => {
    await page.clock.install();
    const docs = await openDocs(page, "toast");
    await page.clock.pauseAt(Date.now() + 60_000);
    const toasts = page.locator(".tesso-toaster .tesso-toast");
    const opener = docs.getByRole("button", { name: "Info", exact: true });
    await opener.click();
    await opener.click();
    await toasts.last().getByRole("button", { name: "Dismiss" }).click();
    await expect(toasts).toHaveCount(1);
    await expect(opener).toBeFocused();
    await page.mouse.move(5, 5);
    await page.clock.runFor(6000);
    await expect(toasts).toHaveCount(0);
  });

  test("Toaster stacks toasts with the right roles, and dismissing one keeps the rest", async ({ page }) => {
    // Stops the 5 second timers, so only the test removes toasts.
    await page.clock.install();
    const docs = await openDocs(page, "toast");
    await page.clock.pauseAt(Date.now() + 60_000);
    const toasts = page.locator(".tesso-toaster .tesso-toast");
    await expect(toasts).toHaveCount(0);
    // The live region is there before any toast.
    await expect(page.locator(".tesso-toaster")).toHaveAttribute("aria-live", "polite");

    const expected = [
      ["Info", null, "Update available"],
      ["Success", null, "Changes saved"],
      ["Warning", null, "Storage almost full"],
      ["Danger", "alert", "Upload failed"],
    ];
    for (const [name] of expected) {
      await docs.getByRole("button", { name, exact: true }).click();
    }
    await expect(toasts).toHaveCount(expected.length);
    const tops = [];
    for (const [index, [, role, title]] of expected.entries()) {
      const toast = toasts.nth(index);
      await expect(toast).toBeVisible();
      expect(await toast.getAttribute("role")).toBe(role);
      await expect(toast).toContainText(title);
      tops.push((await toast.boundingBox()).y);
    }
    expect(new Set(tops).size).toBe(expected.length);

    await toasts.filter({ hasText: "Changes saved" }).getByRole("button", { name: "Dismiss" }).click();
    await expect(toasts.locator(".tesso-toast-title")).toHaveText([
      "Update available",
      "Storage almost full",
      "Upload failed",
    ]);
  });
});

test("Combobox filters, selects with the keyboard, and Escape closes it", async ({ page }) => {
  const docs = await openDocs(page, "combobox");
  const input = docs.getByRole("combobox", { name: "Framework" });
  const listbox = page.locator(`[id="${await input.getAttribute("aria-controls")}"]`);
  const popover = page.locator(".tesso-combobox-popover").filter({ has: listbox });
  const options = listbox.locator('[role="option"]');
  const option = (value) => listbox.locator(`[data-value="${value}"]`);
  await expect(listbox).toHaveAttribute("role", "listbox");
  await expect(input).toHaveValue("Fusor");

  await input.focus();
  await page.keyboard.press("ArrowDown");
  await expectPopover(popover, true);
  await expect(input).toHaveAttribute("aria-expanded", "true");
  await expect(options).toHaveCount(5);
  await expect(visibleOptions(listbox)).toHaveCount(5);

  await input.fill("");
  await input.pressSequentially("le");
  await expect(option("leptos")).toBeVisible();
  await expect(visibleOptions(listbox)).toHaveCount(1);
  await expect(option("fusor")).toHaveAttribute("hidden");
  await expect(input).not.toHaveAttribute("aria-activedescendant");

  await page.keyboard.press("ArrowDown");
  await expect(input).toHaveAttribute("aria-activedescendant", await option("leptos").getAttribute("id"));
  await expect(input).toBeFocused();
  await page.keyboard.press("Enter");
  await expectPopover(popover, false);
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await expect(input).toHaveValue("Leptos");
  await expect(option("leptos")).toHaveAttribute("aria-selected", "true");

  await input.click();
  await expectPopover(popover, true);
  await input.fill("yew");
  await page.keyboard.press("Escape");
  await expectPopover(popover, false);
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await expect(input).not.toHaveAttribute("aria-activedescendant");
  // Escape chooses nothing, so the chosen label comes back.
  await expect(input).toHaveValue("Leptos");
  await expect(input).toBeFocused();
});

test("Combobox keeps the chosen label on Escape while its option is filtered out", async ({ page }) => {
  const docs = await openDocs(page, "combobox");
  const input = docs.getByRole("combobox", { name: "Framework" });
  const listbox = page.locator(`[id="${await input.getAttribute("aria-controls")}"]`);
  await input.fill("yew");
  await expect(listbox.locator('[data-value="fusor"]')).toHaveAttribute("hidden");
  await page.keyboard.press("Escape");
  await expect(input).toHaveValue("Fusor");
});

test("Combobox announces an empty list only once there is one", async ({ page }) => {
  const docs = await openDocs(page, "combobox");
  const input = docs.getByRole("combobox", { name: "Framework" });
  const status = docs.locator(".tesso-combobox").filter({ has: page.locator(`[id="${await input.getAttribute("id")}"]`) }).locator(".tesso-combobox-status");
  await expect(status).toHaveAttribute("role", "status");
  // Records every announcement, so a brief one cannot slip by.
  await status.evaluate((element) => {
    window.announced = [];
    new MutationObserver(() => window.announced.push(element.textContent)).observe(element, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });
  await expect(status).toBeEmpty();
  await input.click();
  await input.fill("le");
  await page.waitForTimeout(500);
  await expect(status).toBeEmpty();
  expect(await page.evaluate(() => window.announced)).toEqual([]);

  await input.fill("");
  await input.pressSequentially("zzz");
  await expect(status).toHaveText("No matches");
  await input.press("z");
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.announced)).toEqual(["No matches"]);
  await page.keyboard.press("Escape");
  await expect(status).toBeEmpty();
});

test("Combobox clears with the mouse and the keyboard", async ({ page }) => {
  const docs = await openDocs(page, "combobox");
  const input = docs.getByRole("combobox", { name: "Reviewer" });
  const root = docs.locator(".tesso-combobox").filter({ has: page.locator(`[id="${await input.getAttribute("id")}"]`) });
  const clear = root.getByRole("button", { name: "Clear" });
  const listbox = page.locator(`[id="${await input.getAttribute("aria-controls")}"]`);
  const value = root.locator('input[type="hidden"]');
  await expect(docs.getByRole("button", { name: "Clear" })).toHaveCount(1);
  await expect(input).toHaveValue("Ada");

  await input.fill("li");
  await clear.click();
  await expect(input).toHaveValue("");
  await expect(value).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute("aria-expanded", "false");
  await expect(clear).toBeHidden();
  await input.fill("x");
  await page.keyboard.press("Escape");
  await expect(input).toHaveValue("");

  await page.keyboard.press("ArrowDown");
  await expect(visibleOptions(listbox)).toHaveCount(3);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("Grace");
  await page.keyboard.press("Tab");
  await expect(clear).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("");
  await expect(value).toHaveValue("");
  await expect(input).toBeFocused();
});

for (const [side, name] of [["left", "Undo"], ["right", "Redo"]]) {
  test(`Tooltip shows on the ${side} of its control`, async ({ page }) => {
    const docs = await openDocs(page, "tooltip");
    const control = docs.locator(".docs-demo-stage").getByRole("button", { name });
    const tooltip = docs.locator(`.docs-demo-stage .tesso-tooltip-${side}`);
    await control.hover();
    await expectPopover(tooltip, true);
    const box = await control.boundingBox();
    const text = await tooltip.boundingBox();
    if (side === "left") expect(text.x + text.width).toBeLessThanOrEqual(box.x);
    else expect(text.x).toBeGreaterThanOrEqual(box.x + box.width);
    // Level with the control.
    expect(Math.abs(text.y + text.height / 2 - (box.y + box.height / 2))).toBeLessThan(2);
  });
}

test("Tooltip shows on keyboard focus, describes its control, and Escape hides it", async ({ page }) => {
  const docs = await openDocs(page, "tooltip");
  const control = docs.locator(".docs-demo-stage").getByRole("button", { name: "Save" });
  const tooltip = docs.locator('.docs-demo-stage [role="tooltip"]').first();
  await expectPopover(tooltip, false);

  // Focus the control before this one, then arrive with a real Tab.
  await control.evaluate((element) => {
    const reachable = [...document.querySelectorAll("a[href], button:not([disabled])")].filter(
      (other) => other.checkVisibility() && other.tabIndex >= 0,
    );
    reachable[reachable.indexOf(element) - 1].focus();
  });
  await page.keyboard.press("Tab");
  await expect(control).toBeFocused();
  expect(await control.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
  await expectPopover(tooltip, true);
  await expect(control).toHaveAttribute("aria-describedby", await tooltip.getAttribute("id"));
  await expect(control).toHaveAccessibleDescription("Saves a draft. Nothing is published yet.");

  await page.keyboard.press("Escape");
  await expectPopover(tooltip, false);
  await expect(control).toBeFocused();
});

test("Field connects its label, help, and error to the control", async ({ page }) => {
  const docs = await openDocs(page, "field");
  const field = docs.locator(".docs-demo-stage .tesso-field").first();
  const input = field.locator("input");
  const id = await input.getAttribute("id");
  expect(id).toBeTruthy();
  await expect(field.locator("label.tesso-field-label")).toHaveAttribute("for", id);
  await expect(docs.getByLabel("Email")).toHaveAttribute("id", id);

  const help = field.locator(".tesso-field-help");
  const helpId = await help.getAttribute("id");
  expect((await input.getAttribute("aria-describedby")).split(/\s+/)).toContain(helpId);
  await expect(input).toHaveAccessibleDescription(/We only use it to sign you in\./);

  await input.fill("nobody");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(input).toHaveAccessibleDescription(/Include an @ in the address/);
});

test.describe("axe WCAG 2.1 AA", () => {
  const audit = async (page) => {
    // Colors fade between themes, and axe must read the final ones.
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const finite = document.getAnimations().filter((one) => one.effect?.getComputedTiming().endTime !== Infinity);
      await Promise.allSettled(finite.map((animation) => animation.finished));
    });
    const { violations, passes } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(passes.length).toBeGreaterThan(0);
    return violations.map(({ id, help, nodes }) => ({
      id,
      help,
      nodes: nodes.map(({ target, failureSummary }) => `${target.join(" ")}: ${failureSummary}`),
    }));
  };

  for (const route of [
    "/",
    "/docs/button",
    "/docs/dialog",
    "/docs/combobox",
    "/docs/toast",
    "/docs/field",
    "/docs/table",
    "/docs/badge",
    "/docs/alert",
    "/docs/menu",
  ]) {
    test(`${route} in light and dark`, async ({ page }) => {
      await page.goto(route);
      const name = route === "/" ? "home" : route.slice("/docs/".length);
      await expect(page.locator(`section[data-page="${name}"]`)).toBeVisible();
      const html = page.locator("html");

      await expect(html).not.toHaveClass(/\bdark\b/);
      // Soft, so a light failure does not hide the dark result.
      expect.soft(await audit(page), "light theme").toEqual([]);

      await html.evaluate((element) => element.classList.add("dark"));
      expect.soft(await audit(page), "dark theme").toEqual([]);
    });
  }

  test("a Field error in light and dark", async ({ page }) => {
    const docs = await openDocs(page, "field");
    await docs.getByLabel("Email").fill("x");
    const error = docs.locator(".docs-demo-stage .tesso-field").first().locator(".tesso-field-error");
    const html = page.locator("html");

    await expect(error).toBeVisible();
    await expect(html).not.toHaveClass(/\bdark\b/);
    expect.soft(await audit(page), "light theme").toEqual([]);

    await html.evaluate((element) => element.classList.add("dark"));
    await expect(error).toBeVisible();
    expect.soft(await audit(page), "dark theme").toEqual([]);
  });
});

test("the docs' own text styles do not change the components they show", async ({ page }) => {
  const style = (locator, name) => locator.evaluate((element, property) => getComputedStyle(element)[property], name);
  const field = await openDocs(page, "field");
  expect(await style(field.locator(".docs-demo-stage .tesso-field-help").first(), "fontSize")).toBe("14px");
  const card = await openDocs(page, "card");
  expect(await style(card.locator(".tesso-card-description"), "fontSize")).toBe("14px");
  expect(await style(card.locator(".tesso-card-title"), "fontWeight")).toBe("600");
  expect(await style(card.locator("> p").first(), "fontSize")).toBe("16px");
});
