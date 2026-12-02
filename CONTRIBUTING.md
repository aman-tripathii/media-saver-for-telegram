# Contributing

Thanks for helping. Bug reports, fixes, translations and tests are all welcome.

## Ground rules

These keep the extension trustworthy. Pull requests that break them will not be merged.

1. **No permissions.** Do not add `permissions`, `host_permissions` or new `matches` to the manifest. `npm run check` fails if you do.
2. **No new network destinations.** The only `fetch` is in `extension/src/fetch.js`, for media addresses Telegram's page already uses.
3. **No remote code and no runtime dependencies.** Everything that runs lives in `extension/`, readable as written. No bundlers, minifiers or CDN scripts.
4. **No data collection** of any kind.
5. **Original work only.** Contributions are released under the GNU GPL v3.0, the project's licence. Do not paste code you did not write, or code under a licence that is not compatible with GPL-3.0.

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## How the code is organised

| File | Job |
|---|---|
| `core.js` | Shared namespace, settings, helpers |
| `i18n.js` | Interface text in every language |
| `names.js` | Safe file names |
| `fetch.js` | Chunked, checked downloading (the only network code) |
| `jobs.js` | Download queue and save targets |
| `sites.js` | Telegram's viewers: what is shown, Next, readiness |
| `chat.js` | Telegram's chat: hovered and selected media, opening an item in the viewer |
| `ui.js` | Design tokens (Earthy Olive), icons, theme, placement |
| `panel.js` | Progress panel |
| `toolbar.js` | Viewer buttons (docked in Telegram's toolbar, or floating) |
| `hover.js` | Save and Forward over chat media |
| `selectbar.js` | Save selected |
| `batch.js` | Save everything from here |
| `forward.js` | Forward as a copy |
| `main.js` | Start-up and page watching |

When Telegram changes its markup, the fix almost always belongs in `sites.js` or `chat.js`.

## Reporting a bug

Open an issue with the **Bug report** form. It asks for:

- extension version and browser version
- Telegram Web version: `web.telegram.org/k/` or `web.telegram.org/a/`
- what you clicked, what you expected, and what happened
- messages starting with `[Media Saver]` from DevTools (F12, Console tab)

## Making a change

```bash
npm ci
npx playwright-core install chromium   # or: export CHROME_PATH="/path/to/Chrome"
npm run check
npm test
```

- Add or update a test in `tests/` for every behaviour change. Tests use fake Telegram pages, so no account is needed.
- After changing a file, click the reload icon on the extension card in `chrome://extensions`, and try it on both `/k/` and `/a/`.
- Keep the version in `extension/manifest.json` and `package.json` the same. Maintainers bump it when releasing.

## Design

Colours, radii and spacing are the tokens at the top of `extension/src/ui.js`, scoped to each widget's Shadow DOM. Change a token there, not in a component. `npm test` checks WCAG AA contrast for text and buttons in both themes. The logo source is `design/logo.svg` (and `design/logo-16.svg` for the toolbar size); run `node scripts/render-icons.cjs` after changing either. Store screenshots come from `node scripts/store-assets.cjs`; the link-preview image (`site/assets/og.jpg`) and the store promo tiles from `node scripts/brand-assets.cjs`, which uses the site's fonts and `design/film/still.jpg`.

## Translations

Add the language to `STRINGS` and `NAMES` in `extension/src/i18n.js`. Keep every English key and every `{placeholder}`. `npm test` checks this.

## Releasing (maintainers)

1. Bump `version` in `extension/manifest.json`, `package.json` and `MS.version` in `extension/src/core.js`.
2. Commit, then tag `vX.Y.Z` and push the tag.
3. The Release workflow tests, builds the zip from that commit, and publishes it with `SHA256SUMS.txt`.

## Website (maintainers)

`site/` is a static page with no build step, deployed on Vercel (project Root Directory: `site`). Preview it with any static server, for example `python3 -m http.server -d site`. Deploy with `vercel deploy --prod` from the repository root. `site/vercel.json` holds the security headers; keep its CSP in step with what the page loads.
