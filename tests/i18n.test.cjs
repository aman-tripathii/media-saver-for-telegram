const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, open } = require('./harness.cjs');

let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

test('every language has every string with the same placeholders', async () => {
  page = await open(browser);
  const problems = await page.evaluate(() => {
    const { strings } = ms().i18n;
    const placeholders = (text) => (text.match(/\{\w+\}/g) || []).sort().join();
    const out = [];
    for (const [lang, table] of Object.entries(strings)) {
      for (const [key, text] of Object.entries(strings.en)) {
        if (!(key in table)) out.push(`${lang}: missing ${key}`);
        else if (placeholders(table[key]) !== placeholders(text)) out.push(`${lang}: placeholders differ in ${key}`);
      }
      for (const key of Object.keys(table)) if (!(key in strings.en)) out.push(`${lang}: unknown ${key}`);
    }
    return out;
  });
  assert.deepEqual(problems, []);
});

test('follows the browser language, including Chinese variants and an English fallback', async () => {
  for (const [locale, expected] of [['hi-IN', 'hi'], ['es-MX', 'es'], ['zh-TW', 'zh-CN'], ['ru', 'ru'], ['ja-JP', 'en']]) {
    page = await open(browser, { locale });
    assert.equal(await page.evaluate(() => ms().i18n.lang), expected, locale);
    await page.close();
  }
});

test('a chosen language updates the panel at once and survives a reload', async () => {
  page = await open(browser);
  await page.evaluate(async () => {
    server.files['https://t.test/a.jpg'] = { type: 'image/jpeg', body: 'a' };
    await ms().jobs.add('https://t.test/a.jpg', 'image', { type: 'browser' }).done;
  });
  await page.locator('media-saver-panel .settings-toggle').click();
  await page.locator('media-saver-panel select').selectOption('hi');
  assert.equal(await page.locator('media-saver-panel li .state').textContent(), 'डाउनलोड में');
  assert.equal(await page.evaluate(() => localStorage.getItem('media-saver:language')), 'hi');
  await page.locator('media-saver-panel select').selectOption('auto');
  assert.equal(await page.evaluate(() => localStorage.getItem('media-saver:language')), null);
  assert.equal(await page.locator('media-saver-panel li .state').textContent(), 'In Downloads');
});
