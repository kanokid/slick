// ==UserScript==
// @name Slick: UI Fixes
// @namespace slick-plugin/UIFixes
// @description General fixes for Slack's UI.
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
  default: () => UIFixes
});
module.exports = __toCommonJS(index_exports);
var import_slick = require("$slick");

// meta.ts
var id = "UIFixes";
var pluginName = "UI Fixes";
var description = "General fixes for Slack's UI.";
var category = "appearance";
var defaultEnabled = false;
var settings = {
  fullHeightThreadPane: {
    type: "boolean",
    label: "Fix thread pane layout",
    description: "Slack's newer layout stretches the channel header across the thread pane and cuts the thread off below it. Turn this on to fix it: the header stays over the channel only, and the thread pane gets the full window height like before, in pop-out windows too.",
    default: true
  }
};

// index.ts
var CSS = `
/* Main window. Scoped like Slack scopes its own nested grid: the client root
   carries p-ia4_client--nested-secondary-view whenever a thread pane is open,
   and the AI-apps split view must keep its own layout. */
.p-ia4_client.p-ia4_client--nested-secondary-view:not(.p-ia4_client--with-ai-apps-split-view-showing)
  .p-view_contents--primary.nested.p-view_contents--secondary-visible {
  grid-area: 1 / 2 / 3 / 3;
}
.p-ia4_client.p-ia4_client--nested-secondary-view:not(.p-ia4_client--with-ai-apps-split-view-showing)
  .p-view_contents--primary.nested.p-view_contents--secondary-visible.p-view_contents--no-sidebar {
  grid-column: 1 / 2;
}
.p-ia4_client.p-ia4_client--nested-secondary-view:not(.p-ia4_client--with-ai-apps-split-view-showing)
  .p-view_contents--secondary.nested {
  grid-row: 1 / 3;
  /* Slack still caps the pane at 100vh - 44px from the old layout. The cap
     never bound while the header covered the pane's top, but it leaves a hole
     at the bottom once the pane is full height. */
  max-height: none;
}
.p-ia4_client.p-ia4_client--nested-secondary-view:not(.p-ia4_client--with-ai-apps-split-view-showing)
  .p-ia4_client__resizer--secondary {
  top: 0;
  bottom: 0;
  height: auto;
}

/* Pop-out windows: their nested wrapper uses the same two-row layout. The
   primary already spans the full height there, so only the columns, the
   secondary's row and the resizer need adjusting. Slick mirrors this sheet
   into pop-outs automatically. */
.p-window_layout_wrapper.p-window_layout_wrapper--nested
  .p-view_contents--primary.p-view_contents--secondary-visible {
  grid-column: 1 / 2;
}
.p-window_layout_wrapper.p-window_layout_wrapper--nested
  .p-view_contents--primary.p-view_contents--secondary-visible:not(.p-view_contents--no-sidebar) {
  grid-column: 2 / 3;
}
.p-window_layout_wrapper.p-window_layout_wrapper--nested .p-view_contents--secondary {
  grid-row: 1 / 3;
}
.p-window_layout_wrapper.p-window_layout_wrapper--nested .p-resizer--child-window-secondary {
  top: 1px;
  bottom: 0;
  height: auto;
}
`;
var UIFixes = class extends import_slick.SlickPlugin {
  static requiredAPIs = [];
  static id = id;
  static pluginName = pluginName;
  static description = description;
  static category = category;
  static defaultEnabled = defaultEnabled;
  static settings = settings;
  static liveSettings = ["fullHeightThreadPane"];
  start() {
    this.sync();
  }
  onSettingsChange() {
    this.sync();
  }
  sync() {
    this.api.setStyle(this.config.fullHeightThreadPane ? CSS : null);
  }
};
return module.exports.default;
});

//# sourceURL=slick:///plugins/UIFixes.user.js
