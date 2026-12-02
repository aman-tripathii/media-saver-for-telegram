// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// A floating button bar shown while a media viewer, story or voice message
// player is open. It lives outside Telegram's markup, so Telegram updates do
// not move or remove it.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];
  const t = (key, vars) => MS.i18n.t(key, vars);

  const CSS = `
    :host { all: initial; }
    [hidden] { display: none !important; }
    /* Floating (stories, voice): a translucent pill readable over any media. */
    .bar { display: flex; align-items: center; padding: 3px; border-radius: var(--ms-radius-pill);
      border: 1px solid var(--ms-overlay-border); background: var(--ms-overlay);
      -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); box-shadow: var(--ms-shadow); }
    button { all: unset; box-sizing: border-box; width: 38px; height: 38px; display: grid; place-items: center;
      border-radius: 50%; color: var(--ms-overlay-text); cursor: pointer; transition: background var(--ms-transition); }
    button:hover { background: rgba(255, 255, 255, .12); }
    button:focus-visible { outline: 2px solid var(--ms-primary); outline-offset: 2px; }
    button:disabled { opacity: .4; cursor: default; background: none; }
    button + button { margin-left: 2px; }
    .bar > button:not(:first-child):not([hidden]) { position: relative; }
    .bar > button.all:not([hidden])::before, .bar > button.forward:not([hidden])::before { content: ""; position: absolute; left: -2px;
      top: 9px; bottom: 9px; width: 1px; background: var(--ms-overlay-border); }
    button.forward { color: #263122; background: #ADBF9D; }
    button.forward:hover { background: #C3D2B7; }
    button.all[aria-pressed="true"] { color: #2B1E19; background: #D6A18E; }
    svg { display: block; }
    /* Docked in Telegram's viewer toolbar: shaped like its round, borderless
       buttons; only Send as copy carries the accent. */
    :host([data-mode="docked"]) .bar { padding: 0 4px 0 0; background: none; border: 0; box-shadow: none;
      -webkit-backdrop-filter: none; backdrop-filter: none; }
    :host([data-mode="docked"]) .bar > button::before { display: none; }
    :host([data-mode="docked"]) button { width: 40px; height: 40px; color: rgba(255, 255, 255, .86); }
    :host([data-mode="docked"]) button.forward { width: 34px; height: 34px; margin: 0 3px; color: #263122; }`;

  const HTML = `
    <div class="bar" role="toolbar">
      <button type="button" class="save"></button>
      <button type="button" class="all" aria-pressed="false"></button>
      <button type="button" class="forward"></button>
    </div>`;

  let ui = null;

  const label = (button, text) => {
    button.title = text;
    button.setAttribute("aria-label", text);
  };

  // Video and audio open Save As; that must happen inside the click itself.
  const saveCurrent = () => {
    const media = MS.site.surface()?.media;
    if (!media) return;
    if (media.kind !== "image" && typeof window.showSaveFilePicker === "function" && window.top === window) {
      window.showSaveFilePicker({ suggestedName: MS.fileName(media.url, null, media.kind) }).then(
        (handle) => MS.jobs.add(media.url, media.kind, { type: "file", handle }),
        (error) => { if (error?.name !== "AbortError") MS.log(error); },
      );
    } else {
      MS.jobs.add(media.url, media.kind, { type: "browser" });
    }
  };

  const render = () => {
    if (!ui) return;
    const surface = MS.site.surface();
    const slot = surface?.type === "viewer" ? MS.site.toolbarSlot() : null;
    if (slot) {
      MS.dock(ui.host, slot);
    } else {
      // Floating fallback: below Telegram's header; stories have progress bars up there.
      const top = { story: 84, voice: 12 }[surface?.type] ?? 64;
      MS.place(ui.host, Boolean(surface), [`top: ${top}px`, "left: 50%", "translate: -50% 0"]);
    }
    ui.host.dataset.mode = slot ? "docked" : "floating";
    if (!surface) return;
    ui.host.dataset.surface = surface.type;
    ui.bar.setAttribute("aria-label", t("title"));

    ui.save.disabled = !surface.media;
    label(ui.save, t("save"));

    const batching = Boolean(MS.batch?.running);
    ui.all.hidden = !surface.canBatch && !batching;
    ui.all.setAttribute("aria-pressed", String(batching));
    label(ui.all, t(batching ? "stopAll" : "saveAll"));
    const icon = batching ? "stop" : "saveAll";
    if (ui.all.dataset.icon !== icon) {
      ui.all.dataset.icon = icon;
      ui.all.innerHTML = MS.icons[icon];
    }

    // Only offered once the item has fully loaded.
    ui.forward.hidden = surface.type === "voice" || !MS.site.ready(surface.media);
    label(ui.forward, t("forward"));
  };

  const mount = () => {
    const { host, root } = MS.mountShadow("media-saver-toolbar", CSS, HTML);
    const $ = (selector) => root.querySelector(selector);
    ui = { host, bar: $(".bar"), save: $(".save"), all: $(".all"), forward: $(".forward") };
    ui.save.innerHTML = MS.icons.save;
    ui.forward.innerHTML = MS.icons.forward;
    // Keep Telegram's viewer from treating these clicks as its own.
    root.addEventListener("pointerdown", (event) => event.stopPropagation());
    ui.save.addEventListener("click", saveCurrent);
    ui.all.addEventListener("click", () => (MS.batch.running ? MS.batch.stop() : MS.batch.start()));
    ui.forward.addEventListener("click", () => MS.forward.take());
    render();
  };

  MS.toolbar = { mount, render, saveCurrent };
})();
