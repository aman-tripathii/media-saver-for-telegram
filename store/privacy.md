# Chrome Web Store: Privacy practices tab

Answers for the dashboard's Privacy practices tab. Every answer below matches the code; see `PRIVACY.md` for the user-facing version.

## Single purpose

```
Save photos, videos, stories and voice messages that the user is viewing on Telegram Web to the user's own computer, and optionally paste them into another Telegram Web chat as a new message.
```

## Permission justifications

The extension requests no permissions (`manifest.json` has no `permissions` or `host_permissions`). The dashboard may still ask about host access because the content scripts run on three sites:

**Host permission justification**

```
The content scripts run only on web.telegram.org, webk.telegram.org and webz.telegram.org, the two versions of Telegram Web. They add Save and Send-as-copy buttons to Telegram Web's media viewer and chat, and fetch the media file the user chose from the address Telegram's own page already uses. No other site is accessed.
```

## Remote code

```
No, I am not using remote code.
```

Justification if asked: all JavaScript ships inside the package (`src/*.js`); nothing is downloaded or evaluated at runtime.

## Data usage

Tick **none** of the data categories:

| Category | Collected? |
|---|---|
| Personally identifiable information | No |
| Health information | No |
| Financial and payment information | No |
| Authentication information | No |
| Personal communications | No |
| Location | No |
| Web history | No |
| User activity | No |
| Website content | No |

Media files are fetched and written to the user's own disk inside their browser. Nothing is sent to the developer or any third party, so no category applies.

Tick all three certifications:

- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

## Privacy policy URL

```
https://github.com/aman-tripathii/media-saver-for-telegram/blob/main/PRIVACY.md
```

This only resolves once the repository is public. If you keep it private, host `PRIVACY.md` somewhere public (for example a GitHub Pages site or a gist) and use that URL instead.
