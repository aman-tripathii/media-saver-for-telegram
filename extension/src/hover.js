// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// Save and Forward buttons that appear over a photo or video in the chat when
// the pointer rests on it. They float above the chat instead of being inserted
// into Telegram's bubbles, so Telegram's layout is untouched.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];
  const t = (key, vars) => MS.i18n.t(key, vars);
  const SIZE = 32;
  const PAD = 2;
  const GAP = 8;
  const WIDTH = SIZE * 2 + PAD * 2 + 3 + 2; // two buttons, padding, divider, border

  const CSS = `
    :host { all: initial; }
    /* One compact translucent pill, readable over any photo. */
    .bar { display: flex; align-items: center; padding: ${PAD}px; border-radius: var(--ms-radius-pill);
      border: 1px solid var(--ms-overlay-border); background: var(--ms-overlay); box-shadow: 0 2px 12px rgba(0, 0, 0, .3);
      -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }
    button { all: unset; box-sizing: border-box; width: ${SIZE}px; height: ${SIZE}px; display: grid; place-items: center;
      border-radius: 50%; color: var(--ms-overlay-text); cursor: pointer; transition: background var(--ms-transition); }
    button:hover { background: rgba(255, 255, 255, .12); }
    button:focus-visible { outline: 2px solid var(--ms-primary); outline-offset: 1px; }
    button:disabled { opacity: .5; cursor: progress; }
    .divider { width: 1px; height: 18px; margin: 0 1px; background: var(--ms-overlay-border); }
    svg { display: block; }`;
  const HTML = `<div class="bar"><button type="button" class="save"></button><span class="divider"></span><button type="button" class="forward"></button></div>`;

  let ui = null;
  let item = null; // the chat item the buttons belong to
  let box = null;  // its element, for positioning

  const show = (nextItem, nextBox) => {
    item = nextItem;
    box = nextBox;
    render();
  };
  const hide = () => {
    if (!item) return;
    item = null;
    box = null;
    render();
  };

  const render = () => {
    if (!ui) return;
    const visible = Boolean(item && box?.isConnected) && !MS.batch.running && !MS.chat.selecting() && !MS.site.surface();
    let position = [];
    if (visible) {
      const r = box.getBoundingClientRect();
      position = [`top: ${Math.round(r.top + GAP)}px`, `left: ${Math.round(Math.max(r.left + GAP, r.right - WIDTH - GAP))}px`];
    }
    MS.place(ui.host, visible, position);
    if (!visible) return;
    const busy = MS.batch.busy;
    for (const [button, key] of [[ui.save, "save"], [ui.forward, "forward"]]) {
      button.disabled = busy;
      button.title = t(key);
      button.setAttribute("aria-label", t(key));
    }
  };

  const mount = () => {
    if (!MS.chat.supported) return;
    const { host, root } = MS.mountShadow("media-saver-hover", CSS, HTML);
    ui = { host, save: root.querySelector(".save"), forward: root.querySelector(".forward") };
    ui.save.innerHTML = MS.icons.save;
    ui.forward.innerHTML = MS.icons.forward;
    ui.save.addEventListener("click", () => item && MS.batch.grabOne(item, "save"));
    ui.forward.addEventListener("click", () => item && MS.batch.grabOne(item, "forward"));

    document.addEventListener("mouseover", (event) => {
      if (event.composedPath().includes(host)) return; // moving onto our own buttons
      const found = MS.chat.itemAt(event.target);
      if (found) show(found, MS.chat.boxOf(found));
      else hide();
    }, true);
    document.addEventListener("mouseleave", hide);
    addEventListener("scroll", () => render(), true);
    addEventListener("resize", () => render());
    render();
  };

  MS.hover = { mount, render, get item() { return item; } };
})();
