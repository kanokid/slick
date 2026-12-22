import type { ThreadTarget } from './huddleThread.ts';

type ThreadPaneProps = ThreadTarget & { serializationKey: string };
type ChildWindowProviderProps = {
  teamId: string;
  windowRef: WeakRef<Window>;
  windowLabel: string;
  children: React.ReactNode;
};
type WindowContextValue = { windowId?: string; isMainWindow?: boolean };

export type SlackThreadProps = ThreadTarget & { view: Window };

// The outer HOC can report Connect(Component) instead of the inner component name.
export const isThreadPane = (getSource: (value: unknown) => string) => (exp: any) =>
  exp?.$$typeof === Symbol.for('react.forward_ref') &&
  typeof exp.displayName === 'string' &&
  (exp.displayName.includes('WithOriginalLastRead') ||
    exp.displayName.startsWith('withViewContainerContext(withWindow(')) &&
  getSource(exp).includes('displayName="ThreadsFlexpane"');

// What Slack wraps its own pop-outs in: the team's store, window context and drag-and-drop.
export const isChildWindowProvider = (exp: any) =>
  typeof exp === 'function' && exp.displayName === 'ChildWindowProvider';

// Menus, popovers and dialogs render from a per-window modal store; each window mounts its own container.
export const isModalContainer = (exp: any) =>
  (exp?.displayName ?? exp?.type?.displayName) === 'Connect(BaseModalContainer)';

export const isClipboardHandler = (exp: any) =>
  typeof exp === 'function' && (exp.displayName === 'ClipboardHandler' || exp.name === 'ClipboardHandler');

export const isWindowContext = (exp: any) =>
  exp?.$$typeof === Symbol.for('react.context') && exp.displayName === 'WindowContext';

/** Slack's own thread pane, rendered for `view` from outside Slack's React tree. */
export function createSlackThread({
  Thread,
  chrome,
}: {
  Thread: React.ComponentType<ThreadPaneProps>;
  chrome: SlackWindowChrome;
}): React.ComponentType<SlackThreadProps> {
  return function SlackThread({ channelId, threadTs, view }) {
    const key = `slick-huddle-thread-${channelId}-${threadTs}`;
    return (
      <chrome.view view={view}>
        <Thread key={key} channelId={channelId} threadTs={threadTs} serializationKey={key} />
      </chrome.view>
    );
  };
}

/** What Slack's panes rendered outside its own React tree need around them. */
export interface SlackWindowChrome {
  /** Wraps `children` for `view`: the team's store, window context, and the window's own modals and clipboard. */
  view: React.ComponentType<{ view: Window; children?: React.ReactNode }>;
}

/**
 * Slack's own chrome for a pane rendered outside its React tree: the team's
 * store, window context and drag-and-drop, plus the per-window modal container
 * and clipboard handler its menus and dialogs need, which the main window
 * already mounts in Slack's own tree.
 */
export function createSlackWindowChrome({
  Provider,
  Modals,
  Clipboard,
  WindowContext,
  teamId,
}: {
  Provider: React.ComponentType<ChildWindowProviderProps>;
  Modals: React.ComponentType<{ windowId: string }>;
  Clipboard?: React.ComponentType;
  WindowContext: React.Context<WindowContextValue>;
  teamId: () => string | undefined;
}): SlackWindowChrome {
  // The main window already mounts its own modal container and clipboard handler in Slack's tree.
  function WindowChrome() {
    const { windowId, isMainWindow } = React.useContext(WindowContext);
    if (isMainWindow) return null;
    return (
      <>
        {Clipboard ? <Clipboard /> : null}
        {windowId ? <Modals windowId={windowId} /> : null}
      </>
    );
  }

  return {
    view: function SlackWindowView({ view, children }) {
      const windowRef = React.useMemo(() => new WeakRef(view), [view]);
      const team = teamId();
      if (!team) throw new Error('Slack has no team loaded');
      return (
        <Provider teamId={team} windowRef={windowRef} windowLabel="huddle-slick">
          {children}
          <WindowChrome />
        </Provider>
      );
    },
  };
}
