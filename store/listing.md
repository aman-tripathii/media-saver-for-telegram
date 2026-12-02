# Chrome Web Store listing

Copy each field into the Developer Dashboard (Store listing tab).

## Name (11 of 75 characters)

```
Media Saver
```

The name leaves out "Telegram" on purpose: Telegram's API terms ask third-party apps not to put "Telegram" in their title unless it is preceded by "Unofficial" (https://core.telegram.org/api/terms). Telegram appears only descriptively, in the summary and description, with a clear "not affiliated" line.

## Summary (130 of 132 characters)

```
Save photos, videos and stories from Telegram Web at full quality: hover, multi-select, batch save. Zero permissions. Open source.
```

## Category

Productivity → Tools. (Check the dashboard's current list; pick the closest "Tools" entry.)

## Language

English

## Description

```
Save photos, videos, GIFs, stories and voice messages from Telegram Web at their original quality, including chats where saving is turned off.

IN THE CHAT
• Hover any photo or video and two small buttons appear: Save and Forward as a copy. No need to open it first.
• Select messages and click "Save selected". Choose a folder once and every selected photo and video lands in it, numbered in chat order.

IN THE VIEWER
• Save, Save everything from here, and Send as a copy sit right next to the viewer's own buttons.
• "Save everything from here" steps through the chat's media and saves each item into one folder. Existing files are never overwritten.
• Stories get a small floating bar with the same actions, and so do voice messages on web.telegram.org/k.

FORWARD AS A COPY
Collect items from any chat, open another chat and click "Send to open chat". Telegram's own send dialog opens with the files attached, so you add a caption and send as usual. It goes out as a new message, without a "Forwarded from" header.

FULL QUALITY, NO BROKEN FILES
• Telegram shows a small preview first. Media Saver waits for the original before saving.
• Large videos stream straight to disk in checked chunks. A download that stalls or arrives incomplete fails with a clear message instead of leaving a corrupt file.
• A download manager shows progress, speed, cancel and retry, and folds into a small launcher when you are done.

PRIVATE BY DESIGN
• No browser permissions. It runs only on Telegram Web.
• No data collected. No analytics, trackers or remote code.
• Your files go only to your own disk.
• Open source, with release files you can verify against the code.

WORKS WITH
Both versions of Telegram Web (web.telegram.org/k and web.telegram.org/a), light and dark themes, in English, हिन्दी, Español, Русский and 简体中文.

Please respect the people who share content. Only save what you have the right to keep.

Media Saver is an independent, open-source project. It is not affiliated with, endorsed by, or connected to Telegram.
```

## Images (all in `store/assets/`)

| Field | File | Size |
|---|---|---|
| Store icon | `store-icon-128.png` | 128×128 (96px artwork, transparent padding) |
| Screenshot 1 | `screenshot-1.jpg` | 1280×800 · Save at full quality (viewer) |
| Screenshot 2 | `screenshot-2.jpg` | 1280×800 · Hover to save |
| Screenshot 3 | `screenshot-3.jpg` | 1280×800 · Select many, save once |
| Screenshot 4 | `screenshot-4.jpg` | 1280×800 · Forward as a copy |
| Screenshot 5 | `screenshot-5.jpg` | 1280×800 · Private by design (light theme) |
| Small promo tile | `promo-small.jpg` | 440×280 |
| Marquee promo tile | `promo-marquee.jpg` | 1400×560 (optional; used if Google features the extension) |

Screenshots show the real extension running on a neutral mock chat. The photos in them are CC0 (sources: `design/photos/SOURCES.md`). Regenerate them with `node scripts/store-assets.cjs`.

## Links

- Homepage URL: `https://getmediasaver.vercel.app`
- Support URL: `https://github.com/aman-tripathii/media-saver-for-telegram/issues`
