// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// Media inside the chat (as opposed to the viewer): what is under the pointer,
// what is selected, and how to open one item in Telegram's viewer. Chat bubbles
// only hold previews, so every save opens the item in the viewer, where
// Telegram loads the original, and closes it again.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];
  const flavor = MS.site.flavor;

  // An item is a stable description of one photo or video in the chat. It is
  // looked up again by id at each step, because Telegram re-renders bubbles.
  const itemA = (box) => {
    const albumId = /^album-media-message-(\d+)/.exec(box.id || "")?.[1];
    const messageId = albumId || box.closest(".Message")?.dataset.messageId;
    if (!messageId) return null;
    const selector = albumId ? `#album-media-message-${albumId}` : `#message-${messageId} .media-inner`;
    return { id: `a:${messageId}`, find: () => document.querySelector(selector) };
  };
  const itemK = (box) => {
    const bubble = box.closest(".bubble");
    const mid = box.classList.contains("album-item") ? box.dataset.mid : bubble?.dataset.mid;
    if (!mid) return null;
    const peer = bubble?.dataset.peerId;
    const scope = peer ? `.bubble[data-peer-id="${peer}"]` : ".bubble";
    const selector = box.classList.contains("album-item")
      ? `${scope} .album-item[data-mid="${mid}"]`
      : `${scope}[data-mid="${mid}"] .attachment.media-container`;
    return { id: `k:${peer || ""}:${mid}`, find: () => document.querySelector(selector) };
  };

  const A = {
    box: (target) => target.closest?.(".Message:not(.is-in-selection-mode) .media-inner.interactive"),
    selecting: () => Boolean(document.querySelector(".Message.is-in-selection-mode")),
    selectedBoxes: () => [
      ...document.querySelectorAll(".album-item-select-wrapper.is-selected .media-inner"),
      ...document.querySelectorAll(".Message.is-selected:not(.is-album) .media-inner"),
    ],
    loaded: (box) => Boolean(MS.mediaSrc(box.querySelector(".full-media"))),
    clickTarget: (box) => box,
    selectionSlot: () => document.querySelector(".MessageSelectToolbar .MessageSelectToolbar-actions"),
    item: itemA,
  };
  const K = {
    box: (target) => target.closest?.(".bubbles:not(.is-selecting) .bubble .album-item, .bubbles:not(.is-selecting) .bubble .attachment.media-container"),
    selecting: () => Boolean(document.querySelector(".bubbles.is-selecting")),
    selectedBoxes: () => [
      ...document.querySelectorAll(".bubble .album-item.is-selected"),
      ...[...document.querySelectorAll(".bubble.is-selected")]
        .filter((bubble) => !bubble.querySelector(".album-item"))
        .map((bubble) => bubble.querySelector(".attachment.media-container"))
        .filter(Boolean),
    ],
    // K shows a download spinner over media it has not fetched; a click on it
    // starts the download instead of opening the viewer.
    loaded: (box) => !box.querySelector(".preloader-container"),
    clickTarget: (box) => box.querySelector("video, img.media-photo, img") || box,
    selectionSlot: () => document.querySelector(".selection-container"),
    item: itemK,
  };
  const app = flavor === "a" ? A : flavor === "k" ? K : null;

  const pressEscape = () => document.dispatchEvent(new KeyboardEvent("keydown", {
    key: "Escape", code: "Escape", keyCode: 27, which: 27, bubbles: true, cancelable: true,
  }));

  const inChatOrder = (boxes) => [...new Set(boxes)]
    .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));

  MS.chat = {
    supported: Boolean(app),

    // The chat photo or video under `target`, as an item, or null.
    itemAt(target) {
      const box = app && target instanceof Element ? app.box(target) : null;
      return box ? app.item(box) : null;
    },
    boxOf: (item) => item?.find() || null,

    selecting: () => Boolean(app?.selecting()),
    selectedItems() {
      if (!app) return [];
      const seen = new Set();
      return inChatOrder(app.selectedBoxes()).map(app.item)
        .filter((item) => item && !seen.has(item.id) && seen.add(item.id));
    },
    selectionSlot: () => app?.selectionSlot() || null,
    exitSelection() {
      if (app?.selecting()) pressEscape();
    },

    // Opens `item` in Telegram's viewer. Resolves true once the viewer is open.
    async open(item, run) {
      let box = item.find();
      if (!box) return false;
      box.scrollIntoView({ block: "center" });
      if (!app.loaded(box)) {
        app.clickTarget(box).click(); // starts the download; a second click would cancel it
        const ready = await MS.waitFor(() => { const b = item.find(); return b && app.loaded(b); }, MS.config.loadTimeoutMs, run);
        if (!ready) return false;
        box = item.find();
      }
      app.clickTarget(box).click();
      return Boolean(await MS.waitFor(() => MS.site.surface()?.type === "viewer", MS.config.viewerTimeoutMs, run));
    },

    async closeViewer() {
      if (MS.site.surface()?.type !== "viewer") return;
      pressEscape();
      await MS.waitFor(() => MS.site.surface()?.type !== "viewer", MS.config.viewerTimeoutMs);
    },
  };
})();
