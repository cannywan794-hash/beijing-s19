var define_MANIFEST_default = [["index.html", "ErsCotHqZJCYFjo67Q24NWZ7FArmUleQqrZ3UW22Y0Y="], ["opening.html", "y9NpTz6jNm2Qff9/JWrU2zKPVO2vYKfczNR10qSlJ0U="], ["seal.svg", "LHI2vdcDXyUjl8M1Oa/OQXqzSIvauwalmk/rOA03rVU="], ["mobile.css?v=fca7f6de7164", "/Kf23nFkPpp6Mu27+s5IYNTk1hhqbk8f0uV6ZGLUGnU="], ["assets/browser-plan.js?v=b0587972ab8b", "sFh5cquLgNcXq0pKJopTU6GHogQMpK6bNeuYX45vh6o="], ["planner.worker.js?v=0d1369227f70", "DRNpIn9wFPmqAbrA9J2hW0PZKTL6pwfxn/VRE1vR48w="], ["assets/seasons-1DH91kQv.json", "1rgxKVImnA6iIfA3YCPn43B6Ww2Un4jSPiQwumd+bFA="], ["assets/s19-CXPE4ApV.json", "H9eFPki59wh5+q03svxq0sCe4hDe04vUvXGv3BycLHk="], ["assets/s18-tbeJIu8I.json", "FTXLjtkFy3NzJ/RWaGox8ioQJsbDn9V2fzdHSIrNTAE="], ["assets/s17-Z7zLz2d-.json", "kd2jLW4mUGui65NhCW9OX4eAr0JLeVHmNaUyOgwZfxs="], ["fenglang/index.html", "ZGzs213hRu+vqV0wgQG4r/AOaoHRXAava6NTgfkA5g8="]];
const scope = self.registration.scope;
const prefix = "s19:" + scope + ":";
const name = prefix + "2076236670c5";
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
    const live = await fetch(request, { signal: controller.signal });
    if (live.status !== 200 || live.redirected || !live.body) return;
    const probe = live.clone().body.getReader();
    try {
      const decoder = new TextDecoder();
      let prefix2 = "";
      while (prefix2.length < 1024) {
        const { done, value } = await probe.read();
        if (done) break;
        prefix2 += decoder.decode(value.subarray(0, 1024), { stream: true });
        if (prefix2.includes('id="reload"')) return live;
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
  const request = event.request;
  if (request.mode === "navigate" && request.method === "GET" && request.url.split(/[?#]/, 1)[0] === scope + "mobile.html") {
    event.respondWith(mobilePage(request));
    return;
  }
  const key = cacheKey(event.request);
  if (key) event.respondWith(serve(event.request, key));
});
