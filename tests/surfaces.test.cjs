const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, open, until, markup } = require('./harness.cjs');

let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

const toolbar = (sel = '') => page.locator(`media-saver-toolbar ${sel}`.trim());
const render = () => page.evaluate(() => ms().toolbar.render());

test('the toolbar appears only while a viewer is open', async () => {
  page = await open(browser);
  await render();
  assert.equal(await toolbar().isHidden(), true);
  await page.evaluate((html) => document.body.insertAdjacentHTML('beforeend', html), markup.kViewer('<video src="https://t.test/v.mp4"></video>'));
  await until(page, () => document.querySelector('media-saver-toolbar')?.hidden === false);
  assert.equal(await toolbar('.save').getAttribute('aria-label'), 'Save');
  await page.evaluate(() => document.querySelector('.media-viewer-whole').remove());
  await until(page, () => document.querySelector('media-saver-toolbar')?.hidden === true);
});

test('WebK viewer: Save sends a photo to Downloads', async () => {
  page = await open(browser, { html: markup.kViewer() });
  await page.evaluate(() => {
    server.files['https://t.test/photo.jpg'] = { type: 'image/jpeg', body: 'jpeg' };
    document.querySelector('.media-viewer-aspecter').append(fakeImage('https://t.test/photo.jpg', 1600));
    document.querySelector('.media-viewer-aspecter img').className = 'thumbnail';
  });
  await render();
  await toolbar('.save').click();
  await until(page, () => downloads.length === 1);
  assert.deepEqual(await page.evaluate(async () => [downloads[0].name, await downloadedText(0)]), ['photo.jpg', 'jpeg']);
});

test('WebK viewer: Save writes a video to the file picked in Save As', async () => {
  page = await open(browser, {
    html: markup.kViewer('<video src="https://t.test/clip.mp4"></video>'),
    before: () => {
      window.folder = makeFolder();
      window.showSaveFilePicker = async ({ suggestedName }) => { window.suggested = suggestedName; return folder.getFileHandle('picked.mp4', { create: true }); };
    },
  });
  await page.evaluate(() => { server.files['https://t.test/clip.mp4'] = { type: 'video/mp4', body: 'movie' }; });
  await render();
  await toolbar('.save').click();
  await until(page, () => folder.files['picked.mp4'] === 'movie');
  assert.equal(await page.evaluate(() => suggested), 'clip.mp4');
  assert.equal(await page.evaluate(() => ms().jobs.list()[0].state), 'done');
});

test('Save As cancelled by the user starts nothing', async () => {
  page = await open(browser, {
    html: markup.kViewer('<video src="https://t.test/clip.mp4"></video>'),
    before: () => { window.showSaveFilePicker = async () => { throw new DOMException('no', 'AbortError'); }; },
  });
  await render();
  await toolbar('.save').click();
  await page.waitForTimeout(100);
  assert.deepEqual(await page.evaluate(() => [server.requests.length, ms().jobs.list().length, warnings]), [0, 0, []]);
});

test('WebA viewer: Save picks the slide that is showing', async () => {
  page = await open(browser, { flavor: 'a', html: markup.aViewer() + '<div class="MediaViewerSlide"><div class="MediaViewerContent"><div><img src="https://t.test/other.jpg"></div></div></div>' });
  await page.evaluate(() => {
    server.files['https://t.test/shown.jpg'] = { type: 'image/jpeg', body: 'x' };
    document.querySelector('.MediaViewerSlide--active .MediaViewerContent > div').append(fakeImage('https://t.test/shown.jpg', 900));
  });
  await render();
  await toolbar('.save').click();
  await until(page, () => downloads.length === 1);
  assert.equal(await page.evaluate(() => server.requests[0].url), 'https://t.test/shown.jpg');
});

test('stories: WebK uses the story media, WebA the media under the screen centre', async () => {
  page = await open(browser, { html: markup.kStory('<video class="media-video" src="https://t.test/story.mp4"></video>') });
  assert.deepEqual(await page.evaluate(() => { const s = ms().site.surface(); return [s.type, s.media.url, s.canBatch]; }),
    ['story', 'https://t.test/story.mp4', false]);
  await render();
  assert.equal(await toolbar('.all').isHidden(), true);
  await page.close();

  page = await open(browser, { flavor: 'a', html: markup.aStory() });
  const picked = await page.evaluate(() => {
    const root = document.getElementById('StoryViewer');
    const place = (el, css) => { el.style.cssText = `position:fixed;${css}`; root.append(el); };
    place(fakeImage('https://t.test/avatar.jpg', 80), 'left:10px;top:10px;width:40px;height:40px');
    place(fakeImage('https://t.test/preview.jpg', 300), 'left:300px;top:100px;width:400px;height:500px');
    place(fakeImage('https://t.test/full.jpg', 1080), 'left:300px;top:100px;width:400px;height:500px');
    return ms().site.surface().media.url;
  });
  assert.equal(picked, 'https://t.test/full.jpg');
});

test('WebK voice messages: the playing message from the pinned player', async () => {
  page = await open(browser, {
    html: '<div class="pinned-audio" data-mid="7" data-peer-id="42"></div><div data-peer-id="42"><div class="bubble"><audio-element data-mid="7"></audio-element></div></div>',
  });
  const media = await page.evaluate(() => {
    const audio = document.createElement('audio');
    audio.src = 'https://t.test/voice.ogg';
    document.querySelector('audio-element').audio = audio;
    const s = ms().site.surface();
    return [s.type, s.media.url, s.media.kind];
  });
  assert.deepEqual(media, ['voice', 'https://t.test/voice.ogg', 'audio']);
  await render();
  assert.equal(await toolbar('.forward').isHidden(), true);
});

test('Forward appears only once the full-size photo has loaded', async () => {
  page = await open(browser, { flavor: 'a', html: markup.aViewer() });
  const visible = await page.evaluate(() => {
    const box = document.querySelector('.MediaViewerContent > div');
    box.replaceChildren(fakeImage('https://t.test/p-preview.jpg', 640));
    ms().toolbar.render();
    const whilePreview = !document.querySelector('media-saver-toolbar').shadowRoot.querySelector('.forward').hidden;
    box.replaceChildren(fakeImage('https://t.test/p.jpg', 1600));
    ms().toolbar.render();
    const whenFull = !document.querySelector('media-saver-toolbar').shadowRoot.querySelector('.forward').hidden;
    return { whilePreview, whenFull };
  });
  assert.deepEqual(visible, { whilePreview: false, whenFull: true });
});

test('a small original counts as ready once it stops changing', async () => {
  page = await open(browser, { flavor: 'a', html: markup.aViewer(), config: { imageSettleMs: 150 } });
  await page.evaluate(() => {
    document.querySelector('.MediaViewerContent > div').replaceChildren(fakeImage('https://t.test/small.jpg', 500));
    ms().toolbar.render();
  });
  assert.equal(await toolbar('.forward').isHidden(), true);
  await page.waitForTimeout(200);
  await render();
  assert.equal(await toolbar('.forward').isHidden(), false);
});

test('toolbar clicks do not reach Telegram\'s own listeners', async () => {
  page = await open(browser, { html: markup.kViewer('<video src="https://t.test/v.mp4"></video>') });
  await page.evaluate(() => {
    window.seen = 0;
    document.addEventListener('pointerdown', () => { seen++; });
    window.showSaveFilePicker = async () => { throw new DOMException('no', 'AbortError'); };
  });
  await render();
  await toolbar('.save').click();
  assert.equal(await page.evaluate(() => seen), 0);
});

test('inside a modal <dialog> viewer, the bar and panel join the top layer and stay clickable', async () => {
  page = await open(browser, { flavor: 'a', html: '<dialog id="viewer-dialog"></dialog>' });
  await page.evaluate((html) => {
    const dialog = document.getElementById('viewer-dialog');
    dialog.innerHTML = html;
    dialog.showModal();
    server.files['https://t.test/photo.jpg'] = { type: 'image/jpeg', body: 'jpeg' };
    dialog.querySelector('.MediaViewerContent > div').append(fakeImage('https://t.test/photo.jpg', 1600));
    ms().toolbar.render();
  }, markup.aViewer());
  const bar = await page.evaluate(() => {
    const host = document.querySelector('media-saver-toolbar');
    return { inDialog: host.parentElement.id, onTop: host.matches(':popover-open') };
  });
  assert.deepEqual(bar, { inDialog: 'viewer-dialog', onTop: true });
  // Playwright refuses to click inert or covered elements, so this proves both.
  await page.locator('media-saver-toolbar .save').click({ timeout: 3000 });
  await until(page, () => downloads.length === 1);
  const panel = await page.evaluate(() => {
    const host = document.querySelector('media-saver-panel');
    return { inDialog: host.parentElement.id, onTop: host.matches(':popover-open') };
  });
  assert.deepEqual(panel, { inDialog: 'viewer-dialog', onTop: true });
  await page.locator('media-saver-panel [data-do="remove"]').click({ timeout: 3000 });
  await page.evaluate(() => { document.getElementById('viewer-dialog').close(); document.getElementById('viewer-dialog').remove(); ms().toolbar.render(); ms().panel.render(); });
  assert.equal(await page.evaluate(() => document.querySelector('media-saver-toolbar').parentElement === document.documentElement), true);
});

test('docks into Telegram\'s own viewer toolbar, next to its buttons, on WebA and WebK', async () => {
  const cases = [
    ['a', '<div id="MediaViewer"><div class="media-viewer-head"><div class="MediaViewerActions"><button id="zoom">+</button><button id="close">x</button></div></div><div class="MediaViewerSlide MediaViewerSlide--active"><div class="MediaViewerContent"><div><div class="VideoPlayer"><video src="https://t.test/v.mp4"></video></div></div></div></div></div>'],
    ['k', '<div class="media-viewer-whole"><div class="media-viewer-topbar"><div class="media-viewer-buttons"><button id="zoom">+</button><button id="close">x</button></div></div><div class="media-viewer-movers"><div class="media-viewer-mover active"><div class="media-viewer-aspecter"><video src="https://t.test/v.mp4"></video></div></div></div></div>'],
  ];
  for (const [flavor, html] of cases) {
    page = await open(browser, { flavor, html, before: () => { window.showSaveFilePicker = async () => { throw new DOMException('no', 'AbortError'); }; } });
    await page.evaluate(() => ms().toolbar.render());
    const docked = await page.evaluate(() => {
      const host = document.querySelector('media-saver-toolbar');
      return { mode: host.dataset.mode, first: host.parentElement.firstElementChild === host, next: host.nextElementSibling.id,
        floating: host.matches(':popover-open'), position: getComputedStyle(host).position };
    });
    assert.deepEqual(docked, { mode: 'docked', first: true, next: 'zoom', floating: false, position: 'relative' }, flavor);
    await page.locator('media-saver-toolbar .save').click({ timeout: 3000 });
    // Telegram re-rendering its toolbar drops our node; the next refresh puts it back.
    await page.evaluate(() => { const bar = document.querySelector('media-saver-toolbar'); bar.remove(); ms().toolbar.render(); });
    assert.equal(await page.evaluate(() => document.querySelector('media-saver-toolbar').parentElement.firstElementChild.tagName), 'MEDIA-SAVER-TOOLBAR');
    await page.close();
  }
});

test('a closed viewer <dialog> left in the page shows no buttons', async () => {
  page = await open(browser, { flavor: 'a', html: '<dialog id="MediaViewer"><div class="MediaViewerSlide MediaViewerSlide--active"><div class="MediaViewerContent"><div><div class="VideoPlayer"><video src="https://t.test/v.mp4"></video></div></div></div></div></dialog>' });
  await page.evaluate(() => ms().toolbar.render());
  assert.equal(await page.evaluate(() => [ms().site.surface(), document.querySelector('media-saver-toolbar').hidden].join()), ',true');
});

test('page CSS aimed at the viewer cannot move, fade or hide the widgets', async () => {
  page = await open(browser, {
    flavor: 'a',
    html: '<style>#MediaViewer > * { position: static; opacity: .1; transform: scale(0); visibility: hidden; display: none; }</style><dialog id="MediaViewer" style="position:fixed;inset:0;width:100vw;height:100vh;max-width:none;max-height:none;margin:0;background:rgba(0,0,0,.9)"><div class="MediaViewerSlide MediaViewerSlide--active"><div class="MediaViewerContent"><div><div class="VideoPlayer"><video src="https://t.test/v.mp4"></video></div></div></div></div></dialog>',
  });
  const result = await page.evaluate(() => {
    document.getElementById('MediaViewer').showModal();
    ms().toolbar.render();
    const host = document.querySelector('media-saver-toolbar');
    const style = getComputedStyle(host);
    const box = host.getBoundingClientRect();
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    return { position: style.position, opacity: style.opacity, visibility: style.visibility, top: Math.round(box.top), onTop: hit === host };
  });
  assert.deepEqual(result, { position: 'fixed', opacity: '1', visibility: 'visible', top: 64, onTop: true });
  await page.evaluate(() => { window.showSaveFilePicker = async () => { window.picked = true; throw new DOMException('no', 'AbortError'); }; });
  await page.locator('media-saver-toolbar .save').click({ timeout: 3000 });
  assert.equal(await page.evaluate(() => window.picked), true);
});
