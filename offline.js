var define_MANIFEST_default = [["index.html", "GyPReM6Wieih+PD1ZkpwUSDiNsG4/FNFZnQH/MGqOFE="], ["opening.html", "i3S5/Fp63KhHVLiF3bm/WwQVDiRV8mzcYITlXFBYqLw="], ["mobile.css?v=2460bcfb4930", "JGC8+0kwJPTvyhZJFZe2T2IGdWf1+BJY88PunRTeUd4="], ["assets/browser-plan.js?v=c78cc449e039", "x4zESeA5453ZoPCp6XFr4VoTPJOKYLlQys0IuHm35Uc="], ["planner.worker.js?v=66cd3d01dcdf", "Zs09AdzfZyYjGQov8BKXb1GQsjGGYJY4nxI3llRkRpA="], ["assets/seasons-1DH91kQv.js", "eInE81w6u4lVCifHvwOeL3ftUsAGnrMN1E9NdP+Jk8A="], ["assets/s19-CXPE4ApV.js", "eIUOoPCFStFCRYYjhYyDt7kv5rg5I84eor+mDhfFp9Y="], ["assets/s18-tbeJIu8I.js", "Cf9CFt4HIyHb+T3NzlrRNvNQe0nzVPSZ9kqGuxAqySQ="], ["assets/s17-Z7zLz2d-.js", "UZykmA5MkkfOcF4D87lsENWGvxK/E9IAtaOpgcQj1VE="], ["fenglang/index.html", "SSQhgCBfHfxc+vyGs8tdjRZaWutRkoOvLTaSghzVqT8="]];
const scope = self.registration.scope;
const prefix = "s19:" + scope + ":";
const name = prefix + "ef44110acdbe";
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
