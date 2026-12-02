// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// "Forward as a copy". Chats that turn off saving also block forwarding on
// Telegram's servers, so items are downloaded into the tab and later pasted
// into another chat's message box. Telegram's own send dialog takes them from
// there (several files become an album) and uploads them as a new message.
// Held files add up, so items from different places can be sent together.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];
  const HINT_MS = 4000;

  let held = [];
  let hint = null;
  let hintTimer = null;

  const changed = () => {
    MS.panel.render();
    MS.toolbar.render();
  };
  // Their files are sent or dropped, so their download entries go too.
  const forgetHeldJobs = () => {
    for (const job of MS.jobs.list()) if (job.state === "held") MS.jobs.remove(job.id);
  };

  MS.forward = {
    // The files waiting for Send here, in the order they were taken, or null.
    get held() { return held.length ? held : null; },
    get hint() { return hint; },

    // A download target that adds the file to the held list.
    target: () => ({
      type: "memory",
      onHeld: (file) => {
        held = [...held, file];
        hint = null;
        changed();
      },
    }),

    take() {
      const media = MS.site.surface()?.media;
      if (!MS.site.ready(media)) return;
      MS.jobs.add(media.url, media.kind, MS.forward.target());
    },

    send() {
      if (!held.length) return;
      const composer = MS.site.surface() ? null : MS.site.composer();
      if (!composer) {
        hint = MS.i18n.t("needChat");
        clearTimeout(hintTimer);
        hintTimer = setTimeout(() => { hint = null; changed(); }, HINT_MS);
        changed();
        return;
      }
      // A only accepts a paste aimed at its focused message box; K listens on
      // the whole document. Both read every file from clipboardData.
      composer.focus();
      const data = new DataTransfer();
      for (const file of held) data.items.add(file);
      composer.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }));
      held = [];
      forgetHeldJobs();
      changed();
    },

    discard() {
      held = [];
      hint = null;
      forgetHeldJobs();
      changed();
    },
  };
})();
