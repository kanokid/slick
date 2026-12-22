// Ported from HuddleFM, https://github.com/ingoau/huddlefm (AGPL-3.0).

// Better Huddles' Host for the HuddleFM mod, ported from HuddleFM's own
// Slick client: Slack reached through Slick, and the HuddleFM user kept by
// the user you are. The huddle itself is Better Huddles' own, so the
// channel Start HuddleFM invites it to comes from its call state.

import type { SlickAPI } from '$slick';
import type { CallState } from '../huddleCall.ts';
import type { Host, Options, SlackElements } from './mod.tsx';
import { Store } from './store.ts';

export async function createHuddleFmHost({
  api,
  getCallState,
  options,
  log,
}: {
  api: SlickAPI;
  getCallState: () => CallState | undefined;
  /** read live, each render of the mod's parts that follows them */
  options: Options;
  log: (text: string) => void;
}): Promise<Host> {
  // Slick's storage is shared by every workspace, and each has its own
  // HuddleFM, so it's kept by the user you are there. It's read before
  // anything can choose one, so a choice isn't overwritten.
  const botUserKey = `botUserId:${api.members.getCurrentMemberId() ?? ''}`;
  const botUser = new Store(await api.storage.get<string>(botUserKey, ''));
  return {
    client: 'slick',
    options,
    log,
    setStyle: (css) => {
      api.setStyle(css);
    },
    patchComponent: (name, replace) => {
      api.patchComponent(name, replace as never);
    },
    elements: slackElements(api),
    waitForExport: (match) => api.waitForExport(match),
    waitForThunkCreator: (name) => api.redux.waitForThunkCreator(name),
    dispatchThunk: (name, ...args) => api.redux.dispatchThunk(name, ...args),
    getStore: () => api.redux.getStore(),
    members: {
      selfId: () => api.members.getCurrentMemberId(),
      get: (userId) => api.members.getMember(userId),
      use: (userId) => api.members.useMember(userId),
    },
    messages: {
      raw: (channel, ts) => api.messages.getRawMessage(channel, ts),
      botId: (message) => api.messages.getMessageBotId(message as never),
    },
    userAPI: (method, params) => api.userAPI(method, params, { signal: api.signal }),
    // Better Huddles' own call is the huddle the bot is invited to; Slack's
    // own notion of one isn't consulted, as it doesn't know about this call.
    activeHuddleChannel: () => {
      const state = getCallState();
      return state && state.status === 'connected' ? state.channelId : undefined;
    },
    botUser: {
      get: botUser.get,
      set: (userId) => {
        botUser.set(userId);
        api.storage.set(botUserKey, userId).catch(() => {});
      },
      use: () => botUser.use(),
    },
  };
}

/**
 * Slack's components, each drawn once its chunk loads. Some names are
 * shared by other components, so those are told apart by the markup they
 * draw, as Taut does.
 */
function slackElements(api: SlickAPI): SlackElements {
  const component = (name: string, marker?: string) => {
    const filter = marker
      ? (exp: unknown) => {
          if (nameOf(exp) !== name) return false;
          try {
            return api.getComponentSource(exp as React.ComponentType).includes(marker);
          } catch {
            return false;
          }
        }
      : undefined;
    const found = new Store<React.ComponentType<object> | undefined>(undefined);
    let looked = false;
    const Lazy = (props: object) => {
      if (!looked) {
        looked = true;
        try {
          found.set(api.getComponent(name, false, filter));
        } catch {
          // its chunk isn't loaded yet
          api.waitForComponent<object>(name, filter).then((Component) => found.set(Component));
        }
      }
      const Component = found.use();
      return Component ? <Component {...props} /> : null;
    };
    Lazy.displayName = `HuddleFM(${name})`;
    return Lazy;
  };
  return {
    SvgIcon: component('SvgIcon'),
    Button: component('Button', '"c-button"'),
    Tooltip: component('Tooltip', '"data-sk":"tooltip"'),
    IconButtonBase: component('IconButtonBase'),
    BasicSelect: component('BasicSelect'),
    Checkbox: component('Checkbox'),
    Label: component('Label', '"c-label"'),
    FormTextInput: component('FormTextInput'),
    Avatar: component('ConnectedBaseAvatar'),
    Hint: component('Hint'),
    InlineAlert: component('InlineAlert'),
    Popover: component('Popover', '"c-popover"'),
    ConfirmationModal: component('ConfirmationModal'),
    MenuTrigger: component('MenuTrigger'),
    MenuFromTemplate: component('MenuFromTemplate'),
    TabsWithWindow: component('TabsWithWindow'),
  };
}

/** A component's name, through memo and forwardRef, as Slick reads it. */
function nameOf(exp: unknown): string | undefined {
  if (!exp || (typeof exp !== 'function' && typeof exp !== 'object')) return undefined;
  const value = exp as {
    $$typeof?: symbol;
    displayName?: string;
    name?: string;
    type?: unknown;
    render?: { displayName?: string; name?: string };
  };
  if (typeof exp === 'function') return value.displayName || value.name;
  if (value.$$typeof === Symbol.for('react.memo')) return value.displayName || nameOf(value.type);
  if (value.$$typeof === Symbol.for('react.forward_ref'))
    return value.displayName || value.render?.displayName || value.render?.name;
}
