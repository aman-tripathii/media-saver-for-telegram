// Renders the logo into the PNG sizes Chrome needs for extension icons.
// 16px uses design/logo-16.svg, a simplified mark that stays legible that small.
// Uses the same headless browser as the tests:
//   node scripts/render-icons.cjs        (set CHROME_PATH to use an installed Chrome)
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright-core");

const root = path.join(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, "design", name), "utf8");
const SIZES = [16, 32, 48, 128];

(async () => {
  const browser = await chromium.launch({ headless: true, ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}) });
  for (const size of SIZES) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    const svg = read(size === 16 ? "logo-16.svg" : "logo.svg");
    await page.setContent(`<style>html,body{margin:0;background:transparent}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
    const out = path.join(root, "extension", "icons", `icon${size}.png`);
    await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
    await page.close();
    console.log(path.relative(root, out));
  }
  await browser.close();
})();
