// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// Saving several items at full quality. Telegram loads originals only in its
// media viewer (chat bubbles hold previews), so every mode works through it:
//   start()          walk the open viewer with Next, saving each item
//   startSelected()  open each selected chat message in the viewer, save (or
//                    hold for forwarding), close
//   grabOne(item)    the same for one chat item (the hover buttons)
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];

  let current = null; // the running batch: { mode, phase, count, total, stopped }
  let last = null;    // the most recent finished batch, for the panel
  let busy = false;   // the viewer is being driven; one thing at a time

  const changed = () => {
    MS.panel.render();
    MS.toolbar.render();
    MS.selectbar?.render();
    MS.hover?.render();
  };

  // Resolves with the viewer's item once it has fully loaded, null if it never
  // loads in time, or undefined when the viewer closed or the run stopped.
  const viewerItem = async (previousUrl, run) => {
    const deadline = performance.now() + MS.config.itemTimeoutMs;
    while (!run.stopped) {
      const surface = MS.site.surface();
      if (surface?.type !== "viewer") return undefined;
      const media = surface.media;
      if (media && media.url !== previousUrl && MS.site.ready(media) &&
          (media.kind === "image" || MS.site.seenFor(media.url) >= MS.config.videoSettleMs)) {
        return media;
      }
      if (performance.now() > deadline) return null;
      await MS.sleep(MS.config.pollMs);
    }
    return undefined;
  };

  // One folder prompt per batch. Returns { dir } (dir is null without folder
  // access), or null when the user cancelled.
  const chooseFolder = async () => {
    if (typeof window.showDirectoryPicker !== "function" || window.top !== window) return { dir: null };
    try {
      return { dir: await window.showDirectoryPicker({ id: "media-saver", mode: "readwrite" }) };
    } catch (error) {
      if (error?.name !== "AbortError") MS.log(error);
      return null;
    }
  };

  // Queues one item of a batch, numbered to keep order.
  const keep = async (media, run, dir) => {
    run.count++;
    const prefix = `${String(run.count).padStart(4, "0")} - `;
    const job = MS.jobs.add(media.url, media.kind, dir ? { type: "folder", dir, prefix } : { type: "browser", prefix });
    changed();
    // Telegram may revoke a blob: address once its slide is gone, so finish
    // those first. Streamed videos continue in the background.
    if (media.url.startsWith("blob:")) await job.done;
    else while (!run.stopped && MS.jobs.waitingCount() >= MS.config.parallel) await MS.sleep(MS.config.pollMs);
  };

  const begin = (mode, total = null) => {
    busy = true;
    current = { mode, phase: "running", count: 0, total, stopped: false };
    last = null;
    changed();
    return current;
  };
  const end = (run) => {
    run.phase = run.stopped ? "stopped" : "finished";
    current = null;
    last = run;
    busy = false;
    changed();
  };

  const start = async () => {
    if (busy || !MS.site.surface()?.canBatch) return;
    const folder = await chooseFolder();
    if (!folder) return;
    const run = begin("viewer");
    const taken = new Set();
    let previousUrl = null;
    let misses = 0;
    try {
      while (!run.stopped) {
        const media = await viewerItem(previousUrl, run);
        if (media === undefined) break;
        if (media === null) {
          if (++misses >= MS.config.maxMisses) break;
        } else {
          misses = 0;
          previousUrl = media.url;
          if (!taken.has(media.url)) {
            taken.add(media.url);
            await keep(media, run, folder.dir);
          }
        }
        if (run.stopped || !MS.site.next()) break;
      }
    } catch (error) {
      MS.log(error);
    } finally {
      end(run);
    }
  };

  // Opens `item` in the viewer and returns its full-quality media, or null.
  const fetchThroughViewer = async (item, run) => {
    if (!(await MS.chat.open(item, run))) return null;
    return (await viewerItem(null, run)) || null;
  };

  // purpose: "save" (into one chosen folder) or "forward" (held for Send here).
  const startSelected = async (purpose = "save") => {
    if (busy) return;
    const items = MS.chat.selectedItems();
    if (!items.length) return;
    const folder = purpose === "forward" ? { dir: null } : await chooseFolder();
    if (!folder) return;
    const run = begin(purpose === "forward" ? "forward" : "selected", items.length);
    MS.chat.exitSelection(); // selection mode turns clicks into (de)selection
    try {
      await MS.waitFor(() => !MS.chat.selecting(), MS.config.viewerTimeoutMs, run);
      for (const item of items) {
        if (run.stopped) break;
        const media = await fetchThroughViewer(item, run);
        if (!media) run.skipped = (run.skipped || 0) + 1;
        else if (purpose === "forward") {
          run.count++;
          changed();
          await MS.jobs.add(media.url, media.kind, MS.forward.target()).done; // one by one keeps chat order
        } else await keep(media, run, folder.dir);
        await MS.chat.closeViewer();
      }
    } catch (error) {
      MS.log(error);
    } finally {
      await MS.chat.closeViewer();
      end(run);
    }
  };

  // Hover buttons: save one chat item to Downloads, or hold it for forwarding.
  const grabOne = async (item, purpose) => {
    if (busy) return;
    busy = true;
    const run = { stopped: false };
    changed();
    try {
      const media = await fetchThroughViewer(item, run);
      if (media) {
        const target = purpose === "forward" ? MS.forward.target() : { type: "browser" };
        const job = MS.jobs.add(media.url, media.kind, target);
        if (media.url.startsWith("blob:")) await job.done;
      }
    } catch (error) {
      MS.log(error);
    } finally {
      await MS.chat.closeViewer();
      busy = false;
      changed();
    }
  };

  MS.batch = {
    get state() { return current || last; },
    get running() { return Boolean(current); },
    get busy() { return busy; },
    start,
    startSelected,
    grabOne,
    stop() {
      if (!current) return;
      current.stopped = true;
      changed();
    },
    forget() { last = null; },
  };
})();
