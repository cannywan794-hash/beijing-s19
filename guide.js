"use strict";
(() => {
  const byId = (id) => document.getElementById(id);
  const stages = {
    "opening-simulator": [
      "落地推演",
      "第 1—10 章",
      "选择当前章节，配置队伍后逐次推演打地。",
      "chapter1112",
    ],
    chapter1112: [
      "首日开荒指引",
      "第 11—12 章",
      "升七本 · 建筑与科技 · 首日屯田",
      "chapter13",
    ],
    chapter13: [
      "次日开荒指引",
      "第 13 章",
      "升级军营 · 内城地况 · 远征奖励",
      "chapter1415",
    ],
    chapter1415: [
      "第三天开荒指引",
      "第 14—15 章",
      "升九本 · 国都迁城 · 职业收益",
      "chapter1617",
    ],
    chapter1617: [
      "第四天开荒指引",
      "第 16—17 章",
      "升十本 · 练级时间 · 冲榜规划",
    ],
    land9: [
      "出生州九级地",
      "行军查询",
      "选择赛季，填入主城坐标，按距离或行军时间查地。",
    ],
    upgrades: [
      "升级消耗速查",
      "资源查询",
      "选择赛季和目标等级，查看建筑或科技的资源消耗。",
    ],
  };
  const tips = {
    当前状态:
      "按游戏当前数值填写。木、铁、石以万为单位，已领取的奖励计入库存。",
    第11章剩余任务: "对照任务列表，勾选已领奖的项目，未完成的建筑填当前等级。",
    第12章剩余任务: "补全四座资源建筑的等级，并确认已学阵法。",
    职业与屯田: "选择当前职业。已用的屯田、军屯不要重复填写。",
    赛季额外资源: "只填尚未计入库存的奖励，没有就保持为 0。",
    剩余任务: "勾选已领奖的项目，其余建筑与科技按当前等级填写。",
    内城产量变化: "核对当前和预计地况，规划会据此调整每小时产量。",
    建筑与科技: "对照第二座建筑和当前科技等级。决水下邳不要求精训营任务。",
    第14章完成情况: "已领取的奖励不会再发一次。按实际任务进度勾选。",
    迁城状态: "选择国都占领情况和迁城进度，确认俸禄是否已领。",
    练级计算器: "可先算出达到目标等级的时间，已知练级时间也可以跳过这一步。",
    后续补给: "核对后续每天可用的补给，已计入库存的资源无需再填。",
    规划设置: "确认库存结算日期和时间。",
  };
  tips["赛季限定额外资源"] = tips["赛季额外资源"];
  const tools = document.createElement("dialog");
  tools.className = "north-tools";
  tools.innerHTML =
    '<form method="dialog"><b>开荒工具箱</b><button aria-label="关闭工具箱">×</button></form>' +
    Object.entries(stages)
      .map(
        ([id, [title, subtitle]]) =>
          '<a href="./opening.html?tool=' +
          id +
          '">' +
          title +
          "<small>" +
          subtitle +
          "　›</small></a>",
      )
      .join("") +
    '<a href="./fenglang/">封狼居胥图鉴<small>历史资料　›</small></a>';
  document.body.append(tools);
  byId("northTools").onclick = () => tools.showModal();
  byId("northHelp").onclick = () =>
    document.querySelector(".offline-help")?.showModal();
  byId("northSessions").onclick = () => {
    if (document.body.classList.contains("sessions-open"))
      byId("sessionClose").click();
    else byId("sessionOpen").click();
  };
  let dispose = () => {};
  let first = true;
  window.northGuide = (id, session) => {
    dispose();
    const mount = byId("toolMount"),
      shell = mount.parentElement;
    if (first && document.body.classList.contains("sessions-open"))
      byId("sessionClose").click();
    first = false;
    const controller = new AbortController(),
      { signal } = controller;
    const nodes = [];
    const make = (tag, name, html, after = false) => {
      const node = document.createElement(tag);
      node.className = name;
      node.innerHTML = html;
      if (after) mount.after(node);
      else mount.before(node);
      nodes.push(node);
      return node;
    };
    dispose = () => {
      controller.abort();
      nodes.forEach((n) => n.remove());
      shell.classList.remove("north-steps", "north-all", "north-result");
    };
    const [title, subtitle, detail, next] = stages[id];
    document.title = title + " · 2A北境";
    const nextLink = next
      ? '<a class="north-next" href="./opening.html?tool=' +
        next +
        '">下一阶段 · ' +
        stages[next][1] +
        "　›</a>"
      : '<a class="north-next" href="./#guide">返回阶段选择　›</a>';
    make(
      "header",
      "north-banner",
      "<div>三国 · 谋定天下　 —　 S19 决水下邳</div><h1>" +
        title +
        "</h1><p>" +
        subtitle +
        "　·　" +
        detail +
        "</p>",
    );
    const stack = mount.querySelector(".calc-grid > .stack:first-child");
    if (!stack || !id.startsWith("chapter")) {
      if (next) make("div", "north-transition", nextLink, true);
      return;
    }
    const submit = mount.querySelector("#calculate,#c13Calculate"),
      output = mount.querySelector("#result,#c13Result");
    const key = "north:steps:1:" + session + ":" + id;
    let restored = {};
    try {
      restored = JSON.parse(localStorage.getItem(key)) || {};
    } catch {}
    const finished = new Set(restored.done || []);
    const ready = () =>
      output.classList.contains("show") &&
      !output.hidden &&
      output.dataset.state !== "stale";
    let current = restored.at || "",
      all = false,
      waiting = false,
      cards = [];
    const side = make(
      "aside",
      "north-progress",
      '<div><strong>开荒进度</strong><b></b></div><progress max="100"></progress><nav aria-label="开荒步骤"></nav><button type="button" data-mode>展开全部</button>',
    );
    const nav = side.querySelector("nav"),
      mode = side.querySelector("[data-mode]");
    const strip = make(
      "div",
      "north-strip",
      '<b></b><span></span><button type="button" aria-expanded="false">步骤清单</button>',
    );
    const stripButton = strip.querySelector("button");
    const foot = make(
      "div",
      "north-foot",
      '<p></p><div><button type="button" data-prev>上一步</button><button type="button" class="north-next" data-next>下一步</button>' +
        nextLink +
        "</div>",
      true,
    );
    const pane = document.createElement("div");
    pane.className = "north-pane";
    strip.before(pane);
    pane.append(strip, mount, foot);
    signal.addEventListener("abort", () => pane.replaceWith(mount));
    const prev = foot.querySelector("[data-prev]"),
      forward = foot.querySelector("[data-next]");
    const names = () =>
      cards.map((c) =>
        c.querySelector("h2").textContent.replace(/[?？\s]/g, ""),
      );
    const persist = () => {
      try {
        localStorage.setItem(
          key,
          JSON.stringify({ at: current, done: [...finished] }),
        );
      } catch {}
    };
    const show = (name, scroll = true) => {
      cards = [...stack.querySelectorAll(":scope > .in-card:not([hidden])")];
      const labels = names();
      if (!labels.length) return;
      const hasResult = ready(),
        result = name === "规划结果" && hasResult;
      const i = result ? labels.length : Math.max(0, labels.indexOf(name));
      current = result ? "规划结果" : labels[i];
      cards.forEach((c, j) =>
        c.classList.toggle("north-away", !all && i !== j),
      );
      shell.classList.toggle("north-steps", !all);
      shell.classList.toggle("north-all", all);
      shell.classList.toggle("north-result", result && !all);
      mode.textContent = all ? "分步填写" : "展开全部";
      side.classList.remove("expanded");
      stripButton.setAttribute("aria-expanded", "false");
      const pct = hasResult
        ? 100
        : Math.round(
            (labels.filter((s) => finished.has(s)).length /
              (labels.length + 1)) *
              100,
          );
      side.querySelector("b").textContent = pct + "%";
      side.querySelector("progress").value = pct;
      nav.replaceChildren();
      [...labels, "规划结果"].forEach((s, j) => {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.step = s;
        const active = j === i && !all;
        const done = hasResult || finished.has(s);
        if (active) button.setAttribute("aria-current", "step");
        if (done) button.className = "done";
        button.disabled = j === labels.length && !hasResult;
        button.innerHTML =
          "<i>" +
          (done && !active ? "✓" : j + 1) +
          "</i><span></span><small>" +
          (active
            ? result
              ? "已完成"
              : "进行中"
            : done
              ? "已完成"
              : "未完成") +
          "</small>";
        button.querySelector("span").textContent = s;
        nav.append(button);
      });
      strip.querySelector("b").textContent = all ? "全部参数" : current;
      strip.querySelector("span").textContent = all
        ? subtitle
        : "第 " + (i + 1) + " / " + (labels.length + 1) + " 步";
      stripButton.textContent = all
        ? "分步填写"
        : matchMedia("(max-width:850px)").matches
          ? "步骤清单"
          : "展开表单";
      prev.textContent = i === 0 ? "切换阶段" : "上一步";
      forward.textContent = i === labels.length - 1 ? "开始规划" : "下一步　→";
      forward.disabled = submit.disabled;
      forward.hidden = result;
      foot.querySelector("a").hidden = !result;
      foot.querySelector("p").textContent = result
        ? "按时间轴执行。库存或任务进度发生变化时，返回相应步骤重新计算。"
        : tips[current] || "请核对当前进度后继续。";
      persist();
      if (scroll) {
        window.scrollTo({ top: 0, behavior: "instant" });
        strip.tabIndex = -1;
        strip.focus({ preventScroll: true });
      }
    };
    nav.onclick = (e) => {
      const b = e.target.closest("button");
      if (b) {
        all = false;
        show(b.dataset.step);
      }
    };
    mode.onclick = () => {
      all = !all;
      show(current);
    };
    stripButton.onclick = () => {
      if (all) return mode.click();
      if (matchMedia("(max-width:850px)").matches) {
        stripButton.setAttribute(
          "aria-expanded",
          String(side.classList.toggle("expanded")),
        );
      } else mode.click();
    };
    prev.onclick = () => {
      let i = current === "规划结果" ? cards.length : names().indexOf(current);
      if (i > 0) show(names()[i - 1]);
      else location.href = "./#guide";
    };
    forward.onclick = () => {
      const labels = names(),
        i = labels.indexOf(current);
      if (i === 0) {
        const missing = [...cards[0].querySelectorAll("input")].find(
          (f) =>
            f.getClientRects().length &&
            !f.disabled &&
            /^[木铁石].*(库存|产量)/.test(f.getAttribute("aria-label")) &&
            (!f.value.trim() ||
              Number(f.value) < 0 ||
              (f.getAttribute("aria-label").includes("产量") &&
                Number(f.value) <= 0)),
        );
        if (missing) {
          missing.focus();
          missing.setCustomValidity(
            "请填写当前库存和每小时产量，库存可为 0，时产要大于 0。",
          );
          missing.reportValidity();
          missing.setCustomValidity("");
          return;
        }
      }
      if (i === labels.length - 1) {
        submit.click();
        return;
      }
      finished.add(current);
      show(labels[i + 1]);
    };
    mount.addEventListener(
      "keydown",
      (e) => {
        if (
          !all &&
          e.key === "Enter" &&
          e.target.matches("input") &&
          !e.isComposing &&
          !e.target.closest("dialog")
        ) {
          e.preventDefault();
          e.target.blur();
          forward.click();
        }
      },
      { signal },
    );
    submit.addEventListener(
      "click",
      () => {
        waiting = !all;
      },
      { signal },
    );
    const sync = () => {
      if (signal.aborted) return;
      if (!all && waiting && ready() && !submit.disabled) {
        waiting = false;
        show("规划结果");
        return;
      }
      if (!all && waiting && !submit.disabled) {
        const err = mount.querySelector(
          ".error-box.show,.error.show,[role=alert]:not([hidden])",
        );
        if (err?.innerText.trim()) {
          waiting = false;
          err.scrollIntoView({ block: "center" });
        }
      }
      if (forward.disabled !== submit.disabled)
        forward.disabled = submit.disabled;
      const list = stack.querySelectorAll(":scope > .in-card:not([hidden])");
      if (
        list.length !== cards.length ||
        [...list].some((c, j) => c !== cards[j]) ||
        ready() === nav.lastChild?.disabled
      )
        show(current, false);
    };
    const observer = new MutationObserver(sync);
    observer.observe(mount, {
      attributes: true,
      attributeFilter: ["hidden", "disabled", "class", "data-state"],
      childList: true,
      subtree: true,
    });
    signal.addEventListener("abort", () => observer.disconnect());
    show(current, false);
  };
})();
