// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// The download manager: a card in a corner of the screen, or a small round
// launcher ("pill") when collapsed.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];
  const t = (key, vars) => MS.i18n.t(key, vars);

  const CSS = `
    :host { all: initial; }
    [hidden] { display: none !important; }
    * { box-sizing: border-box; }
    .panel { width: min(352px, calc(100vw - 24px)); max-height: min(72vh, 560px); display: flex; flex-direction: column;
      overflow: hidden; border: 1px solid var(--ms-border); border-radius: var(--ms-radius-lg);
      font: 13px/1.45 var(--ms-font); color: var(--ms-text); background: var(--ms-surface); box-shadow: var(--ms-shadow); }
    button, select { font: inherit; color: inherit; }
    button { cursor: pointer; border: 1px solid var(--ms-border); border-radius: var(--ms-radius-md); min-height: 32px;
      padding: 5px 10px; background: var(--ms-surface-hover); transition: background var(--ms-transition), color var(--ms-transition); }
    button:hover { background: var(--ms-surface); }
    button:focus-visible, select:focus-visible { outline: 2px solid var(--ms-primary); outline-offset: 2px; }
    .primary { border-color: transparent; font-weight: 600; color: var(--ms-primary-foreground); background: var(--ms-primary); }
    .primary:hover { background: var(--ms-primary-hover); }
    .quiet { min-height: 28px; padding: 4px 6px; border: 0; background: none; font-size: 12px; color: var(--ms-primary); }
    .quiet:hover { background: var(--ms-surface-hover); }
    .icon-button { display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 0; background: none;
      color: var(--ms-text-secondary); }
    .icon-button:hover { color: var(--ms-text); background: var(--ms-surface-hover); }
    svg { display: block; flex: none; }
    small { display: block; font-size: 12px; color: var(--ms-text-secondary); }
    .grow { flex: 1; min-width: 0; }

    header { display: flex; align-items: center; gap: 10px; padding: 10px 8px 10px 12px; border-bottom: 1px solid var(--ms-border);
      cursor: grab; touch-action: none; -webkit-user-select: none; user-select: none; }
    .logo svg { width: 32px; height: 32px; border-radius: 9px; }
    .titles { flex: 1; min-width: 0; font-size: 15px; font-weight: 600; line-height: 1.2; }
    .titles small { font-weight: 400; margin-top: 2px; }
    .settings { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 12px;
      border-bottom: 1px solid var(--ms-border); }
    select { max-width: 60%; min-height: 32px; padding: 4px 8px; border: 1px solid var(--ms-border); border-radius: var(--ms-radius-md);
      background: var(--ms-surface-hover); }
    select option { color: #29362A; background: #F7F6EF; }

    .card { margin: 12px 12px 0; padding: 12px; display: grid; gap: 10px; border: 1px solid var(--ms-border);
      border-radius: 12px; background: var(--ms-surface-hover); }
    .status { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: var(--ms-success); }
    .status svg { width: 15px; height: 15px; }
    .file { display: flex; align-items: center; gap: 10px; }
    .tile { display: grid; place-items: center; width: 36px; height: 36px; flex: none; border-radius: var(--ms-radius-md);
      color: var(--ms-primary); background: var(--ms-surface-hover); }
    .card .tile { background: var(--ms-surface); }
    .filename { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 13px; font-weight: 600; }
    .actions { display: flex; gap: 8px; }
    .actions .send { flex: 1; }
    .actions .discard { width: 36px; min-height: 36px; padding: 0; display: grid; place-items: center; color: var(--ms-text-secondary); }
    .hint { margin: 0; font-size: 12px; color: var(--ms-warning); }
    .batch { display: flex; align-items: center; gap: 8px; margin: 12px 12px 0; font-size: 12px; color: var(--ms-text-secondary); }
    .batch span { flex: 1; min-width: 0; }

    /* The queue takes the remaining height and scrolls inside the card. */
    .body { flex: 1 1 auto; min-height: 0; display: flex; flex-direction: column; padding: 12px 12px 0; }
    .sectionhead { display: flex; justify-content: space-between; padding-bottom: 4px; }
    .sectionhead small:first-child { letter-spacing: .06em; text-transform: uppercase; font-size: 11px; font-weight: 600; }
    ol { flex: 1 1 auto; min-height: 0; list-style: none; margin: 0; padding: 0; overflow-y: auto; }
    /* Fade the edge with more rows past it, so scrolling is discoverable even
       where scrollbars stay hidden (macOS). */
    ol.more-below { -webkit-mask-image: linear-gradient(#000 calc(100% - 44px), transparent); mask-image: linear-gradient(#000 calc(100% - 44px), transparent); }
    ol.more-above { -webkit-mask-image: linear-gradient(transparent, #000 28px); mask-image: linear-gradient(transparent, #000 28px); }
    ol.more-above.more-below { -webkit-mask-image: linear-gradient(transparent, #000 28px, #000 calc(100% - 44px), transparent);
      mask-image: linear-gradient(transparent, #000 28px, #000 calc(100% - 44px), transparent); }
    li { display: flex; align-items: center; gap: 10px; padding: 10px 0; }
    li + li { border-top: 1px solid var(--ms-border); }
    .name { display: block; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 13px; font-weight: 600; }
    .track { height: 4px; margin: 6px 0 4px; border-radius: 4px; overflow: hidden; background: var(--ms-border); }
    .track i { display: block; height: 100%; width: 0; border-radius: 4px; background: var(--ms-primary); transition: width .2s; }
    .track.unknown i { width: 30%; animation: slide 1.4s linear infinite; }
    @keyframes slide { from { transform: translateX(-100%); } to { transform: translateX(340%); } }
    li .meta { margin-top: 3px; overflow-wrap: anywhere; }
    li[data-state="failed"] .tile { color: var(--ms-error); }
    li[data-state="failed"] .meta { color: var(--ms-error); }
    .row-actions { display: flex; gap: 2px; }
    .row-actions .icon-button { width: 28px; height: 28px; }
    .row-actions svg { width: 16px; height: 16px; }
    .done-mark { color: var(--ms-success); }
    .empty { padding: 12px 0; }
    footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px;
      margin-top: 8px; border-top: 1px solid var(--ms-border); }

    /* Collapsed: a round launcher showing what is going on. */
    .pill { all: unset; box-sizing: border-box; position: relative; width: 48px; height: 48px; display: grid; place-items: center;
      border: 1px solid var(--ms-border); border-radius: 50%; cursor: grab; touch-action: none; -webkit-user-select: none; user-select: none;
      color: var(--ms-primary); background: var(--ms-surface); box-shadow: var(--ms-shadow); }
    .pill:hover { background: var(--ms-surface-hover); }
    .pill:focus-visible { outline: 2px solid var(--ms-primary); outline-offset: 3px; }
    .pill .ring { position: absolute; inset: -1px; border-radius: 50%; display: none;
      background: conic-gradient(var(--ms-primary) calc(var(--done, 0) * 1turn), var(--ms-border) 0);
      -webkit-mask: radial-gradient(circle, transparent 20px, #000 21px); mask: radial-gradient(circle, transparent 20px, #000 21px); }
    .pill[data-state="active"] .ring { display: block; }
    .pill[data-state="failed"] { color: var(--ms-error); }
    .pill .badge { position: absolute; top: -4px; right: -4px; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 9px;
      font: 700 11px/18px var(--ms-font); text-align: center; color: var(--ms-primary-foreground); background: var(--ms-primary); }
    .pill .badge:empty { min-width: 10px; width: 10px; height: 10px; padding: 0; top: 0; right: 0; }
    .pill:not([data-state="active"]):not([data-state="held"]) .badge { display: none; }

    :host([data-dragging]) header, :host([data-dragging]) .pill { cursor: grabbing; }
    :host([data-dragging]) .panel, :host([data-dragging]) .pill { box-shadow: 0 16px 48px rgba(0, 0, 0, .4); }`;

  const HTML = `
    <section class="panel" role="region" hidden>
      <header>
        <span class="logo">${MS.logo}</span>
        <strong class="titles"><span class="title"></span><small class="subtitle"></small></strong>
        <button type="button" class="icon-button settings-toggle" aria-expanded="false" aria-controls="ms-settings">${MS.icons.settings}</button>
        <button type="button" class="icon-button toggle">${MS.icons.chevron}</button>
      </header>
      <div class="settings" id="ms-settings" hidden>
        <label for="ms-language"><small class="language-label"></small></label>
        <select id="ms-language" class="language"></select>
      </div>
      <div class="card forward" hidden>
        <div class="status">${MS.icons.check}<span class="status-text"></span></div>
        <div class="file"><span class="tile"></span><div class="grow"><strong class="filename"></strong><small class="file-meta"></small></div></div>
        <div class="actions"><button type="button" class="primary send"></button><button type="button" class="discard">${MS.icons.trash}</button></div>
        <p class="hint" role="status"></p>
      </div>
      <div class="batch" hidden><span role="status" aria-live="polite"></span><button type="button" class="quiet stop"></button></div>
      <div class="body">
        <div class="sectionhead"><small class="queue-title"></small><small class="queue-count"></small></div>
        <ol class="jobs"></ol>
      </div>
      <footer><small class="activity" aria-live="polite"></small><button type="button" class="quiet clear"></button></footer>
    </section>
    <button type="button" class="pill" hidden><span class="ring"></span><span class="icon"></span><span class="badge"></span></button>`;

  let ui = null;
  // The panel shrinks to a pill when asked to, and on its own a little while
  // after everything is done. It reopens by itself only for things that need
  // the user: a failed download or files waiting to be sent.
  let minimized = false;
  let minimizedByUser = false;
  let keptOpen = false; // reopened from the pill: no auto-collapse until new activity
  let attention = "";
  let collapseTimer = null;
  let clearTimer = null;

  // Dragging the header or the pill moves the panel; on release it snaps to
  // the nearest corner, which is remembered.
  const CORNER_KEY = "media-saver:corner";
  const CORNERS = ["bottom-right", "bottom-left", "top-right", "top-left"];
  const DEFAULT_CORNER = "bottom-right";
  const DRAG_THRESHOLD = 5;
  const TOP_CLEARANCE = 72; // below Telegram's chat and viewer headers
  const EDGE = 16;
  const CLEARANCE = 12;
  const readCorner = () => {
    try {
      const value = localStorage.getItem(CORNER_KEY);
      return CORNERS.includes(value) ? value : DEFAULT_CORNER;
    } catch {
      return DEFAULT_CORNER;
    }
  };
  let corner = readCorner();
  let drag = null;          // { pointerId, handle, offsetX, offsetY, startX, startY, x, y, moved }
  let swallowClick = false; // a drag of the pill must not also open the panel

  const kindIcon = (kind) => MS.icons[kind] || MS.icons.files;
  const fileCount = (n) => (n === 1 ? t("oneFile") : t("nFiles", { n }));
  const kindOfType = (type) => String(type || "").split("/")[0];
  const typeLabel = (file) => (/\.([a-z0-9]{2,5})$/i.exec(file.name)?.[1] || kindOfType(file.type) || "").toUpperCase();

  const updateFade = () => {
    const list = ui.jobs;
    list.classList.toggle("more-above", list.scrollTop > 2);
    list.classList.toggle("more-below", list.scrollHeight - list.clientHeight - list.scrollTop > 2);
  };

  // Lifts the panel above any bottom bar under its corner: Telegram's message
  // box and selection bar, and our own floating Save selected button. Over a
  // viewer those are hidden anyway, so it keeps to the corner.
  const bottomOffset = () => {
    if (MS.site.surface()) return EDGE;
    const width = (minimized ? ui.pill : ui.panel).getBoundingClientRect().width || 352;
    const left = corner.endsWith("left") ? EDGE : innerWidth - EDGE - width;
    const right = left + width;
    const bars = [...MS.site.bottomBars(), document.querySelector('media-saver-selectbar[data-mode="floating"]:not([hidden])')];
    let bottom = EDGE;
    for (const bar of bars) {
      const r = bar?.getBoundingClientRect();
      if (!r?.width || !r.height || r.right <= left || r.left >= right || r.top < innerHeight * 0.4 || r.top >= innerHeight) continue;
      bottom = Math.max(bottom, Math.ceil(innerHeight - r.top + CLEARANCE));
    }
    return bottom;
  };

  const cornerPosition = () => {
    const [vertical, side] = corner.split("-");
    const visible = !ui.panel.hidden || !ui.pill.hidden;
    return [
      `${side}: ${EDGE}px`,
      vertical === "top" ? `top: ${TOP_CLEARANCE}px` : `bottom: ${visible ? bottomOffset() : EDGE}px`,
    ];
  };

  const place = () => {
    if (!ui) return;
    const visible = !ui.panel.hidden || !ui.pill.hidden;
    MS.place(ui.host, visible, drag?.moved ? [`left: ${drag.x}px`, `top: ${drag.y}px`] : cornerPosition());
  };

  const startDrag = (event, handle) => {
    if (event.button !== 0 || event.target.closest?.("button:not(.pill), select")) return;
    const rect = ui.host.getBoundingClientRect();
    drag = {
      pointerId: event.pointerId, handle, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top,
      startX: event.clientX, startY: event.clientY, x: rect.left, y: rect.top, moved: false,
    };
    handle.setPointerCapture?.(event.pointerId);
  };
  const moveDrag = (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < DRAG_THRESHOLD) return;
    const rect = ui.host.getBoundingClientRect();
    drag.moved = true;
    drag.x = Math.round(Math.min(Math.max(event.clientX - drag.offsetX, 0), innerWidth - rect.width));
    drag.y = Math.round(Math.min(Math.max(event.clientY - drag.offsetY, 0), innerHeight - rect.height));
    ui.host.toggleAttribute("data-dragging", true);
    place();
  };
  const endDrag = (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const { moved, handle } = drag;
    if (moved) {
      const rect = ui.host.getBoundingClientRect();
      const vertical = rect.top + rect.height / 2 < innerHeight / 2 ? "top" : "bottom";
      const side = rect.left + rect.width / 2 < innerWidth / 2 ? "left" : "right";
      corner = `${vertical}-${side}`;
      try {
        if (corner === DEFAULT_CORNER) localStorage.removeItem(CORNER_KEY);
        else localStorage.setItem(CORNER_KEY, corner);
      } catch {
        // Storage may be blocked; the corner still applies to this page.
      }
      swallowClick = handle === ui.pill;
    }
    drag = null;
    ui.host.toggleAttribute("data-dragging", false);
    place();
  };

  const rowFor = (job) => {
    let row = ui.jobs.querySelector(`li[data-id="${job.id}"]`);
    if (row) return row;
    row = document.createElement("li");
    row.dataset.id = job.id;
    row.innerHTML = `
      <span class="tile"></span>
      <div class="grow">
        <strong class="name" dir="auto"></strong>
        <div class="track" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i></i></div>
        <small class="meta"><span class="info"></span><span class="sep"> · </span><span class="state"></span></small>
      </div>
      <div class="row-actions">
        <span class="done-mark" hidden>${MS.icons.check}</span>
        <button type="button" class="icon-button" data-do="cancel">${MS.icons.x}</button>
        <button type="button" class="icon-button" data-do="retry">${MS.icons.retry}</button>
        <button type="button" class="icon-button" data-do="remove">${MS.icons.x}</button>
      </div>`;
    row.addEventListener("click", (event) => {
      const action = event.target.closest("button")?.dataset.do;
      if (action) MS.jobs[action](job.id);
    });
    ui.jobs.prepend(row);
    return row;
  };

  const describe = (job) => {
    if (job.state === "failed") {
      const error = job.error;
      return error instanceof MS.SaveError
        ? t(`err_${error.code}`, error.vars)
        : t("err_other", { message: error?.message || String(error) });
    }
    // Unknown totals show received bytes only; no made-up percentage.
    const size = job.total !== null ? `${MS.bytes(job.received)} / ${MS.bytes(job.total)}` : MS.bytes(job.received);
    if (job.state !== "running" || !job.received) return job.received ? size : "";
    const speed = job.received / Math.max((performance.now() - job.startedAt) / 1000, 0.1);
    return `${size} · ${MS.bytes(speed)}/s`;
  };

  const renderJob = (job) => {
    const row = rowFor(job);
    row.dataset.state = job.state;
    const icon = job.state === "failed" ? "alert" : job.kind;
    if (row.dataset.icon !== icon) {
      row.dataset.icon = icon;
      row.querySelector(".tile").innerHTML = job.state === "failed" ? MS.icons.alert : kindIcon(job.kind);
    }
    const name = row.querySelector(".name");
    name.textContent = job.name;
    name.title = job.name;
    const info = describe(job);
    row.querySelector(".info").textContent = info;
    row.querySelector(".sep").hidden = !info;
    row.querySelector(".state").textContent = t(job.state);
    const track = row.querySelector(".track");
    const percent = job.total ? Math.min(100, Math.floor((job.received / job.total) * 100)) : null;
    track.hidden = job.state !== "running";
    track.classList.toggle("unknown", percent === null);
    track.querySelector("i").style.width = percent !== null ? `${percent}%` : "";
    if (percent === null) track.removeAttribute("aria-valuenow");
    else track.setAttribute("aria-valuenow", String(percent));
    track.setAttribute("aria-label", job.name);
    row.querySelector(".done-mark").hidden = !["done", "handed"].includes(job.state);
    const actions = { cancel: !job.finished, retry: ["failed", "cancelled"].includes(job.state), remove: job.finished };
    for (const [action, visible] of Object.entries(actions)) {
      const button = row.querySelector(`[data-do="${action}"]`);
      button.hidden = !visible;
      button.title = t(action);
      button.setAttribute("aria-label", `${t(action)}: ${job.name}`);
    }
  };

  const render = () => {
    if (!ui) return;
    const jobs = MS.jobs.list();
    const batch = MS.batch?.state;
    const held = MS.forward?.held;

    // Files waiting to be sent appear in the card above the queue instead.
    const listed = jobs.filter((job) => job.state !== "held");
    const ids = new Set(listed.map((job) => String(job.id)));
    ui.jobs.querySelectorAll("li").forEach((row) => { if (!ids.has(row.dataset.id)) row.remove(); });
    listed.forEach(renderJob);

    const active = jobs.filter((job) => !job.finished).length;
    const any = jobs.length > 0 || Boolean(batch) || Boolean(held);
    const busy = active > 0 || Boolean(MS.batch?.running);
    const failed = jobs.filter((job) => job.state === "failed").map((job) => job.id);
    const needsUser = failed.length > 0 || Boolean(held);

    // Something new needs the user: open up, unless they just collapsed it.
    const key = `${failed.join()}|${held ? held.length : 0}`;
    if (needsUser && key !== attention && !minimizedByUser) minimized = false;
    attention = needsUser ? key : "";

    if (busy) keptOpen = false;
    if (busy || needsUser || !any || keptOpen) {
      clearTimeout(collapseTimer);
      clearTimeout(clearTimer);
      collapseTimer = clearTimer = null;
      if (!any) minimized = minimizedByUser = false;
    } else {
      collapseTimer ??= setTimeout(() => { minimized = true; render(); }, MS.config.collapseAfterMs);
      clearTimer ??= setTimeout(() => {
        MS.batch?.forget();
        MS.jobs.clearFinished();
      }, MS.config.clearAfterMs);
    }

    ui.panel.hidden = !any || minimized;
    ui.pill.hidden = !any || !minimized;

    // Launcher: active (ring), failed, ready to send, or done.
    const state = busy ? "active" : failed.length ? "failed" : held ? "held" : "done";
    if (ui.pill.dataset.state !== state) {
      ui.pill.dataset.state = state;
      ui.pill.querySelector(".icon").innerHTML = MS.icons[{ active: "save", failed: "alert", held: "forward", done: "check" }[state]];
    }
    const totals = jobs.filter((job) => !job.finished && job.total);
    const done = totals.length ? totals.reduce((sum, job) => sum + job.received, 0) / totals.reduce((sum, job) => sum + job.total, 0) : 0;
    ui.pill.style.setProperty("--done", String(Math.min(1, done)));
    ui.pill.querySelector(".badge").textContent = state === "active" ? String(active || "") : "";
    const pillLabel = {
      active: t("pillActive", { n: active }), failed: t("pillFailed"),
      held: t("pillHeld", { n: held?.length || 0 }), done: t("pillDone"),
    }[state];
    ui.pill.title = pillLabel;
    ui.pill.setAttribute("aria-label", pillLabel);
    place();

    ui.panel.setAttribute("aria-label", t("title"));
    ui.title.textContent = t("title");
    ui.subtitle.textContent = t("subtitle");
    ui.header.title = t("dragHint");
    for (const [button, key] of [[ui.settingsToggle, "settings"], [ui.toggle, "collapse"]]) {
      button.title = t(key);
      button.setAttribute("aria-label", t(key));
    }
    ui.languageLabel.textContent = t("language");
    ui.language.options[0].textContent = t("auto");
    ui.language.value = MS.i18n.preference;

    ui.queueTitle.textContent = t("queue");
    ui.queueCount.textContent = listed.length ? fileCount(listed.length) : "";
    ui.body.hidden = !listed.length;
    ui.activity.textContent = active ? t("activeCount", { n: active }) : t("allDone");
    ui.clear.textContent = t("clear");
    ui.clear.title = t("clearHint");
    ui.clear.hidden = !listed.some((job) => job.finished);
    updateFade();

    ui.forward.hidden = !held;
    if (held) {
      const one = held.length === 1;
      const size = MS.bytes(held.reduce((sum, file) => sum + file.size, 0));
      ui.forward.querySelector(".status-text").textContent = t("held");
      const kind = one ? kindOfType(held[0].type) : "files";
      ui.forward.querySelector(".tile").innerHTML = kindIcon(kind);
      const filename = ui.forward.querySelector(".filename");
      filename.textContent = one ? held[0].name : fileCount(held.length);
      filename.title = held.map((file) => file.name).join("\n");
      ui.forward.querySelector(".file-meta").textContent = one ? `${typeLabel(held[0])} · ${size}` : size;
      ui.forward.querySelector(".send").textContent = t("sendHere");
      const discard = ui.forward.querySelector(".discard");
      discard.title = t("discard");
      discard.setAttribute("aria-label", t("discard"));
      const hint = ui.forward.querySelector(".hint");
      hint.textContent = MS.forward.hint || "";
      hint.hidden = !MS.forward.hint;
    }

    ui.batch.hidden = !batch;
    if (batch) {
      const words = {
        viewer: ["batchRunning", "batchFinished"],
        selected: ["selectedRunning", "selectedFinished"],
        forward: ["forwardRunning", "forwardFinished"],
      }[batch.mode];
      const phrase = batch.phase === "stopped" ? "batchStopped" : batch.phase === "running" ? words[0] : words[1];
      ui.batch.querySelector("span").textContent = t(phrase, { n: batch.count, total: batch.total });
      ui.batch.hidden = batch.phase !== "running" && batch.mode === "forward" && Boolean(held); // the card says it
      ui.batch.querySelector(".stop").textContent = t("stop");
      ui.batch.querySelector(".stop").hidden = batch.phase !== "running";
    }
  };

  const mount = () => {
    const { host, root } = MS.mountShadow("media-saver-panel", CSS, HTML);
    const $ = (selector) => root.querySelector(selector);
    ui = {
      host, root, panel: $(".panel"), pill: $(".pill"), header: $("header"), title: $(".title"), subtitle: $(".subtitle"),
      settingsToggle: $(".settings-toggle"), settings: $(".settings"), toggle: $(".toggle"),
      language: $(".language"), languageLabel: $(".language-label"), forward: $(".forward"), batch: $(".batch"),
      body: $(".body"), queueTitle: $(".queue-title"), queueCount: $(".queue-count"), jobs: $(".jobs"),
      activity: $(".activity"), clear: $(".clear"),
    };
    for (const [value, label] of [["auto", ""], ...Object.entries(MS.i18n.names)]) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      if (value !== "auto") option.lang = value;
      ui.language.append(option);
    }
    ui.language.addEventListener("change", () => MS.i18n.choose(ui.language.value));
    ui.settingsToggle.addEventListener("click", () => {
      ui.settings.hidden = !ui.settings.hidden;
      ui.settingsToggle.setAttribute("aria-expanded", String(!ui.settings.hidden));
      if (!ui.settings.hidden) ui.language.focus();
      place();
    });
    addEventListener("resize", place);
    ui.jobs.addEventListener("scroll", updateFade, { passive: true });
    addEventListener("resize", updateFade);
    ui.toggle.addEventListener("click", () => {
      minimized = minimizedByUser = true;
      render();
      ui.pill.focus();
    });
    for (const handle of [ui.header, ui.pill]) {
      handle.addEventListener("pointerdown", (event) => startDrag(event, handle));
      handle.addEventListener("pointermove", moveDrag);
      handle.addEventListener("pointerup", endDrag);
      handle.addEventListener("pointercancel", endDrag);
    }
    root.addEventListener("pointerdown", (event) => event.stopPropagation()); // not a click on Telegram
    ui.pill.addEventListener("click", () => {
      if (swallowClick) {
        swallowClick = false;
        return;
      }
      minimized = minimizedByUser = false;
      keptOpen = true;
      clearTimeout(collapseTimer);
      clearTimeout(clearTimer);
      collapseTimer = clearTimer = null;
      render();
    });
    ui.clear.addEventListener("click", () => {
      MS.batch?.forget();
      MS.jobs.clearFinished();
    });
    $(".stop").addEventListener("click", () => MS.batch.stop());
    $(".send").addEventListener("click", () => MS.forward.send());
    $(".discard").addEventListener("click", () => MS.forward.discard());
    render();
  };

  MS.panel = { mount, render, place };
})();
