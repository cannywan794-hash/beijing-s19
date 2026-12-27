// Retry only during startup. Once the worker reports progress a search
// may legitimately take a long time on a phone, and must not restart.
window.northPlan = (toolId, { body, signal }) => {
  const url = new URL("./planner.worker.js", document.baseURI);
  const encoder = new TextEncoder();
  const request = { toolId, body: JSON.parse(body) };
  let engine, controller, timer;
  let done = false;
  const dispose = () => {
    done = true;
    clearTimeout(timer);
    if (engine) engine.terminate();
    signal.removeEventListener("abort", stop);
  };
  const stop = () => {
    if (!done) {
      dispose();
      controller.error(new DOMException("已停止", "AbortError"));
    }
  };
  function launch(retry) {
    if (retry) url.searchParams.set("retry", Date.now());
    let started = false;
    let worker;
    try {
      worker = engine = new Worker(url.href);
    } catch {
      dispose();
      controller.error(Error("此浏览器无法启动计算模块，请用系统浏览器打开。"));
      return;
    }
    const fail = () => {
      if (done || worker !== engine) return;
      clearTimeout(timer);
      if (!started && !retry) {
        worker.terminate();
        launch(true);
        return;
      }
      dispose();
      controller.error(
        Error(
          started
            ? "计算中断，请重新规划。"
            : "计算模块加载失败，请检查网络后重新规划。",
        ),
      );
    };
    timer = setTimeout(fail, 15000);
    worker.onerror = fail;
    worker.onmessage = ({ data }) => {
      if (done || worker !== engine) return;
      started = true;
      clearTimeout(timer);
      controller.enqueue(encoder.encode(JSON.stringify(data) + "\n"));
      if (data.type !== "progress") {
        dispose();
        controller.close();
      }
    };
    worker.postMessage(request);
  }
  const stream = new ReadableStream({
    start(c) {
      controller = c;
      if (signal.aborted) return stop();
      signal.addEventListener("abort", stop, { once: true });
      launch(false);
    },
    cancel: dispose,
  });
  return new Response(stream, {
    headers: { "content-type": "application/x-ndjson; charset=utf-8" },
  });
};
