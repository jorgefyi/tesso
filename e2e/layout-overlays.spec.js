import { expect, test } from "@playwright/test";
import { expectAccessible, expectPopover, openDocs } from "./helpers.js";

const PHONE = { width: 390, height: 844 };
const isFocusInside = (locator) => locator.evaluate((element) => element.contains(document.activeElement));
/** A pixel of slack, for panels that end on half a pixel. */
const near = (a, b) => Math.abs(a - b) <= 1;

test.describe("Popover", () => {
  const parts = async (page, name = "Filters") => {
    const docs = await openDocs(page, "popover");
    const demo = docs.locator(".docs-demo-stage");
    const trigger = demo.getByRole("button", { name, exact: true });
    const panel = page.locator(`[id="${await trigger.getAttribute("aria-controls")}"]`);
    return { docs, demo, trigger, panel };
  };

  test("opens from the keyboard at its first control, and Escape returns to the button", async ({ page }) => {
    const { trigger, panel } = await parts(page);
    await expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expectPopover(panel, false);

    await trigger.focus();
    await page.keyboard.press("Enter");
    await expectPopover(panel, true);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toHaveRole("dialog");
    await expect(panel).toHaveAccessibleName("Filters");
    await expect(panel.getByLabel("Customer")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByRole("checkbox", { name: "Only overdue" })).toBeFocused();

    await page.keyboard.press("Escape");
    await expectPopover(panel, false);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger).toBeFocused();
  });

  test("keeps focus on the button when a pointer opens it", async ({ page }) => {
    const { trigger, panel } = await parts(page);
    await trigger.click();
    await expectPopover(panel, true);
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(panel.getByLabel("Customer")).toBeFocused();
    await trigger.click();
    await expectPopover(panel, false);
    await expect(trigger).toBeFocused();
  });

  test("a press outside closes it, and another control keeps the focus it was given", async ({ page }) => {
    const { docs, trigger, panel } = await parts(page);
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(panel.getByLabel("Customer")).toBeFocused();
    await docs.locator(".docs-title").click();
    await expectPopover(panel, false);
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expectPopover(panel, true);
    const copy = docs.locator(".docs-demo [data-snippet-copy]");
    await copy.click();
    await expectPopover(panel, false);
    await expect(copy).toBeFocused();
  });

  test("the app closes it through the signal, and can use it again", async ({ page }) => {
    const { trigger, panel } = await parts(page);
    for (let round = 0; round < 2; round++) {
      await trigger.click();
      await expectPopover(panel, true);
      await panel.getByRole("button", { name: "Apply" }).click();
      await expectPopover(panel, false);
      await expect(trigger).toHaveAttribute("aria-expanded", "false");
      await expect(trigger).toBeFocused();
    }
  });

  test("opens on the side it is told to, and has nothing to focus there", async ({ page }) => {
    const { trigger, panel } = await parts(page, "About these totals");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expectPopover(panel, true);
    await expect(trigger).toBeFocused();
    const button = await trigger.boundingBox();
    const box = await panel.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(button.x + button.width);
    expect(near(box.y + box.height / 2, button.y + button.height / 2)).toBe(true);
  });

  for (const name of ["Filters", "About these totals"]) {
    test(`${name} stays in the window at 390px`, async ({ page }) => {
      await page.setViewportSize(PHONE);
      const { trigger, panel } = await parts(page, name);
      await trigger.click();
      await expectPopover(panel, true);
      const button = await trigger.boundingBox();
      const box = await panel.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(PHONE.width);
      const clear = box.y >= button.y + button.height || box.y + box.height <= button.y || box.x >= button.x + button.width;
      expect(clear, "the panel does not cover its button").toBe(true);
    });
  }

  test("axe, open, in light and dark", async ({ page }) => {
    const { trigger, panel } = await parts(page);
    await trigger.click();
    await expectPopover(panel, true);
    await expectAccessible(page);
  });
});

test.describe("Sheet", () => {
  const open = async (page, button, name) => {
    const docs = await openDocs(page, "sheet");
    const trigger = docs.getByRole("button", { name: button });
    await trigger.click();
    const sheet = page.getByRole("dialog", { name });
    await expect(sheet).toBeVisible();
    const panel = sheet.locator(".tesso-dialog-panel");
    await panel.evaluate((element) => Promise.allSettled(element.getAnimations().map((animation) => animation.finished)));
    return { trigger, sheet, panel };
  };

  test("is modal, holds focus and the page's scroll, and Escape returns to the button", async ({ page }) => {
    const { trigger, sheet } = await open(page, "Open invoice", "Invoice 1042");
    expect(await sheet.evaluate((element) => element.matches(":modal"))).toBe(true);
    await expect(sheet).toHaveAccessibleDescription("Juniper Books, due 14 May.");
    expect(await isFocusInside(sheet)).toBe(true);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe("hidden");

    await page.keyboard.press("Escape");
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).not.toBe("hidden");
  });

  test("closes from the backdrop, its Close button, and its footer", async ({ page }) => {
    const { trigger, sheet } = await open(page, "Open invoice", "Invoice 1042");
    await page.mouse.click(5, 300);
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
    for (const name of ["Close", "Mark as paid"]) {
      await trigger.click();
      await sheet.getByRole("button", { name }).click();
      await expect(sheet).toBeHidden();
      await expect(trigger).toBeFocused();
    }
  });

  test("with dismissible off, only its Close button closes it", async ({ page }) => {
    const { trigger, sheet } = await open(page, "From the start", "Folders");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.mouse.click(page.viewportSize().width - 5, 300);
    await expect(sheet).toBeVisible();
    await sheet.getByRole("button", { name: "Close" }).click();
    await expect(sheet).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  for (const size of [{ width: 1280, height: 720 }, PHONE]) {
    test(`sits on its side of a window ${size.width}px wide`, async ({ page }) => {
      await page.setViewportSize(size);
      const box = async (button, name) => (await open(page, button, name)).panel.boundingBox();

      const end = await box("Open invoice", "Invoice 1042");
      expect(near(end.x + end.width, size.width) && near(end.y, 0) && near(end.height, size.height)).toBe(true);
      // Room to press outside.
      expect(end.x).toBeGreaterThanOrEqual(32);
      const start = await box("From the start", "Folders");
      expect(near(start.x, 0) && near(start.height, size.height)).toBe(true);
      const bottom = await box("From the bottom", "Share");
      expect(near(bottom.width, size.width) && near(bottom.y + bottom.height, size.height)).toBe(true);
      expect(bottom.height).toBeLessThan(size.height / 2);
    });
  }

  test("end and start follow the direction of the text", async ({ page }) => {
    await openDocs(page, "sheet");
    await page.locator("html").evaluate((element) => element.setAttribute("dir", "rtl"));
    await page.getByRole("button", { name: "Open invoice" }).click();
    const panel = page.getByRole("dialog", { name: "Invoice 1042" }).locator(".tesso-dialog-panel");
    await expect.poll(async () => Math.round((await panel.boundingBox()).x)).toBe(0);
  });

  test("slides in, but not with reduced motion", async ({ page }) => {
    const animation = (panel) => panel.evaluate((element) => getComputedStyle(element).animationName);
    expect(await animation((await open(page, "Open invoice", "Invoice 1042")).panel)).toBe("tesso-sheet-enter");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await animation((await open(page, "Open invoice", "Invoice 1042")).panel)).toBe("none");
  });

  for (const [button, name] of [["Open invoice", "Invoice 1042"], ["From the bottom", "Share"]]) {
    test(`axe, ${name} open, in light and dark`, async ({ page }) => {
      await open(page, button, name);
      await expectAccessible(page);
    });
  }
});

test.describe("App Shell", () => {
  const parts = async (page) => {
    const docs = await openDocs(page, "app-shell");
    const shell = docs.locator(".tesso-shell");
    return {
      docs,
      shell,
      nav: shell.getByRole("navigation", { name: "Sample" }),
      toggle: shell.getByRole("button", { name: "Open menu" }),
      menu: shell.locator("dialog"),
      main: shell.getByRole("main"),
    };
  };

  test("shows the sidebar beside the page, with the current page marked", async ({ page }) => {
    const { shell, nav, toggle, menu, main } = await parts(page);
    await expect(nav).toBeVisible();
    await expect(toggle).toBeHidden();
    // The same element is the menu on small screens, and has no role here.
    await expect(menu).toHaveAttribute("role", "none");
    await expect(shell.getByRole("dialog")).toHaveCount(0);

    const current = nav.getByRole("link", { name: "Invoices" });
    await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(current).toHaveAttribute("aria-current", "page");
    await expect(current).not.toHaveAttribute("data-fusor-link");
    const other = nav.getByRole("link", { name: "Customers" });
    await expect(other).not.toHaveAttribute("aria-current");
    await expect(other).toHaveAttribute("data-fusor-link", "");
    const line = await current.evaluate((element) => {
      const { borderInlineStartWidth: width, borderInlineStartColor: color } = getComputedStyle(element, "::before");
      const probe = document.body.appendChild(document.createElement("i"));
      probe.style.color = "var(--primary)";
      const primary = getComputedStyle(probe).color;
      probe.remove();
      return { width, isPrimary: color === primary };
    });
    expect(line).toEqual({ width: "2px", isPrimary: true });
    await expect(nav.getByRole("group", { name: "Account" }).getByRole("link")).toHaveText(["Team", "Settings"]);

    const side = await nav.boundingBox();
    const content = await main.boundingBox();
    expect(side.x + side.width).toBeLessThanOrEqual(content.x);
  });

  test("the skip link comes first and moves past the navigation", async ({ page }) => {
    const { shell, main } = await parts(page);
    const skip = shell.getByRole("link", { name: "Skip to content" });
    expect(await shell.evaluate((element) => element.querySelector("a[href], button").textContent)).toBe("Skip to content");
    const size = () => skip.evaluate((element) => element.offsetWidth);
    expect(await size()).toBe(1);
    await skip.focus();
    expect(await size()).toBeGreaterThan(50);
    await page.keyboard.press("Enter");
    await expect(main).toBeFocused();
    expect(new URL(page.url()).hash).toBe("");
  });

  test("a tall sidebar scrolls on its own and stays while the page scrolls", async ({ page }) => {
    const { shell, main } = await parts(page);
    const sidebar = shell.locator(".tesso-shell-sidebar");
    const panel = shell.locator(".tesso-shell-panel");
    await shell.evaluate((element) => {
      const nav = element.querySelector(".tesso-nav");
      const link = nav.querySelector(".tesso-nav-link");
      for (let index = 0; index < 30; index++) nav.append(link.cloneNode(true));
      element.querySelector("main").append(Object.assign(document.createElement("div"), { style: "height: 2000px" }));
    });
    const heights = await panel.evaluate((element) => [element.scrollHeight, element.clientHeight]);
    expect(heights[0]).toBeGreaterThan(heights[1]);
    const top = (await sidebar.boundingBox()).y;
    const shellTop = (await shell.boundingBox()).y;
    expect(near(top, shellTop)).toBe(true);
    expect(near((await sidebar.boundingBox()).height, (await shell.boundingBox()).height)).toBe(true);

    await panel.evaluate((element) => (element.scrollTop = 400));
    expect(await shell.evaluate((element) => element.scrollTop)).toBe(0);
    await shell.evaluate((element) => (element.scrollTop = 800));
    expect(near((await sidebar.boundingBox()).y, shellTop)).toBe(true);
    expect((await main.boundingBox()).y).toBeLessThan(shellTop);
    expect(await panel.evaluate((element) => element.scrollTop)).toBe(400);
  });

  test.describe("at 390px", () => {
    test.use({ viewport: PHONE });

    test("nothing scrolls sideways", async ({ page }) => {
      const { shell } = await parts(page);
      for (const element of [page.locator("html"), shell]) {
        expect(await element.evaluate((node) => node.scrollWidth - node.clientWidth)).toBe(0);
      }
    });

    test("the menu is modal, holds focus, and Escape returns to its button", async ({ page }) => {
      const { shell, nav, toggle, menu } = await parts(page);
      await expect(nav).toBeHidden();
      await expect(shell.getByText("Selvedge")).toBeVisible();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await toggle.focus();
      await page.keyboard.press("Enter");
      await expect(nav).toBeVisible();
      await expect(menu).toHaveRole("dialog");
      await expect(menu).toHaveAccessibleName("Menu");
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      expect(await menu.evaluate((element) => element.matches(":modal"))).toBe(true);
      expect(await isFocusInside(menu)).toBe(true);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY)).toBe("hidden");

      await page.keyboard.press("Escape");
      await expect(nav).toBeHidden();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(toggle).toBeFocused();
    });

    test("picking a page closes the menu, and a Ctrl+click does not", async ({ page }) => {
      const { nav, toggle } = await parts(page);
      await toggle.click();
      // Playwright would open a tab, so this sends only the event.
      await nav.getByRole("link", { name: "Customers" }).evaluate((element) => {
        element.addEventListener("click", (event) => event.preventDefault(), { once: true });
        element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }));
      });
      await expect(nav).toBeVisible();
      await nav.getByRole("link", { name: "Customers" }).click();
      await expect(nav).toBeHidden();
      await expect(page).toHaveURL(/#app-shell-demo$/);
      // It opens again.
      await toggle.click();
      await expect(nav).toBeVisible();
    });

    test("the backdrop and the Close button close the menu", async ({ page }) => {
      const { menu, nav, toggle } = await parts(page);
      await toggle.click();
      await menu.getByText("Account").click();
      await expect(nav).toBeVisible();
      await page.mouse.click(PHONE.width - 5, 400);
      await expect(nav).toBeHidden();
      await expect(toggle).toBeFocused();
      await toggle.click();
      await menu.getByRole("button", { name: "Close menu" }).click();
      await expect(nav).toBeHidden();
      await expect(toggle).toBeFocused();
    });

    test("the menu gives way when the sidebar has room", async ({ page }) => {
      const { nav, toggle, menu } = await parts(page);
      await toggle.click();
      await expect(menu).toHaveAttribute("open");
      await page.setViewportSize({ width: 1280, height: 720 });
      await expect(menu).not.toHaveAttribute("open");
      await expect(menu).toHaveAttribute("role", "none");
      await expect(nav).toBeVisible();
      await expect(toggle).toBeHidden();
    });

    test("axe, with the menu open, in light and dark", async ({ page }) => {
      const { nav, toggle } = await parts(page);
      await toggle.click();
      await expect(nav).toBeVisible();
      await expectAccessible(page);
    });
  });
});

test.describe("axe WCAG 2.1 AA", () => {
  for (const name of ["app-shell", "sheet", "popover"]) {
    test(`/docs/${name} in light and dark`, async ({ page }) => {
      await openDocs(page, name);
      await expectAccessible(page);
    });
  }
});
