const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, open, until, markup } = require('./harness.cjs');

let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

// A WebK viewer over `urls`: Next shows the following video, and hides itself on the last.
function kGallery(urls) {
  window.shown = 0;
  const box = document.querySelector('.media-viewer-aspecter');
  const next = document.querySelector('.media-viewer-switcher-next');
  const show = () => {
    box.innerHTML = `<video src="${urls[shown]}"></video>`;
    next.classList.toggle('hide', shown >= urls.length - 1);
  };
  next.addEventListener('click', () => { shown++; show(); });
  for (const url of urls) server.files[url] = { type: 'video/mp4', body: url.split('/').pop() };
  show();
}

const batchText = () => page.locator('media-saver-panel .batch span').textContent();
const finished = () => until(page, () => ms().batch.state && ms().batch.state.phase !== 'running' && ms().jobs.list().every((j) => j.finished));

test('WebK: saves every item into the chosen folder, numbered in viewer order', async () => {
  page = await open(browser, {
    html: markup.kViewer(),
    before: () => { window.folder = makeFolder(); window.showDirectoryPicker = async () => { window.pickedFolders = (window.pickedFolders || 0) + 1; return folder; }; },
  });
  await page.evaluate(kGallery, ['https://t.test/a.mp4', 'https://t.test/b.mp4', 'https://t.test/c.mp4']);
  await page.evaluate(() => ms().toolbar.render());
  await page.locator('media-saver-toolbar .all').click();
  await finished();
  const result = await page.evaluate(() => ({ files: folder.files, pickedFolders, downloads: downloads.length }));
  assert.deepEqual(result, {
    files: { '0001 - a.mp4': 'a.mp4', '0002 - b.mp4': 'b.mp4', '0003 - c.mp4': 'c.mp4' },
    pickedFolders: 1,
    downloads: 0,
  });
  assert.equal(await batchText(), 'Saved everything: 3 items');
});

test('Stop ends a batch early, from the toolbar or the panel', async () => {
  for (const where of ['media-saver-toolbar .all', 'media-saver-panel .stop']) {
    page = await open(browser, { html: markup.kViewer(), before: () => { window.folder = makeFolder(); window.showDirectoryPicker = async () => folder; } });
    await page.evaluate(kGallery, Array.from({ length: 8 }, (_, i) => `https://t.test/v${i}.mp4`));
    await page.evaluate(() => ms().toolbar.render());
    await page.locator('media-saver-toolbar .all').click();
    await until(page, () => ms().batch.state?.count >= 1);
    await page.evaluate(() => ms().toolbar.render());
    await page.locator(where).click();
    await finished();
    const state = await page.evaluate(() => ({ phase: ms().batch.state.phase, count: ms().batch.state.count }));
    assert.equal(state.phase, 'stopped', where);
    assert.ok(state.count < 8, where);
    assert.match(await batchText(), /^Stopped after \d items$/);
    await page.close();
  }
});

test('closing the viewer ends the batch', async () => {
  page = await open(browser, { html: markup.kViewer(), before: () => { window.folder = makeFolder(); window.showDirectoryPicker = async () => folder; } });
  await page.evaluate(kGallery, Array.from({ length: 8 }, (_, i) => `https://t.test/v${i}.mp4`));
  await page.evaluate(() => ms().toolbar.render());
  await page.locator('media-saver-toolbar .all').click();
  await until(page, () => ms().batch.state?.count >= 1);
  await page.evaluate(() => document.querySelector('.media-viewer-whole').remove());
  await finished();
  assert.equal(await page.evaluate(() => ms().batch.state.phase), 'finished');
});

test('WebA: waits for the original photo, and falls back to Downloads without folder access', async () => {
  page = await open(browser, { flavor: 'a', html: markup.aViewer().replace('</div></div></div></div>', '</div></div></div><button class="navigation next"></button></div>') });
  await page.evaluate(() => {
    const box = document.querySelector('#MediaViewer .MediaViewerContent > div');
    const show = (src, width) => box.replaceChildren(fakeImage(src, width));
    for (const n of ['p1', 'p2']) server.files[`https://t.test/${n}.jpg`] = { type: 'image/jpeg', body: n };
    show('https://t.test/p1-preview.jpg', 640);
    setTimeout(() => show('https://t.test/p1.jpg', 1600), 300);
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowRight') return;
      show('https://t.test/p2.jpg', 2000);
      document.querySelector('.navigation.next').remove();
    });
    ms().toolbar.render();
  });
  await page.locator('media-saver-toolbar .all').click();
  await finished();
  const result = await page.evaluate(() => ({ urls: server.requests.map((r) => r.url), names: downloads.map((d) => d.name) }));
  assert.deepEqual(result.urls, ['https://t.test/p1.jpg', 'https://t.test/p2.jpg']);
  assert.deepEqual(result.names, ['0001 - p1.jpg', '0002 - p2.jpg']);
});

test('cancelling the folder picker starts nothing', async () => {
  page = await open(browser, { html: markup.kViewer(), before: () => { window.showDirectoryPicker = async () => { throw new DOMException('no', 'AbortError'); }; } });
  await page.evaluate(kGallery, ['https://t.test/a.mp4']);
  await page.evaluate(() => ms().toolbar.render());
  await page.locator('media-saver-toolbar .all').click();
  await page.waitForTimeout(100);
  assert.deepEqual(await page.evaluate(() => [ms().batch.state, server.requests.length]), [null, 0]);
});
