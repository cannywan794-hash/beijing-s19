var define_MANIFEST_default = [["index.html", "hYd9B7aGpaSpa/+RtQE1609VmLh9Bma+bM4LHvSHEo4="], ["opening.html", "UecMKXII/cgtmkFHPl7m9mLP1Xl3lqFbnXyQIoFh4v0="], ["seal.svg", "LHI2vdcDXyUjl8M1Oa/OQXqzSIvauwalmk/rOA03rVU="], ["mobile.css?v=e845384a06e6", "6EU4Sgbm8p4iCTmuYLUaSb1Gjs625y68O8GTKFYPQN0="], ["assets/browser-plan.js?v=53de8f99ff64", "U96Pmf9kDkQS/PzWZgX/eR5fBgBtfu9biBkgJAf2yzI="], ["planner.worker.js?v=6e85d9425c30", "boXZQlwwtPqMQjnLyrmeUJFSAIcCtNtAwOd724bz3hc="], ["assets/seasons-1DH91kQv.json", "1rgxKVImnA6iIfA3YCPn43B6Ww2Un4jSPiQwumd+bFA="], ["assets/s19-CXPE4ApV.json", "H9eFPki59wh5+q03svxq0sCe4hDe04vUvXGv3BycLHk="], ["assets/s18-tbeJIu8I.json", "FTXLjtkFy3NzJ/RWaGox8ioQJsbDn9V2fzdHSIrNTAE="], ["assets/s17-Z7zLz2d-.json", "kd2jLW4mUGui65NhCW9OX4eAr0JLeVHmNaUyOgwZfxs="], ["fenglang/index.html", "l6dRvYqgPoLooCLAOTswy5j2iKQ8TrvH5xBrcNsdFu4="]];
const scope = self.registration.scope;
const prefix = "s19:" + scope + ":";
const name = prefix + "10f672fcbaff";
const files = new Map(
  define_MANIFEST_default.map(([file, integrity]) => [
    new URL(file, scope).href,
    "sha256-" + integrity
  ])
);
async function inlineFiles() {
  var _a;
  if (typeof MessageChannel === "undefined" || typeof TextEncoder === "undefined" || !((_a = self.crypto) == null ? void 0 : _a.subtle) || !self.clients.matchAll) return;
  const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const mobile = clients.find((client) => embeddedPage(client.url.split(/[?#]/)[0]));
  if (!mobile) return;
  const { port1, port2 } = new MessageChannel();
  let timer;
  try {
    return await new Promise((resolve) => {
      timer = setTimeout(resolve, 1e3);
      port1.onmessage = (event) => resolve(event.data);
      port1.onmessageerror = () => resolve();
      mobile.postMessage("north-public-assets", [port2]);
    });
  } finally {
    clearTimeout(timer);
    port1.close();
  }
}
async function reuse(cache, request, assets) {
  const path = request.url.slice(scope.length).split("?")[0];
  const type = path === "mobile.css" ? "text/css" : path === "planner.worker.js" || path === "assets/browser-plan.js" ? "text/javascript" : path.startsWith("assets/") && path.endsWith(".json") ? "application/json" : null;
  if (!type || typeof assets[path] !== "string") return false;
  const bytes = new TextEncoder().encode(assets[path]);
  const digest = await self.crypto.subtle.digest("SHA-256", bytes);
  if ("sha256-" + btoa(String.fromCharCode(...new Uint8Array(digest))) !== request.integrity)
    return false;
  await cache.put(request, new Response(bytes, {
    headers: { "Content-Type": type + ";charset=utf-8" }
  }));
  return true;
}
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      const assets = await inlineFiles().catch(() => null);
      const fetchList = [];
      for (const [url, integrity] of files) {
        const request = new Request(url, {
          integrity,
          redirect: "error",
          cache: url.includes("?v=") ? "default" : "no-cache"
        });
        if (assets && await reuse(cache, request, assets).catch(() => false)) continue;
        fetchList.push(request);
      }
      try {
        await cache.addAll(fetchList);
      } catch (error) {
        if (assets) await caches.delete(name).catch(() => {
        });
        throw error;
      }
      await self.skipWaiting();
    })()
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      const keys = await caches.keys();
      const old = keys.filter((key) => key.startsWith(prefix) && key !== name);
      await Promise.all(old.map((key) => caches.delete(key)));
      if (!old.length || !self.clients.matchAll) return;
      const tabs = await self.clients.matchAll({ type: "window" }).catch(() => []);
      for (const tab of tabs) {
        const page = tab.url.split(/[?#]/)[0];
        if (!embeddedPage(page) && page !== scope + "opening.html") continue;
        try {
          tab.postMessage({ type: "north-planner-ready", version: "0c6ad5845076" });
        } catch {
        }
      }
    })()
  );
});
function cacheKey(request) {
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  const url = new URL(request.url);
  url.hash = "";
  if (request.mode === "navigate") {
    url.search = "";
    if (url.pathname.endsWith("/")) url.pathname += "index.html";
    if (!url.pathname.endsWith(".html")) return;
  } else {
    url.searchParams.delete("retry");
  }
  if (files.has(url.href)) return url.href;
}
function embeddedPage(url) {
  return url === scope + "mobile.html" || url === scope + "land9.html";
}
async function mobilePage(request) {
  const standard = new URL("opening.html", scope);
  let saved;
  try {
    saved = await caches.match(standard.href, { cacheName: name });
  } catch {
  }
  if (!saved) return fetch(request);
  const tool = new URL(request.url).searchParams.get("tool");
  if (tool) standard.searchParams.set("tool", tool);
  standard.searchParams.set("standard", "1");
  standard.searchParams.set("offline", "1");
  const controller = new AbortController();
  let timer;
  async function firstScreen() {
    const live = await fetch(request, { signal: controller.signal, cache: "no-cache" });
    if (live.status !== 200 || live.redirected || !live.body) return;
    const probe = live.clone().body.getReader();
    try {
      const decoder = new TextDecoder();
      let prefix2 = "";
      let remaining = 16 * 1024;
      while (remaining > 0) {
        const { done, value } = await probe.read();
        if (done) break;
        const bytes = value.subarray(0, remaining);
        remaining -= bytes.length;
        prefix2 += decoder.decode(bytes, { stream: true });
        if (prefix2.includes('<\/script><style id="north-inline-css">')) return live;
      }
    } finally {
      probe.cancel().catch(() => {
      });
    }
  }
  const deadline = new Promise((resolve) => {
    timer = setTimeout(resolve, 1800);
  });
  try {
    const live = await Promise.race([firstScreen(), deadline]);
    if (live) return live;
  } catch {
  } finally {
    clearTimeout(timer);
  }
  controller.abort();
  return Response.redirect(standard.href);
}
async function serve(request, key) {
  let saved;
  try {
    saved = await caches.match(key, { cacheName: name });
  } catch {
  }
  if (!saved) return fetch(request);
  if (request.mode === "navigate" && key === scope + "opening.html" && new URL(request.url).searchParams.get("offline") === "1") return saved;
  if (request.mode !== "navigate") {
    if (!new URL(request.url).searchParams.has("retry")) return saved;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 1800);
    try {
      const live = await fetch(request, {
        integrity: files.get(key),
        redirect: "error",
        signal: controller.signal
      });
      return live.status === 200 ? live : saved;
    } catch {
      return saved;
    } finally {
      clearTimeout(timeout);
    }
  }
  if (request.cache !== "reload" && request.cache !== "no-cache") {
    const params = new URL(request.url).searchParams;
    const keys = Array.from(params.keys());
    if (key === scope + "index.html" && keys.every((k) => ["from", "isappinstalled", "scene", "clicktime", "enterid"].includes(k)))
      return saved;
    const source = (request.referrer || "").split(/[?#]/, 1)[0];
    if (key === scope + "opening.html" && (source === scope || source === scope + "index.html") && keys.length === 1 && keys[0] === "tool")
      return saved;
  }
  const abort = new AbortController();
  let timer;
  const deadline = new Promise((resolve) => {
    timer = setTimeout(() => {
      resolve(saved);
      abort.abort();
    }, 1800);
  });
  async function online() {
    const live = await fetch(request, { signal: abort.signal, cache: "no-cache" });
    if (live.status === 200 && !live.redirected && (await live.clone().text()).includes("</html>"))
      return live;
    return saved;
  }
  try {
    return await Promise.race([online(), deadline]);
  } catch {
  } finally {
    clearTimeout(timer);
  }
  return saved;
}
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.mode === "navigate" && request.method === "GET" && embeddedPage(request.url.split(/[?#]/, 1)[0])) {
    event.respondWith(mobilePage(request));
    return;
  }
  const key = cacheKey(event.request);
  if (key) event.respondWith(serve(event.request, key));
});
