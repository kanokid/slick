// ==UserScript==
// @name Slick: Locale Lock
// @namespace slick-plugin/LocaleLock
// @description Dates, times and numbers follow the language you picked in Slack, instead of the language of the computer you are on.
// @match https://app.slack.com/client
// @match https://app.slack.com/client/*
// @run-at document-start
// @inject-into page
// @grant none
// @noframes
// ==/UserScript==
(globalThis.__slickPlugins ??= []).push((require) => {
var module = { exports: {} }, exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// index.ts
var index_exports = {};
__export(index_exports, {
  default: () => LocaleLock
});
module.exports = __toCommonJS(index_exports);
var import_slick = require("$slick");

// locale.ts
function slackLocaleFrom(bootData) {
  const locale = bootData?.prefs?.locale;
  return isSupportedLocale(locale) ? locale : void 0;
}
var supported = /* @__PURE__ */ new Map();
function isSupportedLocale(tag) {
  if (typeof tag !== "string" || tag.length === 0 || tag.length > 35) return false;
  let known = supported.get(tag);
  if (known === void 0) {
    try {
      known = Intl.DateTimeFormat.supportedLocalesOf([tag]).length > 0;
    } catch {
      known = false;
    }
    supported.set(tag, known);
  }
  return known;
}
function substitute(locales, tag) {
  if (locales === void 0 || locales === null) return tag;
  if (Array.isArray(locales)) return locales.map((entry) => entry ?? tag);
  return locales;
}
var INTL_CONSTRUCTORS = [
  "DateTimeFormat",
  "RelativeTimeFormat",
  "NumberFormat",
  "Collator",
  "PluralRules",
  "ListFormat",
  "DisplayNames",
  "Segmenter",
  "DurationFormat"
];
function applyLocalePatches(policy) {
  const undos = [];
  const locale = () => {
    const tag = policy().locale;
    return isSupportedLocale(tag) ? tag : void 0;
  };
  for (const name of INTL_CONSTRUCTORS) {
    const Original = Intl[name];
    if (typeof Original !== "function") continue;
    const gate = name === "NumberFormat" ? () => policy().numbers : void 0;
    const Wrapped = function(...args) {
      if (!new.target) throw new TypeError(`Constructor ${name} requires 'new'`);
      const tag = locale();
      const allowed = gate ? gate() : true;
      const [locales, ...rest] = args;
      return Reflect.construct(
        Original,
        [tag && allowed ? substitute(locales, tag) : locales, ...rest],
        new.target === Wrapped ? Original : new.target
      );
    };
    Wrapped.prototype = Original.prototype;
    for (const key of Reflect.ownKeys(Original)) {
      if (key === "prototype" || key === "name" || key === "length") continue;
      Object.defineProperty(Wrapped, key, Object.getOwnPropertyDescriptor(Original, key));
    }
    Object.defineProperty(Wrapped, "name", { value: name, configurable: true });
    Intl[name] = Wrapped;
    undos.push(() => {
      Intl[name] = Original;
    });
  }
  const wrapMethod = (holder, method, options = {}) => {
    const holderObject = holder;
    const original = holderObject[method];
    if (typeof original !== "function") return;
    const localeArg = options.localeArg ?? 0;
    const wrapped = function(...args) {
      const tag = locale();
      const allowed = options.gate ? options.gate() : true;
      if (tag && allowed) args[localeArg] = substitute(args[localeArg], tag);
      return original.apply(this, args);
    };
    Object.defineProperty(wrapped, "name", { value: method, configurable: true });
    holderObject[method] = wrapped;
    undos.push(() => {
      holderObject[method] = original;
    });
  };
  wrapMethod(Date.prototype, "toLocaleString");
  wrapMethod(Date.prototype, "toLocaleDateString");
  wrapMethod(Date.prototype, "toLocaleTimeString");
  wrapMethod(Number.prototype, "toLocaleString", { gate: () => policy().numbers });
  wrapMethod(String.prototype, "localeCompare", { localeArg: 1 });
  const systemLanguage = navigator.language;
  const systemLanguages = [...navigator.languages ?? []];
  Object.defineProperty(navigator, "language", {
    configurable: true,
    get: () => policy().navigator ? locale() ?? systemLanguage : systemLanguage
  });
  Object.defineProperty(navigator, "languages", {
    configurable: true,
    get: () => {
      if (!policy().navigator) return [...systemLanguages];
      const tag = locale();
      return Object.freeze(tag ? [tag, ...systemLanguages.filter((each) => each !== tag)] : [...systemLanguages]);
    }
  });
  undos.push(() => {
    delete navigator.language;
    delete navigator.languages;
  });
  return () => {
    for (const undo of undos.splice(0)) undo();
  };
}

// meta.ts
var id = "LocaleLock";
var pluginName = "Locale Lock";
var description = "Dates, times and numbers follow the language you picked in Slack, instead of the language of the computer you are on.";
var category = "app";
var defaultEnabled = false;
var settings = {
  numbers: {
    type: "boolean",
    label: "Numbers too",
    description: "Group digits the way your Slack language does, so member counts read 1.234 instead of 1,234.",
    default: true
  },
  navigatorLanguage: {
    type: "boolean",
    label: "Browser language",
    description: "Answer navigator.language with your Slack language, so scripts that ask follow it too.",
    default: true
  }
};

// index.ts
var LocaleLock = class extends import_slick.SlickPlugin {
  static id = id;
  static pluginName = pluginName;
  static description = description;
  static category = category;
  static defaultEnabled = defaultEnabled;
  static settings = settings;
  static requiredAPIs = ["redux"];
  static liveSettings = ["numbers", "navigatorLanguage"];
  locale;
  observedStore;
  unsubscribe;
  storePoll;
  undoPatches;
  complained = false;
  policy = () => ({
    locale: this.locale,
    numbers: this.config.numbers !== false,
    navigator: this.config.navigatorLanguage !== false
  });
  start() {
    this.undoPatches = applyLocalePatches(this.policy);
    this.watchStore();
    this.storePoll = setInterval(() => this.watchStore(), 500);
    this.api.signal.addEventListener("abort", () => this.stop(), { once: true });
  }
  stop() {
    if (this.storePoll) clearInterval(this.storePoll);
    this.storePoll = void 0;
    this.unsubscribe?.();
    this.unsubscribe = void 0;
    this.observedStore = void 0;
    this.undoPatches?.();
    this.undoPatches = void 0;
    if (this.locale !== void 0) {
      this.locale = void 0;
      this.api.redux.refresh();
    }
  }
  onSettingsChange(_changed) {
    this.api.redux.refresh();
  }
  watchStore() {
    const store = this.api.redux.getStore();
    if (store === this.observedStore) return;
    this.unsubscribe?.();
    this.unsubscribe = void 0;
    this.observedStore = store;
    this.unsubscribe = store?.subscribe(this.syncLocale);
    this.syncLocale();
  }
  syncLocale = () => {
    const bootData = this.api.redux.getRawState()?.bootData;
    const next = slackLocaleFrom(bootData);
    if (next === this.locale) return;
    this.locale = next;
    if (next) this.log(`following Slack language ${next}`);
    else if (bootData && !this.complained) {
      this.complained = true;
      this.log("no language in boot data; the system locale stands");
    }
    this.api.redux.refresh();
  };
};
return module.exports.default;
});

//# sourceURL=slick:///plugins/LocaleLock.user.js
