import { expect, test } from "@playwright/test";

test.describe("GENSWAG Storefront Critical Flows", () => {
  test("browse home -> shop -> PDP -> size guide -> add to bag -> checkout", async ({ page }) => {
    await page.goto("http://localhost:3000/");
    await expect(page.getByText("GENSWAG")).toBeVisible();

    await page.goto("http://localhost:3000/products/monolith-280gsm-oversized-tee");
    await expect(page.getByText("Monolith 280GSM Oversized Tee")).toBeVisible();
    await page.getByRole("button", { name: /Size Guide/i }).click();
    await expect(page.getByText(/Centimetres \(CM\)/i)).toBeVisible();
    await page.getByRole("button", { name: /Close size guide/i }).click();

    await page.getByRole("button", { name: /Add to Bag/i }).first().click();
    await expect(page.getByText(/Your Bag/i)).toBeVisible();

    await page.goto("http://localhost:3000/checkout");
    await expect(page.getByText("Secure Checkout")).toBeVisible();
  });
});

test.describe("GENSWAG Admin Portal Flows", () => {
  test("admin dashboard and product wizard media upload step render cleanly", async ({ page }) => {
    await page.goto("http://localhost:3001/");
    await expect(page.getByText("Dashboard")).toBeVisible();

    await page.goto("http://localhost:3001/products/new");
    await page.getByRole("button", { name: /5\. Upload Media/i }).click();
    await expect(page.getByText(/Drag & drop product images/i)).toBeVisible();
  });
});
