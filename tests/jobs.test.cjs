const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, open, until } = require('./harness.cjs');

let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

// Responses that stay open until the test releases them.
const holdResponses = () => {
  window.held = [];
  server.override = (url) => new Promise((resolve) => {
    held.push(() => resolve(new Response('abc', { status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-2/3' } })));
  });
};

test('runs two downloads at a time and starts the next when one finishes', async () => {
  page = await open(browser);
  await page.evaluate(holdResponses);
  await page.evaluate(() => {
    window.list = ['a', 'b', 'c'].map((n) => ms().jobs.add(`https://t.test/${n}.mp4`, 'video', { type: 'browser' }));
  });
  await until(page, () => held.length === 2);
  assert.deepEqual(await page.evaluate(() => list.map((j) => j.state)), ['running', 'running', 'waiting']);
  await page.evaluate(() => held[0]());
  await until(page, () => held.length === 3);
  await page.evaluate(async () => { held[1](); held[2](); await Promise.all(list.map((j) => j.done)); });
  assert.deepEqual(await page.evaluate(() => list.map((j) => j.state)), ['handed', 'handed', 'handed']);
});

test('cancel stops waiting and running jobs; retry starts a fresh job', async () => {
  page = await open(browser);
  await page.evaluate(holdResponses);
  await page.evaluate(() => {
    window.list = ['a', 'b', 'c'].map((n) => ms().jobs.add(`https://t.test/${n}.mp4`, 'video', { type: 'browser' }));
  });
  await until(page, () => held.length === 2);
  const states = await page.evaluate(async () => {
    ms().jobs.cancel(list[0].id);
    ms().jobs.cancel(list[2].id);
    await list[0].done;
    return list.map((j) => j.state);
  });
  assert.deepEqual(states, ['cancelled', 'running', 'cancelled']);
  const retried = await page.evaluate(async () => {
    server.override = null;
    server.files['https://t.test/a.mp4'] = { type: 'video/mp4', body: 'fresh' };
    const job = ms().jobs.retry(list[0].id);
    await job.done;
    return { state: job.state, gone: !ms().jobs.get(list[0].id), text: await downloadedText(0) };
  });
  assert.deepEqual(retried, { state: 'handed', gone: true, text: 'fresh' });
});

test('adding the same download twice returns the job already running', async () => {
  page = await open(browser);
  await page.evaluate(holdResponses);
  const same = await page.evaluate(() => {
    const a = ms().jobs.add('https://t.test/a.mp4', 'video', { type: 'browser' });
    const b = ms().jobs.add('https://t.test/a.mp4', 'video', { type: 'browser' });
    const c = ms().jobs.add('https://t.test/a.mp4', 'video', { type: 'memory' });
    return [a === b, a === c];
  });
  assert.deepEqual(same, [true, false]);
});

test('folder targets never overwrite and remove their file when a download fails', async () => {
  page = await open(browser);
  const result = await page.evaluate(async () => {
    const dir = makeFolder();
    dir.files['0001 - a.mp4'] = 'old';
    server.files['https://t.test/a.mp4'] = { type: 'video/mp4', body: 'new' };
    await ms().jobs.add('https://t.test/a.mp4', 'video', { type: 'folder', dir, prefix: '0001 - ' }).done;
    server.override = () => new Response('ab', { status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-4/5' } });
    const failed = await ms().jobs.add('https://t.test/b.mp4', 'video', { type: 'folder', dir, prefix: '0002 - ' }).done;
    return { files: dir.files, failed: failed.state };
  });
  assert.deepEqual(result, { files: { '0001 - a.mp4': 'old', '0001 - a (2).mp4': 'new' }, failed: 'failed' });
});

test('the panel lists jobs with state, size and actions, and clears finished ones', async () => {
  page = await open(browser);
  assert.equal(await page.locator('media-saver-panel .panel').isHidden(), true);
  await page.evaluate(async () => {
    server.files['https://t.test/a.jpg'] = { type: 'image/jpeg', body: 'abc' };
    await ms().jobs.add('https://t.test/a.jpg', 'image', { type: 'browser' }).done;
  });
  const row = page.locator('media-saver-panel li');
  await until(page, () => ms().jobs.list()[0].state === 'handed');
  await page.evaluate(() => ms().panel.render());
  assert.equal(await row.locator('.name').textContent(), 'a.jpg');
  assert.equal(await row.locator('.state').textContent(), 'In Downloads');
  assert.equal(await row.locator('.info').textContent(), '3 B / 3 B');
  assert.equal(await row.locator('[data-do="remove"]').isVisible(), true);
  await page.locator('media-saver-panel .clear').click();
  assert.equal(await page.locator('media-saver-panel .panel').isHidden(), true);
});

test('the panel floats above Telegram\'s bottom bars instead of covering them', async () => {
  for (const [flavor, bar] of [['a', 'middle-column-footer'], ['a', 'MessageSelectToolbar'], ['k', 'chat-input']]) {
    page = await open(browser, { flavor, html: `<div class="${bar}" style="position:fixed;left:300px;right:0;bottom:0;height:90px;background:#333"></div>` });
    await page.evaluate(async () => {
      server.files['https://t.test/a.jpg'] = { type: 'image/jpeg', body: 'a' };
      await ms().jobs.add('https://t.test/a.jpg', 'image', { type: 'browser' }).done;
      ms().panel.render();
    });
    const gap = await page.evaluate((cls) => {
      const panel = document.querySelector('media-saver-panel').getBoundingClientRect();
      return Math.round(document.querySelector(`.${cls}`).getBoundingClientRect().top - panel.bottom);
    }, bar);
    assert.equal(gap, 12, `${flavor} ${bar}`);
    await page.close();
  }
});

const finishOne = (page, url = 'https://t.test/a.jpg') => page.evaluate(async (url) => {
  server.files[url] = { type: 'image/jpeg', body: 'a' };
  await ms().jobs.add(url, 'image', { type: 'browser' }).done;
  ms().panel.render();
}, url);
const shown = (page) => page.evaluate(() => {
  const root = document.querySelector('media-saver-panel').shadowRoot;
  return { panel: !root.querySelector('.panel').hidden, pill: !root.querySelector('.pill').hidden };
});

test('Collapse shrinks the panel to a pill; the pill reopens it', async () => {
  page = await open(browser);
  await finishOne(page);
  await page.locator('media-saver-panel .toggle').click();
  assert.deepEqual(await shown(page), { panel: false, pill: true });
  assert.equal(await page.locator('media-saver-panel .pill').getAttribute('aria-label'), 'Media Saver: all done');
  await page.locator('media-saver-panel .pill').click();
  assert.deepEqual(await shown(page), { panel: true, pill: false });
});

test('after everything finishes, the panel collapses to a pill, then clears itself', async () => {
  page = await open(browser, { config: { collapseAfterMs: 150, clearAfterMs: 500 } });
  await finishOne(page);
  assert.deepEqual(await shown(page), { panel: true, pill: false });
  await until(page, () => !document.querySelector('media-saver-panel').shadowRoot.querySelector('.pill').hidden);
  await until(page, () => ms().jobs.list().length === 0);
  await page.evaluate(() => ms().panel.render());
  assert.deepEqual(await shown(page), { panel: false, pill: false });
});

test('the panel stays open for a failure, and reopens by itself when a file is ready to send', async () => {
  page = await open(browser, { config: { collapseAfterMs: 100, clearAfterMs: 300 } });
  await page.evaluate(async () => {
    await ms().jobs.add('https://t.test/missing.jpg', 'image', { type: 'browser' }).done;
    ms().panel.render();
  });
  await page.waitForTimeout(350);
  await page.evaluate(() => ms().panel.render());
  assert.deepEqual(await shown(page), { panel: true, pill: false });
  assert.equal(await page.evaluate(() => ms().jobs.list().length), 1);
});

test('a panel reopened from the pill stays open until new activity', async () => {
  page = await open(browser, { config: { collapseAfterMs: 100, clearAfterMs: 100000 } });
  await finishOne(page);
  await until(page, () => !document.querySelector('media-saver-panel').shadowRoot.querySelector('.pill').hidden);
  await page.locator('media-saver-panel .pill').click();
  await page.waitForTimeout(300);
  await page.evaluate(() => ms().panel.render());
  assert.deepEqual(await shown(page), { panel: true, pill: false });
});

test('files waiting to be sent are summed up in one notice, not listed as rows', async () => {
  page = await open(browser);
  await page.evaluate(async () => {
    const bodies = { a: 'x'.repeat(1000), b: 'y'.repeat(2000), c: 'z'.repeat(3000) };
    for (const [n, body] of Object.entries(bodies)) {
      server.files[`https://t.test/${n}.jpg`] = { type: 'image/jpeg', body };
      await ms().jobs.add(`https://t.test/${n}.jpg`, 'image', ms().forward.target()).done;
    }
    server.files['https://t.test/saved.jpg'] = { type: 'image/jpeg', body: 's' };
    await ms().jobs.add('https://t.test/saved.jpg', 'image', { type: 'browser' }).done;
    ms().panel.render();
  });
  const panel = page.locator('media-saver-panel');
  assert.equal(await panel.locator('.forward .filename').textContent(), '3 files');
  assert.equal(await panel.locator('.forward .file-meta').textContent(), '5.9 KB');
  assert.equal(await panel.locator('.forward .filename').getAttribute('title'), 'a.jpg\nb.jpg\nc.jpg');
  assert.deepEqual(await panel.locator('li .name').allTextContents(), ['saved.jpg']);
  await panel.locator('.discard').click();
  assert.equal(await page.evaluate(() => ms().jobs.list().filter((j) => j.state === 'held').length), 0);
  assert.deepEqual(await panel.locator('li .name').allTextContents(), ['saved.jpg']);
});

test('a long list fades at the edge that has more rows', async () => {
  page = await open(browser, { viewport: { width: 1000, height: 500 } });
  await page.evaluate(async () => {
    for (let i = 0; i < 12; i++) {
      server.files[`https://t.test/p${i}.jpg`] = { type: 'image/jpeg', body: 'p' };
      await ms().jobs.add(`https://t.test/p${i}.jpg`, 'image', { type: 'browser' }).done;
    }
    ms().panel.render();
  });
  const fades = () => page.evaluate(() => [...document.querySelector('media-saver-panel').shadowRoot.querySelector('ol').classList].sort());
  // The list really scrolls: it is shorter than its content and the last row is reachable.
  assert.equal(await page.evaluate(() => { const ol = document.querySelector('media-saver-panel').shadowRoot.querySelector('ol'); return ol.scrollHeight > ol.clientHeight; }), true);
  assert.deepEqual(await fades(), ['jobs', 'more-below']);
  await page.evaluate(() => { const ol = document.querySelector('media-saver-panel').shadowRoot.querySelector('ol'); ol.scrollTop = 60; ol.dispatchEvent(new Event('scroll')); });
  assert.deepEqual(await fades(), ['jobs', 'more-above', 'more-below']);
  await page.evaluate(() => { const ol = document.querySelector('media-saver-panel').shadowRoot.querySelector('ol'); ol.scrollTop = ol.scrollHeight; ol.dispatchEvent(new Event('scroll')); });
  assert.deepEqual(await fades(), ['jobs', 'more-above']);
});

const panelBox = (page) => page.evaluate(() => {
  const r = document.querySelector('media-saver-panel').getBoundingClientRect();
  return { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(innerWidth - r.right), bottom: Math.round(innerHeight - r.bottom) };
});
const dragFrom = async (page, selector, toX, toY) => {
  const box = await page.locator(selector).boundingBox();
  await page.mouse.move(box.x + 30, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(toX, toY, { steps: 8 });
  await page.mouse.up();
};

test('dragging the header snaps the panel to the nearest corner, which is remembered', async () => {
  page = await open(browser);
  await finishOne(page);
  assert.deepEqual(await panelBox(page).then(({ right, bottom }) => ({ right, bottom })), { right: 16, bottom: 16 });
  await dragFrom(page, 'media-saver-panel header strong', 150, 120);
  const box = await panelBox(page);
  assert.deepEqual({ left: box.left, top: box.top }, { left: 16, top: 72 });
  assert.equal(await page.evaluate(() => localStorage.getItem('media-saver:corner')), 'top-left');
  await dragFrom(page, 'media-saver-panel header strong', 900, 650);
  assert.deepEqual(await panelBox(page).then(({ right, bottom }) => ({ right, bottom })), { right: 16, bottom: 16 });
  assert.equal(await page.evaluate(() => localStorage.getItem('media-saver:corner')), null);
});

test('a saved corner applies on load, and bottom corners on the left also clear Telegram\'s bars', async () => {
  page = await open(browser, {
    html: '<div class="chat-input" style="position:fixed;left:0;width:500px;bottom:0;height:80px"></div>',
    before: () => localStorage.setItem('media-saver:corner', 'bottom-left'),
  });
  await finishOne(page);
  const box = await panelBox(page);
  assert.deepEqual({ left: box.left, bottom: box.bottom }, { left: 16, bottom: 92 });
});

test('the pill can be dragged without opening, and a plain click still opens it', async () => {
  page = await open(browser);
  await finishOne(page);
  await page.locator('media-saver-panel .toggle').click();
  await dragFrom(page, 'media-saver-panel .pill', 60, 600);
  assert.deepEqual(await shown(page), { panel: false, pill: true });
  assert.equal(await page.evaluate(() => localStorage.getItem('media-saver:corner')), 'bottom-left');
  await page.locator('media-saver-panel .pill').click();
  assert.deepEqual(await shown(page), { panel: true, pill: false });
  const box = await panelBox(page);
  assert.equal(box.left, 16);
});

test('the header\'s buttons and language menu still work and do not start a drag', async () => {
  page = await open(browser);
  await finishOne(page);
  await page.locator('media-saver-panel .settings-toggle').click();
  await page.locator('media-saver-panel select').selectOption('es');
  assert.equal(await page.evaluate(() => ms().i18n.lang), 'es');
  await page.locator('media-saver-panel .toggle').click();
  assert.deepEqual(await shown(page), { panel: false, pill: true });
  assert.equal(await page.evaluate(() => localStorage.getItem('media-saver:corner')), null);
});
