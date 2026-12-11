import { chromium } from "playwright";
import sharp from "sharp";
import { copyFile, mkdir } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "msedge",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 2,
  });
  await page.goto("http://127.0.0.1:3000");
  await page.locator("canvas").waitFor({ state: "visible" });
  await page.waitForTimeout(1000);
  const buffer = await page
    .locator("canvas")
    .screenshot({ omitBackground: true });
  await sharp(buffer)
    .resize(300, 360)
    .webp({ quality: 92 })
    .toFile("public/images/column-static.webp");
  await mkdir("out/images", { recursive: true });
  await copyFile(
    "public/images/column-static.webp",
    "out/images/column-static.webp",
  );
  console.log("Fallback estático gerado a partir da cena Three.js.");
} finally {
  await browser.close();
}
