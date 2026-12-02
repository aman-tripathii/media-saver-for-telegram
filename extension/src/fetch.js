// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// Downloads one media file in Range-request chunks and checks every chunk, so
// a dropped connection or a confused server cannot produce a corrupt file.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];
  const { SaveError } = MS;
  const CONTENT_RANGE = /^bytes (\d+)-(\d+)\/(\d+)$/;

  // Fetches the bytes starting at `start` and streams them into `sink`.
  // Returns where the next chunk starts and the full size of the file.
  const readChunk = async (url, start, kind, outer, sink) => {
    const { chunkBytes, stallMs } = MS.config;
    if (outer.aborted) throw outer.reason;
    const ctrl = new AbortController();
    const forward = () => ctrl.abort(outer.reason);
    outer.addEventListener("abort", forward, { once: true });
    let timer;
    const watch = () => {
      clearTimeout(timer);
      timer = setTimeout(() => ctrl.abort(new SaveError("stall", { s: Math.round(stallMs / 1000) })), stallMs);
    };
    try {
      watch();
      const res = await fetch(url, {
        headers: { Range: `bytes=${start}-${start + chunkBytes - 1}` },
        signal: ctrl.signal,
      });
      if (res.status !== 200 && res.status !== 206) throw new SaveError("http", { status: res.status });
      const type = (res.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
      if (!type.startsWith(`${kind}/`)) throw new SaveError("type", { kind, type: type || "?" });

      let expected;
      let size;
      if (res.status === 206) {
        const match = CONTENT_RANGE.exec(res.headers.get("Content-Range") || "");
        if (!match) throw new SaveError("range");
        const [first, last, total] = match.slice(1).map(Number);
        if (first !== start || last < first || total <= last || !Number.isSafeInteger(total)) {
          throw new SaveError("range");
        }
        expected = last - first + 1;
        size = total;
      } else {
        // A plain 200 is the whole file, so it is only valid for the first chunk.
        if (start !== 0) throw new SaveError("range");
        const length = res.headers.get("Content-Length");
        if (length !== null && /^\d+$/.test(length) && !res.headers.get("Content-Encoding")) {
          expected = Number(length);
          size = expected;
        }
      }
      if (!res.body) throw new SaveError("short");
      await sink.type(type);

      const reader = res.body.getReader();
      ctrl.signal.addEventListener("abort", () => reader.cancel().catch(() => {}), { once: true });
      let received = 0;
      for (;;) {
        const { value, done } = await reader.read();
        if (ctrl.signal.aborted) throw ctrl.signal.reason;
        if (done) break;
        received += value.byteLength;
        if (expected !== undefined && received > expected) throw new SaveError("long");
        clearTimeout(timer); // a slow disk is not a stalled network
        await sink.write(value);
        if (ctrl.signal.aborted) throw ctrl.signal.reason;
        watch();
        sink.progress(start + received, size ?? null);
      }
      if (received === 0 || (expected !== undefined && received !== expected)) throw new SaveError("short");
      return { next: start + received, size: size ?? start + received };
    } catch (error) {
      throw ctrl.signal.aborted && ctrl.signal.reason ? ctrl.signal.reason : error;
    } finally {
      clearTimeout(timer);
      outer.removeEventListener("abort", forward);
      if (!ctrl.signal.aborted) ctrl.abort(); // release the connection on our own errors
    }
  };

  // sink: { type(contentType), write(Uint8Array), progress(received, total|null) }
  MS.fetchMedia = async (url, kind, signal, sink) => {
    let position = 0;
    let size = null;
    do {
      const chunk = await readChunk(url, position, kind, signal, sink);
      if (size !== null && chunk.size !== size) throw new SaveError("range");
      position = chunk.next;
      size = chunk.size;
    } while (position < size);
    return size;
  };
})();
