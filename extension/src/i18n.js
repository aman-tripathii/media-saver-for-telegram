// Media Saver: saves media from Telegram Web
// SPDX-License-Identifier: GPL-3.0-only
//
// Interface text. "auto" follows the browser's language list.
(() => {
  "use strict";
  const MS = globalThis[Symbol.for("media-saver")];
  const STORE_KEY = "media-saver:language";

  const STRINGS = {
    en: {
      save: "Save", saveAll: "Save everything from here", stopAll: "Stop saving everything",
      forward: "Forward as a copy",
      title: "Media Saver", activeCount: "{n} active", collapse: "Collapse", expand: "Expand",
      clear: "Clear completed", language: "Language", auto: "Browser default",
      waiting: "Queued", running: "Downloading", done: "Saved", held: "Ready to send",
      handed: "In Downloads", failed: "Failed", cancelled: "Cancelled",
      cancel: "Cancel", retry: "Retry", remove: "Remove from list",
      batchRunning: "Saving everything: {n} so far", batchFinished: "Saved everything: {n} items",
      batchStopped: "Stopped after {n} items", stop: "Stop",
      saveSelected: "Save selected ({n})", selectedRunning: "Saving selected: {n} of {total}",
      selectedFinished: "Saved {n} of {total} selected",
      forwardSelected: "Forward selected ({n})", forwardRunning: "Preparing to forward: {n} of {total}",
      forwardFinished: "Prepared {n} of {total} to forward", heldFiles: "Ready to send: {n} files",
      pillActive: "Media Saver: {n} active", pillDone: "Media Saver: all done",
      dragHint: "Drag to move to another corner",
      heldFile: "Ready to send: {name}", sendHere: "Send to open chat", discard: "Discard",
      needChat: "Close the viewer and open a chat first",
      err_http: "The server answered {status}", err_type: "Expected {kind}, got {type}",
      err_range: "The server sent the wrong part of the file", err_short: "The file ended early",
      err_long: "The file is bigger than announced", err_stall: "No data for {s} seconds",
      err_other: "{message}",
      subtitle: "Download manager", settings: "Settings", queue: "Download queue", nFiles: "{n} files", oneFile: "1 file", allDone: "All done", clearHint: "Removes finished entries from this list. Saved files stay where they are.", pillFailed: "Media Saver: a download failed", pillHeld: "Media Saver: {n} ready to send",
    },
    hi: {
      save: "सेव करें", saveAll: "यहाँ से सब कुछ सेव करें", stopAll: "सब सेव करना रोकें",
      forward: "कॉपी के रूप में फ़ॉरवर्ड करें",
      title: "Media Saver", activeCount: "{n} चालू", collapse: "छोटा करें", expand: "बड़ा करें",
      clear: "पूरे हुए हटाएँ", language: "भाषा", auto: "ब्राउज़र की भाषा",
      waiting: "कतार में", running: "डाउनलोड हो रहा है", done: "सेव हो गया", held: "भेजने के लिए तैयार",
      handed: "डाउनलोड में", failed: "विफल", cancelled: "रद्द",
      cancel: "रद्द करें", retry: "फिर कोशिश करें", remove: "सूची से हटाएँ",
      batchRunning: "सब सेव हो रहा है: अब तक {n}", batchFinished: "सब सेव हो गया: {n} आइटम",
      batchStopped: "{n} आइटम के बाद रोका गया", stop: "रोकें",
      saveSelected: "चुने हुए सेव करें ({n})", selectedRunning: "चुने हुए सेव हो रहे हैं: {total} में से {n}",
      selectedFinished: "{total} में से {n} चुने हुए सेव हुए",
      forwardSelected: "चुने हुए फ़ॉरवर्ड करें ({n})", forwardRunning: "फ़ॉरवर्ड की तैयारी: {total} में से {n}",
      forwardFinished: "{total} में से {n} फ़ॉरवर्ड के लिए तैयार", heldFiles: "भेजने के लिए तैयार: {n} फ़ाइलें",
      pillActive: "Media Saver: {n} चालू", pillDone: "Media Saver: सब पूरा",
      dragHint: "दूसरे कोने में ले जाने के लिए खींचें",
      heldFile: "भेजने के लिए तैयार: {name}", sendHere: "खुली चैट में भेजें", discard: "छोड़ें",
      needChat: "पहले व्यूअर बंद करें और कोई चैट खोलें",
      err_http: "सर्वर का जवाब {status}", err_type: "{kind} चाहिए था, मिला {type}",
      err_range: "सर्वर ने फ़ाइल का गलत हिस्सा भेजा", err_short: "फ़ाइल बीच में खत्म हो गई",
      err_long: "फ़ाइल बताए गए आकार से बड़ी है", err_stall: "{s} सेकंड से कोई डेटा नहीं",
      err_other: "{message}",
      subtitle: "डाउनलोड मैनेजर", settings: "सेटिंग्स", queue: "डाउनलोड कतार", nFiles: "{n} फ़ाइलें", oneFile: "1 फ़ाइल", allDone: "सब पूरा", clearHint: "इस सूची से पूरे हुए आइटम हटाता है। सेव की गई फ़ाइलें अपनी जगह रहती हैं।", pillFailed: "Media Saver: एक डाउनलोड विफल", pillHeld: "Media Saver: {n} भेजने के लिए तैयार",
    },
    es: {
      save: "Guardar", saveAll: "Guardar todo desde aquí", stopAll: "Dejar de guardar todo",
      forward: "Reenviar como copia",
      title: "Media Saver", activeCount: "{n} en curso", collapse: "Contraer", expand: "Expandir",
      clear: "Quitar completados", language: "Idioma", auto: "Idioma del navegador",
      waiting: "En cola", running: "Descargando", done: "Guardado", held: "Listo para enviar",
      handed: "En Descargas", failed: "Error", cancelled: "Cancelado",
      cancel: "Cancelar", retry: "Reintentar", remove: "Quitar de la lista",
      batchRunning: "Guardando todo: {n} por ahora", batchFinished: "Todo guardado: {n} elementos",
      batchStopped: "Detenido tras {n} elementos", stop: "Detener",
      saveSelected: "Guardar selección ({n})", selectedRunning: "Guardando selección: {n} de {total}",
      selectedFinished: "Guardados {n} de {total} seleccionados",
      forwardSelected: "Reenviar selección ({n})", forwardRunning: "Preparando reenvío: {n} de {total}",
      forwardFinished: "Listos para reenviar: {n} de {total}", heldFiles: "Listo para enviar: {n} archivos",
      pillActive: "Media Saver: {n} en curso", pillDone: "Media Saver: todo listo",
      dragHint: "Arrastra para moverlo a otra esquina",
      heldFile: "Listo para enviar: {name}", sendHere: "Enviar al chat abierto", discard: "Descartar",
      needChat: "Cierra el visor y abre un chat primero",
      err_http: "El servidor respondió {status}", err_type: "Se esperaba {kind}, llegó {type}",
      err_range: "El servidor envió una parte equivocada del archivo", err_short: "El archivo terminó antes de tiempo",
      err_long: "El archivo es más grande de lo anunciado", err_stall: "Sin datos durante {s} segundos",
      err_other: "{message}",
      subtitle: "Gestor de descargas", settings: "Ajustes", queue: "Cola de descargas", nFiles: "{n} archivos", oneFile: "1 archivo", allDone: "Todo listo", clearHint: "Quita los elementos terminados de esta lista. Los archivos guardados se quedan donde están.", pillFailed: "Media Saver: falló una descarga", pillHeld: "Media Saver: {n} listos para enviar",
    },
    ru: {
      save: "Сохранить", saveAll: "Сохранить всё отсюда", stopAll: "Остановить сохранение",
      forward: "Переслать копией",
      title: "Media Saver", activeCount: "Активно: {n}", collapse: "Свернуть", expand: "Развернуть",
      clear: "Убрать завершённые", language: "Язык", auto: "Как в браузере",
      waiting: "В очереди", running: "Загрузка", done: "Сохранено", held: "Готово к отправке",
      handed: "В загрузках", failed: "Ошибка", cancelled: "Отменено",
      cancel: "Отмена", retry: "Повторить", remove: "Убрать из списка",
      batchRunning: "Сохраняю всё: уже {n}", batchFinished: "Всё сохранено: {n} шт.",
      batchStopped: "Остановлено после {n} шт.", stop: "Стоп",
      saveSelected: "Сохранить выбранное ({n})", selectedRunning: "Сохраняю выбранное: {n} из {total}",
      selectedFinished: "Сохранено {n} из {total} выбранных",
      forwardSelected: "Переслать выбранное ({n})", forwardRunning: "Готовлю к пересылке: {n} из {total}",
      forwardFinished: "Готово к пересылке: {n} из {total}", heldFiles: "Готово к отправке: файлов {n}",
      pillActive: "Media Saver: активно {n}", pillDone: "Media Saver: всё готово",
      dragHint: "Перетащите в другой угол",
      heldFile: "Готово к отправке: {name}", sendHere: "Отправить в открытый чат", discard: "Сбросить",
      needChat: "Закройте просмотр и откройте чат",
      err_http: "Сервер ответил {status}", err_type: "Ожидался тип {kind}, получен {type}",
      err_range: "Сервер прислал не ту часть файла", err_short: "Файл оборвался",
      err_long: "Файл больше заявленного размера", err_stall: "Нет данных {s} с",
      err_other: "{message}",
      subtitle: "Менеджер загрузок", settings: "Настройки", queue: "Очередь загрузок", nFiles: "Файлов: {n}", oneFile: "Файлов: 1", allDone: "Всё готово", clearHint: "Убирает завершённые записи из списка. Сохранённые файлы остаются на месте.", pillFailed: "Media Saver: загрузка не удалась", pillHeld: "Media Saver: готово к отправке: {n}",
    },
    "zh-CN": {
      save: "保存", saveAll: "从这里开始全部保存", stopAll: "停止全部保存",
      forward: "以副本转发",
      title: "Media Saver", activeCount: "{n} 个进行中", collapse: "收起", expand: "展开",
      clear: "清除已完成", language: "语言", auto: "跟随浏览器",
      waiting: "排队中", running: "下载中", done: "已保存", held: "可发送",
      handed: "已在下载中", failed: "失败", cancelled: "已取消",
      cancel: "取消", retry: "重试", remove: "从列表移除",
      batchRunning: "正在全部保存：已有 {n} 个", batchFinished: "全部保存完成：{n} 个",
      batchStopped: "已在 {n} 个后停止", stop: "停止",
      saveSelected: "保存所选（{n}）", selectedRunning: "正在保存所选：第 {n} 个，共 {total} 个",
      selectedFinished: "已保存所选 {total} 个中的 {n} 个",
      forwardSelected: "转发所选（{n}）", forwardRunning: "正在准备转发：第 {n} 个，共 {total} 个",
      forwardFinished: "已准备转发 {total} 个中的 {n} 个", heldFiles: "可发送：{n} 个文件",
      pillActive: "Media Saver：{n} 个进行中", pillDone: "Media Saver：全部完成",
      dragHint: "拖动到其他角落",
      heldFile: "可发送：{name}", sendHere: "发送到当前聊天", discard: "丢弃",
      needChat: "请先关闭查看器并打开一个聊天",
      err_http: "服务器返回 {status}", err_type: "需要 {kind}，收到 {type}",
      err_range: "服务器发送了错误的文件片段", err_short: "文件提前结束",
      err_long: "文件比声明的更大", err_stall: "{s} 秒内没有收到数据",
      err_other: "{message}",
      subtitle: "下载管理器", settings: "设置", queue: "下载队列", nFiles: "{n} 个文件", oneFile: "1 个文件", allDone: "全部完成", clearHint: "从列表中移除已完成的项目，已保存的文件不受影响。", pillFailed: "Media Saver：有下载失败", pillHeld: "Media Saver：{n} 个可发送",
    },
  };
  const NAMES = { en: "English", hi: "हिन्दी", es: "Español", ru: "Русский", "zh-CN": "简体中文" };

  const readPreference = () => {
    try {
      const value = localStorage.getItem(STORE_KEY);
      return value && STRINGS[value] ? value : "auto";
    } catch {
      return "auto";
    }
  };
  const resolve = (preference) => {
    if (preference !== "auto") return preference;
    const tags = navigator.languages?.length ? navigator.languages : [navigator.language];
    for (const tag of tags) {
      const lower = String(tag || "").toLowerCase();
      if (lower.startsWith("zh")) return "zh-CN";
      const base = lower.split("-")[0];
      if (STRINGS[base]) return base;
    }
    return "en";
  };

  let preference = readPreference();
  let lang = resolve(preference);
  const listeners = new Set();
  const changed = () => listeners.forEach((fn) => fn());

  MS.i18n = {
    strings: STRINGS,
    names: NAMES,
    get lang() { return lang; },
    get preference() { return preference; },
    t(key, vars = {}) {
      const text = STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
      return text.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match));
    },
    choose(value) {
      preference = STRINGS[value] ? value : "auto";
      try {
        if (preference === "auto") localStorage.removeItem(STORE_KEY);
        else localStorage.setItem(STORE_KEY, preference);
      } catch {
        // Storage may be blocked; the choice still applies to this page.
      }
      lang = resolve(preference);
      changed();
    },
    onChange(fn) { listeners.add(fn); },
  };

  addEventListener("languagechange", () => {
    if (preference !== "auto") return;
    lang = resolve(preference);
    changed();
  });
})();
