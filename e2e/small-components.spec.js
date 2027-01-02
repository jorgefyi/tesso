import { expect, test } from "@playwright/test";
import { expectAccessible, openDocs } from "./helpers.js";

test.describe("Icon", () => {
  test("is hidden from screen readers unless it has a label", async ({ page }) => {
    const demo = (await openDocs(page, "icon")).locator(".docs-demo-stage");
    await expect(demo.getByRole("button", { name: "Export", exact: true })).toBeVisible();
    await expect(demo.locator(".tesso-icon-download").first()).toHaveAttribute("aria-hidden", "true");
    const labeled = demo.getByRole("img", { name: "Private" });
    await expect(labeled).toBeVisible();
    await expect(labeled).not.toHaveAttribute("aria-hidden");
    await expect(demo.getByRole("img")).toHaveCount(1);
  });

  test("has a size, a shape, and the color of its text", async ({ page }) => {
    const demo = (await openDocs(page, "icon")).locator(".docs-demo-stage");
    const stars = demo.locator(".row .tesso-icon-star");
    const widths = await stars.evaluateAll((icons) => icons.map((icon) => icon.getBoundingClientRect().width));
    expect(widths).toEqual([14, 16, 20]);

    const icon = demo.getByRole("button", { name: "New invoice" }).locator(".tesso-icon");
    const [fill, text, mask] = await icon.evaluate((element) => [
      getComputedStyle(element).backgroundColor,
      getComputedStyle(element.parentElement).color,
      getComputedStyle(element).maskImage,
    ]);
    expect(fill).toBe(text);
    expect(mask).toContain("data:image/svg+xml");
  });

  test("every icon in the demo has its own shape", async ({ page }) => {
    const demo = (await openDocs(page, "icon")).locator(".docs-demo-stage");
    const masks = await demo.locator(".flex > .tesso-icon").evaluateAll(async (icons) => {
      const urls = icons.map((icon) => /^url\("(.*)"\)$/s.exec(getComputedStyle(icon).maskImage)[1]);
      await Promise.all(urls.map((url) => Object.assign(new Image(), { src: url.replace(/\\(.)/g, "$1") }).decode()));
      return urls;
    });
    expect(masks).toHaveLength(50);
    expect(new Set(masks).size).toBe(50);
  });

  test("stays visible in forced colors", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    const demo = (await openDocs(page, "icon")).locator(".docs-demo-stage");
    await expect.poll(() => inkOf(page, demo.getByRole("img", { name: "Private" }))).toBeGreaterThan(1);
    await expect.poll(() => inkOf(page, demo.getByRole("button", { name: "Export" }).locator(".tesso-icon"))).toBeGreaterThan(1);
  });
});

/** How many colors a screenshot of the element has. One means nothing shows. */
async function inkOf(page, locator) {
  const png = (await locator.screenshot()).toString("base64");
  return page.evaluate(async (data) => {
    const image = Object.assign(new Image(), { src: `data:image/png;base64,${data}` });
    await image.decode();
    const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    return new Set(new Uint32Array(context.getImageData(0, 0, image.width, image.height).data.buffer)).size;
  }, png);
}

test.describe("Avatar", () => {
  test("shows the picture, or initials without one", async ({ page }) => {
    const demo = (await openDocs(page, "avatar")).locator(".docs-demo-stage");
    const ada = demo.getByRole("img", { name: "Ada Lovelace" });
    await expect(ada.locator("img")).toBeVisible();
    await expect(ada.getByText("AL")).toBeHidden();
    const ines = demo.getByRole("img", { name: "Ines Moreau" });
    await expect(ines.getByText("IM")).toBeVisible();
    await expect(ines.locator("img")).toBeHidden();
    await expect(demo.getByRole("img", { name: "王小明" }).getByText("王")).toBeVisible();
  });

  test("shows initials when the picture does not load", async ({ page }) => {
    await page.route("**/avatar.svg", (route) => route.abort());
    const ada = (await openDocs(page, "avatar")).getByRole("img", { name: "Ada Lovelace" });
    await expect(ada.locator("img")).toBeHidden();
    await expect(ada.getByText("AL")).toBeVisible();
  });

  test("is skipped when the name is beside it, and is as tall as the controls", async ({ page }) => {
    const demo = (await openDocs(page, "avatar")).locator(".docs-demo-stage");
    await expect(demo.getByRole("img", { name: "Ines Moreau" })).toHaveCount(1);
    await expect(demo.locator(".tesso-avatar[aria-hidden]")).toHaveCount(1);
    const sizes = await demo
      .getByRole("img", { name: "Atlas Cycles" })
      .evaluateAll((avatars) => avatars.map((avatar) => [avatar.offsetWidth, avatar.offsetHeight]));
    expect(sizes).toEqual([[28, 28], [36, 36], [44, 44]]);
  });
});

test("Empty State has a heading, text, and actions", async ({ page }) => {
  const demo = (await openDocs(page, "empty-state")).locator(".docs-demo-stage");
  await expect(demo.getByRole("heading", { name: "No invoices yet", level: 2 })).toBeVisible();
  await expect(demo.getByText("Invoices you send show up here")).toBeVisible();
  await expect(demo.locator(".tesso-empty-icon .tesso-icon")).toBeVisible();
  await expect(demo.getByRole("button", { name: "New invoice" })).toBeVisible();
});

test.describe("Pagination", () => {
  const current = (nav) => nav.locator('[aria-current="page"]');
  const numbers = async (nav) => (await nav.locator("li").allInnerTexts()).map((text) => text.trim()).join(" ");

  test("moves with Previous, Next, and the numbers", async ({ page }) => {
    const docs = await openDocs(page, "pagination");
    const nav = docs.getByRole("navigation", { name: "Customers" });
    const rows = docs.locator("tbody th");
    const [previous, next] = [nav.getByRole("button", { name: "Previous" }), nav.getByRole("button", { name: "Next" })];
    await expect(nav.getByText("1 to 4 of 15")).toBeVisible();
    await expect(current(nav)).toHaveText("1");
    await expect(rows).toHaveCount(4);
    await expect(previous).toHaveAttribute("aria-disabled", "true");

    await next.click();
    await expect(nav.getByText("5 to 8 of 15")).toBeVisible();
    await expect(previous).not.toHaveAttribute("aria-disabled");
    await nav.getByRole("button", { name: "Page 4" }).click();
    await expect(nav.getByText("13 to 15 of 15")).toBeVisible();
    await expect(current(nav)).toHaveText("4");
    await expect(rows).toHaveCount(3);
    await expect(next).toHaveAttribute("aria-disabled", "true");
  });

  test("keeps keyboard focus at the end and when the numbers move", async ({ page }) => {
    const docs = await openDocs(page, "pagination");
    const customers = docs.getByRole("navigation", { name: "Customers" });
    const next = customers.getByRole("button", { name: "Next" });
    await next.focus();
    for (let press = 0; press < 5; press++) await page.keyboard.press("Enter");
    await expect(current(customers)).toHaveText("4");
    await expect(next).toBeFocused();

    const orders = docs.getByRole("navigation", { name: "Orders" });
    expect(await numbers(orders)).toBe("1 … 5 6 7 … 24");
    await orders.getByRole("button", { name: "Page 7" }).focus();
    await page.keyboard.press("Space");
    await expect(current(orders)).toHaveText("7");
    expect(await numbers(orders)).toBe("1 … 6 7 8 … 24");
    await expect(current(orders)).toBeFocused();
    await orders.getByRole("button", { name: "Page 24" }).press("Enter");
    expect(await numbers(orders)).toBe("1 … 20 21 22 23 24");
    await expect(current(orders)).toBeFocused();
  });

  test("stays on a page that exists when the total shrinks", async ({ page }) => {
    const docs = await openDocs(page, "pagination");
    const nav = docs.getByRole("navigation", { name: "Customers" });
    const filter = docs.getByLabel("Filter customers");
    await nav.getByRole("button", { name: "Page 4" }).click();
    await filter.fill("er");
    await expect(nav.getByText("5 to 6 of 6")).toBeVisible();
    await expect(current(nav)).toHaveText("2");
    await expect(docs.locator("tbody th")).toHaveCount(2);

    await filter.fill("nobody");
    await expect(nav.getByText("0 of 0")).toBeVisible();
    await expect(nav.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
    await filter.fill("");
    await expect(nav.getByText("5 to 8 of 15")).toBeVisible();
  });

  test("fits a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const docs = await openDocs(page, "pagination");
    const nav = docs.getByRole("navigation", { name: "Orders" });
    await expect(nav.getByRole("button", { name: "Previous" })).toBeVisible();
    const outside = await nav.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return [...element.querySelectorAll("button:not([hidden])")].filter((button) => {
        const { left, right } = button.getBoundingClientRect();
        return left < box.left || right > box.right;
      }).length;
    });
    expect(outside).toBe(0);
    const middles = await nav.locator("button:visible").evaluateAll((buttons) =>
      buttons.map((button) => button.getBoundingClientRect()).map(({ top, height }) => top + height / 2),
    );
    expect(Math.max(...middles) - Math.min(...middles)).toBeLessThan(1);
  });
});

test.describe("Accordion", () => {
  test("opens one item at a time with the mouse and the keyboard", async ({ page }) => {
    const demo = (await openDocs(page, "accordion")).locator(".docs-demo-stage");
    const items = demo.locator("details");
    const open = () => items.evaluateAll((all) => all.map((item) => item.open));
    expect(await open()).toEqual([true, false, false]);
    await expect(demo.getByText("Two working days")).toBeVisible();

    await demo.getByText("Can I change an invoice").click();
    await expect.poll(open).toEqual([false, true, false]);
    await expect(demo.getByText("Yes, until it is paid.")).toBeVisible();

    await page.keyboard.press("Tab");
    await expect(items.nth(2).locator("summary")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect.poll(open).toEqual([false, false, true]);
    await page.keyboard.press("Space");
    await expect.poll(open).toEqual([false, false, false]);

    // The browser closed the first item, so its signal has to know to open it again.
    await items.first().locator("summary").click();
    await expect.poll(open).toEqual([true, false, false]);
  });

  test("turns its chevron without motion when asked", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const demo = (await openDocs(page, "accordion")).locator(".docs-demo-stage");
    const chevron = (index) =>
      demo.locator("summary").nth(index).evaluate((summary) => {
        const { rotate, transitionDuration } = getComputedStyle(summary, "::after");
        return [rotate, transitionDuration];
      });
    expect(await chevron(0)).toEqual(["180deg", "0s"]);
    expect(await chevron(1)).toEqual(["none", "0s"]);
  });
});

test.describe("axe WCAG 2.1 AA", () => {
  for (const name of ["icon", "avatar", "empty-state", "pagination", "accordion"]) {
    test(`/docs/${name} in light and dark`, async ({ page }) => {
      await openDocs(page, name);
      await expectAccessible(page);
    });
  }
});
