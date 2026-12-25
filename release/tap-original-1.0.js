(() => {
 "use strict";
 const VERSION = "1.0";
 const updateSources = [ "https://raw.githubusercontent.com/IY-0320/Tap-Original/main/", "https://cdn.jsdelivr.net/gh/IY-0320/Tap-Original@main/" ];
 const versionOk = str => typeof str === "string" && /^\d{1,4}(\.\d{1,4}){0,3}$/.test(str);
 const isNewer = (a, b) => {
  const pa = String(a).split(".").map(Number), pb = String(b).split(".").map(Number);
  for (let k = 0; k < Math.max(pa.length, pb.length); k++) if ((pa[k] || 0) !== (pb[k] || 0)) return (pa[k] || 0) > (pb[k] || 0);
  return false;
 };
 const updateState = {
  read() {
   try {
    const got = JSON.parse(window.parent.localStorage.getItem("mtOrigUpdate") || "null");
    return got && typeof got === "object" ? got : {};
   } catch {
    return {};
   }
  },
  write(patch) {
   try {
    window.parent.localStorage.setItem("mtOrigUpdate", JSON.stringify({
     ...updateState.read(),
     ...patch
    }));
    return true;
   } catch {
    return false;
   }
  }
 };
 // Downloaded versions are kept in the browser, apart from the reading data.
 async function updateFiles(mode, run) {
  let db = null, late = false, timer = 0;
  const work = (async () => {
   db = await new Promise((resolve, reject) => {
    const rq = indexedDB.open("mtOrigUpdates", 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore("files");
    rq.onsuccess = () => late ? rq.result.close() : resolve(rq.result);
    rq.onerror = () => reject(rq.error);
   });
   return new Promise((resolve, reject) => {
    const tx = db.transaction("files", mode);
    const rq = run(tx.objectStore("files"));
    tx.oncomplete = () => resolve(rq?.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
   });
  })();
  try {
   return await Promise.race([ work, new Promise((_, reject) => {
    timer = setTimeout(() => {
     late = true;
     reject(new Error("storage timeout"));
    }, 5e3);
   }) ]);
  } finally {
   clearTimeout(timer);
   db?.close();
  }
 }
 // A downloaded version is this same file, started by the installed one, which stays in charge.
 if (window.__mtOrigHost) {
  main(window.__mtOrigHost);
  return;
 }
 const frame = window.frameElement;
 const boot = window.__mtOrigHost = {
  base: VERSION,
  current: VERSION,
  alive: false,
  async start(version, code) {
   if (version) {
    let unread = false;
    for (let k = 0; k < 2 && code === undefined; k++) {
     code = await updateFiles("readonly", st => st.get(version)).then(got => got ?? null, () => undefined);
    }
    if (frame && !frame.isConnected) return false;
    if (code === undefined) unread = true;
    // Counted before it runs, so a version that freezes the page is left after two tries.
    const {trying: trying} = updateState.read();
    const tries = trying?.version === version ? Number(trying.count) || 0 : 0;
    boot.current = version;
    boot.alive = false;
    if (typeof code === "string" && code && tries < 2) {
     updateState.write({
      trying: {
       version: version,
       count: tries + 1
      }
     });
     const el = document.createElement("script");
     el.textContent = code;
     (document.head || document.documentElement).append(el);
     el.remove();
     updateState.write({
      trying: null
     });
    }
    if (boot.alive) return true;
    if (unread) {
     // The phone was only slow: use the installed version now, and try again next time.
     updateState.write({
      done: null
     });
     version = "";
    } else {
     // It did not start: go back to what worked before.
     const {prev: prev} = updateState.read();
     const back = versionOk(prev) && prev !== version ? prev : "";
     updateState.write({
      use: back,
      prev: "",
      skip: version,
      trying: null,
      done: {
       kind: "fail",
       version: version,
       at: updateState.read().done?.at
      }
     });
     await boot.start(back);
     return false;
    }
   }
   boot.current = VERSION;
   main(boot);
   return true;
  }
 };
 const {use: savedUse} = updateState.read();
 if (versionOk(savedUse) && isNewer(savedUse, VERSION)) boot.start(savedUse); else {
  if (savedUse) {
   updateState.write({
    use: "",
    prev: ""
   });
   updateFiles("readwrite", st => st.clear()).catch(() => {});
  }
  main(boot);
 }
 function main(boot) {
 const e = window.parent;
 const t = e.document;
 const n = {
  rootSelector: ".mes_text",
  messageSelector: ".mes",
  chatSelector: "#chat",
  hostSelector: "#sheld",
  cardSupport: true,
  cardFrameSelector: "#chat .mes_text iframe[srcdoc]",
  styleId: "mt-orig-style",
  toggleId: "mt-orig-toggle",
  storeKey: "mtOrigTapEnabled",
  iconVisibleKey: "mtOrigTapIconVisible",
  menuItemId: "mt-orig-menu-item",
  menuSelector: "#extensionsMenu",
  settingsId: "mt-orig-settings",
  excludeTagsKey: "mtOrigExcludeTags",
  excludeDomKey: "mtOrigExcludeDom",
  includeTagsKey: "mtOrigIncludeTags",
  touchModeKey: "mtOrigTouchMode",
  matchBiasKey: "mtOrigMatchBias",
  rangeEditKey: "mtOrigRangeEdit",
  rangeFixKey: "mtOrigRangeFixes",
  viewStyleKey: "mtOrigViewStyle",
  dialogueRuleKey: "mtOrigDialogueRule",
  settingsOpenKey: "mtOrigSettingsOpen",
  recentColorsKey: "mtOrigRecentColors",
  myDesignsKey: "mtOrigMyDesigns",
  maxMyDesigns: 12,
  readingKey: "mtOrigReading",
  maxRecentColors: 8,
  longPressMs: 500,
  maxRangeFixes: 400,
  ownViewSelector: ".mt-orig-view",
  tapMaxMove: 12,
  tapMaxMs: 550,
  ignoreSelector: [ "a", "button", "input", "textarea", "select", "label", "summary", "img", "video", "audio", "canvas", "iframe", "pre", '[contenteditable="true"]', ".mes_img_container", ".mes_button", '[class*="icb_"]' ].join(","),
  viewControlSelector: [ "a", "button", "input", "select", "textarea", "label", "summary", '[role="button"]', "[onclick]", '[tabindex]:not([tabindex="-1"])', "audio", "video" ].join(","),
  viewControlWords: [ "tts", "voice", "speech", "audio", "play", "speak", "scene", "menu" ],
  getMessageId(e) {
   return Number(e?.getAttribute("mesid"));
  },
  getShownText(e) {
   return e?.extra?.display_text ?? "";
  },
  getOtherText(e) {
   const t = e?.extra || {};
   if (t.original_translation_backup) {
    return t.original_translation_backup;
   }
   return e?.mes ?? "";
  },
  getOtherLabel(e) {
   return e?.extra?.original_translation_backup ? "번역문" : e?.is_user ? "번역본" : "원문";
  }
 };
 const o = n.tapMaxMove;
 const r = n.tapMaxMs;
 const i = new Set([ "DIV", "P", "H1", "H2", "H3", "H4", "H5", "H6", "LI", "TD", "TH", "DT", "DD", "BLOCKQUOTE", "UL", "OL", "DL", "TABLE", "THEAD", "TBODY", "TFOOT", "TR", "SECTION", "ARTICLE", "ASIDE", "HEADER", "FOOTER", "NAV", "FIGURE", "FIGCAPTION", "DETAILS", "SUMMARY", "PRE", "HR" ]);
 const s = new Set([ "LI", "TD", "TH", "DT", "DD" ]);
 const l = new Set([ "PRE", "STYLE", "SCRIPT", "HR", "IFRAME" ]);
 const a = [ "color", "font-family", "font-size", "font-weight", "font-style", "line-height", "letter-spacing", "text-align", "text-shadow" ];
 if (typeof e.__mtOrigTapCleanup === "function") {
  try {
   e.__mtOrigTapCleanup();
  } catch (e) {
   console.warn("[tap-original] previous cleanup failed", e);
  }
 }
 const c = () => {
  const t = typeof SillyTavern !== "undefined" ? SillyTavern : e.SillyTavern;
  return t.getContext();
 };
 const cacheMax = 30;
 function cacheSet(k, val) {
  p.set(k, val);
  while (p.size > cacheMax) p.delete(p.keys().next().value);
  return val;
 }
 function caretAt(doc, x, y) {
  try {
   if (typeof doc.caretRangeFromPoint === "function") {
    const r = doc.caretRangeFromPoint(x, y);
    if (r) return {
     node: r.startContainer,
     offset: r.startOffset
    };
   } else if (typeof doc.caretPositionFromPoint === "function") {
    const r = doc.caretPositionFromPoint(x, y);
    if (r && r.offsetNode) return {
     node: r.offsetNode,
     offset: r.offset
    };
   }
  } catch {}
  return null;
 }
 function caretNode(doc, x, y) {
  const r = caretAt(doc, x, y);
  if (!r) return null;
  let o = r.node;
  if (o && o.nodeType === 1) o = o.childNodes[r.offset] || o.lastChild || o;
  return o;
 }
 function classHasControlWord(el) {
  const list = el.classList;
  if (!list || !list.length) return false;
  for (const tok of list) {
   const low = tok.toLowerCase();
   if (low.startsWith("fa-") || low.startsWith("icb_")) return true;
   const parts = tok.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(/[\s_-]+/);
   if (parts.some(part => part && n.viewControlWords.some(kw => part.startsWith(kw)))) return true;
  }
  return false;
 }
 const buttonWords = new Set([ "btn", "button", "icon", "ico", "toggle", "control", "ctrl" ]);
 const roleControls = [ "tab", "switch", "menuitem", "option", "checkbox", "radio", "link", "slider" ].map(role => `[role="${role}"]`).join(",");
 // "speaker", "scene-text" or "menu-name" can just as well be the class of plain text, so text needs
 // another sign of being a button: a word like "btn" in the class, or a pointer cursor (checked separately).
 function isNamedControl(el) {
  if (!classHasControlWord(el)) return false;
  if (!/[\p{L}\p{N}]/u.test(el.textContent)) return true;
  return Array.from(el.classList).some(tok => tok.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase().split(/[\s_-]+/).some(part => buttonWords.has(part.replace(/s?\d*$/, ""))));
 }
 const u = e => String(e ?? "").replace(/\s+/g, " ").trim();
 let d = [];
 let f = [];
 let h = [];
 let m = true;
 let g = "";
 const p = new Map;
 let y = "all";
 let x = 50;
 let b = true;
 let v = {};
 const w = new WeakMap;
 function S(e) {
  const t = Array.isArray(e) ? e : String(e ?? "").split(/[\s,;，、]+/);
  const n = new Set;
  const o = [];
  for (const e of t) {
   const t = String(e ?? "").trim().replace(/^<\/?/, "").replace(/\/?>$/, "").trim();
   if (!t || !/^[\p{L}\p{N}_:.-]+$/u.test(t)) continue;
   const r = t.toLowerCase();
   if (n.has(r)) continue;
   n.add(r);
   o.push(t);
  }
  return o;
 }
 const E = e => String(e).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
 function C(e) {
  const t = e.map(E).join("|");
  return new RegExp("<(" + t + ")(?:\\s[^>]*)?>[\\s\\S]*?<\\/\\1\\s*>", "gi");
 }
 function k(e) {
  const t = String(e ?? "");
  if (!h.length) return t;
  return t.replace(C(h), "");
 }
 function T(e) {
  const t = String(e ?? "");
  if (!f.length) return t;
  return t.replace(C(f), e => {
   const t = e.replace(/^<[^>]*>/, "").replace(/<\/[^>]*>\s*$/, "");
   const n = t.split(/\r?\n/).map(e => e.replace(/<[^>]+>/g, "").trim()).filter(Boolean);
   return n.length ? `\n\n${n.join("\n\n")}\n\n` : "";
  });
 }
 function M() {
  const e = [];
  const t = new Set(f.map(e => e.toLowerCase()));
  h = d.filter(e => !t.has(e.toLowerCase()));
  for (const t of h) {
   if (/^[A-Za-z][A-Za-z0-9-]*$/.test(t)) e.push(t);
   if (m) {
    e.push(`[class*="${t}" i]`, `[id*="${t}" i]`);
   }
  }
  g = e.join(",");
  p.clear();
 }
 function L(t, n) {
  try {
   e.localStorage.setItem(t, n);
  } catch {}
 }
 try {
  const t = e.localStorage.getItem(n.excludeTagsKey);
  if (t) d = S(JSON.parse(t));
  const o = e.localStorage.getItem(n.includeTagsKey);
  if (o) f = S(JSON.parse(o));
  m = e.localStorage.getItem(n.excludeDomKey) !== "0";
 } catch {}
 try {
  const t = e.localStorage.getItem(n.touchModeKey);
  if (t === "all" || t === "dialogue" || t === "narration") y = t;
  const o = e.localStorage.getItem(n.matchBiasKey);
  if (o !== null && Number.isFinite(Number(o))) {
   x = Math.max(0, Math.min(100, Number(o)));
  }
  b = e.localStorage.getItem(n.rangeEditKey) !== "0";
  const r = JSON.parse(e.localStorage.getItem(n.rangeFixKey) || "{}");
  if (r && typeof r === "object" && !Array.isArray(r)) v = r;
 } catch {}
 // Box designs. "&" is replaced by the target selector when the CSS is built.
 const lineColor = "var(--mt-orig-line, var(--SmartThemeQuoteColor, #888))";
 const viewSkins = {
  line: {
   bg: 0,
   name: "기본 선",
   css: ""
  },
  bubble: {
   bg: 16,
   name: "말풍선",
   css: `& {\n  position: relative;\n  padding: 7px 12px;\n  border-left: 0;\n  border-radius: 12px;\n  box-shadow: none;\n  clip-path: none;\n  --mt-gap-extra: 6;\n}\n&::before {\n  content: '';\n  position: absolute;\n  top: -6px;\n  left: 14px;\n  border-left: 6px solid transparent;\n  border-right: 6px solid transparent;\n  border-bottom: 6px solid rgba(128, 128, 128, calc(var(--mt-bg-alpha, 0) * .5));\n  border-bottom-color: color-mix(in srgb, var(--mt-bg-custom, var(--mt-bg-base, #888)) calc(var(--mt-bg-alpha, 0) * 100%), transparent);\n}`
  },
  card: {
   bg: 8,
   name: "라벨 카드",
   css: `& {\n  padding: 6px 10px;\n  border-left: 0;\n  border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5));\n  border-radius: 8px;\n  --mt-bg-base: rgb(128, 128, 128);\n  box-shadow: none;\n  clip-path: none;\n}\n&::before {\n  content: attr(data-label);\n  display: block;\n  margin-bottom: 2px;\n  font-size: .75em;\n  font-weight: 600;\n  font-style: normal;\n  letter-spacing: .02em;\n  opacity: .6;\n}`
  },
  tint: {
   bg: 12,
   name: "색 배경",
   css: `& {\n  border-left: 3px solid ${lineColor};\n  border-radius: 4px;\n  box-shadow: none;\n  clip-path: none;\n}`
  },
  note: {
   bg: 7,
   name: "점선 메모",
   css: `& {\n  padding: 6px 10px;\n  border-left: 0;\n  border: 1px dashed ${lineColor};\n  border-radius: 6px;\n  box-shadow: none;\n  clip-path: none;\n}`
  },
  minimal: {
   bg: 0,
   name: "미니멀",
   css: `& {\n  position: relative;\n  padding: 0 0 0 1.3em;\n  border-left: 0;\n  box-shadow: none;\n  clip-path: none;\n}\n&::before {\n  content: '\\21B3';\n  position: absolute;\n  top: 0;\n  left: .2em;\n  font-style: normal;\n  opacity: .5;\n}`
  }
 };
 function skinCss(sel, key) {
  const skin = viewSkins[key];
  if (skin && typeof skin.css === "function") return skin.css(sel);
  return skin && skin.css ? "\n" + skin.css.replace(/&/g, sel) : "";
 }
 const viewStyleDefaults = Object.freeze({
  skin: "line",
  follow: true,
  scale: 92,
  opacity: 92,
  bgOpacity: 0,
  bgColor: ""
 });
 const clampNum = (val, lo, hi, def) => {
  const num = Number(val);
  return Number.isFinite(num) ? Math.max(lo, Math.min(hi, num)) : def;
 };
 // Every design keeps its own size, opacity and colour. "viewStyle" is the design in use.
 const lookOf = (skin, raw) => ({
  follow: raw?.follow !== false,
  scale: clampNum(raw?.scale ?? NaN, 70, 120, viewStyleDefaults.scale),
  opacity: clampNum(raw?.opacity ?? NaN, 40, 100, viewStyleDefaults.opacity),
  bgOpacity: clampNum(raw?.bgOpacity ?? NaN, 0, 100, viewSkins[skin].bg),
  bgColor: /^#[0-9a-f]{6}$/i.test(raw?.bgColor || "") ? raw.bgColor : ""
 });

 // ---- My designs: boxes the user makes. Each one is registered in viewSkins under its id ----
 const edgeKinds = [ [ "none", "선 없음" ], [ "left", "왼쪽 선" ], [ "all", "전체" ], [ "dash", "점선" ], [ "under", "밑줄" ] ];
 const presetFields = {
  line: { edge: "left", width: 2, radius: 8, pad: 5 },
  bubble: { edge: "none", width: 2, radius: 12, pad: 7 },
  card: { edge: "all", width: 1, radius: 8, pad: 6 },
  tint: { edge: "left", width: 3, radius: 4, pad: 5 },
  note: { edge: "dash", width: 1, radius: 6, pad: 6 },
  minimal: { edge: "none", width: 2, radius: 0, pad: 2 }
 };
 const cleanHex = val => /^#[0-9a-f]{6}$/i.test(val || "") ? val.toLowerCase() : "";
 const hexRgb = hex => [ 1, 3, 5 ].map(at => parseInt(hex.slice(at, at + 2), 16)).join(", ");
 const cleanName = val => (typeof val === "string" ? val : "").replace(/\*\/|[\u0000-\u001f]/g, "").trim().slice(0, 12);
 function cleanDesign(raw) {
  const num = (val, lo, hi, def) => Math.round(clampNum(val ?? NaN, lo, hi, def));
  return {
   id: /^my[a-z0-9]{1,14}$/.test(raw?.id || "") ? raw.id : "",
   name: cleanName(raw?.name) || "내 디자인",
   edge: edgeKinds.some(([key]) => key === raw?.edge) ? raw.edge : "left",
   width: num(raw?.width, 1, 6, 2),
   radius: num(raw?.radius, 0, 20, 8),
   pad: num(raw?.pad, 0, 16, 6),
   line: cleanHex(raw?.line),
   text: cleanHex(raw?.text),
   shadow: Boolean(raw?.shadow),
   css: typeof raw?.css === "string" ? raw.css.slice(0, 12e3) : "",
   pic: typeof raw?.pic === "string" && raw.pic.length < 6e5 && /^data:image\/(webp|jpeg|png);base64,[a-z0-9+/=]+$/i.test(raw.pic) ? raw.pic : "",
   picX: Math.round(clampNum(raw?.picX ?? NaN, 0, 100, 50) * 10) / 10,
   picY: Math.round(clampNum(raw?.picY ?? NaN, 0, 100, 50) * 10) / 10,
   picZoom: num(raw?.picZoom, 100, 300, 100),
   picRatio: clampNum(raw?.picRatio ?? NaN, 0, 1000, 0)
  };
 }
 // CSS is parsed in a document that is never shown and written back out by the browser,
 // so broken or hostile text can't reach the page as it was typed.
 function parseCss(text) {
  try {
   const doc = t.implementation.createHTMLDocument("");
   const el = doc.createElement("style");
   el.textContent = text;
   doc.head.appendChild(el);
   return Array.from(el.sheet?.cssRules || []);
  } catch {
   return [];
  }
 }
 function splitCss(src) {
  const out = {
   decls: "",
   blocks: []
  };
  let head = "", body = "", sel = "", quote = "", depth = 0;
  for (let at = 0; at < src.length; at++) {
   const ch = src[at];
   let piece = ch;
   if (ch === "\\") {
    piece += src[++at] || "";
   } else if (quote) {
    if (ch === quote || ch === "\n") quote = "";
   } else if (ch === "/" && src[at + 1] === "*") {
    const end = src.indexOf("*/", at + 2);
    at = end < 0 ? src.length : end + 1;
    piece = " ";
   } else if (ch === '"' || ch === "'") {
    quote = ch;
   } else if (ch === "{") {
    if (depth++ === 0) {
     const cut = head.lastIndexOf(";") + 1;
     out.decls += head.slice(0, cut);
     sel = head.slice(cut).trim();
     head = body = "";
     continue;
    }
   } else if (ch === "}") {
    if (!depth) {
     head += ";";
     continue;
    }
    if (--depth === 0) {
     out.blocks.push([ sel, body ]);
     continue;
    }
   }
   if (depth) body += piece; else head += piece;
  }
  if (depth) out.blocks.push([ sel, body ]); else out.decls += head;
  return out;
 }
 // Nothing may be loaded from the network by a design.
 const loadsStuff = val => /(?:url|image-set|image|src|expression|element)\s*\(|javascript:/i.test(String(val).replace(/\\([0-9a-f]{1,6})\s?|\\([^])/gi, (all, hex, ch) => {
  const code = hex ? parseInt(hex, 16) : 0;
  return hex ? code > 0 && code < 1114112 ? String.fromCodePoint(code) : "" : ch;
 }));
 // Layout stays ours: these would hide text, cover the page or fight the sliders.
 const boxBanned = [ "position", "z-index", "display", "float", "pointer-events", "visibility", "content-visibility", "height", "max-height", "block-size", "max-block-size", "opacity", "font-size", "zoom", "writing-mode", "user-select", "-webkit-user-select", "top", "right", "bottom", "left", "contain", "container-type" ];
 const partKinds = new Set([ "", ":hover", "::before", "::after", ":before", ":after", "::first-line", "::first-letter", ":hover::before", ":hover::after" ]);
 function partOf(sel) {
  const one = sel.trim();
  if (one === ":root") return "";
  const hit = one.match(/^(?:&|[.#]?[\w-]+(?:[.#][\w-]+)*)?((?::{1,2}[a-z-]+)*)$/i);
  if (!hit || /^(html|body)\b/i.test(one)) return null;
  const part = hit[1].toLowerCase();
  return partKinds.has(part) ? part : null;
 }
 function readDesignCss(src, id) {
  const got = {
   parts: [],
   frames: "",
   owns: new Set,
   gap: 0,
   blocked: false
  };
  if (!String(src || "").trim()) return got;
  const {decls, blocks} = splitCss(src);
  const names = new Map;
  const heavy = new Set;
  // Words in front of the first "property:" line are the AI talking.
  const rules = decls.trim() ? [ [ "", decls.replace(/^[^;]*\n(?=\s*[\w-]+\s*:)/, "") ] ] : [];
  blocks.forEach(([sel, body]) => {
   const frame = sel.match(/@(?:-webkit-)?keyframes\s+([\w-]+)$/i);
   if (frame) {
    const name = `mt-${id || "draft"}-${frame[1]}`;
    const rule = parseCss(`@keyframes ${name}{${body}}`)[0];
    if (!rule || !/^@(-webkit-)?keyframes/i.test(rule.cssText)) return;
    if (loadsStuff(rule.cssText)) {
     got.blocked = true;
     return;
    }
    // Animated values beat normal rules, so the same limits apply here.
    Array.from(rule.cssRules).forEach(step => [ "position", "z-index", "display", "visibility", "content-visibility", "pointer-events", "font-size", "zoom" ].forEach(prop => step.style.removeProperty(prop)));
    names.set(frame[1], name);
    if (Array.from(rule.cssRules).some(step => Array.from(step.style).some(prop => !/^(opacity|transform|translate|rotate|scale|animation-timing-function)$/.test(prop)))) heavy.add(name);
    got.frames += "\n" + rule.cssText;
    return;
   }
   if (sel.includes("@")) return;
   let list = sel.split(",").map(partOf);
   if (list.every(part => part === null)) {
    // The line before may have lost its ";".
    const cut = sel.lastIndexOf("\n");
    if (cut < 0) return;
    rules.push([ "", sel.slice(0, cut) ]);
    list = [ partOf(sel.slice(cut)) ];
   }
   new Set(list.filter(part => part !== null)).forEach(part => {
    const inner = splitCss(body);
    rules.push([ part, inner.decls ]);
    if (part === "") inner.blocks.forEach(([sub, text]) => {
     const kinds = sub.split(",").filter(one => /^\s*[&:]/.test(one)).map(partOf);
     new Set(kinds).forEach(kind => kind !== null && rules.push([ kind, splitCss(text).decls ]));
    });
   });
  });
  rules.forEach(([part, body]) => {
   const st = parseCss(`x{${body.replace(/(^|[;\s])all\s*:[^;]*/gi, "$1")}}`)[0]?.style;
   if (!st) return;
   const isBox = !/before|after/.test(part);
   if (isBox) boxBanned.forEach(prop => st.removeProperty(prop)); else {
    const pos = st.getPropertyValue("position");
    if (pos && !/^(static|relative|absolute)$/.test(pos)) st.setProperty("position", "absolute");
    st.removeProperty("pointer-events");
   }
   [ ...Array.from(st), "background", "mask", "-webkit-mask", "border-image", "list-style", "content", "cursor", "filter", "backdrop-filter" ].forEach(prop => {
    if (loadsStuff(st.getPropertyValue(prop))) {
     st.removeProperty(prop);
     got.blocked = true;
    }
   });
   const anim = st.getPropertyValue("animation-name");
   if (anim) {
    const used = anim.split(",").map(name => names.get(name.trim()) || name.trim());
    st.setProperty("animation-name", used.join(", "));
    // Movement that repaints the box all the time drains a phone: it plays twice, then rests.
    if (used.some(name => heavy.has(name))) st.setProperty("animation-iteration-count", st.getPropertyValue("animation-iteration-count").replace(/infinite/g, "2") || "2");
   }
   if (part === "") {
    a.forEach(prop => {
     if (st.getPropertyValue(prop)) got.owns.add(prop);
    });
    if ([ "background", "background-color", "background-image" ].some(prop => {
     const val = st.getPropertyValue(prop);
     return val && !/^(initial|none)$/.test(val);
    })) got.owns.add("background");
    [ "margin-top", "margin-bottom" ].forEach(prop => {
     const px = parseFloat(st.getPropertyValue(prop));
     if (px < 0 || px > 60) st.removeProperty(prop); else if (prop === "margin-top" && px > 4) got.gap = px - 4;
    });
   }
   const text = st.cssText.replace(/\s*!important/gi, "");
   if (!text) return;
   if (loadsStuff(text)) {
    got.blocked = true;
    return;
   }
   got.parts.push([ part, isBox ? text : `${text} pointer-events: none;` ]);
  });
  [ "before", "after" ].forEach(kind => {
   if (got.parts.some(([part]) => part.includes(kind))) got.parts.unshift([ "::" + kind, 'content: "";' ]);
  });
  return got;
 }
 const picUrls = new Map;
 function picUrl(data) {
  if (!picUrls.has(data)) {
   try {
    const raw = e.atob(data.slice(data.indexOf(",") + 1));
    const bytes = Uint8Array.from(raw, ch => ch.charCodeAt(0));
    picUrls.set(data, e.URL.createObjectURL(new e.Blob([ bytes ], {
     type: data.slice(5, data.indexOf(";"))
    })));
   } catch {
    return data;
   }
  }
  return picUrls.get(data);
 }
 function dropPics(keep = []) {
  picUrls.forEach((url, data) => {
   if (keep.includes(data)) return;
   e.URL.revokeObjectURL(url);
   picUrls.delete(data);
  });
 }
 // A picture made larger than "cover" needs the size of its box, which a style sheet can't know.
 // It keeps the same scale in short and long boxes, and only grows where it would leave a gap.
 const picFits = new WeakMap;
 const picWatchers = new WeakMap;
 function sizePic(el) {
  const d = picFits.get(el);
  if (!d || !el.isConnected) return false;
  const wide = Math.max(el.clientWidth * d.picZoom / 100, el.clientHeight * d.picRatio);
  if (wide) el.style.setProperty("--mt-pic-size", `${Math.ceil(wide)}px auto`);
  return true;
 }
 function fitPic(el, d) {
  const win = el.ownerDocument.defaultView;
  const old = picWatchers.get(win);
  if (picFits.delete(el)) old?.unobserve(el);
  if (!d?.pic || !d.picRatio || d.picZoom <= 100) {
   el.style.removeProperty("--mt-pic-size");
   return;
  }
  picFits.set(el, d);
  if (!win?.ResizeObserver) {
   sizePic(el);
   return;
  }
  // Also runs once right away, before the box is drawn.
  const watcher = old || new win.ResizeObserver(list => list.forEach(({target}) => sizePic(target) || watcher.unobserve(target)));
  picWatchers.set(win, watcher);
  watcher.observe(el);
 }
 // Turns a design into an entry like the built-in ones.
 function designSkin(d) {
  const got = readDesignCss(d.css, d.id);
  if (d.text) got.owns.add("color");
  const line = d.line || lineColor;
  const edge = {
   none: "",
   left: `border-left: ${d.width}px solid ${line};`,
   all: `border: ${d.width}px solid ${line};`,
   dash: `border: ${d.width}px dashed ${line};`,
   under: `border-bottom: ${d.width}px solid ${line};`
  }[d.edge];
  const veil = "rgba(var(--mt-veil-custom, var(--mt-veil, 128, 128, 128)), calc(1 - var(--mt-bg-alpha, 0)))";
  let box = `position: relative; box-sizing: border-box; isolation: isolate; clip-path: none; border: 0; ${edge} border-radius: ${d.radius}px; padding: ${d.pad}px ${d.pad + 5}px; box-shadow: ${d.shadow ? "0 3px 8px rgba(0, 0, 0, .28)" : "none"};`;
  if (d.text) box += ` color: ${d.text};`;
  if (d.pic) box += ` background: linear-gradient(${veil}, ${veil}), url("${picUrl(d.pic)}") ${d.picX}% ${d.picY}% / var(--mt-pic-size, cover) no-repeat;`;
  if (got.owns.has("color")) {
   box += " text-shadow: none;";
   got.owns.add("text-shadow");
  }
  if (got.gap) box += ` --mt-gap-extra: ${got.gap};`;
  return {
   bg: 0,
   name: d.name,
   my: d,
   owns: got.owns,
   blocked: got.blocked,
   found: got.parts.length > 0,
   // The extra ":not" makes these rules win over themes that style ".mes_text p".
   css: raw => {
    const sel = `${raw}:not(#_#_)`;
    const inside = (tags, text) => `\n${tags.map(tag => `${sel} ${tag}`).join(", ")} { ${text} }`;
    let css = `\n${sel} { ${box} }` + got.parts.map(([part, text]) => `\n${sel}${part} { ${text} }`).join("");
    if (got.owns.has("color")) css += inside([ "q", "em", "i", "u" ], "color: inherit;");
    if (got.owns.has("text-shadow")) css += inside([ "*" ], "text-shadow: inherit;");
    if (got.frames) css += got.frames + `\n@media (prefers-reduced-motion: reduce) { ${sel}, ${sel}::before, ${sel}::after { animation: none; } }`;
    return css;
   }
  };
 }
 let myDesigns = [];
 try {
  const saved = JSON.parse(e.localStorage.getItem(n.myDesignsKey) || "[]");
  if (Array.isArray(saved)) saved.slice(0, n.maxMyDesigns).map(cleanDesign).forEach(d => {
   if (!d.id || viewSkins[d.id]) return;
   myDesigns.push(d);
   viewSkins[d.id] = designSkin(d);
  });
 } catch {}
 function storeDesigns(list) {
  try {
   e.localStorage.setItem(n.myDesignsKey, JSON.stringify(list));
  } catch {
   return false;
  }
  myDesigns = list;
  dropPics(list.map(d => d.pic));
  return true;
 }
 const skinOwns = prop => Boolean(viewSkins[viewStyle.skin]?.owns?.has(prop));
 // Over a picture the text needs a light or dark veil, whichever is opposite to the text.
 function veilOf(view) {
  const color = view.ownerDocument.defaultView.getComputedStyle(view).color;
  let rgb = /^rgb/.test(color) ? color.match(/[\d.]+/g) : null;
  if (!rgb && color) {
   // oklch() and the like: let a canvas turn it into plain numbers.
   try {
    const canvas = t.createElement("canvas");
    canvas.width = canvas.height = 1;
    const pen = canvas.getContext("2d");
    pen.fillStyle = color;
    pen.fillRect(0, 0, 1, 1);
    rgb = pen.getImageData(0, 0, 1, 1).data;
   } catch {}
  }
  if (!rgb) return "";
  const light = rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114 > 140;
  return light ? "20, 20, 24" : "255, 255, 255";
 }
 function setVeil(view) {
  const veil = veilOf(view);
  if (veil) view.style.setProperty("--mt-veil", veil);
 }
 function veilView(view) {
  const my = viewSkins[viewStyle.skin]?.my;
  if (my?.pic) setVeil(view); else view.style.removeProperty("--mt-veil");
  fitPic(view, my);
 }
 let skinLooks = {};
 let viewStyle = {
  ...viewStyleDefaults
 };
 try {
  const raw = JSON.parse(e.localStorage.getItem(n.viewStyleKey) || "null");
  if (raw && typeof raw === "object") {
   const skin = Object.hasOwn(viewSkins, raw.skin) ? raw.skin : viewStyleDefaults.skin;
   Object.keys(viewSkins).forEach(k => {
    const own = raw.looks?.[k];
    if (own && typeof own === "object") skinLooks[k] = lookOf(k, own);
   });
   // The values saved next to "skin" belong to the design in use (also in older saves).
   viewStyle = {
    skin: skin,
    ...lookOf(skin, raw)
   };
  }
 } catch {}
 const dialogueDefaults = Object.freeze({
  quotes: "\"“‘「『《〈«＂",
  nameColon: false,
  anyQuote: false,
  italicNarration: false
 });
 let dialogueRule = {
  ...dialogueDefaults
 };
 try {
  const raw = JSON.parse(e.localStorage.getItem(n.dialogueRuleKey) || "null");
  if (raw && typeof raw === "object") {
   dialogueRule = {
    quotes: typeof raw.quotes === "string" ? raw.quotes : dialogueDefaults.quotes,
    nameColon: Boolean(raw.nameColon),
    anyQuote: Boolean(raw.anyQuote),
    italicNarration: Boolean(raw.italicNarration)
   };
  }
 } catch {}
 M();
 function A(e) {
  if (!g || !e) return false;
  try {
   for (let t = e; t && t.nodeType === 1; t = t.parentElement) {
    if (t.hasAttribute("data-mt-holder") || t.matches(n.rootSelector) || t.matches(keptSelector)) {
     return false;
    }
    if (t.matches(g)) return true;
   }
  } catch {}
  return false;
 }
 function I(e) {
  let t = 5381;
  const n = String(e);
  for (let e = 0; e < n.length; e++) {
   t = (t << 5) + t + n.charCodeAt(e) | 0;
  }
  return t >>> 0;
 }
 function N(e, n) {
  const o = t.createElement("div");
  o.innerHTML = e;
  o.style.position = "absolute";
  o.style.visibility = "hidden";
  o.style.pointerEvents = "none";
  o.style.left = "-100000px";
  if (n > 0) o.style.width = `${n}px`;
  o.setAttribute("data-mt-holder", "1");
  t.body.appendChild(o);
  return o;
 }
 function $(e, t, n, o, r) {
  if (!h.length) return [];
  const i = String(o ?? "").match(C(h));
  if (!i || !i.length) return [];
  const s = `${n}|${String(o).length}|${I(o)}|${h.join(",")}`;
  if (p.has(s)) return p.get(s);
  const l = [];
  for (const o of i) {
   let i = null;
   try {
    i = N(he(e, o, t, n), r);
    Z(i).forEach(e => l.push(e.text));
   } catch (e) {
    console.warn("[tap-original] excluded block render failed", e);
   } finally {
    i?.remove();
   }
  }
  cacheSet(s, l);
  return l;
 }
 function O(e, t) {
  const n = e.length;
  const o = t.length;
  const r = new Set;
  if (!n || !o) return r;
  if (n * o > 4e6) {
   let i = 0;
   for (let s = 0; s < n && i < o; s++) {
    if (e[s] === t[i]) {
     r.add(s);
     i++;
    }
   }
   return r;
  }
  const i = o + 1;
  const s = new Uint16Array((n + 1) * i);
  for (let r = n - 1; r >= 0; r--) {
   for (let n = o - 1; n >= 0; n--) {
    s[r * i + n] = e[r] === t[n] ? s[(r + 1) * i + n + 1] + 1 : Math.max(s[(r + 1) * i + n], s[r * i + n + 1]);
   }
  }
  let l = 0;
  let a = 0;
  while (l < n && a < o) {
   if (e[l] === t[a]) {
    r.add(l);
    l++;
    a++;
   } else if (s[(l + 1) * i + a] >= s[l * i + a + 1]) {
    l++;
   } else {
    a++;
   }
  }
  return r;
 }
 function B(e, t, n, o, r) {
  const i = `base|${n}|${String(o).length}|${I(o)}|${h.join(",")}`;
  if (p.has(i)) return p.get(i);
  const s = String(o ?? "").replace(C(h), "");
  let l = null;
  let a = [];
  try {
   l = N(he(e, s, t, n), r);
   a = Z(l).map(plainEntry);
  } catch (e) {
   console.warn("[tap-original] base render failed", e);
  } finally {
   l?.remove();
  }
  cacheSet(i, a);
  return a;
 }
 function D(e, t, n, o, r, i) {
  if (!h.length) return e;
  const s = String(r ?? "");
  if (!(s.match(C(h)) || []).length) return e;
  const l = f.length > 0 && (s.match(C(f)) || []).length > 0;
  if (!l) {
   const s = B(t, n, o, r, i);
   const l = O(e.map(plainEntry), s);
   if (s.length && l.size >= Math.ceil(s.length * .6) && l.size < e.length) {
    return e.filter((e, t) => l.has(t));
   }
  }
  return P(e, $(t, n, o, r, i));
 }
 function P(e, t) {
  if (!t.length) return e;
  const n = new Map;
  t.forEach(e => n.set(e, (n.get(e) || 0) + 1));
  return e.filter(e => {
   const t = n.get(e.text) || 0;
   if (t <= 0) return true;
   n.set(e.text, t - 1);
   return false;
  });
 }
 function R(e) {
  const t = S(e);
  if (t.join("\n") === d.join("\n")) return;
  d = t;
  L(n.excludeTagsKey, JSON.stringify(d));
  M();
  q(true);
 }
 function V(e) {
  const t = S(e);
  if (t.join("\n") === f.join("\n")) return;
  f = t;
  L(n.includeTagsKey, JSON.stringify(f));
  M();
  q();
 }
 function q(clearCards) {
  const e = Array.from(t.querySelectorAll(n.ownViewSelector)).map(e => {
   const [ id, block, seg ] = String(e.dataset.mtKey || "").split("|").map(Number);
   return {
    id: id,
    block: block,
    seg: seg,
    text: e.dataset.mtShown,
    kept: keptRoot(e)
   };
  }).filter(e => (e.kept || Number.isFinite(e.id)) && e.text);
  if (clearCards) Ce(); else t.querySelectorAll(n.ownViewSelector).forEach(e => e.remove());
  e.forEach(e => {
   const o = t.querySelector(`${n.chatSelector} ${n.messageSelector}[mesid="${e.id}"]`);
   const r = e.kept || o?.querySelector(n.rootSelector);
   if (!r) return;
   try {
    We(null, {
     root: r,
     text: e.text,
     block: e.block,
     seg: e.seg
    });
   } catch (e) {
    console.warn("[tap-original] reopen failed", e);
   }
  });
 }
 function F(e) {
  m = Boolean(e);
  L(n.excludeDomKey, m ? "1" : "0");
  M();
  q(true);
 }
 const _ = e => {
  const t = e?.nodeType === 1 ? e : e?.parentElement;
  return Boolean(t?.closest?.(n.ownViewSelector));
 };
 const z = t => e.getComputedStyle(t);
 // A paragraph is normally an element. Text that sits next to blocks inside the same parent has no
 // element of its own, e.g. <li><b>Heading</b>: <ul>...</ul></li> or a line right after </details>.
 // It is kept as a run {parent, nodes}; the message's own markup is never changed.
 const blockDisplays = [ "block", "flow-root", "list-item", "table", "table-cell", "flex", "grid" ];
 function isBlockChild(c) {
  if (i.has(c.tagName) || l.has(c.tagName)) return true;
  try {
   return blockDisplays.includes(z(c).display);
  } catch {
   return false;
  }
 }
 const isOwnView = c => c.nodeType === 1 && c.matches(n.ownViewSelector);
 const isRun = p2 => Array.isArray(p2.nodes);
 const partsOf = p2 => isRun(p2) ? p2.nodes : Array.from(p2.childNodes);
 // Children of a mixed parent in order: elements stay as they are, loose text becomes runs.
 function childParts(parent, root) {
  const parts = [];
  let nodes = [];
  const flush = () => {
   while (nodes.length && nodes[0].nodeType !== 1 && !String(nodes[0].nodeValue).trim()) nodes.shift();
   while (nodes.length && nodes[nodes.length - 1].nodeType !== 1 && !String(nodes[nodes.length - 1].nodeValue).trim()) nodes.pop();
   const run = {
    parent: parent,
    nodes: nodes
   };
   // A single inline element right under the message is a paragraph by itself already.
   if (nodes.length === 1 && nodes[0].nodeType === 1 && parent === root) parts.push(nodes[0]); else if (nodes.length && K(run)) parts.push(run); else parts.push(...nodes.filter(c => c.nodeType === 1));
   nodes = [];
  };
  for (const c of Array.from(parent.childNodes)) {
   if (c.nodeType === 3) nodes.push(c); else if (c.nodeType !== 1 || isOwnView(c)) continue; else if (isBlockChild(c) || c.firstElementChild && Y(c)) {
    flush();
    parts.push(c);
   } else nodes.push(c);
  }
  flush();
  return parts;
 }
 // Text without our own boxes and without elements the user excluded.
 function cleanText(box) {
  box.querySelectorAll(g ? `${n.ownViewSelector},${g}` : n.ownViewSelector).forEach(v => v.remove());
  return box.textContent;
 }
 function H(e) {
  const o = t.createElement("div");
  partsOf(e).forEach(c => o.appendChild(c.cloneNode(true)));
  return cleanText(o);
 }
 // Same text without small controls other scripts add (a "🔊" button), for comparing with a fresh render.
 function plainEntry(e) {
  const box = t.createElement("div");
  box.innerHTML = e.html();
  box.querySelectorAll("*").forEach(c => {
   if (c.tagName === "BUTTON" || (c.matches('[role="button"]') || classHasControlWord(c)) && !/[\p{L}\p{N}]/u.test(c.textContent)) c.remove();
  });
  return u(cleanText(box));
 }
 function K(e) {
  return Boolean(u(H(e)));
 }
 function j(e) {
  return e.matches(n.ignoreSelector) || e.closest(n.ownViewSelector) !== null || A(e);
 }
 function Y(e) {
  return Array.from(e.querySelectorAll("*")).some(e => {
   if (j(e) || l.has(e.tagName)) return false;
   const t = z(e);
   return i.has(e.tagName) && t.display !== "none" && K(e);
  });
 }
 function X(e) {
  return Array.from(e.children).filter(e => {
   if (j(e)) return false;
   const t = e.getBoundingClientRect();
   return t.width > 0 || t.height > 0;
  });
 }
 function W(e) {
  const t = z(e);
  const n = t.display === "flex" || t.display === "inline-flex";
  const o = t.display === "grid" || t.display === "inline-grid";
  if (!n && !o) return false;
  if (n && !t.flexDirection.startsWith("row")) {
   return false;
  }
  const r = X(e);
  if (r.length < 2) return false;
  const i = r.map(e => Math.round(e.getBoundingClientRect().top));
  return i.every(e => Math.abs(e - i[0]) <= 2);
 }
 function Q(e) {
  const t = [];
  function n(o) {
   for (const r of childParts(o, e)) {
    if (isRun(r)) {
     t.push(r);
     continue;
    }
    if (j(r) || l.has(r.tagName)) continue;
    const nested = Y(r);
    if (W(r) && !nested) {
     if (K(r)) t.push(r);
     continue;
    }
    if (nested) {
     n(r);
     continue;
    }
    const s = z(r).display;
    const a = i.has(r.tagName) || [ "block", "flow-root", "list-item", "table-cell" ].includes(s);
    if ((a || o === e) && K(r)) {
     t.push(r);
    }
   }
  }
  n(e);
  return t;
 }
 function U(e) {
  if (isRun(e)) return e.nodes.flatMap(c => c.nodeType !== 1 ? [] : c.tagName === "BR" ? [ c ] : Array.from(c.querySelectorAll("br"))).filter(e => !_(e));
  if (W(e)) return [];
  return Array.from(e.querySelectorAll("br")).filter(e => !_(e));
 }
 function G(e) {
  const o = U(e);
  if (!o.length) {
   return [ {
    index: 0,
    text: u(H(e)),
    range: null
   } ];
  }
  const r = [];
  let i = null;
  for (let s = 0; s <= o.length; s++) {
   const l = t.createRange();
   if (i) {
    l.setStartAfter(i);
   } else if (isRun(e)) {
    l.setStartBefore(e.nodes[0]);
   } else {
    l.setStart(e, 0);
   }
   if (s < o.length) {
    l.setEndBefore(o[s]);
   } else if (isRun(e)) {
    l.setEndAfter(e.nodes[e.nodes.length - 1]);
   } else {
    l.setEnd(e, e.childNodes.length);
   }
   const a = t.createElement("div");
   a.appendChild(l.cloneContents());
   r.push({
    index: s,
    text: u(cleanText(a)),
    range: l
   });
   i = o[s] || null;
  }
  return r;
 }
 function J(e, n) {
  const o = t.createElement("div");
  if (!n.range) {
   if (!isRun(e)) return e.innerHTML;
   e.nodes.forEach(c => o.appendChild(c.cloneNode(true)));
   return o.innerHTML;
  }
  o.appendChild(n.range.cloneContents());
  return o.innerHTML;
 }
 function Z(e) {
  const t = [];
  Q(e).forEach((e, n) => {
   const o = !isRun(e) && W(e);
   G(e).forEach(r => {
    if (!r.text) return;
    t.push({
     blockIndex: n,
     segmentIndex: r.index,
     text: r.text,
     length: r.text.length,
     row: o,
     html: () => o ? e.outerHTML : J(e, r)
    });
   });
  });
  return t;
 }
 const ee = [ [ 1, 1, .12 ], [ 1, 0, 4.6 ], [ 0, 1, 4.6 ], [ 2, 1, 2.4 ], [ 1, 2, 2.4 ], [ 2, 2, 4.5 ], [ 3, 1, 4 ], [ 1, 3, 4 ] ];
 const te = 6.8;
 const ne = /^[\s]*([#>\-*\u2022\u00b7\u203b\u2605\u2606\u25c6\u25c7\u25a0\u25a1\u25cb\u25cf\u2014\u2500])/;
 function oe(e) {
  const t = e < 0 ? -1 : 1;
  const n = Math.abs(e);
  const o = 1 / (1 + .3275911 * n);
  const r = 1 - ((((1.061405429 * o - 1.453152027) * o + 1.421413741) * o - .284496736) * o + .254829592) * o * Math.exp(-n * n);
  return t * r;
 }
 function re(e) {
  return 1 - oe(Math.abs(e) / Math.SQRT2);
 }
 function ie(e) {
  if (e._features) return e._features;
  const t = String(e.text || "");
  const n = t.normalize("NFKC");
  const o = new Set(n.toLowerCase().match(/\d+|[a-z]{2,}/g) || []);
  const r = (t.match(ne) || [])[1] || "";
  const i = (t.match(/[\u300c\u300e\u201c\u2018\u300a\u00ab]/g) || []).length;
  const s = (t.match(/"/g) || []).length;
  e._features = {
   dialogue: i + Math.ceil(s / 2),
   questions: (t.match(/[?\uff1f]/g) || []).length,
   exclaims: (t.match(/[!\uff01]/g) || []).length,
   anchors: o,
   lead: r
  };
  return e._features;
 }
 function se(e) {
  const t = {
   dialogue: 0,
   questions: 0,
   exclaims: 0,
   anchors: new Set,
   leads: new Set
  };
  e.forEach(e => {
   const n = ie(e);
   t.dialogue += n.dialogue;
   t.questions += n.questions;
   t.exclaims += n.exclaims;
   n.anchors.forEach(e => t.anchors.add(e));
   if (n.lead) t.leads.add(n.lead);
  });
  t.leadKey = Array.from(t.leads).sort().join("");
  return t;
 }
 function le(n, o) {
  let r = 0;
  r += 1.6 * Math.min(3, Math.abs(n.dialogue - o.dialogue));
  r += .7 * Math.min(3, Math.abs(n.questions - o.questions));
  r += .25 * Math.min(3, Math.abs(n.exclaims - o.exclaims));
  if (n.anchors.size && o.anchors.size) {
   let e = 0;
   n.anchors.forEach(t => {
    if (o.anchors.has(t)) e++;
   });
   r -= 1.5 * e / Math.max(n.anchors.size, o.anchors.size);
  }
  if (n.leadKey !== o.leadKey) r += .8;
  return r;
 }
 function ae(e, t, n) {
  const o = Math.max(1, e);
  const r = (t - o * n) / Math.sqrt(o * te);
  return -Math.log(Math.max(1e-6, re(r)));
 }
 function ce(e, t) {
  const n = e.length;
  const o = t.length;
  const r = 1e12;
  const i = [ 0 ];
  e.forEach(e => i.push(i[i.length - 1] + e.length));
  const s = [ 0 ];
  t.forEach(e => s.push(s[s.length - 1] + e.length));
  if (!i[n] || !s[o]) return null;
  const l = s[o] / i[n];
  const a = Math.pow(2, (x - 50) / 25);
  const c = Math.max(8, Math.ceil(.25 * Math.max(n, o)));
  const u = o + 1;
  const d = new Float64Array((n + 1) * u).fill(r);
  const f = new Int8Array((n + 1) * u).fill(-1);
  d[0] = 0;
  // Every window (start, length 1-3) is compared many times, so summarize each one once.
  const windows = list => {
   const seen = [];
   return (from, to) => seen[from * 4 + to - from] ??= se(list.slice(from, to));
  };
  const winE = windows(e);
  const winT = windows(t);
  for (let h = 0; h <= n; h++) {
   const m = n ? h * o / n : 0;
   for (let g = 0; g <= o; g++) {
    const p = d[h * u + g];
    if (p >= r || Math.abs(g - m) > c) continue;
    for (let r = 0; r < ee.length; r++) {
     const [c, m, y] = ee[r];
     const x = h + c;
     const b = g + m;
     if (x > n || b > o) continue;
     const v = i[x] - i[h];
     const w = s[b] - s[g];
     let S = c === 1 && m === 1 ? y : y * a;
     if (c && m) {
      S += ae(v, w, l);
      S += le(winE(h, x), winT(g, b));
     } else {
      const e = c ? v : w;
      if (e < 6) S *= .4;
     }
     const E = x * u + b;
     if (p + S < d[E]) {
      d[E] = p + S;
      f[E] = r;
     }
    }
   }
  }
  if (d[n * u + o] >= r) return null;
  const h = [];
  let m = n;
  let g = o;
  while (m > 0 || g > 0) {
   const e = f[m * u + g];
   if (e < 0) return null;
   const [t, n] = ee[e];
   const o = [];
   const r = [];
   for (let e = m - t; e < m; e++) o.push(e);
   for (let e = g - n; e < g; e++) r.push(e);
   h.unshift({
    shown: o,
    other: r
   });
   m -= t;
   g -= n;
  }
  return h;
 }
 function ue(e, t) {
  let n = 0;
  let o = 0;
  e.forEach(e => {
   n += e.length;
  });
  t.forEach(e => {
   o += e.length;
  });
  if (!n || !o) return false;
  const r = o / n;
  return e.every((e, n) => {
   const o = t[n];
   const i = Math.abs(Math.log((o.length + 3) / (e.length * r + 3)));
   return i <= Math.log(3.2) * Math.pow(2, (x - 50) / 50) && ie(e).dialogue > 0 === ie(o).dialogue > 0;
  });
 }
 function de(e, t, n) {
  if (!t.length || !e.length) return [];
  if (e.length === t.length && (x >= 100 || ue(e, t))) {
   return [ n ];
  }
  if (x >= 100) {
   // "Order fixed": no merge/split search, map by relative position only.
   return [ Math.min(t.length - 1, Math.round(n * t.length / e.length)) ];
  }
  const texts = list => {
   const all = list.map(x2 => x2.text).join("\n");
   return `${list.length}.${all.length}.${I(all)}`;
  };
  const key = `al|${x}|${texts(e)}|${texts(t)}`;
  let o = p.get(key) || null;
  if (!o) try {
   o = ce(e, t);
   if (o) cacheSet(key, o);
  } catch (e) {
   console.warn("[tap-original] alignment failed", e);
  }
  if (!o) {
   return e.length === t.length ? [ n ] : [ Math.min(t.length - 1, Math.round(n * t.length / e.length)) ];
  }
  const r = o.findIndex(e => e.shown.includes(n));
  if (r < 0) return [];
  if (o[r].other.length) return o[r].other;
  for (let e = 1; e < o.length; e++) {
   const t = o[r - e];
   if (t?.other.length) return [ t.other[t.other.length - 1] ];
   const n = o[r + e];
   if (n?.other.length) return [ n.other[0] ];
  }
  return [];
 }
 function fe(e) {
  return String(e).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
 }
 function he(e, t, n, o) {
  try {
   if (typeof e.messageFormatting === "function") {
    return e.messageFormatting(t, n.name, Boolean(n.is_system), Boolean(n.is_user), o);
   }
  } catch (e) {
   console.warn("[tap-original] message formatting failed", e);
  }
  let r = String(t ?? "");
  try {
   r = e.substituteParams(r, e.name1, n.name);
  } catch {}
  return fe(r).split(/\n{2,}/).map(e => `<p>${e.replace(/\n/g, "<br>")}</p>`).join("");
 }
 function me(e, n) {
  let o = e.node || caretNode(t, e.clientX, e.clientY);
  if (!o || !n.contains(o) || _(o)) {
   o = e.target;
  }
  return o;
 }
 function copyViewStyle(cs, target) {
  if (!viewStyle.follow) return;
  for (const prop of a) {
   if (skinOwns(prop) && prop !== "font-size") continue;
   const val = cs.getPropertyValue(prop);
   if (val) target.style.setProperty(prop, val);
  }
  const fs = parseFloat(cs.fontSize);
  if (fs > 0) target.style.setProperty("font-size", `${(fs * viewStyle.scale / 100).toFixed(2)}px`);
 }
 function ge(e, t) {
  copyViewStyle(z(e), t);
 }
 // ----- messages kept outside the chat -----
 // An archive window draws a saved message in a dialog of its own, built like a chat message
 // (message > block > text). It has no message number and the chat no longer holds it, so the
 // original is looked up in what the chat's metadata keeps or points to.
 const keptMessage = "dialog [is_user][is_system]";
 const keptSelector = `${keptMessage} > * > *`;
 function keptRoot(el) {
  const root = el?.closest?.(keptSelector);
  if (!root || root.closest(n.chatSelector) || root.closest(keptMessage).matches(n.messageSelector)) return null;
  return root;
 }
 const rootOf = el => el.closest(n.rootSelector) || keptRoot(el);
 const inReach = el => Boolean(el.closest(n.chatSelector) || keptRoot(el));
 // A dialog covers and blocks the rest of the page: our windows open inside it.
 const layerOf = el => el?.ownerDocument === t && el.closest("dialog[open]") || t.body;
 const keptFound = new WeakMap;
 const keptBusy = new WeakMap;
 const keptOthers = new WeakMap;
 let keptFiles = new Map;
 // Messages and names of files inside saved data, whatever its exact shape.
 function gatherKept(data, out, depth = 0) {
  if (!data || typeof data !== "object" || depth > 9) return out;
  if (typeof data.mes === "string") {
   out.messages.push(data);
   return out;
  }
  if (typeof data.file === "string" && /^[\w-][\w.-]*\.json$/.test(data.file)) out.files.add(data.file);
  for (const key in data) {
   if (data[key] && typeof data[key] === "object") gatherKept(data[key], out, depth + 1);
  }
  return out;
 }
 function readKeptFile(name, used) {
  used.add(name);
  if (!keptFiles.has(name)) {
   const job = e.fetch(`/user/files/${name}`, {
    headers: c().getRequestHeaders?.() || {}
   }).then(res => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
   }).then(data => gatherKept(data, {
    messages: [],
    files: new Set
   }));
   job.catch(() => keptFiles.delete(name));
   keptFiles.set(name, job);
  }
  return keptFiles.get(name);
 }
 async function readKept(data, used) {
  const first = gatherKept(data, {
   messages: [],
   files: new Set
  });
  const all = first.messages;
  const seen = new Set;
  let next = [ ...first.files ];
  while (next.length) {
   next.forEach(name => seen.add(name));
   const parts = [];
   for (let k = 0; k < next.length; k += 4) {
    parts.push(...await Promise.all(next.slice(k, k + 4).map(name => readKeptFile(name, used).catch(err => {
     console.warn("[tap-original] saved messages could not be read", err);
     return null;
    }))));
   }
   const found = new Set;
   parts.forEach(part => {
    if (!part) return;
    for (const msg of part.messages) all.push(msg);
    part.files.forEach(name => seen.has(name) || found.add(name));
   });
   next = [ ...found ];
  }
  return all;
 }
 // The window can also list what other chats of the same character keep.
 async function otherKept(used) {
  const ctx = c();
  const who = ctx.groupId == null && ctx.characters?.[ctx.characterId]?.avatar;
  if (!who) return [];
  const res = await e.fetch("/api/characters/chats", {
   method: "POST",
   headers: ctx.getRequestHeaders(),
   body: JSON.stringify({
    avatar_url: who,
    metadata: true
   })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return readKept(Object.values(await res.json() || {}).map(chat => chat?.chat_metadata), used);
 }
 const flatText = text => String(text ?? "").replace(/[^\p{L}\p{N}]+/gu, "");
 const flatMarkup = text => flatText(plainEntities(String(text ?? "").replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]*>/g, " ")));
 function plainEntities(text) {
  if (!/&[#\w]+;/.test(text)) return text;
  const box = t.createElement("textarea");
  box.innerHTML = text;
  return box.value;
 }
 // Which saved message is on screen, and whether it is its translation or its original.
 function matchKept(root, messages) {
  const lines = Z(root).map(seg => flatText(seg.text)).filter(Boolean);
  const total = lines.reduce((sum, line) => sum + line.length, 0);
  if (!total) return null;
  let best = null;
  messages.forEach(msg => {
   const extra = msg.extra || {};
   const shown = n.getShownText(msg);
   const sides = [ {
    shown: shown,
    other: n.getOtherText(msg),
    label: n.getOtherLabel(msg)
   }, {
    shown: msg.mes,
    other: extra.original_translation_backup || shown,
    label: msg.is_user && !extra.original_translation_backup ? "원문" : "번역문"
   } ];
   sides.forEach(side => {
    if (!u(side.shown)) return;
    const text = flatMarkup(side.shown);
    if (!text) return;
    let hit = 0;
    for (const line of lines) if (text.includes(line)) hit += line.length;
    hit /= total;
    if (hit < .5) return;
    const score = hit + .2 * Math.min(total, text.length) / Math.max(total, text.length);
    if (!best || score > best.score) best = {
     score: score,
     msg: msg,
     ...side
    };
   });
  });
  return best;
 }
 function findKept(root) {
  if (keptFound.has(root)) return Promise.resolve(keptFound.get(root));
  if (keptBusy.has(root)) return keptBusy.get(root);
  const job = (async () => {
   const used = new Set;
   let hit = matchKept(root, await readKept(c().chatMetadata, used));
   if (!hit) {
    const win = root.closest("dialog");
    if (!keptOthers.has(win)) {
     const rest = otherKept(used);
     rest.catch(() => keptOthers.delete(win));
     keptOthers.set(win, rest);
    }
    hit = matchKept(root, await keptOthers.get(win));
   } else keptFiles = new Map([ ...keptFiles ].filter(([name]) => used.has(name)));
   if (hit) keptFound.set(root, hit);
   return hit;
  })().catch(err => {
   console.warn("[tap-original] saved message not found", err);
   return null;
  }).finally(() => keptBusy.delete(root));
  keptBusy.set(root, job);
  return job;
 }
 const pe = 4;
 const ye = 6;
 function xe(e, o) {
  const r = rootOf(e);
  if (!r) return null;
  let i = e;
  for (let e = 0; e < 4 && i; e++) {
   let e = o < 0 ? i.previousSibling : i.nextSibling;
   for (;e; e = o < 0 ? e.previousSibling : e.nextSibling) {
    let n = [];
    if (e.nodeType === 3) {
     if (!e.textContent.trim()) continue;
     const o = t.createRange();
     o.selectNodeContents(e);
     n = Array.from(o.getClientRects());
    } else if (e.nodeType === 1 && e.nodeName !== "BR") {
     n = Array.from(e.getClientRects());
    }
    n = n.filter(e => e.height > 0);
    if (n.length) return o < 0 ? n[n.length - 1] : n[0];
   }
   i = i.parentNode;
   if (!i || i === r || !r.contains(i)) return null;
  }
  return null;
 }
 // Keeps an even gap above and below the boxes.
 function gapJobs(view) {
  const jobs = [];
  try {
   const cs = z(view);
   const own = view.getBoundingClientRect();
   const push = (prop, now, off) => {
    if (Math.abs(off) > .75) jobs.push([ view, prop, `${Math.max(-80, Math.min(80, now - off))}px` ]);
   };
   const above = xe(view, -1);
   if (above) push("margin-top", parseFloat(cs.marginTop) || 0, own.top - above.bottom - pe - (parseFloat(cs.getPropertyValue("--mt-gap-extra")) || 0));
   const below = xe(view, 1);
   if (below) push("margin-bottom", parseFloat(cs.marginBottom) || 0, below.top - own.bottom - ye);
  } catch {}
  return jobs;
 }
 function evenGaps(views) {
  // An opening animation would shift the measured place.
  const runs = views.flatMap(view => (view.getAnimations?.() || []).map(run => [ run, run.currentTime ]));
  runs.forEach(([run]) => run.cancel());
  for (let pass = 0; pass < 6; pass++) {
   const jobs = views.flatMap(gapJobs);
   if (!jobs.length) break;
   jobs.forEach(([view, prop, val]) => view.style.setProperty(prop, val));
  }
  runs.forEach(([run, at]) => {
   run.play();
   run.currentTime = at;
  });
 }
 function be(e) {
  evenGaps([ e ]);
 }
 function ve(e, t, n) {
  const o = U(e);
  if (o.length && t < o.length) {
   o[t].after(n);
   return;
  }
  if (isRun(e)) {
   e.nodes[e.nodes.length - 1].after(n);
   return;
  }
  if (s.has(e.tagName)) {
   e.appendChild(n);
   return;
  }
  e.after(n);
 }
 function we(e, t, n) {
  ve(e, t, n);
  veilView(n);
  be(n);
 }
 const Se = e => {
  if (sheet?.info.view === e) closeWord();
  if (picker?.view === e) closePicker();
  e.remove();
 };
 function Ee(e, t) {
  let o = [];
  try {
   o = e.composedPath ? e.composedPath() : [];
  } catch {
   o = [];
  }
  if (!o.length) o = [ e.target ];
  // The view itself has cursor:pointer, which every child inherits. Neutralize it
  // while checking so only elements that set their own pointer cursor count as controls.
  const vs = t?.style;
  const prevCursor = vs ? vs.getPropertyValue("cursor") : "";
  const prevPrio = vs ? vs.getPropertyPriority("cursor") : "";
  try {
   vs?.setProperty("cursor", "auto", "important");
   for (const e of o) {
    if (e === t) break;
    if (!e || e.nodeType !== 1) continue;
    try {
     if (e.matches(n.viewControlSelector) || isNamedControl(e)) return true;
     const t = e.ownerDocument?.defaultView;
     if (t && t.getComputedStyle(e).cursor === "pointer") return true;
    } catch {}
   }
   return false;
  } finally {
   if (vs) {
    if (prevCursor) vs.setProperty("cursor", prevCursor, prevPrio); else vs.removeProperty("cursor");
   }
  }
 }
 function Ce() {
  t.querySelectorAll(n.ownViewSelector).forEach(e => e.remove());
  At();
 }
 let ke = true;
 try {
  ke = e.localStorage.getItem(n.storeKey) !== "0";
 } catch {}
 function Te() {
  try {
   e.localStorage.setItem(n.storeKey, ke ? "1" : "0");
  } catch {}
 }
 let Me = true;
 try {
  Me = e.localStorage.getItem(n.iconVisibleKey) !== "0";
 } catch {}
 if (!Me) {
  ke = true;
  Te();
 }
 function Le() {
  try {
   e.localStorage.setItem(n.iconVisibleKey, Me ? "1" : "0");
  } catch {}
 }
 function quoteSet() {
  const chars = Array.from(String(dialogueRule.quotes || "").replace(/\s+/g, ""));
  return chars.length ? chars : Array.from(dialogueDefaults.quotes);
 }
 function isItalicOnly(entry) {
  const text = String(entry.text || "");
  if (/^\*[\s\S]*\*$/.test(text)) return true;
  let html = "";
  try {
   html = entry.html();
  } catch {
   return false;
  }
  const box = t.createElement("div");
  box.innerHTML = html;
  const all = u(box.textContent);
  if (!all) return false;
  let italic = "";
  box.querySelectorAll("em, i").forEach(el => {
   if (!el.parentElement?.closest("em, i")) italic += el.textContent;
  });
  return u(italic).length >= all.length;
 }
 function isDialogue(entry) {
  const text = String(entry.text || "").trim();
  if (!text) return false;
  if (dialogueRule.italicNarration && isItalicOnly(entry)) return false;
  const q = quoteSet();
  if (q.includes(text[0])) return true;
  if (dialogueRule.nameColon) {
   const m = text.match(/^[^\s:\uff1a]{1,20}(?:\s[^\s:\uff1a]{1,20})?\s*[:\uff1a]\s*(\S)/u);
   if (m && q.includes(m[1])) return true;
  }
  if (dialogueRule.anyQuote && q.some(ch => text.includes(ch))) return true;
  return false;
 }
 function Ie(e) {
  if (y === "all") return true;
  const t = isDialogue(e);
  return y === "dialogue" ? t : !t;
 }
 function setDialogueRule(patch) {
  dialogueRule = {
   ...dialogueRule,
   ...patch
  };
  L(n.dialogueRuleKey, JSON.stringify(dialogueRule));
 }
 let restyleTimer = 0;
 function setViewStyle(patch, redraw) {
  const old = viewStyle;
  const {skin: oldSkin, ...oldLook} = viewStyle;
  skinLooks[oldSkin] = oldLook;
  const skin = patch.skin || oldSkin;
  viewStyle = {
   skin: skin,
   ...lookOf(skin, skinLooks[skin]),
   ...patch
  };
  const {skin: _, ...look} = viewStyle;
  skinLooks[skin] = look;
  L(n.viewStyleKey, JSON.stringify({
   ...viewStyle,
   looks: skinLooks
  }));
  applyViewStyleVars();
  // Colours and opacity need nothing more. Boxes are measured again only if their size can change,
  // once, after the control that was touched has been drawn.
  if (!redraw && [ "skin", "scale", "follow" ].every(key => old[key] === viewStyle[key])) return;
  e.clearTimeout(restyleTimer);
  restyleTimer = e.setTimeout(restyleViews, 30);
 }
 // Open boxes remember the element they copied their text style from.
 const styleSource = new WeakMap;
 // Everything is read first and written afterwards: mixing the two makes the browser lay out
 // the whole chat again for every open box.
 function restyleViews() {
  const mine = Array.from(t.querySelectorAll(n.ownViewSelector));
  const all = mine.slice();
  Ue.forEach(state => {
   try {
    all.push(...state.doc.querySelectorAll(n.ownViewSelector));
   } catch {}
  });
  const jobs = all.filter(view => styleSource.has(view)).map(view => {
   const src = styleSource.get(view);
   if (!src?.isConnected) return [ view, null ];
   const cs = src.ownerDocument.defaultView.getComputedStyle(src);
   const vals = new Map(viewStyle.follow ? a.map(prop => [ prop, cs.getPropertyValue(prop) ]) : []);
   return [ view, {
    getPropertyValue: prop => vals.get(prop),
    fontSize: vals.get("font-size")
   } ];
  });
  jobs.forEach(([view, cs]) => {
   a.forEach(prop => view.style.removeProperty(prop));
   if (!cs) return;
   copyViewStyle(cs, view);
   if (view.ownerDocument !== t) {
    recolor(view, styleSource.get(view));
    paintParts(view, styleSource.get(view));
   }
   if (/^H[1-6]$/.test(view.tagName) && !view.style.fontWeight && !skinOwns("font-weight")) view.style.setProperty("font-weight", "bold");
  });
  const pic = viewSkins[viewStyle.skin]?.my?.pic;
  const veils = pic ? all.map(veilOf) : [];
  all.forEach((view, at) => {
   if (veils[at]) view.style.setProperty("--mt-veil", veils[at]); else if (!pic) view.style.removeProperty("--mt-veil");
   fitPic(view, viewSkins[viewStyle.skin]?.my);
  });
  mine.forEach(view => {
   view.style.removeProperty("margin-top");
   view.style.removeProperty("margin-bottom");
  });
  evenGaps(mine);
  Ue.forEach((state, frame) => {
   if (frame.dataset.mtBaseHeight !== undefined && frame.style.height === frame.dataset.mtSetHeight) {
    frame.style.height = frame.dataset.mtBaseHeight;
    delete frame.dataset.mtBaseHeight;
    delete frame.dataset.mtSetHeight;
   }
   vt(frame);
  });
 }
 function Ne(e) {
  y = e === "dialogue" || e === "narration" ? e : "all";
  L(n.touchModeKey, y);
 }
 function $e(e) {
  const t = Number(e);
  const o = Number.isFinite(t) ? Math.max(0, Math.min(100, t)) : 50;
  if (o === x) return;
  x = o;
  L(n.matchBiasKey, String(x));
  q();
 }
 function Oe(e) {
  return [ "유연하게", "조금 유연", "기본", "조금 고정", "순서 고정" ][Math.max(0, Math.min(4, Math.round(e / 25)))];
 }
 function Be(e) {
  return Array.from(e.children).find(e => e.classList.contains("mt-orig-edit")) || null;
 }
 // Range fixes are keyed by the tapped paragraph's text (not its index), and the
 // chosen range is stored with text hashes so it survives tag-setting changes.
 function resolveFix(rec, hashes) {
  if (!rec || typeof rec !== "object" || Array.isArray(rec)) return null;
  const {s: s0, e: e0, hs: hs, he: he} = rec;
  if (!Number.isInteger(s0) || !Number.isInteger(e0) || s0 > e0) return null;
  if (s0 >= 0 && e0 < hashes.length && hashes[s0] === hs && hashes[e0] === he) return [ s0, e0 ];
  const nearest = (hash, from, target) => {
   let best = -1;
   for (let i = from; i < hashes.length; i++) {
    if (hashes[i] === hash && (best < 0 || Math.abs(i - target) < Math.abs(best - target))) best = i;
   }
   return best;
  };
  const ns = nearest(hs, 0, s0);
  if (ns < 0) return null;
  const ne = nearest(he, ns, ns + (e0 - s0));
  return ne < 0 ? null : [ ns, ne ];
 }
 // Picks that are not next to each other are stored one by one in "p".
 function resolvePicks(rec, hashes) {
  if (Array.isArray(rec?.p)) {
   const out = [];
   for (const item of rec.p) {
    const [at, hash] = Array.isArray(item) ? item : [];
    let best = -1;
    hashes.forEach((h2, k) => {
     if (h2 === hash && !out.includes(k) && (best < 0 || Math.abs(k - at) < Math.abs(best - at))) best = k;
    });
    if (best < 0) return null;
    out.push(best);
   }
   return out.length ? out.sort((p1, p2) => p1 - p2) : null;
  }
  return spread(resolveFix(rec, hashes));
 }
 const spread = range => range && Array.from({
  length: range[1] - range[0] + 1
 }, (_v, k) => range[0] + k);
 const samePicks = (p1, p2) => p1.join() === p2.join();
 function resolveLegacyFix(rec, total) {
  if (Array.isArray(rec) && rec.length === 2 && rec[0] >= 0 && rec[0] <= rec[1] && rec[1] < total) return rec;
  return null;
 }
 function De(e) {
  delete v[e.key];
  if (e.legacyKey) delete v[e.legacyKey];
  if (!samePicks(e.picks, e.auto)) {
   const first = e.picks[0], last = e.picks[e.picks.length - 1];
   v[e.key] = {
    s: first,
    e: last,
    hs: e.hashes[first],
    he: e.hashes[last]
   };
   if (last - first + 1 !== e.picks.length) v[e.key].p = e.picks.map(k => [ k, e.hashes[k] ]);
  }
  const t = Object.keys(v);
  while (t.length > n.maxRangeFixes) delete v[t.shift()];
  L(n.rangeFixKey, JSON.stringify(v));
 }
 function Re(e) {
  const t = w.get(e);
  if (!t) return;
  const n = Be(e);
  const o = t.picks.length ? t.picks.map(k => t.htmls[k]) : [ '<span class="mt-orig-none">아래에서 문단을 골라 주세요</span>' ];
  e.innerHTML = o.length > 1 ? o.map(e => `<div class="mt-orig-line">${e}</div>`).join("") : o[0] || "";
  if (n) e.appendChild(n);
  be(e);
  closeWord();
  dress(e);
 }
 function qe(e) {
  Be(e)?.remove();
  setSelecting(e, false);
  if (picker?.view === e) closePicker();
  const st2 = dressOf(e);
  if (st2.words) {
   st2.words = false;
   closeWord();
   dress(e);
  }
  settle(e);
 }
 function viewPlainText(view) {
  const box = view.cloneNode(true);
  box.querySelectorAll(".mt-orig-edit, .mt-rb rt").forEach(el => el.remove());
  box.querySelectorAll("br").forEach(br => br.replaceWith("\n"));
  const lines = Array.from(box.querySelectorAll(".mt-orig-line"));
  const parts = lines.length ? lines.map(el => el.textContent) : [ box.textContent ];
  return parts.map(s => String(s).split("\n").map(ln => ln.replace(/[ \t ]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim()).filter(Boolean).join("\n\n");
 }
 async function copyText(text, near) {
  try {
   if (e.navigator?.clipboard?.writeText) {
    await e.navigator.clipboard.writeText(text);
    return true;
   }
  } catch {}
  let ta = null;
  try {
   ta = t.createElement("textarea");
   ta.value = text;
   ta.setAttribute("readonly", "");
   ta.style.position = "fixed";
   ta.style.left = "-9999px";
   ta.style.opacity = "0";
   layerOf(near).appendChild(ta);
   ta.select();
   return Boolean(t.execCommand("copy"));
  } catch {
   return false;
  } finally {
   ta?.remove();
  }
 }
 // Long-pressing a box opens our panel, so the phone's own selection menu stays off
 // until "일부만 선택" is chosen.
 const b0 = () => b;
 function setSelecting(view, on) {
  if (view.classList.contains("mt-selecting") && !on) {
   const sel = view.ownerDocument.defaultView?.getSelection?.();
   if (sel?.anchorNode && view.contains(sel.anchorNode)) sel.removeAllRanges();
  }
  view.classList.toggle("mt-selecting", on);
 }
 function Fe(e) {
  if (Be(e)) return;
  const label = e.getAttribute("data-label") || "원문";
  const panel = t.createElement("div");
  panel.className = "mt-orig-edit";
  const row = cls => {
   const el = t.createElement("div");
   el.className = cls;
   return el;
  };
  const button = (host, act, text, name, run) => {
   const btn = t.createElement("button");
   btn.type = "button";
   btn.className = "mt-orig-edit-btn";
   btn.dataset.act = act;
   btn.textContent = text;
   if (name) {
    btn.title = name;
    btn.setAttribute("aria-label", name);
   }
   btn.addEventListener("click", ev => {
    ev.preventDefault();
    ev.stopPropagation();
    if (btn.getAttribute("aria-disabled") !== "true") run(btn);
   });
   host.appendChild(btn);
   return btn;
  };
  const press = (btn, on) => {
   btn.classList.toggle("mt-on", on);
   btn.setAttribute("aria-pressed", String(on));
  };
  const bar = row("mt-orig-bar");
  panel.appendChild(bar);
  // "복사" first asks what to copy; pressing it again copies everything.
  const choice = row("mt-orig-sub");
  choice.hidden = true;
  const note = t.createElement("span");
  note.className = "mt-orig-note";
  let asked = 0;
  const showChoice = kind => {
   asked++;
   setSelecting(e, kind === "select");
   choice.hidden = !kind;
   press(copyBtn, Boolean(kind));
   choice.textContent = "";
   if (kind === "ask") {
    button(choice, "copyAll", "전체 복사", "", copyAll);
    button(choice, "copyPart", "일부만 선택", "", () => {
     if (dressOf(e).words) wordsBtn.click();
     if (picker?.view === e) closePicker();
     showChoice("select");
    });
   } else if (kind) {
    note.textContent = kind !== "select" ? kind : e.matchMedia?.("(pointer: coarse)").matches ? "글자를 길게 눌러 선택하세요" : "글자를 드래그해서 선택하세요";
    choice.appendChild(note);
    if (kind === "select") button(choice, "copyEnd", "선택 끝내기", "", () => showChoice(""));
   }
   hint.hidden = Boolean(kind) || !dressOf(e).words;
   settle(e);
  };
  const copyAll = async () => {
   const turn = asked;
   const ok = await copyText(viewPlainText(e), e);
   if (turn !== asked) return;
   showChoice(ok ? "✓ 전체 복사됨" : "복사하지 못했어요");
   const shown = asked;
   setTimeout(() => {
    if (shown === asked && panel.isConnected) showChoice("");
   }, 1400);
  };
  const copyBtn = button(bar, "copy", "복사", `${label} 복사`, () => {
   if (choice.querySelector('[data-act="copyAll"]')) copyAll(); else showChoice("ask");
  });
  press(copyBtn, false);
  const hint = row("mt-orig-hint");
  hint.textContent = "밑줄 친 단어를 눌러 보세요";
  hint.hidden = true;
  const wordsBtn = button(bar, "words", "단어 찾기", "", btn => {
   const st2 = dressOf(e);
   st2.words = !st2.words;
   if (st2.words) showChoice("");
   press(btn, st2.words);
   hint.hidden = !st2.words;
   if (!st2.words) closeWord();
   dress(e);
   settle(e);
  });
  press(wordsBtn, false);
  if (readCfg.mode === "button" && canRead(e)) press(button(bar, "read", "읽기", "읽는 법 표시", btn => {
   const st2 = dressOf(e);
   st2.read = !st2.read;
   press(btn, st2.read);
   dress(e);
  }), dressOf(e).read);
  if (w.has(e)) press(button(bar, "pick", `${label} 고르기`, "", () => {
   if (picker?.view === e) closePicker(); else {
    showChoice("");
    openPicker(e);
   }
  }), false);
  button(bar, "done", "완료", "", () => qe(e));
  panel.append(choice, hint);
  e.appendChild(panel);
  settle(e);
 }
 function _e(e) {
  b = Boolean(e);
  L(n.rangeEditKey, b ? "1" : "0");
  const views = allViews();
  views.forEach(view => view.classList.toggle("mt-hold", b));
  if (!b) {
   views.forEach(e => {
    if (Be(e)) qe(e);
   });
  }
 }
 // Every open box, in the chat and in the cards.
 function allViews() {
  const all = Array.from(t.querySelectorAll(n.ownViewSelector));
  Ue.forEach(state => {
   try {
    all.push(...state.doc.querySelectorAll(n.ownViewSelector));
   } catch {}
  });
  return all;
 }
 let ze = null;
 let He = 0;
 let Ke = false;
 function je() {
  e.clearTimeout(He);
  He = 0;
 }
 function Ye(t) {
  ze = {
   x: t.clientX,
   y: t.clientY,
   time: Date.now()
  };
  Ke = false;
  je();
  // Reading the saved messages starts with the touch, so the box opens without a wait.
  const kept = ke && keptRoot(t.target);
  if (kept) findKept(kept);
  if (!b) return;
  const o = t.target;
  if (!o?.closest) return;
  const r = o.closest(n.ownViewSelector);
  if (!r || !inReach(r) || r.classList.contains("mt-selecting")) return;
  if (o.closest(".mt-orig-edit") || Ee(t, r)) return;
  He = e.setTimeout(() => {
   He = 0;
   Ke = true;
   try {
    e.getSelection()?.removeAllRanges();
   } catch {}
   if (Be(r)) qe(r); else Fe(r);
  }, n.longPressMs);
 }
 function Xe(e) {
  if (!He || !ze) return;
  const t = Math.hypot(e.clientX - ze.x, e.clientY - ze.y);
  if (t > o) je();
 }
 function We(i, s) {
  let l = null;
  let a = null;
  if (s) {
   l = s.root;
   a = l;
  } else {
   if (!ke) return;
   if (Ke) {
    Ke = false;
    return;
   }
   a = i.target;
   if (!a?.closest) return;
   const t = e.getSelection ? String(e.getSelection()) : "";
   if (t.trim()) return;
   if (ze && !i.again) {
    const e = Math.hypot(i.clientX - ze.x, i.clientY - ze.y);
    const t = Date.now() - ze.time;
    if (e > o || t > r) return;
   }
   const s = a.closest(n.ownViewSelector);
   if (s) {
    if (a.closest(".mt-orig-edit") || s.classList.contains("mt-selecting")) return;
    const word = a.closest(".mt-w");
    if (word) {
     openWord(word);
     return;
    }
    if (Ee(i, s)) return;
    if (Be(s)) {
     qe(s);
     return;
    }
    Se(s);
    return;
   }
   l = rootOf(a);
   if (!l || !inReach(l)) return;
   if (a.closest(n.ignoreSelector)) return;
   if (A(a)) {
    return;
   }
  }
  const kept = keptRoot(l) ? keptFound.get(l) : null;
  if (!kept && keptRoot(l)) {
   if (s || i.again) return;
   const tap = {
    target: a,
    clientX: i.clientX,
    clientY: i.clientY,
    node: me(i, l),
    again: true
   };
   findKept(l).then(hit => {
    if (hit && a.isConnected) We(tap);
   });
   return;
  }
  const f = kept ? undefined : n.getMessageId(l.closest(n.messageSelector));
  if (!kept && !Number.isFinite(f)) {
   return;
  }
  const h = c();
  const m = kept ? kept.msg : h.chat?.[f];
  if (!m) {
   return;
  }
  const g = kept ? kept.shown : n.getShownText(m);
  const p = kept ? kept.other : n.getOtherText(m);
  if (!g) {
   return;
  }
  if (!u(p)) {
   return;
  }
  if (u(p) === u(g)) {
   return;
  }
  const y = T(k(p));
  if (!u(y)) {
   return;
  }
  const x = Z(l);
  const b = D(x, h, m, f, g, l.getBoundingClientRect().width);
  if (!b.length) {
   return;
  }
  const S = Q(l);
  let E = null;
  let C = -1;
  let M = 0;
  let L = -1;
  let N = [];
  if (s) {
   L = b.findIndex(e => e.text === s.text && e.blockIndex === s.block && e.segmentIndex === s.seg);
   if (L < 0) L = b.findIndex(e => e.text === s.text);
   if (L < 0) return;
   C = b[L].blockIndex;
   M = b[L].segmentIndex;
   E = S[C];
   N = E ? U(E) : [];
   if (!E) return;
  } else {
   const t = me(i, l);
   for (let c2 = t; c2 && c2 !== l && C < 0; c2 = c2.parentNode) {
    C = S.findIndex(p2 => isRun(p2) ? p2.nodes.includes(c2) : p2 === c2);
    if (C < 0) C = S.findIndex(p2 => isRun(p2) && p2.parent === c2);
   }
   if (C < 0) {
    return;
   }
   E = S[C];
   N = U(E);
   const n = e.Node.DOCUMENT_POSITION_FOLLOWING;
   M = N.filter(e => !e.contains(t) && Boolean(e.compareDocumentPosition(t) & n)).length;
   L = b.findIndex(e => e.blockIndex === C && e.segmentIndex === M);
  }
  if (L < 0) {
   return;
  }
  if (!s && !Ie(b[L])) return;
  const $ = `${kept ? "kept" : f}|${C}|${M}`;
  const O = Array.from(l.querySelectorAll(n.ownViewSelector)).find(e => e.dataset.mtKey === $);
  if (O) {
   if (!s) Se(O);
   return;
  }
  const B = t.createElement("div");
  B.innerHTML = he(h, y, m, f);
  B.style.position = "absolute";
  B.style.visibility = "hidden";
  B.style.pointerEvents = "none";
  B.setAttribute("data-mt-holder", "1");
  B.style.left = "-100000px";
  t.body.appendChild(B);
  const P = Z(B);
  const R = de(b, P, L);
  const pHashes = P.map(e => I(e.text));
  let occ = 0;
  for (let k2 = 0; k2 < L; k2++) if (b[k2].text === b[L].text) occ++;
  let V = [ "v2", kept ? "kept" : f, I(g), I(p), I(b[L].text), occ ].join("|");
  // A range corrected while the message was in the chat still counts.
  if (kept && !v[V]) V = Object.keys(v).find(key => key.startsWith("v2|") && key.slice(key.indexOf("|", 3)) === V.slice(7)) || V;
  const legacyKey = [ f, I(g), I(p), P.length, L ].join("|");
  const fixed = resolvePicks(v[V], pHashes) || spread(resolveLegacyFix(v[legacyKey], P.length));
  const F = fixed || R;
  if (!F.length) {
   B.remove();
   return;
  }
  const _ = b[L];
  const z = N.length > 0 && M < N.length;
  let H = null;
  let K = false;
  if (_.row && F.length === 1 && P[F[0]]?.row) {
   const e = t.createElement("div");
   e.innerHTML = P[F[0]].html();
   H = e.firstElementChild;
  }
  if (!H) {
   const e = !z && /^(P|H[1-6])$/.test(E.tagName) ? E.tagName.toLowerCase() : "div";
   H = t.createElement(e);
   if (!z) {
    const src = isRun(E) ? E.parent : E;
    ge(src, H);
    styleSource.set(H, src);
    if (/^H[1-6]$/i.test(e) && !H.style.fontWeight && !skinOwns("font-weight")) {
     H.style.setProperty("font-weight", "bold");
    }
   }
   H.innerHTML = F.length > 1 ? F.map(e => `<div class="mt-orig-line">${P[e].html()}</div>`).join("") : P[F[0]].html();
   K = true;
  }
  let j = null;
  if (K) {
   j = {
    htmls: P.map(e => e.html()),
    texts: P.map(e => e.text),
    key: V,
    legacyKey: legacyKey,
    hashes: pHashes,
    auto: R.length ? R.slice() : F.slice(),
    picks: F.slice()
   };

  }
  B.remove();
  H.classList.add("mt-orig-view");
  // A read-aloud tool that has paired the lines on screen with the original counts them again:
  // the box is marked as one it skips, or the extra lines would undo the pairs.
  if (l.dataset.svPaired === "1" || l.dataset.svUnpaired === "1") H.dataset.svThought = "mt";
  H.classList.toggle("mt-hold", b0());
  H.dataset.mtKey = $;
  H.dataset.mtShown = _.text;
  H.setAttribute("data-label", kept ? kept.label : n.getOtherLabel(m));
  H.dataset.mtLang = langOf(P.map(x2 => x2.text).join(" "));
  we(E, M, H);
  if (j) w.set(H, j);
  dress(H);
 }
 // Loose text beside blocks has no element of its own: its parent stands for it, split where it begins.
 function mtPlaces(blocks) {
  const splits = new Map;
  return blocks.map(part => {
   const block = isRun(part) ? part.parent : part;
   const breaks = splits.get(block) || [];
   if (isRun(part)) {
    let edge = part.nodes[0].previousElementSibling;
    while (edge && edge.matches(n.ownViewSelector)) edge = edge.previousElementSibling;
    if (edge && splits.has(block)) breaks.push(edge);
   }
   splits.set(block, breaks);
   const base = breaks.length;
   breaks.push(...U(part));
   return {
    block,
    breaks,
    base
   };
  });
 }
 function mtMapRoot(root) {
  if (!root || !root.closest) return null;
  const mes = root.closest(n.messageSelector);
  const id = n.getMessageId(mes);
  if (!Number.isFinite(id)) return null;
  const ctx = c();
  const msg = ctx.chat?.[id];
  if (!msg) return null;
  const shownText = n.getShownText(msg);
  const otherText = n.getOtherText(msg);
  if (!shownText || !u(otherText) || u(otherText) === u(shownText)) return null;
  const visibleOther = T(k(otherText));
  if (!u(visibleOther)) return null;
  const places = mtPlaces(Q(root));
  const shown = D(Z(root), ctx, msg, id, shownText, root.getBoundingClientRect().width);
  if (!shown.length) return null;
  let holder = null;
  try {
   holder = N(he(ctx, visibleOther, msg, id), 0);
   const other = Z(holder);
   const hashes = other.map(x2 => I(x2.text));
   const entries = shown.map((seg, at) => {
    let occ = 0;
    for (let k2 = 0; k2 < at; k2++) if (shown[k2].text === seg.text) occ++;
    const key = [ "v2", id, I(shownText), I(otherText), I(seg.text), occ ].join("|");
    const legacyKey = [ id, I(shownText), I(otherText), other.length, at ].join("|");
    const picked = resolvePicks(v[key], hashes) || spread(resolveLegacyFix(v[legacyKey], other.length)) || de(shown, other, at);
    const {block, breaks, base} = places[seg.blockIndex];
    return {
     block,
     segment: base + seg.segmentIndex,
     breaks: breaks.slice(),
     shown: seg.text,
     other: picked.slice()
    };
   });
   return {
    messageId: id,
    otherIsSource: !msg.extra?.original_translation_backup,
    originals: other.map(x2 => x2.text),
    entries
   };
  } catch (err) {
   console.warn("[tap-original] map failed", err);
   return null;
  } finally {
   holder?.remove();
  }
 }
 function Qe(e) {
  try {
   We(e);
  } catch (e) {
   console.warn("[tap-original]", e);
   t.querySelectorAll("[data-mt-holder]").forEach(e => e.remove());
  }
 }
 const Ue = new Map;
 // ---------- Reading aids (furigana, pinyin) and word lookup ----------
 // Everything is worked out on the device. The two libraries come from a pinned npm version and
 // are checked against a hash; they are only downloaded once a reading mode is switched on.
 const readDefaults = Object.freeze({
  mode: "off",
  meaning: "quick",
  site: "naver",
  profile: ""
 });
 const readChoices = {
  mode: {
   off: "끔",
   always: "항상",
   button: "버튼",
   word: "단어만"
  },
  meaning: {
   quick: "빠른 뜻",
   ai: "AI 풀이",
   naver: "네이버",
   none: "안 함"
  },
  site: {
   naver: "네이버 사전",
   google: "구글 번역"
  }
 };
 let readCfg = {
  ...readDefaults
 };
 try {
  const raw = JSON.parse(e.localStorage.getItem(n.readingKey) || "null") || {};
  Object.keys(readDefaults).forEach(k => {
   if (readChoices[k] && Object.hasOwn(readChoices[k], raw[k])) readCfg[k] = raw[k];
  });
  if (typeof raw.profile === "string") readCfg.profile = raw.profile;
 } catch {}
 const readLibs = {
  ja: {
   url: "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/build/kuromoji.js",
   hash: "sha384-LCHxvFGxgpk9Bl+0+OaV6Rf24HQamJPrNHIo6VGkXkVgGWRvl68eqUwCW5PWqfwh",
   run: jaWorker,
   data: {
    base: "https://cdn.jsdelivr.net/npm/kuromoji@0.1.2/dict/",
    files: {"base.dat.gz": "sha384-iQWUbVYqm3a+cFcbQbHp0Wjg41TA2nPvjgNLJelUpNHTxegbQaqBMThZ8/ZkxlAw", "cc.dat.gz": "sha384-0ZYKVZ0QHMwkbwIuE9sVgFiUEp0GRUiyzPLsoz1J7oWq88IXDzE3MdhU34YlKg9f", "check.dat.gz": "sha384-PH7jzzr3+KePo1oglu10nkGd+kZBtawwA6CJRrNpupDG/hiatBONwIXhgvoTvxwN", "tid.dat.gz": "sha384-DoTkkv79z/mwiau7INLh13tlKVvIyATvSuYs+UeUyurLLduwCGG4JDRkyb8TWTms", "tid_map.dat.gz": "sha384-iEAQVDIzRAYSMDQBI4N8BzA/xtste1tQHT6++mWsJvA77WulMPnxmHSeoR+7b+Dh", "tid_pos.dat.gz": "sha384-lFC9zrhPxASJ0KtdwSEzntoy7iNwlMBoUVD7kxZhkuODtdPmSOD1/kLaILKJQRIh", "unk.dat.gz": "sha384-8FlzDFS3StBhxjhwy6pGHjYGtvKU/SCfjjehRzMOX17w29Wio7+PTUYL3cRz8zak", "unk_char.dat.gz": "sha384-N/IAI66234K94S8eE0YJDcAKhqMWVoCZxqdUJb9Sk3hWvtPfp2K8Mv52IAWE7Vur", "unk_compat.dat.gz": "sha384-+mNS/soFYDkJOkTMoH9dxsk3FjnxGqu/Cy48t3DQaTwGTRC9Mo+eWpQoUlfRkzkD", "unk_invoke.dat.gz": "sha384-ycxJ5nS7advfU7wEAsxuhWxcum9vlvPiyVMR2hKYjxJA4itRn8JeqloQ8ZbsXh4k", "unk_map.dat.gz": "sha384-XjEMP/P6bf08WC/02keOzqP8G/8wSQaWI6HVTBVgyhhLvUf9r8P2j9tB1iIqIWJE", "unk_pos.dat.gz": "sha384-lhs1OvNGOEKbBRw7JqTlNE9Hh62VaXq8VioQcUlKL3IIGEZw+N7xC+tCtKystxg6"}
   }
  },
  zh: {
   url: "https://cdn.jsdelivr.net/npm/pinyin-pro@3.29.5/dist/index.js",
   hash: "sha384-xVOc29fEvSd2kiehn/G68i0AUsGb67RS3xxFcicOrdV+aizdO11IQHvq0VEMprf/",
   run: zhWorker,
   data: {}
  }
 };
 // Reading data is downloaded once and kept in IndexedDB. Also runs inside the Web Workers.
 function dataStore() {
  let broken = false;
  const use = async (mode, run) => {
   if (broken) throw new Error("no storage");
   let db = null, late = false;
   const work = (async () => {
    db = await new Promise((resolve, reject) => {
     const rq = indexedDB.open("mtOrigReadingData", 1);
     rq.onupgradeneeded = () => rq.result.createObjectStore("files");
     rq.onsuccess = () => late ? rq.result.close() : resolve(rq.result);
     rq.onerror = () => reject(rq.error);
    });
    return new Promise((resolve, reject) => {
     const tx = db.transaction("files", mode);
     const rq = run(tx.objectStore("files"));
     tx.oncomplete = () => resolve(rq.result);
     tx.onerror = tx.onabort = () => reject(tx.error);
    });
   })();
   let timer = 0;
   try {
    return await Promise.race([ work, new Promise((_, reject) => {
     timer = setTimeout(() => {
      late = broken = true;
      reject(new Error("storage timeout"));
     }, 8e3);
    }) ]);
   } finally {
    clearTimeout(timer);
    db?.close();
   }
  };
  const load = async (url, hash) => {
   const hit = await use("readonly", st => st.get(url)).catch(() => null);
   if (hit) return hit;
   const res = await fetch(url, {
    integrity: hash,
    cache: "no-store"
   });
   if (!res.ok) throw new Error(`HTTP ${res.status}`);
   const data = await res.arrayBuffer();
   await use("readwrite", st => st.put(data, url)).catch(() => {});
   return data;
  };
  return {
   use: use,
   load: load
  };
 }
 const readStore = dataStore();
 const savedData = {};
 const dataUrls = lang => [ readLibs[lang].url, ...Object.keys(readLibs[lang].data.files || {}).map(file => readLibs[lang].data.base + file) ];
 async function checkSaved() {
  const keys = await readStore.use("readonly", st => st.getAllKeys()).catch(() => []);
  Object.keys(readLibs).forEach(lang => {
   savedData[lang] = dataUrls(lang).every(url => keys.includes(url));
  });
 }
 async function dropSaved(lang) {
  try {
   const left = await readStore.use("readwrite", st => {
    dataUrls(lang).forEach(url => st.delete(url));
    return st.count();
   });
   if (!left) await new Promise(resolve => {
    const rq = indexedDB.deleteDatabase("mtOrigReadingData");
    rq.onsuccess = rq.onerror = rq.onblocked = resolve;
   });
  } catch {}
  await checkSavedIfAny();
 }
 // Opening the store would create it again, so look first where the browser allows it.
 async function checkSavedIfAny() {
  const all = await indexedDB.databases?.().catch(() => null);
  if (all && !all.some(db => db.name === "mtOrigReadingData")) {
   Object.keys(readLibs).forEach(lang => {
    savedData[lang] = false;
   });
   return;
  }
  await checkSaved();
 }
 // The two functions below run inside a Web Worker, so loading never freezes the chat.
 function jaWorker(data) {
  const total = Object.keys(data.files).length;
  let done = 0, offline = false;
  const store = dataStore();
  // The library loads its dictionary with XMLHttpRequest and mangles full URLs; hand it checked files.
  self.XMLHttpRequest = class {
   open(_method, url) {
    this.file = String(url).split("/").pop();
   }
   async send() {
    try {
     this.response = await store.load(data.base + this.file, data.files[this.file]);
    } catch (err) {
     offline = true;
     this.onerror(err);
     return;
    }
    this.status = 200;
    done++;
    self.postMessage({
     progress: done / total
    });
    try {
     this.onload();
    } catch (err) {
     this.onerror(err);
    }
   }
  };
  const hira = str => str.replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 96));
  const fixed = {
   "一人": "ひとり",
   "二人": "ふたり",
   "今日中": "きょうじゅう",
   "一日中": "いちにちじゅう",
   "一晩中": "ひとばんじゅう",
   "大人": "おとな",
   "四人": "よにん",
   "四時": "よじ",
   "七時": "しちじ",
   "九時": "くじ",
   "一歩": "いっぽ",
   "一本": "いっぽん",
   "一匹": "いっぴき",
   "一杯": "いっぱい",
   "一回": "いっかい",
   "一発": "いっぱつ",
   "一冊": "いっさつ",
   "一緒": "いっしょ"
  };
  self.kuromoji.builder({
   dicPath: "d"
  }).build((err, tok) => {
   if (err || !tok) {
    self.postMessage({
     failed: String(err),
     bad: !offline
    });
    return;
   }
   self.onmessage = ev => {
    const lists = ev.data.texts.map(text => {
     const out = [];
     // The tokenizer loses the characters after two emoji in a row, so emoji never reach it.
     const raw = text.split(/([\u{10000}-\u{10ffff}]+)/u).filter(Boolean).flatMap(part => part.codePointAt(0) > 65535 ? [ {
      surface_form: part,
      basic_form: "*"
     } ] : tok.tokenize(part));
     for (let k = 0; k < raw.length; k++) {
      const it = raw[k];
      let size = 1;
      for (const len of [ 3, 2 ]) {
       if (k && raw[k - 1].pos_detail_1 === "数" || k + len > raw.length) continue;
       if (Object.hasOwn(fixed, raw.slice(k, k + len).map(x => x.surface_form).join(""))) {
        size = len;
        break;
       }
      }
      const joined = size > 1;
      const s = raw.slice(k, k + size).map(x => x.surface_form).join("");
      out.push({
       s: s,
       r: Object.hasOwn(fixed, s) ? fixed[s] : s === "後" && k && raw[k - 1].basic_form === "た" ? "あと" : it.reading && it.reading !== "*" ? hira(it.reading) : "",
       b: joined || !it.basic_form || it.basic_form === "*" ? s : it.basic_form,
       v: it.pos === "動詞" || it.pos === "形容詞",
       w: /[\p{L}\p{N}]/u.test(s)
      });
      k += size - 1;
     }
     return out;
    });
    self.postMessage({
     id: ev.data.id,
     lists: lists
    });
   };
   self.postMessage({
    ready: true
   });
  });
 }
 function zhWorker() {
  const lib = self.pinyinPro;
  try {
   lib.customPinyin({"长得": "zhǎng de", "跑得": "pǎo de", "说得": "shuō de", "做得": "zuò de", "吃得": "chī de", "笑得": "xiào de", "哭得": "kū de", "变得": "biàn de", "走得": "zǒu de", "睡得": "shuì de", "写得": "xiě de", "过得": "guò de", "来得": "lái de", "看得": "kàn de", "听得": "tīng de", "气得": "qì de", "吓得": "xià de", "累得": "lèi de", "高兴得": "gāo xìng de"});
  } catch {}
  const seg = typeof Intl.Segmenter === "function" ? new Intl.Segmenter("zh", {
   granularity: "word"
  }) : null;
  self.onmessage = ev => {
   const lists = ev.data.texts.map(text => {
    const all = lib.pinyin(text, {
     type: "all"
    });
    const chars = Array.from(text);
    const aligned = all.length === chars.length;
    const words = seg ? Array.from(seg.segment(text), it => it.segment) : chars;
    let at = 0;
    return words.map(word => {
     const list = Array.from(word);
     const r = list.map((_ch, k) => aligned && all[at + k].isZh ? all[at + k].pinyin : "");
     at += list.length;
     return {
      s: word,
      r: r.some(Boolean) ? r : "",
      b: word,
      w: /[\p{L}\p{N}]/u.test(word)
     };
    });
   });
   self.postMessage({
    id: ev.data.id,
    lists: lists
   });
  };
  self.postMessage({
   ready: true
  });
 }
 const readers = {};
 const readCache = new Map;
 let readSeq = 0;
 let onReaderChange = null;
 // Returns the reader for a language, starting its download when needed.
 function reader(lang) {
  if (readers[lang]) return readers[lang];
  const lib = readLibs[lang];
  const rd = readers[lang] = {
   state: "loading",
   progress: 0,
   worker: null,
   waiting: new Map
  };
  const changed = () => onReaderChange?.();
  rd.ready = (async () => {
   const code = await readStore.load(lib.url, lib.hash);
   if (readers[lang] !== rd) throw new Error("stopped");
   const url = URL.createObjectURL(new Blob([ code, `\n;${dataStore}\n;(${lib.run})(${JSON.stringify(lib.data)});` ], {
    type: "text/javascript"
   }));
   await new Promise((resolve, reject) => {
    const wk = rd.worker = new Worker(url);
    const fail = (why, bad) => reject(Object.assign(new Error(why), {
     bad: bad
    }));
    wk.onerror = ev => fail(ev.message || "worker failed", true);
    wk.onmessage = ev => {
     const msg = ev.data;
     if (msg.progress) {
      rd.progress = msg.progress;
      changed();
     } else if (msg.ready) resolve(); else if (msg.failed) fail(msg.failed, msg.bad); else {
      rd.waiting.get(msg.id)?.(msg.lists);
      rd.waiting.delete(msg.id);
     }
    };
   }).finally(() => URL.revokeObjectURL(url));
   rd.state = "ready";
   changed();
  })();
  rd.ready.catch(err => {
   console.warn("[tap-original] reading data failed", err);
   rd.worker?.terminate();
   rd.state = "failed";
   // Saved data that does not work is thrown away, so the next try downloads it again.
   if (err.bad) dropSaved(lang).then(changed);
   changed();
  });
  changed();
  return rd;
 }
 function stopReaders() {
  Object.keys(readers).forEach(lang => {
   readers[lang].worker?.terminate();
   delete readers[lang];
  });
 }
 async function analyze(lang, texts) {
  const key = text => `${lang}|${text}`;
  const missing = texts.filter(text => !readCache.has(key(text)));
  if (missing.length) {
   if (readers[lang]?.state === "failed") delete readers[lang];
   const rd = reader(lang);
   await rd.ready;
   const lists = await new Promise(resolve => {
    const id = ++readSeq;
    rd.waiting.set(id, resolve);
    rd.worker.postMessage({
     id: id,
     texts: missing
    });
   });
   if (readCache.size > 600) readCache.clear();
   missing.forEach((text, k) => readCache.set(key(text), lists[k]));
   const local = new Map(missing.map((text, k) => [ text, lists[k] ]));
   return texts.map(text => local.get(text) || readCache.get(key(text)));
  }
  return texts.map(text => readCache.get(key(text)));
 }
 const cachedLists = (lang, texts) => texts.every(text => readCache.has(`${lang}|${text}`)) ? texts.map(text => readCache.get(`${lang}|${text}`)) : null;
 // Words without a reader: the browser's own word splitter.
 function plainWords(lang, text) {
  let parts;
  try {
   parts = Array.from(new Intl.Segmenter(lang, {
    granularity: "word"
   }).segment(text), it => it.segment);
  } catch {
   parts = text.match(/[\p{Script=Han}々]+|[\p{Script=Hiragana}]+|[\p{Script=Katakana}ー]+|[\p{L}\p{M}\p{N}'’-]+|[^\p{L}\p{N}]+/gu) || [ text ];
  }
  return parts.map(part => ({
   s: part,
   r: "",
   b: part,
   w: /[\p{L}\p{N}]/u.test(part)
  }));
 }
 function langOf(text) {
  const str = String(text || "").replace(/<!--[\s\S]*?-->|<(style|script)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<[^>]+>/g, " ");
  const count = re => (str.match(re) || []).length;
  const kana = count(/[\p{Script=Hiragana}\p{Script=Katakana}]/gu), han = count(/\p{Script=Han}/gu), hangul = count(/\p{Script=Hangul}/gu), latin = count(/\p{Script=Latin}/gu);
  if (hangul > kana + han && hangul * 3 > latin) return "ko";
  if (kana && kana * 8 > han && (kana + han) * 6 > latin) return "ja";
  if (han > 1 && han * 6 > latin) return "zh";
  return "en";
 }
 const isKanji = ch => /[\p{Script=Han}々〆ヶ]/u.test(ch);
 // Split "眺め" + "ながめ" into 眺(なが)め, so only the kanji carry a reading.
 function rubyParts(tok) {
  if (!tok.r) return [ [ tok.s, "" ] ];
  if (Array.isArray(tok.r)) return Array.from(tok.s).map((ch, k) => [ ch, tok.r[k] ]);
  if (!isKanji(tok.s)) return [ [ tok.s, "" ] ];
  const runs = tok.s.match(/[\p{Script=Han}々〆ヶ]+|[^\p{Script=Han}々〆ヶ]+/gu);
  const hira = str => str.replace(/[ァ-ヶ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 96));
  const found = tok.s.length > 24 ? null : tok.r.match(new RegExp("^" + runs.map(run => isKanji(run) ? "(.+?)" : E(hira(run))).join("") + "$", "u"));
  if (!found) return [ [ tok.s, tok.r ] ];
  let k = 1;
  return runs.map(run => isKanji(run) ? [ run, found[k++] ] : [ run, "" ]);
 }
 const readingText = tok => Array.isArray(tok.r) ? tok.r.filter(Boolean).join("") : tok.r && isKanji(tok.s) ? tok.r : "";
 const dressing = new WeakMap;
 const wordInfo = new WeakMap;
 const dressOf = view => {
  if (!dressing.has(view)) dressing.set(view, {
   read: false,
   words: false,
   run: 0
  });
  return dressing.get(view);
 };
 const canRead = view => /^(ja|zh)$/.test(view.dataset.mtLang || "");
 function undress(view) {
  view.classList.remove("mt-reading");
  if (!view.querySelector(".mt-rb, .mt-w, .mt-rw")) return;
  view.querySelectorAll(".mt-rb rt").forEach(rt2 => rt2.remove());
  view.querySelectorAll(".mt-rb, .mt-w, .mt-rw").forEach(el => el.replaceWith(...el.childNodes));
  view.normalize();
 }
 function settle(view) {
  if (view.ownerDocument === t) {
   be(view);
   return;
  }
  Ue.forEach((state, frame) => {
   if (state.doc === view.ownerDocument) vt(frame, true);
  });
 }
 // Show a box the way it should look now: with readings, with tappable words, or plain.
 function dress(view) {
  const st2 = dressOf(view);
  const run = ++st2.run;
  const lang = view.dataset.mtLang || "en";
  const read = canRead(view) && (readCfg.mode === "always" || readCfg.mode === "button" && st2.read);
  const had = Boolean(view.querySelector(".mt-rb, .mt-w, .mt-rw"));
  undress(view);
  if (!read && !st2.words) {
   if (had) settle(view);
   return;
  }
  const doc = view.ownerDocument;
  const nodes = [];
  const walk = doc.createTreeWalker(view, 4);
  while (walk.nextNode()) {
   const node = walk.currentNode;
   if (node.nodeValue.trim() && !node.parentElement.closest(".mt-orig-edit, ruby, script, style")) nodes.push(node);
  }
  const texts = nodes.map(node => node.nodeValue);
  const apply = lists => {
   if (run !== st2.run || !view.isConnected) return;
   nodes.forEach((node, k) => {
    let list = lists[k];
    if (!node.isConnected) return;
    if (!list || list.map(tok => tok.s).join("") !== node.nodeValue) {
     if (!st2.words) return;
     list = plainWords(lang, node.nodeValue);
    }
    const out = doc.createDocumentFragment();
    const spans = [];
    list.forEach((tok, at2) => {
     let host = out;
     if (st2.words && tok.w) {
      host = doc.createElement("span");
      host.className = "mt-w";
      wordInfo.set(host, {
       view: view,
       list: list,
       spans: spans,
       from: at2,
       to: at2
      });
      out.appendChild(host);
     }
     spans.push(host === out ? null : host);
     (read ? rubyParts(tok) : [ [ tok.s, "" ] ]).forEach(([ base, rt2 ]) => {
      if (!rt2) {
       host.append(base);
       return;
      }
      const rb = doc.createElement("ruby");
      rb.className = "mt-rb";
      const top = doc.createElement("rt");
      top.dataset.mtR = rt2;
      rb.append(base, top);
      host.appendChild(rb);
     });
    });
    // Loose text in a flex row must stay one item.
    if (/flex|grid/.test(doc.defaultView.getComputedStyle(node.parentElement).display)) {
     const keep = doc.createElement("span");
     keep.className = "mt-rw";
     keep.append(out);
     node.replaceWith(keep);
    } else node.replaceWith(out);
   });
   view.classList.toggle("mt-reading", Boolean(view.querySelector(".mt-rb")));
   settle(view);
  };
  if (canRead(view) && readCfg.mode !== "off") {
   const ready = cachedLists(lang, texts);
   if (ready) apply(ready); else {
    // Words stay tappable while the reading data is still loading.
    if (st2.words) apply(texts.map(text => plainWords(lang, text)));
    analyze(lang, texts).then(() => {
     if (run === st2.run && view.isConnected) dress(view);
    }, () => {});
   }
  } else apply(texts.map(text => plainWords(lang, text)));
 }
 function dressAll() {
  t.querySelectorAll(n.ownViewSelector).forEach(dress);
  Ue.forEach(state => {
   try {
    state.doc.querySelectorAll(n.ownViewSelector).forEach(dress);
   } catch {}
  });
 }
 function setReading(patch) {
  const before = readCfg.mode;
  readCfg = {
   ...readCfg,
   ...patch
  };
  L(n.readingKey, JSON.stringify(readCfg));
  if (readCfg.mode === before) return;
  if (readCfg.mode === "off") stopReaders();
  dressAll();
 }
 // ----- paragraph picker -----
 let picker = null;
 function closePicker() {
  if (!picker) return;
  const {el: el, view: view, kept: kept} = picker;
  picker = null;
  el.remove();
  const st2 = w.get(view);
  // Nothing chosen: go back to the last choice.
  if (st2 && !st2.picks.length && view.isConnected) {
   st2.picks = kept;
   Re(view);
  }
  const btn = Be(view)?.querySelector('[data-act="pick"]');
  btn?.classList.remove("mt-on");
  btn?.setAttribute("aria-pressed", "false");
 }
 function openPicker(view) {
  const st2 = w.get(view);
  if (!st2) return;
  closeWord();
  closePicker();
  const label = view.getAttribute("data-label") || "원문";
  const make = (tag, cls, text) => {
   const node = t.createElement(tag);
   node.className = cls;
   if (tag === "button") node.type = "button";
   if (text) node.textContent = text;
   return node;
  };
  const el = make("div", "mt-word mt-pick");
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", `${label} 고르기`);
  const head = make("div", "mt-word-head");
  const close = make("button", "mt-word-x", "✕");
  close.setAttribute("aria-label", "닫기");
  head.append(make("div", "mt-pick-title", `${label} 고르기`), close);
  const src = make("div", "mt-pick-src", view.dataset.mtShown || "");
  src.prepend(make("b", "mt-word-label", label.includes("번역") ? "원문" : "번역문"));
  const list = make("div", "mt-pick-list");
  const foot = make("div", "mt-pick-foot");
  const auto = make("button", "mt-pick-auto", "자동으로 되돌리기");
  const done = make("button", "mt-word-btn", "완료");
  foot.append(auto, done);
  el.append(head, src, list, foot);
  const rows = st2.texts.map((text, k) => {
   const item = make("button", "mt-pick-row");
   item.setAttribute("role", "checkbox");
   item.append(make("span", "mt-pick-num", String(k + 1)), make("span", "mt-pick-text", text));
   item.addEventListener("click", () => choose(st2.picks.includes(k) ? st2.picks.filter(x2 => x2 !== k) : [ ...st2.picks, k ].sort((p1, p2) => p1 - p2)));
   list.appendChild(item);
   return item;
  });
  const paint = () => {
   // Neighbouring picks share one dashed box.
   const on = k => st2.picks.includes(k);
   rows.forEach((item, k) => {
    item.setAttribute("aria-checked", String(on(k)));
    item.classList.toggle("mt-join-up", on(k) && on(k - 1));
    item.classList.toggle("mt-join-down", on(k) && on(k + 1));
   });
   auto.setAttribute("aria-disabled", String(samePicks(st2.picks, st2.auto)));
  };
  const choose = picks => {
   st2.picks = picks;
   if (picks.length) {
    if (picker) picker.kept = picks;
    De(st2);
   }
   Re(view);
   paint();
  };
  auto.addEventListener("click", () => {
   if (samePicks(st2.picks, st2.auto)) return;
   choose(st2.auto.slice());
   show();
  });
  const show = () => {
   const first = rows[st2.picks[0]];
   if (first) list.scrollTop = first.offsetTop - 28;
  };
  close.addEventListener("click", closePicker);
  done.addEventListener("click", closePicker);
  layerOf(view).appendChild(el);
  picker = {
   el: el,
   view: view,
   kept: st2.picks
  };
  paint();
  show();
  const btn = Be(view)?.querySelector('[data-act="pick"]');
  btn?.classList.add("mt-on");
  btn?.setAttribute("aria-pressed", "true");
 }
 // ----- word window -----
 let sheet = null;
 const meaningCache = new Map;
 const meaningPending = new Map;
 // Asked twice: an old reply that comes in late must not replace the newer one.
 const meaningLatest = new Map;
 async function quickMeaning(text) {
  const ctx = c();
  const res = await e.fetch("/api/translate/google", {
   method: "POST",
   headers: ctx.getRequestHeaders(),
   body: JSON.stringify({
    text: text,
    lang: "ko"
   })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.text()).trim();
 }
 // Connection profiles saved in SillyTavern's own Connection Manager.
 function aiProfiles() {
  try {
   return c().ConnectionManagerRequestService.getSupportedProfiles().map(pf => ({
    id: String(pf.id),
    name: String(pf.name || pf.id),
    model: String(pf.model || "")
   }));
  } catch {
   return [];
  }
 }
 async function aiMeaning(text, sentence) {
  const system = "너는 한국인 독자를 돕는 외국어 사전이다. 반드시 정해진 형식의 한국어로만 답하고 인사말, 마크다운 기호, 추가 설명은 쓰지 않는다. 모르거나 확실하지 않은 단어는 지어내지 말고 뜻 첫 줄에 '확실하지 않음'이라고 쓴다.";
  const ask = `아래 문장에 나온 단어를 사전처럼 풀이해 줘.

문장: ${sentence}
단어: ${text}

형식:
품사: (동사, 명사, 속어 등)
뜻:
1. (가장 기본이 되는 한국어 단어) (필요하면 괄호 안에 짧은 설명)
2. (자주 쓰는 다른 뜻이 있을 때만, 최대 3개)
이 문장에서: (이 문장에 넣을 한국어 단어) - (말맛 한두 줄)
예문: (원어로 된 짧은 문장) - (한국어 뜻)

뜻의 각 줄은 반드시 그 단어를 그대로 옮긴 한국어 단어로 시작한다. 국어사전처럼 설명하는 문장만 쓰지 않는다.
나쁜 예: 1. 앞으로 할 일을 상대와 미리 정하는 것
좋은 예: 1. 약속 (앞으로 할 일을 미리 정함)`;
  if (!readCfg.profile) return cleanAnswer(await c().generateRaw({
   systemPrompt: system,
   prompt: ask
  }));
  if (!aiProfiles().some(pf => pf.id === readCfg.profile)) throw Object.assign(new Error("connection profile not found"), {
   note: "단어 풀이용 연결 프로필을 찾을 수 없어요. 설정의 '읽기'에서 다시 골라 주세요."
  });
  const res = await c().ConnectionManagerRequestService.sendRequest(readCfg.profile, [ {
   role: "system",
   content: system
  }, {
   role: "user",
   content: ask
  } ], 4096);
  return cleanAnswer(typeof res === "string" ? res : res?.content);
 }
 const cleanAnswer = text => String(text || "").replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/\*\*|^#+\s*|```\w*/gm, "").replace(/\n{3,}/g, "\n\n").trim();
 // Some relay servers send their error as if it were the answer, e.g. "[upstream 524] error code: 524".
 // Our answers are in Korean with fixed labels, so anything else that reads like an error is one.
 function answerError(text) {
  if (/^\s*(품사|뜻|이 문장에서|예문)\s*[:：]/m.test(text)) return null;
  const bad = !/[가-힣]/.test(text) || /^[\s\[({<"'*]*(upstream|error|http|status|proxy|bad gateway|오류|에러)/i.test(text) || /\b(error code|status code|upstream|timed? ?out)\b/i.test(text);
  if (!bad) return null;
  return Object.assign(new Error(`error as answer: ${text.slice(0, 200)}`), {
   note: failNote((text.match(/(?:^|\D)([45]\d\d)(?!\d)/) || [])[1])
  });
 }
 function failNote(code) {
  const why = /^(408|504|522|524)$/.test(code) ? "AI 서버가 제시간에 답하지 못했어요" : code === "429" ? "요청이 많아 AI 서버가 잠시 막았어요" : "AI 답을 받지 못했어요";
  return `${why}${code ? ` (${code})` : ""}.`;
 }
 // Answers are always shown as text; only our own labels are set in bold.
 // The main meanings come first and large, the rest follows in two columns.
 function answerNodes(text) {
  const make = (cls, str) => {
   const node = t.createElement("div");
   node.className = cls;
   if (str) node.textContent = str;
   return node;
  };
  const dim = str => {
   const node = t.createElement("span");
   node.className = "mt-ans-dim";
   node.textContent = str;
   return node;
  };
  const parts = [];
  text.split("\n").forEach(raw => {
   const line = raw.trim();
   if (!line) return;
   const m2 = line.match(/^(품사|뜻|이 문장에서|예문)\s*(?:[:：]\s*(.*))?$/);
   if (m2) parts.push({
    name: m2[1],
    lines: m2[2] ? [ m2[2] ] : []
   }); else if (parts.length) parts[parts.length - 1].lines.push(line); else parts.push({
    name: "",
    lines: [ line ]
   });
  });
  const main = [];
  const rows = parts.filter(part => part.lines.length).map(part => {
   const box = make("mt-ans-text");
   part.lines.forEach(line => {
    const row = make("mt-ans-line");
    const sense = part.name === "뜻" && line.match(/^((?:\d+[.)]|[①-⑨•*-])\s*)?((?:[(（][^)）]*[)）]\s*)?)((?!\d+[.)]\s)[^\s(（].*?)(?:\s*([(（].*)|\s+[-–—:]\s+(.+)|:\s*(.+))?$/);
    if (sense) {
     const word = t.createElement("b");
     word.textContent = sense[3];
     row.append(sense[1] ? `${sense[1].trim()} ` : "", sense[2] ? dim(sense[2]) : "", word);
     const about = sense[4] ? sense[4].replace(/^[(（]([^()（）]*)[)）]\s*[.。]?$/, "$1") : sense[5] || sense[6];
     if (about) row.append(" ", dim(about));
     // A long sentence is an explanation, not a word to show large.
     if (sense[3].length <= 24 && !main.includes(sense[3]) && main.length < 3) main.push(sense[3]);
    } else {
     const pair = part.name === "예문" && line.match(/^(.+?)\s+[-–—]\s+(.+)$/);
     if (pair) row.append(`${pair[1]} `, dim(pair[2])); else row.textContent = line;
    }
    box.appendChild(row);
   });
   if (!part.name) return box;
   const row = make("mt-ans-row");
   const name = t.createElement("b");
   name.className = "mt-word-label";
   name.textContent = part.name === "이 문장에서" ? "이 문장" : part.name;
   row.append(name, box);
   return row;
  });
  return main.length ? [ make("mt-ans-main", main.join(", ")), ...rows ] : rows;
 }
 function siteLink(site, lang, text) {
  const q2 = encodeURIComponent(text);
  if (site === "google") return `https://translate.google.com/?sl=auto&tl=ko&op=translate&text=${q2}`;
  const host = {
   ja: "ja",
   zh: "zh",
   ko: "ko"
  }[lang] || "en";
  return `https://${host}.dict.naver.com/#/search?query=${q2}`;
 }
 function closeWord() {
  if (!sheet) return;
  sheet.info.spans.forEach(el => el?.classList.remove("mt-w-on"));
  sheet.el.remove();
  sheet = null;
 }
 function openWord(span) {
  const info = wordInfo.get(span);
  if (!info) return;
  if (sheet?.info.spans === info.spans && sheet.from === info.from && sheet.to === info.to) {
   closeWord();
   return;
  }
  closeWord();
  closePicker();
  const el = t.createElement("div");
  el.className = "mt-word";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "단어 찾기");
  el.innerHTML = '<div class="mt-word-head"><div class="mt-word-title"></div><button type="button" class="mt-word-redo" title="다시 물어보기" aria-label="다시 물어보기" hidden>↻ 다시</button><button type="button" class="mt-word-x" aria-label="닫기">✕</button></div><div class="mt-word-base"></div><div class="mt-set-seg mt-word-tabs" role="group" aria-label="뜻 찾는 방법"></div><div class="mt-word-body"></div><div class="mt-word-acts"></div>';
  layerOf(info.view).appendChild(el);
  sheet = {
   el: el,
   info: info,
   from: info.from,
   to: info.to,
   turn: 0
  };
  el.querySelector(".mt-word-x").addEventListener("click", closeWord);
  fillWord();
 }
 function fillWord() {
  const cur = sheet;
  const {el: el, info: info} = cur;
  const lang = info.view.dataset.mtLang || "en";
  const toks = info.list.slice(cur.from, cur.to + 1);
  const surface = toks.map(tok => tok.s).join("");
  const last = toks[toks.length - 1];
  // "立て" + "かけ" is looked up as "立てかける".
  const look = toks.length === 1 || last.v ? toks.slice(0, -1).map(tok => tok.s).join("") + last.b : surface;
  const sentence = u(viewPlainText(info.view)).slice(0, 800);
  const turn = ++cur.turn;
  info.spans.forEach((span, k) => span?.classList.toggle("mt-w-on", k >= cur.from && k <= cur.to));
  const title = el.querySelector(".mt-word-title");
  title.textContent = surface;
  const reading = readCfg.mode === "off" ? "" : toks.map(tok => readingText(tok) || (toks.some(readingText) && tok.w ? tok.s : "")).join(lang === "zh" ? " " : "");
  if (reading) {
   const small = t.createElement("small");
   small.textContent = reading;
   title.appendChild(small);
  }
  el.querySelector(".mt-word-base").textContent = look !== surface ? `기본형 ${look}` : "";
  const body = el.querySelector(".mt-word-body");
  const tabs = el.querySelector(".mt-word-tabs");
  const redo = el.querySelector(".mt-word-redo");
  redo.hidden = true;
  redo.onclick = () => show("ai", true);
  const show = async (kind, again) => {
   redo.hidden = kind !== "ai";
   cur.kind = kind;
   Array.from(tabs.children).forEach(btn => {
    const on = btn.dataset.kind === kind;
    btn.classList.toggle("mt-on", on);
    btn.setAttribute("aria-pressed", String(on));
   });
   el.classList.toggle("mt-word-tall", kind === "naver");
   if (kind === "naver") {
    cur.ask = (cur.ask || 0) + 1;
    // The real Naver page. The sandbox keeps it from moving the SillyTavern page itself.
    const frame = t.createElement("iframe");
    frame.className = "mt-word-frame";
    frame.title = "네이버 사전";
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox");
    frame.referrerPolicy = "no-referrer";
    frame.src = siteLink("naver", lang, look);
    body.classList.remove("mt-dim");
    body.replaceChildren(frame);
    return;
   }
   const key = kind === "ai" ? `ai|${readCfg.profile}|${look}|${sentence}` : `quick|${look}`;
   const mine = cur.ask = (cur.ask || 0) + 1;
   // state: "" = an answer, "wait" = still asking, "bad" = no answer
   const put = (text, state = "") => {
    if (sheet !== cur || cur.turn !== turn || cur.ask !== mine) return;
    const note = t.createElement("div");
    note.className = state ? "mt-dim" : "";
    note.textContent = text;
    body.replaceChildren(...kind === "ai" && !state ? answerNodes(text) : [ note ]);
    body.classList.remove("mt-dim");
    if (state === "bad") offerAgain();
    redo.disabled = state === "wait";
    body.scrollTop = 0;
   };
   const offerAgain = () => {
    const btn = t.createElement("button");
    btn.type = "button";
    btn.className = "mt-word-btn mt-word-again";
    btn.textContent = kind === "ai" ? "↻ 다시 물어보기" : "↻ 다시 찾기";
    btn.addEventListener("click", () => show(kind, true));
    body.appendChild(btn);
   };
   if (!again && meaningCache.has(key)) {
    put(meaningCache.get(key));
    return;
   }
   put(kind === "ai" ? "AI에게 묻는 중…" : "뜻을 찾는 중…", "wait");
   // A server can stay silent for minutes: after a while the question can be sent again.
   const slow = kind === "ai" && e.setTimeout(() => {
    if (sheet === cur && cur.turn === turn && cur.ask === mine) redo.disabled = false;
   }, 15e3);
   try {
    // Pressing the button again while waiting must not send a second (paid) request.
    if (again || !meaningPending.has(key)) {
     const job = kind === "ai" ? aiMeaning(look, sentence) : quickMeaning(look);
     meaningPending.set(key, job);
     meaningLatest.set(key, job);
     job.catch(() => {}).then(() => {
      if (meaningPending.get(key) === job) meaningPending.delete(key);
     });
    }
    const asked = meaningPending.get(key);
    const text = await asked;
    if (!text) throw new Error("empty");
    const failed = kind === "ai" && answerError(text);
    if (failed) throw failed;
    if (meaningCache.size > 300) {
     meaningCache.clear();
     meaningLatest.clear();
    }
    if (!meaningLatest.has(key) || meaningLatest.get(key) === asked) meaningCache.set(key, text);
    put(text);
   } catch (err) {
    console.warn("[tap-original] word lookup failed", err);
    put(err.note || (kind === "ai" ? failNote((String(err?.message ?? err).match(/(?:^|\D)([45]\d\d)(?!\d)/) || [])[1]) : "뜻을 가져오지 못했어요."), "bad");
   } finally {
    e.clearTimeout(slow);
   }
  };
  body.textContent = "";
  el.classList.remove("mt-word-tall");
  const acts = el.querySelector(".mt-word-acts");
  acts.textContent = "";
  const add = (label, run) => {
   const btn = t.createElement("button");
   btn.type = "button";
   btn.className = "mt-word-btn";
   btn.textContent = label;
   btn.addEventListener("click", () => run(btn));
   acts.appendChild(btn);
   return btn;
  };
  const near = (from, step) => {
   let k = from + step;
   while (info.list[k] && !info.list[k].w) k += step;
   return Math.abs(k - from) === 1 && info.list[k] ? k : -1;
  };
  const prev = near(cur.from, -1), next = near(cur.to, 1);
  if (prev >= 0) add("◀ 앞 붙이기", () => {
   cur.from = prev;
   fillWord();
  });
  if (next >= 0) add("뒤 붙이기 ▶", () => {
   cur.to = next;
   fillWord();
  });
  tabs.textContent = "";
  [ [ "quick", "빠른 뜻" ], [ "ai", "AI 풀이" ], [ "naver", "네이버" ] ].forEach(([ kind, label ]) => {
   const btn = t.createElement("button");
   btn.type = "button";
   btn.className = "mt-set-seg-btn";
   btn.dataset.kind = kind;
   btn.setAttribute("aria-pressed", "false");
   btn.textContent = label;
   btn.addEventListener("click", () => show(kind));
   tabs.appendChild(btn);
  });
  const gap = t.createElement("span");
  gap.className = "mt-word-gap";
  acts.appendChild(gap);
  add("복사", async btn => {
   btn.textContent = await copyText(surface, info.view) ? "복사됨" : "복사 실패";
  });
  const link = t.createElement("a");
  link.className = "mt-word-btn";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.href = siteLink(readCfg.site, lang, look);
  link.textContent = "새 탭 ↗";
  link.title = `${readChoices.site[readCfg.site]} 새 탭으로 열기`;
  acts.appendChild(link);
  // Joining words keeps the open tab, except that AI is only asked again when it is the default.
  const start = cur.kind && cur.kind !== "ai" ? cur.kind : readCfg.meaning;
  if (start !== "none") show(start); else {
   body.textContent = "위에서 뜻 찾는 방법을 골라 주세요.";
   body.classList.add("mt-dim");
  }
 }
 const Ge = new Map;
 const Je = new Map;
 const Ze = new WeakMap;
 let et = null;
 let tt = 0;
 const SLOT = "\ue000";
 const cardDebug = why => {
  try {
   console.debug(`[tap-original] card: ${why}`);
  } catch {}
 };
 // Tag path of a text node, e.g. "b<p.line<div.card", used to pair nodes across translations.
 function nodeSig(node, root) {
  const parts = [];
  for (let el = node.parentElement, d = 0; el && el !== root && d < 6; el = el.parentElement, d++) {
   parts.push(el.tagName.toLowerCase() + (el.classList && el.classList.length ? "." + el.classList[0] : ""));
  }
  return parts.join("<");
 }
 // Scanners return the index right after the closing character.
 function skipQuoted(src, j) {
  const quote = src[j++];
  while (j < src.length && src[j] !== quote) j += src[j] === "\\" ? 2 : 1;
  return j + 1;
 }
 function skipRegex(src, j) {
  let set = false;
  j++;
  while (j < src.length && src[j] !== "\n") {
   if (src[j] === "\\") {
    j += 2;
    continue;
   }
   if (src[j] === "[") set = true; else if (src[j] === "]") set = false; else if (src[j] === "/" && !set) break;
   j++;
  }
  return j + 1;
 }
 function skipExpr(src, j) {
  let depth = 1;
  let prev = "";
  while (j < src.length && depth > 0) {
   const ch = src[j];
   if (ch === "/" && (src[j + 1] === "/" || src[j + 1] === "*")) {
    const end = src[j + 1] === "/" ? src.indexOf("\n", j) : src.indexOf("*/", j + 2);
    j = end < 0 ? src.length : end + (src[j + 1] === "/" ? 1 : 2);
    continue;
   }
   if (ch === "/" && (prev === "" || "(,=:[!&|?{};+-*%<>~^".includes(prev))) {
    j = skipRegex(src, j);
    prev = "/";
    continue;
   }
   if (!/\s/.test(ch)) prev = ch;
   if (ch === '"' || ch === "'") {
    j = skipQuoted(src, j);
    continue;
   }
   if (ch === "`") {
    j = skipTemplate(src, j);
    continue;
   }
   if (ch === "{") depth++; else if (ch === "}") depth--;
   j++;
  }
  return j;
 }
 function skipTemplate(src, j) {
  j++;
  while (j < src.length && src[j] !== "`") {
   if (src[j] === "\\") j += 2; else if (src[j] === "$" && src[j + 1] === "{") j = skipExpr(src, j + 2); else j++;
  }
  return j + 1;
 }
 // Split a template literal body: each ${...} becomes SLOT, and its source is kept in exprs.
 function templateParts(body) {
  const exprs = [];
  let text = "";
  let j = 0;
  while (j < body.length) {
   if (body[j] === "\\") {
    text += body.slice(j, j + 2);
    j += 2;
   } else if (body[j] === "$" && body[j + 1] === "{") {
    const end = skipExpr(body, j + 2);
    exprs.push(body.slice(j + 2, end - 1));
    text += SLOT;
    j = end;
   } else text += body[j++];
  }
  return {
   text: text,
   exprs: exprs
  };
 }
 // Needleman-Wunsch: returns map[i] = matched index in b, or -1.
 function alignSeq(na, nb, cost, gap = 1) {
  const map = new Array(na).fill(-1);
  if (!na || !nb) return map;
  if (na * nb > 25e5) {
   for (let k = 0; k < na && k < nb; k++) map[k] = k;
   return map;
  }
  const w = nb + 1;
  const dp = new Float64Array((na + 1) * w);
  const mv = new Uint8Array((na + 1) * w);
  for (let a2 = 1; a2 <= na; a2++) {
   dp[a2 * w] = a2 * gap;
   mv[a2 * w] = 1;
  }
  for (let b2 = 1; b2 <= nb; b2++) {
   dp[b2] = b2 * gap;
   mv[b2] = 2;
  }
  // Only positions near the diagonal can match: the sides differ by nb - na pieces plus a margin.
  const low = Math.min(0, nb - na) - 40, high = Math.max(0, nb - na) + 40;
  for (let a2 = 1; a2 <= na; a2++) {
   const from = Math.max(1, a2 + low), to = Math.min(nb, a2 + high);
   if (from > 1) dp[a2 * w + from - 1] = Infinity;
   if (to < nb) dp[a2 * w + to + 1] = Infinity;
   for (let b2 = from; b2 <= to; b2++) {
    const diag = dp[(a2 - 1) * w + b2 - 1] + cost(a2 - 1, b2 - 1);
    const up = dp[(a2 - 1) * w + b2] + gap;
    const left = dp[a2 * w + b2 - 1] + gap;
    let best = diag, m2 = 0;
    if (up < best) {
     best = up;
     m2 = 1;
    }
    if (left < best) {
     best = left;
     m2 = 2;
    }
    dp[a2 * w + b2] = best;
    mv[a2 * w + b2] = m2;
   }
  }
  let a2 = na, b2 = nb;
  while (a2 > 0 && b2 > 0) {
   const m2 = mv[a2 * w + b2];
   if (m2 === 0) {
    map[a2 - 1] = b2 - 1;
    a2--;
    b2--;
   } else if (m2 === 1) a2--; else b2--;
  }
  return map;
 }
 // What usually survives translation: length, numbers, emoji and closing punctuation.
 function textTraits(str) {
  const s0 = u(str);
  return {
   text: s0,
   len: s0.length,
   texty: /[^\x00-\x7f]|[a-z]\s+[a-z]/i.test(s0),
   word: /^[A-Z][a-z]+$/.test(s0),
   marks: new Set(s0.match(/\d+|\p{Extended_Pictographic}/gu) || []),
   question: /[?？]/.test(s0),
   exclaim: /[!！]/.test(s0),
   ends: /[.。…!！?？~」』"”']$/.test(s0)
  };
 }
 // 0 (alike) to 1.2 (very different). Kept below the price of two gaps on purpose.
 function traitCost(a2, b2, ratio) {
  let c2 = Math.min(.7, .4 * Math.abs(Math.log((b2.len + 4) / (a2.len * ratio + 4))));
  if (a2.question !== b2.question) c2 += .3;
  if (a2.exclaim !== b2.exclaim) c2 += .15;
  if (a2.ends !== b2.ends) c2 += .25;
  if (a2.marks.size || b2.marks.size) {
   let same = 0;
   a2.marks.forEach(mk => {
    if (b2.marks.has(mk)) same++;
   });
   c2 += .35 - .7 * same / Math.max(a2.marks.size, b2.marks.size);
  }
  return Math.max(0, Math.min(1.2, c2));
 }
 const lengthRatio = (a2, b2) => {
  const sum = list => list.reduce((acc, tr) => acc + tr.len, 0);
  return (sum(b2) || 1) / (sum(a2) || 1);
 };
 const identityMap = list => list.map((_v, k) => k);
 const lastTag = sig => String(sig).split("<")[0].split(".")[0];
 const sigCost = (a2, b2) => a2 === b2 ? 0 : lastTag(a2) === lastTag(b2) ? .4 : .8;
 // Pair the lines of both sides first, then the text nodes inside each pair of lines.
 function pairTexts(sh, ot) {
  const nodeOf = k2 => ({
   raw: ot.raws[k2],
   tag: ot.lines[k2].bare ? "" : ot.sigs[k2].split("<")[0],
   path: ot.sigs[k2].split("<"),
   look: ot.looks[k2]
  });
  if (sh.sigs.length === ot.sigs.length && sh.sigs.every((sig, k) => sig === ot.sigs[k])) {
   const same = ot.raws.slice();
   same.from = same.map((_raw, k) => [ nodeOf(k) ]);
   return same;
  }
  const lineList = doc => {
   const list = [];
   doc.lines.forEach((ln, k) => {
    const cur = list[list.length - 1];
    if (cur && cur.id === ln.id) cur.nodes.push(k); else list.push({
     id: ln.id,
     sig: ln.sig,
     nodes: [ k ]
    });
   });
   list.forEach(ln => {
    ln.traits = textTraits(ln.nodes.map(k => doc.raws[k]).join(""));
   });
   return list;
  };
  const la = lineList(sh), lb = lineList(ot);
  let lineMap = identityMap(la);
  if (la.length !== lb.length || la.some((ln, k) => ln.sig !== lb[k].sig)) {
   const ratio = lengthRatio(la.map(ln => ln.traits), lb.map(ln => ln.traits));
   lineMap = alignSeq(la.length, lb.length, (x2, y2) => {
    const a2 = la[x2], b2 = lb[y2];
    if (a2.traits.text === b2.traits.text) return sigCost(a2.sig, b2.sig) / 2;
    return .15 + Math.min(1.7, sigCost(a2.sig, b2.sig) + traitCost(a2.traits, b2.traits, ratio));
   });
  }
  const raws = sh.raws.map(() => "");
  raws.from = raws.map(() => []);
  la.forEach((a2, k) => {
   const b2 = lb[lineMap[k]];
   if (!b2) return;
   const inner = a2.nodes.length === b2.nodes.length ? identityMap(a2.nodes) : alignSeq(a2.nodes.length, b2.nodes.length, (x2, y2) => sigCost(sh.sigs[a2.nodes[x2]], ot.sigs[b2.nodes[y2]]));
   const owner = b2.nodes.map(() => -1);
   inner.forEach((y2, x2) => {
    if (y2 >= 0) owner[y2] = x2;
   });
   // An emphasis tag only in the original splits one sentence into several nodes: keep them together.
   if (b2.nodes.some(k2 => ot.lines[k2].bare)) {
    for (let y2 = 1; y2 < owner.length; y2++) if (owner[y2] < 0) owner[y2] = owner[y2 - 1];
    for (let y2 = owner.length - 2; y2 >= 0; y2--) if (owner[y2] < 0) owner[y2] = owner[y2 + 1];
   }
   owner.forEach((x2, y2) => {
    if (x2 < 0) return;
    raws[a2.nodes[x2]] += ot.raws[b2.nodes[y2]];
    raws.from[a2.nodes[x2]].push(nodeOf(b2.nodes[y2]));
   });
  });
  return raws;
 }
 function pairLiterals(a, b) {
  const ta = a.map(textTraits), tb = b.map(textTraits);
  const setA = new Set(a), setB = new Set(b);
  // A string found on both sides (ids, class names, colours) should meet itself, nothing else.
  const fixedA = a.map(v => setB.has(v)), fixedB = b.map(v => setA.has(v));
  if (a.length === b.length) {
   const meets = new Set(a.filter((v, k) => v === b[k]));
    const off = Array.from(setA).filter(v => setB.has(v) && !meets.has(v)).length;
   if (off <= Math.max(1, a.length * .05)) return identityMap(a);
  }
  const texts = list => list.filter(tr => tr.texty || tr.word);
  const ratio = lengthRatio(texts(ta), texts(tb));
  return alignSeq(a.length, b.length, (x2, y2) => {
   if (a[x2] === b[y2]) return 0;
   if (fixedA[x2] || fixedB[y2]) return 1.9;
   const p2 = ta[x2], q2 = tb[y2];
   const both = p2.texty && q2.texty, near = (p2.texty || p2.word) && (q2.texty || q2.word);
   return Math.min(1.85, (both ? .3 : near ? .5 : .9) + traitCost(p2, q2, ratio));
  });
 }
 // Re-index the original card's pieces so index i lines up with the translated card's piece i.
 function alignCard(sh, ot) {
  const raws = pairTexts(sh, ot);
  const cutA = sh.scripted, cutB = ot.scripted;
  const lmap = pairLiterals(sh.literals.slice(0, cutA), ot.literals.slice(0, cutB)).concat(pairLiterals(sh.literals.slice(cutA), ot.literals.slice(cutB)).map(j2 => j2 < 0 ? -1 : j2 + cutB));
  return {
   texts: raws.map(raw => u(raw) || undefined),
   raws: raws,
   literals: lmap.map(j2 => j2 < 0 ? null : ot.literals[j2])
  };
 }
 const isHtmlText = str => /<\/?[a-z][^>]*>/i.test(str);
 // Everything a script string can show on screen: the string itself or, for HTML, each line and text node.
 function literalIndex(N) {
  if (N.index) return N.index;
  const strings = [];
  const pieces = [];
  const add = (shown, other, k, parts) => {
   if (shown && u(other)) pieces.push({
    shown: shown,
    other: other,
    index: k,
    parts: parts
   });
  };
  N.shown.literals.forEach((lit, k) => {
   const other = N.other.literals[k];
   if (lit == null || other == null) return;
   if (!isHtmlText(lit)) {
    if (lit.includes(SLOT)) add(u(lit), other, k * 1e3); else if (u(lit)) strings.push({
     shown: u(lit),
     other: u(other),
     raw: other
    });
    return;
   }
   const a2 = htmlPieces(lit), b2 = htmlPieces(other);
   const raws = pairTexts(a2, b2);
   for (let from = 0; from < a2.raws.length; ) {
    let to = from + 1;
    while (to < a2.raws.length && a2.lines[to].id === a2.lines[from].id) to++;
    add(u(a2.raws.slice(from, to).join("")), raws.slice(from, to).join(""), k * 1e3 + from, raws.from.slice(from, to).flat());
    if (to - from > 1) for (let j2 = from; j2 < to; j2++) add(a2.texts[j2], raws[j2], k * 1e3 + 500 + j2);
    from = to;
   }
  });
  const byText = new Map;
  const joinText = new Map;
  strings.concat(pieces.filter(pc => !pc.shown.includes(SLOT))).forEach(it2 => {
   if (!joinText.has(it2.shown)) joinText.set(it2.shown, it2.raw ?? it2.other);
  });
  strings.forEach(it2 => {
   if (!byText.has(it2.shown)) byText.set(it2.shown, it2.other);
  });
  const onPage = new Map;
  N.shown.texts.forEach((tx, k) => {
   if (N.other.texts[k] !== undefined && !onPage.has(tx)) onPage.set(tx, N.other.texts[k]);
  });
  N.index = {
   pieces: pieces,
   onPage: onPage,
   byText: byText,
   joinText: joinText,
   joinFirst: Array.from(joinText.keys()).sort((x2, y2) => y2.length - x2.length),
   longFirst: Array.from(byText.keys()).sort((x2, y2) => y2.length - x2.length)
  };
  return N.index;
 }
 // Original text for one tapped line, from strings with ${...} and from HTML built by the card's script.
 function pieceHits(N, tapped) {
  const index = literalIndex(N);
  const hits = [];
  const exact = index.pieces.some(pc => pc.shown === tapped);
  index.pieces.forEach(pc => {
   if (exact && pc.shown !== tapped) return;
   const other = pc.shown.includes(SLOT) ? matchTemplate(pc.shown, pc.other, tapped, index) : pc.shown === tapped ? u(pc.other) : null;
   if (other && !hits.some(h2 => h2.other === other)) hits.push({
    kind: "m",
    index: pc.index,
    shown: tapped,
    other: other,
    parts: pc.shown.includes(SLOT) ? null : pc.parts
   });
  });
  return hits;
 }
 function nt(e) {
  const t = [];
  const n = /```[^\n]*\n([\s\S]*?)```/g;
  let o;
  while (o = n.exec(String(e ?? ""))) {
   if (/<html|<!doctype|<body/i.test(o[1])) t.push(o[1]);
  }
  if (!t.length && /<html|<!doctype/i.test(String(e ?? ""))) {
   t.push(String(e));
  }
  return t;
 }
 function ot(e) {
  return e.replace(/\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|\r?\n|[\s\S])/g, (e, t, n, o, r) => {
   if (n) return String.fromCodePoint(parseInt(n, 16));
   if (o) return String.fromCharCode(parseInt(o, 16));
   if (r) return String.fromCharCode(parseInt(r, 16));
   if (t === "\n" || t === "\r\n") return "";
   const i = {
    n: "\n",
    t: "\t",
    r: "\r",
    b: "\b",
    f: "\f",
    v: "\v",
    0: "\0"
   };
   return t in i ? i[t] : t;
  });
 }
 function rt(e) {
  const t = [];
  const n = e.length;
  let o = 0;
  let r = "";
  while (o < n) {
   const l = e[o];
   const a = e[o + 1];
   if (l === "/" && a === "/") {
    const t = e.indexOf("\n", o);
    o = t < 0 ? n : t + 1;
    continue;
   }
   if (l === "/" && a === "*") {
    const t = e.indexOf("*/", o + 2);
    o = t < 0 ? n : t + 2;
    continue;
   }
   if (l === '"' || l === "'") {
    const n = skipQuoted(e, o);
    t.push(ot(e.slice(o + 1, n - 1)));
    r = l;
    o = n;
    continue;
   }
   if (l === "`") {
    const n = skipTemplate(e, o);
    const parts = templateParts(e.slice(o + 1, n - 1));
    t.push(ot(parts.text));
    parts.exprs.forEach(src => t.push(...rt(src)));
    r = l;
    o = n;
    continue;
   }
   if (l === "/" && (r === "" || "(,=:[!&|?{};+-*%<>~^".includes(r))) {
    let t = o + 1;
    let i = false;
    while (t < n && e[t] !== "\n") {
     if (e[t] === "\\") {
      t += 2;
      continue;
     }
     if (e[t] === "[") i = true; else if (e[t] === "]") i = false; else if (e[t] === "/" && !i) break;
     t++;
    }
    o = t + 1;
    r = "/";
    continue;
   }
   if (!/\s/.test(l)) r = l;
   o++;
  }
  return t;
 }
 function it(t) {
  const n = (new e.DOMParser).parseFromString(t, "text/html");
  const o = [];
  n.querySelectorAll("script").forEach(e => {
   if (!e.src) o.push(...rt(e.textContent));
  });
  const scripted = o.length;
  o.push(...attrStrings(n));
  n.querySelectorAll("script, style, noscript, template").forEach(e => e.remove());
  return {
   ...textPieces(n.body || n.documentElement),
   literals: o,
   scripted: scripted
  };
 }
 function isJson(str) {
  if (!/^\s*[[{]/.test(str)) return false;
  try {
   JSON.parse(str);
   return true;
  } catch {
   return false;
  }
 }
 // Text a card keeps on its elements until a tap: onclick="show('name', 'line')", data-name="...".
 function attrStrings(doc) {
  const out = [];
  doc.querySelectorAll("*").forEach(el => {
   if (/^(SCRIPT|STYLE)$/.test(el.tagName)) return;
   for (const {name: name, value: value} of Array.from(el.attributes)) {
    const code = name.startsWith("on");
    if (!code && !name.startsWith("data-") || !value.trim()) continue;
    if (code || isJson(value)) out.push(...rt(value)); else out.push(value);
   }
  });
  return out;
 }
 const inlineTags = new Set("A ABBR B BDI BDO BIG CITE CODE DEL DFN EM FONT I INS KBD LABEL MARK Q RUBY RT S SAMP SMALL SPAN STRIKE STRONG SUB SUP TIME U VAR".split(" "));
 const ownLook = el => el ? (el.getAttribute("style") || el.getAttribute("color") || "").replace(/\s+/g, "") : "";
 // Text nodes under root, with a tag path and the visual line (closest block, split at <br>) of each.
 function textPieces(root) {
  const out = {
   texts: [],
   raws: [],
   sigs: [],
   lines: [],
   looks: []
  };
  const breaks = new Map;
  const blockIds = new Map;
  const s = root.ownerDocument.createTreeWalker(root, 5);
  const blockOf = node => {
   let el = node.parentNode;
   while (el && el !== root && inlineTags.has(el.tagName)) el = el.parentNode;
   return el;
  };
  let run = 0, lastBlock = null;
  while (s.nextNode()) {
   const node = s.currentNode;
   if (node.nodeType === 1) {
    if (node.tagName === "BR") {
     const block = blockOf(node);
     breaks.set(block, (breaks.get(block) || 0) + 1);
    }
    continue;
   }
   const text = u(node.nodeValue);
   if (!text) {
    if (out.raws.length && blockOf(node) === lastBlock) out.raws[out.raws.length - 1] += " ";
    continue;
   }
   const block = blockOf(node);
   if (block !== lastBlock) run++;
   lastBlock = block;
   if (!blockIds.has(block)) blockIds.set(block, blockIds.size);
   const br = breaks.get(block) || 0;
   out.texts.push(text);
   out.raws.push(node.nodeValue);
   out.sigs.push(nodeSig(node, root));
   out.looks.push(ownLook(node.parentElement));
   out.lines.push({
    id: `${blockIds.get(block)}.${br}.${run}`,
    sig: block === root ? "" : nodeSig(node, root).split("<").slice(-1 - depthOf(block, root)).join("<"),
    bare: node.parentNode === block
   });
  }
  return out;
 }
 function depthOf(el, root) {
  let d2 = 0;
  while (el && el.parentNode && el.parentNode !== root) {
   el = el.parentNode;
   d2++;
  }
  return d2;
 }
 function htmlPieces(str) {
  const box = t.createElement("template");
  box.innerHTML = str;
  box.content.querySelectorAll("script, style").forEach(c => c.remove());
  return textPieces(box.content);
 }
 function st(t, n) {
  const o = (new e.DOMParser).parseFromString(String(t).replace(/<br\s*\/?>/gi, ""), "text/html");
  return (o.body.textContent || "").replace(/\u0001/g, n);
 }
 function lt(e) {
  if (!e.querySelector(n.ownViewSelector)) return e.textContent;
  const t = e.cloneNode(true);
  t.querySelectorAll(n.ownViewSelector).forEach(e => e.remove());
  return t.textContent;
 }
 function at(e) {
  return String(e).split(/<br\s*\/?>/i).map(e => st(e, ""));
 }
 function ct(e, t, n, o, r, N) {
  const i = [];
  if (o) {
   e.texts.forEach((e, o) => {
    if (e === n && t.texts[o] !== undefined) {
     i.push({
      kind: "t",
      index: o,
      shown: e,
      other: t.texts[o]
     });
    }
   });
  }
  if (r) {
   const found = literalIndex(N).byText.has(n) ? [] : pieceHits(N, n);
   if (found.length) return i.concat(found);
   e.literals.forEach((e, o) => {
    const r = t.literals[o];
    if (e == null || r == null || e.includes(SLOT)) return;
    const s = isHtmlText(e);
    const l = u(e) === n || s && plainText(e) === n;
    if (l) {
     i.push({
      kind: "l",
      index: o,
      shown: s ? st(e, "\n") : e,
      other: isHtmlText(r) ? lineText(r) : r,
      segs: s ? {
       shown: at(e),
       other: at(r)
      } : null
     });
    }
   });
  }
  return i;
 }
 const plainCache = new Map;
 function plainText(html) {
  if (!plainCache.has(html)) {
   if (plainCache.size > 2e3) plainCache.clear();
   plainCache.set(html, u(st(html, "")));
  }
  return plainCache.get(html);
 }
 // HTML to text with one line per block, so lines don't run together.
 function lineText(html) {
  const pc = htmlPieces(html);
  let out = "";
  pc.raws.forEach((raw, k) => {
   out += (k && pc.lines[k].id !== pc.lines[k - 1].id ? "\n" : "") + raw.replace(/\s+/g, " ");
  });
  return out.trim();
 }
 // "${name}의 일기" matches tapped text "민수의 일기"; the captured "민수" is swapped for its
 // original. Plain scanning on purpose: a regex with several lazy groups can hang on long text.
 function matchTemplate(shownPat, otherPat, tapped, index) {
  const pieces = shownPat.split(SLOT);
  const fixed = pieces.join("").replace(/\s/g, "");
  if (!fixed && pieces.length < 3) return null;
  // With hardly any fixed text ("${name} ${time}"), every word must come from a known string.
  const weak = fixed.length < 2 || !/[\p{L}\p{N}]/u.test(fixed);
  const last = pieces[pieces.length - 1];
  const end = tapped.length - last.length;
  if (pieces.length < 2 || !tapped.startsWith(pieces[0]) || !tapped.endsWith(last) || pieces[0].length > end) return null;
  const scan = known => {
   const caps = [];
   let at2 = pieces[0].length;
   for (let k = 1; k < pieces.length; k++) {
    const piece = pieces[k];
    const isLast = k === pieces.length - 1;
    let stop = isLast ? end : tapped.indexOf(piece, at2);
    if (known && !isLast) {
     const lit = index.longFirst.find(v => tapped.startsWith(v, at2) && tapped.startsWith(piece, at2 + v.length));
     if (lit) stop = at2 + lit.length;
    }
    if (stop < at2 || stop + piece.length > (isLast ? tapped.length : end)) return null;
    caps.push(tapped.slice(at2, stop));
    at2 = stop + piece.length;
   }
   return caps;
  };
  const swap = caps => {
   const out = [];
   let sure = 0;
   for (const cap of caps || []) {
    // The slot may also hold text read from the page, such as the label of a tapped button.
    const known = index.byText.get(u(cap)) ?? index.onPage.get(u(cap));
    // Several words with no known original: the slot swallowed other text, so this is not a match.
    if (known === undefined && (weak ? /\p{L}/u : /\p{L}\S*\s+\S*\p{L}/u).test(cap)) return null;
    if (known !== undefined) sure++;
    out.push(known === undefined ? cap : known);
   }
   return caps && (sure || !weak) ? out : null;
  };
  const caps = swap(scan(true)) || swap(scan(false));
  if (!caps) return null;
  let k = 0;
  return u(otherPat.replace(new RegExp(SLOT, "g"), () => caps[k++] ?? "…"));
 }
 function ut(e, t, n, o, r) {
  let i = null;
  try {
   i = N(he(e, o, t, n), r);
   return Array.from(i.querySelectorAll("pre")).map(e => e.textContent || "").filter(e => /<html|<!doctype|<body/i.test(e));
  } catch (e) {
   console.warn("[tap-original] rendered card lookup failed", e);
   return [];
  } finally {
   i?.remove();
  }
 }
 const dt = [ "|", ";", "\n" ];
 function ft(e, t, n) {
  const o = u(n);
  const r = [];
  if (o.length < 2) return r;
  e.raws.forEach((e, n) => {
   const i = t.raws[n];
   if (i === undefined || !e.includes(o)) return;
   for (const t of dt) {
    const s = e.split(t);
    const l = i.split(t);
    if (s.length < 2 || s.length !== l.length) continue;
    s.forEach((e, t) => {
     const i = u(e);
     const s = i.indexOf(o);
     if (s < 0) return;
     const a = i.slice(0, s);
     const c = i.slice(s + o.length);
     if (c.trim() || a.trim() && !/[=:：]\s*$/.test(a)) return;
     const d = u(l[t]);
     const f = d.startsWith(a) && d.length >= a.length ? d.slice(a.length) : d;
     r.push({
      kind: "p",
      index: n * 1e3 + t,
      shown: o,
      other: f
     });
    });
    if (r.length) return;
   }
  });
  return r;
 }
 const ht = new WeakMap;
 let mt = 0;
 function gt(e) {
  if (!ht.has(e)) ht.set(e, ++mt);
  return ht.get(e);
 }
 function pt(e, t, n) {
  const r = caretNode(e, t.clientX, t.clientY);
  if (r && r.nodeType === 3 && n.contains(r)) return r;
  return null;
 }
 function yt(e, t, o) {
  const r = e => /^inline|^contents$/.test(t.getComputedStyle(e).display);
  let i = o.parentElement;
  while (i && i !== e.body && r(i)) i = i.parentElement;
  if (!i || i === e.body || i === e.documentElement) return null;
  // Lines of this block: split at <br> and at nested blocks.
  const s = [];
  const start = () => s.push({
   nodes: [],
   text: "",
   br: null,
   stop: null
  });
  start();
  const walk = parent => {
   for (const c of Array.from(parent.childNodes)) {
    const cur = s[s.length - 1];
    if (c.nodeType === 3) {
     cur.text += c.nodeValue;
     if (u(c.nodeValue)) cur.nodes.push(c);
    } else if (c.nodeType !== 1 || c.matches(n.ownViewSelector) || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(c.tagName)) {
     continue;
    } else if (c.tagName === "BR") {
     cur.br = c;
     start();
    } else if (r(c)) {
     walk(c);
    } else if (t.getComputedStyle(c).display !== "none" && t.getComputedStyle(c).float === "none" && !/absolute|fixed/.test(t.getComputedStyle(c).position)) {
     cur.stop = c;
     start();
    }
   }
  };
  walk(i);
  const a = s.find(e => e.nodes.includes(o));
  return a ? {
   block: i,
   line: a
  } : null;
 }
 function xt(e, t, n, o, r) {
  const i = pt(e, n, o);
  if (!i) return null;
  const s = yt(e, t, i);
  if (!s) return null;
  const l = s.line.nodes.map(e => u(e.nodeValue));
  const text = u(s.line.text);
  const a = r.shown.texts;
  let c = [];
  for (let e = 0; e + l.length <= a.length; e++) {
   if (l.every((t, n) => a[e + n] === t)) {
    c.push({
     kind: "t",
     index: e,
     shown: l.join(" "),
     other: u(r.other.raws.slice(e, e + l.length).join("")),
     parts: r.other.raws.from.slice(e, e + l.length).flat()
    });
   }
  }
  // Not in the static HTML: look at what the script draws, still for this line only.
  if (!c.length && !literalIndex(r).byText.has(text)) c = pieceHits(r, text);
  if (!c.length && text !== u(lt(s.block))) {
   const known = literalIndex(r).byText.get(text);
   if (known) c.push({
    kind: "m",
    index: -1,
    shown: text,
    other: known
   });
  }
  if (!c.length) return null;
  return {
   block: s.block,
   line: s.line,
   node: s.line.nodes[0],
   from: r,
   hits: c,
   text: text
  };
 }
 function bt(e, t, n, o) {
  let r = -1;
  try {
   const o = caretAt(e, n.clientX, n.clientY);
   if (o && t.contains(o.node)) {
    const n = e.createRange();
    n.setStart(t, 0);
    n.setEnd(o.node, o.offset);
    r = n.toString().length;
   }
  } catch {}
  if (r < 0) return -1;
  const i = /\n[ \t]*\n/g;
  let s = 0;
  let l;
  while ((l = i.exec(o)) && l.index + l[0].length <= r) s++;
  return s;
 }
 function vt(e, shrink) {
  try {
   const t = e.contentDocument;
   const o = t.querySelector(n.ownViewSelector) !== null;
   if (!o) {
    if (e.dataset.mtBaseHeight !== undefined) {
     if (e.style.height === e.dataset.mtSetHeight) {
      e.style.height = e.dataset.mtBaseHeight;
     }
     delete e.dataset.mtBaseHeight;
     delete e.dataset.mtSetHeight;
    }
    return;
   }
   const tall = shrink && e.dataset.mtBaseHeight !== undefined && e.style.height === e.dataset.mtSetHeight ? e.style.height : "";
   const chat = tall && e.closest(n.chatSelector);
   const top = chat ? chat.scrollTop : 0;
   const glide = [ e.style.getPropertyValue("transition"), e.style.getPropertyPriority("transition") ];
   if (tall) {
    e.style.setProperty("transition", "none", "important");
    e.style.height = e.dataset.mtBaseHeight;
   }
   const r = t.documentElement.scrollHeight;
   if (r > e.clientHeight + 1) {
    if (e.dataset.mtBaseHeight === undefined) {
     e.dataset.mtBaseHeight = e.style.height;
    }
    e.style.height = `${r}px`;
    e.dataset.mtSetHeight = e.style.height;
   }
   if (chat && chat.scrollTop !== top) chat.scrollTop = top;
   if (tall) {
    void e.offsetHeight;
    if (glide[0]) e.style.setProperty("transition", ...glide); else e.style.removeProperty("transition");
   }
  } catch {}
 }
 function wt(e, t) {
  const n = e.getBoundingClientRect();
  const o = t.getBoundingClientRect();
  const r = Math.min(n.bottom, o.bottom) - Math.max(n.top, o.top);
  return r > Math.min(n.height, o.height) * .5;
 }
 // Text sitting wholly in a badge, label or <strong> looks like that element, not like the block around it.
 function lookSource(block, nodes) {
  let el = nodes.length ? nodes[0].parentElement : null;
  while (el && !nodes.every(node => el.contains(node))) el = el.parentElement;
  return el && block.contains(el) ? el : block;
 }
 const alphaOf = color => {
  if (color === "transparent") return 0;
  const m2 = /^rgba|[/]/.test(color) && /[,/]\s*([\d.]+)(%?)\s*\)$/.exec(color);
  return m2 ? Number(m2[1]) / (m2[2] ? 100 : 1) : 1;
 };
 let colorPad = null;
 const rgbaCache = new Map;
 // Any CSS colour as [r, g, b, alpha], or null.
 function rgbaOf(color) {
  if (rgbaCache.has(color)) return rgbaCache.get(color);
  let out = null;
  const nums = (color.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number);
  if (/^rgba?\([^%]*\)$/.test(color) && nums.length > 2) out = [ nums[0], nums[1], nums[2], nums[3] ?? 1 ]; else if (/^color\(srgb /.test(color) && nums.length > 2) out = [ nums[0] * 255, nums[1] * 255, nums[2] * 255, nums[3] ?? 1 ]; else {
   try {
    colorPad = colorPad || t.createElement("canvas").getContext("2d", {
     willReadFrequently: true
    });
    colorPad.clearRect(0, 0, 1, 1);
    colorPad.fillStyle = "rgba(0, 0, 0, 0)";
    colorPad.fillStyle = color;
    colorPad.fillRect(0, 0, 1, 1);
    const px = colorPad.getImageData(0, 0, 1, 1).data;
    out = [ px[0], px[1], px[2], px[3] / 255 ];
   } catch {}
  }
  if (rgbaCache.size > 300) rgbaCache.clear();
  rgbaCache.set(color, out);
  return out;
 }
 const layOver = (top, under) => [ 0, 1, 2 ].map(k => top[k] * top[3] + under[k] * (1 - top[3]));
 // The colour behind the box, or null when a picture makes it unknown.
 function backdropOf(win, view) {
  const layers = [];
  for (let el = view; el; el = el.parentElement) {
   const cs = win.getComputedStyle(el);
   if (cs.backgroundImage !== "none" && !/text/.test(cs.webkitBackgroundClip || cs.backgroundClip || "")) {
    const stops = /url\(/.test(cs.backgroundImage) ? null : (cs.backgroundImage.match(/(?:rgba?|color)\([^()]*\)/g) || []).map(rgbaOf);
    if (!stops || !stops.length || stops.includes(null)) return null;
    layers.push([ 0, 1, 2, 3 ].map(k => stops.reduce((sum, stop) => sum + stop[k], 0) / stops.length));
   }
   const flat = rgbaOf(cs.backgroundColor);
   if (!flat) return null;
   layers.push(flat);
   if (layers.some(layer => layer[3] > .97)) break;
  }
  let under = [ 255, 255, 255 ];
  if (!layers.some(layer => layer[3] > .97)) {
   // The card is see-through: what counts is the page behind it.
   const holder = win.frameElement;
   under = holder ? backdropOf(holder.ownerDocument.defaultView, holder) : null;
   if (!under) return null;
  }
  return layers.reduceRight((below, layer) => layOver(layer, below), under);
 }
 function contrastOn(color, back) {
  const fore = rgbaOf(color);
  if (!fore || !back) return 0;
  const [x2, y2] = [ layOver(fore, back), back ].map(rgb => rgb.map(v2 => (v2 /= 255) <= .04045 ? v2 / 12.92 : ((v2 + .055) / 1.055) ** 2.4).reduce((sum, v2, k) => sum + v2 * [ .2126, .7152, .0722 ][k], .05));
  return Math.max(x2, y2) / Math.min(x2, y2);
 }
 // The text colour of a filled badge is made for its own background, and gradient text is see-through.
 // Where such a colour can't be read, the box takes that of the first element around it that can.
 function colorSource(win, src, view, top) {
  let el = src, back;
  const isFilled = e2 => {
   const cs = win.getComputedStyle(e2);
   return cs.backgroundImage !== "none" || alphaOf(cs.backgroundColor) > .4;
  };
  // Also a word inside a filled badge: its colour goes with the badge.
  const onFill = e2 => {
   for (;e2 && !e2.contains(view); e2 = e2.parentElement) if (isFilled(e2)) return true;
   return false;
  };
  while (el && el !== top && !el.contains(view) && el.parentElement) {
   const cs = win.getComputedStyle(el);
   const filled = onFill(el);
   const hollow = Math.min(alphaOf(cs.color), alphaOf(cs.webkitTextFillColor || cs.color)) < .3;
   if (!hollow && (!filled || contrastOn(cs.color, back === undefined ? back = backdropOf(win, view) : back) >= 3)) break;
   el = el.parentElement;
  }
  return el || src;
 }
 function recolor(view, src) {
  if (!viewStyle.follow || skinOwns("color")) return;
  const win = view.ownerDocument.defaultView;
  const el = colorSource(win, src, view);
  const cs = win.getComputedStyle(el);
  let color = cs.color;
  if (alphaOf(color) < .3) {
   // See-through text shows the card's gradient, unless the box has a background of its own.
   const own = win.getComputedStyle(view);
   if (own.backgroundImage !== "none" || alphaOf(own.backgroundColor) > .4) color = "rgb(128, 128, 128)";
  }
  if (el === src && color === cs.color) return;
  // A card may leave its base colour unset (black) and only colour its parts.
  const back = alphaOf(color) < .3 ? null : backdropOf(win, view);
  if (back && contrastOn(color, back) < 3) color = [ "rgb(238, 238, 238)", "rgb(34, 34, 34)" ].sort((x2, y2) => contrastOn(y2, back) - contrastOn(x2, back))[0];
  view.style.setProperty("color", color);
  view.style.setProperty("text-shadow", cs.textShadow);
 }
 // Words the card paints differently within the line (a quote, a <strong>) and the element each came from.
 const partSource = new WeakMap;
 function originalOfNode(N, text) {
  if (!/[\p{L}\p{N}]/u.test(text)) return text;
  const index = literalIndex(N);
  const known = index.byText.get(text) ?? index.onPage.get(text);
  if (known !== undefined) return known;
  const hits = pieceHits(N, text);
  return hits.length === 1 ? hits[0].other : /\p{L}/u.test(text) ? null : text;
 }
 // The original line cut into pieces, each with the element of the translated line it should look like.
 // Null when the line has one look, or when the two sides don't match up.
 function lineParts(line, hit, N, other, src) {
  const nodes = line.nodes;
  if (nodes.length < 2) return null;
  const bare = str => String(str ?? "").replace(/\s+/g, "");
  const whole = bare(other);
  const fits = list => list.map(it2 => bare(it2.raw)).join("") === whole;
  const els = nodes.map(node => node.parentElement);
  let list = (hit.parts || []).filter(it2 => bare(it2.raw));
  if (list.length && fits(list)) {
   // The original's own markup says which words stand out; word order can differ between languages.
   const tagOf = el => el.tagName.toLowerCase() + (el.classList.length ? "." + el.classList[0] : "");
   const used = new Map;
   const same = list.length === els.length;
   list = list.map((it2, k) => {
    let el = src;
    if (it2.tag) {
     let like = els.filter(e2 => e2 !== line.block && tagOf(e2) === it2.tag);
     if (!like.length) like = els.filter(e2 => e2 !== line.block && tagOf(e2).split(".")[0] === it2.tag.split(".")[0] && !(e2.classList.length && it2.tag.includes(".")));
     if (!like.length && !same) like = els.filter(e2 => e2 !== line.block && it2.path.slice(1).includes(tagOf(e2)));
     const nth = used.get(it2.tag) || 0;
     used.set(it2.tag, nth + 1);
     el = it2.look && like.find(e2 => ownLook(e2) === it2.look) || like[Math.min(nth, like.length - 1)] || (same ? els[k] : src);
    }
    return {
     raw: it2.raw,
     el: el
    };
   });
  } else {
   list = nodes.map((node, k) => ({
    raw: originalOfNode(N, u(node.nodeValue)),
    el: els[k]
   }));
   if (!list.every(it2 => bare(it2.raw)) || !fits(list)) return null;
  }
  if (list.every(it2 => it2.el === src)) return null;
  let at2 = 0;
  return list.map((it2, k) => {
   const from = at2;
   for (let left = bare(it2.raw).length; left > 0 || k === list.length - 1 && at2 < other.length; at2++) if (/\S/.test(other[at2])) left--;
   while (at2 < other.length && /\s/.test(other[at2])) at2++;
   return {
    str: other.slice(from, at2),
    el: it2.el
   };
  });
 }
 function addParts(view, parts, src) {
  view.textContent = "";
  parts.forEach(({str, el}) => {
   if (el === src) {
    view.append(str);
    return;
   }
   const span = view.ownerDocument.createElement("span");
   span.className = "mt-orig-part";
   span.textContent = str;
   partSource.set(span, el);
   view.append(span);
  });
 }
 function paintParts(view, src) {
  const spans = Array.from(view.querySelectorAll(".mt-orig-part"));
  if (!spans.length) return;
  spans.forEach(span => span.removeAttribute("style"));
  if (!viewStyle.follow || !src?.isConnected) return;
  const win = view.ownerDocument.defaultView;
  const base = win.getComputedStyle(src);
  spans.forEach(span => {
   const el = partSource.get(span);
   if (!el?.isConnected) return;
   const cs = win.getComputedStyle(el);
   [ "font-family", "font-weight", "font-style", "letter-spacing" ].forEach(prop => {
    const val = cs.getPropertyValue(prop);
    if (!skinOwns(prop) && val !== base.getPropertyValue(prop)) span.style.setProperty(prop, val);
   });
   const size = parseFloat(cs.fontSize) / parseFloat(base.fontSize);
   if (size > 0 && Math.abs(size - 1) > .01) span.style.setProperty("font-size", `${size.toFixed(3)}em`);
   if (/underline|line-through/.test(cs.textDecorationLine)) span.style.setProperty("text-decoration-line", cs.textDecorationLine);
   if (skinOwns("color")) return;
   const from = colorSource(win, el, view, src);
   if (from === src) return;
   const own = win.getComputedStyle(from);
   if (own.color !== base.color) span.style.setProperty("color", own.color);
   if (own.textShadow !== base.textShadow) span.style.setProperty("text-shadow", own.textShadow);
  });
 }
 function St(e) {
  let t = e;
  for (let n = e.nextElementSibling; n; n = n.nextElementSibling) {
   if (n.classList.contains("mt-orig-view")) continue;
   if (!wt(e, n)) break;
   t = n;
  }
  return t;
 }
 function Et(e, t, n) {
  let o = n;
  for (;;) {
   const n = o.parentElement;
   if (!n || n === t.body || n === t.documentElement) {
    return {
     ref: o,
     fill: null
    };
   }
   const r = e.getComputedStyle(n);
   if (/^(inline-)?flex$/.test(r.display)) {
    if (/^column/.test(r.flexDirection)) return {
     ref: o,
     fill: null
    };
    if (/^wrap/.test(r.flexWrap)) return {
     ref: St(o),
     fill: "flex"
    };
    o = n;
    continue;
   }
   if (/^(inline-)?grid$/.test(r.display)) {
    return {
     ref: St(o),
     fill: "grid"
    };
   }
   const i = e.getComputedStyle(o).display;
   if (/^inline/.test(i) || /^table-(cell|row)/.test(i)) {
    o = n;
    continue;
   }
   return {
    ref: o,
    fill: null
   };
  }
 }
 // A block with its own background or frame, such as a note or a speech bubble.
 function isPanel(win, el) {
  const cs = win.getComputedStyle(el);
  // A small label laid over the card would grow over its neighbours, and a closing mark drawn after the text would drop below the box.
  if (/absolute|fixed/.test(cs.position)) return false;
  const after = win.getComputedStyle(el, "::after");
  if (!/^(none|normal|""|'')$/.test(after.content) && !/absolute|fixed/.test(after.position)) return false;
  if (!/^(block|flow-root|list-item)$/.test(cs.display) && !(cs.display === "flex" && /^column/.test(cs.flexDirection))) return false;
  if (!(parseFloat(cs.paddingLeft) > 0 || parseFloat(cs.paddingTop) > 0)) return false;
  return !/^(transparent|rgba\(.*, 0\))$/.test(cs.backgroundColor) || cs.backgroundImage !== "none" || cs.boxShadow !== "none" || [ "Top", "Left" ].some(side => parseFloat(cs[`border${side}Width`]) > 0);
 }
 // Does the card's script add to this element's text, or copy it? A box inside would get mixed in.
 function isReadByCard(el, source) {
  return Boolean(el.id) && new RegExp(`["'\`#]${E(el.id)}["'\`]`).test(source) && /\.(textContent|innerText|innerHTML)\s*\+=|clipboard|execCommand/.test(source);
 }
 // A panel of fixed size has no room for the box, or for what the box may still open.
 function spills(win, panel, view) {
  const pad = view.style.paddingBottom;
  view.style.setProperty("padding-bottom", "160px", "important");
  try {
   return outgrows(win, panel, view);
  } finally {
   view.style.removeProperty("padding-bottom");
   if (pad) view.style.paddingBottom = pad;
  }
 }
 function outgrows(win, panel, view) {
  const a2 = panel.getBoundingClientRect(), b2 = view.getBoundingClientRect();
  if (b2.width < 90 || b2.bottom > a2.bottom + 1 || b2.right > a2.right + 1) return true;
  return win.getComputedStyle(panel).overflowY !== "visible" && panel.scrollHeight > panel.clientHeight + 1;
 }
 // Which translated block does this iframe show? Compare its srcdoc text with each block.
 function pickShownBlock(blocks, frame) {
  let src = "";
  try {
   src = frame.getAttribute("srcdoc") || "";
  } catch {}
  if (!src) return -1;
  const seen = new Set(it(src).texts);
  let best = -1, bestScore = 0;
  blocks.forEach((blk, k) => {
   const txt = it(blk).texts;
   if (!txt.length) return;
   const sc = txt.filter(tx => seen.has(tx)).length / txt.length;
   if (sc > bestScore) {
    bestScore = sc;
    best = k;
   }
  });
  return bestScore >= .3 ? best : -1;
 }
 // Different number of cards on both sides: pair them in order by structure and text traits.
 // Returns -1 when this card has no counterpart.
 function pickOtherBlock(shownBlocks, blocks, bi) {
  const describe = str => {
   const doc = it(str);
   const shape = new Map;
   doc.sigs.forEach(sig => shape.set(sig, (shape.get(sig) || 0) + 1));
   return {
    shape: shape,
    count: doc.texts.length + doc.literals.length,
    traits: doc.texts.concat(doc.literals).slice(0, 200).map(textTraits)
   };
  };
  const A2 = shownBlocks.map(describe), B2 = blocks.map(describe);
  const ratio = lengthRatio(A2.flatMap(x2 => x2.traits), B2.flatMap(x2 => x2.traits));
  return alignSeq(A2.length, B2.length, (x2, y2) => {
   const a2 = A2[x2], b2 = B2[y2];
   let same = 0, all = 0;
   a2.shape.forEach((cnt, sig) => {
    same += Math.min(cnt, b2.shape.get(sig) || 0);
    all += cnt;
   });
   b2.shape.forEach(cnt => {
    all += cnt;
   });
   const shape = all ? 1 - 2 * same / all : 0;
   const size = Math.abs(a2.count - b2.count) / Math.max(1, a2.count, b2.count);
   const len = Math.min(a2.traits.length, b2.traits.length);
   let look = 0;
   for (let k2 = 0; k2 < len; k2++) look += a2.traits[k2].text === b2.traits[k2].text ? -.3 : traitCost(a2.traits[k2], b2.traits[k2], ratio);
   return Math.min(1.9, .3 + .7 * shape + .5 * size + (len ? look / len : 0));
  })[bi];
 }
 // Tabs and buttons made from plain elements (onclick, role=button, own pointer cursor).
 // A clickable area covering most of the card does not count, so whole-card links still work.
 function isCardControl(ev, doc) {
  const win = doc.defaultView;
  const body = doc.body;
  if (!win || !body) return false;
  const docArea = Math.max(1, body.scrollWidth * body.scrollHeight);
  let path = [];
  try {
   path = ev.composedPath();
  } catch {}
  if (!path.length) path = [ ev.target ];
  for (const el of path) {
   if (!el || el.nodeType !== 1) continue;
   if (el === body || el === doc.documentElement) break;
   let ctl = false;
   try {
    if (el.tagName === "LABEL" && !el.control && !el.matches('[role="button"], [onclick], [tabindex]:not([tabindex="-1"])')) {
     // A label tag used for plain text.
     ctl = win.getComputedStyle(el).cursor === "pointer";
    } else if (el.matches(n.viewControlSelector) || el.matches(roleControls) || isNamedControl(el)) {
     ctl = true;
    } else if (win.getComputedStyle(el).cursor === "pointer") {
     const par = el.parentElement;
     ctl = !par || win.getComputedStyle(par).cursor !== "pointer";
    }
   } catch {}
   if (!ctl) continue;
   const rc = el.getBoundingClientRect();
   if (rc.width * rc.height < docArea * .6) return true;
  }
  return false;
 }
 // "안녕, " + name + "! 오늘도 반가워.": text joined from several known strings.
 function joinedOriginal(N, tapped) {
  const index = literalIndex(N);
  let out = "";
  let used = 0;
  for (let at2 = 0; at2 < tapped.length; ) {
   const lit = index.joinFirst.find(v => tapped.startsWith(v, at2));
   if (lit) {
    out += index.joinText.get(lit);
    at2 += lit.length;
    if (/\p{L}/u.test(lit)) used++;
   } else {
    const ch = String.fromCodePoint(tapped.codePointAt(at2));
    if (/\p{L}/u.test(ch)) return null;
    out += ch;
    at2 += ch.length;
   }
  }
  return used > 1 ? u(out) : null;
 }
 // Last resort: the tapped text node contains (or is contained in) one translated piece.
 function fuzzyCardHit(doc, ev, target, N, whole) {
  const node = pt(doc, ev, doc.body);
  if (!node) return null;
  const area = doc.createRange();
  area.selectNodeContents(node);
  const near = Array.from(area.getClientRects()).some(rc => ev.clientX > rc.left - 12 && ev.clientX < rc.right + 12 && ev.clientY > rc.top - 6 && ev.clientY < rc.bottom + 6);
  if (!near) return null;
  const tapped = u(node.nodeValue);
  // A short piece of a longer line (just a name, say) is not its original.
  const covers = tx => tx.includes(tapped) || tapped.includes(tx) && tx.length * 2 >= tapped.length;
  if (tapped.length < 2) return null;
  // Text joined from known strings accounts for all of it, so that is tried first.
  const joined = whole && joinedOriginal(N, tapped);
  if (whole && !joined) return null;
  if (joined) return {
   el: node.parentElement,
   hits: [ {
    kind: "j",
    index: 0,
    shown: tapped,
    other: joined
   } ]
  };
  const known = literalIndex(N).onPage.get(tapped) ?? literalIndex(N).byText.get(tapped);
  const composed = known === undefined ? pieceHits(N, tapped) : [ {
   kind: "m",
   index: -1,
   shown: tapped,
   other: known
  } ];
  if (composed.length) return {
   el: node.parentElement,
   hits: composed
  };
  const hits = [];
  N.shown.texts.forEach((tx, k) => {
   const other = N.other.texts[k];
   if (other === undefined || tx.length < 2) return;
   if (covers(tx)) hits.push({
    kind: "z",
    index: k,
    shown: tx,
    other: other
   });
  });
  N.shown.literals.forEach((lit, k) => {
   const other = N.other.literals[k];
   if (lit == null || other == null || lit.includes(SLOT)) return;
   const tx = isHtmlText(lit) ? plainText(lit) : u(lit);
   if (tx.length < 2 || !covers(tx)) return;
   hits.push({
    kind: "y",
    index: k,
    shown: tx,
    other: isHtmlText(other) ? lineText(other) : other
   });
  });
  if (!hits.length || new Set(hits.map(h2 => u(h2.other))).size > 3) return null;
  const el = node.parentElement;
  return el ? {
   el: el,
   hits: hits
  } : null;
 }
 function Ct(e, i, s) {
  if (!ke) return;
  const l = e.contentDocument;
  const d = i.target;
  if (!l || !d || !d.closest) return;
  const f = l.defaultView;
  const m = f.getSelection ? String(f.getSelection()) : "";
  if (m.trim()) return;
  if (s.down) {
   const e = Math.hypot(i.clientX - s.down.x, i.clientY - s.down.y);
   if (e > o || Date.now() - s.down.t > r) return;
  }
  const g = d.closest(n.ownViewSelector);
  if (g) {
   if (d.closest(".mt-orig-edit") || g.classList.contains("mt-selecting")) return;
   const word = d.closest(".mt-w");
   if (word) {
    openWord(word);
    return;
   }
   if (Ee(i, g)) return;
   if (Be(g)) {
    qe(g);
    return;
   }
   Se(g);
   vt(e, true);
   return;
  }
  // In a card, preformatted text and a label without a field are ordinary text.
  let skip = d.closest(n.ignoreSelector);
  while (skip && !skip.isContentEditable && (skip.tagName === "PRE" || skip.tagName === "LABEL" && !skip.control)) skip = skip.parentElement?.closest(n.ignoreSelector);
  if (skip) return;
  if (isCardControl(i, l)) {
   cardDebug("tapped a clickable element in the card");
   return;
  }
  const y = e.closest(n.messageSelector);
  const x = n.getMessageId(y);
  if (!Number.isFinite(x)) {
   return;
  }
  const b = c();
  const v = b.chat?.[x];
  if (!v) return;
  const w = n.getShownText(v);
  const S = n.getOtherText(v);
  if (!w || !u(S)) {
   return;
  }
  const E = Array.from(y.querySelectorAll("iframe[srcdoc]"));
  const C = E.indexOf(e);
  let T = nt(w);
  let M = nt(S);
  let L = false;
  const blockScore = (a2, b2) => (a2.length && b2.length ? 10 : 0) + (a2.length === b2.length ? 2 : 0) + (a2.length === E.length ? 1 : 0);
  if (T.length !== E.length || M.length !== T.length) {
   const t = `cb|${x}|${I(w)}|${I(S)}`;
   let n = p.get(t);
   if (!n) {
    const o = e.getBoundingClientRect().width;
    n = {
     shown: ut(b, v, x, w, o),
     other: ut(b, v, x, S, o)
    };
    cacheSet(t, n);
   }
   if (blockScore(n.shown, n.other) > blockScore(T, M)) {
    T = n.shown;
    M = n.other;
    L = true;
   }
  }
  if (!T.length || !M.length || C < 0) {
   cardDebug(!T.length ? "no HTML block found in the shown text" : !M.length ? "no HTML block found in the original text" : "card frame not found");
   return;
  }
  const bi = T.length === E.length ? C : pickShownBlock(T, e);
  if (bi < 0) {
   cardDebug("could not tell which HTML block this card came from");
   return;
  }
  const bo = T.length === M.length ? bi : pickOtherBlock(T, M, bi);
  if (bo < 0) {
   cardDebug("this card has no counterpart in the original message");
   return;
  }
  if (h.length) {
   const t = `cx|${x}|${I(w)}|${h.join(",")}|${L}`;
   let n = p.get(t);
   if (!n) {
    const o = k(w);
    const r = L ? ut(b, v, x, o, e.getBoundingClientRect().width) : nt(o);
    n = new Set;
    if (r.length < T.length) {
     const e = O(T, r);
     T.forEach((t, o) => {
      if (!e.has(o)) n.add(o);
     });
    }
    cacheSet(t, n);
   }
   if (n.has(bi)) {
    return;
   }
  }
  const A = `${x}|${bi}|${bo}|${I(T[bi])}|${I(M[bo])}`;
  let N = Je.get(A);
  if (!N) {
   const sh = it(T[bi]);
   N = {
    shown: sh,
    other: alignCard(sh, it(M[bo]))
   };
   Je.set(A, N);
   if (Je.size > 20) Je.delete(Je.keys().next().value);
  }
  const $ = N.shown.texts.length > 0;
  const B = N.shown.literals.length > 0;
  // Text on the page and in scripts comes first; strings kept in attributes only fill the gaps.
  const cut = N.shown.scripted;
  if (!N.own) N.own = cut === N.shown.literals.length ? N : {
   shown: {
    ...N.shown,
    literals: N.shown.literals.slice(0, cut)
   },
   other: {
    ...N.other,
    literals: N.other.literals.slice(0, cut)
   }
  };
  const passes = N.own === N ? [ N ] : [ N.own, N ];
  if (!$ && !B) {
   cardDebug("the card has no text to match");
   return;
  }
  const D = l.body;
  let P = null;
  let R = [];
  let V = null;
  for (const N of passes) {
   if (P) break;
   V = xt(l, f, i, d, N);
   if (V) {
    P = V.block;
    R = V.hits;
   }
   for (let e = P ? null : d.nodeType === 1 ? d : d.parentElement; e && e !== D && e !== l.documentElement; e = e.parentElement) {
    const t = u(lt(e));
    if (!t) continue;
    const n = ct(N.shown, N.other, t, $, B, N);
    if (n.length) {
     P = e;
     R = n;
     break;
    }
   }
  }
  if (!P && $) {
   for (let e = d.nodeType === 1 ? d : d.parentElement; e && e !== D && e !== l.documentElement; e = e.parentElement) {
    const t = u(lt(e));
    if (!t) continue;
    const n = ft(N.shown, N.other, t);
    if (n.length) {
     P = e;
     R = n;
    }
    break;
   }
  }
  if (!P) {
   const hit = [ true, false ].flatMap(whole => passes.map(N => [ N, whole ])).reduce((got, [N, whole]) => got || fuzzyCardHit(l, i, d, N, whole), null);
   if (hit) {
    P = hit.el;
    R = hit.hits;
   }
  }
  if (!P) {
   cardDebug("no matching text found for the tapped spot");
   return;
  }
  const q = V ? V.text : u(lt(P));
  const F = [];
  R.forEach(e => {
   const t = u(e.other);
   if (t && t !== q && !F.some(e => u(e.other) === t)) {
    F.push(e);
   }
  });
  if (!F.length) {
   cardDebug("original text is the same as the shown text");
   return;
  }
  let _ = F.map(e => String(e.other));
  let H = -1;
  if (F.length === 1 && F[0].kind === "l") {
   const e = F[0].shown.split(/\n[ \t]*\n/);
   const t = String(F[0].other).split(/\n[ \t]*\n/);
   if (e.length > 1 && e.length === t.length && lt(P) === F[0].shown) {
    H = bt(l, P, i, F[0].shown);
    if (H >= 0) _ = [ t[H] ];
   }
  }
  let K = null;
  if (!V && H < 0 && F.length === 1 && F[0].kind === "l" && F[0].segs) {
   const e = F[0].segs.shown;
   const t = F[0].segs.other;
   const o = Array.from(P.querySelectorAll("br")).filter(e => !e.closest(n.ownViewSelector));
   if (e.length > 1 && e.length === t.length && o.length === e.length - 1) {
    try {
     const n = caretNode(l, i.clientX, i.clientY);
     if (n && P.contains(n)) {
      let e = 0;
      o.forEach(t => {
       if (t.compareDocumentPosition(n) & 4) e++;
      });
      _ = [ t[e] ];
      H = e;
      K = e < o.length ? o[e] : null;
     }
    } catch {}
   }
  }
  const j = V ? V.node : P;
  const Y = `${C}|${V ? "L" : "U"}${gt(j)}|` + `${R.map(e => e.kind + e.index).join(",")}|${H}`;
  const X = Array.from(l.querySelectorAll(n.ownViewSelector)).find(e => e.dataset.mtKey === Y);
  if (X) {
   Se(X);
   vt(e, true);
   return;
  }
  const W = l.createElement("div");
  W.className = "mt-orig-view";
  W.classList.toggle("mt-hold", b0());
  W.dataset.mtKey = Y;
  W.dataset.mtShown = q;
  W.dataset.mtOrder = String(H);
  W.setAttribute("data-label", n.getOtherLabel(v));
  const Q = Boolean(V && V.line.br) || Boolean(K);
  const src = V ? lookSource(P, V.line.nodes) : P;
  copyViewStyle(f.getComputedStyle(src), W);
  styleSource.set(W, src);
  if (!Q) {
   W.style.setProperty("margin-top", "calc(4px + var(--mt-gap-extra, 0) * 1px)");
  }
  W.style.setProperty("white-space", "pre-line");
  const U = z(t.documentElement).getPropertyValue("--SmartThemeQuoteColor").trim();
  if (U) W.style.setProperty("--mt-orig-line", U);
  const parts = V && H < 0 && F.length === 1 && _.length === 1 ? lineParts(V.line, F[0], V.from, _[0], src) : null;
  if (parts) {
   addParts(W, parts, src);
  } else if (_.length === 1) {
   W.textContent = _[0];
  } else {
   _.forEach(e => {
    const t = l.createElement("div");
    t.className = "mt-orig-line";
    t.textContent = e;
    W.appendChild(t);
   });
  }
  // A nested block right after the tapped line: the box goes between them.
  const stop = V && !Q && V.line.stop;
  const before = stop && stop.parentNode === P && f.getComputedStyle(P).display !== "flex" && f.getComputedStyle(P).display !== "grid" ? stop.previousSibling : null;
  const G = Q || before ? {
   ref: K || V.line.br || before,
   fill: null
  } : Et(f, l, P);
  const panel = !Q && !before && !G.fill && isPanel(f, G.ref) && !isReadByCard(G.ref, T[bi]) ? G.ref : null;
  if (panel) {
   G.ref = panel.lastChild;
   while (G.ref.nodeType === 1 && G.ref.matches(n.ownViewSelector)) G.ref = G.ref.previousSibling;
  }
  if (G.fill === "grid") W.style.setProperty("grid-column", "1 / -1");
  if (G.fill) {
   W.style.setProperty("flex", "0 0 100%");
   W.style.setProperty("box-sizing", "border-box");
  }
  Ze.set(W, j);
  const put = ref => {
   const J = `${C}|${gt(ref)}`;
   W.dataset.mtGroup = J;
   const Z = e => {
    if (e.dataset.mtGroup !== J) return false;
    const t = Ze.get(e);
    if (!t) return false;
    if (t === j) return Number(e.dataset.mtOrder) < H;
    return Boolean(t.compareDocumentPosition(j) & 4);
   };
   let ee = ref;
   let te = ref.nextElementSibling;
   while (te && te.classList.contains("mt-orig-view") && Z(te)) {
    ee = te;
    te = te.nextElementSibling;
   }
   ee.after(W);
  };
  W.dataset.mtLang = langOf(S);
  put(G.ref);
  if (panel && spills(f, panel, W)) put(panel);
  recolor(W, src);
  paintParts(W, src);
  veilView(W);
  vt(e);
  dress(W);
 }
 function kt(e) {
  const t = Ue.get(e);
  if (!t) return;
  try {
   t.drop();
   t.doc.removeEventListener("pointerdown", t.onDown, true);
   t.doc.removeEventListener("pointermove", t.onMove, true);
   t.doc.removeEventListener("pointerup", t.drop, true);
   t.doc.removeEventListener("pointercancel", t.drop, true);
   t.doc.removeEventListener("click", t.onClick, true);
   t.observer?.disconnect();
   t.doc.querySelectorAll(n.ownViewSelector).forEach(Se);
   t.style?.remove();
   t.skinEl?.remove();
   t.varsEl?.remove();
  } catch {}
  Ue.delete(e);
  vt(e);
 }
 function Tt(e) {
  let t = null;
  try {
   t = e.contentDocument;
  } catch {
   return;
  }
  if (!t || !t.body || !t.body.children.length) return;
  const o = Ue.get(e);
  if (o && o.doc === t) return;
  if (o) kt(e);
  const r = {
   doc: t,
   down: null,
   style: null
  };
  // Long-pressing a box opens its buttons, as in the chat.
  let hold = 0;
  let held = false;
  r.drop = () => {
   window.clearTimeout(hold);
   hold = 0;
  };
  r.onDown = ev => {
   r.down = {
    x: ev.clientX,
    y: ev.clientY,
    t: Date.now()
   };
   held = false;
   r.drop();
   const view = b && ev.target?.closest?.(n.ownViewSelector);
   if (!view || view.classList.contains("mt-selecting") || ev.target.closest(".mt-orig-edit") || Ee(ev, view)) return;
   hold = window.setTimeout(() => {
    hold = 0;
    if (!view.isConnected) return;
    held = true;
    try {
     t.defaultView.getSelection()?.removeAllRanges();
    } catch {}
    if (Be(view)) qe(view); else Fe(view);
   }, n.longPressMs);
  };
  r.onMove = ev => {
   if (hold && Math.hypot(ev.clientX - r.down.x, ev.clientY - r.down.y) > n.tapMaxMove) r.drop();
  };
  r.onClick = t => {
   // The box may sit inside something the card reacts to; its own buttons still need the event.
   if (t.target?.closest?.(n.ownViewSelector) && !t.target.closest(".mt-orig-edit")) t.stopPropagation();
   if (held) {
    held = false;
    return;
   }
   try {
    Ct(e, t, r);
   } catch (e) {
    console.warn("[tap-original] card", e);
   }
  };
  t.addEventListener("pointerdown", r.onDown, true);
  t.addEventListener("pointermove", r.onMove, true);
  t.addEventListener("pointerup", r.drop, true);
  t.addEventListener("pointercancel", r.drop, true);
  t.addEventListener("click", r.onClick, true);
  const i = () => {
   t.querySelectorAll(n.ownViewSelector).forEach(e => {
    const t = Ze.get(e);
    if (!t) return;
    const n = e.dataset.mtShown || "";
    let o;
    if (t.nodeType === 3) {
     o = t.isConnected && n.includes(u(t.nodeValue));
    } else {
     o = t.isConnected && u(lt(t)) === n;
    }
    if (!o) Se(e);
   });
   if (sheet && !sheet.info.view.isConnected) closeWord();
   vt(e);
  };
  try {
   r.observer = new t.defaultView.MutationObserver(i);
   r.observer.observe(t.body, {
    childList: true,
    subtree: true,
    characterData: true
   });
  } catch {
   r.observer = null;
  }
  r.style = t.createElement("style");
  r.style.id = n.styleId;
  r.style.textContent = forCard(cardReset + Nt.textContent + cardCss);
  r.skinEl = t.createElement("style");
  r.skinEl.textContent = forCard(skinEl.textContent);
  r.varsEl = t.createElement("style");
  r.varsEl.textContent = forCard(varsEl.textContent);
  (t.head || t.documentElement).append(r.style, r.skinEl, r.varsEl);
  Ue.set(e, r);
 }
 function Mt() {
  if (sheet && !sheet.info.view.isConnected) closeWord();
  if (picker && !picker.view.isConnected) closePicker();
  Ue.forEach((e, t) => {
   if (!t.isConnected) kt(t);
  });
  Ge.forEach((e, t) => {
   if (!t.isConnected) {
    t.removeEventListener("load", e);
    Ge.delete(t);
   }
  });
  t.querySelectorAll(n.cardFrameSelector).forEach(e => {
   if (!Ge.has(e)) {
    const t = () => Tt(e);
    e.addEventListener("load", t);
    Ge.set(e, t);
   }
   Tt(e);
  });
 }
 // Switching such a tool to the original while boxes are open: it has just counted the lines in
 // the boxes too, so it turned every button off or, if the number happened to fit, paired the
 // wrong lines. The boxes are marked as skipped,
 // what it put in them is taken out, and it is made to look at the message again.
 function skipBoxes(root) {
  if (root.dataset.svUnpaired !== "1" && root.dataset.svPaired !== "1") return;
  const boxes = Array.from(root.querySelectorAll(n.ownViewSelector)).filter(box => box.dataset.svThought !== "mt" && box.querySelector(".sv-inline-actions"));
  boxes.forEach(box => {
   box.dataset.svThought = "mt";
   box.querySelectorAll(".sv-inline-actions").forEach(el => el.remove());
   box.querySelectorAll("[data-sv-thought]").forEach(el => delete el.dataset.svThought);
   box.querySelectorAll(".sv-utterance").forEach(el => {
    const host = el.parentNode;
    el.replaceWith(...el.childNodes);
    host.normalize();
   });
   const news = t.createComment("");
   box.appendChild(news);
   news.remove();
   settle(box);
  });
  // The tip it left says the lines don't match, which is no longer true.
  if (boxes.length) root.querySelectorAll(".sv-play-btn").forEach(btn => btn.removeAttribute("title"));
 }
 const pairWatch = new e.MutationObserver(list => new Set(list.map(rec => rec.target)).forEach(root => {
  if (root.matches(n.rootSelector)) skipBoxes(root);
 }));
 function Lt() {
  const chat = t.querySelector(n.chatSelector);
  if (chat) pairWatch.observe(chat, {
   attributes: true,
   attributeFilter: [ "data-sv-unpaired", "data-sv-paired" ],
   subtree: true
  });
  if (!n.cardSupport) return;
  Mt();
  const o = t.querySelector(n.chatSelector);
  if (!o) return;
  et = new e.MutationObserver(() => {
   e.clearTimeout(tt);
   tt = e.setTimeout(Mt, 120);
  });
  et.observe(o, {
   childList: true,
   subtree: true
  });
 }
 function At() {
  Ue.forEach((e, t) => {
   try {
    e.doc.querySelectorAll(n.ownViewSelector).forEach(Se);
   } catch {}
   vt(t);
  });
 }
 function It() {
  pairWatch.disconnect();
  et?.disconnect();
  et = null;
  e.clearTimeout(tt);
  Ge.forEach((e, t) => t.removeEventListener("load", e));
  Ge.clear();
  Array.from(Ue.keys()).forEach(kt);
  Je.clear();
 }
 // A card's own rules for "button" or "*" must not reach the buttons in our boxes.
 // Rules of the card such as ".note div { padding: 20px }" would win over ours: raise ours above them.
 const forCard = css => css.replace(/\.mt-orig-view(?![\w-])/g, ".mt-orig-view:not(#mt-none#mt-none#mt-none)");
 // Text settings a box would otherwise inherit from the card, and the parts a card's "span" or "div" rules hit.
 const cardReset = `
.mt-orig-view { color: inherit; font-family: inherit; line-height: inherit; letter-spacing: inherit; text-shadow: inherit; position: static; float: none; width: auto; min-width: 0; max-width: none; height: auto; min-height: 0; max-height: none; border: 0; outline: 0; transform: none; filter: none; text-decoration: none; overflow: visible; -webkit-text-fill-color: currentcolor; -webkit-text-stroke-width: 0; text-transform: none; text-indent: 0; word-spacing: normal; word-break: normal; overflow-wrap: anywhere; }
.mt-orig-view .mt-orig-line, .mt-orig-view .mt-orig-part, .mt-orig-view .mt-w, .mt-orig-view .mt-rw, .mt-orig-view .mt-rb { position: static; float: none; width: auto; min-width: 0; max-width: none; height: auto; margin: 0; padding: 0; color: inherit; background: none; border: 0; font: inherit; letter-spacing: inherit; text-shadow: inherit; -webkit-text-fill-color: inherit; text-transform: inherit; text-decoration: none; vertical-align: baseline; opacity: 1; transform: none; box-shadow: none; }
.mt-orig-view::before, .mt-orig-view::after { content: none; }
.mt-orig-view .mt-orig-line { display: block; }
.mt-orig-view .mt-orig-part, .mt-orig-view .mt-w, .mt-orig-view .mt-rw { display: inline; }
.mt-orig-view .mt-rb { display: ruby; }
.mt-orig-view .mt-w { border-bottom: 1px dotted currentColor; border-radius: 3px; }
.mt-orig-view .mt-w-on { background: rgba(128, 128, 128, .35); }
.mt-orig-view .mt-orig-edit, .mt-orig-view .mt-orig-bar, .mt-orig-view .mt-orig-sub, .mt-orig-view .mt-orig-hint { position: static; float: none; width: auto; min-width: 0; max-width: none; height: auto; min-height: 0; max-height: none; margin: 0; padding: 0; color: inherit; background: none; border: 0; font: inherit; text-shadow: inherit; text-transform: none; transform: none; box-shadow: none; }
.mt-orig-view .mt-orig-edit { display: block; margin-top: 8px; padding-top: 4px; border-top: 1px solid rgba(128, 128, 128, .3); font-size: .85em; line-height: 1.4; }
.mt-orig-view .mt-orig-bar { display: flex; flex-flow: row wrap; align-items: center; justify-content: normal; gap: 2px; margin: 0 -8px; }
.mt-orig-view .mt-orig-sub { display: flex; flex-flow: row wrap; align-items: center; justify-content: normal; gap: 6px; padding: 4px 0 2px; }
.mt-orig-view .mt-orig-hint { display: block; padding: 2px 0; }
`;
 const cardCss = "\n.mt-orig-view .mt-orig-edit-btn.mt-orig-edit-btn { display: inline-block; float: none; position: static; width: auto; min-width: 0; max-width: none; height: auto; min-height: 32px; margin: 0; padding: 4px 8px; font: inherit; color: inherit; background: none; border: 0; border-radius: 7px; box-shadow: none; transform: none; text-shadow: none; text-transform: none; letter-spacing: normal; }\n.mt-orig-view .mt-orig-sub .mt-orig-edit-btn.mt-orig-edit-btn { padding: 4px 12px; background: rgba(128, 128, 128, .18); }\n.mt-orig-view .mt-orig-edit-btn.mt-orig-edit-btn.mt-on { background: rgba(128, 128, 128, .22); box-shadow: inset 0 0 0 1px currentColor; }\n.mt-orig-view .mt-orig-edit-btn.mt-orig-edit-btn:active { background: rgba(128, 128, 128, .35); }\n.mt-orig-view .mt-orig-edit-btn.mt-orig-edit-btn[data-act=\"done\"] { margin-left: auto; }\n.mt-orig-view.mt-selecting *:not(rt) { -webkit-user-select: text !important; user-select: text !important; }\n.mt-orig-view.mt-selecting .mt-orig-edit, .mt-orig-view.mt-selecting .mt-orig-edit * { -webkit-user-select: none !important; user-select: none !important; }\n";
 const Nt = t.createElement("style");
 Nt.id = n.styleId;
 const baseCss = `\n.mt-orig-view {\n  display: block;\n  margin: 4px 0 6px;\n  padding: 5px 10px;\n  border-left: 2px solid var(\n    --mt-orig-line,\n    var(--SmartThemeQuoteColor, #888)\n  );\n  border-radius: 0 8px 8px 0;\n  --mt-bg-base: var(--mt-orig-line, var(--SmartThemeQuoteColor, #888));\n  background: rgba(128, 128, 128, calc(var(--mt-bg-alpha, 0) * .5));\n  background: color-mix(in srgb, var(--mt-bg-custom, var(--mt-bg-base, #888)) calc(var(--mt-bg-alpha, 0) * 100%), transparent);\n  box-shadow: 2px 2px 4px -2px var(\n    --mt-orig-shadow,\n    var(--SmartThemeShadowColor, rgba(0, 0, 0, .35))\n  );\n  opacity: var(--mt-orig-opacity, .92);\n  font-size: calc(var(--mt-orig-scale, .92) * 1em);\n  font-style: normal;\n  font-weight: normal;\n  text-align: left;\n  cursor: pointer;\n  clip-path: inset(0 -12px -12px 0);\n}\n.mt-orig-view p {\n  margin: .2em 0;\n}\n.mt-orig-view .mt-orig-line {\n  margin: .1em 0;\n}\n.mt-orig-view.mt-reading {\n  line-height: 2.1 !important;\n}\n.mt-reading .mt-orig-edit {\n  line-height: 1.4;\n}\n.mt-rb {\n  ruby-position: over;\n}\n.mt-rb rt::before {\n  all: unset !important;\n  content: attr(data-mt-r) !important;\n}\n.mt-rb rt {\n  display: ruby-text !important;\n  font-size: .58em;\n  font-weight: normal;\n  font-style: normal;\n  letter-spacing: 0;\n  line-height: 1.15;\n  text-align: center;\n  opacity: .8;\n  -webkit-user-select: none;\n  user-select: none;\n}\n.mt-w {\n  border-bottom: 1px dotted currentColor;\n  border-radius: 3px;\n}\n.mt-w-on {\n  background: rgba(128, 128, 128, .35);\n}\n.mt-orig-edit-btn.mt-on {\n  background: rgba(128, 128, 128, .22);\n  box-shadow: inset 0 0 0 1px var(--SmartThemeQuoteColor, currentColor);\n}\n.mt-word {\n  position: fixed;\n  left: 50%;\n  top: calc(100vh - 12px);\n  top: calc(100dvh - max(12px, env(safe-area-inset-bottom)));\n  transform: translate(-50%, -100%);\n  z-index: 99980;\n  box-sizing: border-box;\n  width: calc(100vw - 24px);\n  max-width: 440px;\n  max-height: 45vh;\n  display: flex;\n  flex-direction: column;\n  padding: 12px 14px;\n  font-size: 14px;\n  line-height: 1.5;\n  text-align: left;\n  color: var(--SmartThemeBodyColor, #ddd);\n  --mt-tint: var(--SmartThemeBlurTintColor, #1f1f23);\n  background: linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint));\n  -webkit-backdrop-filter: blur(18px);\n  backdrop-filter: blur(18px);\n  border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5));\n  border-radius: 14px;\n  box-shadow: 0 8px 30px rgba(0, 0, 0, .4);\n}\n.mt-word-head {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n}\n.mt-word-title {\n  flex: 1;\n  min-width: 0;\n  overflow-wrap: anywhere;\n  font-size: 20px;\n  font-weight: 600;\n  line-height: 1.3;\n}\n.mt-word-title small {\n  margin-left: 8px;\n  font-size: 14px;\n  font-weight: 400;\n  opacity: .75;\n}\n.mt-word-x {\n  flex: none;\n  width: 32px;\n  height: 32px;\n  margin: -4px -6px 0 0;\n  padding: 0;\n  font-size: 15px;\n  color: inherit;\n  background: none;\n  border: 0;\n  cursor: pointer;\n  opacity: .7;\n}\n.mt-word-base {\n  font-size: 12px;\n  opacity: .7;\n}\n.mt-word-body {\n  flex: 1 1 auto;\n  min-height: 1.5em;\n  margin: 6px 0 10px;\n  overflow-y: auto;\n  white-space: pre-line;\n  overflow-wrap: anywhere;\n}\n@media (max-height: 480px) {\n  .mt-word {\n    max-height: calc(100vh - 24px);\n  }\n}\n.mt-word.mt-word-tall {\n  height: 75vh;\n  height: 75dvh;\n  max-height: none;\n  max-width: 760px;\n}\n.mt-word-tall .mt-word-body {\n  display: flex;\n  overflow: hidden;\n}\n.mt-word-frame {\n  flex: 1;\n  width: 100%;\n  min-height: 0;\n  border: 0;\n  border-radius: 8px;\n  background: #fff;\n}\n.mt-word-body.mt-dim {\n  opacity: .6;\n}\n.mt-word.mt-pick {\n  max-height: 75vh;\n  max-height: 75dvh;\n}\n@media (max-height: 480px) {\n  .mt-word.mt-pick {\n    max-height: calc(100vh - 24px);\n  }\n}\n.mt-pick-title {\n  flex: 1;\n  font-size: 16px;\n  font-weight: 600;\n}\n.mt-pick-src {\n  flex: none;\n  max-height: min(7.8em, 24vh);\n  margin: 2px 0 8px;\n  overflow-y: auto;\n  font-size: 13px;\n  opacity: .85;\n}\n.mt-pick-list {\n  position: relative;\n  flex: 1 1 auto;\n  min-height: 0;\n  margin: 0 -14px;\n  padding: 8px 10px;\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  border: solid rgba(128, 128, 128, .3);\n  border-width: 1px 0;\n}\n.mt-pick-row {\n  display: flex;\n  align-items: flex-start;\n  gap: 9px;\n  box-sizing: border-box;\n  width: 100%;\n  margin: 0;\n  padding: 8px 10px;\n  font: inherit;\n  text-align: left;\n  color: inherit;\n  background: none;\n  border: 1px dashed transparent;\n  border-radius: 8px;\n  cursor: pointer;\n}\n.mt-pick-row[aria-checked="true"] {\n  background: rgba(128, 128, 128, .12);\n  border-color: var(--SmartThemeQuoteColor, currentColor);\n}\n.mt-pick-row.mt-join-up {\n  padding-top: 9px;\n  border-top: 0;\n  border-top-left-radius: 0;\n  border-top-right-radius: 0;\n}\n.mt-pick-row.mt-join-down {\n  padding-bottom: 9px;\n  border-bottom: 0;\n  border-bottom-left-radius: 0;\n  border-bottom-right-radius: 0;\n}\n.mt-pick-num {\n  flex: none;\n  min-width: 1.3em;\n  text-align: right;\n  opacity: .6;\n}\n.mt-pick-text {\n  flex: 1;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.mt-pick-foot {\n  flex: none;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding-top: 10px;\n}\n.mt-pick-auto {\n  margin: 0;\n  padding: 6px 0;\n  font: inherit;\n  font-size: 13px;\n  color: inherit;\n  background: none;\n  border: 0;\n  cursor: pointer;\n  opacity: .8;\n}\n.mt-pick-auto[aria-disabled="true"] {\n  opacity: .35;\n  cursor: default;\n}\n.mt-word-label {\n  display: inline-block;\n  margin-right: 8px;\n  font-size: 12px;\n  opacity: .7;\n}\n.mt-word-acts {\n  flex: none;\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n.mt-word-btn {\n  padding: 5px 11px;\n  font: inherit;\n  font-size: 13px;\n  color: inherit;\n  text-decoration: none;\n  background: rgba(128, 128, 128, .18);\n  border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5));\n  border-radius: 8px;\n  cursor: pointer;\n}\n.mt-word > .mt-word-acts {\n  align-items: center;\n  gap: 0;\n  margin: 0 -14px -12px;\n  padding: 4px 6px;\n  border-top: 1px solid rgba(128, 128, 128, .3);\n}\n.mt-word-acts .mt-word-btn {\n  padding: 7px 8px;\n  white-space: nowrap;\n  background: none;\n  border: 0;\n}\n.mt-word-gap {\n  flex: 1;\n}\n.mt-word-tabs {\n  flex: none;\n  margin: 8px 0 4px;\n}\n.mt-word-tabs .mt-set-seg-btn {\n  padding: 5px 0;\n}\n.mt-prof-open.mt-set-input {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  height: auto;\n  text-align: left;\n  line-height: 1.4;\n  cursor: pointer;\n}\n.mt-prof-open::after {\n  content: "▾";\n  flex: none;\n  opacity: .7;\n}\n.mt-prof-name {\n  flex: 1;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.mt-prof-name small {\n  display: block;\n  font-size: 12px;\n  font-weight: 400;\n  opacity: .65;\n}\n.mt-prof-wrap {\n  position: absolute;\n  top: 0;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  z-index: 2;\n  display: flex;\n  padding: 12px;\n  background: rgba(0, 0, 0, .3);\n}\n.mt-prof {\n  display: flex;\n  flex-direction: column;\n  box-sizing: border-box;\n  width: 100%;\n  max-width: 400px;\n  max-height: min(560px, 80%);\n  margin: auto;\n  padding: 14px 14px 0;\n  overflow: hidden;\n  font-size: 14px;\n  line-height: 1.4;\n  color: var(--SmartThemeBodyColor, #ddd);\n  --mt-tint: var(--SmartThemeBlurTintColor, #1f1f23);\n  background: linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint));\n  -webkit-backdrop-filter: blur(18px);\n  backdrop-filter: blur(18px);\n  border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5));\n  border-radius: 14px;\n  box-shadow: 0 8px 30px rgba(0, 0, 0, .4);\n}\n.mt-prof-desc {\n  flex: none;\n  margin-bottom: 10px;\n  font-size: 12px;\n  opacity: .7;\n}\n.mt-prof-list {\n  position: relative;\n  flex: 1 1 auto;\n  min-height: 0;\n  margin: 0 -14px;\n  padding: 7px 8px 9px;\n  overflow-y: auto;\n  overscroll-behavior: contain;\n  border-top: 1px solid rgba(128, 128, 128, .3);\n}\n.mt-prof-row {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  box-sizing: border-box;\n  width: 100%;\n  margin: 0;\n  padding: 8px 11px;\n  font: inherit;\n  text-align: left;\n  color: inherit;\n  background: none;\n  border: 1px solid transparent;\n  border-radius: 9px;\n  cursor: pointer;\n}\n.mt-prof-row[aria-checked="true"] {\n  font-weight: 600;\n  background: rgba(128, 128, 128, .17);\n  border-color: var(--SmartThemeQuoteColor, currentColor);\n}\n.mt-prof-row[aria-checked="true"]::after {\n  content: "✓";\n  flex: none;\n}\n.mt-set-readstat {\n  font-size: 12px;\n  opacity: .85;\n}\n.mt-set-readstat > div {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-height: 24px;\n}\n.mt-orig-toggle {\n  position: absolute;\n  top: 6px;\n  right: 8px;\n  z-index: 30;\n  width: 21px;\n  height: 21px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 12px;\n  line-height: 1;\n  cursor: pointer;\n  user-select: none;\n  -webkit-tap-highlight-color: transparent;\n  color: var(--SmartThemeBodyColor, inherit);\n  background: var(\n    --SmartThemeBlurTintColor,\n    rgba(128, 128, 128, .2)\n  );\n  border: 1px solid var(\n    --SmartThemeBorderColor,\n    rgba(128, 128, 128, .5)\n  );\n  border-radius: 5px;\n  opacity: .9;\n}\n.mt-orig-toggle.mt-on {\n  opacity: .9;\n}\n.mt-orig-toggle:not(.mt-on) {\n  opacity: .85;\n}\n.mt-orig-toggle:not(.mt-on)::before {\n  opacity: .28;\n}\n.mt-orig-toggle:not(.mt-on)::after {\n  content: '';\n  position: absolute;\n  width: 78%;\n  height: 1.5px;\n  border-radius: 1px;\n  background: currentColor;\n  opacity: .6;\n  transform: rotate(-45deg);\n}\n.mt-set-overlay {\n  position: fixed;\n  top: 0;\n  left: 0;\n  right: 0;\n  bottom: 0;\n  width: 100vw;\n  height: 100vh;\n  height: 100dvh;\n  z-index: 99990;\n  display: flex;\n  overflow-y: auto;\n  -webkit-overflow-scrolling: touch;\n  padding: 12px;\n  box-sizing: border-box;\n  background: rgba(0, 0, 0, .5);\n}\ndialog.mt-set-overlay {\n  border: 0;\n  margin: 0;\n  max-width: none;\n  max-height: none;\n  width: 100%;\n  height: 100%;\n  color: inherit;\n  background: transparent;\n  -webkit-backdrop-filter: none;\n  backdrop-filter: none;\n}\ndialog.mt-set-overlay::backdrop {\n  background: rgba(0, 0, 0, .5);\n}\n.mt-set-dialog {\n  width: 100%;\n  max-width: 440px;\n  margin: auto;\n  height: min(670px, calc(100vh - 24px));\n  height: min(670px, calc(100dvh - 24px));\n  display: flex;\n  flex-direction: column;\n  box-sizing: border-box;\n  overflow: hidden;\n  font-size: 14px;\n  line-height: 1.45;\n  color: var(--SmartThemeBodyColor, #ddd);\n  --mt-tint: var(--SmartThemeBlurTintColor, #1f1f23);\n  background: linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), var(--mt-tint);\n  border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5));\n  border-radius: 14px;\n  box-shadow: 0 8px 30px var(--SmartThemeShadowColor, rgba(0, 0, 0, .5));\n  -webkit-tap-highlight-color: transparent;\n}\n.mt-set-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 10px 12px 8px 16px;\n}\n.mt-set-title {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 15px;\n  font-weight: 600;\n}\n.mt-set-x {\n  width: 30px;\n  height: 30px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  border-radius: 8px;\n  cursor: pointer;\n  opacity: .75;\n}\n.mt-set-x:hover {\n  opacity: 1;\n  background: rgba(128, 128, 128, .2);\n}\n.mt-set-body::-webkit-scrollbar {\n  width: 4px;\n}\n.mt-set-body::-webkit-scrollbar-thumb {\n  background: rgba(128, 128, 128, .5);\n  border-radius: 4px;\n}\n.mt-set-head,\n.mt-set-foot {\n  flex: none;\n}\n.mt-set-body {\n  flex: 1 1 auto;\n  min-height: 0;\n  scrollbar-gutter: stable;\n  overscroll-behavior: contain;\n  display: flex;\n  flex-direction: column;\n  padding: 6px 12px 10px 16px;\n  scrollbar-width: auto;\n  overflow-y: auto;\n  -webkit-overflow-scrolling: touch;\n}\n.mt-set-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 10px 0;\n  margin: 0;\n  cursor: pointer;\n}\n.mt-set-text {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n.mt-set-name {\n  font-weight: 600;\n}\n.mt-set-desc {\n  font-size: 12px;\n  opacity: .7;\n}\n.mt-set-input {\n  width: 100%;\n  box-sizing: border-box;\n  margin: 0;\n  padding: 9px 10px;\n  font: inherit;\n  font-size: 16px;\n  color: inherit;\n  background: rgba(128, 128, 128, .15);\n  background: color-mix(in srgb, currentColor 8%, transparent);\n  border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5));\n  border-radius: 8px;\n  outline: none;\n}\n.mt-set-input:focus {\n  border-color: var(--SmartThemeQuoteColor, currentColor);\n}\n.mt-set-chips {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  min-height: 22px;\n}\n.mt-set-chip {\n  padding: 1px 9px;\n  font-size: 12px;\n  border-radius: 999px;\n  border: 1px solid var(--SmartThemeQuoteColor, currentColor);\n}\n.mt-set-empty {\n  font-size: 12px;\n  opacity: .55;\n}\n.mt-set-overlay input.mt-set-switch {\n  position: absolute !important;\n  width: 1px !important;\n  height: 1px !important;\n  min-width: 0 !important;\n  margin: 0 !important;\n  opacity: 0 !important;\n  pointer-events: none !important;\n}\n.mt-set-row {\n  position: relative;\n}\n.mt-set-track {\n  flex: none;\n  position: relative;\n  box-sizing: border-box;\n  width: 42px;\n  height: 24px;\n  border-radius: 999px;\n  background: rgba(128, 128, 128, .4);\n  transition: background .15s;\n}\n.mt-set-track::after {\n  content: '';\n  position: absolute;\n  top: 3px;\n  left: 3px;\n  width: 18px;\n  height: 18px;\n  border-radius: 50%;\n  background: #fff;\n  box-shadow: 0 0 0 1px rgba(0, 0, 0, .15), 0 1px 3px rgba(0, 0, 0, .35);\n  transition: transform .15s;\n}\n.mt-set-overlay input.mt-set-switch:checked + .mt-set-track {\n  background: var(--SmartThemeQuoteColor, #6a9fff);\n}\n.mt-set-overlay input.mt-set-switch:checked + .mt-set-track::after {\n  transform: translateX(18px);\n}\n.mt-set-overlay input.mt-set-switch:focus-visible + .mt-set-track {\n  outline: 2px solid currentColor;\n  outline-offset: 2px;\n}\n.mt-set-foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 10px 14px;\n  border-top: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .4));\n}\n.mt-set-btn {\n  padding: 7px 18px;\n  border-radius: 8px;\n  cursor: pointer;\n  user-select: none;\n  background: rgba(128, 128, 128, .18);\n  border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5));\n}\n.mt-set-btn:hover {\n  background: rgba(128, 128, 128, .3);\n}\n.mt-orig-edit {\n  margin-top: 8px;\n  padding-top: 4px;\n  border-top: 1px solid rgba(128, 128, 128, .3);\n  font-size: .85em;\n  line-height: 1.4;\n  cursor: default;\n}\n.mt-orig-edit [hidden] {\n  display: none !important;\n}\n.mt-orig-bar {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n}\n.mt-orig-bar {\n  flex-wrap: wrap;\n  margin: 0 -8px;\n}\n.mt-orig-none {\n  opacity: .6;\n}\n@media (pointer: coarse) {\n  .mt-orig-view.mt-hold:not(.mt-selecting),\n  .mt-orig-view.mt-hold:not(.mt-selecting) * {\n    -webkit-user-select: none !important;\n    user-select: none !important;\n    -webkit-touch-callout: none !important;\n  }\n}\n.mt-orig-view.mt-selecting {\n  -webkit-user-select: text !important;\n  user-select: text !important;\n}\n.mt-orig-edit {\n  -webkit-user-select: none;\n  user-select: none;\n}\n.mt-orig-sub {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px;\n  padding: 4px 0 2px;\n}\n.mt-orig-note {\n  margin-right: auto;\n  opacity: .7;\n}\n.mt-orig-sub .mt-orig-edit-btn {\n  padding: 4px 12px;\n  background: rgba(128, 128, 128, .18);\n}\n.mt-orig-hint {\n  padding: 2px 0;\n  opacity: .65;\n}\n.mt-orig-edit-btn {\n  flex: none;\n  min-height: 32px;\n  margin: 0;\n  padding: 4px 8px;\n  font: inherit;\n  color: inherit;\n  white-space: nowrap;\n  cursor: pointer;\n  background: none;\n  border: 0;\n  border-radius: 7px;\n}\n.mt-orig-edit-btn[data-act="done"] {\n  margin-left: auto;\n}\n.mt-orig-edit-btn.mt-fail {\n  color: #e07070;\n}\n.mt-orig-edit-btn:active {\n  background: rgba(128, 128, 128, .35);\n}\n.mt-set-val {\n  margin-left: 6px;\n  font-size: 12px;\n  font-weight: 400;\n  opacity: .75;\n}\n.mt-set-overlay input[type="range"].mt-set-range {\n  -webkit-appearance: none !important;\n  appearance: none !important;\n  width: 100%;\n  height: 28px !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  background: none !important;\n  border: 0 !important;\n  box-shadow: none !important;\n  filter: none !important;\n  cursor: pointer;\n}\n.mt-set-overlay input.mt-set-range::-webkit-slider-runnable-track {\n  height: 4px !important;\n  background: rgba(128, 128, 128, .28) !important;\n  border: 0 !important;\n  border-radius: 2px !important;\n  box-shadow: none !important;\n}\n.mt-set-overlay input.mt-set-range::-moz-range-track {\n  height: 4px;\n  background: rgba(128, 128, 128, .28);\n  border-radius: 2px;\n}\n.mt-set-overlay input.mt-set-range::-webkit-slider-thumb {\n  -webkit-appearance: none !important;\n  appearance: none !important;\n  box-sizing: border-box !important;\n  position: relative !important;\n  top: 0 !important;\n  width: 14px !important;\n  height: 14px !important;\n  margin: -5px 0 0 !important;\n  background: #fff !important;\n  border: 1px solid #8c8c8c !important;\n  border-radius: 3.5px !important;\n  box-shadow: none !important;\n  clip-path: none !important;\n  rotate: none !important;\n  scale: none !important;\n  translate: none !important;\n  transform: rotate(45deg) !important;\n}\n.mt-set-overlay input.mt-set-range::-moz-range-thumb {\n  box-sizing: border-box;\n  width: 14px;\n  height: 14px;\n  background: #fff;\n  border: 1px solid #8c8c8c;\n  border-radius: 3.5px;\n  transform: rotate(45deg);\n}\n.mt-set-overlay input.mt-set-range:focus-visible {\n  outline: 2px solid var(--SmartThemeQuoteColor, currentColor);\n  outline-offset: 0;\n  border-radius: 6px;\n}\n.mt-set-scale {\n  display: flex;\n  justify-content: space-between;\n  font-size: 12px;\n  opacity: .6;\n}\nselect.mt-set-input option {\n  color: #000;\n  background: #fff;\n}\n.mt-set-nav {\n  flex: none;\n  padding: 0 14px 12px;\n  border-bottom: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .4));\n}\n.mt-set-pin {\n  flex: none;\n  padding: 12px 16px 6px;\n}\n.mt-set-overlay [hidden] {\n  display: none !important;\n}\n.mt-set-page {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n.mt-set-page .mt-set-row {\n  padding: 8px 0;\n}\n.mt-set-field {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 8px 0;\n}\n.mt-set-lines {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  padding-top: 8px;\n}\n.mt-set-line {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-height: 38px;\n  margin: 0;\n}\n.mt-set-line > span:first-child {\n  flex: none;\n  min-width: 5.4em;\n  font-weight: 600;\n}\n.mt-set-line > .mt-set-range {\n  flex: 1;\n  min-width: 0;\n}\n.mt-set-line > .mt-set-val {\n  flex: none;\n  width: 3em;\n  margin: 0;\n  text-align: right;\n}\n.mt-set-line > .mt-set-color {\n  flex: 1;\n  min-width: 0;\n  justify-content: flex-end;\n}\n@media (max-height: 480px) {\n  .mt-set-pin {\n    padding: 6px 16px 0;\n  }\n  .mt-set-preview-src {\n    display: none;\n  }\n}\n.mt-set-name-row {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n}\n.mt-set-label {\n  font-size: 12px;\n  opacity: .75;\n}\n.mt-set-seg {\n  display: flex;\n  gap: 3px;\n  padding: 3px;\n  border-radius: 9px;\n  background: rgba(128, 128, 128, .15);\n}\n.mt-set-seg-btn {\n  flex: 1;\n  min-width: 0;\n  padding: 6px 0;\n  font: inherit;\n  font-size: 13px;\n  color: inherit;\n  background: transparent;\n  border: 0;\n  border-radius: 7px;\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n}\n.mt-set-seg-btn.mt-on {\n  font-weight: 600;\n  background: var(--SmartThemeBlurTintColor, #1f1f23);\n  box-shadow: inset 0 0 0 1px var(--SmartThemeQuoteColor, currentColor);\n}\n.mt-set-sub {\n  margin-top: 4px;\n}\n.mt-set-sub .mt-set-row {\n  padding: 5px 0;\n}\n.mt-set-preview-wrap {\n  padding: 8px 10px;\n  border-radius: 8px;\n  background: rgba(128, 128, 128, .1);\n}\n.mt-set-preview-src {\n  font-style: italic;\n}\n.mt-set-preview {\n  margin: 4px 0 2px;\n  --mt-bg-base: var(--SmartThemeQuoteColor, #888);\n  background: rgba(128, 128, 128, calc(var(--mt-bg-alpha, 0) * .5));\n  background: color-mix(in srgb, var(--mt-bg-custom, var(--mt-bg-base, #888)) calc(var(--mt-bg-alpha, 0) * 100%), transparent);\n  padding: 5px 10px;\n  border-left: 2px solid var(--SmartThemeQuoteColor, #888);\n  border-radius: 0 8px 8px 0;\n  box-shadow: 2px 2px 4px -2px var(--SmartThemeShadowColor, rgba(0, 0, 0, .35));\n  opacity: var(--mt-orig-opacity, .92);\n  font-size: calc(var(--mt-orig-scale, .92) * 1em);\n  font-style: normal;\n}\n.mt-set-skins {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 6px;\n}\n.mt-set-skin-btn {\n  display: flex;\n  flex-direction: column;\n  align-items: stretch;\n  gap: 6px;\n  min-width: 0;\n  padding: 9px 8px 6px;\n  font: inherit;\n  font-size: 12.5px;\n  text-align: center;\n  color: inherit;\n  background: none;\n  border: 1px solid rgba(128, 128, 128, .35);\n  border-radius: 10px;\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n}\n.mt-set-mini {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  gap: 4px;\n  box-sizing: border-box;\n  height: 25px;\n  margin: 0 6px;\n  padding: 0 7px;\n  --mt-line: var(--SmartThemeQuoteColor, currentColor);\n}\n.mt-set-mini::before,\n.mt-set-mini::after {\n  content: "";\n  height: 3px;\n  border-radius: 2px;\n  background: rgba(128, 128, 128, .65);\n}\n.mt-set-mini::after {\n  width: 65%;\n}\n.mt-set-mini[data-k="line"] {\n  border-left: 2px solid var(--mt-line);\n}\n.mt-set-mini[data-k="bubble"] {\n  background: rgba(128, 128, 128, .25);\n  border-radius: 8px;\n}\n.mt-set-mini[data-k="card"] {\n  border: 1px solid rgba(128, 128, 128, .55);\n  border-radius: 6px;\n}\n.mt-set-mini[data-k="tint"] {\n  background: rgba(128, 128, 128, .2);\n  border-left: 3px solid var(--mt-line);\n  border-radius: 3px;\n}\n.mt-set-mini[data-k="note"] {\n  border: 1px dashed var(--mt-line);\n  border-radius: 5px;\n}\n.mt-set-mini[data-k="minimal"] {\n  padding-left: 14px;\n  background: linear-gradient(rgba(128, 128, 128, .8), rgba(128, 128, 128, .8)) 3px 5px / 1px 8px no-repeat, linear-gradient(rgba(128, 128, 128, .8), rgba(128, 128, 128, .8)) 3px 12px / 7px 1px no-repeat;\n}\n.mt-set-skin-btn.mt-on {\n  font-weight: 600;\n  background: rgba(128, 128, 128, .15);\n  border-color: var(--SmartThemeQuoteColor, currentColor);\n  box-shadow: inset 0 0 0 1px var(--SmartThemeQuoteColor, currentColor);\n}\n.mt-set-preview {\n  margin-top: 10px;\n}\n.mt-set-color {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n.mt-set-hex.mt-set-input {\n  flex: 0 1 104px;\n  min-width: 0;\n  padding: 3px 8px;\n  font-family: ui-monospace, Menlo, Consolas, monospace;\n  text-transform: lowercase;\n}\n.mt-set-hex.mt-bad {\n  border-color: #d05555;\n}\n.mt-set-recent {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  margin-top: 2px;\n}\n.mt-set-swatches {\n  display: flex;\n  flex: 1;\n  flex-wrap: wrap;\n  gap: 6px;\n  min-width: 0;\n}\n.mt-set-swatch {\n  width: 24px;\n  height: 24px;\n  padding: 0;\n  border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5));\n  border-radius: 50%;\n  cursor: pointer;\n  -webkit-tap-highlight-color: transparent;\n}\n.mt-set-swatch.mt-on {\n  box-shadow: 0 0 0 2px var(--SmartThemeBlurTintColor, #1f1f23), 0 0 0 4px var(--SmartThemeQuoteColor, currentColor);\n}\n.mt-set-reset-row {\n  display: flex;\n  justify-content: flex-end;\n  padding: 6px 0 2px;\n}\n.mt-set-reset.mt-done {\n  opacity: 1;\n  font-weight: 600;\n}\n.mt-set-reset.mt-armed {\n  color: #e06060;\n  font-weight: 600;\n  opacity: 1;\n}\n.mt-set-linkbtn {\n  flex: none;\n  padding: 2px 4px;\n  font: inherit;\n  font-size: 12px;\n  color: inherit;\n  opacity: .6;\n  background: none;\n  border: 0;\n  cursor: pointer;\n}\n.mt-set-auto {\n  flex: none;\n  padding: 5px 12px;\n  background: rgba(128, 128, 128, .15);\n}\n.mt-set-colorin {\n  width: 40px;\n  height: 30px;\n  padding: 0;\n  border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5));\n  border-radius: 8px;\n  background: none;\n  cursor: pointer;\n}\n.mt-set-colorin::-webkit-color-swatch-wrapper {\n  padding: 3px;\n}\n.mt-set-colorin::-webkit-color-swatch {\n  border: 0;\n  border-radius: 5px;\n}\n.mt-set-colorin::-moz-color-swatch {\n  border: 0;\n  border-radius: 5px;\n}\n.mt-set-name-row.mt-mine-head {\n  min-height: 24px;\n  margin-top: 6px;\n}\n.mt-set-skin-btn.mt-new {\n  align-items: center;\n  justify-content: center;\n  gap: 0;\n  border-style: dashed;\n  opacity: .75;\n}\n.mt-set-skin-btn.mt-new b {\n  font-size: 19px;\n  font-weight: 400;\n  line-height: 1.15;\n}\n.mt-set-skin-btn .mt-my-name {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.mt-set-dialog.mt-glass {\n  -webkit-backdrop-filter: blur(14px);\n  backdrop-filter: blur(14px);\n}\n.mt-my-wrap {\n  display: block;\n  box-sizing: border-box;\n  height: 30px;\n  margin: -5px 2px 0;\n  padding: 5px 4px 0;\n  overflow: hidden;\n  contain: paint;\n  pointer-events: none;\n}\n.mt-set-preview-wrap {\n  max-height: 32vh;\n  overflow: hidden;\n  contain: paint;\n  pointer-events: none;\n}\n.mt-my-scale {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  width: 200%;\n  height: 50px;\n  transform: scale(.5);\n  transform-origin: 0 0;\n}\n.mt-my-mini {\n  --mt-bg-base: var(--SmartThemeQuoteColor, #888);\n  background: rgba(128, 128, 128, calc(var(--mt-bg-alpha, 0) * .5));\n  background: color-mix(in srgb, var(--mt-bg-custom, var(--mt-bg-base, #888)) calc(var(--mt-bg-alpha, 0) * 100%), transparent);\n  display: block;\n  box-sizing: border-box;\n  text-align: left;\n  opacity: var(--mt-orig-opacity, 1);\n}\n.mt-my-mini > span {\n  display: block;\n  height: 6px;\n  margin: 5px 0;\n  border-radius: 3px;\n  background: currentColor;\n  opacity: .5;\n}\n.mt-my-mini > span + span {\n  width: 65%;\n}\n.mt-set-dialog > .mt-ed {\n  display: none;\n}\n.mt-set-dialog.mt-editing > :not(.mt-ed) {\n  display: none !important;\n}\n.mt-set-dialog.mt-editing > .mt-ed {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  min-height: 0;\n}\n.mt-ed-back {\n  flex: none;\n  width: 32px;\n  height: 32px;\n  margin: -2px -4px -2px -8px;\n  padding: 0;\n  font: inherit;\n  font-size: 20px;\n  line-height: 1;\n  color: inherit;\n  background: none;\n  border: 0;\n  cursor: pointer;\n}\n.mt-ed-top {\n  flex: none;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 0 14px 12px;\n  border-bottom: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .4));\n}\n.mt-ed-page {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n.mt-ed .mt-set-line > .mt-set-input:not(.mt-set-hex) {\n  flex: 1;\n  min-width: 0;\n  padding: 5px 10px;\n}\n.mt-ed .mt-set-seg.mt-ed-edge {\n  margin: 4px 0;\n}\n.mt-ed-small {\n  flex: none;\n  margin: 0;\n  padding: 6px 13px;\n  font: inherit;\n  font-size: 13px;\n  color: inherit;\n  background: rgba(128, 128, 128, .18);\n  border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5));\n  border-radius: 8px;\n  cursor: pointer;\n}\n@media (max-width: 380px) {\n  .mt-ed .mt-set-color > .mt-ed-small {\n    padding: 6px 8px;\n    font-size: 12.5px;\n  }\n}\n.mt-ed-pic {\n  margin: 4px 0 6px;\n  padding: 10px 11px 4px;\n  background: rgba(128, 128, 128, .1);\n  border-radius: 11px;\n}\n.mt-ed-pic > .mt-set-desc {\n  margin-top: 6px;\n  text-align: center;\n}\n.mt-ed-pad {\n  position: relative;\n  height: 168px;\n  overflow: hidden;\n  border-radius: 9px;\n  background: rgba(128, 128, 128, .25);\n  cursor: grab;\n  touch-action: none;\n  -webkit-user-select: none;\n  user-select: none;\n  -webkit-touch-callout: none;\n}\n.mt-ed-pad.mt-grab {\n  cursor: grabbing;\n}\n.mt-ed-pad img {\n  position: absolute;\n  display: block;\n  max-width: none;\n  max-height: none;\n  height: auto;\n  margin: 0;\n  border: 0;\n  border-radius: 0;\n  pointer-events: none;\n}\n.mt-ed-pad > img {\n  opacity: .35;\n}\n.mt-ed-frame {\n  position: absolute;\n  overflow: hidden;\n  pointer-events: none;\n}\n.mt-ed-frame::after {\n  content: "";\n  position: absolute;\n  inset: 0;\n  border: 1.5px solid #fff;\n  border-radius: inherit;\n  box-shadow: inset 0 0 0 1px rgba(0, 0, 0, .45);\n}\n.mt-ed-step {\n  display: flex;\n  gap: 10px;\n  padding: 6px 0 8px;\n}\n.mt-ed-step > b {\n  flex: none;\n  width: 21px;\n  height: 21px;\n  font-size: 12px;\n  line-height: 21px;\n  text-align: center;\n  border-radius: 50%;\n  background: rgba(128, 128, 128, .3);\n}\n.mt-ed-step > div {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n}\ntextarea.mt-set-input.mt-ed-css {\n  height: 132px;\n  min-height: 90px;\n  max-height: none;\n  padding: 8px 10px;\n  font-family: ui-monospace, Menlo, Consolas, monospace;\n  line-height: 1.45;\n  resize: vertical;\n}\n.mt-ed-note {\n  flex: none;\n  padding: 8px 16px;\n  font-size: 13px;\n  background: rgba(128, 128, 128, .15);\n}\n.mt-ed .mt-set-line.mt-ed-share {\n  margin-top: 4px;\n  padding-top: 8px;\n  border-top: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .4));\n}\n.mt-ed-step span, .mt-new span {\n  word-break: keep-all;\n}\n@media (max-width: 350px) {\n  .mt-ed .mt-set-color {\n    gap: 5px;\n  }\n  .mt-ed .mt-set-auto {\n    padding: 5px 8px;\n  }\n  .mt-ed .mt-set-colorin {\n    width: 34px;\n  }\n}\n@media (max-height: 480px) {\n  .mt-ed-top {\n    gap: 6px;\n    padding-bottom: 6px;\n  }\n}\n.mt-set-preview.mt-follow {\n  font-style: italic;\n}\n.mt-set-sub {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 4px 0 0 10px;\n  border-left: 2px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .4));\n}\n.mt-set-sub .mt-set-row {\n  padding: 4px 0;\n}`;
 // The whole box is faded by the text opacity, so the background alpha is divided by it
 // to land on the chosen background opacity (it can't exceed the text opacity).
 function bgAlpha(textOp, bgOp) {
  const tOp = Math.max(1, Number(textOp) || 100);
  return Math.min(1, Math.max(0, Number(bgOp) || 0) / tOp).toFixed(3);
 }
 const presetCss = Object.keys(viewSkins).filter(k => !viewSkins[k].my).map(k => skinCss(`.mt-set-preview[data-skin="${k}"]`, k)).join("");
 function viewVarsCss() {
  const custom = viewStyle.bgColor ? `\n  --mt-bg-custom: ${viewStyle.bgColor};\n  --mt-veil-custom: ${hexRgb(viewStyle.bgColor)};` : "";
  return `\n.mt-orig-view {\n  --mt-orig-scale: ${viewStyle.scale / 100};\n  --mt-orig-opacity: ${viewStyle.opacity / 100};\n  --mt-bg-alpha: ${bgAlpha(viewStyle.opacity, viewStyle.bgOpacity)};${custom}\n}`;
 }
 // The big sheet never changes. The design and its values sit in small sheets of their own,
 // so moving a slider doesn't make the browser look at the whole page again.
 const skinEl = t.createElement("style");
 skinEl.id = n.styleId + "-skin";
 const varsEl = t.createElement("style");
 varsEl.id = n.styleId + "-vars";
 const setCss = (el, css) => {
  if (el && el.textContent !== css) el.textContent = css;
 };
 function applyViewStyleVars() {
  const skin = skinCss(".mt-orig-view", viewStyle.skin);
  const vars = viewVarsCss();
  setCss(skinEl, skin);
  setCss(varsEl, vars);
  Ue.forEach(r => {
   try {
    setCss(r.skinEl, forCard(skin));
    setCss(r.varsEl, forCard(vars));
   } catch {}
  });
 }
 const answerCss = `
.mt-word-body > .mt-dim { opacity: .7; }
.mt-ans-main { margin: 2px 0 8px; padding-bottom: 7px; border-bottom: 1px solid rgba(128, 128, 128, .25); font-size: 18px; font-weight: 700; line-height: 1.35; }
.mt-ans-row { display: flex; align-items: baseline; }
.mt-ans-row .mt-word-label { flex: none; width: 4.4em; margin-right: 6px; white-space: nowrap; }
.mt-ans-text { flex: 1; min-width: 0; }
.mt-ans-dim { font-size: .93em; opacity: .65; }
.mt-word-btn.mt-word-again { display: block; margin: 10px 0 2px; padding: 7px 14px; border: 1px solid rgba(128, 128, 128, .5); border-radius: 8px; background: rgba(128, 128, 128, .14); }
.mt-word-redo { flex: none; margin: 0; padding: 4px 10px; font: inherit; font-size: 12px; line-height: 1.5; white-space: nowrap; color: inherit; border: 1px solid rgba(128, 128, 128, .5); border-radius: 8px; background: rgba(128, 128, 128, .14); cursor: pointer; }
.mt-word-redo[hidden] { display: none; }
.mt-word-redo:disabled { opacity: .4; cursor: default; }
`;
 const updateCss = "\n.mt-dot-mark { position: absolute; top: -3px; right: -3px; box-sizing: border-box; width: 10px; height: 10px; border: 2px solid var(--SmartThemeBlurTintColor, #222); border-radius: 50%; background: #e0452f; }\n.mt-set-seg-btn.mt-dot { position: relative; }\n#mt-orig-menu-item .mt-dot-mark { position: static; flex: none; width: 7px; height: 7px; margin-left: 6px; border: 0; }\n.mt-set-seg-btn.mt-dot::after { content: \"\"; position: absolute; border-radius: 50%; background: #e0452f; top: 4px; right: 7px; width: 7px; height: 7px; border: 0; }\n.mt-up { position: fixed; left: 50%; transform: translate(-50%, -100%); z-index: 99970; box-sizing: border-box; width: calc(100vw - 24px); max-width: 440px; padding: 14px 14px 10px; font-size: 14px; line-height: 1.5; text-align: left; color: var(--SmartThemeBodyColor, #ddd); --mt-tint: var(--SmartThemeBlurTintColor, #1f1f23); background: linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)), linear-gradient(var(--mt-tint), var(--mt-tint)); -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); border: 1px solid var(--SmartThemeBorderColor, rgba(128, 128, 128, .5)); border-radius: 14px; box-shadow: 0 8px 30px rgba(0, 0, 0, .3); }\n.mt-up [hidden], .mt-up-links [hidden] { display: none !important; }\n.mt-up-head { display: flex; align-items: center; gap: 10px; }\n.mt-up-head .mt-word-x { align-self: flex-start; }\n.mt-up-icon { flex: none; display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 10px; color: var(--SmartThemeQuoteColor, currentColor); background: rgba(128, 128, 128, .16); }\n.mt-up-text { flex: 1; min-width: 0; }\n.mt-up-title { font-size: 15px; font-weight: 600; overflow-wrap: anywhere; }\n.mt-up-sub { font-size: 12.5px; opacity: .7; }\n.mt-up-acts { display: flex; align-items: center; gap: 6px; margin-top: 10px; }\n.mt-up-acts:empty { margin-top: 4px; }\n.mt-up-btn, .mt-up-go { flex: none; min-height: 34px; margin: 0; padding: 6px 12px; font: inherit; font-size: 13.5px; color: inherit; white-space: nowrap; background: none; border: 0; border-radius: 9px; cursor: pointer; }\n.mt-up-go { transition: none !important; }\n.mt-up-btn { opacity: .85; }\n.mt-up-btn[aria-expanded] { padding-left: 2px; }\n.mt-up .mt-up-go, .mt-up-new .mt-up-go { padding: 6px 16px; font-weight: 600; text-shadow: none; background: var(--SmartThemeQuoteColor, #888); }\n.mt-up-notes { max-height: 30vh; margin-top: 10px; padding: 9px 12px; overflow-y: auto; font-size: 13px; background: rgba(128, 128, 128, .12); border-radius: 10px; }\n.mt-up-notes ul { margin: 0; padding: 0 0 0 18px; }\n.mt-up-notes li { margin: 2px 0; }\n.mt-up-notes b { display: block; margin-top: 4px; }\n.mt-up-now { display: flex; align-items: center; gap: 10px; margin-top: 8px; padding: 10px 12px; background: rgba(128, 128, 128, .1); border: 1px solid transparent; border-radius: 12px; }\n.mt-up-now.mt-up-new { border-color: var(--SmartThemeQuoteColor, currentColor); }\n.mt-up-now:not(.mt-up-new) .mt-up-go { background: rgba(128, 128, 128, .18); }\n.mt-up-now .mt-up-title { font-size: 14px; }\n.mt-up-links { display: flex; gap: 14px; margin-top: 4px; }\n";
 Nt.textContent = baseCss + presetCss + answerCss + updateCss;
 applyViewStyleVars();
 [ Nt, skinEl, varsEl ].forEach(el => {
  t.getElementById(el.id)?.remove();
  t.head.appendChild(el);
 });
 const $t = t.querySelector(n.hostSelector) || t.querySelector(n.chatSelector)?.parentElement;
 let Ot = null;
 const Bt = t.createElement("div");
 Bt.id = n.toggleId;
 Bt.className = "mt-orig-toggle fa-solid fa-book-open";
 Bt.setAttribute("role", "button");
 Bt.setAttribute("tabindex", "0");
 // ----- updates -----
 let updateInfo = null;
 let updateBusy = "";
 let updateDone = null;
 let updateRun = 0;
 let updateStop = null;
 let updateSure = false;
 let designing = () => false;
 let updateNote = "";
 let updateBox = null;
 let updateSpot = null;
 let updateTimer = 0;
 let updateDead = false;
 let redrawUpdate = () => {};
 const numEnd = v => String(v).slice(-1);
 const withRo = v => v + (/[036]/.test(numEnd(v)) ? "으로" : "로");
 const withI = v => v + (/[2459]/.test(numEnd(v)) ? "가" : "이");
 const notifyOn = () => updateState.read().notify !== false;
 const waiting = () => updateInfo && isNewer(updateInfo.version, boot.current) ? updateInfo : null;
 function cleanInfo(raw) {
  if (!raw || !versionOk(raw.version) || !/^release\/[\w.-]+\.js$/.test(raw.file || "") || !/^sha384-[A-Za-z0-9+/=]{64}$/.test(raw.integrity || "")) return null;
  const notes = (Array.isArray(raw.notes) ? raw.notes : []).filter(nt2 => versionOk(nt2?.version) && Array.isArray(nt2.items)).slice(0, 20).map(nt2 => ({
   version: nt2.version,
   items: nt2.items.slice(0, 12).map(it2 => String(it2).slice(0, 120))
  }));
  return {
   version: raw.version,
   file: raw.file,
   integrity: raw.integrity,
   notes: notes
  };
 }
 // GitHub first, then a mirror of it.
 async function fetchUpdate(path, opts, ms) {
  let last = null;
  for (const base of updateSources) {
   const stop = updateStop = new AbortController;
   const timer = setTimeout(() => stop.abort(), ms);
   try {
    const res = await fetch(base + path, {
     cache: "no-store",
     credentials: "omit",
     referrerPolicy: "no-referrer",
     signal: stop.signal,
     ...opts
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
   } catch (err) {
    last = err;
    if (opts.run && opts.run !== updateRun) break;
   } finally {
    clearTimeout(timer);
   }
  }
  throw last;
 }
 async function checkUpdate(maxAge) {
  const saved = updateState.read();
  updateInfo = cleanInfo(saved.info);
  const age = Date.now() - (Number(saved.checked) || 0);
  updateSure = false;
  if (!updateInfo || age < 0 || age > maxAge) {
   const got = cleanInfo(JSON.parse(await fetchUpdate("release/version.json", {}, 1e4)));
   if (!got) throw new Error("bad version file");
   // The mirror can be hours behind.
   if (!updateInfo || !isNewer(updateInfo.version, got.version)) updateInfo = got;
   updateState.write({
    info: updateInfo,
    checked: Date.now()
   });
  }
  updateSure = true;
  if (!updateDead) showUpdateDots();
  return waiting();
 }
 // The slash of the switched-off icon already uses ::after, so the dot is its own element.
 function markDot(el) {
  if (!el) return;
  const old = el.querySelector(".mt-dot-mark");
  if (!waiting()) old?.remove(); else if (!old) {
   const dot = t.createElement("span");
   dot.className = "mt-dot-mark";
   el.appendChild(dot);
  }
 }
 function showUpdateDots() {
  markDot(Bt);
  markDot(zt);
  redrawUpdate();
 }
 function cancelUpdate() {
  if (!updateBusy) return;
  updateRun++;
  updateBusy = "";
  updateStop?.abort();
  redrawUpdate();
 }
 // Started in the settings and they are still open: they open again after the switch.
 const inSettings = at => at === "settings" && t.getElementById(n.settingsId) ? at : "";
 async function runUpdate(at) {
  let info = waiting();
  if (!info || updateBusy) return;
  const run = ++updateRun;
  const off = () => updateDead || run !== updateRun;
  updateBusy = "받는 중…";
  updateNote = "";
  redrawUpdate();
  const load = () => fetchUpdate(info.file, {
   integrity: info.integrity,
   run: run
  }, 6e4);
  try {
   let code;
   try {
    code = await load();
   } catch (err) {
    if (off()) return;
    // The release may have changed since it was last looked up.
    const old = info;
    info = await checkUpdate(-1);
    if (off()) return;
    if (!info || info.version === old.version && info.integrity === old.integrity) throw err;
    code = await load();
   }
   if (off()) return;
   const prev = boot.current === boot.base ? "base" : boot.current;
   await updateFiles("readwrite", st => {
    const rq = st.getAllKeys();
    rq.onsuccess = () => rq.result.forEach(key => {
     if (key !== info.version && key !== prev) st.delete(key);
    });
    return st.put(code, info.version);
   });
   // Switching closes the settings, so a design that is being made comes first.
   while (!off() && designing()) await new Promise(resolve => e.setTimeout(resolve, 400));
   if (off()) return;
   if (!updateState.write({
    use: info.version,
    prev: prev,
    skip: "",
    trying: null,
    done: {
     kind: "up",
     version: info.version,
     at: inSettings(at)
    }
   })) throw new Error("no storage");
   await boot.start(info.version, code);
  } catch (err) {
   if (off()) return;
   console.warn("[tap-original] update failed", err);
   updateBusy = "";
   updateNote = "받지 못했어요. 잠시 뒤 다시 눌러 주세요";
   redrawUpdate();
  }
 }
 function undoUpdate(at) {
  const {prev: prev} = updateState.read();
  if (!prev || updateBusy) return;
  const to = versionOk(prev) ? prev : "";
  updateState.write({
   use: to,
   prev: "",
   skip: boot.current,
   done: {
    kind: "back",
    version: to || boot.base,
    at: inSettings(at)
   }
  });
  boot.start(to);
 }
 // What changed since the version in use (or in it, when it is the newest).
 function updateNotes() {
  if (!updateInfo) return [];
  const news = updateInfo.notes.filter(nt2 => isNewer(nt2.version, boot.current) && !isNewer(nt2.version, updateInfo.version));
  return news.length ? news : waiting() ? [] : updateInfo.notes.filter(nt2 => nt2.version === boot.current);
 }
 function notesList() {
  const box = t.createElement("div");
  box.className = "mt-up-notes";
  const list = updateNotes();
  list.forEach(nt2 => {
   if (list.length > 1) {
    const name = t.createElement("b");
    name.textContent = nt2.version;
    box.appendChild(name);
   }
   const ul = t.createElement("ul");
   nt2.items.forEach(text => {
    const li = t.createElement("li");
    li.textContent = text;
    ul.appendChild(li);
   });
   box.appendChild(ul);
  });
  return box;
 }
 // Black or white, whichever reads better on the theme's accent colour.
 function inkOn(btn) {
  const paint = t.createElement("canvas");
  paint.width = paint.height = 1;
  const pen = paint.getContext("2d");
  if (!pen) return;
  pen.fillStyle = "#888";
  pen.fillRect(0, 0, 1, 1);
  pen.fillStyle = z(btn).backgroundColor;
  pen.fillRect(0, 0, 1, 1);
  const rgb = pen.getImageData(0, 0, 1, 1).data;
  btn.style.color = rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114 > 165 ? "#1b1b1b" : "#fff";
 }
 function closeNotice() {
  updateBox?.remove();
  updateBox = null;
  updateSpot?.disconnect();
  updateSpot = null;
  e.removeEventListener("resize", placeNotice);
 }
 function placeNotice() {
  if (!updateBox) return;
  const bar = t.querySelector("#form_sheld")?.getBoundingClientRect();
  const low = e.innerHeight - 12;
  const spot = bar && bar.height && bar.top > e.innerHeight * .4 ? Math.min(low, bar.top - 10) : low;
  updateBox.style.top = `${Math.round(Math.max(spot, updateBox.offsetHeight + 6))}px`;
 }
 const doneText = (kind, version) => kind === "fail" ? [ `${withRo(version)} 바꾸지 못했어요`, `쓰던 버전 ${withRo(boot.current)} 계속 쓸 수 있어요` ] : [ `${withRo(version)} ${kind === "back" ? "되돌렸어요" : "업데이트했어요"}`, "설정과 내 디자인은 그대로예요" ];
 function notice(kind, version) {
  closeNotice();
  const el = updateBox = t.createElement("div");
  el.className = "mt-up";
  el.setAttribute("role", "status");
  el.innerHTML = '<div class="mt-up-head"><div class="mt-up-icon" aria-hidden="true"><i class="fa-solid"></i></div><div class="mt-up-text"><div class="mt-up-title"></div><div class="mt-up-sub"></div></div><button type="button" class="mt-word-x" aria-label="닫기">✕</button></div><div class="mt-up-more" hidden></div><div class="mt-up-acts"></div>';
  const part = cls => el.querySelector(cls);
  const acts = part(".mt-up-acts");
  const add = (text, cls, run) => {
   const btn = t.createElement("button");
   btn.type = "button";
   btn.className = cls;
   btn.textContent = text;
   btn.addEventListener("click", () => run(btn));
   acts.appendChild(btn);
   return btn;
  };
  const gap = () => {
   const el2 = t.createElement("span");
   el2.className = "mt-word-gap";
   acts.appendChild(el2);
  };
  const icon = part(".mt-up-icon i");
  let go = null;
  if (kind === "new") {
   const later = () => {
    cancelUpdate();
    updateState.write({
     skip: waiting()?.version || version
    });
    closeNotice();
   };
   icon.classList.add("fa-arrow-down");
   part(".mt-up-title").textContent = `문단 터치 새 버전 ${version}`;
   part(".mt-up-sub").textContent = `지금 쓰는 버전 ${boot.current}`;
   if (updateNotes().length) {
    const more = part(".mt-up-more");
    more.appendChild(notesList());
    add("바뀐 점 ▾", "mt-up-btn", btn => {
     more.hidden = !more.hidden;
     btn.textContent = more.hidden ? "바뀐 점 ▾" : "접기 ▴";
     btn.setAttribute("aria-expanded", String(!more.hidden));
     placeNotice();
    }).setAttribute("aria-expanded", "false");
   }
   gap();
   add("나중에", "mt-up-btn", later);
   go = add("업데이트", "mt-up-go", async btn => {
    if (updateBusy) return;
    part(".mt-up-sub").textContent = `지금 쓰는 버전 ${boot.current}`;
    btn.textContent = "받는 중…";
    await runUpdate();
    if (updateBox !== el) return;
    btn.textContent = "업데이트";
    part(".mt-up-sub").textContent = updateNote;
   });
   part(".mt-word-x").addEventListener("click", later);
  } else {
   const fail = kind === "fail";
   icon.classList.add(fail ? "fa-triangle-exclamation" : kind === "back" ? "fa-rotate-left" : "fa-check");
   [part(".mt-up-title").textContent, part(".mt-up-sub").textContent] = doneText(kind, version);
   if (kind === "up" && updateState.read().prev) {
    gap();
    add("이전 버전으로 되돌리기", "mt-up-btn", () => undoUpdate());
   }
   part(".mt-word-x").addEventListener("click", closeNotice);
   updateTimer = e.setTimeout(closeNotice, 9e3);
  }
  t.body.appendChild(el);
  if (go) inkOn(go);
  placeNotice();
  e.addEventListener("resize", placeNotice);
  // The input box grows while typing.
  const bar = t.querySelector("#form_sheld");
  if (bar && e.ResizeObserver) {
   updateSpot = new e.ResizeObserver(placeNotice);
   updateSpot.observe(bar);
  }
 }
 function startUpdates() {
  const {done: done} = updateState.read();
  if (done) {
   updateState.write({
    done: null
   });
  }
  updateInfo = cleanInfo(updateState.read().info);
  showUpdateDots();
  if (done && versionOk(done.version)) {
   if (done.at === "settings") {
    updateDone = done;
    L(n.settingsOpenKey, JSON.stringify([ "basic" ]));
    _t();
   } else notice(done.kind, done.version);
  }
  // Not while the chat is still being built.
  const look = () => checkUpdate(36e5).then(info => {
   if (info && !updateDead && !updateBox && notifyOn() && !(versionOk(updateState.read().skip) && !isNewer(info.version, updateState.read().skip))) notice("new", info.version);
  }, () => {});
  if (!done) updateTimer = e.setTimeout(look, 2500);
 }
 function stopUpdates() {
  updateDead = true;
  updateStop?.abort();
  e.clearTimeout(updateTimer);
  closeNotice();
 }
 function Dt() {
  Bt.style.display = Me ? "" : "none";
  Bt.classList.toggle("mt-on", ke);
  Bt.setAttribute("aria-pressed", String(ke));
  Bt.title = ke ? "원문 터치 보기: 켜짐 (길게 누르면 설정)" : "원문 터치 보기: 꺼짐 (길게 누르면 설정)";
 }
 function Pt() {
  ke = !ke;
  Te();
  if (!ke) Ce();
  Dt();
 }
 function Rt(e) {
  Me = e;
  Le();
  if (!Me) {
   ke = true;
   Te();
  }
  Dt();
 }
 let Vt = null;
 let qt = 0;
 function Ft() {
  e.clearTimeout(qt);
  if (Vt) {
   t.removeEventListener("keydown", Vt, true);
   Vt = null;
  }
  t.getElementById(n.settingsId)?.remove();
 }
 function _t(done) {
  Ft();
  const o = typeof e.HTMLDialogElement === "function" && typeof e.HTMLDialogElement.prototype.showModal === "function";
  const r = t.createElement(o ? "dialog" : "div");
  r.id = n.settingsId;
  r.className = "mt-set-overlay";
  r.innerHTML = `
<div class="mt-set-dialog" role="dialog" aria-modal="true" aria-label="원문 보기 설정">
  <div class="mt-set-head">
    <div class="mt-set-title">원문 보기 설정</div>
    <div class="mt-set-x" role="button" tabindex="0" aria-label="닫기" data-role="x"><i class="fa-solid fa-xmark"></i></div>
  </div>
  <div class="mt-set-nav"><div class="mt-set-seg" role="group" aria-label="설정 종류" data-role="tabs"><button type="button" class="mt-set-seg-btn" data-tab="basic">기본</button><button type="button" class="mt-set-seg-btn" data-tab="tags">태그</button><button type="button" class="mt-set-seg-btn" data-tab="match">매칭</button><button type="button" class="mt-set-seg-btn" data-tab="read">읽기</button><button type="button" class="mt-set-seg-btn" data-tab="look">모양</button></div></div>
  <div class="mt-set-pin" data-for="look">
    <div class="mt-set-preview-wrap">
      <div class="mt-set-preview-src">창밖으로는 비가 내리고 있었다.</div>
      <div class="mt-set-preview" data-role="preview" data-label="원문">Rain was falling outside the window.</div>
    </div>
  </div>
  <div class="mt-set-body">
    <section class="mt-set-page" data-sec="basic">
      <label class="mt-set-row">
        <span class="mt-set-text">
          <span class="mt-set-name">우측 상단 아이콘</span>
          <span class="mt-set-desc">끄면 아이콘이 숨고 원문 보기는 항상 켜짐</span>
        </span>
        <input type="checkbox" class="mt-set-switch" data-role="icon">
        <span class="mt-set-track" aria-hidden="true"></span>
      </label>
      <div class="mt-set-field">
        <div class="mt-set-name">터치 대상</div>
        <div class="mt-set-seg" role="group" aria-label="터치 대상" data-role="touchseg">
          <button type="button" class="mt-set-seg-btn" data-value="all">전체</button>
          <button type="button" class="mt-set-seg-btn" data-value="dialogue">대사만</button>
          <button type="button" class="mt-set-seg-btn" data-value="narration">지문만</button>
        </div>
        <div class="mt-set-sub" data-role="dlgbox">
          <div class="mt-set-label">대사로 볼 시작 문자</div>
          <input type="text" class="mt-set-input" data-role="quotes" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
      <label class="mt-set-row">
        <span class="mt-set-text">
          <span class="mt-set-name">이름: "대사" 형식도 대사</span>
        </span>
        <input type="checkbox" class="mt-set-switch" data-role="namecolon">
        <span class="mt-set-track" aria-hidden="true"></span>
      </label>
      <label class="mt-set-row">
        <span class="mt-set-text">
          <span class="mt-set-name">따옴표가 중간에 있어도 대사</span>
        </span>
        <input type="checkbox" class="mt-set-switch" data-role="anyquote">
        <span class="mt-set-track" aria-hidden="true"></span>
      </label>
      <label class="mt-set-row">
        <span class="mt-set-text">
          <span class="mt-set-name">기울임(*지문*) 문단은 지문</span>
        </span>
        <input type="checkbox" class="mt-set-switch" data-role="italic">
        <span class="mt-set-track" aria-hidden="true"></span>
      </label>
        </div>
      </div>
      <label class="mt-set-row">
        <span class="mt-set-text">
          <span class="mt-set-name">길게 눌러 편집</span>
          <span class="mt-set-desc">원문 박스를 길게 누르면 복사 · 단어 찾기 · 원문 고르기</span>
        </span>
        <input type="checkbox" class="mt-set-switch" data-role="edit">
        <span class="mt-set-track" aria-hidden="true"></span>
      </label>
      <div class="mt-set-field">
        <div class="mt-set-name">업데이트</div>
        <div class="mt-up-now" data-role="upnow">
          <div class="mt-up-text"><div class="mt-up-title"></div><div class="mt-up-sub"></div></div>
          <button type="button" class="mt-up-go"></button>
        </div>
        <div class="mt-up-links"><button type="button" class="mt-set-linkbtn" data-role="upnotes" aria-expanded="false">바뀐 점</button><button type="button" class="mt-set-linkbtn" data-role="upback">이전 버전으로 되돌리기</button></div>
        <div data-role="uplist" hidden></div>
      </div>
      <label class="mt-set-row">
        <span class="mt-set-text">
          <span class="mt-set-name">새 버전 알림</span>
          <span class="mt-set-desc">끄면 알림창 없이 빨간 점만 표시</span>
        </span>
        <input type="checkbox" class="mt-set-switch" data-role="notify">
        <span class="mt-set-track" aria-hidden="true"></span>
      </label>
      <div class="mt-set-reset-row"><button type="button" class="mt-set-linkbtn mt-set-reset" data-reset="all">전체 초기화</button></div>
    </section>
    <section class="mt-set-page" data-sec="tags">
      <div class="mt-set-field">
        <div class="mt-set-name">제외할 태그</div>
        <div class="mt-set-desc">감싼 블록은 문단 수에서 빠지고, 눌러도 열리지 않음</div>
        <input type="text" class="mt-set-input" data-role="tags" placeholder="status, choice" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
        <div class="mt-set-chips" data-role="chips"></div>
      </div>
      <div class="mt-set-field">
        <div class="mt-set-name">포함할 태그</div>
        <div class="mt-set-desc">감싼 블록도 문단으로 보고 글자만 보여줌</div>
        <input type="text" class="mt-set-input" data-role="inc" placeholder="status" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
        <div class="mt-set-chips" data-role="incchips"></div>
      </div>
      <label class="mt-set-row">
        <span class="mt-set-text">
          <span class="mt-set-name">꾸며진 요소도 제외</span>
          <span class="mt-set-desc">class·id에 제외 태그 이름이 든 요소까지</span>
        </span>
        <input type="checkbox" class="mt-set-switch" data-role="dom">
        <span class="mt-set-track" aria-hidden="true"></span>
      </label>
    </section>
    <section class="mt-set-page" data-sec="match">
      <div class="mt-set-field">
        <div class="mt-set-name-row"><span class="mt-set-name">문단 매칭 민감도</span><span class="mt-set-val" data-role="biasname"></span></div>
        <div class="mt-set-desc">문단 수가 다를 때 짝을 찾는 방식</div>
        <input type="range" class="mt-set-range" data-role="bias" min="0" max="100" step="25">
        <div class="mt-set-scale"><span>유연하게</span><span>순서 고정</span></div>
      </div>
    </section>
    <section class="mt-set-page" data-sec="read">
      <div class="mt-set-field">
        <div class="mt-set-name">요미가나 · 병음</div>
        <div class="mt-set-desc">원문의 한자 위에 읽는 법을 달아 줌</div>
        <div class="mt-set-seg" role="group" aria-label="요미가나 · 병음" data-read="mode"></div>
        <div class="mt-set-desc" data-role="readhelp"></div>
        <div class="mt-set-readstat" data-role="readstat"></div>
      </div>
      <div class="mt-set-field">
        <div class="mt-set-name">단어를 누르면 바로 보여줄 뜻</div>
        <div class="mt-set-seg" role="group" aria-label="바로 보여줄 뜻" data-read="meaning"></div>
        <div class="mt-set-desc" data-role="meanhelp"></div>
      </div>
      <div class="mt-set-field">
        <div class="mt-set-name">AI 풀이에 쓸 연결 프로필</div>
        <button type="button" class="mt-set-input mt-prof-open" data-role="aiprofile" aria-haspopup="dialog"></button>
        <div class="mt-set-desc" data-role="profhelp"></div>
      </div>
      <div class="mt-set-field">
        <div class="mt-set-name">새 탭으로 여는 사전</div>
        <div class="mt-set-seg" role="group" aria-label="새 탭으로 여는 사전" data-read="site"></div>
      </div>
    </section>
    <section class="mt-set-page" data-sec="look">
      <div class="mt-set-skins" role="group" aria-label="원문 박스 디자인" data-role="skins"></div>
      <div class="mt-set-name-row mt-mine-head"><span class="mt-set-label">내 디자인</span><button type="button" class="mt-set-linkbtn" data-role="mineedit">고치기</button></div>
      <div class="mt-set-skins" role="group" aria-label="내 디자인" data-role="mine"></div>
      <div class="mt-set-lines">
        <label class="mt-set-line"><span>글자 크기</span><input type="range" class="mt-set-range" data-role="scale" min="70" max="120" step="2"><span class="mt-set-val" data-role="scaleval"></span></label>
        <label class="mt-set-line"><span>글씨 진하기</span><input type="range" class="mt-set-range" data-role="opacity" min="40" max="100" step="2"><span class="mt-set-val" data-role="opacityval"></span></label>
        <label class="mt-set-line" data-bg><span>배경 진하기</span><input type="range" class="mt-set-range" data-role="bgop" min="0" max="100" step="1"><span class="mt-set-val" data-role="bgopval"></span></label>
        <div class="mt-set-desc" data-role="bghint">배경은 글씨보다 진해질 수 없어요</div>
        <div class="mt-set-desc" data-role="bgown">배경은 이 디자인의 코드에서 정해요</div>
        <div class="mt-set-line" data-bg>
          <span>배경색</span>
          <div class="mt-set-color">
            <button type="button" class="mt-set-seg-btn mt-set-auto" data-role="bgauto" title="테마의 인용문 색">자동</button>
            <input type="color" class="mt-set-colorin" data-role="bgcolor" aria-label="배경색 고르기">
            <input type="text" class="mt-set-input mt-set-hex" data-role="bghex" maxlength="7" placeholder="#RRGGBB" aria-label="배경색 코드" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">
          </div>
        </div>
        <div class="mt-set-recent" data-role="recentbox">
          <span class="mt-set-label">최근 색</span>
          <span class="mt-set-swatches" data-role="recent"></span>
          <button type="button" class="mt-set-linkbtn" data-role="recentclear">지우기</button>
        </div>
      </div>
      <label class="mt-set-row">
        <span class="mt-set-text">
          <span class="mt-set-name">원래 문단 스타일 따르기</span>
          <span class="mt-set-desc">색·글꼴·기울임을 누른 문단과 같게</span>
        </span>
        <input type="checkbox" class="mt-set-switch" data-role="follow">
        <span class="mt-set-track" aria-hidden="true"></span>
      </label>
    </section>
  </div>
  <div class="mt-set-foot">
    <button type="button" class="mt-set-linkbtn mt-set-reset" data-reset="basic" data-role="tabreset"></button>
    <div class="mt-set-btn" role="button" tabindex="0" data-role="close">닫기</div>
  </div>
  <div class="mt-ed" data-role="ed"></div>
</div>`;
  const i = e => r.querySelector(`[data-role="${e}"]`);
  const s = i("icon");
  const l = i("dom");
  const touchSeg = i("touchseg");
  const a = {
   value: y
  };
  const c = i("bias");
  const u = i("biasname");
  const h = i("edit");
  s.checked = Me;
  l.checked = m;
  c.value = String(x);
  h.checked = b;
  const g = () => {
   u.textContent = Oe(Number(c.value));
  };
  g();
  const p = [ {
   input: i("tags"),
   chips: i("chips"),
   get: () => d,
   set: R,
   none: "제외할 태그 없음"
  }, {
   input: i("inc"),
   chips: i("incchips"),
   get: () => f,
   set: V,
   none: "포함할 태그 없음"
  } ];
  p.forEach(n => {
   n.input.value = n.get().join(", ");
   n.render = () => {
    n.chips.textContent = "";
    const e = S(n.input.value);
    if (!e.length) {
     const e = t.createElement("span");
     e.className = "mt-set-empty";
     e.textContent = n.none;
     n.chips.appendChild(e);
     return;
    }
    e.forEach(e => {
     const o = t.createElement("span");
     o.className = "mt-set-chip";
     o.textContent = `<${e}>`;
     n.chips.appendChild(o);
    });
   };
   n.apply = () => n.set(S(n.input.value));
   n.input.addEventListener("input", () => {
    n.render();
    e.clearTimeout(n.timer);
    n.timer = e.setTimeout(n.apply, 350);
   });
   n.input.addEventListener("change", n.apply);
  });
  const dlgBox = i("dlgbox");
  const quotesIn = i("quotes");
  const nameColonSw = i("namecolon");
  const anyQuoteSw = i("anyquote");
  const italicSw = i("italic");
  const followSw = i("follow");
  const scaleIn = i("scale");
  const scaleVal = i("scaleval");
  const opacityIn = i("opacity");
  const opacityVal = i("opacityval");
  const bgOpIn = i("bgop");
  const bgOpVal = i("bgopval");
  const bgHint = i("bghint");
  const bgAutoBtn = i("bgauto");
  const bgColorIn = i("bgcolor");
  let curBgColor = viewStyle.bgColor;
  quotesIn.value = dialogueRule.quotes;
  quotesIn.placeholder = dialogueDefaults.quotes;
  nameColonSw.checked = dialogueRule.nameColon;
  anyQuoteSw.checked = dialogueRule.anyQuote;
  italicSw.checked = dialogueRule.italicNarration;
  followSw.checked = viewStyle.follow;
  scaleIn.value = String(viewStyle.scale);
  opacityIn.value = String(viewStyle.opacity);
  bgOpIn.value = String(viewStyle.bgOpacity);
  const toHex = str => {
   const m = String(str || "").match(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i);
   if (m) return "#" + [ m[1], m[2], m[3] ].map(v => Number(v).toString(16).padStart(2, "0")).join("");
   return /^#[0-9a-f]{6}$/i.test(String(str).trim()) ? String(str).trim() : "#888888";
  };
  const themeQuote = () => {
   const probe = t.createElement("span");
   probe.style.color = "var(--SmartThemeQuoteColor, #888888)";
   t.body.appendChild(probe);
   const col = e.getComputedStyle(probe).color;
   probe.remove();
   return toHex(col);
  };
  bgColorIn.value = curBgColor || themeQuote();
  const previewBox = i("preview");
  const skinBox = i("skins");
  const mineBox = i("mine");
  const lookPage = r.querySelector('[data-sec="look"]');
  const mineStyle = t.createElement("style");
  r.appendChild(mineStyle);
  // Designs that move stand still while the settings cover them, and in the list.
  const stillStyle = t.createElement("style");
  stillStyle.textContent = [ ".mt-orig-view", ".mt-my-mini", '.mt-set-preview:not([data-skin="draft"])' ].flatMap(sel => [ sel, sel + "::before", sel + "::after" ]).join(", ") + " { animation: none !important; }";
  r.appendChild(stillStyle);
  let curSkin = viewStyle.skin;
  previewBox.dataset.skin = curSkin;
  const paintMini = (mini, look) => {
   const vars = {
    "--mt-orig-opacity": look.opacity / 100,
    "--mt-bg-alpha": bgAlpha(look.opacity, look.bgOpacity),
    "--mt-bg-custom": look.bgColor,
    "--mt-veil-custom": look.bgColor && hexRgb(look.bgColor)
   };
   Object.keys(vars).forEach(key => vars[key] === "" ? mini.style.removeProperty(key) : mini.style.setProperty(key, String(vars[key])));
  };
  const veilPreviews = () => {
   if (!r.isConnected) return;
   r.querySelectorAll('.mt-set-preview:not([data-skin="draft"]), .mt-my-mini').forEach(el => {
    setVeil(el);
    fitPic(el, viewSkins[el.dataset.skin || el.dataset.k]?.my);
   });
  };
  const renderMine = () => {
   mineBox.textContent = "";
   mineStyle.textContent = myDesigns.map(d => skinCss(`.mt-set-preview[data-skin="${d.id}"]`, d.id) + skinCss(`.mt-my-mini[data-k="${d.id}"]`, d.id)).join("");
   myDesigns.forEach(d => {
    const btn = t.createElement("button");
    btn.type = "button";
    btn.className = "mt-set-skin-btn";
    btn.dataset.value = d.id;
    btn.innerHTML = '<span class="mt-my-wrap" aria-hidden="true"><span class="mt-my-scale"><span class="mt-my-mini"><span></span><span></span></span></span></span><span class="mt-my-name"></span>';
    const mini = btn.querySelector(".mt-my-mini");
    mini.dataset.k = d.id;
    paintMini(mini, d.id === viewStyle.skin ? viewStyle : lookOf(d.id, skinLooks[d.id]));
    btn.querySelector(".mt-my-name").textContent = d.name;
    mineBox.appendChild(btn);
   });
   if (myDesigns.length < n.maxMyDesigns) {
    const add = t.createElement("button");
    add.type = "button";
    add.className = "mt-set-skin-btn mt-new";
    add.dataset.role = "minenew";
    add.innerHTML = '<b aria-hidden="true">＋</b><span>새로 만들기</span>';
    mineBox.appendChild(add);
   }
   veilPreviews();
  };
  renderMine();
  Object.keys(viewSkins).filter(k => !viewSkins[k].my).forEach(k => {
   const btn = t.createElement("button");
   btn.type = "button";
   btn.className = "mt-set-skin-btn";
   btn.dataset.value = k;
   const mini = t.createElement("span");
   mini.className = "mt-set-mini";
   mini.dataset.k = k;
   btn.append(mini, viewSkins[k].name);
   skinBox.appendChild(btn);
  });
  const showSkin = () => {
   lookPage.querySelectorAll(".mt-set-skin-btn[data-value]").forEach(btn => {
    const on = btn.dataset.value === curSkin;
    btn.classList.toggle("mt-on", on);
    btn.setAttribute("aria-pressed", String(on));
   });
   previewBox.dataset.skin = curSkin;
   i("mineedit").style.display = viewSkins[curSkin].my ? "" : "none";
  };
  showSkin();
  // Shows the saved values of the design in use.
  const loadLook = () => {
   curSkin = viewStyle.skin;
   followSw.checked = viewStyle.follow;
   scaleIn.value = String(viewStyle.scale);
   opacityIn.value = String(viewStyle.opacity);
   bgOpIn.value = String(viewStyle.bgOpacity);
   curBgColor = viewStyle.bgColor;
   bgColorIn.value = curBgColor || themeQuote();
   showSkin();
   showStyleVals();
   showHex();
   renderRecent();
   veilPreviews();
  };
  lookPage.addEventListener("click", ev => {
   const btn = ev.target.closest?.(".mt-set-skin-btn[data-value]");
   if (!btn || btn.dataset.value === curSkin) return;
   setViewStyle({
    skin: btn.dataset.value
   });
   loadLook();
  });
  const showStyleVals = () => {
   scaleVal.textContent = `${scaleIn.value}%`;
   opacityVal.textContent = `${opacityIn.value}%`;
   previewBox.style.setProperty("--mt-orig-scale", String(Number(scaleIn.value) / 100));
   previewBox.style.setProperty("--mt-orig-opacity", String(Number(opacityIn.value) / 100));
   bgOpVal.textContent = `${bgOpIn.value}%`;
   previewBox.style.setProperty("--mt-bg-alpha", bgAlpha(opacityIn.value, bgOpIn.value));
   if (curBgColor) {
    previewBox.style.setProperty("--mt-bg-custom", curBgColor);
    previewBox.style.setProperty("--mt-veil-custom", hexRgb(curBgColor));
   } else {
    previewBox.style.removeProperty("--mt-bg-custom");
    previewBox.style.removeProperty("--mt-veil-custom");
   }
   const mini = mineBox.querySelector(`.mt-my-mini[data-k="${curSkin}"]`);
   if (mini) paintMini(mini, {
    opacity: Number(opacityIn.value),
    bgOpacity: Number(bgOpIn.value),
    bgColor: curBgColor
   });
   const ownBg = Boolean(viewSkins[curSkin].owns?.has("background"));
   lookPage.querySelectorAll("[data-bg]").forEach(el => {
    el.hidden = ownBg;
   });
   i("recentbox").hidden = ownBg;
   i("bgown").hidden = !ownBg;
   bgHint.style.display = !ownBg && Number(bgOpIn.value) > Number(opacityIn.value) ? "" : "none";
   bgAutoBtn.classList.toggle("mt-on", !curBgColor);
   bgAutoBtn.setAttribute("aria-pressed", String(!curBgColor));
   previewBox.classList.toggle("mt-follow", followSw.checked);
  };
  showStyleVals();
  const readHelp = {
   off: "단어 찾기는 그대로 쓸 수 있음",
   always: "원문 박스가 열릴 때마다 자동으로 표시",
   button: "박스를 길게 눌러 '읽기 표시'를 누른 박스만",
   word: "단어 찾기로 누른 단어의 창에만 표시"
  };
  const meanHelp = {
   quick: "실리태번의 구글 번역 기능 사용. 누른 단어만 전송됨",
   naver: "네이버 사전 화면을 단어 창 안에 띄움",
   ai: "AI가 문장에 맞춰 사전처럼 풀이. 새 단어마다 API 요청 1회",
   none: "창에서 버튼을 눌렀을 때만 찾음"
  };
  const profBtn = i("aiprofile");
  const profileRows = () => {
   const list = aiProfiles();
   const rows = [ {
    id: "",
    name: "지금 연결된 AI",
    model: "채팅에 쓰는 모델 그대로"
   }, ...list ];
   if (readCfg.profile && !list.some(pf => pf.id === readCfg.profile)) rows.push({
    id: readCfg.profile,
    name: "지워진 프로필",
    model: "다른 프로필을 골라 주세요"
   });
   return rows;
  };
  const profileLabel = pf => {
   const box = t.createElement("span");
   box.className = "mt-prof-name";
   box.textContent = pf.name;
   if (pf.model && pf.model !== pf.name) {
    const small = t.createElement("small");
    small.textContent = pf.model;
    box.appendChild(small);
   }
   return box;
  };
  const showProfiles = () => {
   const rows = profileRows();
   profBtn.replaceChildren(profileLabel(rows.find(pf => pf.id === readCfg.profile) || rows[0]));
   i("profhelp").textContent = rows.length > 1 ? "채팅 연결은 바뀌지 않고 단어 풀이에만 쓰임" : "실리태번 연결 설정에서 프로필을 만들면 여기에 나옴";
  };
  let closeProfiles = null;
  profBtn.addEventListener("click", () => {
   if (closeProfiles) return;
   const wrap = t.createElement("div");
   wrap.className = "mt-prof-wrap";
   wrap.innerHTML = '<div class="mt-prof" role="dialog" aria-modal="true" aria-label="연결 프로필"><div class="mt-word-head"><div class="mt-pick-title">연결 프로필</div><button type="button" class="mt-word-x" aria-label="닫기">✕</button></div><div class="mt-prof-desc">단어 풀이에만 쓰이고 채팅 연결은 바뀌지 않아요</div><div class="mt-prof-list" role="radiogroup" aria-label="연결 프로필"></div></div>';
   const list = wrap.querySelector(".mt-prof-list");
   closeProfiles = () => {
    closeProfiles = null;
    wrap.remove();
    profBtn.focus({
     preventScroll: true
    });
   };
   profileRows().forEach(pf => {
    const row = t.createElement("button");
    row.type = "button";
    row.className = "mt-prof-row";
    row.setAttribute("role", "radio");
    row.setAttribute("aria-checked", String(pf.id === readCfg.profile));
    row.appendChild(profileLabel(pf));
    row.addEventListener("click", () => {
     setReading({
      profile: pf.id
     });
     showProfiles();
     closeProfiles?.();
    });
    list.appendChild(row);
   });
   const opened = Date.now();
   wrap.addEventListener("click", ev => {
    if (ev.target === wrap && Date.now() - opened > 400) closeProfiles?.();
   });
   wrap.querySelector(".mt-word-x").addEventListener("click", () => closeProfiles?.());
   r.appendChild(wrap);
   const now = list.querySelector('[aria-checked="true"]');
   if (now) {
    list.scrollTop = now.offsetTop - (list.clientHeight - now.offsetHeight) / 2;
    now.focus({
     preventScroll: true
    });
   }
  });
  const showReading = () => {
   showProfiles();
   r.querySelectorAll("[data-read]").forEach(seg => {
    const kind = seg.dataset.read;
    if (!seg.firstChild) Object.entries(readChoices[kind]).forEach(([ val, name ]) => {
     const btn = t.createElement("button");
     btn.type = "button";
     btn.className = "mt-set-seg-btn";
     btn.dataset.value = val;
     btn.textContent = name;
     btn.addEventListener("click", () => {
      setReading({
       [kind]: val
      });
      showReading();
     });
     seg.appendChild(btn);
    });
    Array.from(seg.children).forEach(btn => {
     const on = btn.dataset.value === readCfg[kind];
     btn.classList.toggle("mt-on", on);
     btn.setAttribute("aria-pressed", String(on));
    });
   });
   i("readhelp").textContent = readHelp[readCfg.mode];
   i("meanhelp").textContent = meanHelp[readCfg.meaning];
   showData();
  };
  const showData = () => {
   const stat = i("readstat");
   stat.textContent = "";
   [ [ "ja", "일본어", "약 18MB" ], [ "zh", "중국어", "약 0.3MB" ] ].forEach(([ lang, name, size ]) => {
    const rd = readers[lang];
    const saved = savedData[lang];
    if (readCfg.mode === "off" && !saved) return;
    const row = t.createElement("div");
    const text = t.createElement("span");
    const busy = rd?.state === "loading";
    const failed = rd?.state === "failed";
    text.textContent = `${name} ` + (busy ? `자료 준비 중… ${Math.round(rd.progress * 100)}%` : failed ? "자료를 내려받지 못함" : saved ? `자료 저장됨 (${size})` : rd ? "준비됨 · 저장 안 됨 (다음에 다시 받음)" : `자료 ${size}, 처음 쓸 때 내려받음`);
    row.appendChild(text);
    const add = (label, run) => {
     const btn = t.createElement("button");
     btn.type = "button";
     btn.className = "mt-set-linkbtn";
     btn.textContent = label;
     btn.addEventListener("click", () => run(btn));
     row.appendChild(btn);
    };
    if (failed || !rd && !saved) add(failed ? "다시 시도" : "지금 받기", () => {
     delete readers[lang];
     reader(lang).ready.then(dressAll, () => {});
    }); else if (saved && !busy) add("지우기", btn => {
     if (btn.dataset.armed) {
      dropSaved(lang).then(() => r.isConnected && showData());
      return;
     }
     btn.dataset.armed = "1";
     btn.textContent = "한 번 더 누르면 지움";
     btn.classList.add("mt-armed");
     e.setTimeout(() => {
      delete btn.dataset.armed;
      btn.textContent = "지우기";
      btn.classList.remove("mt-armed");
     }, 3e3);
    });
    stat.appendChild(row);
   });
   stat.style.display = stat.firstChild ? "" : "none";
  };
  showReading();
  const checkData = () => checkSavedIfAny().then(() => {
   if (r.isConnected) showData();
  });
  onReaderChange = () => {
   if (!r.isConnected) {
    onReaderChange = null;
    return;
   }
   showData();
   if (!Object.values(readers).some(rd => rd.state === "loading")) checkData();
  };
  checkData();
  // One tab is shown at a time; the last one is remembered.
  let tab = "basic";
  try {
   const saved = JSON.parse(e.localStorage.getItem(n.settingsOpenKey) || "null");
   if (Array.isArray(saved) && r.querySelector(`[data-tab="${String(saved[0]).replace(/\W/g, "")}"]`)) tab = saved[0];
  } catch {}
  const showTab = () => {
   r.querySelectorAll("[data-tab]").forEach(btn => {
    const on = btn.dataset.tab === tab;
    btn.classList.toggle("mt-on", on);
    btn.setAttribute("aria-pressed", String(on));
    if (on) i("tabreset").textContent = `${btn.textContent} 초기화`;
   });
   r.querySelectorAll("[data-sec]").forEach(page => {
    page.hidden = page.dataset.sec !== tab;
   });
   r.querySelector(".mt-set-pin").hidden = tab !== "look";
   i("tabreset").dataset.reset = tab;
  };
  i("tabs").addEventListener("click", ev => {
   const btn = ev.target.closest?.("[data-tab]");
   if (!btn || btn.dataset.tab === tab) return;
   tab = btn.dataset.tab;
   disarm();
   showTab();
   r.querySelector(".mt-set-body").scrollTop = 0;
   L(n.settingsOpenKey, JSON.stringify([ tab ]));
  });
  const showDlgBox = () => {
   dlgBox.style.display = a.value === "all" ? "none" : "";
  };
  showDlgBox();
  let quotesTimer = 0;
  const applyQuotes = () => {
   e.clearTimeout(quotesTimer);
   const val = quotesIn.value.replace(/\s+/g, "");
   if (val !== dialogueRule.quotes) setDialogueRule({
    quotes: val
   });
  };
  quotesIn.addEventListener("input", () => {
   e.clearTimeout(quotesTimer);
   quotesTimer = e.setTimeout(applyQuotes, 350);
  });
  quotesIn.addEventListener("change", applyQuotes);
  nameColonSw.addEventListener("change", () => setDialogueRule({
   nameColon: nameColonSw.checked
  }));
  anyQuoteSw.addEventListener("change", () => setDialogueRule({
   anyQuote: anyQuoteSw.checked
  }));
  italicSw.addEventListener("change", () => setDialogueRule({
   italicNarration: italicSw.checked
  }));
  followSw.addEventListener("change", () => {
   setViewStyle({
    follow: followSw.checked
   });
   showStyleVals();
  });
  scaleIn.addEventListener("input", showStyleVals);
  opacityIn.addEventListener("input", showStyleVals);
  bgOpIn.addEventListener("input", showStyleVals);
  bgOpIn.addEventListener("change", () => setViewStyle({
   bgOpacity: clampNum(bgOpIn.value, 0, 100, 0)
  }));
  const bgHexIn = i("bghex");
  const recentBox = i("recentbox");
  const recentList = i("recent");
  const normHex = str => {
   const raw = String(str || "").trim().replace(/^#/, "").toLowerCase();
   if (/^[0-9a-f]{3}$/.test(raw)) return "#" + raw.split("").map(ch => ch + ch).join("");
   return /^[0-9a-f]{6}$/.test(raw) ? "#" + raw : null;
  };
  let recentColors = [];
  try {
   const saved = JSON.parse(e.localStorage.getItem(n.recentColorsKey) || "[]");
   if (Array.isArray(saved)) recentColors = saved.map(normHex).filter(Boolean).slice(0, n.maxRecentColors);
  } catch {}
  let recentKey = null;
  const renderRecent = () => {
   const key = recentColors.join(",");
   if (key === recentKey) {
    // Same list: only move the highlight, so a tap in progress isn't lost.
    recentList.querySelectorAll("[data-hex]").forEach(sw => sw.classList.toggle("mt-on", sw.dataset.hex === curBgColor));
    return;
   }
   recentKey = key;
   recentList.textContent = "";
   recentColors.forEach(hex => {
    const sw = t.createElement("button");
    sw.type = "button";
    sw.className = "mt-set-swatch";
    sw.dataset.hex = hex;
    sw.title = hex;
    sw.setAttribute("aria-label", `최근 색 ${hex}`);
    sw.style.background = hex;
    sw.classList.toggle("mt-on", hex === curBgColor);
    recentList.appendChild(sw);
   });
   recentBox.style.display = recentColors.length ? "" : "none";
  };
  const rememberColor = hex => {
   recentColors = [ hex, ...recentColors.filter(c => c !== hex) ].slice(0, n.maxRecentColors);
   L(n.recentColorsKey, JSON.stringify(recentColors));
  };
  const showHex = () => {
   bgHexIn.value = curBgColor || "";
   bgHexIn.placeholder = curBgColor ? "#RRGGBB" : themeQuote();
   bgHexIn.classList.remove("mt-bad");
  };
  // Preview a colour without saving it yet.
  const previewColor = hex => {
   curBgColor = hex;
   bgColorIn.value = hex;
   showStyleVals();
  };
  const commitColor = hex => {
   previewColor(hex);
   showHex();
   rememberColor(hex);
   renderRecent();
   if (hex !== viewStyle.bgColor) setViewStyle({
    bgColor: hex
   });
  };
  showHex();
  renderRecent();
  bgColorIn.addEventListener("input", () => {
   previewColor(bgColorIn.value);
   bgHexIn.value = bgColorIn.value;
   bgHexIn.classList.remove("mt-bad");
  });
  bgColorIn.addEventListener("change", () => commitColor(normHex(bgColorIn.value) || bgColorIn.value));
  bgHexIn.addEventListener("input", () => {
   const hex = normHex(bgHexIn.value);
   bgHexIn.classList.toggle("mt-bad", !hex && bgHexIn.value.trim().length > 0);
   if (hex) previewColor(hex);
  });
  const applyHexInput = () => {
   const typed = bgHexIn.value.trim();
   if (!typed) {
    showHex();
    return;
   }
   const hex = normHex(typed);
   if (hex) {
    commitColor(hex);
   } else {
    // Invalid code: go back to the saved colour.
    curBgColor = viewStyle.bgColor;
    bgColorIn.value = curBgColor || themeQuote();
    showStyleVals();
    bgHexIn.classList.add("mt-bad");
   }
  };
  bgHexIn.addEventListener("change", applyHexInput);
  bgHexIn.addEventListener("keydown", ev => {
   if (ev.key === "Enter") {
    ev.preventDefault();
    applyHexInput();
   }
  });
  recentList.addEventListener("click", ev => {
   const sw = ev.target.closest?.("[data-hex]");
   if (sw) commitColor(sw.dataset.hex);
  });
  i("recentclear").addEventListener("click", () => {
   recentColors = [];
   L(n.recentColorsKey, "[]");
   renderRecent();
  });
  bgAutoBtn.addEventListener("click", () => {
   if (!curBgColor && !viewStyle.bgColor) return;
   curBgColor = "";
   bgColorIn.value = themeQuote();
   showStyleVals();
   showHex();
   renderRecent();
   setViewStyle({
    bgColor: ""
   });
  });
  scaleIn.addEventListener("change", () => setViewStyle({
   scale: clampNum(scaleIn.value, 70, 120, viewStyleDefaults.scale)
  }));
  opacityIn.addEventListener("change", () => setViewStyle({
   opacity: clampNum(opacityIn.value, 40, 100, viewStyleDefaults.opacity)
  }));
  // Updates
  const upNow = i("upnow"), upGo = upNow.querySelector("button"), upList = i("uplist");
  let looking = false;
  let result = updateDone;
  updateDone = null;
  const lookNow = async maxAge => {
   if (looking || updateBusy) return;
   looking = true;
   if (maxAge < 0) updateNote = "";
   redrawUpdate();
   let missed = false;
   try {
    await checkUpdate(maxAge);
   } catch {
    missed = true;
   }
   looking = false;
   if (missed && maxAge < 0) updateNote = "확인하지 못했어요. 인터넷 연결을 확인해 주세요";
   if (r.isConnected) redrawUpdate();
  };
  redrawUpdate = () => {
   const info = waiting();
   upNow.classList.toggle("mt-up-new", Boolean(info));
   upNow.querySelector(".mt-up-title").textContent = info ? `새 버전 ${withI(info.version)} 있어요` : `지금 쓰는 버전 ${boot.current}`;
   upNow.querySelector(".mt-up-sub").textContent = updateNote || (info ? `지금 쓰는 버전 ${boot.current}` : looking ? "새 버전을 확인하는 중…" : updateSure ? "최신 버전이에요" : "");
   if (result && !updateNote) {
    const [title, sub] = doneText(result.kind, result.version);
    upNow.querySelector(".mt-up-title").textContent = `${result.kind === "fail" ? "" : "✓ "}${title}`;
    upNow.querySelector(".mt-up-sub").textContent = sub;
   }
   upGo.textContent = info ? updateBusy || "업데이트" : "확인";
   upGo.style.color = "";
   if (info) inkOn(upGo);
   r.querySelector('[data-tab="basic"]').classList.toggle("mt-dot", Boolean(info));
   i("upnotes").hidden = !updateNotes().length;
   i("upback").hidden = !updateState.read().prev;
   if (!upList.hidden) upList.replaceChildren(notesList());
  };
  upGo.addEventListener("click", () => {
   result = null;
   if (waiting()) runUpdate("settings"); else lookNow(-1);
  });
  i("upback").addEventListener("click", () => undoUpdate("settings"));
  i("upnotes").addEventListener("click", ev => {
   upList.hidden = !upList.hidden;
   ev.currentTarget.setAttribute("aria-expanded", String(!upList.hidden));
   redrawUpdate();
  });
  i("notify").checked = notifyOn();
  i("notify").addEventListener("change", ev => updateState.write({
   notify: ev.target.checked
  }));
  updateNote = "";
  designing = () => r.isConnected && editor.isOpen();
  // Reset to defaults. Range fixes and recent colours are kept on purpose.
  const resetFns = {
   basic: () => {
    Rt(true);
    Ne("all");
    setDialogueRule({
     ...dialogueDefaults
    });
    _e(true);
    updateState.write({
     notify: true
    });
   },
   tags: () => {
    R([]);
    V([]);
    F(true);
   },
   match: () => $e(50),
   read: () => setReading({
    ...readDefaults
   }),
   look: () => {
    setViewStyle({
     ...viewStyleDefaults
    });
    // Designs the user made are kept, with their colours.
    skinLooks = Object.fromEntries(Object.entries(skinLooks).filter(([k]) => viewSkins[k]?.my));
    setViewStyle({});
   }
  };
  showTab();
  e.setTimeout(() => {
   if (!r.isConnected) return;
   redrawUpdate();
   if (result) upNow.scrollIntoView({
    block: "center"
   });
   lookNow(3e5);
  }, 0);
  // Resetting needs a second press. Moving to another tab cancels it.
  let armed = 0, disarm = () => {};
  r.querySelectorAll("[data-reset]").forEach(btn => {
   btn.addEventListener("click", ev => {
    ev.preventDefault();
    if (!btn.classList.contains("mt-armed")) {
     disarm();
     if (btn.classList.contains("mt-done")) return;
     const label = btn.textContent;
     btn.textContent = "한 번 더 누르면 초기화";
     btn.classList.add("mt-armed");
     disarm = () => {
      e.clearTimeout(armed);
      btn.textContent = label;
      btn.classList.remove("mt-armed");
      disarm = () => {};
     };
     armed = e.setTimeout(() => disarm(), 3e3);
     return;
    }
    disarm();
    p.forEach(x2 => e.clearTimeout(x2.timer));
    e.clearTimeout(quotesTimer);
    const keys = btn.dataset.reset === "all" ? Object.keys(resetFns) : [ btn.dataset.reset ];
    keys.forEach(k => resetFns[k]());
    const scrollTop = r.querySelector(".mt-set-body")?.scrollTop || 0;
    _t(btn.dataset.role === "tabreset" ? "tab" : "all");
    const body2 = t.getElementById(n.settingsId)?.querySelector(".mt-set-body");
    if (body2) body2.scrollTop = scrollTop;
   });
  });
  if (done === "tab" || done === "all") {
   const btn = done === "tab" ? i("tabreset") : r.querySelector('.mt-set-page [data-reset="all"]');
   const label = btn.textContent;
   btn.textContent = "✓ 초기화됐어요";
   btn.classList.add("mt-done");
   btn.setAttribute("role", "status");
   disarm = () => {
    e.clearTimeout(armed);
    btn.textContent = label;
    btn.classList.remove("mt-done");
    btn.removeAttribute("role");
    disarm = () => {};
   };
   armed = e.setTimeout(() => disarm(), 2500);
  }
  const v = () => {
   p.forEach(e => e.apply());
   applyQuotes();
   Ft();
  };
  l.addEventListener("change", () => F(l.checked));
  s.addEventListener("change", () => {
   Rt(s.checked);
  });
  const showTouchSeg = () => {
   touchSeg.querySelectorAll("[data-value]").forEach(btn => {
    const on = btn.dataset.value === a.value;
    btn.classList.toggle("mt-on", on);
    btn.setAttribute("aria-pressed", String(on));
   });
  };
  showTouchSeg();
  touchSeg.addEventListener("click", ev => {
   const btn = ev.target.closest?.("[data-value]");
   if (!btn) return;
   a.value = btn.dataset.value;
   Ne(a.value);
   showTouchSeg();
   showDlgBox();
  });
  c.addEventListener("input", () => {
   g();
  });
  c.addEventListener("change", () => $e(Number(c.value)));
  h.addEventListener("change", () => _e(h.checked));
  [ "x", "close" ].forEach(e => {
   const t = i(e);
   t.addEventListener("click", v);
   t.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") {
     e.preventDefault();
     v();
    }
   });
  });
  // ---- Editor for "내 디자인". Nothing is saved until 저장 is pressed ----
  const editor = (() => {
   const box = i("ed");
   const dialog = r.querySelector(".mt-set-dialog");
   const range = (role, label, lo, hi) => `<label class="mt-set-line"><span>${label}</span><input type="range" class="mt-set-range" data-num="${role}" min="${lo}" max="${hi}" step="1"><span class="mt-set-val" data-val="${role}"></span></label>`;
   const color = (role, label) => `<div class="mt-set-line"><span>${label}</span><div class="mt-set-color" data-color="${role}"><button type="button" class="mt-set-seg-btn mt-set-auto">자동</button><input type="color" class="mt-set-colorin" aria-label="${label} 고르기"><input type="text" class="mt-set-input mt-set-hex" maxlength="7" placeholder="#RRGGBB" aria-label="${label} 코드" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></div></div>`;
   box.innerHTML = `
    <div class="mt-set-head">
      <div class="mt-set-title"><button type="button" class="mt-ed-back" data-ed="back" aria-label="뒤로">‹</button><span data-ed="title"></span></div>
      <button type="button" class="mt-set-x mt-word-x" data-ed="x" aria-label="닫기"><i class="fa-solid fa-xmark"></i></button>
    </div>
    <div class="mt-ed-top">
      <div class="mt-set-preview-wrap">
        <div class="mt-set-preview-src">창밖으로는 비가 내리고 있었다.</div>
        <div class="mt-set-preview" data-ed="preview" data-skin="draft" data-label="원문">Rain was falling outside the window.</div>
      </div>
      <div class="mt-set-seg" role="group" aria-label="만드는 방법" data-ed="tabs"><button type="button" class="mt-set-seg-btn" data-edtab="pick">직접 고르기</button><button type="button" class="mt-set-seg-btn" data-edtab="ai">AI · CSS</button></div>
    </div>
    <div class="mt-set-body">
      <div class="mt-ed-page" data-edpage="pick">
        <label class="mt-set-line"><span>이름</span><input type="text" class="mt-set-input" data-ed="name" maxlength="12" autocomplete="off"></label>
        <div class="mt-set-seg mt-ed-edge" role="group" aria-label="테두리" data-ed="edge">${edgeKinds.map(([key, label]) => `<button type="button" class="mt-set-seg-btn" data-edge="${key}">${label}</button>`).join("")}</div>
        ${range("width", "선 굵기", 1, 6)}${range("radius", "모서리", 0, 20)}${range("pad", "안쪽 여백", 0, 16)}
        ${color("line", "선 색")}${color("bg", "배경색")}${color("text", "글자색")}
        <div class="mt-set-line"><span>배경 그림</span><div class="mt-set-color"><button type="button" class="mt-ed-small" data-ed="piccenter">가운데로</button><button type="button" class="mt-ed-small" data-ed="picbtn"></button><button type="button" class="mt-ed-small" data-ed="picdrop">빼기</button><input type="file" accept="image/*" data-ed="file" hidden></div></div>
        <div class="mt-ed-pic" data-ed="picpad">
          <div class="mt-ed-pad" data-ed="pad" tabindex="0" role="group" aria-label="그림 위치. 끌거나 화살표 키로 움직여요"><img alt="" draggable="false"><div class="mt-ed-frame"><img alt="" draggable="false"></div></div>
          <div class="mt-set-desc">그림을 손가락으로 끌어서 맞춰요</div>
          ${range("picZoom", "그림 크기", 100, 300)}
        </div>
        <div class="mt-set-desc" data-ed="pichint">그림이 보이는 정도는 저장한 뒤 '배경 진하기'로 맞춰요</div>
        <label class="mt-set-row"><span class="mt-set-name">그림자</span><input type="checkbox" class="mt-set-switch" data-ed="shadow"><span class="mt-set-track" aria-hidden="true"></span></label>
      </div>
      <div class="mt-ed-page" data-edpage="ai">
        <div class="mt-ed-step"><b>1</b><div><span>AI에게 줄 안내문을 복사해요</span><button type="button" class="mt-ed-small" data-ed="guide">AI용 안내문 복사</button></div></div>
        <div class="mt-ed-step"><b>2</b><div><span>AI 앱에 붙여넣고 레퍼런스 이미지를 같이 보내요</span><span class="mt-set-desc">제미나이, ChatGPT 등 이미지를 보는 AI면 돼요</span></div></div>
        <div class="mt-ed-step"><b>3</b><div><span>받은 답을 붙여넣으면 미리보기에 나와요</span><textarea class="mt-set-input mt-ed-css" data-ed="css" aria-label="디자인 코드" placeholder="여기에 붙여넣기" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><span class="mt-set-desc">CSS를 아는 분은 여기에 직접 써도 돼요</span></div></div>
        <div class="mt-set-line mt-ed-share"><span>다른 사람과 나누기</span><div class="mt-set-color"><button type="button" class="mt-ed-small" data-ed="share">디자인 복사</button></div></div>
      </div>
    </div>
    <div class="mt-ed-note" role="status" data-ed="note" hidden></div>
    <div class="mt-set-foot">
      <button type="button" class="mt-set-linkbtn mt-set-reset" data-ed="drop"></button>
      <button type="button" class="mt-set-btn" data-ed="save">저장</button>
    </div>`;
   const q = key => box.querySelector(`[data-ed="${key}"]`);
   const style = t.createElement("style");
   r.appendChild(style);
   const preview = q("preview");
   const cssIn = q("css");
   let draft = null, look = null, start = "", skin = null, plain = null, named = false, cssTimer = 0, noteTimer = 0, leaving = 0, warned = "", strength = null, dropping = 0;
   const say = (text, stay) => {
    e.clearTimeout(noteTimer);
    q("note").textContent = text;
    q("note").hidden = !text;
    if (text && !stay) noteTimer = e.setTimeout(() => say(""), 5e3);
   };
   const state = () => JSON.stringify([ draft, look ]);
   // ---- Moving the picture: a frame as large as a one-line box, with the cut-off part shown faintly ----
   const pad = q("pad");
   const frame = pad.querySelector(".mt-ed-frame");
   const shots = Array.from(pad.querySelectorAll("img"));
   let ratio = 0, room = null, grab = null, moving = 0;
   const layoutPad = () => {
    if (!draft?.pic || !ratio || !pad.clientWidth || !preview.clientWidth) return;
    const rate = Math.min(1, (pad.clientWidth - 28) / preview.clientWidth);
    const fw = preview.clientWidth * rate, fh = preview.clientHeight * rate;
    // On a phone held sideways a strip stays free, or there would be nowhere to scroll with a finger.
    const free = box.querySelector(".mt-set-body").clientHeight - 56;
    const high = Math.round(Math.max(fh + 8, Math.min(free, fh + Math.min(116, Math.max(40, 190 - fh)))));
    const wide = Math.max(fw * draft.picZoom / 100, fh * ratio);
    const fx = (pad.clientWidth - fw) / 2, fy = (high - fh) / 2;
    room = {
     x: wide - fw,
     y: wide / ratio - fh
    };
    pad.style.height = `${high}px`;
    Object.assign(frame.style, {
     left: `${fx}px`,
     top: `${fy}px`,
     width: `${fw}px`,
     height: `${fh}px`,
     borderRadius: `${draft.radius * rate}px`
    });
    shots.forEach((img, at) => Object.assign(img.style, {
     left: `${(at ? 0 : fx) - room.x * draft.picX / 100}px`,
     top: `${(at ? 0 : fy) - room.y * draft.picY / 100}px`,
     width: `${wide}px`
    }));
   };
   const loadPad = () => {
    const url = draft?.pic ? picUrl(draft.pic) : "";
    if (shots[0].getAttribute("src") === (url || null)) {
     layoutPad();
     return;
    }
    ratio = 0;
    shots.forEach(img => url ? img.setAttribute("src", url) : img.removeAttribute("src"));
   };
   shots[0].addEventListener("load", () => {
    ratio = shots[0].naturalWidth / shots[0].naturalHeight || 0;
    layoutPad();
   });
   const setPic = patch => {
    Object.assign(draft, patch);
    draft.picRatio = draft.picZoom > 100 ? Math.round(ratio * 1e4) / 1e4 : 0;
    moving ||= e.requestAnimationFrame(() => {
     moving = 0;
     if (draft) paint();
    });
   };
   const shiftPic = (from, dx, dy) => {
    const next = (key, dist, space) => space > .5 ? Math.round(clampNum(from[key] - dist / space * 100, 0, 100, 50) * 10) / 10 : from[key];
    setPic({
     picX: next("picX", dx, room.x),
     picY: next("picY", dy, room.y)
    });
   };
   pad.addEventListener("pointerdown", ev => {
    if (!room || !ratio || grab || ev.button) return;
    grab = {
     id: ev.pointerId,
     x: ev.clientX,
     y: ev.clientY,
     picX: draft.picX,
     picY: draft.picY
    };
    try {
     pad.setPointerCapture(ev.pointerId);
    } catch {}
    pad.classList.add("mt-grab");
   });
   pad.addEventListener("pointermove", ev => {
    if (draft && grab?.id === ev.pointerId) shiftPic(grab, ev.clientX - grab.x, ev.clientY - grab.y);
   });
   const letGo = ev => {
    if (ev && grab?.id !== ev.pointerId) return;
    grab = null;
    pad.classList.remove("mt-grab");
   };
   [ "pointerup", "pointercancel", "lostpointercapture" ].forEach(type => pad.addEventListener(type, letGo));
   pad.addEventListener("keydown", ev => {
    const way = {
     ArrowLeft: [ -6, 0 ],
     ArrowRight: [ 6, 0 ],
     ArrowUp: [ 0, -6 ],
     ArrowDown: [ 0, 6 ]
    }[ev.key];
    if (!way || !room || !ratio) return;
    ev.preventDefault();
    shiftPic(draft, ...way);
   });
   if (e.ResizeObserver) {
    const watcher = new e.ResizeObserver(layoutPad);
    watcher.observe(pad);
    watcher.observe(preview);
    watcher.observe(box.querySelector(".mt-set-body"));
   }
   const paint = () => {
    skin = designSkin(draft);
    style.textContent = skin.css('.mt-set-preview[data-skin="draft"]');
    paintMini(preview, look);
    preview.style.setProperty("--mt-orig-scale", String(look.scale / 100));
    preview.classList.toggle("mt-follow", look.follow && !skin.owns.has("font-style"));
    setVeil(preview);
    fitPic(preview, draft);
    layoutPad();
   };
   const colorOf = role => role === "bg" ? look.bgColor : draft[role];
   const autoColor = role => role === "text" ? toHex(e.getComputedStyle(preview).color) : themeQuote();
   const showColor = (role, typing) => {
    const row = box.querySelector(`[data-color="${role}"]`);
    const [ auto, pick, hex ] = row.children;
    const val = colorOf(role);
    const shown = val || autoColor(role);
    auto.classList.toggle("mt-on", !val);
    auto.setAttribute("aria-pressed", String(!val));
    pick.value = shown;
    if (typing) return;
    hex.value = val;
    hex.placeholder = shown;
    hex.classList.remove("mt-bad");
   };
   // Puts the background strength back once the colour or picture that raised it is gone.
   const weaken = () => {
    if (strength === null || draft.pic || look.bgColor) return;
    look.bgOpacity = strength;
    strength = null;
   };
   const setColor = (role, val, typing) => {
    if (role === "bg") {
     look.bgColor = val;
     // A colour at zero strength would look as if nothing happened.
     if (val && !look.bgOpacity) {
      strength = 0;
      look.bgOpacity = 15;
     } else if (!val) weaken();
    } else draft[role] = val;
    paint();
    showColor(role, typing);
   };
   const showNum = key => {
    box.querySelector(`[data-val="${key}"]`).textContent = draft[key] + (key === "picZoom" ? "%" : "px");
   };
   const showFields = () => {
    if (e.document.activeElement !== q("name")) q("name").value = draft.name;
    box.querySelectorAll("[data-edge]").forEach(btn => {
     const on = btn.dataset.edge === draft.edge;
     btn.classList.toggle("mt-on", on);
     btn.setAttribute("aria-pressed", String(on));
    });
    [ "width", "radius", "pad", "picZoom" ].forEach(key => {
     box.querySelector(`[data-num="${key}"]`).value = String(draft[key]);
     showNum(key);
    });
    [ "line", "bg", "text" ].forEach(role => showColor(role));
    q("shadow").checked = draft.shadow;
    [ "picdrop", "piccenter", "picpad", "pichint" ].forEach(key => {
     q(key).hidden = !draft.pic;
    });
    loadPad();
    q("picbtn").textContent = draft.pic ? "바꾸기" : "내 그림 고르기";
   };
   const showEdTab = key => {
    box.querySelectorAll("[data-edtab]").forEach(btn => {
     const on = btn.dataset.edtab === key;
     btn.classList.toggle("mt-on", on);
     btn.setAttribute("aria-pressed", String(on));
    });
    box.querySelectorAll("[data-edpage]").forEach(page => {
     page.hidden = page.dataset.edpage !== key;
    });
    box.querySelector(".mt-set-body").scrollTop = 0;
   };
   const calm = () => {
    e.clearTimeout(dropping);
    dropping = 0;
    q("drop").textContent = draft?.id ? "삭제" : "취소";
    q("drop").classList.remove("mt-armed");
   };
   const open = id => {
    const base = viewSkins[id || viewStyle.skin].my;
    look = lookOf("line", id && id !== viewStyle.skin ? skinLooks[id] : viewStyle);
    draft = cleanDesign(base || presetFields[viewStyle.skin]);
    if (!id) {
     let no = 1;
     while (myDesigns.some(d => d.name === `내 디자인 ${no}`)) no++;
     draft.id = "";
     draft.name = `내 디자인 ${no}`;
    }
    named = Boolean(id);
    plain = null;
    leaving = 0;
    strength = null;
    q("title").textContent = id ? "내 디자인 고치기" : "내 디자인 만들기";
    cssIn.value = draft.css;
    dialog.classList.add("mt-editing");
    say("");
    calm();
    paint();
    showFields();
    showEdTab("pick");
    start = state();
   };
   const close = () => {
    e.clearTimeout(cssTimer);
    cssTimer = 0;
    say("");
    calm();
    draft = null;
    letGo();
    loadPad();
    style.textContent = "";
    dropPics(myDesigns.map(d => d.pic));
    dialog.classList.remove("mt-editing");
   };
   // Leaving with changes takes a second press.
   const mayLeave = () => {
    readBox();
    if (state() === start || state() === warned && Date.now() - leaving < 5e3) return true;
    leaving = Date.now();
    warned = state();
    say("저장하지 않은 디자인이 있어요. 한 번 더 누르면 저장하지 않고 나가요");
    return false;
   };
   const leave = () => {
    if (mayLeave()) close();
   };
   // The box takes plain CSS, a whole AI answer, or a design copied by someone else.
   const readBox = () => {
    if (!cssTimer) return;
    e.clearTimeout(cssTimer);
    cssTimer = 0;
    let text = cssIn.value;
    let msg = "";
    const fences = [ ...text.matchAll(/```([a-z]*)[ \t]*\n([^]*?)(?:```|$)/gi) ];
    const main = fences.find(one => /css/i.test(one[1])) || fences[0];
    if (main) text = [ main, ...fences.filter(one => one.index > main.index && /^\s*(@(-webkit-)?keyframes|&)/i.test(one[2])) ].map(one => one[2].trim()).join("\n");
    const fresh = !draft.id && state() === start;
    const shared = text.match(/\/\*\s*문단터치 디자인\s*(\{.*\})\s*\*\/\s*/);
    if (shared) {
     try {
      const got = JSON.parse(shared[1]);
      const css = text.slice(shared.index + shared[0].length);
      draft = {
       ...cleanDesign({
        ...got,
        css: css
       }),
       id: draft.id
      };
      look = lookOf("line", got.look);
      strength = null;
      text = css;
      plain = null;
      named = true;
      msg = `'${draft.name}' 디자인을 불러왔어요`;
     } catch {}
    } else {
     const label = text.match(/\/\*\s*이름\s*:\s*([^*]+)\*\//);
     if (label && !named && cleanName(label[1])) draft.name = cleanName(label[1]);
     // CSS starts from a bare box, not from the lines of the design it was opened with.
     if (text.trim() && !draft.css.trim() && !plain) {
      plain = {
       edge: draft.edge,
       shadow: draft.shadow
      };
      if (fresh) {
       draft.edge = "none";
       draft.shadow = false;
      }
     } else if (!text.trim() && plain) {
      Object.assign(draft, plain);
      plain = null;
     }
    }
    if (cssIn.value !== text) {
     cssIn.value = text;
     cssIn.scrollTop = 0;
    }
    draft.css = text.slice(0, 12e3);
    paint();
    showFields();
    if (text.length > 12e3) msg = "코드가 너무 길어서 뒷부분을 뺐어요"; else if (skin.blocked) msg = "인터넷 주소를 불러오는 코드는 뺐어요"; else if (text.trim() && !shared && !skin.found) msg = "꾸미는 코드를 찾지 못했어요. AI의 답을 통째로 붙여넣어 보세요";
    say(msg);
   };
   // A whole design pasted into the untouched box of a new design replaces what was there.
   cssIn.addEventListener("paste", ev => {
    if (!draft.id && cssIn.value === draft.css && /\/\*\s*(문단터치 디자인|이름\s*:)|```/.test(ev.clipboardData?.getData("text") || "")) cssIn.select();
   });
   const guideText = () => {
    const cs = e.getComputedStyle(preview.parentElement);
    const back = e.getComputedStyle(t.documentElement).getPropertyValue("--SmartThemeBlurTintColor").trim() || "#1f1f23";
    return `채팅 글 아래에 나오는 '원문 박스' 하나를 꾸미는 CSS를 만들어 줘.
같이 보낸 이미지가 있으면 그 색, 질감, 무늬, 장식, 분위기를 최대한 비슷하게 살려 줘. 이미지가 없으면 내가 말한 느낌으로 만들어 줘.

[박스]
- 안에는 외국어 문장만 1~10줄 들어가. 폭은 휴대폰에서 300~360px이고, 높이는 글 길이에 따라 늘어나.
- 채팅 배경색: ${back} / 글자색: ${cs.color}
- 글이 가장 잘 읽혀야 해. 장식이 글자를 가리면 안 돼.

[답하는 형식]
- 설명 없이 CSS 코드 블록 하나만 답해 줘.
- 첫 줄에 /* 이름: 디자인 이름 */ 을 적어 줘. 이름은 한국어 8자 이내.
- 박스에는 속성만 바로 쓰고, 장식은 &::before { } 와 &::after { } 두 개만 써 줘. 다른 선택자와 HTML은 쓸 수 없어.
- background, color, border, border-radius, padding은 꼭 적어 줘.
- 무늬와 질감은 그라데이션과 그림자로 그려 줘. url()과 이미지 주소, 웹폰트는 쓸 수 없어.
- 장식은 position: absolute로 두고, 위로 튀어나오면 그만큼 박스에 margin-top을 px로 적어 줘.
- font-size, opacity, display, position, height는 박스에 쓰지 마.
- 공책 줄무늬를 넣으면 line-height를 줄 간격과 똑같은 px로 하고, 선이 글자 바로 밑에 오게 background-position도 맞춰 줘.
- 움직임이 필요하면 @keyframes로 은은하게만 넣고, opacity와 transform만 바꿔 줘.

[예시]
\`\`\`css
/* 이름: 줄노트 */
margin-top: 14px;
padding: 3px 14px;
line-height: 24px;
color: #4a4438;
border: 0;
border-radius: 3px;
background: repeating-linear-gradient(#fffdf3 0 23px, #cfdcea 23px 24px);
box-shadow: 0 2px 7px rgba(0, 0, 0, .15);
&::before {
  position: absolute;
  top: -11px;
  right: 16px;
  width: 66px;
  height: 17px;
  background: rgba(243, 182, 194, .75);
  transform: rotate(-2.5deg);
}
\`\`\``;
   };
   const shareText = () => {
    const {id, pic, picX, picY, picZoom, picRatio, css, ...rest} = draft;
    return `/* 문단터치 디자인 ${JSON.stringify({
     ...rest,
     look: look
    }).replace(/\*\//g, "")} */\n${css}`;
   };
   const copy = async (text, done) => {
    say(await copyText(text) ? done : "복사하지 못했어요. 브라우저의 복사 권한을 확인해 주세요");
   };
   // The picture is made small and kept on this device only.
   const readPicture = file => new Promise((ok, fail) => {
    const src = e.URL.createObjectURL(file);
    const img = new e.Image;
    img.onload = () => {
     try {
      let side = 900, out = "";
      const canvas = t.createElement("canvas");
      const g2 = canvas.getContext("2d");
      for (;side >= 300; side -= 150) {
       const rate = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
       canvas.width = Math.max(1, Math.round(img.naturalWidth * rate));
       canvas.height = Math.max(1, Math.round(img.naturalHeight * rate));
       g2.drawImage(img, 0, 0, canvas.width, canvas.height);
       out = canvas.toDataURL("image/webp", .8);
       if (!out.startsWith("data:image/webp")) {
        g2.globalCompositeOperation = "destination-over";
        g2.fillStyle = "#fff";
        g2.fillRect(0, 0, canvas.width, canvas.height);
        g2.globalCompositeOperation = "source-over";
        out = canvas.toDataURL("image/jpeg", .8);
       }
       if (out.length < 16e4) break;
      }
      ok(out);
     } catch (err) {
      fail(err);
     }
     e.URL.revokeObjectURL(src);
    };
    img.onerror = () => {
     e.URL.revokeObjectURL(src);
     fail(new Error("image"));
    };
    img.src = src;
   });
   q("file").addEventListener("change", async () => {
    const file = q("file").files?.[0];
    q("file").value = "";
    if (!file) return;
    const mine = draft;
    let pic = "";
    try {
     pic = cleanDesign({
      pic: await readPicture(file)
     }).pic;
    } catch {}
    if (!draft || draft.id !== mine.id) return;
    if (!pic) {
     say("이 그림은 열 수 없어요. 다른 그림을 골라 주세요");
     return;
    }
    if (!draft.pic && look.bgOpacity < 45) {
     strength ??= look.bgOpacity;
     look.bgOpacity = 45;
    }
    Object.assign(draft, {
     pic: pic,
     picX: 50,
     picY: 50,
     picZoom: 100,
     picRatio: 0
    });
    letGo();
    paint();
    showFields();
    q("picpad").scrollIntoView({
     block: "nearest"
    });
    if (skin.owns.has("background")) say("'AI · CSS' 칸의 배경 코드가 그림보다 먼저 보여요");
   });
   box.addEventListener("input", ev => {
    const el = ev.target;
    if (!draft) return;
    if (el === q("name")) {
     draft.name = cleanName(el.value);
     named = true;
    } else if (el.dataset.num) {
     if (el.dataset.num === "picZoom") setPic({
      picZoom: Number(el.value)
     }); else {
      draft[el.dataset.num] = Number(el.value);
      paint();
     }
     showNum(el.dataset.num);
    } else if (el === q("shadow")) {
     draft.shadow = el.checked;
     plain = null;
     paint();
    } else if (el === cssIn) {
     e.clearTimeout(cssTimer);
     cssTimer = e.setTimeout(readBox, 250);
    } else if (el.classList.contains("mt-set-colorin")) {
     setColor(el.parentElement.dataset.color, normHex(el.value) || "");
    } else if (el.classList.contains("mt-set-hex")) {
     const hex = normHex(el.value);
     el.classList.toggle("mt-bad", !hex && el.value.trim().length > 0);
     if (hex) setColor(el.parentElement.dataset.color, hex, true);
    }
   });
   box.addEventListener("change", ev => {
    const role = ev.target.parentElement?.dataset?.color;
    if (!role || !draft) return;
    showColor(role);
    if (colorOf(role)) {
     rememberColor(colorOf(role));
     renderRecent();
    }
   });
   box.addEventListener("click", ev => {
    const btn = ev.target.closest?.("button");
    if (!btn || !draft) return;
    const act = btn.dataset.ed;
    if (btn.dataset.edtab) {
     readBox();
     showEdTab(btn.dataset.edtab);
    } else if (btn.dataset.edge) {
     draft.edge = btn.dataset.edge;
     plain = null;
     paint();
     showFields();
    } else if (btn.classList.contains("mt-set-auto")) {
     setColor(btn.parentElement.dataset.color, "");
    } else if (act === "picbtn") {
     q("file").click();
    } else if (act === "piccenter") {
     setPic({
      picX: 50,
      picY: 50
     });
    } else if (act === "picdrop") {
     Object.assign(draft, {
      pic: "",
      picX: 50,
      picY: 50,
      picZoom: 100,
      picRatio: 0
     });
     weaken();
     paint();
     showFields();
    } else if (act === "guide") {
     copy(guideText(), "안내문을 복사했어요. AI 앱에 붙여넣어 주세요");
    } else if (act === "share") {
     readBox();
     copy(shareText(), draft.pic ? "디자인을 복사했어요. 배경 그림은 빠져요" : "디자인을 복사했어요. 받은 사람은 이 칸에 붙여넣으면 돼요");
    } else if (act === "back") {
     leave();
    } else if (act === "x") {
     if (mayLeave()) {
      close();
      v();
     }
    } else if (act === "drop") {
     if (!draft.id) {
      close();
     } else if (!dropping) {
      btn.textContent = "한 번 더 누르면 삭제";
      btn.classList.add("mt-armed");
      dropping = e.setTimeout(calm, 3e3);
     } else remove();
    } else if (act === "save") save();
   });
   const after = () => {
    close();
    renderMine();
    loadLook();
   };
   const remove = () => {
    const id = draft.id;
    if (!storeDesigns(myDesigns.filter(d => d.id !== id))) return;
    if (viewStyle.skin === id) setViewStyle({
     skin: "line"
    });
    delete viewSkins[id];
    delete skinLooks[id];
    setViewStyle({});
    after();
   };
   const save = () => {
    readBox();
    const next = cleanDesign({
     ...draft,
     id: draft.id || "my" + Date.now().toString(36)
    });
    const known = myDesigns.some(d => d.id === next.id);
    if (!storeDesigns(known ? myDesigns.map(d => d.id === next.id ? next : d) : [ ...myDesigns, next ])) {
     say("저장 공간이 부족해서 저장하지 못했어요. 배경 그림을 빼거나 안 쓰는 디자인을 지워 주세요", true);
     return;
    }
    viewSkins[next.id] = designSkin(next);
    setViewStyle({
     skin: next.id,
     ...look
    }, true);
    after();
   };
   mineBox.addEventListener("click", ev => {
    if (ev.target.closest?.('[data-role="minenew"]')) open("");
   });
   i("mineedit").addEventListener("click", () => open(curSkin));
   return {
    isOpen: () => Boolean(draft),
    leave: leave
   };
  })();
  const w = Date.now();
  r.addEventListener("click", e => {
   if (e.target === r && Date.now() - w > 500 && !editor.isOpen()) v();
  });
  Vt = e => {
   if (e.key === "Escape") {
    e.stopPropagation();
    if (closeProfiles) {
     e.preventDefault();
     closeProfiles();
    } else if (editor.isOpen()) {
     e.preventDefault();
     editor.leave();
    } else v();
   }
  };
  t.addEventListener("keydown", Vt, true);
  r.addEventListener("cancel", ev => {
   // Closing the phone's picture picker sends "cancel" too.
   if (ev.target !== r) return;
   ev.preventDefault();
   if (closeProfiles) closeProfiles(); else if (editor.isOpen()) editor.leave(); else v();
   // A second back press in a row can't be stopped by the page: open the window again.
   if (!ev.cancelable) e.setTimeout(() => {
    if (r.isConnected && !r.open) r.showModal();
   });
  });
  (o ? t.body : t.documentElement).appendChild(r);
  if (o) {
   try {
    r.showModal();
    veilPreviews();
    // Only a very see-through theme still needs the blur, which is slow on phones.
    const pane = r.querySelector(".mt-set-dialog");
    const tint = e.getComputedStyle(pane).backgroundColor.match(/^rgba\(.*,\s*([\d.]+)\)$|\/\s*([\d.]+)\)$/);
    if (tint && Math.pow(1 - Number(tint[1] ?? tint[2]), 5) > .06) pane.classList.add("mt-glass");
   } catch (e) {
    console.warn("[tap-original] showModal failed", e);
   }
  }
  p.forEach(e => e.render());
 }
 let zt = null;
 let Ht = 0;
 let Kt = 0;
 function jt() {
  const e = t.createElement("div");
  e.id = n.menuItemId;
  e.className = "list-group-item flex-container flexGap5 interactable";
  e.setAttribute("tabindex", "0");
  const o = t.createElement("div");
  o.className = "fa-solid fa-book-open extensionsMenuExtensionButton";
  e.appendChild(o);
  const r = t.createElement("span");
  r.textContent = "원문 보기 설정";
  e.appendChild(r);
  e.addEventListener("click", _t);
  e.addEventListener("keydown", e => {
   if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    _t();
   }
  });
  return e;
 }
 function Yt() {
  const e = t.querySelector(n.menuSelector);
  if (!e) {
   if (!Kt) Kt = Date.now();
   if (!Me && Date.now() - Kt > 8e3) Rt(true);
   return false;
  }
  Kt = 0;
  if (zt && e.contains(zt)) return true;
  t.getElementById(n.menuItemId)?.remove();
  zt = jt();
  if (e.firstElementChild) e.insertBefore(zt, e.firstElementChild); else e.appendChild(zt);
  markDot(zt);
  return true;
 }
 let Xt = 0;
 let Wt = false;
 Bt.addEventListener("pointerdown", () => {
  Wt = false;
  e.clearTimeout(Xt);
  Xt = e.setTimeout(() => {
   Wt = true;
   _t();
  }, 600);
 });
 [ "pointerup", "pointercancel", "pointerleave" ].forEach(t => {
  Bt.addEventListener(t, () => e.clearTimeout(Xt));
 });
 Bt.addEventListener("click", e => {
  e.stopPropagation();
  if (Wt) {
   Wt = false;
   return;
  }
  Pt();
 });
 Bt.addEventListener("keydown", e => {
  if (e.key === "Enter" || e.key === " ") {
   e.preventDefault();
   Pt();
  }
 });
 // Known before anything is attached, so a version that stops half way can still be cleared.
 e.__mtOrigTapCleanup = Qt;
 window.addEventListener("pagehide", Qt);
 Dt();
 t.getElementById(n.toggleId)?.remove();
 if ($t) {
  if (z($t).position === "static") {
   Ot = $t.style.position;
   $t.style.position = "relative";
  }
  $t.appendChild(Bt);
 } else {
  console.warn("[tap-original] chat container not found");
 }
 t.addEventListener("pointerdown", Ye, true);
 t.addEventListener("pointermove", Xe, true);
 t.addEventListener("pointerup", je, true);
 t.addEventListener("pointercancel", je, true);
 t.addEventListener("click", Qe, true);
 Lt();
 Yt();
 Ht = e.setInterval(Yt, 2e3);
 function Qt() {
  je();
  e.clearInterval(Ht);
  e.clearTimeout(Xt);
  t.removeEventListener("pointerdown", Ye, true);
  t.removeEventListener("pointermove", Xe, true);
  t.removeEventListener("pointerup", je, true);
  t.removeEventListener("pointercancel", je, true);
  t.removeEventListener("click", Qe, true);
  It();
  Ce();
  stopUpdates();
  closeWord();
  closePicker();
  stopReaders();
  Ft();
  dropPics();
  Bt.remove();
  zt?.remove();
  if ($t && Ot !== null) {
   $t.style.position = Ot;
  }
  e.clearTimeout(restyleTimer);
  [ Nt, skinEl, varsEl ].forEach(el => t.getElementById(el.id)?.remove());
  if (e.__mtOrigTapCleanup === Qt) {
   delete e.__mtOrigTapCleanup;
   delete e.MtOrigTapAPI;
  }
  window.removeEventListener("pagehide", Qt);
 }
 e.MtOrigTapAPI = Object.freeze({
  version: 1,
  map: mtMapRoot,
  viewSelector: n.ownViewSelector
 });
 startUpdates();
 boot.alive = true;
 console.info(`[tap-original] ready ${boot.current}`);
 }
})();