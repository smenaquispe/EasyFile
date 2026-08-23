import { expect, test } from "@playwright/test";
import path from "node:path";

const samplePng = path.join(__dirname, "fixtures", "sample.png");

test("drop → convert → download, with zero network requests carrying file bytes", async ({
  page,
}) => {
  const uploadedBytes: Buffer[] = [];
  page.on("request", (request) => {
    const data = request.postDataBuffer();
    if (data) uploadedBytes.push(data);
  });

  await page.goto("/");
  await expect(page.getByText("EasyFile")).toBeVisible();

  const fileInput = page.locator('input[type="file"]');
  await fileInput.setInputFiles(samplePng);

  await expect(page.getByText("sample.png")).toBeVisible();

  const select = page.locator("#output-format");
  await expect(select).toBeVisible();
  await select.selectOption("webp");

  await page.getByRole("button", { name: "Convert" }).click();

  const downloadLink = page.getByRole("link", { name: /Download sample\.webp/ });
  await expect(downloadLink).toBeVisible({ timeout: 15000 });

  // The "local-first" requirement: the PNG's own bytes must never appear in
  // a network request body — everything happens in-browser.
  const sampleBytes = await import("node:fs/promises").then((fs) =>
    fs.readFile(samplePng),
  );
  for (const body of uploadedBytes) {
    expect(body.includes(sampleBytes)).toBe(false);
  }
});

test("shows a clear error for an unsupported file type", async ({ page }) => {
  await page.goto("/");

  // Use a .txt file — same fixture dir, but our converter doesn't claim it.
  const buffer = Buffer.from("not a real convertible file");
  await page.locator('input[type="file"]').setInputFiles({
    name: "notes.txt",
    mimeType: "text/plain",
    buffer,
  });

  // Next.js's own route announcer also carries role="alert" — scope to ours.
  await expect(page.getByText("Unsupported file type")).toBeVisible();
});
