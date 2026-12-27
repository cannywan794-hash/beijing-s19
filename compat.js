// WebViews that support modules can still lack APIs used by the form and worker.
(() => {
  function define(target, name, value) {
    if (!target[name])
      Object.defineProperty(target, name, {
        configurable: true,
        writable: true,
        value,
      });
  }
  define(Array.prototype, "at", function (index) {
    const i = Math.trunc(index) || 0;
    return this[i < 0 ? this.length + i : i];
  });
  define(Array.prototype, "findLast", function (test, context) {
    for (let i = this.length - 1; i >= 0; i--)
      if (test.call(context, this[i], i, this)) return this[i];
  });
  define(Object, "hasOwn", (o, k) =>
    Object.prototype.hasOwnProperty.call(o, k),
  );
  if (typeof document === "undefined") return;
  // Older Safari exposes only addListener. Both sessions and guided forms
  // subscribe to the viewport before the first screen is rendered.
  if (typeof window.matchMedia === "function") {
    const media = window.matchMedia("all");
    if (!media.addEventListener && media.addListener) {
      const match = window.matchMedia.bind(window);
      window.matchMedia = (query) => {
        const list = match(query);
        define(list, "addEventListener", (type, callback, options) => {
          if (type !== "change" || options?.signal?.aborted) return;
          list.addListener(callback);
          options?.signal?.addEventListener(
            "abort",
            () => list.removeListener(callback),
            { once: true },
          );
        });
        define(list, "removeEventListener", (type, callback) => {
          if (type === "change") list.removeListener(callback);
        });
        return list;
      };
    }
  }
  // Session snapshots contain plain data, including undefined fields.
  function copy(value) {
    if (!value || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map(copy);
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, copy(v)]),
    );
  }
  define(window, "structuredClone", copy);
  if (window.crypto && crypto.getRandomValues)
    define(crypto, "randomUUID", () => {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      return Array.from(
        bytes,
        (n, i) =>
          ([4, 6, 8, 10].includes(i) ? "-" : "") +
          n.toString(16).padStart(2, "0"),
      ).join("");
    });
  define(Element.prototype, "replaceChildren", function (...nodes) {
    this.textContent = "";
    this.append(...nodes);
  });
  const dialog = document.createElement("dialog");
  if (!dialog.showModal) {
    const prototype = Object.getPrototypeOf(dialog);
    document.documentElement.classList.add("basic-dialog");
    define(prototype, "showModal", function () {
      this.setAttribute("open", "");
      const button = this.querySelector("button");
      if (button) button.focus();
    });
    define(prototype, "close", function () {
      this.removeAttribute("open");
      this.dispatchEvent(new Event("close"));
    });
    document.addEventListener("submit", (event) => {
      if (event.target.getAttribute("method") !== "dialog") return;
      event.preventDefault();
      const target = event.target.closest("dialog");
      if (target) target.close();
    });
  }
})();
