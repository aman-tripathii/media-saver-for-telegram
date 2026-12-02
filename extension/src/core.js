// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// Shared namespace, settings and small helpers. Every file in src/ adds one
// piece to the same namespace object; manifest.json loads them in order.
(() => {
  "use strict";
  const MS = (globalThis[Symbol.for("media-saver")] ??= {});
  MS.version = "2.0.3"; // keep equal to manifest.json; scripts/check.cjs enforces it

  // Tests (and only tests) may preset MS.config before the scripts load.
  MS.config = Object.assign({
    parallel: 2,                 // downloads running at once
    chunkBytes: 4 * 1024 * 1024, // size of each HTTP Range request
    stallMs: 30000,              // give up when no bytes arrive for this long
    pollMs: 250,                 // how often batch mode checks the viewer
    videoSettleMs: 500,          // a video source must stay put this long in batch mode
    imageSettleMs: 4000,         // accept a photo that has not changed for this long
    itemTimeoutMs: 30000,        // skip a viewer item that never loads
    maxMisses: 3,                // stop a batch after this many skipped items in a row
    refreshMs: 1000,             // re-check an open viewer for finished loads
    viewerTimeoutMs: 8000,       // wait this long for Telegram's viewer to open or close
    loadTimeoutMs: 30000,        // wait this long for a chat photo or video to download
    collapseAfterMs: 5000,       // shrink the panel to a pill this long after all is done
    clearAfterMs: 30000,         // then clear successful downloads and hide it
  }, MS.config);

  class SaveError extends Error {
    constructor(code, vars = {}) {
      super(code);
      this.name = "SaveError";
      this.code = code;
      this.vars = vars;
    }
  }
  MS.SaveError = SaveError;

  MS.sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // Polls fn() until it returns something truthy (resolved with it), the time
  // runs out, or run.stopped becomes true (both resolve with null).
  MS.waitFor = async (fn, timeoutMs, run) => {
    const deadline = performance.now() + timeoutMs;
    while (!run?.stopped) {
      const value = fn();
      if (value) return value;
      if (performance.now() > deadline) return null;
      await MS.sleep(MS.config.pollMs);
    }
    return null;
  };

  // The address a media element plays from, or "" when it has none yet.
  MS.mediaSrc = (el) => {
    if (!el) return "";
    if (el.getAttribute("src")) return el.src;
    return el.currentSrc || el.querySelector?.("source[src]")?.src || "";
  };

  MS.bytes = (n) => {
    const units = ["B", "KB", "MB", "GB"];
    let value = Math.max(0, n || 0);
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
      value /= 1024;
      unit++;
    }
    const digits = unit === 0 || value >= 100 ? 0 : 1;
    return `${new Intl.NumberFormat(MS.i18n?.lang, { maximumFractionDigits: digits }).format(value)} ${units[unit]}`;
  };

  MS.log = (...args) => console.warn("[Media Saver]", ...args);
})();
