// Ported from HuddleFM, https://github.com/ingoau/huddlefm (AGPL-3.0).

// HuddleFM in the huddle bar: the song playing, a popover with the rest, the
// bot's message shrunk while it's there, and its settings opened in Slack.
// Everything but reaching Slack is as upstream; the data channel to the bot
// is handed in by Better Huddles, which plays the huddle's own audio, and
// the huddle's tiles and captions are Better Huddles' own, so HuddleFM is
// left out of them there instead of by the patches upstream makes.

import { MediaKeys } from './media-keys.ts';
import { Panel, PlayerBar, say, type Kit, type Platform } from './panel.tsx';
import { HuddleFMClient, type ClientName, type DataMessage } from './protocol.ts';
import { Store } from './store.ts';
import { panelCss } from './styles.ts';

/** How long Settings waits for the bot to note the tab it opens on. */
const SETTINGS_TAB_WAIT_MS = 2_000;
/** How long to wait for Slack's huddle code before saying it's missing. */
export const SLACK_WAIT_MS = 30_000;
/** What a user's name has in it to be HuddleFM, for finding it to invite. */
const BOT_SEARCH = 'HuddleFM';
export const memberNames = (member: SlackUser) =>
  [member.profile?.display_name, member.profile?.real_name, member.real_name, member.name].filter(
    (name): name is string => Boolean(name),
  );
export const isBotName = (name: string) => name.toLowerCase().replace(/\s+/g, '').includes('huddlefm');

/** The bot to follow: the one pinned in settings, else the one heard in this huddle, or the last one chosen. */
export const botUserToFollow = (pinned: string, heard: string | undefined, chosen: string) =>
  pinned.trim() || heard || chosen || undefined;
/** The most users the search for HuddleFM returns. */
const BOT_SEARCH_LIMIT = 20;
/** How long to wait before searching again when nobody turned up. */
const BOT_SEARCH_RETRY_MS = 1_500;
/** Below this window width the huddle toolbar has room for the note alone. */
const COMPACT_WIDTH = 960;
/** Narrower than this, Slack leaves screen sharing out of the toolbar, and HuddleFM too. */
const HIDDEN_WIDTH = 566;
/** The tallest the popover gets, and the room it leaves above itself. */
const POPOVER_MAX_HEIGHT = 640;
const POPOVER_MIN_HEIGHT = 200;
const POPOVER_MARGIN = 24;

export type SlackUser = {
  id?: string;
  name?: string;
  real_name?: string;
  deleted?: boolean;
  profile?: { display_name?: string; real_name?: string };
};
type SlackMessage = {
  blocks?: unknown;
  bot_profile?: unknown;
  app_id?: unknown;
  team?: unknown;
};
type MessageBlocksProps = {
  msg?: { ts?: string; channel?: string };
  [key: string]: unknown;
};
type BlockElement = {
  type?: string;
  action_id?: string;
  value?: string;
  text?: unknown;
};
type Block = {
  block_id?: string;
  elements?: BlockElement[];
  accessory?: BlockElement;
  child_blocks?: Block[];
};
type Thunk = (
  dispatch: unknown,
  getState: unknown,
  getContext: (context: { key?: unknown; defaultValue?: unknown }) => unknown,
) => unknown;
// each mod types Slack's components its own way
type AnyComponent = React.ComponentType<any>;

/** Slack's components, as each mod finds them, under Slack's own names. */
export type SlackElements = {
  SvgIcon: AnyComponent;
  Button: AnyComponent;
  Tooltip: AnyComponent;
  IconButtonBase: AnyComponent;
  BasicSelect: AnyComponent;
  Checkbox: AnyComponent;
  Label: AnyComponent;
  FormTextInput: AnyComponent;
  /** ConnectedBaseAvatar */
  Avatar: AnyComponent;
  Hint: AnyComponent;
  InlineAlert: AnyComponent;
  Popover: AnyComponent;
  ConfirmationModal: AnyComponent;
  MenuTrigger: AnyComponent;
  MenuFromTemplate: AnyComponent;
  TabsWithWindow: AnyComponent;
};

/** HuddleFM's options, which each mod shows in its own preferences. */
export type Options = {
  /** the user id pinned as HuddleFM, which wins over any found one; empty finds it by name */
  botId: string;
  /** shrink the player message while the controls are in the huddle bar */
  collapsePlayer: boolean;
  hideTile: boolean;
  hideCaptions: boolean;
  mediaKeys: boolean;
};

/** A value kept between sessions, which components can watch. */
export type Kept<T> = {
  get(): T;
  set(value: T): void;
  use(): T;
};

/** What a client mod gives HuddleFM to reach Slack with. */
export type Host = {
  /** which client mod this is, which the bot's analytics count by */
  client: ClientName;
  options: Options;
  log(text: string): void;
  /** adds the stylesheet, in Slack's windows, until the plugin stops */
  setStyle(css: string): void;
  /** wraps the components Slack calls `name`, until the plugin stops */
  patchComponent<P>(name: string, replace: (Original: React.ComponentType<P>) => (props: P) => React.ReactNode): void;
  elements: SlackElements;
  /** the first of Slack's exports `match` finds, once its module loads */
  waitForExport<T>(match: (exp: unknown) => boolean): Promise<T>;
  /** the creator of Slack's thunk called `name` */
  waitForThunkCreator(name: string): Promise<(...args: unknown[]) => unknown>;
  dispatchThunk<T>(name: string, ...args: unknown[]): Promise<T>;
  /** Slack's redux store, the main window's */
  getStore(): { dispatch: unknown; getState: unknown } | null | undefined;
  members: {
    selfId(): string | undefined;
    get(userId: string): Promise<SlackUser | undefined>;
    /** read reactively */
    use(userId: string): SlackUser | undefined;
  };
  messages: {
    raw(channel: string, ts: string): SlackMessage | undefined;
    botId(message: SlackMessage | undefined): string | undefined;
  };
  /** calls Slack's API as the user */
  userAPI(method: string, params: Record<string, string>): Promise<unknown>;
  /** the channel of the huddle you're in */
  activeHuddleChannel(): string | undefined;
  /** the HuddleFM Start invites, and the only one believed: chosen, or the first heard */
  botUser: Kept<string>;
};

/** Resolves undefined if `work` hasn't settled within `ms`, logging that `what` is missing. */
export function within<T>(
  work: Promise<T>,
  ms: number,
  what: string,
  log: (text: string) => void,
): Promise<T | undefined> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      log(`${what} is unavailable`);
      resolve(undefined);
    }, ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        log(`${what} is unavailable: ${err}`);
        resolve(undefined);
      },
    );
  });
}

export class HuddleFMMod {
  private unsubscribe: (() => void) | undefined;
  private stopped = false;
  /** the bar whose popover is open, in the window it's in */
  private openedFrom: Element | undefined;
  /** counts the Slack dialogs opened from the popover, which close it */
  private dialogsOpened = new Store(0);
  private client: HuddleFMClient;
  private mediaKeys: MediaKeys | undefined;
  private platform: Platform;

  constructor(private host: Host) {
    const { botUser, members } = host;
    this.client = new HuddleFMClient(
      () => members.selfId(),
      (text) => host.log(text),
      () => botUserToFollow(host.options.botId, undefined, botUser.get()),
      { client: host.client },
    );
    // read once: changing it takes effect the next time the plugin starts, as
    // restarting for it mid-call would hang up the huddle
    this.mediaKeys = host.options.mediaKeys
      ? new MediaKeys(this.client, say, (userId) =>
          members.get(userId).then((member) => (member ? memberNames(member)[0] : undefined)),
        )
      : undefined;
    this.platform = {
      client: this.client,
      kit: slackKit(host, (options) => this.confirmHere(options)),
      selfUserId: () => members.selfId(),
      useUserName: (userId) => {
        const member = members.use(userId);
        return member ? (memberNames(member)[0] ?? 'someone') : 'someone';
      },
      openSlackSettings: (tab) => this.openSlackSettings(tab),
      huddleFM: {
        useChosen: () => botUserToFollow(host.options.botId, undefined, botUser.use()),
        find: () => this.findBots(),
        choose: (userId) => botUser.set(userId),
        start: () => this.inviteBot(),
      },
    };
  }

  start() {
    const { host } = this;
    host.setStyle(panelCss + modCss);
    // the huddle plays in Slack's main window, and in its own while it's open
    this.mediaKeys?.start();
    this.mediaKeys?.add(window);
    // with none chosen yet, the HuddleFM heard is kept, if it's named so:
    // anyone in a huddle could claim to be it
    this.unsubscribe = this.client.state.subscribe(() => {
      const bot = this.client.botUserId;
      if (!bot || host.botUser.get()) return;
      host.members
        .get(bot)
        .then((member) => {
          if (member && !this.stopped && !host.botUser.get() && memberNames(member).some(isBotName))
            host.botUser.set(bot);
        })
        .catch(() => {});
    });
    this.patchMessageBlocks();
  }

  stop() {
    this.stopped = true;
    this.unsubscribe?.();
    this.mediaKeys?.stop();
    this.client.disconnect();
  }

  /** The huddle's data channel opened, with a way to send on it. */
  channelConnected(send: (data: Uint8Array) => void) {
    if (!this.stopped) this.client.connect(send);
  }

  /** A message the huddle's data channel carried, from whoever sent it. */
  channelMessage(message: DataMessage) {
    if (!this.stopped) this.client.receive(message);
  }

  /** The huddle's data channel closed. */
  channelDisconnected() {
    if (!this.stopped) this.client.disconnect();
  }

  // HuddleFM's message in the huddle thread, shrunk while its controls are in
  // the huddle bar. Better Huddles draws the huddle's own tiles and captions,
  // so HuddleFM is left out of them there, not by a patch here.
  private patchMessageBlocks() {
    const { host } = this;
    host.patchComponent<MessageBlocksProps>('MessageBlocks', (Original) => (props) => {
      const player = this.client.state.use()?.session.player;
      const presence = this.client.presence.use();
      const [expanded, setExpanded] = React.useState(false);
      const msg = props.msg;
      if (
        !host.options.collapsePlayer ||
        expanded ||
        presence !== 'connected' ||
        !player ||
        msg?.ts !== player.ts ||
        (msg?.channel && msg.channel !== player.channel)
      )
        return <Original {...props} />;
      const { Button } = host.elements;
      return (
        <div className="huddlefm-collapsed">
          <span>HuddleFM's controls are in the huddle bar.</span>
          <Button type="outline" size="small" onClick={() => setExpanded(true)}>
            Show player
          </Button>
        </div>
      );
    });
  }

  /** The bot's user: the one pinned in settings, the one in this huddle, or the last one seen. */
  private botUserId() {
    return botUserToFollow(this.host.options.botId, this.client.botUserId, this.host.botUser.get());
  }

  /** The bot's user, read reactively: the bar, tiles and captions follow it. */
  useBotUserId() {
    this.client.state.use();
    return this.botUserId();
  }

  /** HuddleFM in a huddle bar, opening the popover with everything else. */
  readonly Bar = ({ className, onClassName }: { className?: string; onClassName?: string }) => {
    const { Popover } = this.host.elements;
    const ref = React.useRef<HTMLSpanElement>(null);
    const pressedOutside = React.useRef(false);
    const [anchor, setAnchor] = React.useState<{
      target: HTMLElement;
      bounds: DOMRect;
      window: WeakRef<Window>;
    } | null>(null);
    // a Slack dialog from it goes over it, so it gets out of the way
    React.useEffect(() => this.dialogsOpened.subscribe(() => setAnchor(null)), []);
    // Slack places a popover once, from its size and where its target is.
    // A panel that grew would run off the window and scroll it, so the
    // popover is as tall as the room above the bar, and the panel sits at
    // its foot, growing upward. It's placed again when the window resizes.
    React.useEffect(() => {
      const win = anchor?.window.deref();
      if (!win) return;
      const place = () =>
        setAnchor((current) => (current ? { ...current, bounds: current.target.getBoundingClientRect() } : null));
      win.addEventListener('resize', place);
      return () => win.removeEventListener('resize', place);
    }, [!!anchor]);
    // the toolbar is a fixed row of buttons, so whether the song fits beside
    // them comes down to how wide its window is
    const [compact, setCompact] = React.useState(false);
    const [hidden, setHidden] = React.useState(false);
    React.useEffect(() => {
      const win = ref.current?.ownerDocument.defaultView;
      if (!win) return;
      this.mediaKeys?.add(win);
      const fit = () => {
        setCompact(win.innerWidth < COMPACT_WIDTH);
        setHidden(win.innerWidth < HIDDEN_WIDTH);
        if (win.innerWidth < HIDDEN_WIDTH) setAnchor(null);
      };
      fit();
      win.addEventListener('resize', fit);
      return () => win.removeEventListener('resize', fit);
    }, []);
    // placed by the whole bar, which stays as the button in it changes
    const open = (button: HTMLElement) =>
      setAnchor((current) => {
        const target = ref.current ?? button;
        // Slack's dialogs from it open in this window
        this.openedFrom = target;
        return current
          ? null
          : {
              target,
              bounds: target.getBoundingClientRect(),
              // the bar may be in the huddle's own window
              window: new WeakRef(target.ownerDocument.defaultView ?? window),
            };
      });
    return (
      // biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: it only keeps clicks from reaching Slack's bar; the buttons in it are the controls
      <span
        className="huddlefm-toolbar"
        ref={ref}
        style={hidden ? { display: 'none' } : undefined}
        // In the main window, a click on the huddle bar opens the huddle's
        // window, and the bar and its popover are in it as React sees it.
        onClick={(event) => event.stopPropagation()}
      >
        <PlayerBar
          platform={this.platform}
          open={open}
          expanded={!!anchor}
          className={className}
          onClassName={onClassName}
          compact={compact}
        />
        {anchor && (
          <Popover
            isOpen
            targetBounds={anchor.bounds}
            windowRef={anchor.window}
            position="top"
            offsetY={-8}
            onClose={() => setAnchor(null)}
            ariaRole="dialog"
            ariaLabel="HuddleFM"
          >
            {/* biome-ignore lint/a11y/useKeyWithClickEvents lint/a11y/useStaticElementInteractions: a click on the room above the panel is a click outside it; Escape closes the popover as ever */}
            <div
              className="huddlefm-popover"
              style={{
                height: Math.max(POPOVER_MIN_HEIGHT, Math.min(POPOVER_MAX_HEIGHT, anchor.bounds.top - POPOVER_MARGIN)),
              }}
              // a press that starts in the panel and ends out of it, as when
              // the panel moves under it, isn't a click outside
              onPointerDown={(event) => {
                pressedOutside.current = event.target === event.currentTarget;
              }}
              onClick={(event) => {
                if (pressedOutside.current && event.target === event.currentTarget) setAnchor(null);
              }}
            >
              <Panel platform={this.platform} />
            </div>
          </Popover>
        )}
      </span>
    );
  };

  /** Invites the chosen HuddleFM to the huddle you're in. */
  private async inviteBot() {
    const channel = this.host.activeHuddleChannel();
    const bot = botUserToFollow(this.host.options.botId, undefined, this.host.botUser.get());
    if (!channel || !bot) {
      this.host.log(
        channel ? "Can't start HuddleFM: none is chosen" : "Can't start HuddleFM: couldn't find the huddle you're in",
      );
      return false;
    }
    try {
      // what Slack's own Invite people sends
      await this.host.userAPI('rooms.notifyMember', {
        channel_id: channel,
        user_id: bot,
      });
      return true;
    } catch (err) {
      this.host.log(`Couldn't invite HuddleFM: ${err}`);
      return false;
    }
  }

  /**
   * The workspace's users with HuddleFM in their name, through the people
   * search Slack's own pickers use, so "HuddleFM [bot]" counts too.
   */
  private async findBots() {
    try {
      const search = () =>
        this.host.dispatchThunk<{ members?: SlackUser[] }>('fetchAndUpsertMembersWithQuery', {
          query: { query: BOT_SEARCH, count: BOT_SEARCH_LIMIT },
        });
      let { members } = await search();
      // just after Slack loads, its search can answer with nobody
      if (!members?.length) {
        await new Promise((resolve) => setTimeout(resolve, BOT_SEARCH_RETRY_MS));
        ({ members } = await search());
      }
      return (members ?? []).flatMap((member) => {
        const names = memberNames(member);
        if (!member.id || member.deleted || !names.some(isBotName)) return [];
        const shown = names[0] ?? member.id;
        return [
          {
            id: member.id,
            name: member.name && member.name !== shown ? `${shown} (@${member.name})` : shown,
          },
        ];
      });
    } catch (err) {
      this.host.log(`Couldn't search for HuddleFM: ${err}`);
      return [];
    }
  }

  /**
   * Runs one of Slack's thunks as a component where the popover was opened
   * would: with the React context there, so what it opens, a dialog say,
   * opens in that window, as Slack's own buttons in it do. The popover
   * closes for it.
   */
  private async dispatchHere(name: string, args: unknown) {
    const { host } = this;
    const creator = await within(host.waitForThunkCreator(name), SLACK_WAIT_MS, `Slack's ${name}`, host.log);
    if (!creator) throw new Error(`Slack's ${name} isn't there`);
    const store = host.getStore() as {
      dispatch: unknown;
      getState: unknown;
    } | null;
    if (!store) throw new Error("Slack's store isn't ready");
    const values = thunkContexts(this.openedFrom);
    const thunk = creator(args) as Thunk;
    const result = thunk(store.dispatch, store.getState, (context) =>
      values.has(context.key) ? values.get(context.key) : context.defaultValue,
    );
    this.dialogsOpened.set(this.dialogsOpened.get() + 1);
    return result;
  }

  /** Slack's confirmation dialog, in the window the popover is in. */
  private confirmHere(options: Parameters<Kit['confirm']>[0]) {
    const { ConfirmationModal } = this.host.elements;
    return new Promise<boolean>((resolve) => {
      let handle: { close(): void } | undefined;
      let settled = false;
      const settle = (confirmed: boolean) => {
        if (settled) return;
        settled = true;
        handle?.close();
        resolve(confirmed);
      };
      this.dispatchHere('openModal', {
        name: 'HuddleFM',
        isStackable: true,
        element: (
          <ConfirmationModal
            title={options.title}
            submitButtonText={options.confirmText}
            cancelButtonText="Cancel"
            submitButtonType={options.danger ? 'danger' : 'primary'}
            showCancelButton
            showSubmitButton
            onSubmit={() => settle(true)}
            onCancel={() => settle(false)}
            onClose={() => settle(false)}
          >
            {options.body ?? null}
          </ConfirmationModal>
        ),
      })
        .then((opened) => {
          handle = opened as { close(): void } | undefined;
          if (!handle) settle(false);
        })
        .catch((err) => {
          this.host.log(`Couldn't open a dialog: ${err}`);
          settle(false);
        });
    });
  }

  /**
   * Opens HuddleFM's settings in Slack, as clicking Settings on its message
   * does, so the modal can link accounts and everything else it offers.
   */
  private async openSlackSettings(tab?: 'you' | 'session' | 'host') {
    const player = this.client.state.get()?.session.player;
    if (!player) return false;
    // the tab it opens on, which the bot takes from the click that follows;
    // a bot without it opens where it always does
    if (tab)
      // not waited on long: Settings opens on its usual tab rather than late
      await Promise.race([
        this.client.command({ type: 'settings_tab', tab }),
        new Promise((resolve) => setTimeout(resolve, SETTINGS_TAB_WAIT_MS)),
      ]);
    const message = this.host.messages.raw(player.channel, player.ts);
    const found = findButton((message?.blocks ?? []) as Block[], 'open_settings');
    const profile = message?.bot_profile as { app_id?: string; team_id?: string } | undefined;
    const botId = this.host.messages.botId(message);
    const appId = (message?.app_id as string | undefined) ?? profile?.app_id;
    const team = profile?.team_id ?? (message?.team as string | undefined);
    if (!found || !botId || !appId || !team) return false;
    try {
      // Slack's own click handler, which also readies the client for the
      // modal the bot opens in answer
      await this.dispatchHere('sendActions', {
        serviceId: botId,
        appId,
        serviceTeamId: team,
        actions: [
          {
            actionId: found.element.action_id,
            blockId: found.block.block_id,
            text: found.element.text,
            value: found.element.value,
            type: 'button',
          },
        ],
        container: {
          type: 'message',
          messageTs: player.ts,
          channelId: player.channel,
          isEphemeral: false,
        },
      });
      return true;
    } catch (err) {
      this.host.log(`Couldn't open Slack's settings: ${err}`);
      return false;
    }
  }
}

const modCss = `
/* In the huddle's window the popover is in Slack's layer above full
   screen, over the tooltips' own, which would hide its buttons' tooltips */
.c-popover:has(.c-tooltip__tip) {
  z-index: 1054;
}
/* the room above the bar, which the panel grows up into */
.huddlefm-popover {
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
}
.huddlefm-popover > .huddlefm-panel {
  max-height: 100%;
}
.huddlefm-toolbar {
  display: inline-flex;
  align-items: center;
}
.huddlefm-collapsed {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  color: var(--dt_color-content-sec, #454447);
  font-size: 13px;
}
.huddlefm-collapsed span {
  flex: 1 1 140px;
}
`;

/** A button in a message's blocks, with the block it's in, nested or not. */
export function findButton(blocks: Block[], actionId: string): { block: Block; element: BlockElement } | undefined {
  for (const block of blocks) {
    for (const element of [...(block.elements ?? []), block.accessory])
      if (element?.action_id === actionId) return { block, element };
    const nested = findButton(block.child_blocks ?? [], actionId);
    if (nested) return nested;
  }
}

/**
 * The thunk contexts a node is inside, nearest first, by key: what Slack's
 * thunks read through their `getContext`, and its components give them with
 * a ThunkContextProvider, like the window they're in.
 */
function thunkContexts(node: Element | undefined) {
  const values = new Map<unknown, unknown>();
  if (!node) return values;
  const key = Object.keys(node).find((name) => name.startsWith('__reactFiber$'));
  type Fiber = {
    type?: { displayName?: string } | string | null;
    memoizedProps?: { contextKey?: unknown; value?: unknown };
    return: Fiber | null;
  };
  for (
    let fiber = key ? ((node as unknown as Record<string, Fiber>)[key] ?? null) : null;
    fiber;
    fiber = fiber.return
  ) {
    const type = fiber.type;
    if (typeof type !== 'function' && typeof type !== 'object') continue;
    if (type?.displayName !== 'ThunkContextProvider') continue;
    const { contextKey, value } = fiber.memoizedProps ?? {};
    if (contextKey && !values.has(contextKey)) values.set(contextKey, value);
  }
  return values;
}

/** Slack's own components, in the shape the panel takes them. */
function slackKit(host: Host, confirm: Kit['confirm']): Kit {
  const { SvgIcon, Button, Tooltip, BasicSelect, Checkbox, Label } = host.elements;
  const { FormTextInput, IconButtonBase, Avatar } = host.elements;
  const { Hint, InlineAlert, MenuTrigger, MenuFromTemplate } = host.elements;
  const { TabsWithWindow } = host.elements;
  return {
    Icon: ({ name, size }) => <SvgIcon name={name} size={size} />,
    Button: ({ type, size, onClick, disabled, className, children }) => (
      <Button type={type} size={size} onClick={onClick} disabled={disabled} className={className}>
        {children}
      </Button>
    ),
    IconButton: ({ label, tip, icon, onClick, size = 'medium', className, disabled }) => (
      <Tooltip tip={tip ?? label} delay={300}>
        <IconButtonBase
          size={size}
          className={[className, disabled && 'huddlefm-off'].filter(Boolean).join(' ')}
          aria-label={disabled ? `${label}, unavailable` : label}
          onClick={onClick}
        >
          <SvgIcon name={icon} size={size === 'small' ? 16 : 20} />
        </IconButtonBase>
      </Tooltip>
    ),
    Tooltip: ({ tip, position, delay, children }) => (
      <Tooltip tip={tip} position={position} delay={delay}>
        {children}
      </Tooltip>
    ),
    Select: ({ id, options, value, onChange, label, disabled }) => (
      <BasicSelect
        selectId={id}
        options={options}
        selectedOption={options.find((option) => option.value === value)}
        onSelectionChange={(option: { value: string }) => onChange(option.value)}
        width="100%"
        size="small"
        ariaLabel={label}
        isDisabled={disabled}
      />
    ),
    Checkbox: ({ checked, onChange, label, disabled }) => (
      <Label text={label} type="inline" className="huddlefm-check">
        <Checkbox
          checked={checked}
          disabled={disabled}
          onChange={(event: React.ChangeEvent<HTMLInputElement>) => onChange(event.currentTarget.checked)}
        />
      </Label>
    ),
    TextInput: ({ value, onChange, onKeyDown, placeholder, autoFocus }) => (
      <FormTextInput
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        size="small"
        autoFocus={autoFocus}
      />
    ),
    Menu: ({ items, children }) => (
      <MenuTrigger
        position="bottom-right"
        renderMenu={(menuProps: object) => (
          <MenuFromTemplate
            {...menuProps}
            template={items.map((item, index) =>
              'separator' in item
                ? { key: String(index), type: 'separator' }
                : {
                    key: String(index),
                    label: item.label,
                    danger: item.danger,
                    click: item.onClick,
                  },
            )}
          />
        )}
      >
        {children}
      </MenuTrigger>
    ),
    Avatar: ({ userId, size }) => <Avatar userId={userId} size={size} isInteractive={false} />,
    Tabs: ({ label, tabs, current, onChange }) => (
      <TabsWithWindow ariaLabel={label} tabs={tabs} currentTabId={current} onTabChange={onChange} />
    ),
    Hint: ({ children }) => <Hint>{children}</Hint>,
    Alert: ({ children }) => <InlineAlert>{children}</InlineAlert>,
    confirm,
  };
}
