import { expect, test } from "@playwright/test";
import { expectAccessible, openDocs } from "./helpers.js";

test("Sign In marks what is missing, focuses it, and shows what the server says", async ({ page }) => {
  const docs = await openDocs(page, "sign-in");
  const email = docs.getByLabel("Email");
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

test("Sign In has a second column only where there is room", async ({ page }) => {
  const docs = await openDocs(page, "sign-in");
  const art = docs.locator(".tesso-sign-in-art");
  await expect(art).toBeHidden();
  await docs.locator(".tesso-sign-in").evaluate((element) => document.body.replaceChildren(element));
  await expect(page.locator(".tesso-sign-in-art")).toBeVisible();
});

for (const name of ["sign-in"]) {
  test(`axe passes /docs/${name} in light and dark`, async ({ page }) => {
    await openDocs(page, name);
    await expectAccessible(page);
  });
}
