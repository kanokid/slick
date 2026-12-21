# User-added plugins for [Slick](https://github.com/3kh0/slick)

Standalone builds of Slick plugins, installable without waiting for a Slick release. Each plugin is a single file; Slick re-downloads plugins installed from a URL in the background and updates them when the file changes.

This branch was previously named `locale-lock-plugin`. Plugin installs pointing at the old name stop updating, so if you installed a plugin before the rename, reinstall it from the URL below to keep receiving updates.

## UI Fixes

General fixes for Slack's UI. The thread pane fix stops the channel header from stretching across the thread and cutting it off: the header stays over the channel only, and the thread pane gets the full window height like before, in pop-out windows too.

**Desktop app** — in Slack, open **Preferences → Install plugins → From a URL** and paste:

```
https://raw.githubusercontent.com/kanokid/slick/plugins/UIFixes.js
```

**Browser (userscript manager)** — install in Tampermonkey or Violentmonkey with this URL:

```
https://raw.githubusercontent.com/kanokid/slick/plugins/UIFixes.user.js
```

### Settings

- **Fix thread pane layout** — on by default. Turn it off if you prefer Slack's newer layout.

The source lives on the [`feat/ui-fixes`](https://github.com/kanokid/slick/tree/feat/ui-fixes) branch, proposed upstream in [3kh0/slick#626](https://github.com/3kh0/slick/pull/626). If UI Fixes is ever built into Slick itself, remove the user-added copy so the built-in one takes over.

## Locale Lock

Dates, times and numbers follow the language you picked in Slack, instead of the language of the computer you are on. An English Slack on a Spanish computer stops mixing "Last seen hace 42 minutos" into its messages.

**Desktop app** — in Slack, open **Preferences → Install plugins → From a URL** and paste:

```
https://raw.githubusercontent.com/kanokid/slick/plugins/LocaleLock.js
```

**Browser (userscript manager)** — install in Tampermonkey or Violentmonkey with this URL:

```
https://raw.githubusercontent.com/kanokid/slick/plugins/LocaleLock.user.js
```

### Settings

- **Numbers too** — group digits the way your Slack language does, so member counts read 1.234 instead of 1,234. On by default.
- **Browser language** — answer `navigator.language` with your Slack language, so scripts that ask follow it too. On by default.

The source lives on the [`feat/locale-lock`](https://github.com/kanokid/slick/tree/feat/locale-lock) branch. If Locale Lock is ever built into Slick itself, remove the user-added copy so the built-in one takes over.
