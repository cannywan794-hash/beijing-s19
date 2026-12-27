var define_MANIFEST_default = [["index.html", "mCymXMqyOgb2pBPE50/UavR9Nlm5/Jkm/Dxm/pnxqqs="], ["opening.html", "CxkUeLJAxtR8qFGLOXuVqtpKH0aGqlI7ayZKn8gx+k4="], ["seal.svg", "LHI2vdcDXyUjl8M1Oa/OQXqzSIvauwalmk/rOA03rVU="], ["mobile.css?v=28843620148b", "KIQ2IBSL+k/R8wIuB9fYewWsgPuf5PIfKSQd+eWblUE="], ["assets/browser-plan.js?v=f1bbe54c0fe2", "8bvlTA/ieC16qGQPPfSe9ViyuH5j9GlP2dnrrbxDeXY="], ["planner.worker.js?v=1121eb1d5bb7", "ESHrHVu3UyFQhI1DmX3w7VFNZNYcxjf85nxX/a2gjvs="], ["assets/seasons-1DH91kQv.json", "1rgxKVImnA6iIfA3YCPn43B6Ww2Un4jSPiQwumd+bFA="], ["assets/s19-CXPE4ApV.json", "H9eFPki59wh5+q03svxq0sCe4hDe04vUvXGv3BycLHk="], ["assets/s18-tbeJIu8I.json", "FTXLjtkFy3NzJ/RWaGox8ioQJsbDn9V2fzdHSIrNTAE="], ["assets/s17-Z7zLz2d-.json", "kd2jLW4mUGui65NhCW9OX4eAr0JLeVHmNaUyOgwZfxs="], ["fenglang/index.html", "SSQhgCBfHfxc+vyGs8tdjRZaWutRkoOvLTaSghzVqT8="]];
const scope = self.registration.scope;
const prefix = "s19:" + scope + ":";
const name = prefix + "0e6007c3630c";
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
    url.searchParams.delete("retry");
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
