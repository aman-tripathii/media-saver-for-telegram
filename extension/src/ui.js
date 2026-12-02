// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// Design tokens, icons, theme and placement for the extension's own isolated
// (Shadow DOM) widgets. Nothing here touches Telegram's styles.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];

  // Lucide-style line icons, drawn at 18px with a 1.8px stroke.
  const svg = (body) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" ` +
    `stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

  MS.icons = {
    save: svg('<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 16v4h16v-4"/>'),
    saveAll: svg('<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>'),
    stop: svg('<rect x="6" y="6" width="12" height="12" rx="2.5"/>'),
    forward: svg('<path d="m14 5 7 7-7 7v-5h-3c-4 0-7 2-8 5 0-7 3-11 11-11z"/>'),
    x: svg('<path d="m6 6 12 12M18 6 6 18"/>'),
    check: svg('<path d="m5 12 4 4L19 6"/>'),
    alert: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v6"/><path d="M12 17h.01"/>'),
    settings: svg('<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>'),
    chevron: svg('<path d="m6 9 6 6 6-6"/>'),
    image: svg('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="8.5" cy="8.5" r="1.8"/><path d="m3 17 6-6 4 4 3-3 5 5"/>'),
    video: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4"/>'),
    audio: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
    files: svg('<rect x="7" y="7" width="14" height="14" rx="2.5"/><path d="M17 7V5.5A2.5 2.5 0 0 0 14.5 3h-9A2.5 2.5 0 0 0 3 5.5v9A2.5 2.5 0 0 0 5.5 17H7"/>'),
    trash: svg('<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="m6 7 1 14h10l1-14"/>'),
    retry: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>'),
  };

  // The Media Stack mark, for the panel header.
  MS.logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80" width="32" height="32" aria-hidden="true" focusable="false">' +
    '<rect width="80" height="80" rx="20" fill="#394B38"/><rect x="18" y="14" width="34" height="34" rx="6" stroke="#82977A" stroke-width="2.5" fill="none"/>' +
    '<rect x="28" y="24" width="34" height="40" rx="7" fill="#394B38" stroke="#C0D0AF" stroke-width="3"/>' +
    '<path d="M45 33 V53 M37 45 L45 53 L53 45" stroke="#C0D0AF" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // Earthy Olive design tokens, scoped to each widget's shadow root.
  const TOKENS = `
    :host {
      --ms-bg: #1B201C; --ms-surface: #252C27; --ms-surface-hover: #303A31; --ms-border: #3D483E;
      --ms-primary: #ADBF9D; --ms-primary-hover: #C3D2B7; --ms-primary-foreground: #263122;
      --ms-text: #F0EFE7; --ms-text-secondary: #A6B2A3;
      --ms-success: #ADBF9D; --ms-warning: #D7BC88; --ms-error: #D6A18E;
      --ms-overlay: rgba(37, 44, 39, .9); --ms-overlay-border: rgba(255, 255, 255, .14); --ms-overlay-text: #F0EFE7;
      --ms-font: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      --ms-radius-sm: 6px; --ms-radius-md: 8px; --ms-radius-lg: 14px; --ms-radius-pill: 999px;
      --ms-shadow: 0 8px 32px rgba(0, 0, 0, .28); --ms-transition: 150ms ease;
      color-scheme: dark;
    }
    :host([data-ms-theme="light"]) {
      --ms-bg: #E8E7DE; --ms-surface: #F7F6EF; --ms-surface-hover: #E7EBE0; --ms-border: #D5D9CE;
      --ms-primary: #536D4C; --ms-primary-hover: #435B3D; --ms-primary-foreground: #FFFFFF;
      --ms-text: #29362A; --ms-text-secondary: #5E6C5A; /* #647260 in the handoff; darkened to pass AA on surface-hover */
      --ms-success: #536D4C; --ms-warning: #87652E; --ms-error: #A34F40;
      --ms-shadow: 0 8px 32px rgba(30, 40, 25, .12);
      color-scheme: light;
    }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }`;

  // Follows Telegram's own theme where it can be read (A marks <html> with
  // theme-dark / theme-light, K adds "night" in dark mode), else the system.
  MS.theme = () => {
    const root = document.documentElement.classList;
    if (MS.site.flavor === "a" && (root.contains("theme-dark") || root.contains("theme-light"))) {
      return root.contains("theme-dark") ? "dark" : "light";
    }
    if (MS.site.flavor === "k") return root.contains("night") ? "dark" : "light";
    return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  };
  const hosts = new Set();
  MS.applyTheme = () => {
    const theme = MS.theme();
    for (const host of hosts) if (host.dataset.msTheme !== theme) host.dataset.msTheme = theme;
  };

  // Creates <tag> on the root element with an open shadow root holding `html`.
  MS.mountShadow = (tag, css, html) => {
    const host = document.createElement(tag);
    host.popover = "manual";
    host.dataset.msTheme = MS.theme();
    hosts.add(host);
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `<style>${TOKENS}${css}</style>${html}`;
    document.documentElement.append(host);
    return { host, root };
  };

  // Telegram opens some viewers as modal <dialog>s. Those sit in the browser's
  // top layer, above any z-index, and make the rest of the page inert. So while
  // one is open the widget moves inside it (staying clickable) and shows as a
  // popover (joining the top layer above the dialog).
  const topModal = () => {
    const open = [...document.querySelectorAll("dialog[open]")].filter((dialog) => dialog.matches(":modal"));
    return open[open.length - 1] || null;
  };
  // Page CSS can target any element, including ours (for example a rule for
  // "#MediaViewer > *"). Inline !important declarations beat every page rule,
  // so position, stacking and opacity are pinned here.
  const PINNED = [
    "all: initial", "position: fixed", "inset: auto", "margin: 0", "padding: 0", "border: 0",
    "z-index: 2147483647", "opacity: 1", "visibility: visible", "pointer-events: auto",
    "transform: none", "filter: none", "transition: none", "animation: none",
    "background: transparent", "overflow: visible", "width: auto", "height: auto",
  ];
  const pin = (host, rules) => {
    host.style.cssText = [...PINNED, ...rules].map((rule) => `${rule} !important`).join("; ");
  };

  // Puts the widget at the start of one of Telegram's own toolbars, in the
  // normal layout flow, so it sits next to Telegram's buttons.
  MS.dock = (host, container) => {
    if (host.parentNode !== container || container.firstElementChild !== host) container.prepend(host);
    if (host.matches?.(":popover-open")) host.hidePopover();
    host.hidden = false;
    pin(host, ["position: relative", "display: block", "flex: none", "align-self: center"]);
  };

  // The top layer stacks in opening order, so a popover shown before a modal
  // opened ends up underneath it. Remember which modal each widget was raised
  // over, and raise it again when a newer one appears.
  const raisedOver = new WeakMap();

  MS.place = (host, visible, position) => {
    const modal = topModal();
    const parent = modal || MS.site.overlay() || document.documentElement;
    if (host.parentNode !== parent) parent.append(host); // moving a popover closes it
    host.hidden = !visible;
    pin(host, [...position, visible ? "display: block" : "display: none"]);
    if (typeof host.showPopover !== "function") return;
    if (!visible) {
      if (host.matches(":popover-open")) host.hidePopover();
      return;
    }
    if (host.matches(":popover-open") && raisedOver.get(host) !== modal) host.hidePopover();
    if (!host.matches(":popover-open")) host.showPopover();
    raisedOver.set(host, modal);
  };
})();
