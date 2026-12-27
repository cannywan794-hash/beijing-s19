(() => {
  function define(target, name, value) {
    if (!target[name])
      Object.defineProperty(target, name, {
        configurable: true,
        writable: true,
        value
      });
  }
  define(Array.prototype, "at", function(index) {
    const i = Math.trunc(index) || 0;
    return this[i < 0 ? this.length + i : i];
  });
  define(Array.prototype, "findLast", function(test, context) {
    for (let i = this.length - 1; i >= 0; i--)
      if (test.call(context, this[i], i, this)) return this[i];
  });
  define(Object, "fromEntries", function(entries) {
    const result = {};
    for (const [key, value] of entries)
      Object.defineProperty(result, key, {
        value,
        enumerable: true,
        configurable: true,
        writable: true
      });
    return result;
  });
  define(Array.prototype, "flat", function(depth = 1) {
    const result = [];
    function append(items, remaining) {
      items.forEach((item) => {
        if (remaining > 0 && Array.isArray(item)) append(item, remaining - 1);
        else result.push(item);
      });
    }
    append(this, Math.trunc(depth));
    return result;
  });
  define(Array.prototype, "flatMap", function(fn, context) {
    return this.map(fn, context).flat();
  });
  define(
    Object,
    "hasOwn",
    (o, k) => Object.prototype.hasOwnProperty.call(o, k)
  );
  if (typeof document === "undefined") return;
  define(window, "globalThis", window);
  if (window.Blob && window.FileReader)
    define(Blob.prototype, "text", function() {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsText(this);
      });
    });
  if (typeof window.matchMedia === "function") {
    const media = window.matchMedia("all");
    if (!media.addEventListener && media.addListener) {
      const match = window.matchMedia.bind(window);
      window.matchMedia = (query) => {
        const list = match(query);
        define(list, "addEventListener", (type, callback, options) => {
          var _a, _b;
          if (type !== "change" || ((_a = options == null ? void 0 : options.signal) == null ? void 0 : _a.aborted)) return;
          list.addListener(callback);
          (_b = options == null ? void 0 : options.signal) == null ? void 0 : _b.addEventListener(
            "abort",
            () => list.removeListener(callback),
            { once: true }
          );
        });
        define(list, "removeEventListener", (type, callback) => {
          if (type === "change") list.removeListener(callback);
        });
        return list;
      };
    }
  }
  function copy(value) {
    if (!value || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map(copy);
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, copy(v)])
    );
  }
  define(window, "structuredClone", copy);
  if (window.crypto && crypto.getRandomValues)
    define(crypto, "randomUUID", () => {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = bytes[6] & 15 | 64;
      bytes[8] = bytes[8] & 63 | 128;
      return Array.from(
        bytes,
        (n, i) => ([4, 6, 8, 10].includes(i) ? "-" : "") + n.toString(16).padStart(2, "0")
      ).join("");
    });
  define(Element.prototype, "replaceChildren", function(...nodes) {
    this.textContent = "";
    this.append(...nodes);
  });
  if (!window.ResizeObserver) {
    window.ResizeObserver = class {
      constructor(update) {
        this.update = () => update();
      }
      observe() {
        window.addEventListener("resize", this.update);
        this.update();
      }
      disconnect() {
        window.removeEventListener("resize", this.update);
      }
    };
  }
  if (!HTMLElement.prototype.showPopover) {
    const flag = "data-north-open";
    window.northPopoverSelector = "[" + flag + "]";
    document.documentElement.classList.add("basic-popover");
    let active = null;
    define(HTMLElement.prototype, "showPopover", function() {
      if (active === this) return;
      active == null ? void 0 : active.hidePopover();
      active = this;
      this.setAttribute(flag, "");
      this.dispatchEvent(new Event("toggle"));
    });
    define(HTMLElement.prototype, "hidePopover", function() {
      if (active !== this) return;
      active = null;
      this.removeAttribute(flag);
      this.dispatchEvent(new Event("toggle"));
    });
    document.addEventListener("pointerdown", (event) => {
      if (!active || active.contains(event.target)) return;
      const trigger = event.target.closest("[aria-controls]");
      if (trigger && trigger.getAttribute("aria-controls") === active.id)
        return;
      active.hidePopover();
    });
    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape" || !active) return;
        active.hidePopover();
        event.preventDefault();
        event.stopPropagation();
      },
      true
    );
  }
  const dialog = document.createElement("dialog");
  if (!dialog.showModal) {
    const prototype = Object.getPrototypeOf(dialog);
    document.documentElement.classList.add("basic-dialog");
    const stack = [];
    if (!("open" in dialog))
      Object.defineProperty(prototype, "open", {
        configurable: true,
        get() {
          return this.hasAttribute("open");
        },
        set(value) {
          this.toggleAttribute("open", !!value);
        }
      });
    define(prototype, "showModal", function() {
      if (this.hasAttribute("open")) return;
      this.returnValue = "";
      stack.push({ dialog: this, origin: document.activeElement });
      this.setAttribute("open", "");
      const button = this.querySelector("button");
      if (button) button.focus();
    });
    define(prototype, "close", function(value = "") {
      var _a;
      if (!this.hasAttribute("open")) return;
      this.returnValue = value;
      this.removeAttribute("open");
      const index = stack.findIndex((item) => item.dialog === this);
      if (index >= 0) {
        const [item] = stack.splice(index, 1);
        if (index === stack.length && ((_a = item.origin) == null ? void 0 : _a.isConnected))
          item.origin.focus({ preventScroll: true });
      }
      this.dispatchEvent(new Event("close"));
    });
    document.addEventListener(
      "keydown",
      (event) => {
        var _a;
        const modal = (_a = stack.at(-1)) == null ? void 0 : _a.dialog;
        if (!modal || event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        if (modal.dispatchEvent(new Event("cancel", { cancelable: true })))
          modal.close();
      },
      true
    );
    let clicked;
    document.addEventListener(
      "click",
      (event) => {
        const button = event.target.closest(
          'dialog form[method="dialog"] button'
        );
        if (!button || button.type !== "submit") return;
        clicked = button;
        setTimeout(() => {
          clicked = null;
        }, 0);
      },
      true
    );
    document.addEventListener("submit", (event) => {
      if (event.target.getAttribute("method") !== "dialog") return;
      event.preventDefault();
      const target = event.target.closest("dialog");
      const submitter = "submitter" in event ? event.submitter : clicked;
      clicked = null;
      if (target)
        target.close((submitter == null ? void 0 : submitter.form) === event.target ? submitter.value : "");
    });
  }
})();
