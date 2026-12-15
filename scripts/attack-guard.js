// Device code and ClickFix protection. Runs at document_start in Check's isolated world, before any
// page script, so the page has not rendered yet and every listener here runs before the page's.

// Also used by content.js, which shares this isolated world. Same logic as options.js.
function urlPatternToRegex(pattern) {
  // Already a regex
  if (pattern.startsWith("^") || pattern.includes("\\") || pattern.includes("[") || pattern.includes("(")) {
    return pattern;
  }

  let escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*");
  if (!escaped.startsWith("^")) escaped = "^" + escaped;

  // A host or root URL pattern also matches deep links on that host (the remainder must start
  // with /, ? or #, so https://host.evil.com/ never matches https://host/). A pattern with an
  // explicit path stays an exact match.
  if (!pattern.endsWith("*") && !escaped.endsWith(".*")) {
    const afterScheme = pattern.replace(/^https?:\/\//i, "");
    const firstSlash = afterScheme.indexOf("/");
    const isHostOrRoot = firstSlash === -1 || firstSlash === afterScheme.length - 1;
    escaped = isHostOrRoot ? escaped.replace(/\/$/, "") + "(?:[/?#].*)?$" : escaped + "$";
  }
  return escaped;
}

(() => {
  // microsoft.com/devicelogin, aka.ms/devicelogin and login.microsoft.com/device all land here.
  const DEVICE_CODE_URL =
    /^https:\/\/login\.(microsoftonline\.(com|us)|microsoft\.com|windows\.net|chinacloudapi\.cn|partner\.microsoftonline\.cn)\/[^/?#]+\/oauth2\/(v2\.0\/)?deviceauth(?:[/?#]|$)/i;

  const SAFE_TEXT =
    "Check blocked a command this website tried to copy. Do not paste commands from websites into Run, File Explorer or a terminal.";
  const DEVICE_CODE_REASON =
    "Device code sign-in blocked. Someone may have sent you a code to enter on this page; entering it would let them sign in to your account.";
  const CLICKFIX_REASON =
    "ClickFix attack blocked. This page copied a command to your clipboard and told you to run it. Check replaced it with a warning; do not paste it anywhere.";

  // Matched against the copied text after deobfuscate() and base64 decoding.
  const COMMAND = new RegExp(
    [
      /\b(powershell(_ise)?|pwsh|mshta|rundll32|regsvr32|certutil|bitsadmin|wscript|cscript|msiexec|conhost|forfiles|wmic|schtasks|msbuild|installutil|cmstp|odbcconf|pcalua|curl|wget|iex|irm|iwr|osascript)(\.exe)?\b/,
      /\bcmd(\.exe)?\s*(\/[a-z](:\w+)?\s*)*\/[ckr]\b|%comspec%|%\w+:~-?\d+(,-?\d+)?%|%\w+:[^%=\s]+=[^%]*%/, // cmd, incl. variable substring tricks
      /invoke-(expression|webrequest|restmethod|command|item)|start-(process|bitstransfer|job)|new-object|net\.webclient|download(string|file|data)|frombase64string|scriptblock\]::create|\[char\]\s*\d+|-bxor\b|\$env:|\bset-alias\b|\bsal\s+\w+\s+\w+|\b(gcm|get-command)\b/,
      /\{\d+\}\s*\{\d+\}[^\n]*-f\b|(^|[\s;|({])[&.]\s*[($]/, // PowerShell format-string and call-operator obfuscation
      /\|\s*(ba|z)?sh\b|\$\(\s*(curl|wget)\b|\bbase64\s+(-d|--decode)\b|\b(ba|z)?sh\s+-c\b|\bchmod\s+\+x\b|\bfinger\s+\S+@/,
      /\\\\[^\\\s]+\\|\b(search-ms|ms-msdt|ms-appinstaller|ms-officecmd):/, // WebDAV/UNC paths and handler URIs
    ]
      .map((r) => r.source)
      .join("|"),
    "i"
  );
  // A disguise inside the copied text: a comment that makes the Run box show a harmless line.
  const DISGUISE =
    /(#|\brem\b|::|<#)[^\n]*\b(captcha|robot|human|verif\w*|cloudflare|ray\s*id|security\s+check)|[ \t]{25,}(#|rem\b|::)/i;
  // Instructions to paste into Run, File Explorer or a terminal.
  const LURE =
    /\bwin(dows)?(\s*key)?\s*(\+|&|\band\b|\bplus\b)\s*["'(]?[rx]\b|[⊞❖]\s*(\+|&|\band\b)?\s*(win(dows)?(\s*key)?\s*(\+|&|\band\b)?\s*)?["'(]?[rx]\b|\bwin(dows)?\s+key\b[^.]{0,30}\bpress\s+["']?[rx]\b|\brun\s+(dialog|box|window|prompt)\b|file\s+explorer[^.]{0,80}address\s+bar|address\s+bar[^.]{0,80}file\s+explorer|(terminal|powershell)\s*\(admin\)|(\bcmd|\bcommand|⌘)\s*\+\s*space[^.]{0,120}terminal/i;
  // Fake verification wording, used when the instructions are not readable text (an image).
  const CAPTCHA =
    /captcha|not\s+a\s+robot|are\s+(a\s+)?human|human\s+verification|verify\s+(that\s+)?you|verification\s+(id|code|steps)|cloudflare|ray\s+id|security\s+check/i;
  const COPY_LABEL = /cop(y|ied)|clipboard/i;

  const CONFUSABLES = Object.fromEntries(
    "аaеeіiјjоoрpсcуyхxѕsһhԁdԛqԝwɡgАAВBЕEКKМMНHОOРPСCТTХXІIЈJЅSαaεeιiοoρpυuνvΑAΒBΕEΗHΙIΚKΜMΝNΟOΡPΤTΧXΥYΖZ"
      .match(/../gu)
      .map((pair) => [...pair])
  );
  const normalize = (s) =>
    s
      .normalize("NFKC")
      .replace(/[­᠎​-‏‪-‮⁠-⁤﻿]/g, "")
      .replace(/[‐-―−]/g, "-")
      .replace(/[‘-‛]/g, "'")
      .replace(/[“-‟]/g, '"')
      .replace(/[Α-ωЀ-ӿԀ-ԯɡ]/g, (c) => CONFUSABLES[c] || c);
  // cmd ^ escapes, PowerShell ` escapes, 'ie'+'x' concatenation and p"o"wershell quote splitting.
  const deobfuscate = (s) =>
    s
      .replace(/[\^`]/g, "")
      .replace(/['"]\s*\+\s*['"]/g, "")
      .replace(/['"]/g, "");

  // Appends the text of base64 tokens (-EncodedCommand, FromBase64String, echo ... | base64 -d),
  // two levels deep, as UTF-16LE (PowerShell) and UTF-8.
  function withDecodedBase64(text) {
    let scan = text;
    let layer = text;
    for (let depth = 0; depth < 2; depth++) {
      const decoded = [];
      for (const [token] of layer.matchAll(/[A-Za-z0-9+/]{16,}={0,2}/g)) {
        if (decoded.length >= 20) break;
        try {
          const bytes = Uint8Array.from(atob(token.padEnd(Math.ceil(token.length / 4) * 4, "=")), (c) => c.charCodeAt(0));
          decoded.push(new TextDecoder("utf-16le").decode(bytes), new TextDecoder("utf-8").decode(bytes));
        } catch (_) {
          // not base64
        }
      }
      if (!decoded.length) break;
      layer = normalize(decoded.join("\n"));
      scan += "\n" + layer;
    }
    return scan;
  }

  let settings = null; // null until loaded: protections count as on, their default
  let pageUrl = location.href;
  try {
    // about:blank, blob: and data: frames act for the page that created them
    if (!/^https?:/i.test(pageUrl)) pageUrl = window.parent.location.href;
  } catch (_) {
    // cross-origin parent
  }

  const settingsReady = Promise.all([
    Promise.resolve(chrome.storage.managed?.get(null)).catch(() => null),
    Promise.resolve(chrome.storage.local.get("config")).catch(() => null),
  ]).then(([managed, local]) => {
    const get = (key) => managed?.[key] ?? local?.config?.[key];
    const allowlist = get("urlAllowlist");
    const allowlisted =
      Array.isArray(allowlist) &&
      allowlist.some((pattern) => {
        try {
          return pattern?.trim() && new RegExp(urlPatternToRegex(pattern.trim()), "i").test(pageUrl);
        } catch (_) {
          return false;
        }
      });
    const on = (key) => !allowlisted && get("enablePageBlocking") !== false && get(key) !== false;
    settings = { deviceCode: on("blockDeviceCodeFlow"), clickFix: on("blockClickFix") };
    return settings;
  });

  let blocked = false;
  function block(rule, reason) {
    if (blocked) return;
    blocked = true;
    const timestamp = new Date().toISOString();
    const defanged = pageUrl.replace(/:/g, "[:]");
    const send = (message) => chrome.runtime.sendMessage(message).catch(() => {});
    send({
      type: "send_webhook",
      webhookType: "page_blocked",
      data: { url: defanged, reason, severity: "critical", rule, ruleDescription: reason, timestamp },
    });
    send({
      type: "protection_event",
      data: { timestamp, url: pageUrl, userAgent: navigator.userAgent, type: "threat_blocked", reason, severity: "critical", protectionEnabled: true, rule },
    });
    send({
      type: "send_cipp_report",
      payload: {
        timestamp,
        userAgent: navigator.userAgent,
        extensionVersion: chrome.runtime.getManifest().version,
        source: "CheckExtension",
        type: `${rule}_blocked`, // clickfix_blocked or device_code_flow_blocked
        url: defanged,
        reason,
        severity: "critical",
        legitimate: false,
        rule,
      },
    });
    const details = {
      reason,
      url: pageUrl,
      timestamp,
      rule,
      ruleDescription: reason,
      detectionMethod: rule,
      pageTitle: document.title || "Unknown",
      pageHost: new URL(pageUrl).hostname,
      referrer: document.referrer || "direct",
    };
    const blockedUrl = chrome.runtime.getURL(`blocked.html?details=${encodeURIComponent(JSON.stringify(details))}`);
    // A frame only replaces itself, so frames ask the background to redirect the whole tab.
    const redirect = () =>
      window === window.top ? location.replace(blockedUrl) : send({ type: "REDIRECT_TO_BLOCKED_PAGE", url: blockedUrl });
    // Leaving the page can cancel a clipboard write still in flight, so finish this one first.
    if (rule === "clickfix") navigator.clipboard.writeText(SAFE_TEXT).catch(() => {}).finally(redirect);
    else redirect();
  }

  if (window === window.top && DEVICE_CODE_URL.test(location.href)) {
    settingsReady.then((s) => s.deviceCode && block("device_code_flow", DEVICE_CODE_REASON));
  }

  // ---- ClickFix ----

  let lastActivation = { target: null, time: 0 };
  for (const type of ["pointerdown", "mousedown", "keydown", "touchstart", "click"]) {
    window.addEventListener(
      type,
      (event) => {
        if (event.isTrusted) lastActivation = { target: event.composedPath()[0], time: Date.now() };
      },
      true
    );
  }

  function clickedCopyButton() {
    if (Date.now() - lastActivation.time > 5000) return false;
    let el = lastActivation.target;
    for (let i = 0; el && i < 6; i++, el = el.parentElement || el.host) {
      if (el.nodeType !== Node.ELEMENT_NODE) continue;
      const text = el.textContent.length <= 60 ? el.textContent : "";
      const label = [el.id, el.getAttribute("class"), el.getAttribute("aria-label"), el.getAttribute("title"), text].join(" ");
      if (COPY_LABEL.test(label)) return true;
    }
    return false;
  }

  // Chrome: chrome.dom.openOrClosedShadowRoot(el); Firefox: the el.openOrClosedShadowRoot property.
  const shadowRootOf = (el) => chrome.dom?.openOrClosedShadowRoot?.(el) ?? el.openOrClosedShadowRoot ?? el.shadowRoot;

  // All text in this tab that the page could show (hidden text, shadow DOM, attribute values for
  // alt text or CSS attr(), readable stylesheets for CSS content) and what is visible now, from
  // every frame this script can reach (same-origin ones).
  function readPage() {
    const all = [];
    const visible = [];
    const collect = (root) => {
      for (const sheet of root.styleSheets ?? []) {
        try {
          for (const rule of sheet.cssRules) all.push(rule.cssText);
        } catch (_) {
          // cross-origin stylesheet
        }
      }
      for (const el of root.querySelectorAll("*")) {
        for (const attr of el.attributes) all.push(attr.value);
        const shadow = shadowRootOf(el);
        if (shadow) {
          all.push(shadow.textContent);
          for (const child of shadow.children) visible.push(child.innerText ?? "");
          collect(shadow);
        }
      }
    };
    const visit = (win) => {
      let doc;
      try {
        doc = win.document;
        if (!doc?.documentElement) return;
      } catch (_) {
        return; // cross-origin
      }
      all.push(doc.documentElement.textContent);
      visible.push(doc.body?.innerText ?? "");
      collect(doc);
      for (let i = 0; i < win.frames.length; i++) visit(win.frames[i]);
    };
    let top = window;
    try {
      while (top !== top.parent && top.parent.document) top = top.parent;
    } catch (_) {
      // stop at the first cross-origin ancestor
    }
    visit(top);
    const squash = (s) => normalize(s).replace(/\s+/g, " ");
    return { all: squash(all.join("\n")), visible: squash(visible.join("\n")) };
  }

  function isClickFix(text) {
    const copied = normalize(text);
    if (!COMMAND.test(withDecodedBase64(deobfuscate(copied)))) return null; // not a command
    if (DISGUISE.test(copied)) return true;
    const page = readPage();
    const lure = LURE.test(page.all);
    const captcha = CAPTCHA.test(page.all);
    const shown = copied.replace(/\s+/g, " ").replace(/^\s*(\$|>|PS[^>]{0,80}>)\s*/, "").trim();
    const hidden = !page.visible.includes(shown);
    // A labelled copy button on a page with Run instructions is normal on how-to pages,
    // so it also needs fake verification wording.
    if (clickedCopyButton()) return captcha && (lure || hidden);
    return lure || (hidden && captcha);
  }

  // Instructions are often shown only after the copy, so look again before giving up.
  let recheckText = null;
  function recheck(text) {
    if (recheckText !== null) return;
    recheckText = text;
    for (const delay of [1500, 4000]) {
      setTimeout(() => {
        if (blocked || recheckText !== text) return;
        if (delay === 4000) recheckText = null;
        if (isClickFix(text)) block("clickfix", CLICKFIX_REASON);
      }, delay);
    }
  }

  function decide(text) {
    if (settings?.clickFix === false || !text) return false;
    const verdict = isClickFix(text);
    if (verdict) block("clickfix", CLICKFIX_REASON);
    else if (verdict === false) recheck(text);
    return verdict === true;
  }

  // Announced by scripts/clipboard-guard.js; cancelling makes it write SAFE_TEXT instead.
  window.addEventListener(
    "check-clipboard-write",
    (event) => {
      if (decide(String(event.detail ?? ""))) event.preventDefault();
    },
    true
  );

  // execCommand("copy") copies the selection, read here where the page cannot alter the DOM APIs.
  // A forged "start" only makes the check stricter, so there is no "end" for the page to forge.
  let pageCopyStarted = 0;
  window.addEventListener(
    "check-page-copy",
    (event) => {
      if (event.detail === "start") pageCopyStarted = Date.now();
    },
    true
  );
  window.addEventListener(
    "copy",
    (event) => {
      if (Date.now() - pageCopyStarted > 1000) return;
      pageCopyStarted = 0;
      const el = document.activeElement;
      let text = String(getSelection());
      try {
        if (typeof el?.value === "string" && el.selectionEnd > el.selectionStart) {
          text = el.value.slice(el.selectionStart, el.selectionEnd);
        }
      } catch (_) {
        // selectionStart throws on some input types
      }
      if (decide(text)) {
        event.clipboardData.setData("text/plain", SAFE_TEXT);
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true
  );
})();
