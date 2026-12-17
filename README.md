# Locale Lock for [Slick](https://github.com/3kh0/slick)

Dates, times and numbers follow the language you picked in Slack, instead of the language of the computer you are on. An English Slack on a Spanish computer stops mixing "Last seen hace 42 minutos" into its messages.

## Desktop app

In Slack, open **Preferences → Install plugins → From a URL** and paste:

```
https://raw.githubusercontent.com/kanokid/slick/locale-lock-plugin/LocaleLock.js
```

Plugins installed from a URL are re-downloaded in the background and updated when this file changes.

## Browser (userscript manager)

Install as a userscript in Tampermonkey or Violentmonkey with this URL:

```
https://raw.githubusercontent.com/kanokid/slick/locale-lock-plugin/LocaleLock.user.js
```

## Settings

- **Numbers too** — group digits the way your Slack language does, so member counts read 1.234 instead of 1,234. On by default.
- **Browser language** — answer `navigator.language` with your Slack language, so scripts that ask follow it too. On by default.

The source lives on the [`feat/locale-lock`](https://github.com/kanokid/slick/tree/feat/locale-lock) branch. If Locale Lock is ever built into Slick itself, remove the user-added copy so the built-in one takes over.
