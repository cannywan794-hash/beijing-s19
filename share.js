(() => {
  const url = "https://cannywan794-hash.github.io/beijing-s19/";
  const root = new URL(
    (document.currentScript && document.currentScript.dataset.siteRoot) || ".",
    (document.currentScript && document.currentScript.src) || document.baseURI,
  );
  const panel = document.createElement("dialog");
  panel.className = "north-share";
  panel.setAttribute("aria-labelledby", "shareTitle");
  panel.innerHTML = `<form method="dialog"><strong id="shareTitle">分享开荒指引</strong><button aria-label="关闭">×</button></form>
 <a href="${root}assets/share.png" download="2A北境-S19开荒指引.png"><img data-src="${root}assets/share.png" alt="2A北境 S19 开荒指引，扫码打开首页" loading="lazy">保存分享图</a>
 <p>也可长按图片保存。扫码进入首页，进度保存在各自设备。</p>
 <input readonly aria-label="分享链接" value="${url}">
 <div><button type="button" data-copy>复制链接</button><button type="button" data-system>系统分享</button></div>
 <span role="status"></span>`;
  document.body.append(panel);
  const status = panel.querySelector("[role=status]"),
    field = panel.querySelector("input");
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-share]")) {
      status.textContent = "";
      const poster = panel.querySelector("img");
      if (!poster.hasAttribute("src")) poster.src = poster.dataset.src;
      panel.showModal();
      // The home link also works before this script arrives. Suppress the
      // direct download only after successfully opening the sharing panel.
      e.preventDefault();
      panel.scrollTop = 0;
    }
  });
  panel.querySelector("[data-copy]").onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = "已复制首页链接";
    } catch {
      field.focus();
      field.select();
      status.textContent = "已选中链接，请长按或用快捷键复制";
    }
  };
  const system = panel.querySelector("[data-system]");
  system.hidden = !navigator.share;
  system.onclick = async () => {
    try {
      await navigator.share({ title: "2A北境 · S19 开荒指引", url });
    } catch (err) {
      if (err.name !== "AbortError")
        status.textContent = "请复制链接或保存分享图";
    }
  };
  panel.addEventListener("click", (e) => {
    if (e.target === panel && !panel.matches(":hover")) panel.close();
  });
})();
