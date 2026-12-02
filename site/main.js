// Points the download buttons straight at the newest release zip.
// Without JavaScript, or if GitHub's API is unreachable or rate-limited, every
// button keeps its plain link to the releases/latest page, which always works.
(() => {
  "use strict";

  const button = document.getElementById("download");
  const label = document.getElementById("download-label");
  const meta = document.getElementById("download-meta");
  const repo = button?.dataset.repo;

  const size = (bytes) => bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

  if (repo && window.fetch) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json" },
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((release) => {
        const zip = (release.assets || []).find((a) => /\.zip$/i.test(a.name));
        if (!zip || !/^https:\/\/github\.com\//.test(zip.browser_download_url)) return;
        const version = String(release.tag_name || "").replace(/^v/, "");
        for (const link of [button, ...document.querySelectorAll("a[data-latest]")]) {
          link.href = zip.browser_download_url;
        }
        if (version) label.textContent = `Download v${version}`;
        if (meta && version) {
          meta.textContent = `v${version} · ${size(zip.size)} .zip · Zero permissions · GPL-3.0 · Chrome 114+`;
        }
      })
      .catch(() => { /* keep the releases/latest fallback */ })
      .finally(() => clearTimeout(timer));
  }

  // ── Motion ──────────────────────────────────────────────────────────────
  // Everything below only adds motion. Without JavaScript, or with reduced
  // motion, the page shows its finished, static state.
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;
  root.classList.add("js");

  // Scroll reveals: section heads, notes, steps, ledger rows, facts and prints rise in once.
  if (!reduce && "IntersectionObserver" in window) {
    const groups = [".section-head", ".why > *", ".steps li", ".prints > *", ".facts li", ".ledger dl > div", ".ledger .print", ".verify", ".closing > *", ".stage-wrap"];
    const items = [];
    for (const sel of groups) {
      document.querySelectorAll(sel).forEach((el, i) => {
        el.classList.add("reveal");
        el.style.setProperty("--delay", `${Math.min(i, 5) * 70}ms`);
        items.push(el);
      });
    }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach((el) => io.observe(el));
  }

  // Masthead tightens once the page scrolls.
  const mast = document.querySelector(".masthead");
  const prints = [...document.querySelectorAll(".print")];
  const wide = matchMedia("(min-width: 900px)");
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      mast?.classList.toggle("scrolled", scrollY > 24);
      if (reduce || !wide.matches) return;
      // Parallax: each print drifts a little against the scroll, by its distance from the viewport centre.
      const mid = innerHeight / 2;
      for (const p of prints) {
        const r = p.getBoundingClientRect();
        if (r.bottom < -200 || r.top > innerHeight + 200) continue;
        const d = (r.top + r.height / 2 - mid) / innerHeight;
        p.style.setProperty("--py", `${(d * -38).toFixed(1)}px`);
      }
    });
  };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Cursor tilt and sheen on prints (fine pointers only).
  if (!reduce && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    for (const p of prints) {
      p.addEventListener("pointermove", (ev) => {
        const r = p.getBoundingClientRect();
        const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        p.classList.add("tracking");
        p.style.setProperty("--ry", `${((x - 0.5) * 7).toFixed(2)}deg`);
        p.style.setProperty("--rx", `${((0.5 - y) * 6).toFixed(2)}deg`);
        p.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
        p.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      });
      p.addEventListener("pointerleave", () => {
        p.classList.remove("tracking");
        p.style.setProperty("--rx", "0deg");
        p.style.setProperty("--ry", "0deg");
      });
    }
  }

  // The save demo plays only while it is on screen.
  const stage = document.querySelector(".stage");
  if (stage && !reduce && "IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => stage.classList.toggle("playing", e.isIntersecting), { threshold: 0.3 }).observe(stage);
  }

  // The hero film: muted, plays only while visible, with a Pause control. Reduced motion keeps the poster.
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
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !userPaused) film.play().catch(() => {});
        else if (!e.isIntersecting) film.pause();
      }, { threshold: 0.25 }).observe(film);
    }
  }

  for (const copy of document.querySelectorAll("button[data-copy]")) {
    copy.addEventListener("click", async () => {
      const text = document.getElementById(copy.dataset.copy)?.textContent || "";
      try {
        await navigator.clipboard.writeText(text);
        copy.textContent = "Copied";
      } catch {
        const range = document.createRange();
        range.selectNodeContents(document.getElementById(copy.dataset.copy));
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        copy.textContent = "Selected";
      }
      setTimeout(() => { copy.textContent = "Copy"; }, 1800);
    });
  }
})();
