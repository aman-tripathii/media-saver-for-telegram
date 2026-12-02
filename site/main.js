// Media Saver site. Every effect here is additive: without JavaScript, or with
// reduced motion, the page shows its finished, static state and every link works.
(() => {
  "use strict";

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hasIO = "IntersectionObserver" in window;
  document.documentElement.classList.add("js");

  // ── Download buttons → the newest release zip ───────────────────────────
  // Falls back to the plain releases/latest link if GitHub's API is slow,
  // unreachable or rate-limited.
  const button = document.getElementById("download");
  const label = document.getElementById("download-label");
  const meta = document.getElementById("download-meta");
  const repo = button?.dataset.repo;
  const size = (bytes) => bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
  if (repo && window.fetch) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" }, signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer",
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((release) => {
        const zip = (release.assets || []).find((a) => /\.zip$/i.test(a.name));
        if (!zip || !/^https:\/\/github\.com\//.test(zip.browser_download_url)) return;
        const version = String(release.tag_name || "").replace(/^v/, "");
        for (const link of [button, ...document.querySelectorAll("a[data-latest]")]) link.href = zip.browser_download_url;
        if (version) {
          label.textContent = `Download v${version}`;
          if (meta) meta.textContent = `v${version} · ${size(zip.size)} .zip · Zero permissions · GPL-3.0 · Chrome 114+`;
        }
      })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
  }

  // ── Reveals and "develop" ───────────────────────────────────────────────
  if (!reduce && hasIO) {
    const groups = [".head", ".compare", ".stage-wrap", ".num", ".steps li", ".ledger > div", ".qa details", ".fine", ".close > *"];
    const items = [];
    for (const sel of groups) {
      document.querySelectorAll(sel).forEach((el, i) => {
        if (el.closest(".hero")) return;
        el.classList.add("reveal");
        el.style.setProperty("--delay", `${Math.min(i, 5) * 80}ms`);
        items.push(el);
      });
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach((el) => io.observe(el));

    // Images develop from a flat, blurred preview once they are well into view.
    const dev = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); dev.unobserve(e.target); }
    }, { threshold: 0.45 });
    document.querySelectorAll(".develop").forEach((img) => dev.observe(img));
  } else {
    document.querySelectorAll(".develop").forEach((img) => img.classList.add("in"));
  }

  // ── Bar, film strip pinning ─────────────────────────────────────────────
  const bar = document.querySelector(".bar");
  const strip = document.querySelector(".strip");
  const track = strip?.querySelector(".track");
  const progress = strip?.querySelector(".strip-progress i");
  const wide = matchMedia("(min-width: 901px)");
  let travel = 0;

  const layoutStrip = () => {
    if (!strip || !track) return;
    const pin = !reduce && wide.matches;
    strip.classList.toggle("pinned", pin);
    if (!pin) { strip.style.removeProperty("--strip-h"); track.style.removeProperty("--tx"); travel = 0; return; }
    travel = Math.max(0, track.scrollWidth - innerWidth);
    strip.style.setProperty("--strip-h", `${innerHeight + travel}px`);
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      bar?.classList.toggle("scrolled", scrollY > 24);
      if (travel > 0) {
        const top = strip.getBoundingClientRect().top;
        const p = Math.min(1, Math.max(0, -top / travel));
        track.style.setProperty("--tx", `${(-p * travel).toFixed(1)}px`);
        if (progress) progress.style.width = `${(p * 100).toFixed(1)}%`;
      }
    });
  };
  layoutStrip();
  addEventListener("resize", () => { layoutStrip(); onScroll(); });
  addEventListener("load", () => { layoutStrip(); onScroll(); });
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ── Preview vs original slider ──────────────────────────────────────────
  const compare = document.getElementById("compare");
  const range = document.getElementById("compare-range");
  if (compare && range) {
    let touched = false;
    const set = (v) => compare.style.setProperty("--pos", `${v}%`);
    range.addEventListener("input", () => { touched = true; set(range.value); });
    // One gentle sweep the first time it scrolls into view, so it reads as draggable.
    if (!reduce && hasIO) {
      const once = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        once.disconnect();
        const t0 = performance.now(), D = 2200;
        const step = (now) => {
          if (touched) return;
          const u = Math.min(1, (now - t0) / D);
          const v = 50 + Math.sin(u * Math.PI * 2) * 32 * (1 - u * 0.4);
          set(v.toFixed(1)); range.value = v;
          if (u < 1) requestAnimationFrame(step); else { set(50); range.value = 50; }
        };
        requestAnimationFrame(step);
      }, { threshold: 0.6 });
      once.observe(compare);
    }
  }

  // ── Lightbox tilt toward the cursor (fine pointers) ─────────────────────
  const box = document.querySelector(".lightbox");
  if (box && !reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    box.addEventListener("pointermove", (ev) => {
      const r = box.getBoundingClientRect();
      const x = (ev.clientX - r.left) / r.width - 0.5, y = (ev.clientY - r.top) / r.height - 0.5;
      box.classList.add("tracking");
      box.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
      box.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
    });
    box.addEventListener("pointerleave", () => {
      box.classList.remove("tracking");
      box.style.setProperty("--ry", "0deg"); box.style.setProperty("--rx", "0deg");
    });
  }

  // ── The save demo plays only while visible ──────────────────────────────
  const stage = document.querySelector(".stage");
  if (stage && !reduce && hasIO) {
    new IntersectionObserver(([e]) => stage.classList.toggle("playing", e.isIntersecting), { threshold: 0.3 }).observe(stage);
  }

  // ── Hero film: muted, plays while visible, Pause control, poster under reduced motion
  const film = document.getElementById("hero-film");
  const toggle = document.getElementById("film-toggle");
  if (film && toggle) {
    let userPaused = reduce;
    const sync = () => { toggle.textContent = film.paused ? "Play" : "Pause"; };
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      userPaused = !film.paused;
      if (film.paused) film.play().catch(() => {}); else film.pause();
    });
    film.addEventListener("play", sync);
    film.addEventListener("pause", sync);
    sync();
    if (hasIO) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !userPaused) film.play().catch(() => {});
        else if (!e.isIntersecting) film.pause();
      }, { threshold: 0.25 }).observe(film);
    }
  }

  // ── Copy buttons ────────────────────────────────────────────────────────
  for (const copy of document.querySelectorAll("button[data-copy]")) {
    copy.addEventListener("click", async () => {
      const target = document.getElementById(copy.dataset.copy);
      try {
        await navigator.clipboard.writeText(target?.textContent || "");
        copy.textContent = "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(target);
        const selection = getSelection();
        selection.removeAllRanges(); selection.addRange(range);
        copy.textContent = "Selected";
      }
      setTimeout(() => { copy.textContent = "Copy"; }, 1800);
    });
  }
})();
