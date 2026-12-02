const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, open, until, markup } = require('./harness.cjs');

let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

// Records pastes the way Telegram's message box reads them.
function recordPastes() {
  window.pastes = [];
  document.addEventListener('paste', async (event) => {
    const files = [...(event.clipboardData?.files || [])];
    pastes.push({
      target: event.target.id || event.target.className,
      focused: document.activeElement === event.target,
      files: await Promise.all(files.map(async (f) => ({ name: f.name, type: f.type, text: await f.text() }))),
    });
  }, true);
}

const holdItem = async () => {
  await page.evaluate(() => ms().toolbar.render());
  await page.locator('media-saver-toolbar .forward').click();
  await until(page, () => Boolean(ms().forward.held));
};
const openChat = (html) => page.evaluate((html) => {
  document.querySelector('.media-viewer-whole, #MediaViewer')?.remove();
  document.body.insertAdjacentHTML('beforeend', html);
}, html);

test('WebK: holds the item, then pastes it into the chat that is open', async () => {
  page = await open(browser, { html: markup.kViewer('<video src="https://t.test/clip.mp4"></video>'), before: recordPastes });
  await page.evaluate(() => { server.files['https://t.test/clip.mp4'] = { type: 'video/mp4', body: 'movie' }; });
  await holdItem();
  assert.deepEqual(await page.locator('media-saver-panel .forward').evaluate((card) => [card.querySelector('.status-text').textContent, card.querySelector('.filename').textContent, card.querySelector('.file-meta').textContent]), ['Ready to send', 'clip.mp4', 'MP4 · 5 B']);
  assert.equal(await page.evaluate(() => downloads.length), 0);
  await openChat('<div class="chat-input"><div class="input-message-input" contenteditable="true"></div></div>');
  await page.locator('media-saver-panel .send').click();
  await until(page, () => pastes.length === 1);
  assert.deepEqual(await page.evaluate(() => pastes[0]), {
    target: 'input-message-input', focused: true, files: [{ name: 'clip.mp4', type: 'video/mp4', text: 'movie' }],
  });
  assert.equal(await page.locator('media-saver-panel .forward').isHidden(), true);
});

test('WebA: pastes into the focused message box', async () => {
  page = await open(browser, { flavor: 'a', html: markup.aViewer(), before: recordPastes });
  await page.evaluate(() => {
    server.files['https://t.test/photo.jpg'] = { type: 'image/jpeg', body: 'jpeg' };
    document.querySelector('.MediaViewerContent > div').append(fakeImage('https://t.test/photo.jpg', 1600));
  });
  await holdItem();
  await openChat('<div id="editable-message-text" contenteditable="true"></div>');
  await page.locator('media-saver-panel .send').click();
  await until(page, () => pastes.length === 1);
  assert.deepEqual(await page.evaluate(() => pastes[0]), {
    target: 'editable-message-text', focused: true, files: [{ name: 'photo.jpg', type: 'image/jpeg', text: 'jpeg' }],
  });
});

test('Send here explains what to do while the viewer is still open; Discard drops the file', async () => {
  page = await open(browser, { html: markup.kViewer('<video src="https://t.test/clip.mp4"></video>'), before: recordPastes });
  await page.evaluate(() => { server.files['https://t.test/clip.mp4'] = { type: 'video/mp4', body: 'movie' }; });
  await holdItem();
  await page.locator('media-saver-panel .send').click();
  assert.equal(await page.locator('media-saver-panel .forward .hint').textContent(), 'Close the viewer and open a chat first');
  assert.equal(await page.evaluate(() => pastes.length), 0);
  await page.locator('media-saver-panel .discard').click();
  assert.equal(await page.evaluate(() => ms().forward.held), null);
  assert.equal(await page.locator('media-saver-panel .forward').isHidden(), true);
});
