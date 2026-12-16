// Runs in the page's own JavaScript world, before any page script, so it can see what the
// page copies. Each page-initiated clipboard write is announced with a cancelable event that
// scripts/attack-guard.js (Check's isolated world, listening first) cancels for ClickFix
// commands; the clipboard then gets SAFE_TEXT instead.
// Every built-in used here is captured up front: the page can replace globals and prototypes
// after this runs, and must not be able to blind the guard or swap data after the check.
(() => {
  const apply = Reflect.apply;
  const dispatch = EventTarget.prototype.dispatchEvent;
  const NativeCustomEvent = CustomEvent;
  const NativeString = String;
  const iteratorSymbol = Symbol.iterator;
  const startsWith = NativeString.prototype.startsWith;
  const toLowerCase = NativeString.prototype.toLowerCase;
  const getOwnPropertyDescriptor = Object.getOwnPropertyDescriptor;
  const protectedWindows = new WeakSet();
  const SAFE_TEXT =
    "Check blocked a command this website tried to copy. Do not paste commands from websites into Run, File Explorer or a terminal.";

  // Always dispatched here: this window's attack-guard.js is known to be listening.
  const announce = (type, detail) =>
    apply(dispatch, window, [new NativeCustomEvent(type, { detail, cancelable: true })]);
  const allowed = (text) => !text || announce("check-clipboard-write", text);
  const isText = (format) => apply(startsWith, apply(toLowerCase, format, []), ["text"]);
  // An iterable whose iteration the page cannot intercept through Array.prototype.
  const iterableOf = (list) => ({
    [iteratorSymbol]() {
      let i = 0;
      return {
        next: () => (i < list.length ? { value: list[i++], done: false } : { value: undefined, done: true }),
      };
    },
  });

  function protect(win) {
    if (protectedWindows.has(win)) return;
    protectedWindows.add(win);

    const clipboard = win.Clipboard?.prototype;
    if (clipboard?.writeText) {
      const writeText = clipboard.writeText;
      clipboard.writeText = function (data) {
        const text = NativeString(data);
        return apply(writeText, this, [allowed(text) ? text : SAFE_TEXT]);
      };
    }

    const NativeClipboardItem = win.ClipboardItem;
    if (clipboard?.write && NativeClipboardItem) {
      const write = clipboard.write;
      const NativeBlob = win.Blob;
      const blobText = NativeBlob.prototype.text;
      const getType = NativeClipboardItem.prototype.getType;
      const getTypes = getOwnPropertyDescriptor(NativeClipboardItem.prototype, "types").get;
      clipboard.write = async function (items) {
        // Rebuild every item from the blobs that were checked, so nothing can change after the check.
        const rebuilt = [];
        for (const item of items) {
          const record = {};
          const types = apply(getTypes, item, []);
          for (let i = 0; i < types.length; i++) {
            const type = NativeString(types[i]);
            const blob = await apply(getType, item, [type]);
            if (isText(type) && !allowed(await apply(blobText, blob, []))) {
              const safe = new NativeClipboardItem({ "text/plain": new NativeBlob([SAFE_TEXT], { type: "text/plain" }) });
              return apply(write, this, [iterableOf([safe])]);
            }
            record[type] = blob;
          }
          rebuilt[rebuilt.length] = new NativeClipboardItem(record);
        }
        return apply(write, this, [iterableOf(rebuilt)]);
      };
    }

    const setData = win.DataTransfer.prototype.setData;
    win.DataTransfer.prototype.setData = function (format, data) {
      const type = NativeString(format);
      const text = NativeString(data);
      return apply(setData, this, [type, isText(type) && !allowed(text) ? SAFE_TEXT : text]);
    };

    // attack-guard.js reads the selection from its own world when the copy event fires.
    const execCommand = win.Document.prototype.execCommand;
    win.Document.prototype.execCommand = function (command, showUI, value) {
      const name = NativeString(command);
      if (apply(toLowerCase, name, []) === "copy") announce("check-page-copy", "start");
      return apply(execCommand, this, [name, showUI, value]);
    };

    // A popup's first about:blank document gets no content scripts in time, and the page could
    // borrow its untouched clipboard functions, so protect it before handing it back.
    const open = win.open;
    win.open = function (...args) {
      const opened = apply(open, this, args);
      try {
        if (opened) protect(opened);
      } catch (_) {
        // cross-origin window: its own content scripts protect it
      }
      return opened;
    };
  }

  protect(window);
})();
