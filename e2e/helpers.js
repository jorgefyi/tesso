import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

/** Opens a docs page and returns its section. Every page is in one document, so tests stay inside theirs. */
export async function openDocs(page, name) {
  await page.goto(`/docs/${name}`);
  const section = page.locator(`section[data-page="${name}"]`);
  await expect(section.locator(".docs-demo-stage").first()).toBeVisible();
  return section;
}

const isPopoverOpen = (locator) => locator.evaluate((element) => element.matches(":popover-open"));
export const expectPopover = (locator, open) => expect.poll(() => isPopoverOpen(locator)).toBe(open);

/** What axe finds on the page as it is now. */
export const audit = async (page) => {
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

/** Runs axe in the light theme, then the dark one. */
export async function expectAccessible(page) {
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/);
  // Soft, so a light failure does not hide the dark result.
  expect.soft(await audit(page), "light theme").toEqual([]);

  await html.evaluate((element) => element.classList.add("dark"));
  expect.soft(await audit(page), "dark theme").toEqual([]);
}
