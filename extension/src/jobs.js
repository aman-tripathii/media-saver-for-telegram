// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// The download queue. A job fetches one file into one target:
//   { type: "file", handle }          a file the user picked in Save As
//   { type: "folder", dir, prefix }   a new file inside a folder the user picked
//   { type: "browser", prefix? }      the browser's Downloads folder
//   { type: "memory", onHeld }        kept in the tab, for forwarding
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];
  const KEEP_FINISHED = 50;

  const jobs = new Map();
  const waiting = [];
  const listeners = new Set();
  let running = 0;
  let nextId = 1;
  let tickTimer = null;

  const notify = () => {
    clearTimeout(tickTimer);
    tickTimer = null;
    listeners.forEach((fn) => fn());
  };
  // Progress fires per network chunk; repaint at most a few times a second.
  const tick = () => {
    tickTimer ??= setTimeout(notify, 150);
  };

  const uniqueFile = async (dir, name) => {
    const dot = name.lastIndexOf(".");
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : "";
    for (let copy = 1; copy < 1000; copy++) {
      const candidate = copy === 1 ? name : `${stem} (${copy})${ext}`;
      try {
        await dir.getFileHandle(candidate);
        continue; // taken
      } catch (error) {
        if (error?.name !== "NotFoundError") throw error;
      }
      return dir.getFileHandle(candidate, { create: true });
    }
    throw new Error(`No free file name for ${name}`);
  };

  const handToBrowser = (file) => {
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.rel = "noopener";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  const finish = (job, state, error = null) => {
    if (job.finished) return;
    job.finished = true;
    job.state = state;
    job.error = error;
    if (state === "failed") MS.log(job.name, error);
    notify();
    job.resolve(job);
  };

  const run = async (job) => {
    const { target } = job;
    const parts = [];
    let writable = null;
    let created = null;
    job.state = "running";
    job.startedAt = performance.now();
    notify();
    const sink = {
      type: async (type) => {
        if (job.type) return;
        job.type = type;
        if (target.type === "file") {
          job.name = target.handle.name;
          writable = await target.handle.createWritable();
        } else if (target.type === "folder") {
          const handle = await uniqueFile(target.dir, (target.prefix || "") + MS.fileName(job.url, type, job.kind));
          created = handle.name;
          job.name = handle.name;
          writable = await handle.createWritable();
        } else {
          job.name = (target.prefix || "") + MS.fileName(job.url, type, job.kind);
        }
      },
      write: (chunk) => (writable ? writable.write(chunk) : void parts.push(chunk)),
      progress: (received, total) => {
        job.received = received;
        job.total = total;
        tick();
      },
    };
    try {
      await MS.fetchMedia(job.url, job.kind, job.ctrl.signal, sink);
      if (job.ctrl.signal.aborted) throw job.ctrl.signal.reason;
      if (writable) {
        await writable.close();
        writable = null;
        finish(job, "done");
        return;
      }
      const file = new File(parts, job.name, { type: job.type });
      if (target.type === "memory") {
        job.file = file;
        finish(job, "held");
        target.onHeld?.(file);
      } else {
        handToBrowser(file);
        finish(job, "handed");
      }
    } catch (error) {
      if (writable) await writable.abort().catch(() => {});
      if (created) await target.dir.removeEntry(created).catch(() => {});
      if (job.ctrl.signal.aborted) finish(job, "cancelled");
      else finish(job, "failed", error);
    } finally {
      parts.length = 0;
    }
  };

  const pump = () => {
    while (running < MS.config.parallel && waiting.length) {
      const job = waiting.shift();
      if (job.finished) continue;
      running++;
      run(job).finally(() => {
        running--;
        pump();
      });
    }
  };

  const prune = () => {
    const finished = [...jobs.values()].filter((job) => job.finished);
    for (const job of finished.slice(0, Math.max(0, finished.length - KEEP_FINISHED))) jobs.delete(job.id);
  };

  const add = (url, kind, target) => {
    const key = `${target.type}|${kind}|${url}`;
    for (const job of jobs.values()) {
      if (job.key === key && !job.finished) return job; // already on its way
    }
    prune();
    const job = {
      id: nextId++, key, url, kind, target,
      name: target.type === "file" ? target.handle.name : (target.prefix || "") + MS.fileName(url, null, kind),
      state: "waiting", received: 0, total: null, error: null, finished: false, startedAt: 0,
      ctrl: new AbortController(),
    };
    job.done = new Promise((resolve) => { job.resolve = resolve; });
    jobs.set(job.id, job);
    waiting.push(job);
    notify();
    pump();
    return job;
  };

  MS.jobs = {
    add,
    list: () => [...jobs.values()],
    get(id) { return jobs.get(id); },
    waitingCount: () => waiting.filter((job) => !job.finished).length,
    cancel(id) {
      const job = jobs.get(id);
      if (!job || job.finished) return;
      job.ctrl.abort(new DOMException("Cancelled", "AbortError"));
      if (job.state === "waiting") finish(job, "cancelled");
    },
    retry(id) {
      const job = jobs.get(id);
      if (!job || !["failed", "cancelled"].includes(job.state)) return null;
      jobs.delete(id);
      return add(job.url, job.kind, job.target);
    },
    remove(id) {
      if (jobs.get(id)?.finished) jobs.delete(id);
      notify();
    },
    clearFinished() {
      for (const job of jobs.values()) if (job.finished) jobs.delete(job.id);
      notify();
    },
    subscribe(fn) { listeners.add(fn); },
  };
})();
