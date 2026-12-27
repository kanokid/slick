// ==UserScript==
// @name Slick: Rich Blocks
// @namespace slick-plugin/RichBlocks
// @description Add rich blocks of content to your messages!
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

// index.tsx
var index_exports = {};
__export(index_exports, {
  default: () => RichBlocks
});
module.exports = __toCommonJS(index_exports);
var import_slick = require("$slick");

// mrkdwn.ts
function toPlain(blocks) {
  if (!Array.isArray(blocks)) return "";
  return blocks.map(blockToPlain).filter((s) => s && s.trim().length > 0).join("\n").trim();
}
function blockToPlain(block) {
  if (!block || typeof block !== "object") return "";
  switch (block.type) {
    case "section": {
      const parts = [];
      if (block.text) parts.push(block.text?.text || "");
      if (Array.isArray(block.fields)) {
        parts.push(block.fields.map((t) => t?.text || "").filter(Boolean).join("\n"));
      }
      return parts.filter(Boolean).join("\n");
    }
    case "header":
      return block.text?.text || "";
    case "context":
      return (block.elements || []).filter((el2) => el2.type === "mrkdwn" || el2.type === "plain_text").map((t) => t?.text || "").filter(Boolean).join(" ");
    case "markdown":
      return block.text || "";
    case "rich_text":
      return (block.elements || []).map((el2) => (el2.type === "rich_text_list" ? plainText(el2) : (el2.elements || []).map(plainText).join("")).replace(/\n$/, "")).filter(Boolean).join("\n");
    default:
      return "";
  }
}
function toMrkDwn(blocks) {
  if (!Array.isArray(blocks)) return "";
  return blocks.map(blockToMrkDwn).filter((s) => s && s.trim().length > 0).join("\n\n");
}
function blockToMrkDwn(block) {
  if (!block || typeof block !== "object") return "";
  switch (block.type) {
    case "section": {
      const parts = [];
      if (block.text) parts.push(block.text?.text || "");
      if (Array.isArray(block.fields)) {
        parts.push(block.fields.map((t) => t?.text || "").filter(Boolean).join("\n"));
      }
      return parts.filter(Boolean).join("\n");
    }
    case "header":
      return block.text ? `*${block.text?.text || ""}*` : "";
    case "context":
      return (block.elements || []).filter((el2) => el2.type === "mrkdwn" || el2.type === "plain_text").map((t) => t?.text || "").filter(Boolean).join(" ");
    case "markdown":
      return block.text || "";
    case "rich_text":
      return (block.elements || []).map(richTextElementToMrkDwn).filter(Boolean).join("\n");
    default:
      return "";
  }
}
function richTextElementToMrkDwn(el2, indent = 0) {
  if (!el2) return "";
  switch (el2.type) {
    case "rich_text_section":
      return inlineElementsToMrkDwn(el2.elements);
    case "rich_text_quote":
      return inlineElementsToMrkDwn(el2.elements).split("\n").map((line) => `> ${line}`).join("\n");
    case "rich_text_preformatted":
      return "```\n" + (el2.elements || []).map(plainText).join("") + "\n```";
    case "rich_text_list": {
      const level = el2.indent || indent;
      const pad = "    ".repeat(level);
      return (el2.elements || []).map((item, i) => {
        const marker = el2.style === "ordered" ? `${(el2.offset ?? 0) + i + 1}.` : "\u2022";
        return `${pad}${marker} ${inlineElementsToMrkDwn(item.elements)}`;
      }).join("\n");
    }
    default:
      return "";
  }
}
function inlineElementsToMrkDwn(elements) {
  return (elements || []).map(inlineElementToMrkDwn).join("").replace(/\n$/, "");
}
function inlineElementToMrkDwn(el2) {
  switch (el2.type) {
    case "text":
      return applyStyle(el2.text || "", el2.style);
    case "link": {
      const label = el2.text ? applyStyle(el2.text, el2.style) : null;
      return label ? `<${el2.url}|${label}>` : `<${el2.url}>`;
    }
    case "user":
      return applyStyle(`<@${el2.user_id}>`, el2.style);
    case "usergroup":
      return applyStyle(`<!subteam^${el2.usergroup_id}>`, el2.style);
    case "channel":
      return applyStyle(`<#${el2.channel_id}>`, el2.style);
    case "broadcast":
      return `<!${el2.range}>`;
    case "emoji":
      return `:${el2.name}:`;
    default:
      return "";
  }
}
function plainText(el2) {
  switch (el2.type) {
    case "text":
      return el2.text || "";
    case "emoji":
      return `:${el2.name}:`;
    case "link":
      return el2.url || "";
    case "user":
      return "@" + el2.user_id;
    case "usergroup":
      return "@" + el2.usergroup_id;
    case "broadcast":
      return "@" + el2.range;
    case "channel":
      return "#" + el2.channel_id;
    case "rich_text_section":
      return (el2.elements || []).map(plainText).join("");
    case "rich_text_list":
      return el2.elements.map(plainText).join("\n");
    default:
      return "";
  }
  return "";
}
function applyStyle(text, style) {
  if (!style || !text) return text;
  const match = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const [, lead, core, trail] = match;
  if (!core) return text;
  let out = core;
  if (style.code) out = `\`${out}\``;
  if (style.bold) out = `*${out}*`;
  if (style.italic) out = `_${out}_`;
  if (style.strike) out = `~${out}~`;
  return lead + out + trail;
}

// parse.ts
var OPTS = {
  context: { nam: "Context blocks" },
  collapse: { nam: "Collapsible blocks" },
  card: { nam: "Card blocks" },
  button: { nam: "Button blocks" },
  client: { nam: "Client-specific blocks", power: true },
  json: { nam: "Custom JSON blocks", power: true }
};
var validNames = {
  context: [],
  collapse: ["subtitle", "contents"],
  expand: ["subtitle", "contents"],
  client: ["desktop", "ios", "android"],
  card: ["title", "subtitle", "image", "subtext"],
  button: ["url", "hover", "style", "whitelist"],
  json: []
};
var descriptions = {
  "": "Close the fence block",
  "+": "Close the sub-fence block",
  "&": "Another of the last element, in a group",
  context: "Small grey text",
  collapse: "Collapsible section, starts closed",
  expand: "Collapsible section, starts open",
  "+subtitle": "Smaller text under the title",
  "+contents": "The section's body",
  client: "Sections only visible on a specific client",
  "+desktop": "Content that will only appear on desktop",
  "+ios": "Content that will only appear on IOS",
  "+android": "Content that will only appear on Android",
  card: "Text &/or an image in a bubble layout",
  "+title": "The title of the card",
  "+image": "The URL of an image to display",
  "+subtext": "Text shown below the body",
  button: "A clickable button linking to a url",
  "+url": "The URL the button will go to",
  "+hover": "Text on hover if url is not set",
  "+style": "Change the style to `primary` or `danger` (when has a url)",
  "+whitelist": "User mentions who are able to see the button. Not private!",
  json: "Custom block JSON"
};
var powerSubBlocks = [
  "+whitelist"
];
var groupable = ["card", "button"];
function parseChangeBlocks(blocks, type) {
  const nam = type.toLowerCase();
  switch (nam) {
    case "context":
      return [{ type: "context", elements: [{
        type: "mrkdwn",
        text: toMrkDwn(blocks[""] ?? []) || EMPTY
      }] }];
    case "expand":
    case "collapse":
      const subtitle = toMrkDwn(blocks["subtitle"] ?? []);
      return [{
        type: "container",
        rich_text_title: {
          type: "rich_text",
          elements: (blocks[""] ?? []).filter((item) => item.type === "rich_text").flatMap((item) => item.elements)
        },
        ...subtitle && { subtitle: { type: "mrkdwn", text: subtitle } },
        child_blocks: ensureNotEmpty(blocks["contents"] ?? []),
        is_collapsible: true,
        default_collapsed: nam == "collapse"
      }];
    case "client":
      var cases = [];
      for (const typ of ["desktop", "ios", "android"]) {
        if (blocks[typ]?.length) cases.push({
          conditions: [{ type: "client", op: "=", value: typ }],
          blocks: blocks[typ]
        });
      }
      if (!cases.length) cases = [{ conditions: [{ type: "client", op: "=", value: "" }], blocks: blocks[""] ?? [] }];
      return [{ type: "condition", default: blocks[""] ?? [], cases }];
    case "card":
      const card = { type: "card" };
      if (blocks[""]?.length) card["body"] = { type: "mrkdwn", text: toMrkDwn(blocks[""]) || EMPTY };
      if (blocks["title"]) card["title"] = { type: "mrkdwn", text: toMrkDwn(blocks["title"] ?? []) || EMPTY };
      if (blocks["subtitle"]) card["subtitle"] = { type: "mrkdwn", text: toMrkDwn(blocks["subtitle"] ?? []) || EMPTY };
      if (blocks["image"]?.length) card["hero_image"] = { type: "image", image_url: toPlain(blocks["image"] ?? []), alt_text: "An image" };
      if (!card["body"] && !card["hero_image"] && !card["title"] && !card["actions"]) card["body"] = { type: "plain_text", text: EMPTY };
      if (blocks["subtext"]) card["subtext"] = { type: "mrkdwn", text: toMrkDwn(blocks["subtext"] ?? []) || EMPTY };
      return [card];
    case "button":
      const btn = {
        type: "button",
        text: { type: "plain_text", text: toPlain(blocks[""] ?? []) || EMPTY }
      };
      if (blocks["url"]?.length) btn["url"] = toPlain(blocks["url"] ?? []);
      else {
        btn["disabled"] = true;
        const hovertxt = toPlain(blocks["hover"] ?? []);
        if (hovertxt) {
          btn["url"] = "https://example.com";
          btn["disabled_reason"] = { type: "plain_text", text: hovertxt };
        }
      }
      const style = toPlain(blocks["style"] ?? []);
      if (style === "primary" || style === "danger") btn["style"] = style;
      const uids = toPlain(blocks["whitelist"] ?? []).match(/(?<=@)U[A-Z0-9]+/g);
      if (uids?.length) btn["visible_to_user_ids"] = uids;
      return [{ type: "actions", elements: [btn] }];
    case "json":
      let data;
      try {
        data = JSON.parse(toPlain(blocks[""] ?? []));
      } catch {
        return blocks[""] ?? [];
      }
      if (Array.isArray(data)) return data;
      if (data.blocks) return data.blocks;
      return [data];
    default:
      return blocks[""] ?? [];
  }
}
function groupBlocks(group, type) {
  const flat = () => group.flatMap((blocks) => parseChangeBlocks(blocks, type));
  switch (type.toLowerCase()) {
    case "card":
      return [{ type: "carousel", elements: flat() }];
    case "button":
      return [{ type: "actions", elements: group.flatMap((blocks) => parseChangeBlocks(blocks, type)[0].elements[0]) }];
    default:
      return flat();
  }
}
var EMPTY = "\u200B";
var EMPTY_RICH_TEXT_ELMS = [{ type: "rich_text_section", elements: [{ type: "text", text: EMPTY }] }];
function ensureNotEmpty(blocks) {
  if (!blocks.length) {
    blocks.unshift({ type: "rich_text", elements: EMPTY_RICH_TEXT_ELMS });
  }
  for (const blk of blocks) {
    if (blk.type === "rich_text" && !blk.elements.length) {
      blk.elements = EMPTY_RICH_TEXT_ELMS;
    }
  }
  return blocks;
}
function parseSendBlocks(blocks, fenceRe) {
  var end = [];
  var buildout = {};
  var out = [];
  let group = [];
  var fenced = "";
  let key = "";
  function finish(next) {
    var isGroup = false;
    if (next === "&") {
      isGroup = groupable.includes(fenced);
      next = isGroup ? fenced : "";
    }
    const isSub = next[0] === "+";
    if (fenced) {
      if (out.length) (buildout[key] ??= []).push(...out);
      if (isSub) key = next.slice(1);
      else {
        group.push(buildout);
        buildout = {};
        key = "";
        if (!isGroup) {
          end.push(...group.length > 1 ? groupBlocks(group, fenced) : parseChangeBlocks(group[0], fenced));
          group = [];
        }
      }
    } else {
      end.push(...out);
    }
    out = [];
    if (!isSub) fenced = next;
  }
  for (const it of blocks) {
    if (it.type !== "rich_text") out.push(it);
    else {
      let subfinish = function() {
        if (!sub.length) return;
        out.push({ type: "rich_text", elements: sub });
        sub = [];
      };
      var sub = [];
      for (const subit of it.elements) {
        if (subit.type !== "rich_text_section") sub.push(subit);
        else {
          let subsubfinish = function() {
            if (!subsub.length) return;
            sub.push({ type: "rich_text_section", elements: subsub });
            subsub = [];
          }, subsubsubfinish = function() {
            if (!subsubsub.length) return;
            const m = !skip && fenceRe.exec(subsubsub.reduce((acc, e) => acc + e.text, ""));
            if (m) {
              const last = subsub.at(-1);
              if (last?.type === "text" && last.text.endsWith("\n")) {
                subsub.pop();
                if (last.text.length > 1) subsub.push({ ...last, text: last.text.slice(0, -1) });
              }
              subsubfinish();
              subfinish();
              finish(m[1].trim().toLowerCase());
            } else {
              subsub.push(...subsubsub);
            }
            subsubsub = [];
          };
          var subsub = [];
          var subsubsub = [];
          var skip = false;
          for (const subsubit of subit.elements) {
            if (subsubit.type !== "text" || subsubit.style?.code) {
              subsubsubfinish();
              subsub.push(subsubit);
              skip = subsubit.type === "text" && !subsubit.text.endsWith("\n");
            } else {
              for (const text of subsubit.text.split(/(?<=\n)/)) {
                subsubsub.push({ ...subsubit, text });
                if (text.endsWith("\n")) {
                  subsubsubfinish();
                  skip = false;
                }
              }
            }
          }
          subsubsubfinish();
          subsubfinish();
        }
      }
      subfinish();
    }
  }
  finish("");
  return ensureNotEmpty(end);
}
function getSuggestions(quill, fenceRe, available, power) {
  const range = quill.getSelection();
  if (!range || range.length) return null;
  const [line, offset] = quill.getLine(range.index);
  if (!line) return null;
  const lineStart = range.index - offset;
  const f = quill.getFormat(lineStart, 1);
  if (f.list || f.blockquote || f["code-block"] || f.code) return null;
  const before = quill.getText(lineStart, offset + 1);
  if (!before.endsWith("\n")) return null;
  const m = fenceRe.exec(before.substring(0, before.length - 1));
  if (!m) return null;
  const sofar = m[1].trim().toLowerCase();
  const above = quill.getText(0, lineStart).split("\n").slice(0, -1);
  let fenced = null;
  for (const text of above) {
    const m2 = fenceRe.exec(text);
    if (!m2) continue;
    const nam = m2[1].trim().toLowerCase();
    if (!nam) fenced = null;
    else if (nam !== "&" && nam[0] !== "+") fenced = Object.hasOwn(validNames, nam) ? nam : null;
  }
  const allowed = fenced !== null && available.includes(fenced);
  return {
    remove: m[1].length,
    items: [
      "",
      ...allowed && groupable.includes(fenced) ? ["&"] : [],
      ...fenced !== null ? ["+"] : [],
      ...(allowed ? validNames[fenced] ?? [] : []).map((k) => "+" + k),
      ...Object.keys(validNames).filter((k) => available.includes(k))
    ].filter(
      (k) => k.startsWith(sofar) && (!powerSubBlocks.includes(k) || power)
    )
  };
}

// options.tsx
var isOn = (state, k) => state[k] ?? !OPTS[k].power;
function OptionList({ store, getConfig, onToggle }) {
  const state = store.use();
  const { showPopup, advanced } = getConfig();
  const pop = showPopup ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("strong", null, "Popup options"), Object.keys(OPTS).filter((k) => advanced || !OPTS[k].power).map((k) => /* @__PURE__ */ React.createElement("label", { key: k, style: { display: "flex", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "checkbox",
      checked: isOn(state, k),
      onChange: (e) => onToggle(k, e.currentTarget.checked)
    }
  ), OPTS[k].nam))) : /* @__PURE__ */ React.createElement("strong", null, "Popup is disabled");
  return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6, padding: "12px 16px" } }, pop);
}

// meta.ts
var id = "RichBlocks";
var pluginName = "Rich Blocks";
var description = "Add rich blocks of content to your messages!";
var category = "composer";
var requiredAPIs = ["onMessageSendBlocks", "redux"];
var defaultEnabled = false;
var settings = {
  fence: {
    type: "text",
    label: "Fence",
    description: "The text that opens and closes a block",
    default: ";;;",
    maxLength: 16
  },
  mpl: {
    type: "number",
    label: "Maximum popup length",
    description: "The maximum number of items that can be present in the popup at a time",
    default: 7,
    min: 3,
    max: 20
  },
  showPopup: {
    type: "boolean",
    label: "Show popup",
    default: true
  },
  advanced: {
    type: "boolean",
    label: "Advanced settings & power blocks",
    description: "Show the advanced settings & power blocks. Make sure you know what you're doing! With great power comes great responsibility.",
    default: false
  },
  forceJsonUnparse: {
    type: "boolean",
    when: { setting: "advanced", is: true },
    label: "Force JSON unparser",
    description: "Instead of unparsing blocks into fence notation where possible (which does drop some settings if you sent custom blocks), force it to always unparse to the raw json.",
    default: false
  }
};

// unparse.ts
function asLines(ops, lineAttrs = {}) {
  const out = [];
  const newline = (attrs) => out.push({ insert: "\n", attributes: { ...attrs, ...lineAttrs } });
  for (const op of ops) {
    if (typeof op.insert !== "string") {
      out.push(op);
      continue;
    }
    op.insert.replaceAll("\u200B", "").split("\n").forEach((text, i) => {
      if (i) newline(op.attributes);
      if (text) out.push({ insert: text, attributes: op.attributes });
    });
  }
  if (out.at(-1)?.insert !== "\n") newline();
  return out;
}
function unparseSectionParts(mdp, elements) {
  const mention = (style, id2, label = id2) => [{ insert: `@${label}`, attributes: { ...style, slackmention: { id: id2, label: `@${label}` } } }];
  return elements.flatMap((el2) => {
    switch (el2.type) {
      case "mrkdwn":
        return mdp(el2.text.replaceAll("\u200B", ""));
      case "plain_text":
      case "text":
        return [{ insert: el2.text.replaceAll("\u200B", ""), attributes: el2.style }];
      case "link":
        return [{ insert: el2.text || el2.url, attributes: { ...el2.style, link: el2.url } }];
      case "user":
        return mention(el2.style, el2.user_id);
      case "channel":
        return mention(el2.style, el2.channel_id);
      case "usergroup":
        return mention(el2.style, el2.usergroup_id);
      case "broadcast":
        return mention(el2.style, `BK${el2.range}`, el2.range);
      case "emoji":
        return [{ insert: `:${el2.name}:`, attributes: el2.style }];
      default:
        return [];
    }
  });
}
function unparseSections(mdp, elements, lineAttrs = {}) {
  return elements.flatMap((el2) => {
    switch (el2.type) {
      case "rich_text_section":
        return asLines(unparseSectionParts(mdp, el2.elements), lineAttrs);
      case "rich_text_quote":
        return asLines(unparseSectionParts(mdp, el2.elements), {
          ...lineAttrs,
          blockquote: true,
          ...el2.border && { border: el2.border }
        });
      case "rich_text_preformatted":
        return asLines(
          unparseSectionParts(mdp, el2.elements).map(({ insert }) => ({ insert })),
          { ...lineAttrs, "code-block": true }
        );
      case "rich_text_list":
        return unparseSections(mdp, el2.elements, {
          ...lineAttrs,
          list: el2.style,
          ...Object.fromEntries(["indent", "offset", "border"].filter((key) => el2[key]).map((key) => [key, el2[key]]))
        });
      default:
        return [];
    }
  });
}
function unparseBlocks(mdp, fence, blocks, forceJson = false) {
  const end = [];
  for (const b of blocks) {
    switch (forceJson ? "" : b.type) {
      case "rich_text":
        end.push(...unparseSections(mdp, b.elements));
        break;
      case "context":
        end.push(
          { insert: fence + "context\n" },
          ...asLines(unparseSectionParts(mdp, b.elements)),
          { insert: fence + "\n" }
        );
        break;
      case "container":
        end.push(
          { insert: fence + (b.default_collapsed ? "collapse" : "expand") + "\n" },
          ...asLines(b.rich_text_title ? unparseBlocks(mdp, fence + "!", [b.rich_text_title]) : unparseSectionParts(mdp, [b.title])),
          ...b.subtitle ? [
            { insert: fence + "+subtitle\n" },
            ...asLines(unparseSectionParts(mdp, [b.subtitle]))
          ] : [],
          { insert: fence + "+contents\n" },
          ...asLines(unparseBlocks(mdp, fence + "!", b.child_blocks)),
          { insert: fence + "\n" }
        );
        break;
      case "condition":
        end.push(
          { insert: fence + "client\n" },
          ...asLines(unparseBlocks(mdp, fence + "!", b.default))
        );
        for (const c of b.cases) {
          if (c.conditions?.length !== 1) continue;
          const cond = c.conditions[0];
          if (cond.type === "client" && cond.op === "=" && ["desktop", "ios", "android"].includes(cond.value)) {
            end.push(
              { insert: fence + "+" + cond.value + "\n" },
              ...asLines(unparseBlocks(mdp, fence + "!", c.blocks))
            );
          }
        }
        end.push({ insert: fence + "\n" });
        break;
      case "card":
      case "carousel":
        var fst = true;
        for (const c of b.elements ?? [b]) {
          end.push(
            { insert: fence + (fst ? "card" : "&") + "\n" },
            ...c.body ? asLines(unparseSectionParts(mdp, [c.body])) : [],
            ...c.title ? [
              { insert: fence + "+title\n" },
              ...asLines(unparseSectionParts(mdp, [c.title]))
            ] : [],
            ...c.subtitle ? [
              { insert: fence + "+subtitle\n" },
              ...asLines(unparseSectionParts(mdp, [c.subtitle]))
            ] : [],
            ...c.hero_image ? [{ insert: fence + "+image\n" }, { insert: c.hero_image.image_url + "\n" }] : [],
            ...c.subtext ? [
              { insert: fence + "+subtext\n" },
              ...asLines(unparseSectionParts(mdp, [c.subtext]))
            ] : []
          );
          fst = false;
        }
        end.push({ insert: fence + "\n" });
        break;
      case "actions":
        var fst = true;
        for (const btn of b.elements) {
          const lns = [];
          if (btn.disabled) {
            if (btn.disabled_reason) lns.push(
              { insert: fence + "+hover\n" },
              ...asLines(unparseSectionParts(mdp, [btn.disabled_reason]))
            );
          } else {
            if (btn.url) lns.push(
              { insert: fence + "+url\n" },
              { insert: btn.url + "\n" }
            );
          }
          if (btn.style) lns.push(
            { insert: fence + "+style\n" },
            { insert: btn.style + "\n" }
          );
          if (btn.visible_to_user_ids) lns.push(
            { insert: fence + "+whitelist\n" },
            ...asLines(mdp(btn.visible_to_user_ids.map((usr) => `<@${usr}>`).join(" ")))
          );
          end.push(
            { insert: fence + (fst ? "button\n" : "&\n") },
            ...asLines(unparseSectionParts(mdp, [btn.text])),
            ...lns
          );
          fst = false;
        }
        end.push({ insert: fence + "\n" });
        break;
      default:
        end.push(
          { insert: fence + "json\n" },
          ...asLines([{ insert: JSON.stringify(b, (key, value) => key === "block_id" ? void 0 : value, 2) }], { "code-block": true }),
          { insert: fence + "\n" }
        );
        break;
    }
  }
  const last = end.at(-1);
  if (last?.insert === "\n" && !Object.keys(last.attributes ?? {}).length) end.pop();
  return end;
}
function unparse(blocks, fence, mdp, forceJson = false) {
  const end = unparseBlocks(mdp, fence, blocks, forceJson);
  const last = end.at(-1);
  if (last?.insert === fence + "\n") {
    end.push({ insert: "\n" });
  }
  return end;
}

// editor.ts
var MARK = "data-fenced";
var EDITOR_CSS = `
[${MARK}] { color: rgb(var(--sk_highlight_hover)) !important; font-size: 0.9em !important; }
[${MARK}] *:not(a) { color: inherit !important; }
[${MARK}="error"] { color: var(--sk_error, #e37) !important; }
[${MARK}="title"] { color: rgb(var(--sk_highlight_accent)) !important; }
`;
function markFences(editor, fenceRe) {
  var fenced = null;
  for (const el2 of editor.children) {
    var type = fenced ? "normal" : null;
    const plain = el2.tagName === "P" && el2.firstChild?.tagName !== "CODE";
    const m = plain ? fenceRe.exec(el2.textContent) : null;
    if (m) {
      const nam = m[1].trim().toLowerCase();
      if (nam === "&") {
        if (!fenced || !groupable.includes(fenced)) type = "error";
        else type = "title";
      } else if (!nam) {
        if (!fenced) {
          type = "error";
        } else {
          fenced = null;
          type = "title";
        }
      } else if (nam[0] === "+" && !fenced || nam[0] !== "+" && !Object.hasOwn(validNames, nam)) {
        type = "error";
        fenced = null;
      } else if (nam[0] === "+") {
        if (nam === "+" || validNames[fenced].includes(nam.substring(1))) {
          type = "title";
        } else {
          type = "error";
        }
      } else {
        fenced = nam;
        type = "title";
      }
    }
    if (type === null) el2.removeAttribute(MARK);
    else if (el2.getAttribute(MARK) !== type) el2.setAttribute(MARK, type);
  }
}
function unmarkFences(doc) {
  doc.querySelectorAll(`[${MARK}]`).forEach((el2) => el2.removeAttribute(MARK));
}

// popup.ts
var POP = "data-fence-popup";
var POPUP_CSS = `
[${POP}] { position: fixed; z-index: 2147483000; min-width: 240px; max-width: 380px; padding: 4px;
  border-radius: 8px; border: 1px solid rgba(128,128,128,.4);
  background: var(--dt_color-bg-primary, Canvas); color: var(--dt_color-content-hgl-1);
  box-shadow: 0 4px 16px rgba(0,0,0,.28); font-size: 13px; line-height: 1.3; }
[${POP}-row] { display: flex; gap: 12px; padding: 6px 8px; border-radius: 6px; cursor: pointer; }
[${POP}-row][data-active], [${POP}-row]:hover { background: var(--dt_color-theme-base-hgl-1); color: var(--dt_color-theme-content-hgl-1); }
[${POP}-row] span { margin-left: auto; opacity: .75; text-align: right; }
[${POP}-tip] { padding: 4px 8px; font-size: 12px; opacity: .65; }
`;
var el = null;
var items = [];
var sel = 0;
var curEditor = null;
var curQuill = null;
var remove = 0;
var mpl = 7;
function setMpl(newmpl) {
  mpl = newmpl;
}
function popupHide(editor) {
  if (editor && editor !== curEditor) return;
  el?.remove();
  el = null;
  sel = 0;
}
function popupSync(editor, quill, s) {
  if (!s || !s.items.length) {
    return popupHide();
  }
  const doc = editor.ownerDocument;
  if (!el || el.ownerDocument !== doc) {
    popupHide();
    el = doc.createElement("div");
    el.setAttribute(POP, "");
    el.setAttribute("role", "listbox");
    doc.body.appendChild(el);
  }
  curEditor = editor;
  curQuill = quill;
  items = s.items;
  sel = Math.min(sel, items.length - 1);
  remove = s.remove;
  render();
  place();
}
function render() {
  if (!el) return;
  const doc = el.ownerDocument;
  el.textContent = "";
  const mx = items.length - mpl - 1;
  const hmpl = Math.floor(mpl / 2);
  const noti = mpl % 2 == 0 ? sel - Math.ceil(mpl / 2) : -1;
  items.forEach((item, i) => {
    const row = doc.createElement("div");
    row.setAttribute(POP + "-row", "");
    row.setAttribute("role", "option");
    row.style.display = i < mpl && sel < mpl && sel < i || i > mx && sel > mx && sel > i || i != noti && Math.abs(i - sel) <= hmpl ? "" : "none";
    if (i === sel) row.setAttribute("data-active", "");
    const label = doc.createElement("strong");
    label.textContent = item;
    const desc = doc.createElement("span");
    desc.textContent = descriptions[item];
    row.append(label, desc);
    row.addEventListener("mousedown", (e) => {
      e.preventDefault();
      accept(item);
    });
    el.appendChild(row);
  });
  const tip = doc.createElement("div");
  tip.setAttribute(POP + "-tip", "");
  tip.textContent = "\u2191\u2193 choose \xB7 Tab to insert \xB7 Esc to close" + (items.length <= mpl ? "" : ` \xB7 ${items.length} total options`);
  el.appendChild(tip);
}
function place() {
  if (!el) return;
  const range = curQuill.getSelection();
  if (!range) return;
  const b = curQuill.getBounds(range.index);
  const host = curEditor.parentElement.getBoundingClientRect();
  const win = curEditor.ownerDocument.defaultView;
  const h = el.offsetHeight;
  const above = host.top + b.top - 8;
  el.style.left = `${Math.max(8, Math.min(host.left + b.left, win.innerWidth - el.offsetWidth - 8))}px`;
  el.style.top = `${above >= h ? above - h : host.top + b.bottom + 8}px`;
}
function popupHandleKey(e, editor) {
  if (!el || curEditor !== editor || !items.length) return false;
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  const use = () => {
    e.preventDefault();
    e.stopImmediatePropagation();
    return true;
  };
  const n = items.length;
  if (e.key === "Escape") {
    popupHide();
    return use();
  }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    sel = e.key === "ArrowDown" ? (sel + 1) % n : sel <= 0 ? n - 1 : sel - 1;
    render();
    return use();
  }
  if (e.key === "Tab") {
    accept(items[Math.max(0, sel)]);
    return use();
  }
  return false;
}
function accept(item) {
  const range = curQuill.getSelection();
  if (!range) return;
  const at = range.index - remove;
  if (remove) curQuill.deleteText(at, remove, "user");
  curQuill.insertText(at, item, "user");
  curQuill.setSelection(at + item.length, 0, "user");
  popupHide(curEditor);
}

// index.tsx
var EDITOR = ".ql-editor";
var RichBlocks = class extends import_slick.SlickPlugin {
  static id = id;
  static pluginName = pluginName;
  static description = description;
  static category = category;
  static defaultEnabled = defaultEnabled;
  static settings = settings;
  static requiredAPIs = requiredAPIs;
  editors = /* @__PURE__ */ new Map();
  docs = /* @__PURE__ */ new Set();
  raf = /* @__PURE__ */ new Map();
  drop = /* @__PURE__ */ new Set();
  mrkdwnToDelta;
  store;
  get fence() {
    return String(this.config.fence ?? "").trim() || ";;;";
  }
  getFenceRegex() {
    return new RegExp(`(?:
|^)[ 	]*${RegExp.escape(this.fence)}[ 	]*(.*)(?:
|$)`, "i");
  }
  start() {
    this.api.waitForExport((e) => typeof e === "function" && e.name === "convertMrkdwnToDelta").then((fn) => {
      this.mrkdwnToDelta = fn;
    });
    setMpl(this.config.mpl);
    this.api.setStyle(EDITOR_CSS + POPUP_CSS);
    this.api.onMessageSendBlocks((blocks) => {
      if (!Array.isArray(blocks)) return blocks;
      const kept = blocks.filter((b) => !this.drop.has(b.block_id));
      return parseSendBlocks(kept, this.getFenceRegex());
    });
    this.api.patchComponent("BaseEditMessage", (Original) => (props) => {
      const ref = React.useRef(null);
      React.useEffect(() => {
        const values = [props, props.message, props.item].flatMap((o) => Object.values(o ?? {}));
        const find = (re) => values.find((v) => typeof v === "string" && re.test(v));
        const ts = find(/^\d{9,11}\.\d{6}$/);
        const channel = find(/^[CDG][A-Z0-9]{6,}$/);
        const blocks = this.api.redux.getRawState()?.messages?.[channel]?.[ts]?.blocks;
        if (!blocks?.some((b) => b.type !== "rich_text")) return;
        if (!this.mrkdwnToDelta) return;
        const state = this.api.redux.getRawState();
        const parse = (text) => this.mrkdwnToDelta(state, text).ops;
        const ops = unparse(blocks, this.fence, parse, this.config.advanced && this.config.forceJsonUnparse);
        if (!ops) return;
        let quill;
        const fill = () => queueMicrotask(() => {
          quill.setContents(ops, "user");
          blocks.forEach((b) => {
            if (b.type !== "rich_text" && b.block_id) this.drop.add(b.block_id);
          });
        });
        const check = () => {
          const ed = ref.current.querySelector(EDITOR);
          quill = ed && this.quillOf(ed);
          if (!quill) return;
          observer.disconnect();
          const expectsText = blocks.some(
            (b) => b.type === "rich_text" && toMrkDwn([b]).replaceAll("\u200B", "").trim()
          );
          if (quill.getText().trim() || !expectsText) fill();
          else quill.once("text-change", fill);
        };
        const observer = new MutationObserver(check);
        observer.observe(ref.current, { childList: true, subtree: true });
        check();
        return () => {
          observer.disconnect();
          quill?.off("text-change", fill);
        };
      }, []);
      return React.createElement(
        "div",
        { ref, style: { display: "contents" } },
        React.createElement(Original, { ...props })
      );
    });
    this.track(document);
    this.api.onDocument((doc) => this.track(doc));
    this.api.storage.get("opts", void 0).then((stored) => {
      if (!this.api.isActive()) return;
      this.store = new this.api.Store(stored ?? {});
      this.api.settings.panel(() => /* @__PURE__ */ React.createElement(
        OptionList,
        {
          store: this.store,
          getConfig: () => this.config,
          onToggle: (k, value) => {
            const next = { ...this.store.get(), [k]: value };
            this.store.set(next);
            void this.api.storage.set("opts", next);
          }
        }
      ));
    });
  }
  stop() {
    for (const { off } of this.editors.values()) off();
    this.editors.clear();
    for (const id2 of this.raf.values()) cancelAnimationFrame(id2);
    this.raf.clear();
    popupHide();
    for (const doc of this.docs) unmarkFences(doc);
    this.docs.clear();
  }
  onSettingsChange() {
    setMpl(this.config.mpl);
    for (const e of this.editors.keys()) this.refresh(e);
  }
  track(doc) {
    if (this.docs.has(doc)) return;
    this.docs.add(doc);
    const opts = { capture: true, signal: this.api.signal };
    doc.addEventListener("focusin", (e) => {
      const ed = e.target?.closest?.(EDITOR);
      if (ed) this.watch(ed);
      requestAnimationFrame(() => this.editors.get(ed)?.suggest());
    }, opts);
    doc.addEventListener("focusout", (e) => {
      const ed = e.target?.closest?.(EDITOR);
      if (!ed) return;
      const next = e.relatedTarget;
      if (next && ed.contains(next)) return;
      if (next?.closest?.(".rb-popup")) return;
      popupHide(ed);
    }, opts);
    doc.addEventListener("keydown", (e) => {
      const ed = e.target?.closest?.(EDITOR);
      if (ed) popupHandleKey(e, ed);
    }, opts);
    doc.querySelectorAll(EDITOR).forEach((ed) => this.watch(ed));
  }
  quillOf(editor) {
    const q = editor.parentElement?.__quill ?? editor.closest(".ql-container")?.__quill;
    return q && typeof q.on === "function" ? q : null;
  }
  watch(editor) {
    const quill = this.quillOf(editor);
    if (!quill || this.editors.get(editor)?.quill === quill) return;
    this.editors.get(editor)?.off();
    const suggest = () => {
      if (!editor.contains(editor.ownerDocument.activeElement)) {
        popupHide(editor);
        return;
      }
      if (this.config.showPopup) {
        const state = this.store.get();
        const available = Object.keys(OPTS).filter(
          (k) => (this.config.advanced || !OPTS[k].power) && isOn(state, k)
        );
        popupSync(editor, quill, getSuggestions(quill, this.getFenceRegex(), available, this.config.advanced));
      }
    };
    const onChange = () => {
      this.refresh(editor);
      suggest();
    };
    const onSel = (range) => range ? suggest() : popupHide(editor);
    quill.on("text-change", onChange);
    quill.on("selection-change", onSel);
    this.editors.set(editor, {
      quill,
      suggest,
      off: () => {
        quill.off("text-change", onChange);
        quill.off("selection-change", onSel);
        cancelAnimationFrame(this.raf.get(editor) ?? 0);
        this.raf.delete(editor);
        popupHide(editor);
      }
    });
    this.refresh(editor);
  }
  refresh(editor) {
    cancelAnimationFrame(this.raf.get(editor) ?? 0);
    this.raf.set(editor, requestAnimationFrame(() => {
      this.raf.delete(editor);
      if (editor.isConnected) markFences(editor, this.getFenceRegex());
    }));
  }
};
return module.exports.default;
});

//# sourceURL=slick:///plugins/RichBlocks.user.js
