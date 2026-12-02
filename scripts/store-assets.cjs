// Renders the Chrome Web Store images from the real extension running on a
// neutral mock chat (no Telegram branding, no real photos):
//   store/assets/screenshot-1..5.jpg  1280x800  (JPEG: the store rejects alpha)
//   store/assets/promo-small.jpg      440x280
//   store/assets/promo-marquee.jpg    1400x560
//   store/assets/store-icon-128.png   96px artwork on a 128px transparent canvas
// Run: node scripts/store-assets.cjs   (CHROME_PATH may point at an installed Chrome)
const fs = require("node:fs");
const path = require("node:path");
const { launch, open } = require("../tests/harness.cjs");

const root = path.join(__dirname, "..");
const out = path.join(root, "store", "assets");
fs.mkdirSync(out, { recursive: true });
const logo = fs.readFileSync(path.join(root, "design", "logo.svg"), "utf8");

// Simple landscape art in a few palettes, used as the "photos".
const art = (a, b, c, d) => `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 400 250" preserveAspectRatio="xMidYMid slice">
  <rect width="400" height="250" fill="${a}"/><circle cx="300" cy="70" r="28" fill="${d}" opacity=".85"/>
  <path d="M0 150Q80 70 160 140T400 100V250H0Z" fill="${b}"/><path d="M0 195Q110 120 230 190T400 150V250H0Z" fill="${c}"/>
  <path d="M0 232L120 190L210 250H0Z" fill="${b}" opacity=".7"/></svg>`;
const ART = {
  dunes: art("#E9D9B8", "#C9A56E", "#8C6A43", "#FFF4DA"),
  lake: art("#CFE0E3", "#7FA6A8", "#3E6B6E", "#F7F1D8"),
  forest: art("#DCE5CF", "#8FA77C", "#4B6A45", "#F4EFD6"),
  dusk: art("#F2C9A8", "#B97F6A", "#5E4A55", "#FFE8C8"),
  snow: art("#E8EEF2", "#AFC0CC", "#6F8796", "#FFFFFF"),
};

const CHAT_CSS = `
  * { box-sizing: border-box; }
  body { margin: 0; height: 100vh; overflow: hidden; font: 14px/1.4 -apple-system, "Segoe UI", Roboto, sans-serif; color: #e9e9ea; background: #121416; }
  .app { display: grid; grid-template-columns: 300px 1fr; height: 100vh; }
  .side { background: #1b1e21; border-right: 1px solid #262a2e; padding: 14px 10px; }
  .search { height: 38px; border-radius: 19px; background: #26292d; margin: 0 6px 14px; }
  .chat { display: flex; gap: 12px; align-items: center; padding: 10px; border-radius: 10px; }
  .chat.on { background: #2b3a2f; }
  .av { width: 46px; height: 46px; border-radius: 50%; flex: none; display: grid; place-items: center; font-weight: 700; color: #fff; }
  .chat b { display: block; font-size: 14px; } .chat span { color: #8b9196; font-size: 13px; }
  .main { display: flex; flex-direction: column; min-width: 0; background: radial-gradient(circle at 70% 20%, #1c2320, #121416 60%); }
  .head { height: 60px; display: flex; align-items: center; gap: 12px; padding: 0 20px; background: #1b1e21; border-bottom: 1px solid #262a2e; }
  .head b { display: block; } .head span { color: #8b9196; font-size: 13px; }
  .msgs { flex: 1; overflow: hidden; padding: 22px 0 120px; display: flex; flex-direction: column; align-items: flex-start; gap: 14px; padding-left: 90px; }
  .Message { position: relative; width: 420px; background: #1f2326; border-radius: 16px; }
  .Message .media-inner { display: block; width: 100%; height: 250px; }
  .Message .media-inner img { width: 100%; height: 100%; object-fit: cover; display: block; border-radius: 16px 16px 0 0; }
  .Message p { margin: 8px 12px 10px; color: #d6d7d8; } .Message time { position: absolute; right: 10px; bottom: 8px; color: #8b9196; font-size: 12px; }
  .Message.small { width: 300px; } .Message.small .media-inner { height: 190px; }
  .check { position: absolute; left: -46px; top: 50%; width: 26px; height: 26px; margin-top: -13px; border-radius: 50%; border: 2px solid #6c7378; }
  .is-selected .check { border-color: #ADBF9D; background: #ADBF9D url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='m6 12 4 4 8-8' fill='none' stroke='%23263122' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E") center/16px no-repeat; }
  .composer { position: fixed; left: 340px; right: 40px; bottom: 18px; height: 54px; border-radius: 27px; background: #1f2326; display: flex; align-items: center; padding: 0 22px; color: #7c8287; }
  .MessageSelectToolbar { position: fixed; left: 340px; width: 700px; bottom: 18px; height: 58px; border-radius: 16px; background: #1f2326;
    display: flex; align-items: center; padding: 0 18px; gap: 12px; box-shadow: 0 6px 24px rgba(0,0,0,.35); }
  .MessageSelectToolbar-actions { margin-left: auto; display: flex; align-items: center; gap: 6px; color: #9aa0a5; }
  .caption { position: fixed; z-index: 1; max-width: 380px; padding: 22px 24px; border-radius: 18px; background: rgba(27, 32, 28, .94);
    border: 1px solid #3D483E; box-shadow: 0 12px 40px rgba(0,0,0,.4); }
  .caption h1 { margin: 0 0 8px; font-size: 26px; line-height: 1.2; color: #F0EFE7; letter-spacing: -.01em; }
  .caption p { margin: 0; font-size: 15px; color: #A6B2A3; }
  .cursor { position: fixed; z-index: 2147483647; width: 26px; height: 26px; pointer-events: none; }`;

const avatar = (letter, color) => `<div class="av" style="background:${color}">${letter}</div>`;
const sidebar = `<aside class="side"><div class="search"></div>
  <div class="chat on">${avatar("T", "#5E7A5A")}<div><b>Travel 2026</b><span>Mira: the lake at dawn</span></div></div>
  <div class="chat">${avatar("P", "#8A6A4B")}<div><b>Photo Club</b><span>New weekly theme</span></div></div>
  <div class="chat">${avatar("D", "#556F7A")}<div><b>Design Team</b><span>Final mockups attached</span></div></div>
  <div class="chat">${avatar("F", "#7A5566")}<div><b>Family</b><span>Video from Sunday</span></div></div></aside>`;
const message = (id, label, text, time, extra = "") =>
  `<div class="Message ${extra}" id="message-${id}" data-message-id="${id}"><span class="check"></span>
   <div class="media-inner interactive" data-art="${label}"><img class="full-media"></div><p>${text}</p><time>${time}</time></div>`;
const caption = (title, body, css) => `<div class="caption" style="${css}"><h1>${title}</h1><p>${body}</p></div>`;
const cursor = (x, y) => `<svg class="cursor" style="left:${x}px;top:${y}px" viewBox="0 0 24 24"><path d="M4 2l15 11-7 1-3 7z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>`;

// In the page: give every [data-art] its photo (blob URL, so the extension
// treats it as real media), and helpers to seed the download manager.
function prepare(artMap) {
  const urlFor = {};
  for (const [name, svg] of Object.entries(artMap)) {
    urlFor[name] = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  }
  document.querySelectorAll("[data-art]").forEach((box) => { box.querySelector("img").src = urlFor[box.dataset.art]; });
  window.artUrl = urlFor;
  window.seedJob = async (name, kind, body, target = { type: "browser" }) => {
    const url = `https://t.test/${name}`;
    server.files[url] = { type: kind === "video" ? "video/mp4" : "image/jpeg", body: "x".repeat(body) };
    const job = ms().jobs.add(url, kind, target);
    await job.done;
    return job;
  };
  window.runningJob = async (name, received, total) => {
    const url = `https://t.test/${name}`;
    server.override = (u) => (u === url ? new Promise(() => {}) : null);
    const job = ms().jobs.add(url, "video", { type: "browser" });
    await new Promise((r) => setTimeout(r, 60));
    Object.assign(job, { state: "running", received, total, startedAt: performance.now() - 9000 });
    return job;
  };
}

const MB = 1048576;
const scenes = [
  {
    file: "screenshot-1.jpg",
    html: `<style>${CHAT_CSS}
      #MediaViewer { position: fixed; inset: 0; background: rgba(8, 9, 10, .96); }
      .media-viewer-head { position: absolute; top: 0; left: 0; right: 0; height: 64px; display: flex; align-items: center; padding: 0 18px; gap: 12px; }
      .media-viewer-head b { display: block; } .media-viewer-head span { color: #9aa0a5; font-size: 13px; }
      .MediaViewerActions { margin-left: auto; display: flex; align-items: center; gap: 4px; }
      .MediaViewerActions i { width: 40px; height: 40px; display: grid; place-items: center; color: #d9dadb; font-style: normal; font-size: 22px; }
      .MediaViewerSlide--active { position: absolute; inset: 80px 120px 70px; display: grid; place-items: center; }
      .MediaViewerContent img { max-width: 100%; max-height: 640px; border-radius: 6px; display: block; }</style>
      <div id="MediaViewer"><div class="media-viewer-head">${avatar("M", "#5E7A5A")}<div><b>Mira</b><span>Today at 06:12</span></div>
        <div class="MediaViewerActions"><i>−</i><i>+</i><i>×</i></div></div>
        <div class="MediaViewerSlide MediaViewerSlide--active"><div class="MediaViewerContent"><div data-art="lake"><img></div></div></div></div>
      ${caption("Save at full quality", "Save, save everything from here, or send as a copy, right next to the viewer's own buttons.", "left:40px;bottom:40px")}`,
    run: async (page) => {
      await page.evaluate(async () => { await seedJob("lake-at-dawn.jpg", "image", 2.4 * 1048576); ms().toolbar.render(); });
      await page.locator("media-saver-panel .toggle").click();
    },
  },
  {
    file: "screenshot-2.jpg",
    html: `<style>${CHAT_CSS}</style><div class="app">${sidebar}<main class="main">
      <div class="head">${avatar("T", "#5E7A5A")}<div><b>Travel 2026</b><span>1,284 members</span></div></div>
      <div class="msgs">${message(1, "dunes", "Day three in the desert.", "18:40")}${message(2, "forest", "Trail to the falls.", "18:52", "small")}</div>
      <div class="composer">Message</div></main></div>
      ${caption("Hover to save", "Rest on any photo or video in a chat and save it, or forward it as a copy, without opening it.", "right:40px;top:110px")}
      ${cursor(400, 260)}`,
    run: async (page) => { await page.hover("#message-1 .media-inner", { position: { x: 300, y: 150 } }); },
  },
  {
    file: "screenshot-3.jpg",
    html: `<style>${CHAT_CSS}</style><div class="app">${sidebar}<main class="main">
      <div class="head">${avatar("P", "#8A6A4B")}<div><b>Photo Club</b><span>3,910 members</span></div></div>
      <div class="msgs">${message(11, "dusk", "Golden hour entries.", "20:05", "small is-in-selection-mode is-selected")}
        ${message(12, "snow", "Winter set.", "20:11", "small is-in-selection-mode is-selected")}
        ${message(13, "lake", "", "20:14", "small is-in-selection-mode")}</div>
      <div class="MessageSelectToolbar"><span>2 messages selected</span><div class="MessageSelectToolbar-actions"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/></svg></div></div>
      </main></div>
      ${caption("Select many, save once", "Pick a folder once. Every selected photo and video lands in it, in chat order, at full quality.", "right:40px;top:110px")}`,
    run: async (page) => {
      await page.evaluate(async () => {
        await seedJob("0001 - golden-hour.jpg", "image", 3.1 * 1048576);
        await runningJob("0002 - winter-set.mp4", 41 * 1048576, 58 * 1048576);
        ms().selectbar.render(); ms().panel.render();
      });
    },
  },
  {
    file: "screenshot-4.jpg",
    html: `<style>${CHAT_CSS}</style><div class="app">${sidebar}<main class="main">
      <div class="head">${avatar("F", "#7A5566")}<div><b>Family</b><span>6 members</span></div></div>
      <div class="msgs"><div class="Message small" style="background:#2b3a2f;padding:12px 14px;width:auto"><p style="margin:0">Can you send the trip photos?</p></div></div>
      <div class="composer">Message</div></main></div>
      ${caption("Forward as a copy", "Collect photos from any chat, open another, and send them together. Telegram's own send dialog takes it from there.", "left:340px;top:200px")}`,
    run: async (page) => {
      await page.evaluate(async () => {
        for (const [name, size] of [["dunes.jpg", 2.1], ["lake.jpg", 1.8], ["forest.jpg", 2.6]]) {
          await seedJob(name, "image", size * 1048576, ms().forward.target());
        }
        await seedJob("trail.mp4", "video", 14 * 1048576);
        ms().panel.render();
      });
    },
  },
  {
    file: "screenshot-5.jpg",
    light: true,
    html: `<style>${CHAT_CSS}
      body { background: #E8E7DE; color: #29362A; }
      .promo { position: fixed; left: 80px; top: 120px; width: 600px; }
      .promo .mark svg { width: 88px; height: 88px; border-radius: 22px; }
      .promo h1 { margin: 26px 0 12px; font-size: 44px; line-height: 1.1; letter-spacing: -.02em; }
      .promo p { margin: 0 0 28px; font-size: 19px; color: #5E6C5A; }
      .facts { display: grid; gap: 12px; }
      .facts div { display: flex; gap: 12px; align-items: center; font-size: 18px; font-weight: 600; }
      .facts i { width: 34px; height: 34px; border-radius: 10px; background: #536D4C; display: grid; place-items: center; color: #fff; font-style: normal; font-size: 15px; font-weight: 700; }</style>
      <div class="promo"><div class="mark">${logo}</div><h1>Private by design</h1>
        <p>Light and dark themes that follow Telegram, in five languages.</p>
        <div class="facts"><div><i>0</i>No browser permissions</div><div><i>✓</i>No data collected, no trackers</div>
        <div><i>↓</i>Saves straight to your disk</div><div><i>&lt;/&gt;</i>Open source, verifiable builds</div></div></div>`,
    run: async (page) => {
      await page.evaluate(async () => {
        await seedJob("ready.jpg", "image", 1.9 * 1048576, ms().forward.target());
        await seedJob("summit.jpg", "image", 3.4 * 1048576);
        await runningJob("ridge-walk.mp4", 22 * 1048576, 36 * 1048576);
        ms().panel.render();
      });
    },
  },
];

(async () => {
  const browser = await launch();
  for (const scene of scenes) {
    const page = await open(browser, {
      flavor: "a", html: scene.html, viewport: { width: 1280, height: 800 },
      before: scene.light ? () => document.documentElement.classList.add("theme-light") : () => document.documentElement.classList.add("theme-dark"),
      config: { collapseAfterMs: 600000, clearAfterMs: 600000 },
    });
    await page.evaluate(prepare, ART);
    await scene.run(page);
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(out, scene.file), type: "jpeg", quality: 92 });
    await page.close();
    console.log(`store/assets/${scene.file}`);
  }

  const tile = async (file, width, height, html) => {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.setContent(`<style>*{box-sizing:border-box}body{margin:0;width:${width}px;height:${height}px;overflow:hidden;
      font-family:-apple-system,"Segoe UI",Roboto,sans-serif;background:radial-gradient(circle at 80% 10%,#2C3A2D,#1B201C 65%);color:#F0EFE7}</style>${html}`);
    await page.screenshot({ path: path.join(out, file), type: "jpeg", quality: 94 });
    await page.close();
    console.log(`store/assets/${file}`);
  };
  await tile("promo-small.jpg", 440, 280, `<div style="padding:36px 34px;display:flex;flex-direction:column;height:100%">
    <div style="width:64px;height:64px">${logo.replace("<svg ", '<svg width="64" height="64" ')}</div>
    <div style="margin-top:auto;font-size:30px;font-weight:700;letter-spacing:-.01em">Media Saver</div>
    <div style="margin-top:6px;font-size:16px;color:#ADBF9D">Save Telegram Web media at full quality</div></div>`);
  await tile("promo-marquee.jpg", 1400, 560, `<div style="display:flex;align-items:center;gap:56px;height:100%;padding:0 110px">
    <div style="width:220px;height:220px;flex:none">${logo.replace("<svg ", '<svg width="220" height="220" ')}</div>
    <div><div style="font-size:64px;font-weight:700;letter-spacing:-.02em">Media Saver</div>
    <div style="margin-top:10px;font-size:28px;color:#ADBF9D">Save. Organize. Share.</div>
    <div style="margin-top:34px;display:flex;gap:12px;flex-wrap:wrap;font-size:19px;color:#C8D1C2">
      ${["Full quality", "Hover to save", "Multi-select", "Send as copy", "Zero permissions"].map((f) =>
        `<span style="padding:9px 16px;border:1px solid #3D483E;border-radius:999px;background:#252C27">${f}</span>`).join("")}</div></div></div>`);

  const page = await browser.newPage({ viewport: { width: 128, height: 128 } });
  await page.setContent(`<style>html,body{margin:0;background:transparent}div{padding:16px}svg{display:block;width:96px;height:96px}</style><div>${logo}</div>`);
  await page.screenshot({ path: path.join(out, "store-icon-128.png"), omitBackground: true });
  console.log("store/assets/store-icon-128.png");
  await browser.close();
})();
