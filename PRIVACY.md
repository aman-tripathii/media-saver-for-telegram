# Privacy

Media Saver, the Chrome extension for Telegram Web, collects nothing and sends nothing anywhere.

## What the extension can access

- **Sites:** only `https://web.telegram.org/*`, `https://webk.telegram.org/*` and `https://webz.telegram.org/*`, as declared in [`extension/manifest.json`](extension/manifest.json).
- **Permissions:** none. It cannot see other tabs, your history, your cookies or other sites.

## What it does on Telegram Web

- Looks at the photo, video or audio element in Telegram's open media viewer, story viewer or voice player, to show its buttons and know what to save.
- When you click Save, Save everything or Forward, fetches that element's address to get the file. These are the same media addresses Telegram's page already loads; the request goes to Telegram, or is answered from Telegram's own page cache.
- Writes the file to your disk: into a file you picked in Save As, into a folder you picked, or into your Downloads folder.
- For **Forward as a copy**, keeps the file in the tab's memory until you click **Send to open chat** or **Discard**. Send to open chat pastes it into the message box of the chat you opened. Telegram uploads it only if you then press Send in Telegram's dialog.
- Reads your browser's language list to choose the interface language.
- Stores up to two `localStorage` values on Telegram's site, and only if you change a setting: `media-saver:language` when you pick a language by hand, and `media-saver:corner` when you drag the panel to another corner.

## What it never does

- No analytics, telemetry, crash reporting, advertising or tracking.
- No requests to any server other than the Telegram media addresses above.
- No remote code. Every line that runs is in this repository.
- No reading of message text, contacts, account details, cookies or Telegram's session storage.

## Verify it

The only network call is the `fetch(` in [`extension/src/fetch.js`](extension/src/fetch.js). Search the [`extension/`](extension/) folder for `fetch`, `XMLHttpRequest`, `WebSocket` or `sendBeacon` to confirm. Release zips are built by GitHub Actions from the tagged commit, and each release lists the SHA-256 checksum of its zip.

## Contact

Report privacy concerns as described in [SECURITY.md](SECURITY.md).
