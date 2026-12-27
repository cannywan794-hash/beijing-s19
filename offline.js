var define_MANIFEST_default = [["index.html", "GyPReM6Wieih+PD1ZkpwUSDiNsG4/FNFZnQH/MGqOFE="], ["opening.html", "wXz75AEInN3dP2dySswkmJ6pyMB7f0I+uq42ft9tsuk="], ["mobile.css?v=d6850080cd3a", "1oUAgM06qPCDUiZpfdw7SG7kQ4iYgbJEuX0YA0LXNUs="], ["assets/browser-plan.js?v=e9979489e255", "6ZeUieJV3izg3vHtzafmLAgTQ7iVVeYJbRgTlGOGW5s="], ["planner.worker.js?v=7d75064894a9", "fXUGSJSpu23eKCdEqCubhpUTWhZvazK/3Z7DHwk5plU="], ["assets/seasons-1DH91kQv.js", "eInE81w6u4lVCifHvwOeL3ftUsAGnrMN1E9NdP+Jk8A="], ["assets/s19-CXPE4ApV.js", "eIUOoPCFStFCRYYjhYyDt7kv5rg5I84eor+mDhfFp9Y="], ["assets/s18-tbeJIu8I.js", "Cf9CFt4HIyHb+T3NzlrRNvNQe0nzVPSZ9kqGuxAqySQ="], ["assets/s17-Z7zLz2d-.js", "UZykmA5MkkfOcF4D87lsENWGvxK/E9IAtaOpgcQj1VE="], ["fenglang/index.html", "SSQhgCBfHfxc+vyGs8tdjRZaWutRkoOvLTaSghzVqT8="]];
const scope = self.registration.scope;
const prefix = "s19:" + scope + ":";
const name = prefix + "a7829608498b";
const files = new Map(
  define_MANIFEST_default.map(([file, integrity]) => [
    new URL(file, scope).href,
    "sha256-" + integrity
  ])
);
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(name);
      await cache.addAll(
        Array.from(
          files,
          ([url, integrity]) => new Request(url, {
            integrity,
            redirect: "error",
            cache: url.includes("?v=") ? "default" : "no-cache"
          })
        )
      );
      await self.skipWaiting();
    })()
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((key) => key.startsWith(prefix) && key !== name).map((key) => caches.delete(key))
      );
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
    if (url.searchParams.has("retry")) return;
  }
  if (files.has(url.href)) return url.href;
}
async function serve(request, key) {
  let saved;
  try {
    saved = await caches.match(key, { cacheName: name });
  } catch {
  }
  if (!saved) return fetch(request);
  if (request.mode !== "navigate") return saved;
  if (key === scope + "index.html" && request.cache !== "reload" && request.cache !== "no-cache" && !new URL(request.url).search)
    return saved;
  const abort = new AbortController();
  let timer;
  const deadline = new Promise((resolve) => {
    timer = setTimeout(() => {
      resolve(saved);
      abort.abort();
    }, 1800);
  });
  async function online() {
    const live = await fetch(request, { signal: abort.signal });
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
  const key = cacheKey(event.request);
  if (key) event.respondWith(serve(event.request, key));
});
