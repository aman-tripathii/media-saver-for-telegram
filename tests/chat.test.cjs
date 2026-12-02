const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, open, until } = require('./harness.cjs');

let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

const box = 'style="display:block;width:220px;height:160px"';

// ---- A fake WebA chat that behaves like Telegram's (per its source) ----
const chatA = `
  <div class="MessageSelectToolbar"><div class="MessageSelectToolbar-actions"><button id="tg-delete">Delete</button></div></div>
  <div class="messages">
    <div class="Message" id="message-11" data-message-id="11"><div class="media-inner interactive" ${box}><img class="full-media" src="https://t.test/thumb11.jpg"></div></div>
    <div class="Message is-album" id="message-12" data-message-id="12"><div class="Album">
      <div class="album-item-select-wrapper"><div class="media-inner interactive" id="album-media-message-12" ${box}><img class="full-media" src="https://t.test/thumb12.jpg"></div></div>
      <div class="album-item-select-wrapper"><div class="media-inner interactive" id="album-media-message-13" ${box}><img class="full-media" src="https://t.test/thumb13.jpg"></div></div>
    </div></div>
    <div class="Message" id="message-14" data-message-id="14"><div class="media-inner interactive" ${box}><video class="full-media"></video></div></div>
  </div>`;

function behaveLikeWebA() {
  window.clicks = {};
  const idOf = (media) => (/album-media-message-(\d+)/.exec(media.id) || [])[1] || media.closest('.Message').dataset.messageId;
  for (const id of ['11', '12', '13']) server.files[`https://t.test/full${id}.jpg`] = { type: 'image/jpeg', body: `photo ${id}` };
  server.files['https://t.test/full14.mp4'] = { type: 'video/mp4', body: 'video 14' };
  const selecting = () => !!document.querySelector('.Message.is-in-selection-mode');
  document.addEventListener('click', (event) => {
    const media = event.target.closest?.('.media-inner');
    if (!media) return;
    const id = idOf(media);
    clicks[id] = (clicks[id] || 0) + 1;
    if (selecting()) return; // selection mode: a click only toggles selection
    const full = media.querySelector('.full-media');
    if (!full.getAttribute('src')) { // not loaded: a click toggles loading
      media.loading = !media.loading;
      if (media.loading) setTimeout(() => { if (media.loading) full.setAttribute('src', `https://t.test/thumb${id}.mp4`); }, 150);
      return;
    }
    const dialog = document.createElement('dialog');
    dialog.id = 'MediaViewer';
    dialog.innerHTML = '<div class="media-viewer-head"><div class="MediaViewerActions"><button id="tg-close">x</button></div></div><div class="MediaViewerSlide MediaViewerSlide--active"><div class="MediaViewerContent"><div></div></div></div>';
    const slot = dialog.querySelector('.MediaViewerContent > div');
    if (id === '14') slot.innerHTML = '<div class="VideoPlayer"><video src="https://t.test/full14.mp4"></video></div>';
    else slot.append(fakeImage(`https://t.test/full${id}.jpg`, 1600));
    document.body.append(dialog);
    setTimeout(() => dialog.showModal(), 30);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const viewer = document.getElementById('MediaViewer');
    if (viewer) { viewer.close(); viewer.remove(); return; }
    document.querySelectorAll('.is-in-selection-mode, .is-selected').forEach((el) => el.classList.remove('is-in-selection-mode', 'is-selected'));
  });
}

function selectA(ids) {
  document.querySelectorAll('.Message').forEach((m) => m.classList.add('is-in-selection-mode'));
  for (const id of ids) {
    const album = document.getElementById(`album-media-message-${id}`);
    if (album) album.closest('.album-item-select-wrapper').classList.add('is-selected');
    else document.getElementById(`message-${id}`).classList.add('is-selected');
  }
}

const folderPicker = () => {
  window.folder = makeFolder();
  window.showDirectoryPicker = async () => folder;
};

test('WebA: Save selected docks into Telegram\'s selection toolbar and saves originals in chat order', async () => {
  page = await open(browser, { flavor: 'a', html: chatA, before: folderPicker });
  await page.evaluate(behaveLikeWebA);
  await page.evaluate(selectA, ['13', '11']);
  await page.evaluate(() => ms().selectbar.render());
  const docked = await page.evaluate(() => {
    const host = document.querySelector('media-saver-selectbar');
    return { slot: host.parentElement.className, next: host.nextElementSibling?.id, label: host.shadowRoot.querySelector('.save .label').textContent };
  });
  assert.deepEqual(docked, { slot: 'MessageSelectToolbar-actions', next: 'tg-delete', label: 'Save selected (2)' });
  await page.locator('media-saver-selectbar .save').click();
  await until(page, () => ms().batch.state?.phase === 'finished' && ms().jobs.list().every((j) => j.finished));
  const result = await page.evaluate(() => ({
    files: folder.files, selecting: !!document.querySelector('.is-in-selection-mode'),
    viewerOpen: !!document.getElementById('MediaViewer'), status: document.querySelector('media-saver-panel').shadowRoot.querySelector('.batch span').textContent,
  }));
  assert.deepEqual(result, {
    files: { '0001 - full11.jpg': 'photo 11', '0002 - full13.jpg': 'photo 13' },
    selecting: false, viewerOpen: false, status: 'Saved 2 of 2 selected',
  });
});

test('WebA: an unloaded video gets exactly one load click, then opens once loaded', async () => {
  page = await open(browser, { flavor: 'a', html: chatA, before: folderPicker });
  await page.evaluate(behaveLikeWebA);
  await page.evaluate(selectA, ['14']);
  await page.evaluate(() => ms().selectbar.render());
  await page.locator('media-saver-selectbar .save').click();
  await until(page, () => ms().batch.state?.phase === 'finished' && ms().jobs.list().every((j) => j.finished));
  assert.deepEqual(await page.evaluate(() => ({ files: folder.files, clicks: clicks['14'] })),
    { files: { '0001 - full14.mp4': 'video 14' }, clicks: 2 });
});

test('WebA: hovering a chat photo shows Save, which saves the original and closes the viewer', async () => {
  page = await open(browser, { flavor: 'a', html: chatA });
  await page.evaluate(behaveLikeWebA);
  await page.hover('#message-11 .media-inner');
  const placed = await page.evaluate(() => {
    const host = document.querySelector('media-saver-hover');
    const r = host.getBoundingClientRect();
    const m = document.querySelector('#message-11 .media-inner').getBoundingClientRect();
    return { hidden: host.hidden, insideTop: r.top >= m.top && r.top < m.top + 20, insideRight: r.right <= m.right && r.right > m.right - 20 };
  });
  assert.deepEqual(placed, { hidden: false, insideTop: true, insideRight: true });
  await page.locator('media-saver-hover .save').click();
  await until(page, () => downloads.length === 1 && !document.getElementById('MediaViewer'));
  assert.deepEqual(await page.evaluate(async () => [downloads[0].name, await downloadedText(0)]), ['full11.jpg', 'photo 11']);
});

test('WebA: hover Forward holds the album item it was over', async () => {
  page = await open(browser, { flavor: 'a', html: chatA });
  await page.evaluate(behaveLikeWebA);
  await page.hover('#album-media-message-13');
  await page.locator('media-saver-hover .forward').click();
  await until(page, () => Boolean(ms().forward.held));
  assert.equal(await page.evaluate(() => ms().forward.held[0].name), 'full13.jpg');
});

test('no hover buttons in selection mode; Save selected hides when nothing is selected', async () => {
  page = await open(browser, { flavor: 'a', html: chatA });
  await page.evaluate(behaveLikeWebA);
  await page.evaluate(selectA, []);
  await page.hover('#message-11 .media-inner');
  await page.evaluate(() => { ms().hover.render(); ms().selectbar.render(); });
  assert.deepEqual(await page.evaluate(() => [document.querySelector('media-saver-hover').hidden, document.querySelector('media-saver-selectbar').hidden]), [true, true]);
});

// ---- A fake WebK chat ----
const chatK = `
  <div class="selection-container"><button id="tg-forward">Forward</button></div>
  <div class="bubbles is-selecting">
    <div class="bubble" data-mid="21" data-peer-id="5"><div class="attachment media-container" ${box}><img class="media-photo" src="https://t.test/k-thumb21.jpg"></div></div>
    <div class="bubble is-album" data-mid="22" data-peer-id="5"><div class="album-item grouped-item" data-mid="22" ${box}><img class="media-photo" src="https://t.test/k-thumb22.jpg"></div><div class="album-item grouped-item" data-mid="23" ${box}><img class="media-photo" src="https://t.test/k-thumb23.jpg"></div></div>
    <div class="bubble" data-mid="24" data-peer-id="5"><div class="attachment media-container" ${box}><img class="media-photo" src="https://t.test/k-thumb24.jpg"><div class="preloader-container"></div></div></div>
  </div>`;

function behaveLikeWebK() {
  window.clicks = {};
  for (const id of ['21', '22', '23', '24']) server.files[`https://t.test/k-full${id}.jpg`] = { type: 'image/jpeg', body: `k photo ${id}` };
  document.addEventListener('click', (event) => {
    const media = event.target.closest?.('.album-item, .attachment.media-container');
    if (!media) return;
    const id = media.dataset.mid || media.closest('.bubble').dataset.mid;
    clicks[id] = (clicks[id] || 0) + 1;
    if (document.querySelector('.bubbles.is-selecting')) return;
    const preloader = media.querySelector('.preloader-container');
    if (preloader) { setTimeout(() => preloader.remove(), 150); return; } // a click starts the download
    document.body.insertAdjacentHTML('beforeend', '<div class="media-viewer-whole"><div class="media-viewer-topbar"><div class="media-viewer-buttons"></div></div><div class="media-viewer-movers"><div class="media-viewer-mover active"><div class="media-viewer-aspecter"></div></div></div></div>');
    const img = fakeImage(`https://t.test/k-full${id}.jpg`, 2000);
    img.className = 'thumbnail';
    document.querySelector('.media-viewer-aspecter').append(img);
  });
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const viewer = document.querySelector('.media-viewer-whole');
    if (viewer) { viewer.remove(); return; }
    document.querySelector('.bubbles').classList.remove('is-selecting');
    document.querySelectorAll('.is-selected').forEach((el) => el.classList.remove('is-selected'));
  });
}

test('WebK: Save selected saves selected bubbles and album items, waiting out a download spinner', async () => {
  page = await open(browser, { flavor: 'k', html: chatK, before: folderPicker });
  await page.evaluate(behaveLikeWebK);
  await page.evaluate(() => {
    document.querySelector('.bubble[data-mid="21"]').classList.add('is-selected');
    document.querySelector('.album-item[data-mid="23"]').classList.add('is-selected');
    document.querySelector('.bubble[data-mid="24"]').classList.add('is-selected');
    ms().selectbar.render();
  });
  assert.equal(await page.evaluate(() => document.querySelector('media-saver-selectbar').parentElement.className), 'selection-container');
  await page.locator('media-saver-selectbar .save').click();
  await until(page, () => ms().batch.state?.phase === 'finished' && ms().jobs.list().every((j) => j.finished));
  assert.deepEqual(await page.evaluate(() => ({ files: folder.files, clicks24: clicks['24'] })), {
    files: { '0001 - k-full21.jpg': 'k photo 21', '0002 - k-full23.jpg': 'k photo 23', '0003 - k-full24.jpg': 'k photo 24' },
    clicks24: 2,
  });
});

test('WebA: Forward selected holds every selected original in chat order and sends them in one paste', async () => {
  page = await open(browser, {
    flavor: 'a', html: chatA,
    before: () => {
      window.pastes = [];
      document.addEventListener('paste', (event) => pastes.push([...event.clipboardData.files].map((f) => f.name)), true);
    },
  });
  await page.evaluate(behaveLikeWebA);
  await page.evaluate(selectA, ['13', '11']);
  await page.evaluate(() => ms().selectbar.render());
  assert.equal(await page.locator('media-saver-selectbar .forward').getAttribute('aria-label'), 'Forward selected (2)');
  await page.locator('media-saver-selectbar .forward').click();
  await until(page, () => ms().forward.held?.length === 2 && ms().batch.state?.phase === 'finished');
  assert.deepEqual(await page.evaluate(() => ms().forward.held.map((f) => f.name)), ['full11.jpg', 'full13.jpg']);
  assert.deepEqual(await page.locator('media-saver-panel .forward').evaluate((card) => [card.querySelector('.filename').textContent, card.querySelector('.file-meta').textContent]), ['2 files', '16 B']);
  assert.equal(await page.evaluate(() => downloads.length), 0);
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div id="editable-message-text" contenteditable="true">x</div>'));
  await page.locator('media-saver-panel .send').click();
  await until(page, () => pastes.length === 1);
  assert.deepEqual(await page.evaluate(() => pastes[0]), ['full11.jpg', 'full13.jpg']);
});
