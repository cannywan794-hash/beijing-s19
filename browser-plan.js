// Run one planner per request. Only the planning transport is replaced.
// Stopping a long search also interrupts a worker inside synchronous code.
window.northPlan = (toolId, { body, signal }) => {
  const engine = new Worker(new URL("./planner.worker.js", document.baseURI));
  const encoder = new TextEncoder();
  let done = false;
  const dispose = () => {
    done = true;
    engine.terminate();
    signal.removeEventListener("abort", stop);
  };
  const stop = () => {
    if (!done) {
      dispose();
      controller.error(new DOMException("已停止", "AbortError"));
    }
  };
  let controller;
  const stream = new ReadableStream({
    start(c) {
      controller = c;
      if (signal.aborted) return stop();
      signal.addEventListener("abort", stop, { once: true });
      engine.onmessage = ({ data }) => {
        if (done) return;
        c.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
        if (data.type !== "progress") {
          dispose();
          c.close();
        }
      };
      engine.onerror = () => {
        if (!done) {
          dispose();
          c.error(Error("计算模块加载失败，请刷新后重试。"));
        }
      };
      engine.postMessage({ toolId, body: JSON.parse(body) });
    },
    cancel: dispose,
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8" },
  });
};
