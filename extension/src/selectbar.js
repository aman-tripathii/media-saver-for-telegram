// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// "Save selected" and "Forward selected" while messages are selected in the
// chat. They dock into Telegram's selection toolbar, or float above the
// message box when there is none.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];
  const t = (key, vars) => MS.i18n.t(key, vars);

  const CSS = `
    :host { all: initial; }
    .row { display: flex; gap: 8px; align-items: center; }
    button { all: unset; box-sizing: border-box; display: inline-flex; align-items: center; gap: 6px; height: 34px;
      padding: 0 12px 0 10px; border: 1px solid transparent; border-radius: var(--ms-radius-md); cursor: pointer; white-space: nowrap;
      font: 600 13px/1 var(--ms-font); transition: background var(--ms-transition); }
    button:focus-visible { outline: 2px solid var(--ms-primary); outline-offset: 2px; }
    button:disabled { opacity: .5; cursor: default; }
    .save { color: var(--ms-primary-foreground); background: var(--ms-primary); }
    .save:hover { background: var(--ms-primary-hover); }
    .forward { color: var(--ms-text); background: var(--ms-surface-hover); border-color: var(--ms-border); }
    .forward:hover { background: var(--ms-surface); }
    svg { display: block; }
    :host([data-mode="floating"]) .row { padding: 6px; border: 1px solid var(--ms-border); border-radius: var(--ms-radius-lg);
      background: var(--ms-surface); box-shadow: var(--ms-shadow); }
    :host([data-mode="docked"]) .row { margin: 0 6px; }
    /* Narrow windows: icons with accessible names only. */
    @media (max-width: 560px) { .label { display: none; } button { padding: 0 9px; } }`;
  const HTML = `
    <div class="row">
      <button type="button" class="forward"><span class="icon"></span><span class="label"></span></button>
      <button type="button" class="save"><span class="icon"></span><span class="label"></span></button>
    </div>`;

  let ui = null;

  const label = (button, text) => {
    button.querySelector(".label").textContent = text;
    button.setAttribute("aria-label", text);
    button.title = text;
  };

  const render = () => {
    if (!ui) return;
    const count = MS.chat.selecting() ? MS.chat.selectedItems().length : 0;
    const visible = count > 0 && !MS.batch.running;
    const slot = visible ? MS.chat.selectionSlot() : null;
    if (slot) MS.dock(ui.host, slot);
    else MS.place(ui.host, visible, ["bottom: 96px", "left: 50%", "translate: -50% 0"]);
    ui.host.dataset.mode = slot ? "docked" : "floating";
    if (!visible) return;
    label(ui.save, t("saveSelected", { n: count }));
    label(ui.forward, t("forwardSelected", { n: count }));
    ui.save.disabled = ui.forward.disabled = MS.batch.busy;
  };

  const mount = () => {
    if (!MS.chat.supported) return;
    const { host, root } = MS.mountShadow("media-saver-selectbar", CSS, HTML);
    ui = { host, save: root.querySelector(".save"), forward: root.querySelector(".forward") };
    ui.save.querySelector(".icon").innerHTML = MS.icons.saveAll;
    ui.forward.querySelector(".icon").innerHTML = MS.icons.forward;
    // Telegram's own handlers must not see these as clicks on its toolbar.
    root.addEventListener("pointerdown", (event) => event.stopPropagation());
    root.addEventListener("mousedown", (event) => event.stopPropagation());
    ui.save.addEventListener("click", (event) => {
      event.stopPropagation();
      MS.batch.startSelected("save");
    });
    ui.forward.addEventListener("click", (event) => {
      event.stopPropagation();
      MS.batch.startSelected("forward");
    });
    render();
  };

  MS.selectbar = { mount, render };
})();
