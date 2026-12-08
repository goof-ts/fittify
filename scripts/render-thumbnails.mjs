// Dựng ảnh đại diện (public/products/product_0N.png) từ chính file GLB.
// Cách dùng: npm run build && npm start (cổng 3000) rồi: node scripts/render-thumbnails.mjs
// Cần Playwright + Chromium. Bạn có thể thay các ảnh này bằng ảnh chụp sản phẩm thật (cùng tên file).
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const ids = ["square", "bigsquare", "cat", "round"];
const base = process.env.BASE_URL ?? "http://localhost:3000";
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
for (const [i, id] of ids.entries()) {
  await page.goto(`${base}/dev/thumb/${id}`);
  await page.addStyleTag({ content: "header,footer{display:none!important}" });
  await page.waitForSelector('#thumb[data-ready="true"]', { timeout: 60000 });
  const out = `public/products/product_0${i + 1}.png`;
  await page.locator("#thumb").screenshot({ path: out, omitBackground: true });
  console.log("OK", id, "->", out);
}
await browser.close();
