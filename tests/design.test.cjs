const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, open, until } = require('./harness.cjs');

let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

const themes = (page) => page.evaluate(() => ['media-saver-panel', 'media-saver-toolbar'].map((tag) => document.querySelector(tag).dataset.msTheme));

test('widgets follow Telegram\'s theme: A\'s theme-dark/theme-light, K\'s night class, and live switches', async () => {
  page = await open(browser, { flavor: 'a', before: () => document.documentElement.classList.add('theme-light') });
  assert.deepEqual(await themes(page), ['light', 'light']);
  await page.evaluate(() => { document.documentElement.classList.replace('theme-light', 'theme-dark'); });
  await until(page, () => document.querySelector('media-saver-panel').dataset.msTheme === 'dark');
  await page.close();

  page = await open(browser, { flavor: 'k', before: () => document.documentElement.classList.add('night') });
  assert.deepEqual(await themes(page), ['dark', 'dark']);
  await page.evaluate(() => document.documentElement.classList.remove('night'));
  await until(page, () => document.querySelector('media-saver-toolbar').dataset.msTheme === 'light');
});

test('without a Telegram theme class, A falls back to the system setting', async () => {
  page = await open(browser, { flavor: 'a' });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.evaluate(() => ms().applyTheme());
  assert.deepEqual(await themes(page), ['light', 'light']);
  await page.emulateMedia({ colorScheme: 'dark' });
  await until(page, () => document.querySelector('media-saver-panel').dataset.msTheme === 'dark');
});

// WCAG relative luminance contrast between two #rrggbb colours.
const contrast = (a, b) => {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

test('text and button colours meet WCAG AA contrast in both themes', async () => {
  page = await open(browser, { flavor: 'a' });
  for (const theme of ['dark', 'light']) {
    const tokens = await page.evaluate((theme) => {
      const host = document.querySelector('media-saver-panel');
      host.dataset.msTheme = theme;
      const style = getComputedStyle(host);
      const get = (name) => style.getPropertyValue(name).trim();
      return Object.fromEntries(['--ms-text', '--ms-text-secondary', '--ms-surface', '--ms-surface-hover', '--ms-primary',
        '--ms-primary-foreground', '--ms-error'].map((name) => [name, get(name)]));
    }, theme);
    const pairs = [
      ['--ms-text', '--ms-surface'], ['--ms-text', '--ms-surface-hover'], ['--ms-text-secondary', '--ms-surface'],
      ['--ms-text-secondary', '--ms-surface-hover'], ['--ms-primary-foreground', '--ms-primary'], ['--ms-error', '--ms-surface'],
      ['--ms-primary', '--ms-surface'],
    ];
    for (const [fg, bg] of pairs) {
      const ratio = contrast(tokens[fg], tokens[bg]);
      assert.ok(ratio >= 4.5, `${theme}: ${fg} on ${bg} is ${ratio.toFixed(2)}:1`);
    }
  }
});

const launcher = (page) => page.evaluate(() => {
  const pill = document.querySelector('media-saver-panel').shadowRoot.querySelector('.pill');
  return { state: pill.dataset.state, label: pill.getAttribute('aria-label'), badge: pill.querySelector('.badge').textContent };
});

test('the launcher shows distinct states, and "!" is never used', async () => {
  page = await open(browser);
  await page.evaluate(async () => {
    server.files['https://t.test/a.jpg'] = { type: 'image/jpeg', body: 'a' };
    await ms().jobs.add('https://t.test/a.jpg', 'image', { type: 'browser' }).done;
    ms().panel.render();
  });
  await page.locator('media-saver-panel .toggle').click();
  assert.deepEqual(await launcher(page), { state: 'done', label: 'Media Saver: all done', badge: '' });

  await page.evaluate(async () => {
    server.files['https://t.test/b.jpg'] = { type: 'image/jpeg', body: 'b' };
    await ms().jobs.add('https://t.test/b.jpg', 'image', ms().forward.target()).done;
    ms().panel.render();
  });
  assert.deepEqual(await launcher(page), { state: 'held', label: 'Media Saver: 1 ready to send', badge: '' });

  await page.evaluate(async () => {
    await ms().jobs.add('https://t.test/missing.jpg', 'image', { type: 'browser' }).done;
    ms().panel.render();
  });
  assert.deepEqual(await launcher(page), { state: 'failed', label: 'Media Saver: a download failed', badge: '' });

  await page.evaluate(() => {
    window.release = null;
    server.override = () => new Promise((resolve) => { window.release = resolve; });
    ms().jobs.add('https://t.test/slow.mp4', 'video', { type: 'browser' });
  });
  await until(page, () => typeof window.release === 'function');
  await page.evaluate(() => ms().panel.render());
  assert.deepEqual(await launcher(page), { state: 'active', label: 'Media Saver: 1 active', badge: '1' });
});

test('queue rows carry a file-type icon and only the actions that apply', async () => {
  page = await open(browser);
  await page.evaluate(async () => {
    server.files['https://t.test/clip.mp4'] = { type: 'video/mp4', body: 'v' };
    await ms().jobs.add('https://t.test/clip.mp4', 'video', { type: 'browser' }).done;
    await ms().jobs.add('https://t.test/missing.jpg', 'image', { type: 'browser' }).done;
    ms().panel.render();
  });
  const rows = await page.evaluate(() => [...document.querySelector('media-saver-panel').shadowRoot.querySelectorAll('li')].map((li) => ({
    icon: li.dataset.icon, state: li.querySelector('.state').textContent,
    actions: [...li.querySelectorAll('.row-actions button')].filter((b) => !b.hidden).map((b) => b.dataset.do),
    removeLabel: li.querySelector('[data-do="remove"]').getAttribute('aria-label'),
  })));
  assert.deepEqual(rows, [
    { icon: 'alert', state: 'Failed', actions: ['retry', 'remove'], removeLabel: 'Remove from list: missing.jpg' },
    { icon: 'video', state: 'In Downloads', actions: ['remove'], removeLabel: 'Remove from list: clip.mp4' },
  ]);
  assert.equal(await page.locator('media-saver-panel .clear').getAttribute('title'), 'Removes finished entries from this list. Saved files stay where they are.');
});

test('file counts use the singular for one file', async () => {
  page = await open(browser);
  await page.evaluate(async () => {
    server.files['https://t.test/a.jpg'] = { type: 'image/jpeg', body: 'a' };
    await ms().jobs.add('https://t.test/a.jpg', 'image', { type: 'browser' }).done;
    ms().panel.render();
  });
  assert.equal(await page.locator('media-saver-panel .queue-count').textContent(), '1 file');
  await page.evaluate(async () => {
    server.files['https://t.test/b.jpg'] = { type: 'image/jpeg', body: 'b' };
    await ms().jobs.add('https://t.test/b.jpg', 'image', { type: 'browser' }).done;
    ms().panel.render();
  });
  assert.equal(await page.locator('media-saver-panel .queue-count').textContent(), '2 files');
});
