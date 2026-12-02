# Media Saver for Telegram Web (Unofficial)

**Media Saver is a free, open-source Chrome extension that saves the photos, videos and stories you open on Telegram Web at full quality.** It requests no browser permissions, has no servers, and is licensed under the GNU GPL v3.0. It is not affiliated with Telegram.

Version 2.0.2 · published 2 December 2026 · last updated 2 December 2026 · made by [Aman Tripathi](https://github.com/aman-tripathii)

- Download: <https://github.com/aman-tripathii/media-saver-for-telegram/releases/latest>
- Source code: <https://github.com/aman-tripathii/media-saver-for-telegram>
- Website: <https://getmediasaver.vercel.app/>

## The difference

Before a photo finishes loading, Telegram Web shows a blurred placeholder, then a reduced preview. Media Saver waits for the original file, then checks every chunk as it streams to your disk.

| | Saving what is on screen | Media Saver |
|---|---|---|
| What you get | Whatever has loaded: a placeholder or a preview | The original file, once it has fully loaded |
| Large videos | Held in browser memory | Streamed to disk in checked 4 MB chunks |
| A stalled download | Can leave a partial file | Fails with a clear message, nothing half-written |
| Many files | One at a time | Select many, save into one folder in chat order |
| Browser permissions | Depends on the tool | None |

## What it does

- **In the viewer:** Save, Save everything from here, and Send as a copy sit beside Telegram's own buttons.
- **Hover to save:** every photo and video in a chat gets Save and Forward as a copy when you point at it.
- **Select many, save once:** pick a folder once; every selected photo and video lands in it, numbered in chat order. Nothing is overwritten.
- **Forward as a copy:** collect from any chat, open another, press Send to open chat. It goes out as a new message, with no "Forwarded from" header.
- Works on web.telegram.org/a/ and web.telegram.org/k/, in light and dark themes, in English, Hindi, Spanish, Russian and Simplified Chinese.

## Install (about a minute)

Media Saver is not on the Chrome Web Store yet.

1. Download the latest release zip and unzip it somewhere you will keep it.
2. Open `chrome://extensions` and turn on Developer mode.
3. Click Load unpacked and choose the unzipped folder.

Works in Chrome 114 or newer, Edge, Brave, Arc, Opera and Vivaldi. Not Firefox or Safari. Loaded this way it does not update automatically.

## Privacy

| | |
|---|---|
| Browser permissions | None |
| Sites it runs on | web.telegram.org, webk.telegram.org, webz.telegram.org |
| Network requests | Only the media addresses Telegram's own page already uses |
| What it reads | The media on screen and your browser language; never messages, contacts, cookies or session |
| What it stores | Your language and the panel's corner, only if you change them |
| Where files go | Your own disk |

## Questions

### Does it work in chats where saving is turned off?
Yes. It saves the media you have open in Telegram Web, including in channels and groups that turn off saving. Only save what you have the right to keep.

### Does it update itself?
No. Extensions loaded with Load unpacked do not update automatically. Download each new release and replace the folder.

### Does it send my data anywhere?
No. It has no servers and makes no requests except to the media addresses Telegram's own page already uses.
