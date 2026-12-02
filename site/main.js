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
