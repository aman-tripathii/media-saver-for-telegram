const { test, before, after, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { launch, open, until } = require('./harness.cjs');

let browser;
let page;
before(async () => { browser = await launch(); });
after(async () => { await browser?.close(); });
afterEach(async () => { await page?.close(); });

// Runs one browser download of `url` and reports what happened.
const fetchOne = (url, kind) => page.evaluate(async ([url, kind]) => {
  const job = ms().jobs.add(url, kind, { type: 'browser' });
  await job.done;
  return {
    state: job.state,
    error: job.error?.code ?? job.error?.message ?? null,
    names: downloads.map((d) => d.name),
    text: downloads.length ? await downloadedText(0) : null,
    ranges: server.requests.map((r) => r.range),
  };
}, [url, kind]);

test('assembles a file from several Range chunks in order', async () => {
  page = await open(browser, { config: { chunkBytes: 4 } });
  await page.evaluate(() => { server.files['https://t.test/clip.mp4'] = { type: 'video/mp4', body: 'abcdefghij' }; });
  const result = await fetchOne('https://t.test/clip.mp4', 'video');
  assert.equal(result.state, 'handed');
  assert.equal(result.text, 'abcdefghij');
  assert.deepEqual(result.names, ['clip.mp4']);
  assert.deepEqual(result.ranges, ['bytes=0-3', 'bytes=4-7', 'bytes=8-11']);
});

test('accepts a whole-file 200 answer to the first request', async () => {
  page = await open(browser, { config: { chunkBytes: 4 } });
  await page.evaluate(() => { server.files['https://t.test/p.jpg'] = { type: 'image/jpeg', body: 'abcdefghij', noRange: true }; });
  const result = await fetchOne('https://t.test/p.jpg', 'image');
  assert.equal(result.state, 'handed');
  assert.equal(result.text, 'abcdefghij');
});

const failures = [
  ['a wrong content type', 'type', () => new Response('<html>', { status: 200, headers: { 'Content-Type': 'text/html' } })],
  ['an HTTP error', 'http', () => new Response('', { status: 403 })],
  ['a chunk from the wrong offset', 'range', () => new Response('abc', { status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 5-7/10' } })],
  ['a missing Content-Range', 'range', () => new Response('abc', { status: 206, headers: { 'Content-Type': 'video/mp4' } })],
  ['a body shorter than announced', 'short', () => new Response('ab', { status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-2/3' } })],
  ['a body longer than announced', 'long', () => new Response('abcd', { status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-2/3' } })],
];
for (const [what, code, make] of failures) {
  test(`rejects ${what} and saves nothing`, async () => {
    page = await open(browser);
    await page.evaluate((source) => { server.override = new Function(`return (${source})()`); }, make.toString());
    const result = await fetchOne('https://t.test/x.mp4', 'video');
    assert.equal(result.state, 'failed');
    assert.equal(result.error, code);
    assert.deepEqual(result.names, []);
  });
}

test('rejects a file whose total size changes between chunks', async () => {
  page = await open(browser, { config: { chunkBytes: 2 } });
  await page.evaluate(() => {
    server.override = (url, range) => (range === 'bytes=2-3'
      ? new Response('cd', { status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 2-3/9' } })
      : null);
    server.files['https://t.test/x.mp4'] = { type: 'video/mp4', body: 'abcdef' };
  });
  const result = await fetchOne('https://t.test/x.mp4', 'video');
  assert.equal(result.error, 'range');
});

test('a stalled response times out instead of hanging', async () => {
  page = await open(browser, { config: { stallMs: 200 } });
  await page.evaluate(() => {
    server.override = () => new Response(new ReadableStream({ start() {} }), {
      status: 206, headers: { 'Content-Type': 'video/mp4', 'Content-Range': 'bytes 0-9/10' },
    });
  });
  const result = await fetchOne('https://t.test/x.mp4', 'video');
  assert.equal(result.error, 'stall');
});

test('file names: stream metadata, URL names, type-correct extensions, unsafe characters', async () => {
  page = await open(browser);
  const names = await page.evaluate(() => {
    const stream = 'https://web.telegram.org/k/stream/' + encodeURIComponent(JSON.stringify({ fileName: 'holiday.MOV' }));
    return [
      ms().fileName(stream, 'video/quicktime', 'video'),
      ms().fileName('https://t.test/a/report.final.png', 'image/jpeg', 'image'),
      ms().fileName('https://t.test/a/b%3Ac%2A.jpg', null, 'image'),
      ms().fileName('blob:https://web.telegram.org/1234', 'image/webp', 'image'),
      ms().fileName('https://t.test/a/thing.xyz', 'application/x-odd', 'video'),
    ];
  });
  assert.equal(names[0], 'holiday.MOV');
  assert.equal(names[1], 'report.final.jpg');
  assert.equal(names[2], 'b_c_.jpg');
  assert.match(names[3], /^telegram-image-\d{8}-\d{6}-[0-9a-z]+\.webp$/);
  assert.equal(names[4], 'thing.xyz');
});
