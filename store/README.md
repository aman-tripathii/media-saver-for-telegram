# Publishing to the Chrome Web Store

Everything needed to submit Media Saver, ready to paste and upload.

| File | What it is for |
|---|---|
| `listing.md` | Store listing tab: name, summary, description, category, images |
| `privacy.md` | Privacy practices tab: single purpose, host access, remote code, data usage |
| `assets/` | Store icon, five screenshots, small and marquee promo tiles |

The package itself is the release zip, built by GitHub Actions from a version tag: `media-saver-for-telegram-<version>.zip` on the [Releases](../../../releases) page. Upload that file unchanged, so the store build matches the published source.

## Steps

1. **Register a developer account** at the [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole) and pay the one-time registration fee. A dedicated account for this project keeps any store action against it separate from your other work.
2. **New item:** upload the release zip.
3. **Store listing tab:** copy the fields from `listing.md` and upload the images from `assets/`.
4. **Privacy practices tab:** copy the answers from `privacy.md`.
5. **Distribution:** public, all regions (or limit as you prefer).
6. **Submit for review.** Reviews usually take a few days; Google emails the outcome.

## Before submitting

- The homepage, support and privacy policy URLs point at the GitHub repository, which must be **public** for them to work.
- Reviewers may test on Telegram Web. The extension needs no setup: it shows its buttons as soon as a photo or video is opened.
- Keep the listing truthful. If the extension's behaviour changes, update the description in the same release.
