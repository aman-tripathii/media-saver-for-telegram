// Test harness: loads the extension's scripts, in manifest order, into a fake
// Telegram Web page backed by an in-page media server with real Range support.
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');

const EXT = path.join(__dirname, '..', 'extension');
const manifest = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8'));
const scripts = manifest.content_scripts[0].js.map((file) => fs.readFileSync(path.join(EXT, file), 'utf8'));

exports.launch = () => chromium.launch({
  headless: true,
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
});

// Fast timings so tests do not wait on real-world delays.
const TEST_CONFIG = {
  pollMs: 20, videoSettleMs: 60, imageSettleMs: 700, itemTimeoutMs: 3000, stallMs: 1500, refreshMs: 60000,
  collapseAfterMs: 60000, clearAfterMs: 120000,
};

exports.open = async (browser, { flavor = 'k', html = '', config = {}, before, locale = 'en-US', viewport = { width: 1000, height: 700 } } = {}) => {
  const page = await browser.newPage({ locale, viewport });
  await page.route('**/*', (route) => (route.request().isNavigationRequest()
    ? route.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><body>${html}</body>` })
    : route.abort()));
  await page.goto(`https://web.telegram.org/${flavor}/`);
  await page.evaluate(installFakes, { ...TEST_CONFIG, ...config });
  if (before) await page.evaluate(before);
  for (const content of scripts) await page.addScriptTag({ content });
  return page;
};

function installFakes(config) {
  window[Symbol.for('media-saver')] = { config };
  window.ms = () => window[Symbol.for('media-saver')];

  // Media server: server.files[url] = { type, body, noRange? }.
  window.server = { files: {}, requests: [], override: null };
  window.fetch = async (input, init = {}) => {
    const url = String(input);
    const range = init.headers?.Range;
    server.requests.push({ url, range });
    // Like real fetch, reject as soon as the request is aborted.
    const aborted = new Promise((_, reject) => {
      if (init.signal?.aborted) reject(init.signal.reason);
      init.signal?.addEventListener('abort', () => reject(init.signal.reason), { once: true });
    });
    const custom = server.override && await Promise.race([server.override(url, range, init), aborted]);
    if (custom) return custom;
    const file = server.files[url];
    if (!file) return new Response('missing', { status: 404 });
    const body = new TextEncoder().encode(file.body);
    const match = /^bytes=(\d+)-(\d+)$/.exec(range || '');
    if (!match || file.noRange) {
      return new Response(body, { status: 200, headers: { 'Content-Type': file.type, 'Content-Length': String(body.length) } });
    }
    const first = Number(match[1]);
    const last = Math.min(Number(match[2]), body.length - 1);
    return new Response(body.slice(first, last + 1), {
      status: 206,
      headers: { 'Content-Type': file.type, 'Content-Range': `bytes ${first}-${last}/${body.length}` },
    });
  };

  // Browser downloads: record instead of saving.
  window.downloads = [];
  window.blobs = {};
  const createObjectURL = URL.createObjectURL.bind(URL);
  URL.createObjectURL = (object) => { const url = createObjectURL(object); blobs[url] = object; return url; };
  HTMLAnchorElement.prototype.click = function click() {
    if (this.download) downloads.push({ name: this.download, href: this.href });
  };
  window.downloadedText = async (index) => blobs[downloads[index].href].text();

  window.warnings = [];
  console.warn = (...args) => warnings.push(args.map(String).join(' '));
  window.pageErrors = [];
  addEventListener('error', (event) => pageErrors.push(event.message));
  addEventListener('unhandledrejection', (event) => pageErrors.push(String(event.reason)));

  delete window.showSaveFilePicker;
  delete window.showDirectoryPicker;

  // A File System Access folder that keeps files in memory.
  window.makeFolder = () => {
    const files = {};
    return {
      files,
      async getFileHandle(name, options = {}) {
        if (!(name in files) && !options.create) throw new DOMException('not found', 'NotFoundError');
        files[name] ??= '';
        return {
          name,
          async createWritable() {
            const parts = [];
            return {
              async write(chunk) { parts.push(new TextDecoder().decode(chunk)); },
              async close() { files[name] = parts.join(''); },
              async abort() {},
            };
          },
        };
      },
      async removeEntry(name) { delete files[name]; },
    };
  };

  // An <img> whose load state and size are fixed, since the fake page loads nothing.
  window.fakeImage = (src, width, height = width) => {
    const img = document.createElement('img');
    img.src = src;
    Object.defineProperty(img, 'complete', { value: true });
    Object.defineProperty(img, 'naturalWidth', { value: width });
    Object.defineProperty(img, 'naturalHeight', { value: height });
    return img;
  };
}

// Waits until fn() (evaluated in the page) is truthy.
exports.until = (page, fn, arg) => page.waitForFunction(fn, arg, { timeout: 10000, polling: 20 });

// Markup for each Telegram surface.
exports.markup = {
  kViewer: (inner = '') => `<div class="media-viewer-whole"><div class="media-viewer-movers"><div class="media-viewer-switcher media-viewer-switcher-next hide"></div><div class="media-viewer-mover active"><div class="media-viewer-aspecter">${inner}</div></div></div></div>`,
  aViewer: (inner = '') => `<div id="MediaViewer"><div class="MediaViewerSlide MediaViewerSlide--active"><div class="MediaViewerContent"><div>${inner}</div></div></div></div>`,
  kStory: (inner = '') => `<div id="stories-viewer">${inner}</div>`,
  aStory: (inner = '') => `<div id="StoryViewer">${inner}</div>`,
};
