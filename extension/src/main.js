// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// Starts the extension and keeps the toolbar in step with the page.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];
  if (MS.started || !MS.site.flavor) return;
  MS.started = true;
  console.info(`[Media Saver] ${MS.version} running on Telegram Web ${MS.site.flavor.toUpperCase()}`);

  MS.panel.mount();
  MS.toolbar.mount();
  MS.hover.mount();
  MS.selectbar.mount();

  let queued = false;
  const refresh = () => {
    if (queued) return;
    queued = true;
    setTimeout(() => {
      queued = false;
      MS.toolbar.render();
      MS.selectbar.render();
      MS.hover.render();
      MS.panel.place(); // the viewer it lived in may have closed
    }, 50);
  };
  MS.refresh = refresh;

  // Viewers open, close and swap media through DOM changes...
  new MutationObserver(refresh).observe(document.body, {
    childList: true, subtree: true, attributes: true, attributeFilter: ["src", "class", "open"],
  });
  // ...but a photo finishing its download changes nothing in the DOM.
  document.addEventListener("load", refresh, true);
  // A settled preview counts as ready only after time passes.
  setInterval(() => { if (MS.site.surface()) refresh(); }, MS.config.refreshMs);

  MS.jobs.subscribe(() => MS.panel.render());
  // Telegram switches theme by changing classes on <html>.
  new MutationObserver(MS.applyTheme).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", MS.applyTheme);
  MS.i18n.onChange(() => {
    MS.panel.render();
    MS.toolbar.render();
  });
})();
