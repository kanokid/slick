# User-added plugins for [Slick](https://github.com/3kh0/slick)

Standalone builds of Slick plugins, installable without waiting for a Slick release. Each plugin is a single file; Slick re-downloads plugins installed from a URL in the background and updates them when the file changes.

This branch was previously named `locale-lock-plugin`. Plugin installs pointing at the old name stop updating, so if you installed a plugin before the rename, reinstall it from the URL below to keep receiving updates.

## Better Huddles

A lighter huddle client with its own window, optional in-page controls, and a direct Chime connection. This build comes from the [`feat/betterhuddles-huddlefm`](https://github.com/kanokid/slick/tree/feat/betterhuddles-huddlefm) branch: [HuddleFM](https://huddlefm.ingo.au) ported into the huddle, on top of the huddle fixes proposed upstream in [3kh0/slick#633](https://github.com/3kh0/slick/pull/633):

- **HuddleFM** plays music in the huddle. Pin **HuddleFM** in the call controls for its song bar on the toolbar, with the queue, lyrics and its settings in the popover behind it, and your keyboard's media keys while the call window is focused. **Start HuddleFM** invites the workspace's own bot, named outright by **HuddleFM's user ID** or found by its name and remembered for you. Its message in the huddle thread shrinks while the bar is on the toolbar, and settings in **Huddle settings** can keep its tile and captions out of the call window.
- Joining a huddle without a microphone no longer fails. You join listening-only with the mic button greyed out, and a microphone plugged in during the call starts muted until you press the mic button.
- A microphone plugged in mid-call keeps working after you unmute, without rejoining the huddle.
- **Show talking participants** keeps camera-off participants visible while they are talking when **Hide non-video participants** is on. It is on by default.
- **Keep talking participants for (seconds)** holds a talking participant's tile a few seconds after they stop (5 by default, 0 hides it immediately), so tiles don't flash between words.

**Desktop app** — in Slack, open **Preferences → Install plugins → From a URL** and paste:

```
https://raw.githubusercontent.com/kanokid/slick/plugins/BetterHuddlesStandalone.js
```

**Browser (userscript manager)** — install in Tampermonkey or Violentmonkey with this URL:

```
https://raw.githubusercontent.com/kanokid/slick/plugins/BetterHuddlesStandalone.user.js
```

### Settings

- **Hide non-video participants** — off by default. Hides camera-off participants except people with raised hands and screen shares.
- **Show talking participants** — on by default. Keeps anyone who is talking visible while non-video participants are hidden.
- **Keep talking participants for (seconds)** — 5 by default. How long a talking participant's tile stays visible after they stop talking.
- **HuddleFM's user ID** — U0BPZ4HM78S by default. The user treated as this workspace's HuddleFM without searching for it, so the bar, its tile and captions filtering, and Start HuddleFM's invite all cling to it. Empty finds HuddleFM by its name instead.
- **Shrink HuddleFM's message** — on by default. Collapses HuddleFM's player message in the huddle thread while its bar is on the toolbar.
- **Hide HuddleFM's tile** — off by default. Leaves HuddleFM out of the huddle window's stage; its screen share in video mode still shows, and its music keeps playing either way.
- **Hide captions of HuddleFM's music** — on by default. Removes HuddleFM's captions from the caption strip.
- **Media keys** — on by default. Control HuddleFM with your keyboard's media keys, and show its song in your system's media controls, while the call window is focused. Changing this one applies the next time Slick loads the plugin.

The source lives on the [`feat/betterhuddles-huddlefm`](https://github.com/kanokid/slick/tree/feat/betterhuddles-huddlefm) branch, whose huddle fixes are proposed upstream in [3kh0/slick#633](https://github.com/3kh0/slick/pull/633); HuddleFM's panel and protocol are ported from [ingoau/huddlefm](https://github.com/ingoau/huddlefm) (AGPL-3.0). Better Huddles is built into Slick itself, so this standalone build uses the plugin id `BetterHuddlesStandalone` and appears under **User plugins** in Preferences. Turn off the built-in **Better Huddles** while using it so the two don't both patch Slack's huddle flow.

## UI Fixes

General fixes for Slack's UI. The thread pane fix stops the channel header from stretching across the thread and cutting it off: the header stays over the channel only, and the thread pane gets the full window height like before, in pop-out windows too.

The plugin installs off; turn it on in Slick's plugin settings after installing.

**Desktop app** — in Slack, open **Preferences → Install plugins → From a URL** and paste:

```
https://raw.githubusercontent.com/kanokid/slick/plugins/UIFixes.js
```

**Browser (userscript manager)** — install in Tampermonkey or Violentmonkey with this URL:

```
https://raw.githubusercontent.com/kanokid/slick/plugins/UIFixes.user.js
```

### Settings

- **Fix thread pane layout** — on as soon as the plugin is on. Turn it off if you prefer Slack's newer layout.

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

## Rich Blocks

Add rich blocks of content to your messages! Put the fence on its own line in the composer — `;;;` by default, change it in the settings — with the block's name after it, and what you type under it sends as real Slack blocks instead of plain text. A popup suggests the blocks that can go in your fence as you type, and editing a message that already has blocks loads them back into the composer in the same fence notation.

The plugin installs off; turn it on in Slick's plugin settings after installing.

**Desktop app** — in Slack, open **Preferences → Install plugins → From a URL** and paste:

```
https://raw.githubusercontent.com/kanokid/slick/plugins/RichBlocks.js
```

**Browser (userscript manager)** — install in Tampermonkey or Violentmonkey with this URL:

```
https://raw.githubusercontent.com/kanokid/slick/plugins/RichBlocks.user.js
```

### Settings

- **Fence** — `;;;` by default. The text that opens and closes a block, up to 16 characters.
- **Show popup** — on by default. The popup that suggests blocks while you type inside one.
- **Maximum popup length** — 7 by default. How many suggestions the popup shows at once (3 to 20).
- **Advanced settings & power blocks** — off by default. Turns on client-specific sections, which only show their content on desktop, iOS or Android, and custom JSON blocks, which send raw Block Kit. If you send those, people on clients you didn't name may see nothing there, and Slack may reject the message outright.
- **Force JSON unparser** — off by default, under advanced. When you edit a message, always loads it back as raw block JSON instead of fence notation, for blocks that carry settings fence notation can't express.
