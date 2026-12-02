// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// Picks a safe file name for a download.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];

  // Extensions per content type; the first one is used when a name has none.
  const EXTENSIONS = {
    "image/jpeg": ["jpg", "jpeg"], "image/png": ["png"], "image/webp": ["webp"],
    "image/gif": ["gif"], "image/avif": ["avif"], "image/heic": ["heic"],
    "video/mp4": ["mp4", "m4v"], "video/webm": ["webm"], "video/quicktime": ["mov"],
    "video/x-matroska": ["mkv"], "audio/ogg": ["ogg", "oga", "opus"], "audio/mpeg": ["mp3"],
    "audio/mp4": ["m4a"], "audio/webm": ["weba"], "audio/aac": ["aac"], "audio/wav": ["wav"],
  };
  const FALLBACK = { image: "jpg", video: "mp4", audio: "ogg" };
  const UNSAFE = /[\u0000-\u001f\u007f<>:"/\\|?*]/g;

  const shortHash = (text) => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return (h >>> 0).toString(36).slice(0, 6);
  };
  const timestamp = () => {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  };

  // WebK streams documents from ".../stream/<URI-encoded JSON>", and that JSON
  // can carry the original file name. Other URLs may end in a real file name.
  const nameFromUrl = (url) => {
    let last;
    try {
      last = decodeURIComponent(new URL(url, location.href).pathname.split("/").pop() || "");
    } catch {
      return "";
    }
    if (last.startsWith("{")) {
      try {
        const info = JSON.parse(last);
        return typeof info.fileName === "string" ? info.fileName : "";
      } catch {
        return "";
      }
    }
    return /\.[a-z0-9]{2,5}$/i.test(last) ? last : "";
  };

  MS.fileName = (url, type, kind) => {
    let name = nameFromUrl(url) || `telegram-${kind}-${timestamp()}-${shortHash(url)}`;
    name = name.replace(UNSAFE, "_").replace(/^[.\s]+/, "").slice(0, 180) || `telegram-${kind}`;
    const dot = name.lastIndexOf(".");
    const stem = dot > 0 ? name.slice(0, dot) : name;
    const current = dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
    const allowed = EXTENSIONS[String(type || "").toLowerCase()];
    if (allowed) return allowed.includes(current) ? name : `${stem}.${allowed[0]}`;
    if (type) return current ? name : `${name}.bin`;
    return current ? name : `${name}.${FALLBACK[kind] || "bin"}`;
  };
})();
