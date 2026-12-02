// Renders the link-preview and store promo images in the website's "Develop"
// style: near-black, sage-mint glow, safelight-amber edge codes, the site's own
// fonts and a frame from the hero film (design/film/still.jpg).
//   site/assets/og.jpg             1200x630  (Open Graph / X card)
//   store/assets/promo-small.jpg    440x280
//   store/assets/promo-marquee.jpg 1400x560
// Run: node scripts/brand-assets.cjs   (CHROME_PATH may point at an installed Chrome)
const fs = require("node:fs");
const path = require("node:path");
const { launch } = require("../tests/harness.cjs");

const root = path.join(__dirname, "..");
const b64 = (p) => fs.readFileSync(path.join(root, p)).toString("base64");
const display = b64("site/assets/fonts/BigShouldersDisplay.woff2");
const mono = b64("site/assets/fonts/MartianMono.woff2");
const still = b64("design/film/still.jpg");
const logo = fs.readFileSync(path.join(root, "design", "logo.svg"), "utf8");
const version = JSON.parse(fs.readFileSync(path.join(root, "extension", "manifest.json"), "utf8")).version;

const BASE = `
  @font-face { font-family: D; src: url(data:font/woff2;base64,${display}) format("woff2"); font-weight: 100 900; }
  @font-face { font-family: M; src: url(data:font/woff2;base64,${mono}) format("woff2"); font-weight: 100 800; font-stretch: 75% 112.5%; }
  * { box-sizing: border-box; margin: 0; }
  body { overflow: hidden; background: #0B0D0C; color: #EEEDE4; font: 360 16px/1.5 M; font-stretch: 87.5%; position: relative; }
  .glow { position: absolute; border-radius: 50%; filter: blur(60px); mix-blend-mode: screen; }
  .grain { position: absolute; inset: 0; opacity: .1; pointer-events: none;
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>"); }
  .edge { font-weight: 600; letter-spacing: .3em; color: #FF8A3D; text-transform: uppercase; white-space: nowrap; }
  .edge span { color: #6E7A6C; }
  h1 { font: 800 1em/.8 D; text-transform: uppercase; letter-spacing: -.005em; }
  h1 em { font-style: normal; color: #8FE3A8; text-shadow: 0 0 40px rgba(143, 227, 168, .45); }
  .film { position: absolute; background: #050606; border-radius: 6px; padding: 0 12px;
    box-shadow: 0 0 0 1px #262E29, 0 40px 100px -30px rgba(143, 227, 168, .45), 0 30px 60px -30px #000; }
  .film img { display: block; width: 100%; }
  .sp { height: 20px; background: repeating-linear-gradient(90deg, transparent 0 8px, #1E2420 8px 20px, transparent 20px 28px) center / 100% 10px no-repeat; }
  .mark svg { display: block; width: 100%; height: 100%; border-radius: 22%; }`;

const film = (css) => `<div class="film" style="${css}"><div class="sp"></div><img src="data:image/jpeg;base64,${still}"><div class="sp"></div></div>`;
const edge = `<b>MS</b> ${version} <span>▸</span> 0 PERMISSIONS <span>▸</span> GPL-3.0`;

const images = [
  {
    file: "site/assets/og.jpg", width: 1200, height: 630,
    html: `<div class="glow" style="width:620px;height:620px;right:-140px;top:-80px;background:radial-gradient(circle,rgba(143,227,168,.5),transparent 65%)"></div>
      <div class="glow" style="width:380px;height:380px;right:260px;bottom:-200px;background:radial-gradient(circle,rgba(116,212,228,.35),transparent 65%)"></div>
      ${film("width:560px;right:-40px;top:150px;transform:rotate(2deg)")}
      <div style="position:absolute;left:64px;top:52px;font-size:13px" class="edge">${edge}</div>
      <div style="position:absolute;left:64px;top:118px;width:620px">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:34px"><div class="mark" style="width:46px;height:46px">${logo}</div>
          <div style="font:800 28px/1 D;letter-spacing:.06em;text-transform:uppercase">Media Saver</div></div>
        <h1 style="font-size:150px">Save the<br><em>original.</em></h1>
        <p style="margin-top:34px;font-size:19px;color:#98A496;max-width:30ch">Full-quality photos and videos from Telegram Web. Zero permissions. Open source.</p>
      </div>
      <div style="position:absolute;left:64px;bottom:40px;font-size:13px;letter-spacing:.16em;text-transform:uppercase;color:#7C887A">getmediasaver.vercel.app</div>
      <div class="grain"></div>`,
  },
  {
    file: "store/assets/promo-marquee.jpg", width: 1400, height: 560,
    html: `<div class="glow" style="width:640px;height:640px;right:-120px;top:-160px;background:radial-gradient(circle,rgba(143,227,168,.5),transparent 65%)"></div>
      <div class="glow" style="width:420px;height:420px;left:380px;bottom:-260px;background:radial-gradient(circle,rgba(116,212,228,.3),transparent 65%)"></div>
      ${film("width:600px;right:70px;top:78px;transform:rotate(1.6deg)")}
      <div style="position:absolute;left:90px;top:56px;font-size:13px" class="edge">${edge}</div>
      <div style="position:absolute;left:90px;top:120px">
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:30px"><div class="mark" style="width:44px;height:44px">${logo}</div>
          <div style="font:800 28px/1 D;letter-spacing:.06em;text-transform:uppercase">Media Saver</div></div>
        <h1 style="font-size:156px">Save the<br><em>original.</em></h1>
        <p style="margin-top:30px;font-size:18px;color:#98A496">Telegram Web media at full quality · Zero permissions</p>
      </div>
      <div class="grain"></div>`,
  },
  {
    file: "store/assets/promo-small.jpg", width: 440, height: 280,
    html: `<div class="glow" style="width:360px;height:360px;right:-120px;top:-120px;background:radial-gradient(circle,rgba(143,227,168,.55),transparent 65%)"></div>
      <div style="position:absolute;left:30px;top:26px;font-size:9px" class="edge"><b>MS</b> ${version} <span>▸</span> 0 PERMISSIONS</div>
      <div class="mark" style="position:absolute;right:28px;top:56px;width:72px;height:72px">${logo}</div>
      <div style="position:absolute;left:30px;bottom:30px">
        <h1 style="font-size:66px">Save the<br><em>original.</em></h1>
        <p style="margin-top:14px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#98A496">Media Saver · Telegram Web</p>
      </div>
      <div class="grain"></div>`,
  },
];

(async () => {
  const browser = await launch();
  for (const img of images) {
    const page = await browser.newPage({ viewport: { width: img.width, height: img.height } });
    await page.setContent(`<!doctype html><style>${BASE} body { width: ${img.width}px; height: ${img.height}px; }</style>${img.html}`);
    await page.evaluate(() => document.fonts.ready);
    const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "loaded").length);
    if (loaded < 2) throw new Error(`${img.file}: fonts did not load`);
    await page.screenshot({ path: path.join(root, img.file), type: "jpeg", quality: 92 });
    await page.close();
    console.log(img.file);
  }
  await browser.close();
})();
