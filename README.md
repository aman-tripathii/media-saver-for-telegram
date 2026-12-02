<div align="center">

<img src="extension/icons/icon128.png" width="96" height="96" alt="">

# Media Saver for Telegram Web

Save photos, videos, GIFs, stories and voice messages from Telegram Web, including chats that turn off saving.
Save a whole chat's media into one folder, or forward any item as a copy.

**Chrome extension · zero permissions · no servers of its own · GPL-3.0 licensed**

[Website](https://media-saver-for-telegram.vercel.app) · [Download the latest release](https://github.com/aman-tripathii/media-saver-for-telegram/releases/latest)

</div>

> Unofficial. Not affiliated with, endorsed by, or connected to Telegram.

## What it does

**In the chat**

- **Hover any photo or video** and two small buttons appear in its corner: **Save** and **Forward as a copy**. No need to open it first.
- **Select messages** (right-click, Select) and two buttons join Telegram's selection bar. **Save selected (N)** asks for a folder once and saves every selected photo and video into it, in chat order. **Forward selected (N)** collects them all; open any chat, click **Send to open chat**, and Telegram's send dialog opens with them attached as an album.
- **Forwards add up.** Items you forward from the viewer, from hover, or from a selection wait together until you click Send to open chat, so you can collect from several chats and send once.

Chat bubbles only hold small previews, so for both the extension briefly opens each item in Telegram's viewer, takes the original, and closes it again.

**In the viewer**

When you open a photo, video or GIF, three buttons join Telegram's own toolbar, next to zoom and close. For stories, they float at the top of the screen:

| Button | What it does |
|---|---|
| **Save** (down arrow) | Saves the item you are looking at. Videos open Chrome's Save As dialog; photos go to your Downloads folder. |
| **Save everything from here** (double arrow) | Saves the current item, moves the viewer to the next one, and keeps going until the chat runs out of media or you press it again to stop. You pick a folder once, and files arrive as `0001 - …`, `0002 - …` in viewer order. Existing files are never overwritten. |
| **Forward as a copy** (sage arrow) | Appears once the item has fully loaded. It holds the item; then open any chat and click **Send to open chat** in the panel. Telegram's own send dialog opens with the file attached. |

The floating bar also appears while a voice message plays on `web.telegram.org/k/`, so you can save it.

The **download manager** in the bottom-right corner shows files ready to send, then every download with its file type, progress, speed, Cancel and Retry. It sits above Telegram's message box rather than covering it. **Collapse** shrinks it to a small round launcher that shows what is going on: a progress ring while downloading, a check when done, a terracotta alert if something failed, and a send icon when files are waiting. Click it to reopen the manager. Drag the panel by its header, or drag the pill, and it snaps to the nearest corner and stays there. When everything has finished it shrinks to the pill on its own after 5 seconds and clears itself 30 seconds later. It stays open while anything needs you: a failed download, or files waiting to be sent. **Clear completed** only tidies the list; your saved files stay where they are.

It follows Telegram's own light or dark theme (or your system's, when Telegram's cannot be read), in a quiet sage-and-charcoal look that stays out of Telegram's way.

### Why the details matter

- **Full quality.** Telegram shows a small preview first and swaps in the original. The extension waits for the original before saving or offering Forward.
- **No corrupt files.** Files download in 4 MB chunks. Every chunk is checked: right type, right position, right size. A file that stops arriving fails with a clear message and leaves nothing half-written behind.
- **Large videos stay off your RAM.** With Save As or a folder, video streams straight to disk.
- **Works on both Telegram Web apps:** `web.telegram.org/k/` and `web.telegram.org/a/`.
- **5 languages:** English, हिन्दी, Español, Русский and 简体中文. It follows your browser, or pick one in the panel.

## Why you can trust it

This repository is the whole extension. There is no build step, bundler, minifier or remote code. What you read in [`extension/`](extension/) is exactly what Chrome runs.

| Question | Answer |
|---|---|
| Permissions requested | **None.** The manifest has no `permissions` or `host_permissions`. The build fails if one is added. |
| Sites it runs on | `web.telegram.org`, `webk.telegram.org` and `webz.telegram.org`. Nowhere else. |
| Network requests | Only the media addresses Telegram's own page already uses, to fetch the file you asked for. No analytics, telemetry, update checks or third-party servers. |
| What it reads | The media element in the open viewer, story or voice player, and your browser language. Never your messages, contacts, cookies or session. |
| What it stores | Up to two `localStorage` values on Telegram's site, only if you change them: your language and the panel's corner. |
| Where files go | Your disk: a file you chose, a folder you chose, or your Downloads folder. |

The code is about 2,100 lines across 15 small files in [`extension/src/`](extension/src/), one job each. The only network call is in [`fetch.js`](extension/src/fetch.js). Everything that depends on Telegram's page structure is in [`sites.js`](extension/src/sites.js). Release zips are built by GitHub Actions from the tagged commit and published with a SHA-256 checksum, so you can unzip a release and compare it with the source. See [PRIVACY.md](PRIVACY.md).

## Install

### From a release (recommended)

1. Download `media-saver-for-telegram-<version>.zip` from [Releases](../../releases) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and select the unzipped folder.

### From source

```bash
git clone https://github.com/aman-tripathii/media-saver-for-telegram.git
```

Then use **Load unpacked** on the `extension/` folder. Nothing needs to be built.

Requires Chrome 114 or newer. Edge, Brave, Arc, Opera and Vivaldi work the same way.

## Limits

- **Save selected** and the hover buttons open Telegram's viewer for a moment per item, so you see it flash open and closed. Selected messages scrolled far out of view may not be in the page; scroll through them first if some are skipped.
- **Save everything** follows Telegram's viewer order. Start at the item you want and press the button again when you have enough.
- On a slow connection, a large photo still loading after 4 seconds is saved as shown, which can be the preview. Wait for it to sharpen, or save it on its own.
- **Forward as a copy** sends a new upload without a "Forwarded from" header. The held file stays in the tab's memory until you send or discard it.
- Browsers without folder access (Firefox, Safari) are not supported yet.
- Telegram updates its web apps from time to time. If something stops working, open an issue with your Telegram Web version (`/k/` or `/a/`).

## Respect the people who share

Saving or re-sharing content can break a channel's rules, copyright, or someone's privacy. This tool helps you keep media you are allowed to keep. You are responsible for how you use it.

## Development

Requires Node.js 22+.

```bash
npm ci
npx playwright-core install chromium   # or set CHROME_PATH to an installed Chrome
npm run check                           # syntax and manifest checks
npm test                                # browser tests against fake Telegram pages
npm run build                           # zips extension/ into dist/
```

The tests load the extension into simulated Telegram pages backed by a fake media server with real Range-request behaviour. No Telegram account is needed. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Contributing

Issues and pull requests are welcome, including your first open source contribution. The [contributing guide](CONTRIBUTING.md) covers setting up, testing against fake Telegram pages and opening a pull request.

- [Report a bug](https://github.com/aman-tripathii/media-saver-for-telegram/issues/new?template=bug_report.yml)
- [Suggest a feature](https://github.com/aman-tripathii/media-saver-for-telegram/issues/new?template=feature_request.yml)
- [Report a security problem privately](https://github.com/aman-tripathii/media-saver-for-telegram/security/advisories/new)

The short version: no permissions, no new network destinations, no remote code or runtime dependencies, and a test for every behaviour change. Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

Copyright © 2026 Aman Tripathi.

Media Saver for Telegram Web is free software under the [GNU General Public License v3.0](LICENSE). You can use, study, change and share it. If you share a changed version, or an extension built from this code, you must release its source code under the same license.

**Name and icon.** The license covers the code, not the Media Saver name or its icon. If you publish a fork, give it its own name and icon, so nobody mistakes it for Media Saver.
