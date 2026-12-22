// Ported from HuddleFM, https://github.com/ingoau/huddlefm (AGPL-3.0).

// A value components can watch. React is the client mod's global, as Slack's.

export class Store<T> {
  private listeners = new Set<() => void>();

  constructor(private value: T) {}

  get = () => this.value;

  set(value: T) {
    if (Object.is(value, this.value)) return;
    this.value = value;
    // oxlint-disable-next-line unicorn/no-useless-spread -- a listener can unsubscribe while the loop runs
    for (const listener of [...this.listeners]) listener();
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  use(): T {
    return React.useSyncExternalStore(this.subscribe, this.get);
  }
}
