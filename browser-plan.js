// Older saved pages expect a streamed response. Current forms use run()
// directly so the result need not be encoded, buffered and parsed again.
window.northPlan = (toolId, options) => {
  const encoder = new TextEncoder();
  let cancel;
  const stream = new ReadableStream({
    start(controller) {
      cancel = window.northPlan.run(
        toolId,
        options,
        (data) => {
          controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
          if (data.type !== "progress") controller.close();
        },
        (error) => controller.error(error),
      );
    },
    cancel: () => cancel(),
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8" },
  });
};

window.northPlan.run = (toolId, { body, signal }, receive, reject) => {
  const url = new URL("./planner.worker.js", document.baseURI);
  const request = { toolId, body: JSON.parse(body) };
  let engine, timer;
  let done = false;
  const dispose = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    if (engine) engine.terminate();
    signal.removeEventListener("abort", stop);
  };
  function stop() {
    if (done) return;
    dispose();
    if (reject) reject(new DOMException("已停止", "AbortError"));
  }
  function send(data) {
    if (done) return;
    if (data.type !== "progress") dispose();
    receive(data);
  }
  function fail(message) {
    if (done) return;
    dispose();
    if (reject) reject(Error(message));
    else receive({ type: "error", code: "network_error", message });
  }

  async function inline() {
    if (engine) engine.terminate();
    engine = null;
    clearTimeout(timer);
    // The retry URL also avoids a previously failed module cache entry.
    if (!window.northInlinePlan) {
      const downloadStatus = (text) =>
        send({
          type: "progress",
          progress: { evaluated: 0, iteration: 0, total: 1 },
          text,
        });
      if (document.documentElement.hasAttribute("data-embedded"))
        downloadStatus("正在下载计算模块，下载完会自动开始规划…");
      url.searchParams.set("retry", Date.now() + "-page");
      const unavailable = () =>
        fail("计算模块加载失败，请检查网络后重新规划。");
      // The embedded loader owns its idle deadline while the HTML streams.
      if (!document.documentElement.hasAttribute("data-embedded"))
        timer = setTimeout(unavailable, 15000);
      try {
        await import(url.href);
      } catch {
        return unavailable();
      }
      clearTimeout(timer);
      if (done) return;
      if (!window.northInlinePlan) return unavailable();
    }
    await window.northInlinePlan(request, send, signal);
  }
  // Retry only during startup. Once the worker reports progress a search
  // may legitimately take a long time on a phone, and must not restart.
  function launch(retry) {
    if (retry) url.searchParams.set("retry", Date.now());
    let started = false;
    let worker;
    try {
      worker = engine = new Worker(url.href);
    } catch {
      return inline();
    }
    const interrupted = (event) => {
      if (done || worker !== engine) return;
      event?.preventDefault?.();
      clearTimeout(timer);
      if (started) return fail("计算中断，请重新规划。");
      if (retry) return inline();
      worker.terminate();
      launch(true);
    };
    timer = setTimeout(interrupted, 15000);
    worker.onerror = worker.onmessageerror = interrupted;
    worker.onmessage = ({ data }) => {
      if (done || worker !== engine) return;
      started = true;
      clearTimeout(timer);
      send(data);
    };
    try {
      worker.postMessage(request);
    } catch {
      interrupted();
    }
  }
  if (signal.aborted) stop();
  else {
    signal.addEventListener("abort", stop, { once: true });
    if (document.documentElement.hasAttribute("data-embedded")) inline();
    else launch(false);
  }
  return dispose;
};
