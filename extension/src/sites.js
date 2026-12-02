// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// Everything that depends on Telegram Web's page structure lives here.
// Telegram ships two web apps: "K" (web.telegram.org/k/) and "A"
// (web.telegram.org/a/). When Telegram changes its markup, fix this file.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];

  const flavor = (() => {
    const { hostname, pathname } = location;
    if (hostname === "webk.telegram.org" || /^\/k(\/|$)/.test(pathname)) return "k";
    if (hostname === "webz.telegram.org" || /^\/a(\/|$)/.test(pathname)) return "a";
    return null;
  })();

  // Both apps show a smaller photo first and swap in the original. Photos up to
  // this many pixels on their long side may still be that preview.
  const PREVIEW_MAX = flavor === "a" ? 800 : 1280;

  const asMedia = (el) => {
    const url = MS.mediaSrc(el);
    if (!url || url.startsWith("data:")) return null;
    const kind = el.tagName === "VIDEO" ? "video" : el.tagName === "AUDIO" ? "audio" : "image";
    return { url, kind, el };
  };

  // The video in `box`, else the newest matching photo (the original is added
  // after the preview).
  const pick = (box, videoSelector, imageSelector) => {
    if (!box) return null;
    const video = asMedia(box.querySelector(videoSelector));
    if (video) return video;
    const images = box.querySelectorAll(imageSelector);
    return asMedia(images[images.length - 1]);
  };

  // For viewers without stable class names: the media under the screen's
  // centre, preferring video, then the sharpest photo.
  const centered = (root) => {
    const x = innerWidth / 2;
    const y = innerHeight / 2;
    let best = null;
    let bestScore = -1;
    for (const el of root.querySelectorAll("video, img")) {
      const media = asMedia(el);
      if (!media) continue;
      const r = el.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const pixels = el.tagName === "IMG" ? el.naturalWidth * el.naturalHeight : 0;
      const score = (media.kind === "video" ? 1e15 : 0) + (pixels || r.width * r.height);
      if (score > bestScore) {
        best = media;
        bestScore = score;
      }
    }
    return best;
  };

  // WebA keeps its viewer <dialog> in the page for a moment after closing it.
  const shown = (el) => (el && !(el.tagName === "DIALOG" && !el.open) ? el : null);

  const voiceK = () => {
    const bar = document.querySelector(".pinned-audio");
    const mid = bar?.getAttribute("data-mid");
    if (!mid) return null;
    const peer = bar.getAttribute("data-peer-id");
    const players = [...document.querySelectorAll(".bubble audio-element")].filter((player) =>
      player.getAttribute("data-mid") === mid &&
      (!peer || player.closest("[data-peer-id]")?.getAttribute("data-peer-id") === peer));
    const player = players.find((p) => p.audio && !p.audio.paused) || players[0];
    return player?.audio ? asMedia(player.audio) : null;
  };

  const surfaces = {
    k() {
      const viewer = document.querySelector(".media-viewer-whole");
      if (viewer) {
        const box = viewer.querySelector(".media-viewer-mover.active .media-viewer-aspecter") ||
          viewer.querySelector(".media-viewer-aspecter");
        return { type: "viewer", media: pick(box, "video", "img.thumbnail"), canBatch: true };
      }
      const story = document.getElementById("stories-viewer");
      if (story) return { type: "story", media: pick(story, "video.media-video", "img.media-photo"), canBatch: false };
      const voice = voiceK();
      return voice ? { type: "voice", media: voice, canBatch: false } : null;
    },
    a() {
      const viewer = shown(document.getElementById("MediaViewer"));
      if (viewer) {
        const slide = viewer.querySelector(".MediaViewerSlide--active");
        return { type: "viewer", media: pick(slide, ".VideoPlayer video", ".MediaViewerContent > div > img"), canBatch: true };
      }
      const story = shown(document.getElementById("StoryViewer"));
      return story ? { type: "story", media: centered(story), canBatch: false } : null;
    },
  };

  // When each media address was first seen, to tell a settled photo from a
  // preview that is about to be replaced.
  const firstSeen = new Map();
  const seenFor = (url) => {
    if (!firstSeen.has(url)) {
      if (firstSeen.size > 500) firstSeen.clear();
      firstSeen.set(url, performance.now());
    }
    return performance.now() - firstSeen.get(url);
  };

  MS.site = {
    flavor,
    // { type: "viewer" | "story" | "voice", media: {url, kind, el} | null, canBatch }, or null.
    surface: () => (flavor ? surfaces[flavor]() : null),

    // Moves the open media viewer to its next item. False at the end.
    next() {
      if (flavor === "k") {
        const button = document.querySelector(".media-viewer-whole .media-viewer-switcher-next");
        if (!button || button.classList.contains("hide")) return false;
        button.click();
        return true;
      }
      if (flavor === "a") {
        // A draws this arrow only when a next item exists, and changes slides
        // on ArrowRight, which it listens for on the document.
        if (!document.querySelector("#MediaViewer .navigation.next")) return false;
        document.dispatchEvent(new KeyboardEvent("keydown", {
          key: "ArrowRight", code: "ArrowRight", keyCode: 39, which: 39, bubbles: true, cancelable: true,
        }));
        return true;
      }
      return false;
    },

    // The visible message box of the open chat.
    composer() {
      const candidates = flavor === "a"
        ? [document.getElementById("editable-message-text")]
        : [...document.querySelectorAll(".chat-input .input-message-input")].map((input) =>
          (input.isContentEditable ? input : input.querySelector('[contenteditable="true"]')));
      return candidates.find((input) => input?.isContentEditable && input.getClientRects().length > 0) || null;
    },

    seenFor,

    // Telegram's own button row in the open media viewer, if it has one.
    toolbarSlot() {
      if (flavor === "a") return document.querySelector("#MediaViewer .MediaViewerActions");
      if (flavor === "k") return document.querySelector(".media-viewer-whole .media-viewer-topbar .media-viewer-buttons");
      return null;
    },

    // Telegram's bars along the bottom of the chat (message box, selection
    // bar), which the progress panel must not cover.
    bottomBars() {
      const selector = flavor === "a" ? ".middle-column-footer, .MessageSelectToolbar" : flavor === "k" ? ".chat-input" : null;
      return selector ? [...document.querySelectorAll(selector)] : [];
    },

    // The full-screen viewer element, so our widgets can live inside it.
    overlay() {
      const selector = flavor === "a" ? "#MediaViewer, #StoryViewer" : ".media-viewer-whole, #stories-viewer";
      return flavor ? shown(document.querySelector(selector)) : null;
    },

    // True once the item is worth saving at full quality.
    ready(media) {
      if (!media?.url) return false;
      const age = seenFor(media.url);
      if (media.kind !== "image") return true;
      const img = media.el;
      if (!img?.complete || !img.naturalWidth) return false;
      return Math.max(img.naturalWidth, img.naturalHeight) > PREVIEW_MAX || age >= MS.config.imageSettleMs;
    },
  };
})();
