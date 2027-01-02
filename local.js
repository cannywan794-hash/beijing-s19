"use strict";
// Day four saves every field present when the form is initialized. Only
// send the extra baseline levels when the player includes these branches.
window.northAdvancedRank = (() => {
  const names = ["抵魏", "御蜀", "当吴", "卫乱", "钩行阵", "偃月阵", "坚盾", "重建",
    "伐魏", "破蜀", "征吴", "讨乱"];
  const ids = names.map((_, i) => i + 20);
  const limit = id => id === 24 || id === 25 ? 1 : 10;
  const activeIds = find => ids.filter(id => id < 28 || !!find("rank" + id)?.value);
  function mount(container) {
    const box = document.createElement("div");
    box.className = "north-advanced-rank";
    box.innerHTML = '<label><input type="checkbox" id="rankAdvanced">试算进阶科技</label>' +
      '<div class="north-advanced-fields" hidden><p>填写当前等级，未研究填 0。四项抵御可升至 10 级，前六项至少各 1 级后才会试算坚盾与重建。</p>' +
      '<div class="mgrid c3">' + ids.slice(0, 8).map((id, i) =>
        '<label class="mini"><span>' + names[i] + '</span><input id="rank' + id +
        '" type="number" inputmode="numeric" min="0" max="' + limit(id) + '" value="0"></label>'
      ).join("") + '</div><p class="north-optional-note">下列科技只选游戏中已解锁的项目。可研究但尚未升级时选 0 级，未解锁保留「不计入」。</p>' +
      '<div class="mgrid c3">' + ids.slice(8).map(id =>
        '<label class="mini"><span>' + names[id - 20] + '</span><select id="rank' + id +
        '"><option value="">不计入</option>' + Array.from({length: 11}, (_, n) =>
          '<option value="' + n + '">' + n + ' 级</option>').join("") + '</select></label>'
      ).join("") + '</div></div>';
    container.append(box);
    const enabled = box.querySelector("#rankAdvanced");
    enabled.onchange = () => {
      box.querySelector(".north-advanced-fields").hidden = !enabled.checked;
    };
  }
  function validate(input, check, error) {
    const lv = input.techLevels;
    if (!lv || !(20 in lv)) return;
    for (const id of ids) if (id < 28 || id in lv)
      check(lv[id], 0, limit(id), "rank" + id, names[id - 20]);
    if (!ids.some(id => lv[id] > 0 || (id >= 28 && id in lv))) return;
    if (!(input.trainingLevel >= 1) && lv[16] == null)
      error("rankTraining", "已研究进阶科技，请核对精训营等级（至少1级）");
    for (const id of [18, 19]) if (!(lv[id] >= 1))
      error("rank" + id, "已研究进阶科技，请核对" + (id === 18 ? "固守" : "强攻") + "等级（至少1级）");
    if (lv[26] > 0 || lv[27] > 0)
      for (const id of ids.slice(0, 6)) if (!(lv[id] >= 1))
        error("rank" + id, "坚盾或重建已研究，请核对" + names[id - 20] + "等级（至少1级）");
  }
  return { ids, activeIds, mount, validate };
})();

// The original form saves all fields with an id. Render the optional orders
// before restoring the session, and omit them when the army choice changes.
const openingLabels = {
  auto: "自动安排",
  forge: "铁匠铺优先",
  batch: "铁匠铺优先，分批升科技",
  quarryTimber: "分批升科技，先石工后木工",
  quarry: "先升石工所，再升磨坊",
  lateMill: "石工所优先，磨坊最后",
  research: "先升多谋、勇武、神速",
  square: "晚升石工，早学方圆阵",
  squareTimber: "方圆阵后优先升满木工所",
  wood: "晚升石工，早升木工",
};
function openingTrialPanel(root, trials, orders, time, automatic, alternate) {
  const { day, rest } = trials;
  if (!day?.length || !rest?.length) return;
  const panel = document.createElement("details");
  panel.className = "north-opening-trial";
  panel.innerHTML =
    '<summary>首晚试算 · ' + day.length * rest.length + ' 种组合</summary>' +
    '<div class="north-orders"><p>' +
    (automatic ? '可预览两种作息的升级顺序。' : orders ? '默认预览指定顺序。' : '默认先看较早过章的顺序。') +
    '试算不会改动当前路线。</p>' +
    '<label>最高收益与最速过章<select data-trial-day></select></label>' +
    '<label>拒绝熬夜<select data-trial-rest></select></label>' +
    '<label>拒绝熬夜 · 前四块外城地<select data-trial-wood></select></label>' +
    '<div class="north-trial-grid" aria-live="polite"></div>' +
    '<button type="button" data-apply-opening>按这组安排重新规划</button></div>';
  const [normal, night, plot] = panel.querySelectorAll("select");
  const grid = panel.querySelector(".north-trial-grid");
  const apply = panel.querySelector("button");
  const selected = orders ?? (alternate ? { day: alternate, rest: alternate, wood: 0 } : automatic);
  for (const [select, rows, current] of [[normal, day, selected?.day], [night, rest, selected?.rest]]) {
    for (const key of new Set(rows.map(row => row.order)))
      select.add(new Option(openingLabels[key], key, false, key === current));
  }
  function plots(wood) {
    plot.options.length = 0;
    for (const row of rest.filter(r => r.order === night.value).sort((a,b) => a.wood - b.wood))
      plot.add(new Option(row.wood ? "第 " + row.wood + " 块木材，其余石料" : "四块石料",
        row.wood, false, row.wood === wood));
  }
  function preview() {
    const i = day.findIndex(r => r.order === normal.value);
    const j = rest.findIndex(r => r.order === night.value && r.wood === Number(plot.value));
    const a = day[i], b = rest[j];
    for (const button of panel.querySelectorAll("[data-trial-preset]")) {
      const current = button.dataset.trialDay === a.order && button.dataset.trialPreset === b.order &&
        Number(button.dataset.trialWood) === b.wood;
      button.setAttribute("aria-pressed", String(current));
    }
    grid.textContent = "";
    const row = (...cells) => {
      for (const value of cells) {
        const cell = document.createElement("span");
        cell.textContent = value;
        grid.append(cell);
      }
    };
    const milestones = [["第11章","chapter11At"],["第12章","chapter12At"],["外城完成","end"]];
    const date = time(a.end).slice(0, 5);
    const sameDay = milestones.every(([,key]) => [a, b].every(r => time(r[key]).startsWith(date)));
    const clock = t => sameDay ? time(t).slice(-5) : time(t);
    row(sameDay ? date : "进度", "收益 / 最速", "拒绝熬夜");
    for (const [label, key] of milestones) row(label, clock(a[key]), clock(b[key]));
    row("总结余", a.values[j].toLocaleString("zh-CN"), b.values[i].toLocaleString("zh-CN"));
    const note = document.createElement("small");
    note.textContent = "结算至 " + clock(Math.max(a.end, b.end)) + "，含未用补给。";
    grid.append(note);
    apply.disabled = orders?.day === a.order && orders?.rest === b.order && orders.wood === b.wood;
    apply.textContent = apply.disabled ? "已采用这组安排" : "按这组安排重新规划";
  }
  plots(selected?.rest === night.value ? selected.wood : rest[0].wood);
  if (automatic) {
    const shortcuts = document.createElement("div");
    shortcuts.className = "north-trial-shortcuts";
    function shortcut(name, choice) {
      const target = rest.find(r => r.order === choice.rest && r.wood === choice.wood);
      if (!target || !day.some(r => r.order === choice.day)) return;
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.trialPreset = choice.rest;
      button.dataset.trialDay = choice.day;
      button.dataset.trialWood = choice.wood;
      button.textContent = name;
      button.onclick = () => {
        if (root.dataset.state === "stale" || !root.contains(panel)) return;
        normal.value = choice.day;
        night.value = choice.rest;
        plots(choice.wood);
        preview();
      };
      shortcuts.append(button);
    }
    shortcut("自动安排", automatic);
    if (automatic.rest === "quarry" || alternate === "forge")
      shortcut("铁匠铺优先", { day: "forge", rest: "forge", wood: 0 });
    shortcut("科技优先", { day: "research", rest: "research", wood: 0 });
    if (automatic.rest !== "batch" && automatic.rest !== "quarry")
      shortcut("分批升级", { day: "batch", rest: "batch", wood: 0 });
    normal.closest("label").before(shortcuts);
  }
  preview();
  panel.oninput = e => e.stopPropagation();
  panel.onchange = e => {
    e.stopPropagation();
    if (root.dataset.state === "stale" || e.target.disabled) return;
    if (e.target === night) plots(Number(plot.value));
    preview();
  };
  apply.onclick = () => {
    if (apply.disabled || root.dataset.state === "stale" || !root.contains(panel)) return;
    root.dispatchEvent(new CustomEvent("north:apply-orders", { bubbles: true,
      detail: { day: normal.value, rest: night.value, wood: Number(plot.value) } }));
  };
  return panel;
}

window.northOpeningFields = () => {
  const field = (id, title, values) =>
    '<label for="' + id + '">' + title + '</label><select id="' + id + '">' +
    values.map(k => '<option value="' + k + '">' + openingLabels[k] + '</option>').join("") +
    '</select>';
  return '<details id="northOpening" class="compact-details" hidden>' +
    '<summary>首晚安排<small>自动安排</small></summary><div class="north-orders">' +
    '<div id="openingPolicyRow"><label for="openingPolicy">自动选序</label>' +
    '<select id="openingPolicy"><option value="reference">参考原站样例</option>' +
    '<option value="local">优先本地搜索</option></select>' +
    '<p>参考顺序按样例推算，可能晚过章。想比较其他顺序，可选本地搜索或在下方指定。</p></div>' +
    field("openingDay", "最高收益与最速过章", ["auto","forge","batch","quarry","lateMill","research","quarryTimber"]) +
    field("openingRest", "拒绝熬夜", ["auto","forge","batch","quarry","research","square","squareTimber","wood"]) +
    '<div id="openingPlot" hidden><label for="openingWood">拒绝熬夜 · 前四块外城地</label>' +
    '<select id="openingWood"><option value="0">四块石料</option>' +
    [1,2,3,4].map(n => '<option value="' + n + '">第 ' + n + ' 块木材，其余石料</option>').join("") +
    '</select></div><p>00:00 后休息到 07:00。指定顺序会限制自动搜索，可能晚过章。</p>' +
    '<button type="button" class="secondary" data-auto-opening>恢复自动安排</button></div></details>';
};
window.northOpeningInput = input => {
  if (input.start >= input.morning || input.levels.palace !== 6 ||
      input.career !== "store" || input.militaryCount !== 2 || input.militaryMode !== "WI" ||
      input.goosePriority === false || input.review || input.reviewLandCount) return {};
  const get = id => document.getElementById(id).value;
  const day = get("openingDay"), rest = get("openingRest");
  if (day === "auto" && rest === "auto")
    return get("openingPolicy") === "local" ? { localOpening: true } : {};
  return { openingOrders: { day, rest, wood: rest === "auto" ? 0 : Number(get("openingWood")) } };
};
// Keep one in-flight or decoded copy per asset. A failed dynamic import
// can stay rejected in the browser's module cache until the URL changes.
(() => {
  const cached = new Map();
  const attempts = new Map();
  window.northAsset = (name, decode = (data) => data) => {
    if (cached.has(name)) return cached.get(name);
    const url = new URL("./assets/" + name, document.baseURI);
    const attempt = attempts.get(name) || 0;
    if (attempt) url.searchParams.set("retry", attempt);
    let timer;
    // Embedded tables wait behind the engine in a single response. Their
    // loader tracks stalled downloads, including when a backup is running.
    let request = import(url.href);
    if (!document.documentElement.hasAttribute("data-embedded")) {
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error("下载超时")), 15000);
      });
      request = Promise.race([request, timeout]);
    }
    const data = request
      .then((module) => decode(module.default))
      .catch(() => {
        cached.delete(name);
        attempts.set(name, attempt + 1);
        throw Error("地图加载失败，请检查网络后再点「开始查询」。");
      })
      .finally(() => clearTimeout(timer));
    cached.set(name, data);
    return data;
  };

  window.northUpgradeTable = (status, ready) => {
    const read = () => {
      status.textContent = "正在读取数据…";
      window.northAsset("seasons-1DH91kQv.js").then(ready, () => {
        if (!status.isConnected) return;
        status.textContent = "升级数据加载失败，请检查网络。";
        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "secondary north-retry";
        retry.textContent = "重新加载升级数据";
        retry.onclick = read;
        status.append(retry);
      });
    };
    status.setAttribute("role", "status");
    read();
  };
})();

// A restored hidden selector can still contain the old ordinary-city rate.
// New plans always use the capital rate. A completed capture is in stock.
window.northCapitalReward = 2.5;
window.northCapitalNotice = "国都首占奖励已更新为木、铁、石各 " +
  window.northCapitalReward + " 万。输入已保留，请重新规划。";
window.northCapitalChanged = input =>
  input?.captured === false && !input.migrated && input.capitalReward !== window.northCapitalReward;

// Keep older sessions readable. Revision 3 separates today's automatic
// military split from the recurring choice for later days.
// Before the reset an already completed chapter still opens four plots.
function chapter11Done(input) {
  return input.reviewLandCount >= 4 ||
    [82,83,85,86,87,88,89,90,91].every(id => input.claimed?.includes(id));
}
function changedHarvest(input) {
  const before = input.start < input.day3;
  const planned = before && input.grain2 === "planned" && input.grain2Time >= input.start;
  if (planned && input.landTime === input.start && input.grain2Time === input.start) return true;
  // Only stone has four plots. Some old 115% rates rounded half a unit down.
  const shifted = rows => {
    const base = rows?.[2]?.reduce((v, n, i) => v + n * (4000 - 300 * i), 0);
    return !!base && Math.round(base * 1.15 * 3.5) !== Math.round(base * 115 / 100 * 3.5);
  };
  return (planned && shifted(input.landRows)) ||
    (input.grain3 !== "used" && shifted(before ? input.landRows3 : input.currentLandRows));
}
window.northArmyOutdated = (result, input) => {
  if (!result) return false;
  if (result.day === 1 && !result.limitedHarvestRevision && input?.start < input?.morning &&
      input.levels?.palace === 6 && input.career === "store" && !input.firstFarmCount &&
      Number.isInteger(input.farmCount) && input.farmCount >= 0 && input.farmCount < 5 &&
      input.militaryCount === 2 && input.goosePriority !== false && input.outerMode !== "manual" &&
      !input.review && !input.reviewLandCount && !input.acquiredOuter?.some(Boolean)) return true;
  if (result.day === 1 && !result.palaceRevision && input?.start < input?.morning &&
      !input.review && !input.reviewLandCount && !input.acquiredOuter?.some(Boolean) &&
      input.goosePriority !== false && input.levels?.palace >= 7) {
    const lv = input.levels;
    if (lv.barracks >= 7 && lv.warehouse >= 7 && (lv.barracks < 10 || !lv.forge ||
        ["might","intelligence","defence","speed"].some(k => lv[k] < 3))) return true;
  }
  if (result.day === 2)
    return (
      (!result.expeditionRevision && (result.contingencyRoute != null ||
        (input?.expeditionBoxes === 0 && input.start < input.day3 + 310 * 60000 &&
          (input.seasonalCurrentFlexible || input.seasonalFlexible ||
            input.seasonalEvents?.some(e => e.flexible))))) ||
      ((result.timedRevision ?? 0) < 4 && input?.career === "store" && changedHarvest(input)) ||
      ((result.timedRevision ?? 0) < 3 &&
        input?.career === "store" &&
        input.start < input.day3 &&
        input.seasonalCurrentFlexible >= 0.1 &&
        input.seasonalFlexible >= 0.2 &&
        !input.seasonalEvents?.length &&
        !input.half &&
        !input.one &&
        !input.futureHalf &&
        !input.futureOne &&
        input.stock?.[0] !== input.stock?.[1]) ||
      ((result.timedRevision ?? 0) < 2 &&
        input?.career === "advisor" &&
        input.seasonalEvents?.length === 2)
    );
  if (result.day === 1 && input?.start >= input?.morning && input.reviewLandCount === 0) {
    const lv = input.levels;
    if (!input.acquiredOuter?.some(Boolean) && lv?.palace >= 7 && lv.warehouse >= 7 &&
        lv.forge >= 1 && lv.barracks >= 7 && lv.barracks < 10 &&
        ["might", "intelligence", "defence", "speed"].every(k => lv[k] >= 3))
      return !result.barracksReview ||
        (input.farmCount > 0 && input.farmCount < 5 && (result.barracksRevision ?? 0) < 2) ||
        (input.outerMode !== "manual" && (result.barracksRevision ?? 0) < 3 &&
          (!input.farmCount || Object.values(result.routes ?? {}).some(r =>
            r?.chapter11At != null && r.chapter11At === r.chapter12At)));
  }
  if (result.day === 1 && input?.start < input?.morning && !input.reviewLandCount &&
      chapter11Done(input)) return !result.innerReviewRevision;
  if (result.day === 1 && input?.reviewLandCount === 4 && input.start >= input.morning)
    return !result.reviewRevision ||
      (input.outerMode !== "manual" && result.reviewRevision <
        (input.militaryCount === 2 && input.militaryMode === "exclude" ? 5 : input.boxes?.some(Boolean) ? 4 : 3));
  if (result.day === 1 && ["craft", "doctor", "army", "runner"].includes(input?.career) &&
      input.start < input.morning && input.levels?.palace === 6 &&
      !input.reviewLandCount && input.militaryCount === 1 &&
      !["0", "1"].includes(String(input.militaryMode)) &&
      (result.militaryRevision ?? 0) < 5) return true;
  if (result.day === 1 && !result.refined && input?.career === "store" &&
      input.militaryCount === 2 && input.militaryMode === "exclude" &&
      input.start < input.morning && input.bandits && input.boxes?.[0] && input.boxes[1] &&
      input.levels?.palace === 6 && !input.firstFarmCount && input.farmCount === 5 &&
      input.goosePriority !== false && input.outerMode !== "manual" &&
      (result.supplyRevision ?? 0) < 4) return true;
  const basicStore = ({ allowCredit = false, surplus = false, fixed = false, boxed = false, timed = false, delayed = false } = {}) => !input.openingOrders && input.outerMode !== "manual" &&
    input.levels?.palace === 6 &&
    !input.firstFarmCount && !input.bandits && (surplus ? input.farmCount > 5 : input.farmCount === 5) &&
    !!input.boxes?.some(Boolean) === boxed && !input.claimed?.length &&
    !input.extraCurrent?.some(Boolean) && (timed || !!input.extraNext?.some(Boolean) === fixed) &&
    (allowCredit || (!input.flexCurrent && !input.flexNext)) &&
    (delayed ? input.seasonalEvents?.length && input.seasonalEvents.every(e =>
      e.flexible > 0 && e.t > input.morning && !e.fixed?.some(Boolean)) :
      timed ? input.seasonalEvents?.length && input.seasonalEvents.every(e =>
      !e.flexible && e.t >= input.morning && e.fixed?.some(n => n > 0)) : !input.seasonalEvents?.length) &&
    !input.incomeEvents?.length && !input.review && !input.reviewLandCount;
  if (result.day === 1 && input?.career === "store" &&
      input.militaryCount === 2 && input.militaryMode === "exclude" && !input.localOpening &&
      input.start < input.morning && input.goosePriority !== false &&
      !input.acquiredOuter?.some(Boolean) &&
      ((!result.palaceBoxRevision && basicStore({ boxed: true }) &&
         input.stock?.[0] < 270000 && input.stock.every(n => n === input.stock[0]) &&
         input.production?.every(n => n === input.production[0])) ||
       (!result.surplusRevision && basicStore({ surplus: true })) ||
       ((result.delayedCreditRevision ?? 0) < 10 && basicStore({ delayed: true })) ||
       (!result.fixedIncomeRevision && basicStore({ timed: true })) ||
       (!result.fixedIncomeRevision && basicStore({ fixed: true })))) {
    const lv = input.levels;
    if (lv.barracks === 5 && lv.warehouse === 5 && !lv.goose && !lv.forge && !lv.square &&
        ["wood","iron","stone","mill"].every(k => lv[k] === 10) &&
        ["might","intelligence","defence","speed"].every(k => lv[k] === 1)) return true;
  }
  if (result.day === 1 && input?.career === "store" && input.militaryCount === 2 &&
      input.militaryMode === "exclude" && !input.localOpening && input.goosePriority !== false &&
      (result.militaryRevision ?? 0) < 12 && basicStore() &&
      input.stock?.every(v => v === input.stock[0])) {
    const rates = input.production ?? input.prod ?? [];
    const low = Math.min(...rates);
    const extra = (Math.max(...rates) - low) * (input.morning - input.start) / 3600000;
    if (rates.filter(v => v > low).length === 1 && extra >= 60000 && extra < 120000) return true;
  }
  if (result.day === 1 && input?.career === "store" && input.militaryCount === 2 &&
      input.militaryMode === "exclude" && !input.localOpening && input.goosePriority !== false &&
      (result.militaryRevision ?? 0) < 11 && basicStore() &&
      input.stock?.[0] >= 270000 && input.stock[1] >= 270000 && input.stock[2] < 360000) {
    const hours = (input.morning / 60000 - 420 - Math.floor(input.start / 60000)) / 60;
    const stone = input.stock[2] + hours * (input.production ?? input.prod)?.[2];
    if (hours > 0 && Math.abs(stone - 360000) <= 41500) return true;
  }
  if (result.day === 1 && !result.refined && input?.career === "store" &&
      input.militaryCount === 2 && ["auto", "WI"].includes(input.militaryMode) && !input.localOpening &&
      input.start < input.morning && input.goosePriority !== false && basicStore() &&
      (result.militaryRevision ?? 0) < 9) return true;
  if (result.day === 1 && !result.refined && input?.career === "store" &&
      input.militaryCount === 2 && input.militaryMode === "exclude" &&
      input.start < input.morning && input.goosePriority !== false && basicStore() &&
      result.routes?.fastest?.opening === "stone" && result.routes?.yield?.opening === "stone" &&
      ["wood", "iron", "stone"].every(key => input.levels[key] === 10) &&
      (input.production ?? input.prod)?.every(n => n >= 18000) &&
      (result.militaryRevision ?? 0) < 10) return true;
  const basicWoodIron = () => input.militaryMode === "WI" && basicStore();
  if (result.day === 1 && !result.refined && input?.career === "store" &&
      input.militaryCount === 2 && String(input.militaryMode) === "2" &&
      (input.flexCurrent >= 1000 || input.flexNext >= 1000) &&
      input.start < input.morning && input.goosePriority !== false && basicStore({ allowCredit: true }))
    return (result.supplyRevision ?? 0) < 3;
  if (result.day === 1 && input?.career === "store" && input.militaryCount === 2 &&
      ["0", "1", "2", "WS", "IS"].includes(String(input.militaryMode)) &&
      input.start < input.morning && input.goosePriority !== false && basicStore())
    return (result.militaryRevision ?? 0) < 8;
  if (result.day === 1 && (result.supplyRevision ?? 0) < 2 && input?.start < input?.morning &&
      input.levels?.palace < 7) {
    const hours = (input.morning - input.start) / 3600000;
    const projected = input.stock?.map((n, i) => n + hours * input.production?.[i]);
    if (!result.supplyRevision && input.boxes?.[1] && (input.boxes[0] || input.bandits)) return true;
    if (projected && input.career === "store" && input.militaryCount === 2 &&
        input.goosePriority !== false && !input.openingOrders && input.outerMode !== "manual") {
      const gap = projected[1] - projected[0];
      if (!result.supplyRevision && ["WI", "auto"].includes(input.militaryMode) &&
          Math.abs(gap) >= 120000) return true;
      if (gap >= 120000 && basicWoodIron()) return true;
    }
  }
  if (result.day === 1 && input?.career === "store" && input.militaryCount === 2 &&
      ["WI", "auto"].includes(input.militaryMode) && input.goosePriority !== false &&
      input.start < input.morning && input.levels?.palace < 7)
    return (result.militaryRevision ?? 0) < 4 ||
      (!result.refined && basicWoodIron() && (result.militaryRevision ?? 0) < 7);
  if (result.day === 1)
    return (
      (!result.militaryRevision ||
        (input?.career === "advisor" && (result.militaryRevision < 2 ||
          (result.militaryRevision < 3 && String(input.militaryMode) !== "1")))) &&
      input?.start < input?.morning &&
      input?.levels?.palace < 7 &&
      input?.career !== "store" &&
      input?.militaryCount === 1
    );
  if (result.day === 3)
    return window.northCapitalChanged(input) || (
      input?.start < input?.day4 &&
      input?.milFarm3 > 0 &&
      ((result.militaryRevision ?? 0) < 2 ||
        (((result.militaryRevision ?? 0) < 5 ||
          ((result.militaryRevision === 5 ||
            (result.militaryRevision === 6 && !result.fasterAlignment &&
             result.routes?.fastest?.comparisonValue === result.routes?.yield?.comparisonValue)) &&
            result.alternative?.chapter14At < result.routes?.fastest?.chapter14At)) &&
          !result.partial &&
          input.career === "store" &&
          !input.rankingEnabled &&
          input.balanceAllocation &&
          input.milFarm3 === 2 &&
          input.milFarm4 === 2 &&
          input.militaryMode3 === "auto" &&
          input.militaryMode4 === "auto") ||
        ((result.militaryRevision ?? 0) < 3 &&
          input.career === "store" &&
          input.milFarm4 > 0 &&
          input.balanceAllocation))
    );
  const rank = result.routes?.ranking?.ranking;
  if (result.day === 4 && Object.values(result.routes ?? {}).some(r =>
    r && !r.ranking && !r.receiptAudit && r.timeline?.some(e =>
      e.kind === "farm-overflow" && e.t > input?.start && e.t % 1440 === 420))) return true;
  if (result.day === 4 && rank?.basicGain != null && !rank.optionalResearch) return true;
  if (result.day !== 4 || result.militaryRevision >= 6) return false;
  if (
    input?.chapter === 16 &&
    input.events?.some((e) => e.type === "flexible" && e.amount > 0)
  )
    return true;
  if (result.militaryRevision >= 4) return false;
  // Revision 4 refines chapter 16 openings with scarce stone.
  if (result.militaryRevision === 3) {
    const rate = input?.production ?? input?.prod;
    return (
      input?.chapter === 16 &&
      !!rate &&
      !!input.stock &&
      rate[2] < Math.min(rate[0], rate[1]) &&
      input.stock[2] < Math.min(input.stock[0], input.stock[1])
    );
  }
  const military = input?.events?.filter((e) => e.key === "military") ?? [];
  const auto = (e) => ["auto", "exclude"].includes(e.mode);
  if (
    !result.militaryRevision &&
    military.some((e) => e.t === input.start || (e.t < 5040 && auto(e)))
  )
    return true;
  return (
    military.some((e) => e.t === input.start && auto(e)) &&
    military.some((e) => e.t > input.start && auto(e))
  );
};
// A trial may require battles but no regeneration. Recalculate both gates
// on restore rather than treating a start-time estimate as a stale result.
window.northTroopChecks = (input, read, gate, estimate) => {
  if (input?.chapter !== 16) return null;
  try {
    const sample = read(gate(20).minimumLevel);
    if (sample.start !== input.start) return null;
    const checks = {};
    for (const barracks of [20, 21]) {
      const targetLevel = gate(barracks).minimumLevel;
      const run = estimate({ ...sample, targetLevel });
      if (!run.reachable || run.finish !== input["ready" + barracks]) return null;
      checks[barracks] = { ...run, targetLevel, land: sample.battleLevel };
    }
    return checks;
  } catch {
    // A malformed saved field must not prevent the rest of the form loading.
    return null;
  }
};
// The requested level is independent of the two troop gates used by the planner.
window.northLevelTimes = (box, input, result, gate, format, estimate) => {
  const { start, battleLevel, targetLevel } = input;
  const list = document.createElement("dl");
  list.className = "north-troop-times";
  const levels = new Set([targetLevel]);
  for (const barracks of [20, 21]) {
    const target = gate(barracks).minimumLevel;
    levels.add(target);
    const { finish, reachable, reason, battles } = result["ready" + barracks];
    const label = document.createElement("dt");
    const value = document.createElement("dd");
    label.textContent = barracks + " 级军营 · " + target + " 级";
    value.textContent = !reachable
      ? reason
      : !battles
        ? "等级已达标"
        : finish <= start
          ? "还需 " + battles + " 场，无需等体力"
          : format(finish);
    list.append(label, value);
  }
  box.append(list);
  const targets = [...levels].filter(level => level > input.level).sort((a,b) => a-b);
  if (!targets.length) return;
  const details = document.createElement("details");
  details.className = "north-land-times";
  const add = (parent, tag, content) => {
    const el = document.createElement(tag);
    el.textContent = content;
    parent.append(el);
    return el;
  };
  add(details, "summary", "比较 9—12 级地的练级时间");
  const controls = add(details, "div", "");
  controls.className = "north-level-picks";
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "比较达标等级");
  const rows = add(details, "div", "");
  rows.className = "north-level-rows";
  const card = box.closest("#levelCard");
  function compare(target) {
    rows.replaceChildren();
    for (const button of controls.children)
      button.setAttribute("aria-pressed", String(Number(button.dataset.goal) === target));
    const lands = [9, 10, 11, 12];
    const runs = lands.map(land => estimate({ ...input, battleLevel: land, targetLevel: target }));
    const current = runs[lands.indexOf(battleLevel)];
    for (const [index, run] of runs.entries()) {
      const land = lands[index];
      const row = add(rows, "div", "");
      row.dataset.land = land;
      const label = add(row, "div", "");
      add(label, "strong", land + " 级地");
      add(label, "span", run.reachable ? format(run.finish) : "无法达标");
      add(label, "small", run.reachable
        ? run.battles + " 场 · 等体力 " + Math.ceil(run.waitMinutes) + " 分钟"
        : run.reason);
      if (battleLevel === land) {
        add(row, "span", "当前").className = "north-land-current";
      } else if (run.reachable) {
        if (current.reachable) {
          const delta = run.finish - current.finish;
          const minutes = Math.abs(delta);
          const hours = Math.floor(minutes / 60);
          const duration = [hours && hours + " 小时", minutes % 60 && (minutes % 60) + " 分"]
            .filter(Boolean).join(" ");
          const diff = add(label, "small", !delta ? "与当前同时达标" :
            (delta < 0 ? "比当前早 " : "比当前晚 ") + duration);
          diff.className = delta < 0 ? "north-level-sooner" : "north-level-later";
        }
        const use = add(row, "button", "选用");
        use.type = "button";
        use.setAttribute("aria-label", "改用 " + land + " 级地练级");
        use.onclick = () => {
          const field = card.querySelector("#lBattle");
          field.value = String(land);
          field.dispatchEvent(new Event("change", { bubbles: true }));
          card.querySelector("#calcLevel").click();
          const next = box.querySelector(".north-land-times");
          if (!next) return;
          next.open = true;
          next.querySelector('[data-goal="' + target + '"]')?.click();
          next.querySelector("summary").focus({ preventScroll: true });
        };
      }
    }
  }
  for (const level of targets) {
    const pick = add(controls, "button", level + " 级");
    pick.type = "button";
    pick.dataset.goal = level;
    pick.onclick = () => compare(level);
  }
  compare(targets.includes(targetLevel) ? targetLevel : targets[0]);
  add(details, "p", "仅估算体力等待，不含行军和战斗耗时。选用土地会更新练级时间，不改目标等级。");
  box.append(details);
};
// Restore from validated inputs with the current XP table. No rendered HTML,
// selected comparison or duplicate result needs to be saved in the session.
window.northRestoreLevel = (state, box, calculate) => {
  if (!state?.fields) return;
  const old = state.view;
  const fromPlan = state.levelCalculated === undefined && !old?.resultDirty &&
    old?.lastInput?.chapter === 16 && Number.isFinite(old.lastInput.ready20);
  if (!fromPlan && state.levelCalculated !== true) return;
  try { calculate(); }
  catch { box.textContent = "请核对等级、经验和体力后重新计算。"; }
};
window.northLevelChange = (target, box) => {
  if (
    target?.closest("#levelCard") ||
    ["sClock", "sDay", "sChapter"].includes(target?.id)
  )
    box.textContent = "参数已更改，请重新计算练级时间。";
  // Neither the personal goal nor chapter 17's optional XP calculator
  // contributes to the two barracks gates in the planning request.
  return target?.id === "lTarget" ||
    (!!target?.closest("#levelCard") && document.getElementById("sChapter")?.value === "17");
};

// If storage access is denied from the first read, use an isolated store for
// this document only. Never mask a failed save to an existing library.
try {
  localStorage.getItem("sanmou:web:tool:v1");
} catch {
  const values = new Map();
  window.northTemporary = {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
  };
}

// The first render (including a saved session) normalizes the URL. Later
// tool changes get their own history entries. Back/forward already have one.
let lastTool;
window.localShowTool = (id, session, save, transfer) => {
  const output = document.querySelector("#toolMount #result, #toolMount #c13Result");
  if (output && id.startsWith("chapter")) mountComparison(output, id, session);
  window.northGuide?.(id, session, save, transfer);
  const url = new URL(location.href);
  const moved = lastTool && lastTool !== id;
  lastTool = id;
  const push = moved && url.searchParams.get("tool") !== id;
  url.searchParams.delete("rules");
  url.searchParams.set("tool", id);
  if (push) url.hash = "";
  if (url.href === location.href) return;
  try {
    const state = history.state;
    if (push && window.navigation && navigator.vendor === "Apple Computer, Inc." &&
        /^https?:$/.test(location.protocol)) {
      // WebKit 26.0 can lose navigation.currentEntry after pushState and
      // crash on a second reload. A fragment jump creates a tracked entry.
      // Replace it immediately, retaining the canonical URL and Back/Forward.
      window.localShowTool.changingHash = true;
      try {
        location.hash = location.hash === "#north-stage" ? "north-next" : "north-stage";
      } finally {
        window.localShowTool.changingHash = false;
      }
      history.replaceState(state, "", url);
    } else if (push) history.pushState(state, "", url);
    else history.replaceState(state, "", url);
  } catch {
    // Some embedded browsers restrict history updates.
  }
};
window.localPanel = (footer) => {
  const c = document.createElement("div");
  c.className = "pass-links offline-links";
  c.innerHTML =
    '<button type="button">本地计算 · 使用说明</button><button type="button" data-report="usage">问题反馈</button><a href="./fenglang/" target="_blank">封狼居胥图鉴 ↗</a>';
  const dialog = document.createElement("dialog");
  dialog.className = "offline-help";
  dialog.innerHTML =
    '<h2>开荒指引使用说明</h2><p>选择章节，填入当前库存、每小时产量及已完成任务。数量按页面标注输入，资源以万为单位。已到账奖励应计入库存。</p><p>本地引擎比较多种升级顺序和军屯分配。结果为估算，无需登录或购买。拒绝熬夜路线允许零点操作，之后休息至 07:00。自动到账不受限制。</p><p>冲榜按截止时间估算升级繁荣，部分职业与赛季奖励尚未完整实现。各章节的假设见规划结果。</p><p>会话仅保存在此浏览器。清理站点数据会移除这些记录。</p><form method="dialog"><button class="primary">知道了</button></form>';
  dialog.querySelector("form").insertAdjacentHTML("afterbegin",
    '<button type="button" class="secondary" data-report="usage">问题反馈</button>');
  footer.prepend(c);
  document.body.append(dialog);
  const openRules = () => dialog.showModal();
  c.querySelector("button").onclick = openRules;
  return { open: openRules, openRules, decorateTool: () => () => {} };
};
// Request handles and timers belong to this page, never to saved sessions.
const adviceJobs = new WeakMap();
window.northAdvicePlanner = (controller, root) => {
  let active;
  const cancel = () => active?.cancel();
  function start(request, callbacks) {
    cancel();
    const job = { cancel: () => finish("interrupted") };
    active = job;
    let primary, timer, edits;
    function finish(state, advice) {
      if (active !== job) return;
      active = null;
      clearTimeout(timer);
      edits?.disconnect();
      controller.cancel();
      if (!primary) return;
      adviceJobs.delete(primary);
      if (root.dataset.state === "stale") state = "interrupted";
      if (state) primary.adviceState = state;
      else {
        delete primary.adviceState;
        if (advice) primary.advice = advice;
      }
      job.refresh?.();
      if (state !== "interrupted") root.dispatchEvent(new Event("north:choice"));
    }
    const fail = error => {
      if (active !== job) return;
      finish("failed");
      if (!primary) callbacks.onError(error);
    };
    const invalid = () => fail(Object.assign(
      Error("路线核验未通过，请重新规划。"), { code: "ledger_failed" },
    ));
    const handle = controller.start({
      ...request, options: { ...request.options, streamAdvice: true },
    }, {
      onProgress(text, message, version) {
        if (active !== job) return;
        if (!message?.primary) {
          if (!primary) callbacks.onProgress(text);
          return;
        }
        const plan = message.primary;
        if (primary || message.engineVersion !== version ||
            message.ruleVersion !== request.ruleVersion ||
            !plan.local || plan.day !== 2 || !plan.routes?.yield?.ledgerVerified ||
            Object.values(plan.routes).some(r => r && !r.ledgerVerified) ||
            (plan.contingencyRoute && !plan.contingencyRoute.ledgerVerified))
          return invalid();
        primary = plan;
        // The streamed primary arrives inside a progress envelope. Keep its
        // run identity just like a result received in the final envelope.
        primary.requestId = message.requestId;
        // A saved copy restored before the reply must never show a spinner.
        primary.adviceState = "interrupted";
        job.kind = message.comparison;
        job.stop = () => finish("stopped");
        adviceJobs.set(primary, job);
        callbacks.onResult(primary, message);
        if (active !== job) return;
        edits = new MutationObserver(() => {
          if (root.dataset.state === "stale") job.cancel();
        });
        edits.observe(root, { attributes: true, attributeFilter: ["data-state"] });
        if (root.dataset.state === "stale") return job.cancel();
        timer = setTimeout(() => finish("timeout"), 15000);
      },
      onResult(result, message) {
        if (active !== job) return;
        if (!primary) {
          if (result.adviceOnly) return invalid();
          active = null;
          return callbacks.onResult(result, message);
        }
        const a = result.advice;
        if (!result.adviceOnly || a === undefined ||
            (a && (a.kind !== job.kind || !a.route?.ledgerVerified ||
              (a.extra && !a.extra.route?.ledgerVerified)))) return invalid();
        finish(null, a);
      },
      onError: fail,
    });
    return { id: handle.id, cancel: job.cancel };
  }
  return { start, cancel };
};
// Keep a completed route usable across interruptions only while it still
// belongs to the current inputs. A real edit always wins over a late reply.
window.northRefining = (root) =>
  !!root.dataset.refiningRoute && root.dataset.state !== "stale";
// The original progress line is on the input step, hidden during an
// in-place comparison. Keep the visible meter out of the saved result.
window.northRefineProgress = ({ toolId, progress }) => {
  if (!progress || toolId !== document.documentElement.dataset.activeTool) return;
  const { iteration, total } = progress;
  if (!Number.isSafeInteger(iteration) || !Number.isSafeInteger(total) ||
      iteration < 1 || total < iteration) return;
  const root = document.querySelector("[data-refining-route]");
  if (!root || !window.northRefining(root)) return;
  const status = root.querySelector("[data-refine-status]");
  if (!status || status.dataset.failed) return;
  let meter = root.querySelector(".north-search-meter");
  if (!meter) {
    meter = document.createElement("div");
    meter.className = "north-search-meter";
    meter.innerHTML = '<span>比较候选方案</span><b></b><progress aria-label="候选方案比较进度"></progress>';
    status.before(meter);
  }
  const bar = meter.querySelector("progress");
  const label = meter.querySelector("span");
  if (progress.phase === "review") {
    // A split can represent many upgrade orders. Show group progress
    // separately from the final comparison of replayed candidates.
    const { group, groups } = progress;
    label.textContent = "推演升级顺序";
    bar.setAttribute("aria-label", "补给分配推演进度");
    bar.max = groups;
    bar.value = group - 1 + iteration / total;
    meter.querySelector("b").textContent = "第 " + group + " / " + groups + " 组";
    status.textContent = "已推演 " + Number(progress.evaluated).toLocaleString("en-US") +
      " 条可行路线，当前仍显示原方案。";
    return;
  }
  if (progress.phase === "daily") {
    label.textContent = "比较跨日军屯";
    bar.setAttribute("aria-label", "跨日军屯比较进度");
    status.textContent = "正在按每天剩余次数调整军屯，当前仍显示原方案。";
  } else if (label.textContent !== "比较候选方案") {
    label.textContent = "比较候选方案";
    bar.setAttribute("aria-label", "候选方案比较进度");
    status.textContent = "正在比较各组入选方案，当前仍显示原方案。";
  }
  bar.max = total;
  bar.value = iteration;
  meter.querySelector("b").textContent = iteration + " / " + total;
  if (iteration === total)
    status.textContent = "正在核对路线和账本，当前仍显示原方案。";
};
window.northRefineError = (root, error) => {
  const status = root.querySelector("[data-refine-status]");
  if (!status) return;
  status.dataset.failed = "true";
  status.textContent = error.code === "network_error"
    ? "优化中断，原方案已保留。请检查网络后重试。"
    : "优化未完成，原方案已保留。" + (error.message || "请重试。");
  status.insertAdjacentHTML("beforeend", '<button type="button" class="pass-link" data-report="refine">反馈问题</button>');
};
// The session library still owns only the displayed plan. Keep at most
// one extra ledger per chapter in tab storage, never in shared localStorage.
const refiningFrom = new WeakMap();
const otherSearch = new WeakMap();
const comparisonScopes = new WeakMap();
const pendingComparison = new WeakMap();
const comparisonBuild = typeof PLANNER_BUILD === "undefined" ? "dev" : PLANNER_BUILD;
function mountComparison(root, tool, session) {
  const scope = { key: "north:compare:1:" + tool, session };
  comparisonScopes.set(root, scope);
  // Native forms restore their view before reporting the active session.
  const pending = pendingComparison.get(root);
  pendingComparison.delete(root);
  if (!pending || window.northTemporary || root.dataset.state === "stale") return;
  const { result, input, selected, troopChecks } = pending;
  if (!result.requestId) return;
  const state = root.dataset.state;
  try {
    const cache = JSON.parse(sessionStorage.getItem(scope.key));
    if (!cache || cache.session !== session || cache.build !== comparisonBuild ||
        cache.request !== result.requestId || cache.input !== JSON.stringify(input)) return;
    const other = cache.other;
    if (!other?.local || other.day !== result.day || !other.requestId ||
        other.requestId === result.requestId || !!other.refined === !!result.refined ||
        !other.routes?.fastest?.ledgerVerified ||
        Object.values(other.routes).some(route => route &&
          (!route.ledgerVerified || !Array.isArray(route.timeline)))) return;
    otherSearch.set(result, other);
    scope.saved = other;
    window.localRender(root, result, input, selected, troopChecks);
  } catch {
    // A blocked or damaged tab cache must never prevent opening a session.
    if (otherSearch.delete(result)) {
      scope.saved = null;
      window.localRender(root, result, input, selected, troopChecks);
    }
  } finally {
    if (state !== undefined) root.dataset.state = state;
  }
}
function keepComparison(root, result, input, other) {
  const scope = comparisonScopes.get(root);
  if (!scope || !other.requestId || !result.requestId || window.northTemporary) return false;
  // The inactive ledger is immutable until the next swap. Route selection
  // and opening the same ledger repeatedly should not rewrite it on mobile.
  if (scope.saved === other) return true;
  try {
    sessionStorage.setItem(scope.key, JSON.stringify({
      session: scope.session, build: comparisonBuild, request: result.requestId,
      input: JSON.stringify(input), other,
    }));
    scope.saved = other;
    return true;
  } catch {
    return false;
  }
}
const extendedDaily = new WeakSet();
const routeControls =
  "[data-try-farm], [data-carry], [data-extend-daily], [data-economic-route], [data-search-switch], [data-preview-plan], [data-advice-check], [data-rank-army], [data-investment-toggle], [data-local-alt], [data-alignment-toggle], [data-opening-toggle], [data-mill-first-toggle], [data-reserve-order], [data-outer-toggle], [data-earlier-rest], [data-credit-trade], [data-edit-orders], .north-opening-trial select, [data-apply-opening], [data-trial-preset], .north-mill button, .north-mill input";
function refineRoute(root, panel, key, more, priority, result, input) {
  const submit = document.querySelector("#calculate,#c13Calculate");
  const cancel = document.querySelector("#cancel,#c13Cancel,#cancelPlan");
  if (!submit || !cancel || submit.disabled || root.dataset.state === "stale") return;
  const status = panel.querySelector("[data-refine-status]");
  const controls = [...panel.querySelectorAll(routeControls)].filter(el => !el.disabled);
  refiningFrom.set(root, { result, input });
  root.dataset.refiningRoute = key;
  if (priority) root.dataset.refiningPriority = priority;
  delete status.dataset.failed;
  status.textContent = "正在优化，当前显示上一次完整方案。";
  more.textContent = "停止优化";
  more.onclick = () => cancel.click();
  controls.forEach(el => el.disabled = true);
  const observer = new MutationObserver(finish);
  function finish() {
    const stale = root.dataset.state === "stale";
    if (stale && submit.disabled) cancel.click();
    if (submit.disabled) return;
    observer.disconnect();
    refiningFrom.delete(root);
    delete root.dataset.refiningRoute;
    delete root.dataset.refiningPriority;
    // Success replaces the entire panel, including the old controls.
    if (!root.contains(more)) return;
    panel.querySelector(".north-search-meter")?.remove();
    more.textContent = "继续优化";
    more.onclick = () => refineRoute(root, panel, key, more, priority, result, input);
    if (stale) {
      status.textContent = "";
      return;
    }
    controls.forEach(el => el.disabled = false);
    if (!status.dataset.failed) status.textContent = "已停止优化，原方案已保留。";
  }
  observer.observe(submit, { attributeFilter: ["disabled"] });
  observer.observe(root, { attributeFilter: ["data-state"] });
  window.localRefining = true;
  window.localExtendedDaily = extendedDaily.has(result);
  try {
    submit.click();
  } finally {
    window.localRefining = false;
    window.localExtendedDaily = false;
    if (!submit.disabled) finish();
  }
}
// A new inventory supersedes every balance in the previous ledger. Carry
// decisions only, including the alternative the player actually selected.
window.northRankSeed = function (input, previous, result) {
  if (!input.rankingEnabled || !previous?.rankingEnabled ||
      previous.day4 !== input.day4 || previous.rankingSeason !== input.rankingSeason ||
      previous.season !== input.season ||
      previous.career !== input.career || previous.start > input.start ||
      !result?.local || result.day !== 3 ||
      Object.entries(previous.lv ?? {}).some(([key, level]) => input.lv?.[key] < level))
    return null;
  const route = result.useRankingAlternative ? result.rankingAlternative : result.routes?.ranking;
  if (!route?.ledgerVerified || !Array.isArray(route.timeline) ||
      !Array.isArray(route.ranking?.goals) || !route.choice) return null;
  const steps = [], purchases = [], chapterTypes = {};
  let prefix = route.timeline.filter(e => e?.kind === "cost").length - route.ranking.goals.length;
  if (prefix < 0) return null;
  let grain, passed = 13;
  for (const e of route.timeline) {
    if (e?.kind === "cost") {
      if (prefix-- <= 0) purchases.push({ key: e.key, level: e.level });
      else if (e.level > (input.lv?.[e.key] ?? 0))
        steps.push({ kind: e.key, lv: e.level, t: e.t, land: e.techResource });
    } else if (e?.kind === "allocation" && e.t >= input.start) {
      steps.push({ pool: e.pool, r: e.resource, count: e.count, t: e.t });
    } else if (e?.kind === "chapter") {
      passed++;
    } else if (e?.title === "五谷丰登" && e.t >= input.day4) {
      grain = passed;
    } else if (e?.outer && /^第1[45]章外城新增/.test(e.title)) {
      chapterTypes[e.title.slice(1, 3)] = [0, 1, 2].map(i =>
        e.outer.eight?.[i] + e.outer.nine?.[i]);
    }
  }
  return { continuation: {
    from: previous.start, day4: previous.day4, career: previous.career,
    season: previous.season || previous.rankingSeason || "s19", levels: previous.lv ?? {},
    military3: route.choice.currentMilitary, military4: route.choice.military,
    grain, noNight: route.choice.noNight === true, chapterTypes, steps, purchases,
  } };
};

function preferredHarvest(result, id) {
  const paired = result.openingComparison?.paired?.[id];
  return paired && result.usePairedHarvest?.[id] ? paired : result.routes[id];
}
function revisedMorning(result) {
  // Older saves contain only the replay steps, without task or supply totals.
  const route = result.day === 3 && result.partial && result.outlook?.revised;
  return route?.ledgerVerified && route.levels && route.marks && route.economy?.unused &&
    route.end === result.outlook.after?.start ? route : null;
}
function routeSelection(result, priority) {
  const { day } = result;
  const earlyPair = day === 3 && result.fasterAlignment;
  const useEarlyPair = earlyPair && result.useFasterAlignment;
  const option = useEarlyPair ? earlyPair :
    result.alternative ?? (day === 3 && result.earlierResearch);
  const alternate =
    (day === 4 || day === 3 || day === 2) && option?.timeline && option;
  const earlierBarracks =
    day === 3 &&
    alternate &&
    alternate.chapter14At < result.routes.fastest.chapter14At;
  // Apply the current priority only to a successful in-place refinement.
  // New calculations use the planner default, saved plans retain their choice.
  if (earlierBarracks && result.refined && !result.selectedRoute && priority)
    result.useAlternate = priority === "14";
  const useAlternate = alternate && result.useAlternate;
  const quick = day === 2 && useAlternate && result.quickComparison;
  const stoneTable = earlierBarracks && result.stoneComparison;
  const stone = useAlternate && stoneTable;
  const improved = (day === 4 || day === 3) && result.investmentAlternatives;
  const useInvestment = Boolean(improved && result.useInvestment);
  const opening = day === 1 && result.openingAlternatives;
  const freeOpening = Boolean(opening && result.useFreeOpening);
  const freeTable = freeOpening && result.openingComparison;
  const reserve = result.openingComparison?.reserve?.find(item => item.key === result.reserveChoice && item.plan);
  const usingReserve = !freeOpening && reserve;
  const comparisonAt = stone?.at ?? freeTable?.at ?? quick?.at ?? usingReserve?.plan?.end ?? result.comparisonAt;
  const active = freeTable || usingReserve;
  const manual = active ? active.manual : result.manualComparison;
  const jointHarvest = active ? active.jointHarvest : result.jointHarvest;
  const armyOption = day === 3 && result.rankingAlternative;
  const projected = result.useRevisedMorning && revisedMorning(result);
  const routes = {
    ...result.routes,
    ...(projected ? { fastest: projected } : {}),
    ...(opening && result.useMillFirst && result.openingComparison?.millFirst
      ? { rest: result.openingComparison.millFirst } : {}),
    ...(freeOpening ? opening : {}),
    ...(useAlternate ? { fastest: alternate } : {}),
    ...(useInvestment ? improved : {}),
    ...(stone ? stone.routes : {}),
  };
  if (usingReserve)
    for (const id of Object.keys(routes)) routes[id] = { ...reserve.plan, id };
  if (opening && !freeOpening && result.openingComparison?.paired)
    for (const id of Object.keys(routes)) routes[id] = preferredHarvest(result, id);
  if (quick)
    for (const id of ["yield", "rest"]) {
      if (quick[id]) routes[id] = { ...routes[id], ...quick[id] };
    }
  return {
    earlyPair, useEarlyPair, alternate, earlierBarracks, useAlternate, quick,
    stoneTable, stone, improved, useInvestment, opening, freeOpening, reserve,
    comparisonAt, manual, jointHarvest, armyOption, routes,
  };
}
// Only mill payments move within an engine-validated, constant-rate window.
const millGaps = [15, 20, 25, 30, 45, 60];
window.northMillSchedule = (base, at = base.millAt, gap = base.millGap || 0) => {
  if (!base.millWindow) return base;
  const { first, last } = base.millWindow;
  const start = base.timeline[first].t;
  const end = base.timeline[last].t;
  if (!Number.isInteger(at) || at <= start || at > end || (at - start) % 60000)
    return base;
  const step = gap * 60000;
  if (gap && (!millGaps.includes(gap) || start + step !== at || at + step > end))
    return base;
  let batch = at;
  const timeline = base.timeline.slice();
  for (let i = first; i < last; i++) {
    const e = timeline[i];
    if (e.t > batch) {
      batch = Math.max(e.t, batch + step);
      // Don't leave a short visit immediately before the fixed last payment.
      if (batch + step > end) batch = end;
    }
    if (batch === e.t) continue;
    const hours = (batch - e.t) / 3600000;
    const stock = e.stock.map((v, j) => v + e.rate[j] * hours);
    timeline[i] = { ...e, t: batch, stock };
  }
  return { ...base, timeline, millAt: at, millGap: gap };
};
window.localRender = (root, result, input, selected, troopChecks) => {
  const { day, candidates, limit } = result;
  if (!comparisonScopes.has(root))
    pendingComparison.set(root, { result, input, selected, troopChecks });
  // The last chapter uses a worker sequence number that restarts on every
  // mount. Give fresh results a durable identity, without rewriting old saves.
  else if (day === 4 && !result.requestId) result.requestId = crypto.randomUUID();
  // A local tab replaces its own buttons and stops the native click
  // handler. Save only explicit selections, never a restore or preview.
  const saveChoice = () => root.dispatchEvent(new Event("north:choice"));
  const before = refiningFrom.get(root);
  if (before && root.dataset.refiningRoute && result.refined &&
      !result.selectedRoute && before.result.day === day &&
      JSON.stringify(before.input) === JSON.stringify(input)) {
    otherSearch.set(result, before.result);
    refiningFrom.delete(root);
  }
  const counterpart = otherSearch.get(result);
  const {
    earlyPair, useEarlyPair, alternate, earlierBarracks, useAlternate, quick,
    stoneTable, stone, improved, useInvestment, opening, freeOpening, reserve,
    comparisonAt, manual, jointHarvest, armyOption, routes,
  } = routeSelection(result, root.dataset.refiningRoute && root.dataset.refiningPriority);
  const esc = (v) =>
    String(v).replace(
      /[&<>"']/g,
      (k) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[k],
    );
  const time = (n) => {
    if (day === 4)
      return (
        "第" +
        (Math.floor(n / 1440) + 1) +
        "天 " +
        String(Math.floor((n % 1440) / 60)).padStart(2, "0") +
        ":" +
        String(n % 60).padStart(2, "0")
      );
    return new Date(n + 28800000)
      .toISOString()
      .slice(5, 16)
      .replace("T", " ")
      .replace("-", "/");
  };
  const fmt = (n) =>
    Number((n / 10000).toFixed(4)).toLocaleString("zh-CN", {
      maximumFractionDigits: 4,
    });
  const vec = (a) => a.map(fmt).join(" / ");
  // Keep payments separate when several upgrades share a minute.
  // Post-finish receipts are for comparison only and never enter this list.
  function groupedCredit(timeline) {
    const grouped = [];
    for (const e of timeline) {
      const previous = grouped.at(-1);
      if (
        e.pool !== "自选资源" ||
        previous?.pool !== e.pool ||
        previous.t !== e.t
      ) {
        grouped.push(e);
        continue;
      }
      const amount = e.amount.map((n, i) => n + previous.amount[i]);
      const parts = amount
        .map((n, i) => n && ["木材", "铁矿", "石料"][i] + fmt(n) + "万")
        .filter(Boolean);
      grouped[grouped.length - 1] = {
        ...e,
        amount,
        title:
          "自选资源 " +
          fmt(amount.reduce((a, b) => a + b, 0)) +
          " 万 → " +
          parts.join("、"),
      };
    }
    return grouped;
  }
  function creditSchedule(timeline, passed) {
    const visits = [];
    // Read ungrouped events in execution order. Show one closing balance
    // per minute, even when several upgrades spend credit at the same time.
    const exchanges = new Map();
    let balance = 0, payment;
    let total = 0;
    for (const e of timeline) {
      balance += (e.flexibleGrant || 0) - (e.expired || 0);
      if (e.kind !== "allocation" || payment?.t !== e.t) {
        if (payment && e.t === payment.t && e.kind === "cost")
          payment.task = e.title;
        payment = null;
      }
      if (e.pool !== "自选资源") continue;
      if (!payment) {
        payment = { t: e.t, amount: [0, 0, 0] };
        visits.push(payment);
      }
      for (const [i, n] of e.amount.entries()) {
        payment.amount[i] += n;
        total += n;
        balance -= n;
      }
      if (day === 1) exchanges.set(e.t, { total, balance });
    }
    if (!visits.length) return;
    const box = document.createElement("details");
    box.className = "north-credit";
    const summary = document.createElement("summary");
    summary.textContent = "赛季自选兑换 · 共 " + fmt(total) + " 万";
    box.append(summary);
    const split = day <= 3 && visits[0].t < reference && visits.at(-1).t >= reference;
    let group, lastTime;
    let previousTotal = 0;
    for (const { t, amount, task } of visits) {
      if (
        split &&
        (lastTime === undefined || (lastTime < reference && t >= reference))
      ) {
        const early = t < reference;
        const subtotal = visits
          .filter((v) => (v.t < reference) === early)
          .reduce((a, v) => a + v.amount.reduce((n, m) => n + m, 0), 0);
        const heading = document.createElement("div");
        heading.className = "north-credit-day";
        heading.textContent =
          "第" + "一二三四"[day - Number(early)] + "天 · 07:00 " +
          (early ? "刷新前" : "刷新后") +
          "　" +
          fmt(subtotal) +
          " 万";
        box.append(heading);
      }
      if (lastTime !== t) {
        lastTime = t;
        const stamp = document.createElement("strong");
        stamp.textContent = time(t);
        group = document.createElement("ul");
        const end = exchanges.get(t);
        if (end && end.balance >= 0) {
          const heading = document.createElement("div");
          heading.className = "north-exchange";
          const note = document.createElement("span");
          note.textContent = "兑 " + fmt(end.total - previousTotal) + " 万 · 余 " + fmt(end.balance) + " 万";
          previousTotal = end.total;
          heading.append(stamp, note);
          box.append(heading, group);
        } else box.append(stamp, group);
      }
      const row = document.createElement("li");
      const action = document.createElement("span");
      action.textContent = task ? task.replace("升至", " ") + "前" :
        passed && t > passed ? "外城完成后转入库存" : "转入库存";
      const value = document.createElement("b");
      value.textContent = amount
        .map((n, i) => n && "木铁石"[i] + fmt(n) + "万")
        .filter(Boolean)
        .join("、");
      row.append(action, value);
      group.append(row);
    }
    return box;
  }
  const rows = (list) =>
    "<table><thead><tr><th>项目</th><th>木材</th><th>铁矿</th><th>石料</th></tr></thead><tbody>" +
    list
      .map(
        ([label, v]) =>
          "<tr><th>" +
          label +
          "</th>" +
          v.map((n) => "<td>" + fmt(n) + "</td>").join("") +
          "</tr>",
      )
      .join("") +
    "</tbody></table>";
  root.hidden = false;
  root.classList.add("show");
  root.dataset.state = "current";
  if (day === 2) root.setAttribute("aria-label", "当前参数的模拟结果");
  const stale = root.querySelector("[data-stale-notice]");
  if (stale) stale.hidden = true;
  const note = root.querySelector("#resultNote");
  if (note) {
    note.hidden = true;
    note.textContent = "";
  }
  const ui = window.localUI;
  const ids = {
    investment: "yield",
    ordinary: "fastest",
    noNight: "rest",
    ranking: "ranking",
  };
  const reference = input.morning ?? input.day3 ?? input.day4;
  const reviewing = day === 3 && input.start >= input.day4;
  if (reviewing) routes.yield = null;
  let panel = root;
  if (day !== 4) {
    root.classList.add("local-ready");
    panel = root.querySelector(".local-native");
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "local-native";
      root.append(panel);
      // The chapter form invalidates the native controls on edits. Keep
      // the local route chooser and refinement button in the same state.
      if (day === 1 || day === 2 || day === 3) {
        const observer = new MutationObserver(() => {
          if (root.dataset.state !== "stale") return;
          panel.querySelector(".north-mill input")?.dispatchEvent(new Event("north:reset"));
          for (const button of panel.querySelectorAll(
            routeControls + ", [data-local-more]",
          ))
            button.disabled = true;
        });
        observer.observe(root, {
          attributes: true,
          attributeFilter: ["data-state"],
        });
      }
    }
  }
  const dayLabel = (t) => ui.day(t, reference, day + 1);
  const dateLabel = (t) => dayLabel(t) + " " + ui.date(t).split(" ")[1];
  const supplies = plan => Object.entries(plan.unused ?? {}).map(([key, n]) =>
    key === "自选资源" ? key + fmt(n) + "万" : key + "×" + n).join("、") || "无";
  // Match the native comparison table's ordering, also for sub-unit ties.
  // Older saved comparisons contain totals only and remain readable.
  const farmSplit = farms => farms.map((n, i) => "木铁石"[i] + n).join(" · ");
  function manualSteps(tip, rows, original) {
    const stamp = day === 4 ? time : dateLabel;
    const amount = n => Math.round(n).toLocaleString("zh-CN");
    const describe = row => {
      if (row === original.unchanged) return "只提前升级资源地";
      const changes = [];
      if (row.grain3 && row.grain3 !== original.base.grain3)
        changes.push(row.grain3 === "after" ? "过章后开五谷" :
          (input.start > input.day3 ? "立即开五谷" : "07:00 开五谷"));
      for (const [key, label] of [
        ["military2", ""], ["military3", "第三天"], ["military4", "第四天"],
        ["today", "当日"], ["daily", "后续每日"],
      ]) {
        const combo = row[key];
        if (!combo || combo.every((n, i) => n === original.base[key]?.[i])) continue;
        changes.push(label + combo.map((n, i) => n ? "木铁石"[i] + "×" + n : "").filter(Boolean).join("、"));
      }
      return changes.join(" · ");
    };
    for (const row of rows) {
      const { plan } = row;
      if (!plan?.visits?.length) continue;
      const name = describe(row);
      if (!name) continue;
      const details = document.createElement("details");
      details.className = "north-army-steps";
      const title = document.createElement("summary");
      title.textContent = name;
      const finish = document.createElement("small");
      finish.textContent = stamp(plan.end) + " 达标";
      title.append(finish);
      details.append(title);
      if (original.joint && row.farms) {
        const split = document.createElement("p");
        split.textContent = "次日普通屯田改为 " + farmSplit(row.farms);
        details.append(split);
      }
      if (original.base.plan) {
        const base = original.base.plan;
        const result = document.createElement("div");
        result.className = "north-army-difference";
        const gain = Math.round(row.value - original.base.value);
        const diff = plan.unusedValue - base.unusedValue;
        const heading = document.createElement("span");
        heading.textContent = "截至" + stamp(original.until);
        result.append(heading);
        for (const [label, value] of [["库存", gain - diff], ["未用补给折算", diff], ["比原设置多", gain]]) {
          const row = document.createElement("div");
          const number = document.createElement("b");
          number.textContent = (value > 0 ? "+" : "") + amount(value);
          row.append(label, number);
          result.append(row);
        }
        details.append(result);
      }
      function visits(steps, settlement) {
        const list = document.createElement("div");
        list.className = "north-army-visits";
        if (settlement) {
          const note = document.createElement("strong");
          note.textContent = "达标后结算";
          list.append(note);
        }
        for (const visit of steps) {
          const label = document.createElement("b");
          label.textContent = stamp(visit.at);
          const items = document.createElement("ol");
          for (const step of visit.steps) {
            const item = document.createElement("li");
            item.textContent = step;
            items.append(item);
          }
          list.append(label, items);
        }
        details.append(list);
      }
      visits(plan.visits, false);
      if (plan.settlement?.length) visits(plan.settlement, true);
      const balance = document.createElement("p");
      balance.textContent = stamp(original.until) + " 结算库存（万）　木 " +
        fmt(plan.stock[0]) + "　铁 " + fmt(plan.stock[1]) + "　石 " + fmt(plan.stock[2]);
      if (plan.unused) {
        const left = document.createElement("span");
        left.textContent = "未用补给　" + supplies(plan) +
          (plan.unusedValue ? "（折合 " + fmt(plan.unusedValue) + " 万）" : "");
        balance.append(document.createElement("br"), left);
      }
      details.append(balance);
      tip.append(details);
    }
  }
  function allocation(r) {
    const byDate = new Map();
    const ensureDay = (label) => {
      if (!byDate.has(label))
        byDate.set(
          label,
          day === 3
            ? new Map(
                ["蓝箱（个）", "紫箱（个）", "屯田（次）", "军屯（次）"].map(
                  (name) => [name, [0, 0, 0]],
                ),
              )
            : new Map(),
        );
      return byDate.get(label);
    };
    if (day === 3 || day === 1) {
      ensureDay(dayLabel(reference - 86400000));
      ensureDay(dayLabel(reference));
    }
    for (const e of r.timeline) {
      if (e.alignment) continue;
      const army = e.title.includes("军屯");
      if (!e.pool && !army && e.kind !== "allocation") continue;
      const label =
        day === 1
          ? e.t < reference
            ? "第一天"
            : "第二天"
          : dayLabel(e.t - 7 * 3600000);
      const groups = ensureDay(label);
      const name = army
        ? "军屯（次）"
        : e.pool === "屯田"
          ? day === 1
            ? e.unit / 10000 + "级屯田（次）"
            : day === 3
              ? "屯田（次）"
              : "屯田（次，单次" + fmt(e.unit) + "万）"
          : e.pool && e.pool !== "自选资源"
            ? e.pool + "（个）"
            : day === 1
              ? (e.t < reference ? "首日" : "次日") + "可分配（万）"
              : "可分配资源（万）";
      if (!groups.has(name)) groups.set(name, [0, 0, 0]);
      const v = groups.get(name);
      if (e.pool && e.pool !== "自选资源") v[e.resource] += e.count;
      else e.amount.forEach((n, i) => (v[i] += n / (army ? 103500 : 10000)));
    }
    if (day === 1) {
      // Display the same resource rows regardless of the order of purchases.
      const order = (name) => {
        if (name === "蓝箱（个）") return 0;
        if (name === "紫箱（个）") return 1;
        if (name.includes("可分配")) return 2;
        if (name.includes("屯田")) return 3;
        return 4;
      };
      for (const [date, groups] of byDate) {
        byDate.set(
          date,
          new Map([...groups].sort(([a], [b]) => order(a) - order(b))),
        );
      }
    }
    if (!byDate.size) byDate.set(dayLabel(r.start), new Map());
    return [...byDate]
      .map(
        ([date, groups]) =>
          `<section class="alloc-day"><h4>${date}</h4><div class="table-wrap">${ui.table(
            [...groups]
              .map(([k, v]) => {
                const unit =
                  day === 3
                    ? k.includes("（次")
                      ? "次"
                      : k.includes("（个")
                        ? "个"
                        : "万"
                    : "";
                return `<tr><th scope="row">${esc(k)}</th>${v.map((n) => "<td>" + (n ? +n.toFixed(4) + unit : "—") + "</td>").join("")}</tr>`;
              })
              .join(""),
          )}</div></section>`,
      )
      .join("");
  }
  function priorChapters(route) {
    if (route.innerAudit) return route.innerAudit.prior;
    // Old saved plans did not record the opening plot levels.
    if (!reviewing || !input.task?.prod || !Object.values(input.task).every(Boolean)) return 0;
    return route.chapter15At === route.start &&
      !route.timeline.some(e => e.title.startsWith("第15章内城")) ? 15 : 14;
  }
  function dayThreeTitle(r, e) {
    const dayName = e.t < reference ? "第三天" : "第四天";
    if (e.title.startsWith("经商 · ")) return "使用" + dayName + "经商";
    if (e.title === "屯垦") return "使用" + dayName + "屯垦";
    if (e.title === "以战养战") return dayName + e.title;
    if (e.title === "军演首通") return "第四天07:00资源到账";
    if (e.title === "迁入国都（产量估算）") return "迁城国都";
    if (e.key === "mill" && !e.ranking)
      return e.title.replace(/^第二磨坊/, "磨坊");
    if (e.title !== "五谷丰登") return e.title;
    if (e.t < reference) return "使用第三天五谷丰登";
    if (input.store4 === "custom") return "指定时间使用五谷丰登";
    // Land, grain and chapter rewards can all occur at 07:00. The ledger
    // order, rather than the shared timestamp, determines the active plots.
    const earlier = r.timeline.slice(0, r.timeline.indexOf(e));
    const prior = priorChapters(r);
    const phase = earlier.some(a => a.title.startsWith("第15章外城"))
      ? "第15章新增土地完成后"
      : prior >= 15 || earlier.some(a => a.title === "完成第15章")
        ? "第15章完成后"
        : earlier.some(a => a.title.startsWith("第14章外城"))
          ? "第14章新增土地完成后"
          : prior >= 14 || earlier.some(a => a.title === "完成第14章")
            ? "第15章完成前"
            : "第14章完成前";
    return phase + "使用五谷丰登";
  }
  function careerReceipts(r) {
    const lines = [];
    const resources = (amount) =>
      amount
        .map((n, i) => ["木材", "铁矿", "石料"][i] + fmt(n) + "万")
        .join("，");
    for (const [index, e] of r.timeline.entries()) {
      if (e.alignment) continue;
      const label = ui.date(e.t) + " ";
      if (e.kind === "supply" && !/^(初始可用|当日屯田)/.test(e.title)) {
        if (
          e.title.startsWith("讨贼及俸禄") &&
          r.timeline[index - 1]?.title === "军演首通"
        )
          continue;
        const salary = e.title.match(/^(第[三四]天国都俸禄) · 紫箱×(\d+)$/);
        const trade = e.title.match(/^经商 · 紫箱×(\d+)$/);
        if (trade) {
          lines.push(label + dayThreeTitle(r, e) + "：" + trade[1] + "个紫箱");
          continue;
        }
        lines.push(
          label +
            (salary
              ? "领取" + salary[1] + "：" + salary[2] + "个紫箱"
              : e.title),
        );
      }
      if (e.kind !== "income" || /军屯|任务奖励/.test(e.title)) continue;
      const title = dayThreeTitle(r, e);
      const next = r.timeline[index + 1];
      if (
        e.title === "军演首通" &&
        next?.t === e.t &&
        next.title.startsWith("讨贼及俸禄")
      ) {
        const rewards = ["军演：" + resources(e.amount).split("，").join("、")];
        const blue = next.title.match(/蓝箱×(\d+)/)?.[1];
        const purple = next.title.match(/紫箱×(\d+)/)?.[1];
        if (blue)
          rewards.push(
            "讨贼：" +
              blue +
              "个蓝箱" +
              (input.career === "runner" && blue === "40"
                ? "（含战利天赋，两次各20个）"
                : ""),
          );
        if (purple) rewards.push("第四天国都俸禄：" + purple + "个紫箱");
        lines.push(
          label +
            title +
            "：" +
            rewards.join("；") +
            "（已纳入配平，请勿重复添加）",
        );
        continue;
      }
      lines.push(label + title + "：" + resources(e.amount));
    }
    if (!lines.length) lines.push("没有额外职业或固定资源。");
    return (
      '<div class="alloc-career"><h4>职业与固定资源</h4>' +
      lines.map((s) => "<p>" + esc(s) + "</p>").join("") +
      "</div>"
    );
  }
  function palaceAdvice(r) {
    const cost = r.timeline.find(
      (e) => e.key === "palace" && e.level === 7,
    )?.amount;
    if (!cost) return "";
    const { stock, production } = r.economy.initial;
    const gaps = cost.map((n, i) => Math.max(n - stock[i], 0));
    // Compare each item with the first one ready. Up to ten minutes
    // apart counts as synchronized. Avoid dividing by zero when one
    // item is already available, or another has no hourly production.
    const minutes = gaps.map((v, i) =>
      !v ? 0 : production[i] > 0 ? (v * 60) / production[i] : Infinity,
    );
    const first = Math.min(...minutes);
    const target = Math.max(first, 10);
    const late = minutes.map(m => m > first + 10 + 1e-7);
    const balanced = !late.some(Boolean);
    const rows = gaps.map((v, i) => {
      let hint = !Number.isFinite(first) ? "没有可作参照的到齐时间"
        : balanced ? "按3:3:4同步提升" : "";
      if (late[i]) {
        const boost = (v * 60 / target - production[i]) / 10000;
        const value = boost < 0.0005 ? "不足0.001" :
          boost.toLocaleString("zh-CN", { maximumFractionDigits: 3 });
        hint = '<span class="palace-caption">优先提升</span>' +
          '<strong class="palace-boost">' + value + '万/小时</strong>' +
          '<span class="palace-caption">产量</span>';
      }
      return (
        "<tr><th>" +
        ["木材", "铁矿", "石料"][i] +
        "</th><td>" +
        fmt(v) +
        "万</td><td>" +
        hint +
        "</td></tr>"
      );
    });
    const rounded = Math.ceil(target - 1e-7);
    const duration = (rounded >= 60 ? Math.floor(rounded / 60) + " 小时" : "") +
      (rounded % 60 ? rounded % 60 + " 分钟" : "");
    const note = !gaps.some(Boolean) ? "当前库存已够升七本。"
      : !Number.isFinite(first) ? "请先补充资源产量。"
      : balanced ? "三项资源预计相差不超过 10 分钟。"
      : "按约 " + duration + " 凑齐七本资源估算，未计箱子和后续补给。";
    return (
      '<div class="goal-block"><h3>七本资源建议</h3><table class="alloc-table palace-advice"><colgroup><col class="resource-name"><col class="stock-gap"><col></colgroup><thead><tr><th>资源</th><th>尚缺</th><th>建议增产</th></tr></thead><tbody>' +
      rows.join("") +
      '</tbody></table><p class="hint">' + note + '</p>' +
      (balanced ? "" : '<details class="palace-help"><summary>增产怎么算？</summary>' +
        '<p>用各项尚缺库存除以当前时产，算出各自还要等多久。比最快一项慢超过 10 分钟的资源，按追平这项所需的额外时产显示。最快一项不足 10 分钟时，按 10 分钟计算。实际升级时间请看时间轴。</p></details>') +
      '</div>'
    );
  }
  function receiptTitle({ fixed, flexible }) {
    const parts = fixed.map((n, i) =>
      n ? ["木材", "铁矿", "石料"][i] + "+" + fmt(n * 10000) + "万" : "",
    ).filter(Boolean);
    if (flexible) parts.push("可分配" + fmt(flexible * 10000) + "万");
    return "赛季资源到账（" + parts.join("，") + "）";
  }
  // Scheduled amounts are predictions, never additional ledger entries.
  // Re-evaluate against the selected route (including advice previews).
  function afterFinish(r) {
    if (r.completeReview || r.ranking || !Number.isFinite(r.end)) return [];
    const later = [];
    function append(t, title) {
      if (!(t > r.end)) return;
      if (day === 3 && result.partial && t <= result.outlook?.after?.economy?.asOf) {
        later.push({ t, title: title + "（仅计入午后估算）" });
        return;
      }
      const note = t <= comparisonAt ? "仅用于对比结算" : "未用于升级";
      later.push({ t, title: title + "（路线结束后到账，" + note + "）" });
    }
    for (const receipt of input.seasonalEvents ?? [])
      if (receipt.flexible || receipt.fixed.some(Boolean))
        append(receipt.t, receiptTitle(receipt));
    if (day === 2)
      for (const { t, levels } of input.sieges ?? [])
        append(t, "同盟攻城 · " + levels.map((n) => n + "级城").join("、"));
    return later;
  }
  // Group successive plots within a chapter, retaining all the individual
  // production changes in the ledger.
  function firstTimeline(events) {
    let taken = input.reviewLandCount ?? 0;
    const points = [];
    for (const [index, e] of events.entries()) {
      if (e.seasonalBatch) {
        points.push({ ...e, kind: "income", title: receiptTitle(e.seasonalBatch) });
        continue;
      }
      // A mixed receipt has a separate credit entry in the ledger.
      if (e.flexibleGrant && events[index - 1]?.seasonalBatch?.flexible) continue;
      if (e.kind === "cost") {
        points.push(e);
        continue;
      }
      if (e.kind === "chapter") {
        const first = e.title === "完成第11章";
        const goal = first ? 4 : 9;
        if (taken >= goal) continue;
        if (!first || !chapter11Done(input)) points.push({
          ...e,
          title: first ? "完成第11章，领取木铁各一块6级内城地" : e.title,
        });
        points.push({
          kind: "slots",
          title: "开放" + (goal - taken) + "块外城地",
          t: e.t,
        });
        taken = goal;
      } else if (e.kind === "yield" && e.title.startsWith("外城")) {
        const index = e.production.findIndex((n) => n > 0);
        if (index >= 0)
          points.push({
            ...e,
            kind: "land",
            title: "新增外城" + ["木", "铁", "石"][index] + "地完成",
          });
      } else if (e.kind === "income" && !e.title.startsWith("领取任务")) {
        const army = e.title.startsWith("军屯 · ");
        let title = e.title;
        if (army) title = "军屯到账";
        if (title === "次日军演首通") title = "次日军演首通奖励";
        if (title === "屯垦" || title === "以战养战") title = "次日" + title;
        points.push({ ...e, title });
      } else if (e.kind === "farm-overflow" || e.kind === "flexible-expired") {
        points.push({ ...e, kind: "pool" });
      } else if (e.kind === "supply" && !e.title.startsWith("初始箱子")) {
        let title = e.title;
        if (title.startsWith("经商 · ")) title = "次日经商";
        else if (/^(次日内城屯田|讨贼)/.test(title))
          title = title.split(" · ")[0];
        // Older sessions combined the farm and loot in one receipt.
        else if (title.startsWith("次日屯田与讨贼"))
          title = [
            title.includes("屯田×") ? "次日内城屯田可用（含首日结转）" : "",
            title.match(/蓝箱×\d+/)?.[0],
          ]
            .filter(Boolean)
            .join("；");
        points.push({ ...e, kind: "pool", title });
      } else if (e.kind === "allocation" && e.pool === "自选资源")
        points.push({
          ...e,
          // The native timeline accepts raw units, while the engine counts
          // whole lots. Use the amount actually moved to inventory.
          count: e.amount[e.resource],
          source: e.t < reference ? "flexCurrent" : "flexNext",
        });
    }
    return ui.firstTimeline(points);
  }
  function rankingArmy(hero, current) {
    const summary = hero?.querySelector("[data-ranking-summary]");
    if (!summary || !armyOption) return;
    const active = current === armyOption;
    const extra = armyOption.ranking.gain - routes.ranking.ranking.gain;
    const describe = (route) =>
      route.timeline
        .filter((e) => e.kind === "income" && e.title.startsWith("军屯 · "))
        .map(
          (e) =>
            (e.t < reference ? "第三天 " : "第四天 ") +
            e.title.replace(/^军屯 · /, ""),
        )
        .join("，");
    const sameArmy = describe(routes.ranking) === describe(armyOption);
    const wait = armyOption.ranking.capitalWait;
    const resumed = armyOption.ranking.continuation;
    const expanded = result.refined && reviewing;
    const group = document.createElement("div");
    group.className = "north-rank-army";
    const text = document.createElement("strong");
    text.textContent = active
      ? (resumed ? "已接续" : "本地备选") + " · 比默认多 " + extra + " 繁荣"
      : (resumed ? "接着上次方案可多 " : wait ? "调整升级时机可多 " : expanded ? "扩展方案可多 " : "调整军屯可多 ") + extra + " 繁荣";
    group.append(text);
    if (resumed) {
      const note = document.createElement("div");
      note.textContent = "按当前库存和等级重新核算，沿用上次冲榜顺序中的 " +
        resumed.reused + " 项升级。已完成的升级不再扣费。";
      group.append(note);
    }
    if (wait) {
      const timing = document.createElement("div");
      timing.textContent = (sameArmy ? "军屯不变，" : "") + "等 " + time(wait.at).slice(-5) +
        (wait.source === "salary" ? " 迁城领俸禄" : " 领取国都首占奖励") +
        "后再升资源地科技 5 级。";
      group.append(timing);
    }
    if (sameArmy && !wait && !resumed) {
      const note = document.createElement("div");
      note.textContent = "军屯不变，调整升级顺序。";
      group.append(note);
    } else if (!sameArmy)
      for (const [name, route] of [
        ["默认", routes.ranking],
        ["备选", armyOption],
      ]) {
        const line = document.createElement("div");
        line.textContent = name + "　" + describe(route);
        if (route === current) line.className = "is-current";
        group.append(line);
      }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary";
    button.dataset.rankArmy = "";
    button.textContent = active
      ? "返回默认冲榜"
      : resumed ? "查看接续方案"
      : wait ? "查看国都备选"
      : expanded
        ? "查看扩展方案"
        : "查看军屯备选";
    button.onclick = (event) => {
      event.stopPropagation();
      if (root.dataset.state === "stale") return;
      result.useRankingAlternative = !active;
      write("ranking");
      saveChoice();
      panel.querySelector("[data-rank-army]")?.focus({ preventScroll: true });
    };
    group.append(button);
    const original = routes.ranking.ranking.breakdown;
    const alternative = armyOption.ranking.breakdown;
    if (original && alternative && original.landGain === alternative.landGain) {
      const byName = split => new Map(split.items.map(item => [item.name, item]));
      const from = byName(original), to = byName(alternative);
      const changes = document.createElement("details");
      changes.className = "north-rank-changes";
      const label = document.createElement("summary");
      label.textContent = "备选的 " + extra + " 点从哪里来？";
      changes.append(label);
      const list = document.createElement("dl");
      list.setAttribute("aria-label", "默认与备选的目标等级及繁荣差额");
      let total = 0;
      for (const name of new Set([...from.keys(), ...to.keys()])) {
        const a = from.get(name), b = to.get(name);
        const delta = (b?.gain ?? 0) - (a?.gain ?? 0);
        if (!delta) continue;
        total += delta;
        const term = document.createElement("dt");
        term.textContent = name;
        const levels = document.createElement("dd");
        levels.textContent = (a?.to ?? b.from) + " → " + (b?.to ?? a.from) + " 级";
        const points = document.createElement("dd");
        points.textContent = (delta > 0 ? "+" : "") + delta;
        if (delta < 0) points.className = "is-loss";
        list.append(term, levels, points);
      }
      const hint = document.createElement("small");
      hint.textContent = "目标等级从左到右为默认、备选。";
      changes.append(hint, list);
      if (total === extra) group.append(changes);
    }
    summary.querySelector("details").before(group);
  }
  function rankingBreakdown(split, open) {
    const box = document.createElement("details");
    box.className = "north-rank-split";
    box.open = open;
    const summary = document.createElement("summary");
    box.append(summary);
    const list = (label, items) => {
      if (!items.length) return;
      const dl = document.createElement("dl");
      dl.setAttribute("aria-label", label);
      for (const item of items) {
        const name = document.createElement("dt");
        name.textContent = item.name;
        const levels = document.createElement("dd");
        levels.textContent = item.from != null ? item.from + " → " + item.to + " 级"
          : item.count ? item.count + " 块" : "";
        const points = document.createElement("dd");
        points.textContent = "+" + item.gain;
        dl.append(name, levels, points);
      }
      box.append(dl);
    };
    if (split.land) {
      box.classList.add("north-chapter-score");
      for (const [label, points] of [
        ["章节与土地", split.landGain], ["科技", split.technology], ["建筑", split.construction],
      ]) {
        const col = document.createElement("span");
        col.textContent = label;
        const score = document.createElement("b");
        score.textContent = "+" + points.toLocaleString("zh-CN");
        col.append(score);
        summary.append(col);
      }
      list("章节与土地繁荣", split.land);
    } else {
      summary.textContent = "科技 +" + split.technology + " · 建筑 +" + split.construction;
    }
    list("科技繁荣", split.items.filter(item => item.tech));
    list("建筑繁荣", split.items.filter(item => !item.tech));
    if (split.land) {
      const hint = document.createElement("p");
      hint.textContent = split.prerequisite
        ? "科技和建筑已含过章与资源地达标所需的 " + split.prerequisite.toLocaleString("zh-CN") + " 点，前置升级只计一次。"
        : "只计起算后新增的繁荣。";
      if (split.land.length) hint.textContent += "章节与土地按样例估算。";
      box.append(hint);
    }
    return box;
  }
  function rankingDetail(r) {
    const rank = r.ranking;
    const upgrades = r.timeline
      .filter((e) => e.kind === "cost")
      .slice(-rank.goals.length);
    const unused = r.economy.unused;
    const bonus = rank.goals.reduce((v, e) => v + e.gain, 0);
    const timeline = rank.goals.map((e, i) => ({
      title: upgrades[i].title.replace("①", "1").replace("②", "2"),
      cost: upgrades[i].amount,
      t: (upgrades[i].t - r.start) / 60000,
      gain: e.gain,
    }));
    return ui.ranking({
      origin: r.start,
      until: r.end,
      season: input.rankingSeason,
      gain: rank.gain,
      stageGain: rank.gain - bonus,
      plan: {
        gain: bonus,
        timeline,
        stock: r.economy.stock,
        remaining: {
          blue: Number(unused.蓝箱 ?? 0),
          purple: Number(unused.紫箱 ?? 0),
          farms: Number(unused.屯田 ?? 0),
          flexible: Number(unused.自选资源 ?? 0),
        },
      },
    });
  }
  // Compare actual receipts. A rescue search can choose a split that
  // would be excluded by the current form, even in automatic mode.
  function adviceSteps(offer) {
    const steps = [];
    const {route, kind} = offer;
    const original = routes.yield;
    const army = route.choice.military;
    const sameArmy = army.every((n, i) => n === original.choice.military[i]);
    if (army.some(Boolean) && (kind === "rescue" || !sameArmy)) {
      const split = army.map((n, i) => n ? "木铁石"[i] + "×" + n : "").filter(Boolean).join("、");
      const conflict = input.militaryMode3 === "exclude" && army[0] && army[1];
      const automatic = ["auto", "exclude"].includes(input.militaryMode3) && !conflict;
      const change = conflict || (!sameArmy && !automatic);
      const name = army.filter(Boolean).length === 1
        ? ["木材", "铁矿", "石料"][army.findIndex(Boolean)]
        : army.map((n, i) => n && "木铁石"[i]).filter(Boolean).join("＋");
      steps.push({
        label: "军屯",
        text: conflict ? "已排除木铁，需改选「木＋铁」"
          : change ? "改选「" + name + "」，" + split
          : (automatic ? "智能分配 " : "保持 ") + split,
        field: change ? "c13MilType3" : null,
      });
    }
    if (input.career === "store" && input.grain3 !== "used") {
      const grain = r => r.timeline.find(e => e.title === "五谷丰登" && e.t >= reference)?.t;
      const at = grain(route);
      if (kind === "rescue" || at !== grain(original)) {
        const mode = at > route.chapterAt ? "after" : "now";
        const change = at != null && ["now", "after"].includes(input.grain3) && mode !== input.grain3;
        const when = mode === "after" ? "过章后 30 分钟" : "过章前";
        steps.push({
          label: "五谷",
          text: at == null ? "不使用第三天五谷"
            : (change ? "改为" : "") + when + "，" + time(at).slice(-5) + " 开",
          field: change ? "c13Grain3" : null,
        });
      }
    }
    if (route.chapterAt > limit)
      steps.push({ label: "安全时间", field: "c13Deadline",
        text: "若接受推迟，可从 " + time(limit).slice(-5) + " 放宽到 " + time(route.chapterAt).slice(-5) });
    return steps;
  }
  function chapterAdvice(advice, preview, novice) {
    if (!advice) {
      const job = adviceJobs.get(result);
      const note = job
        ? job.kind === "rescue" ? "正在试算新手期内的过章方案…" : "正在比较放宽安全时间后的收益…"
        : {
          interrupted: "上次未完成建议计算。",
          timeout: "建议计算超时。",
          stopped: "已停止比较。",
          failed: "建议计算中断。",
        }[result.adviceState];
      if (!note) return "";
      return '<div class="north-advice-status" data-advice-status role="status"><span><strong>' +
        (job ? "主路线已就绪" : "已保留主路线") + "</strong>" +
        note + (job ? "" : "重新规划可再试。") +
        '</span>' + (job ? '<button type="button" class="secondary" data-stop-advice>停止比较</button>' : "") +
        "</div>";
    }
    const clock = t => ui.date(t).split(" ")[1];
    const offers = preview ? [preview] : [advice, advice.extra].filter(Boolean);
    const cards = offers.map(offer => {
      const { route, level, baseLevel, gain, minutes, until } = offer;
      const at = clock(route.chapterAt);
      const late = Math.ceil((route.chapterAt - limit) / 60000);
      const remaining = Math.floor((novice - route.chapterAt) / 60000);
      const title = preview ? "建议路线" : late > 0 ? "放宽安全时间" : "按时方案";
      const details = adviceSteps(offer);
      if (level !== baseLevel)
        details.push({ label: "石工所②", text: (input.start < reference ? "次日" : "过章时") +
          " " + level + " 级（原 " + baseLevel + " 级）" });
      const checks = details.filter(s => s.field);
      const diff = gain === 0 ? "资源总量不变" :
        (gain > 0 ? "多 " : "少 ") + Math.abs(gain).toLocaleString("zh-CN") + " 资源";
      const delta = minutes < 0 ? "提前 " + -minutes : "晚 " + minutes;
      const extra = offer === advice.extra;
      const action = preview ? "返回原路线" :
        advice.extra ? "查看 " + at + " 路线" : "查看建议路线";
      return `<div class="north-route-switch offline-refine${late > 0 ? " north-late" : ""}"><div>
        <strong>${title} · ${at} 过章</strong>
        ${extra ? "<b>比按时方案多 " + (gain - advice.gain).toLocaleString("zh-CN") + " 资源</b>" : ""}
        ${details.length ? '<dl class="north-advice-actions" aria-label="建议操作">' +
          details.map(s => '<dt>' + s.label + '</dt><dd' + (s.field ? ' class="north-advice-change"' : '') +
            '>' + esc(s.text) + '</dd>').join("") + '</dl>' : ""}
        <small>${late > 0 ? "比安全时间晚 " + late + " 分钟，" : ""}距新手期结束还有 ${remaining} 分钟。</small>
        <small>比原路线${delta} 分钟，<span>${diff}。</span></small>
        <small>按 ${ui.date(until)} 结算，含未用补给。</small>
        ${preview ? "<small>仅预览，原设置已保留。</small>" : ""}
      </div><div class="north-preview-actions">
        ${preview && checks.length ? '<button type="button" class="secondary" data-advice-check>核对设置（' + checks.length + ' 项）</button>' : ""}
        <button type="button" class="secondary" data-preview-plan="${extra ? "previewExtra" : "preview"}">${action}</button>
      </div></div>`;
    });
    return '<section id="c13Alternative" aria-label="过章建议">' + cards.join("") + "</section>";
  }
  function expeditionSummary(route, preview) {
    if (route.start >= reference + 310 * 60000 || quick) return "";
    const fallback = !preview && result.contingencyRoute;
    const at = result.contingency;
    const canInspect = fallback?.timeline && Number.isFinite(at) && fallback.chapterAt === at;
    let detail = "";
    // Upgrades after the chapter can spend boxes in the very same minute.
    // Read the actual ledger order, never classify them by timestamp alone.
    const grant = route.timeline.find(e => e.expeditionGrant);
    if (grant && route.ledgerVerified) {
      let passed = false, before = 0, after = 0;
      for (const e of route.timeline) {
        if (e.kind === "chapter") passed = true;
        if (!e.expeditionUsed) continue;
        if (passed) after += e.expeditionUsed;
        else before += e.expeditionUsed;
      }
      const left = route.economy.expeditionRemaining;
      if (passed && before + after + left === grant.expeditionGrant)
        detail = '<strong>预计远征蓝箱 · ' + grant.expeditionGrant + ' 个</strong>' +
          '<dl><div><dt>过章前用</dt><dd>' + before + '</dd></div>' +
          '<div><dt>过章后用</dt><dd>' + after + '</dd></div>' +
          '<div><dt>结余</dt><dd>' + left + '</dd></div></dl>';
    }
    if (canInspect) {
      detail += '<div class="north-award-summary-time"><span>不计远征 · 本地估算<strong>' +
        ui.date(at) + ' 过章</strong></span>' +
        '<button type="button" class="secondary" data-no-award>看候补账本</button></div>' +
        '<small>不限操作时段，未计后续每日补给。</small>';
    } else if (!preview && at === null) {
      detail += '<span>不计远征奖励时，按已填补给和产量未找到过章方案。</span>';
    }
    return detail ? '<section class="north-award-summary" aria-label="远征奖励核对">' + detail + '</section>' : "";
  }
  function chapter13(r, key, table, preview) {
    const events = r.timeline;
    const before = r.start < reference;
    const stone = events
      .filter((e) => e.key === "stone" && (before ? e.t < reference : e.t <= r.chapterAt))
      .at(-1);
    const grain = events.find(
      (e) => e.title === "五谷丰登" && e.t >= reference,
    );
    const full = events.find((e) => e.key === "stone" && e.level === 10);
    const grainLabel = grain
      ? ui.date(grain.t).split(" ")[1] + "开"
      : input.grain3 === "used"
        ? "已使用"
        : "未使用";
    const thirdCard =
      input.career === "store"
        ? `<span>第三天五谷</span><strong>${grainLabel}</strong>`
        : `<span>石工所满级</span><strong>${full ? dateLabel(full.t) : "已满级"}</strong>${full ? "<small data-result-date>" + ui.date(full.t).split(" ")[0] + "</small>" : ""}`;
    const novice = result.newbie ?? reference + 180 * 60000;
    const canRush =
      Number.isFinite(routes.fastest?.chapterAt) &&
      routes.fastest.chapterAt < novice;
    const available = {
      ordinary: canRush || (input.expeditionBoxes === 0 && Number.isFinite(routes.fastest?.chapterAt)),
      investment: true,
      noNight: !!routes.rest,
    };
    // With an explicit zero forecast, let the player inspect the complete
    // fastest schedule even when it finishes beyond the novice window.
    const summary = canRush
      ? ui.summary(table, {
          selected: key,
          formatTime: ui.date,
          availableRoutes: available,
        })
      : '<div class="route-actions" role="group" aria-label="查看规划路线">' +
        [
          ["investment", "最高收益"],
          ["ordinary", "最速过章"],
          ["noNight", "拒绝熬夜"],
        ]
          .map(
            ([id, label]) =>
              `<button type="button" class="secondary" data-economic-route="${id}" aria-pressed="${key === id}"${available[id] ? "" : " disabled"}>${label}</button>`,
          )
          .join("") +
        "</div>";
    const tips = [];
    if (!canRush)
      tips.push(
        r.start >= novice
          ? "新手期已结束。"
          : "按当前设置，未找到在新手期结束前（" +
              ui.date(novice) +
              "）过章的方案。",
      );
    let alert = "";
    if (r.chapterAt === novice && r.chapterAt === limit) {
      alert = '<div id="c13DeadlineAlert" role="status"><strong>过章时新手期已结束</strong>' +
        (canRush ? "<span>最速过章可在 " + dateLabel(routes.fastest.chapterAt) + " 完成。</span>" : "") + "</div>";
    } else if (Number.isFinite(limit) && r.chapterAt > limit) {
      const fastest = routes.fastest?.chapterAt;
      const late = Math.ceil((r.chapterAt - limit) / 60000);
      const remaining = Math.floor((novice - r.chapterAt) / 60000);
      const crossesDate = time(limit).slice(0, 5) !== time(r.chapterAt).slice(0, 5);
      const clock = (t) => crossesDate ? time(t) : time(t).slice(-5);
      const delay = late < 60 ? late + " 分钟" :
        Math.floor(late / 60) + " 小时" + (late % 60 ? " " + late % 60 + " 分钟" : "");
      const title =
        canRush && fastest > limit ? "按当前设置未找到按时方案" : "本路线晚于安全时间";
      const label = key === "ordinary" ? "最快" : "本路线";
      const details = [
        `设定 ${clock(limit)}，${label} ${clock(r.chapterAt)} 过章，晚 ${delay}。`,
        remaining > 0
          ? `距新手期结束还有 ${remaining} 分钟。`
          : r.chapterAt === novice ? "过章时恰好到新手期结束时间。" : "过章时已超出新手期。",
      ];
      if (canRush && fastest < r.chapterAt)
        details.push(`最快可于 ${clock(fastest)} 过章。`);
      alert = `<div id="c13DeadlineAlert" role="status"><strong>${title}</strong><span>${details.join(" ")}</span></div>`;
    }
    const groups = new Map();
    const group = (day) => {
      if (!groups.has(day))
        groups.set(
          day,
          new Map(["蓝箱", "紫箱", "屯田", "军屯"].map((k) => [k, [0, 0, 0]])),
        );
      return groups.get(day);
    };
    const expedition = [0, 0, 0],
      receipts = [];
    if (before) group("第二天");
    group("第三天");
    for (const e of events) {
      const day =
        e.t < reference
          ? "第二天"
          : e.t < reference + 86400000
            ? "第三天"
            : "第四天及以后";
      if (e.pool && e.pool !== "自选资源") {
        const count = e.count - (e.expeditionUsed ?? 0);
        if (count) group(day).get(e.pool)[e.resource] += count;
        expedition[e.resource] += e.expeditionUsed ?? 0;
      } else if (e.title.startsWith("军屯")) {
        const target = group(day);
        e.amount.forEach((v, i) => (target.get("军屯")[i] += v / 103500));
      } else if (e.kind === "allocation") {
        const target = group(day);
        if (!target.has("可分配资源")) target.set("可分配资源", [0, 0, 0]);
        e.amount.forEach((v, i) => (target.get("可分配资源")[i] += v / 10000));
      } else if (e.kind === "income" && !e.title.endsWith("任务奖励")) {
        if (e.production?.some(Boolean)) {
          // The capture title already describes both the chest and the rate.
          receipts.push(ui.date(e.t) + " " + e.title);
          continue;
        }
        const name =
          e.title === "五谷丰登"
            ? "使用" + (e.t < reference ? "第二天" : "第三天") + "五谷丰登"
            : e.title === "军演首通"
              ? "军演第6—7章首通"
              : e.title;
        receipts.push(
          ui.date(e.t) +
            " " +
            name +
            " · " +
            e.amount
              .map((v, i) => ["木材", "铁矿", "石料"][i] + fmt(v) + "万")
              .join("、"),
        );
      } else if (
        e.kind === "supply" &&
        !e.expeditionGrant &&
        !e.title.startsWith("初始") &&
        !e.title.startsWith("当日屯田")
      ) {
        receipts.push(ui.date(e.t) + " " + e.title);
      }
    }
    if (expedition.some(Boolean))
      groups.set(
        "12:10领取远征/封狼居胥奖励后",
        new Map([["远征/封狼居胥蓝箱", expedition]]),
      );
    const allocations = [...groups]
      .map(([day, sources]) => {
        const body = [...sources]
          .map(([name, v]) => {
            const unit =
              name.endsWith("屯") || name === "屯田"
                ? "次"
                : name === "可分配资源"
                  ? "万"
                  : "个";
            return (
              '<tr><th scope="row">' +
              name +
              (name.includes("远征") ? "" : "（" + unit + "）") +
              "</th>" +
              v
                .map((n) => "<td>" + (n ? +n.toFixed(4) + unit : "—") + "</td>")
                .join("") +
              "</tr>"
            );
          })
          .join("");
        return (
          '<section class="alloc-day"><h4>' +
          day +
          '</h4><div class="table-wrap">' +
          ui.table(body) +
          "</div></section>"
        );
      })
      .join("");
    const ls = [];
    for (const e of groupedCredit(events)) {
      if (
        (e.kind === "allocation" && e.pool !== "自选资源") ||
        (e.kind === "yield" && e.title.endsWith("增产")) ||
        e.title.endsWith("任务奖励")
      )
        continue;
      if (
        e.kind === "supply" &&
        !e.expeditionGrant &&
        !e.seasonalBatch &&
        !e.title.startsWith("经商")
      )
        continue;
      if (
        e.kind === "cost" &&
        e.level <
          ({ barracks: 15, recruit: 8, warehouse: 8, resident: 13 }[e.key] ?? 0)
      )
        continue;
      let title = e.title;
      if (e.seasonalBatch) title = receiptTitle(e.seasonalBatch);
      if (e.expeditionGrant)
        title =
          "远征/封狼居胥预计奖励到账（按" +
          e.expeditionGrant +
          "个蓝箱兜底估算）";
      if (e.key === "cone" && e.amount[0] > 30000) title += "（含前置科技）";
      if (e.kind === "income" && e.title.startsWith("军屯")) continue;
      if (e.title === "军演首通") title = "第三天07:00资源到账";
      if (e.title === "五谷丰登")
        title = "使用" + (e.t < reference ? "第二天" : "第三天") + "五谷丰登";
      const previous = ls.at(-1);
      if (
        e.title === "五谷丰登" &&
        e.t >= reference &&
        previous?.t === e.t &&
        (previous.title === "第三天07:00资源到账" ||
          previous.title.startsWith("第13章新增土地生效"))
      ) {
        previous.title += "；" + title;
        continue;
      }
      ls.push({ ...e, title, upgrade: e.kind === "cost" });
    }
    ls.push(...afterFinish(r));
    const remaining = r.economy.expeditionRemaining;
    const pastExpedition = r.start >= reference + 310 * 60000;
    const forecast = Number(input.expeditionBoxes ?? 400);
    const reminder = pastExpedition
      ? "已到第三天 12:10，请把实际收到的远征奖励计入库存或剩余箱数。本次不会再发放预计蓝箱。"
      : forecast === 0
        ? "本次不计预计远征奖励。实际领取后请按库存和剩余箱数重算。"
        : "第三天 12:10 预计领取远征/封狼居胥奖励，按 " + forecast + " 个蓝箱（" + forecast / 2 + " 万资源）估算。领取后请按实际库存和剩余箱数重算。";
    const advice = key === "investment" && result.advice;
    const manualTip = result.manualComparison && advice?.kind !== "rescue"
      ? ui.manual("chapter13", result.manualComparison, key, input) : "";
    const manualNote = manualTip
      ? '<p class="hint" data-manual-note>上方路线按已填的五谷和军屯设置计算。下方试算不改变这些设置。</p>' : "";
    return `<article class="card result-hero">
      <div class="card-head"><h2>${preview ? "建议路线预览" : "模拟结果"}</h2></div>
      ${preview ? "" : alert + '<section class="goal-block economic-comparison">' + summary + manualNote + manualTip +
        (tips.length ? '<p class="hint">' + esc(tips.join(" ")) + "</p>" : "") + "</section>"}
      <div class="time-cards">
        <div class="time-card"><span>第13章</span><strong>${dateLabel(r.chapterAt)}</strong><small data-result-date>${ui.date(r.chapterAt).split(" ")[0]}</small></div>
        <div class="time-card"><span>${before ? "次日石工所" : "过章时石工所"}</span><strong>${Number(stone?.level ?? input.stoneLv ?? 1)}级</strong><small>${stone ? ui.date(stone.t) : "保持当前等级"}</small></div>
        <div class="time-card">${thirdCard}</div>
      </div>
      ${expeditionSummary(r, preview)}
      ${key === "investment" ? chapterAdvice(advice, preview, novice) : ""}
      </article>
      <article class="card alloc-card"><div class="card-head"><h2>资源使用明细</h2></div>
        <div class="alloc-grid">${allocations}</div><div class="alloc-career"><h4>职业与固定资源</h4>${receipts.map((line) => "<p>" + esc(line) + "</p>").join("") || "<p>没有额外职业资源。</p>"}
        <p>${reminder} <a href="./fenglang/" target="_blank" rel="noopener">查看封狼居胥图鉴</a>${remaining != null ? " 预计箱子还剩 " + Number(remaining) + " 个。" : ""}</p></div>
      </article>
      <article class="card"><div class="card-head"><h2>完整时间轴</h2></div><p class="hint">实际土地等级、攻占及开发耗时不同，完成时间可能偏移。</p><div class="timeline">${ui.timeline(ls, reference, 3, true)}</div></article>`;
  }
  // Use the same rows and column order as the shared route summary. Narrow
  // screens need one date or one resource per cell, including on tab changes.
  function plotSequence(route) {
    return route.timeline.filter(e => e.kind === "yield" && e.title.startsWith("外城"))
      .map(e => "木铁石"[e.production.findIndex(n => n > 0)]).filter(Boolean);
  }
  function reviewSupply(route, pool, compact = false, separateReserve = false) {
    const counts = [0, 0, 0];
    for (const e of route.timeline)
      if (e.pool === pool) counts[e.resource] += e.count;
    const left = route.economy.unused[pool] ?? 0;
    const parts = counts.map((n, i) => n ? "木铁石"[i] + n : "").filter(Boolean);
    if (compact) return [...parts, ...(left ? ["余" + left] : [])].join("\n");
    return (parts.join("、") || "未使用") + (left && !separateReserve ? "，保留 " + left : "");
  }
  function plotGroups(names) {
    const groups = [];
    for (const name of names) {
      if (groups.at(-1)?.name === name) groups.at(-1).count++;
      else groups.push({ name, count: 1 });
    }
    return groups;
  }
  function compactPlots(names) {
    return plotGroups(names).map(({ name, count }) =>
      count >= 3 ? name + "×" + count : name.repeat(count)).join("");
  }
  let comparisonRows;
  function detailTable(open) {
    const details = panel.querySelector(".economy-details");
    const table = details?.querySelector("table");
    if (!table || !comparisonRows) return;
    const headers = [...table.querySelectorAll("th[data-route-column]")];
    const body = table.tBodies[0];
    if (!headers.length || !body?.rows.length) return;
    table.tHead.rows[0].cells[0].textContent = "项目";
    const columns = headers.map((th, i) => {
      th.scope = "col";
      const cell = body.rows[0].cells[i + 1];
      return {
        row: cell && cell.textContent !== "—" ? comparisonRows[th.dataset.routeColumn] : null,
        active: cell?.classList.contains("economy-current"),
      };
    });
    body.replaceChildren();
    const add = (title, read, money = false) => {
      const tr = body.insertRow();
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = title;
      tr.append(th);
      for (const { row, active } of columns) {
        const cell = tr.insertCell();
        if (active) cell.className = "economy-current";
        const value = row && read(row);
        cell.textContent = value == null ? "—" : money ? String(Number(value.toFixed(4))) : value;
        if (money && value != null) {
          const unit = document.createElement("span");
          unit.className = "north-unit";
          unit.textContent = "万";
          cell.append(unit);
        }
      }
    };
    const milestones = new Set(columns.flatMap(c => Object.keys(c.row?.milestones ?? {})));
    for (const label of milestones)
      add(label, row => row.milestones?.[label] === null ? "已完成" :
        Number.isFinite(row.milestones?.[label]) ? ui.date(row.milestones[label]) : null);
    if (!milestones.size) add("过章", row => ui.date(row.chapterAt));
    add("达标", row => ui.date(row.readyAt));
    if (day === 1 && columns.some(c => c.row?.plots?.length === 9)) {
      add("前4块", row => compactPlots(row.plots.slice(0, 4)));
      add("后5块", row => compactPlots(row.plots.slice(4)));
    } else if (day === 1 && input.reviewLandCount === 4)
      add("后5块", row => compactPlots(row.plots));
    for (const [i, label] of ["木材", "铁矿", "石料"].entries())
      add(label, row => row.economy.stock[i], true);
    add("未用补给", row => row.economy.poolValue, true);
    add("合计", row => row.economy.wealth, true);
    table.classList.add("north-balances");
    table.createCaption().textContent = result.barracksReview || (day === 1 && input.reviewLandCount === 4)
      ? "过章、外城顺序与结余（万）" : "结算库存与未用补给（万）";
    const descriptions = details.querySelector(".route-descriptions");
    if (descriptions) details.append(descriptions);
    const note = document.createElement("p");
    note.className = "hint";
    note.textContent = "合计按取整前的库存和未用补给计算，可能与各行显示值之和略有差异。";
    table.parentElement.after(note);
    details.open = open;
  }
  function common(r, key, preview) {
    if (day === 1 && r.completeReview)
      return `<article class="card"><div class="card-head"><h2>第11、12章已完成</h2></div><section class="economic-comparison review-complete"><p>9 块新增外城地已计入当前产量，无需再安排操作。</p>${ui.controls(key)}</section></article>`;
    const values = {
      investment: routes.yield,
      ordinary: routes.fastest,
      noNight: routes.rest,
    };
    const table = result.partial
      ? null
      : ui.comparison({
          until: comparisonAt,
          scale: 10000,
          routes: values,
          goalLabel: [
            "",
            "完成第11、12章，君王殿7级、军营10级、仓库7级、木铁石与磨坊各13级、四项属性科技3级、雁形阵及方圆阵解锁，并取得9块新增外城地",
            "完成第13章、第二石工所10级及新增土地开发",
            "完成第14、15章、资源地科技5级及新增土地开发",
          ][day],
          chapterAt: (q) => q.chapterAt,
          readyAt: (q) => q.end,
          economy: (q) => {
            const book = q.comparison ?? q.economy;
            return {
              ...book,
              wealth: q.comparisonExact ?? q.comparisonValue,
              poolValue: Math.max(
                0,
                (q.comparisonExact ?? q.comparisonValue) -
                  book.stock.reduce((a, b) => a + b, 0),
              ),
            };
          },
        });
    comparisonRows = table?.rows;
    if (day === 2) return chapter13(r, key, table, preview);
    if (day === 3 && table) {
      table.alignmentBeforeCutoff = comparisonAt <= limit;
      for (const [name, row] of Object.entries(table.rows)) {
        const route = values[name];
        if (!route) continue;
        if (Number.isFinite(route.comparisonWan)) row.economy.wealth = route.comparisonWan;
        // An earlier chapter 14 can still mean a later chapter 15.
        if (reviewing || !route.chapter14At || !route.chapter15At) continue;
        row.milestones = { 第14章: route.chapter14At, 第15章: route.chapter15At };
      }
      const aligned = routes.fastest.comparisonLevels;
      if (aligned)
        table.goalLabel +=
          "，第二木、铁、石建筑统一至" +
          ["wood", "iron", "stone"].map((k) => Number(aligned[k])).join("/") +
          "级";
    }
    for (const [name, row] of Object.entries(
      day === 1 ? (table?.rows ?? {}) : {},
    )) {
      row.plots = plotSequence(values[name]);
      const stamps = Object.entries(values[name].marks).map(([n, t]) => [
        n,
        n === "11" && chapter11Done(input) ? null : t,
      ]);
      row.milestones = Object.fromEntries(
        stamps.map(([n, t]) => ["第" + Number(n) + "章", t]),
      );
      row.chapterLabel = stamps
        .map(
          ([n, t]) =>
            "第" + Number(n) + "章 " + (t === null ? "已完成" : ui.date(t)),
        )
        .join("；");
    }
    let comparison = result.partial
      ? ui.controls(key, k => k === "ordinary") +
        '<p class="hint">午前规划截至 11:59，暂不比较路线收益。</p>'
      : ui.summary(table, {
          selected: key,
          formatTime: ui.date,
          investmentNotice: reviewing
            ? "已进入第四天，本次不再安排第三天提前投资。"
            : "",
        });
    // A manual mill-first replay can outperform both defaults. Name the
    // two unchanged plans by strategy instead of claiming a new ranking.
    if (day === 1 && result.useMillFirst && routes.rest === result.openingComparison?.millFirst && routes.rest)
      comparison = comparison.replace(/最高收益/g, "收益路线").replace(/最速过章/g, "过章路线");
    // The shared renderer expects the investment tab. After reset the
    // engine compares the fastest route instead. Ignore older saved tips
    // that don't identify that route.
    if (
      manual &&
      !useInvestment &&
      (reviewing
        ? key === "ordinary" && manual.route === "fastest"
        : key === "investment")
    )
      comparison += ui.manual(
        day === 1 ? "chapter1112" : "chapter1415",
        manual,
        "investment",
        input,
      );
    if (day === 1 && jointHarvest && key === "investment")
      comparison += ui.manual("chapter1112", jointHarvest, "investment", input)
        .replace("data-manual-tip", "data-joint-harvest");
    if (result.unconfirmed)
      comparison =
        '<p class="hint">四种资源产量达标后，请更新库存和任务状态再规划。</p>';
    if (r.ranking) comparison = ui.controls(key, (k) => !!routes[ids[k]]);
    if (
      routes.ranking ||
      (day === 3 && input.rankingEnabled && !result.unconfirmed)
    )
      comparison = comparison.replace(
        "</div>",
        `<button type="button" class="secondary" data-economic-route="ranking" aria-pressed="${key === "ranking"}" ${routes.ranking ? "" : "disabled"}>冲榜</button></div>`,
      );
    if (r.ranking) comparison += rankingDetail(r);
    const pastLimit =
      day === 3 && !r.ranking && limit && r.start < limit && r.end >= limit;
    if (pastLimit)
      r = { ...r, timeline: r.timeline.filter((event) => event.t < limit) };
    const events = r.timeline;
    const levels = day === 3 ? input.lv : input.levels;
    const marks = result.partial
      ? [14, 15].map((n) => ["第" + n + "章", r.marks[n] ?? null])
      : Object.entries(r.marks).map(([n, t]) => ["第" + Number(n) + "章", t]);
    if (result.unconfirmed) marks.push(["第14章", null], ["第15章", null]);
    if (day === 1 && chapter11Done(input) && marks.length)
      marks[0][1] = undefined;
    if (day === 1)
      marks.unshift([
        "7级君王殿",
        events.find((e) => e.key === "palace" && e.level === 7)?.t,
      ]);
    if (day === 3)
      marks.push([
        "资源地5级",
        events.find((e) => e.key === "tech" && e.level === 5)?.t ??
          (r.levels.tech >= 5 ? r.start : null),
      ]);
    if (day === 3 && reviewing) {
      const prior = priorChapters(r);
      for (const mark of marks)
        if (prior >= 14 && mark[0] === "第14章" || prior >= 15 && mark[0] === "第15章")
          mark[1] = undefined;
    }
    const title = day === 1 ? "第一天" : "第三天";
    const goals =
      day === 1
        ? { palace: "君王殿", wood: "木工所", iron: "冶铁场", stone: "石工所" }
        : {
            wood: "第二木工所",
            iron: "第二冶铁场",
            stone: "第二石工所",
            tech: "资源地",
          };
    const milestones = Object.entries(goals).map(([k, label]) => {
      const ev = events
        .filter(
          (e) =>
            e.key === k &&
            !e.alignment &&
            (r.start >= reference || e.t < reference),
        )
        .at(-1);
      if (day === 1 && r.start >= reference) {
        // An upgrade at the review minute still needs to be performed.
        const when = ev && (dayLabel(ev.t) === dayLabel(r.start)
          ? ui.date(ev.t).split(" ")[1] : dateLabel(ev.t));
        const next = ev ? when + " 升至" + ev.level + "级" : "无需升级";
        return `<div class="rec"><span>${label}</span><strong>${Number(levels?.[k] ?? 0)}级</strong><em>${next}</em></div>`;
      }
      const lv = ev?.level ?? levels?.[k];
      const at = ev ? ui.date(ev.t) : "";
      return `<div class="rec"><span>${label}</span><strong>${Number(lv ?? 0)}级</strong><em>${ev ? (day === 3 ? at.split(" ")[1] : at) + "达成" : "保持当前等级"}</em></div>`;
    });
    const plots = events
      .filter(
        (e) => e.techResource && (r.start >= reference || e.t < reference),
      )
      .map((e) => e.level + "级→" + esc(e.techResource));
    if (day === 3 && !plots.length)
      plots.push(
        r.start < reference ? "第三天不新增资源地科技" : "无新增资源地科技",
      );

    const training = day === 3 && !r.ranking ? ["road", "training"].flatMap(k => {
      const step = events.findLast(e => e.key === k && e.kind === "cost" &&
        !e.alignment && (r.start >= reference || e.t < reference));
      if (!step) return [];
      return [(k === "road" ? "道路地科技" : "精训营") + Number(step.level) +
        "级 · " + dateLabel(step.t)];
    }) : [];
    const points =
      day === 1
        ? firstTimeline(events)
        : events
            .filter(
              (e) =>
                !e.alignment &&
                !(e.seasonalBatch && e.t > r.end && !r.ranking) &&
                (e.kind !== "allocation" || e.pool === "自选资源") &&
                (e.kind !== "supply" ||
                  e.seasonalBatch || (day === 3 && e.title.startsWith("经商 · "))) &&
                !(
                  day === 3 &&
                  ((e.kind === "chapter" &&
                    marks.some(
                      ([name, t]) =>
                        t === undefined && e.title === "完成" + name,
                    )) ||
                    e.title.endsWith("任务奖励") ||
                    e.title === "内城地升至12级" ||
                    (!input.techLandMinutes &&
                      e.title.startsWith("资源地科技新增")))
                ) &&
                !(e.kind === "yield" && e.title.endsWith("增产")) &&
                !/^领取任务/.test(e.title),
            )
            .map((e) => {
              let title = e.title;
              if (day === 3) {
                title = dayThreeTitle(r, e).replace(
                  /^(木工所|冶铁场|石工所|磨坊)([①②])/,
                  (_, name, index) => (index === "①" ? "第一" : "第二") + name,
                );
                if (title.startsWith("军屯 · "))
                  title =
                    "使用" + (e.t < reference ? "第三天" : "第四天") + "军屯";
                const land = title.match(/^(第1[45]章)外城新增(.+)$/);
                if (land) {
                  const plots = [];
                  const pattern = /(\d+)块?(木|铁|石)/g;
                  let match;
                  while ((match = pattern.exec(land[2]))) {
                    const [, n, k] = match;
                    plots.push(
                      { 木: "木材", 铁: "铁矿", 石: "石料" }[k] + n + "块",
                    );
                  }
                  if (plots.length)
                    title =
                      land[1] +
                      "新增土地完成（外城：" +
                      plots.join("、") +
                      "）";
                }
              }
              if (e.seasonalBatch) title = receiptTitle(e.seasonalBatch);
              return { ...e, title, upgrade: e.kind === "cost" };
            });
    if (!pastLimit) points.push(...afterFinish(r));
    const landNotice =
      day === 3 || day === 1
        ? '<p class="hint">实际土地等级、攻占及开发耗时不同，完成时间可能偏移。' +
          (pastLimit ? "这里只列午前操作，后续结算见逐笔资源账本。" : "") +
          "</p>"
        : "";
    return `<article class="card result-hero"><div class="card-head"><h2>模拟结果</h2></div>
      <section class="goal-block economic-comparison">${comparison}</section>
      <div class="time-cards">${marks.map(([label, t]) => `<div class="time-card"><span>${label}</span><strong>${t ? dateLabel(t) : t === null ? (result.partial ? "午前达不到" : "待确认") : "已完成"}</strong>${t ? "<small data-result-date>" + ui.date(t).split(" ")[0] + "</small>" : ""}</div>`).join("")}</div>
      ${result.partial ? afternoonDetails(r, marks) : ""}
      ${!r.ranking && limit && r.chapterAt > limit ? '<p class="offline-warn">预计超过' + "午前目标" + " " + ui.date(limit) + "</p>" : ""}
      <div class="goal-block"><h3>${day === 1 && r.start >= reference ? "当前建筑等级" : (r.start >= reference ? "当前起" : title) + "升级目标"}</h3><div class="recommend">${milestones.join("")}</div>${plots.length ? '<p class="hint">资源地分配：' + plots.join("，") + "</p>" : ""}${training.length ? '<p class="hint north-training-target">' + training.join("，") + "</p>" : ""}</div>${day === 1 ? palaceAdvice(r) : ""}</article>
      <article class="card alloc-card"><div class="card-head"><h2>资源使用明细</h2></div><div class="alloc-grid">${allocation(r)}</div>${day === 3 ? careerReceipts(r) : ""}</article>
      <article class="card"><div class="card-head"><h2>完整时间轴</h2></div>${landNotice}<div class="timeline">${ui.timeline(points, reference, day + 1, true)}</div></article>`;
  }
  function afternoonDetails(morning, marks) {
    const plan = result.outlook;
    if (!plan) return "";
    const targets = [plan.chapter14At, plan.chapter15At, plan.techAt].flatMap((t, i) =>
      t >= limit && marks[i][1] !== undefined ? [marks[i][0] + " " + dateLabel(t)] : []);
    const { after, revised } = plan;
    if (!after?.ledgerVerified) {
      // Older sessions only saved estimated times.
      return targets.length ? '<details class="goal-block"><summary>午后估算</summary><p>' +
        targets.join("，") + '</p><p class="hint">重新规划可查看午后明细。</p></details>' : "";
    }
    const { initial, asOf, stock } = after.economy;
    const land = after.timeline.filter(e => e.outer).at(-1);
    if (land) targets.push("新增外城地全部生效 " + dateLabel(land.t));
    const compare = revised && morning !== revised ?
      '<p class="north-revised">按预计的八、九级地数量从头重算。以下从重算后的库存接续。</p>' +
      '<p>原库存　' + vec(morning.economy.stock) + ' 万<br>重算后　' + vec(initial.stock) +
      ' 万</p><details class="north-replay"><summary>查看重算的午前步骤</summary>' +
      ledgerSteps(revised) + '</details>' :
      '<p>起始库存　' + vec(initial.stock) + ' 万</p>';
    return '<details class="goal-block north-outlook"><summary>午后估算 · ' +
      dateLabel(asOf) + ' 达标</summary>' +
      (targets.length ? '<p class="north-targets">' + targets.join("<br>") + '</p>' : "") +
      '<p class="hint">午后收支不计入午前账本。未填写的后续每日补给不自动计入。</p>' +
      '<h4>' + time(after.start) + ' · 木 / 铁 / 石</h4>' + compare +
      '<p>起始时产　' + vec(initial.production) + ' 万</p>' +
      '<h4>午后步骤</h4>' + ledgerSteps(after) +
      '<p>' + time(asOf) + ' 预计结余<br>' + vec(stock) + ' 万</p>' +
      '<p>未用补给　' + esc(supplies(after.economy)) + '</p></details>';
  }
  function taskLabel(task) {
    const goal = task.goal ? (task.pair ? " 两座均达 " : " ") + task.goal + "级" : "";
    return "第" + task.chapter + "章 · " + task.name + goal;
  }
  function outerSchedule(route) {
    if (day !== 1 || !route.ledgerVerified || !route.plotAudit?.length) return "";
    const lines = route.plotAudit.map(({ slot, start, end, level, resource }, i, list) => {
      const date = time(start).slice(0, 5);
      const header = !i || slot === 5 || time(list[i - 1].start).slice(0, 5) !== date;
      const until = time(end).slice(0, 5) === date ? time(end).slice(-5) : time(end);
      const row = '<div><span>' + Number(slot) + ' · ' + "木铁石"[resource] + Number(level) +
        '级</span><span>' + time(start).slice(-5) + ' → ' + until + '</span><b>' +
        (end - start) / 60000 + ' 分</b></div>';
      return (header ? '<h4>第 ' + (slot <= 4 ? 11 : 12) + ' 章 · ' + date + '</h4>' : "") + row;
    }).join("");
    return '<details class="north-plot-times"><summary>外城开发 · ' + route.plotAudit.length +
      ' 块</summary><p>按开工时间计算。第二天 12:00 前每块 5 分钟，此后每块 3 分钟。</p>' +
      '<div><span>地块</span><span>开工 → 生效</span><span>耗时</span></div>' +
      lines + '</details>';
  }
  function chapterHarvests(route) {
    const audit = route.innerAudit;
    if (!audit || !route.ledgerVerified || (input.career ?? "store") !== "store") return "";
    const { prior, harvests } = audit;
    const beforeChapter = input.store4 === "now" ? 14 : input.store4 === "before15" ? 15 : 0;
    const missed = beforeChapter && !harvests.some(h => h.t >= reference) &&
      (prior >= beforeChapter || route.marks[beforeChapter] < reference);
    if (!harvests.length && !missed) return "";
    const quantity = values => values.map(n => Number(n).toLocaleString("zh-CN")).join(" / ");
    const lines = harvests.map(({ t, levels, base, extra }) => {
      const gain = base.map((value, i) => value + extra[i]);
      const plots = levels[0] ? "木铁 " + Number(levels[0]) + " 级" +
        (levels[2] ? " · 石 " + Number(levels[2]) + " 级" : " · 未增石地") : "还没有章节新增地";
      return '<div><strong>' + (t < reference ? "第三天" : "第四天") + " " + time(t) +
        '</strong><span>原有地块</span><b>' + quantity(base) +
        '</b><span>章节新增地</span><small>' + plots + '</small><b>' + quantity(extra) +
        '</b><span>本次到账</span><strong>' + quantity(gain) + '</strong></div>';
    }).join("");
    const skip = missed ? '<p>第 ' + beforeChapter +
      ' 章已完成，第四天没有计入章前五谷。若仍可使用，请改选「指定时间」后重算。</p>' : "";
    return '<details class="north-inner-rates north-chapter-harvest"><summary>五谷丰登 · 到账 ' +
      harvests.length + ' 次</summary><p>按木 / 铁 / 石原值显示。基准地况每种 5 块，章节新增地另计。</p>' +
      lines + skip + '</details>';
  }
  function innerReceipts(route) {
    if (day === 3) return chapterHarvests(route);
    if (day !== 2 || !route.ledgerVerified) return "";
    const entries = route.timeline.filter(e =>
      e.kind === "yield" && e.title.startsWith("内城达到") ||
      e.kind === "income" && e.title === "五谷丰登");
    if (!entries.length) return "";
    const amount = (values, signed) => values.map(n => {
      const value = Math.round(n);
      return (signed && value > 0 ? "+" : "") + value.toLocaleString("zh-CN");
    }).join(" / ");
    const lines = entries.map(e => {
      const rate = e.kind === "yield";
      const label = rate ? "内城时产变化" : "五谷到账";
      const value = amount(rate ? e.production : e.amount, rate);
      return "<div><span>" + time(e.t) + "　" + label + "</span><strong>" +
        value + "</strong></div>";
    });
    const count = entries.filter(e => e.kind === "income").length;
    return '<details class="north-inner-rates"><summary>内城时产' +
      (count ? " · 五谷到账 " + count + " 次" : "变化") +
      '</summary><p>木 / 铁 / 石，按实际数量显示。时产变化从标注时间起生效，五谷一次到账。</p>' +
      lines.join("") + "</details>";
  }
  function dailyReceipts(route) {
    if (!route.ledgerVerified || !route.receiptAudit?.length) return "";
    const groups = new Map();
    const packs = ["屯田", "金箱", "紫箱（2万）", "紫箱", "蓝箱", "自选资源"];
    const materials = ["木材", "铁矿", "石料"];
    let lost = 0;
    for (const row of route.receiptAudit) {
      if (!groups.has(row.t)) groups.set(row.t, []);
      const parts = [];
      if (row.amount) {
        if (row.rate) {
          parts.push("木铁石各 " + fmt(row.amount[0]) + " 万", "时产各 +" + row.rate);
        } else row.amount.forEach((n, i) => {
          if (n) parts.push(materials[i] + " " + fmt(n) + " 万");
        });
        if (row.credit) parts.push("可分配 " + fmt(row.credit) + " 万");
      } else {
        row.supplied.forEach((n, i) => {
          if (n) parts.push(packs[i] + (i === 5 ? " " + fmt(n) + " 万" : " × " + n));
        });
      }
      lost += row.lost || 0;
      const warning = row.lost ? '<strong>超出 20 次上限，损失 ' + row.lost + ' 次</strong>' : "";
      const name = row.military ? "军屯" : row.source || "补给";
      const label = row.rate ? esc(name).replace("，接管", "，<br>接管")
        .replace(/\d+级城/g, "<i>$&</i>") : esc(name);
      groups.get(row.t).push('<li><span>' + label + '</span><b>' +
        (parts.map(part => "<i>" + esc(part) + "</i>").join("、") || "未入账") +
        '</b>' + warning + '</li>');
    }
    const blocks = [];
    for (const [t, list] of groups) {
      const late = t > route.end;
      blocks.push('<section' + (late ? ' class="settlement"' : '') + '><h4>' +
        time(t) + (late ? ' · 仅结算' : '') + '</h4><ul>' + list.join("") + '</ul></section>');
    }
    const caption = day === 4 ? "补给核对" :
      route.receiptAudit.some(row => row.rate) ? "攻城与赛季资源核对" : "赛季资源核对";
    return '<details class="north-supplies' + (day < 4 ? ' north-scheduled' : '') + '"><summary>' + caption + ' · ' + groups.size +
      ' 个时点' + (lost ? ' · 屯田损失 ' + lost + ' 次' : '') + '</summary><small>' +
      (day === 4 ? '箱子、屯田和自选按实际到账列出，使用时再计入库存。' :
        '木铁石直接入库，可分配额度兑换后入库。每笔收入只计一次。') +
      (route.receiptAudit.at(-1).t > route.end ?
        '「仅结算」只用于比较路线结余，不能用于此前的升级。' : '') +
      '</small>' + blocks.join("") + '</details>';
  }
  function taskReceipts(route) {
    if (!route.ledgerVerified || !Array.isArray(route.taskAudit) || !route.taskAudit.length)
      return "";
    const tasks = route.taskAudit;
    const posted = tasks.filter(task => Number.isFinite(task.at) && task.amount.some(Boolean));
    const total = [0, 1, 2].map(i => posted.reduce((n, task) => n + task.amount[i], 0));
    const lines = tasks.map((task, i) => {
      const funded = task.amount.some(Boolean);
      const received = Number.isFinite(task.at);
      const status = task.previous ? (funded ? "期初已领" : "期初已完成") :
        received ? time(task.at) + (funded ? " 入账" : " 完成") : "未计入";
      const label = esc(taskLabel(task));
      const link = received ? '<button type="button" data-receipt-link="' + i +
        '" aria-label="查看' + label + '流水">查流水</button>' : "";
      return '<li><b>' + label + '</b><span>' + status + '</span><small>' +
        (task.assumed && !task.previous ? "按已达标估算 · " : "") +
        (funded ? vec(task.amount) + " 万" : "无木铁石奖励") + '</small>' + link + '</li>';
    });
    return '<details class="north-receipts"><summary>任务奖励 · 本次入账 ' +
      posted.length + ' 项</summary><p>木 / 铁 / 石合计<strong>' + vec(total) +
      ' 万</strong></p><small>已包含在「任务与补给」中。期初已领和未计入的奖励不再相加。</small><ul>' +
      lines.join("") + '</ul></details>';
  }
  function bindReceipts(book) {
    book.addEventListener("click", event => {
      const control = event.target.closest("[data-receipt-link],[data-receipt-back]");
      if (!control) return;
      event.stopPropagation();
      const index = control.dataset.receiptLink ?? control.dataset.receiptBack;
      const attr = control.hasAttribute("data-receipt-link") ? "back" : "link";
      const target = book.querySelector('[data-receipt-' + attr + '="' + index + '"]');
      if (!target) return;
      target.closest("details").open = true;
      book.querySelector(".north-receipt-focus")?.classList.remove("north-receipt-focus");
      const row = target.parentElement;
      row.classList.add("north-receipt-focus");
      target.focus({ preventScroll: true });
      row.scrollIntoView({ block: "center", behavior: "instant" });
    });
  }
  function ledgerSteps(route, linkTasks = false) {
    const { timeline, economy, start, ledgerVerified } = route;
    const tasks = ledgerVerified && linkTasks && Array.isArray(route.taskAudit) ? route.taskAudit : [];
    const receipts = new Map();
    for (const [i, task] of tasks.entries()) {
      if (!Number.isFinite(task.at)) continue;
      const event = timeline.find(e => e.kind === "income" && e.t === task.at &&
        e.title === task.title && e.taskId === task.id);
      if (event) receipts.set(event, { label: taskLabel(task), i });
    }
    const title = e => receipts.get(e)?.label ?? e.title;
    const back = e => receipts.has(e) ? '<button type="button" data-receipt-back="' +
      receipts.get(e).i + '">返回任务</button>' : "";
    const clusters = [];
    for (const item of timeline) {
      if (clusters.at(-1)?.t !== item.t)
        clusters.push({ t: item.t, items: [] });
      clusters.at(-1).items.push(item);
    }
    let previous = { t: start, stock: economy.initial.stock, rate: economy.initial.production };
    // A comparison can end later than the last upgrade. Never treat
    // production in this interval as available at the earlier visit.
    if (ledgerVerified && economy.asOf > (clusters.at(-1)?.t ?? start))
      clusters.push({ t: economy.asOf, items: [] });
    return clusters
      .map(({ t, items }) => {
        const brief = items
          .filter((x) => x.kind === "chapter" || x.kind === "cost")
          .map((x) => x.title);
        const list = brief.length ? brief : items.map(title);
        const first = items[0];
        let growth = "", overflow = false;
        if (ledgerVerified && t > previous.t) {
          const minutes = (t - previous.t) / (day === 4 ? 1 : 60000);
          const produced = previous.rate.map(n => n * minutes / 60);
          const available = first ? first.stock.map((n, i) =>
            n + (first.kind === "cost" ? 1 : -1) * first.amount[i]) : economy.stock;
          const kept = available.map((n, i) => Math.max(0, n - previous.stock[i]));
          const lost = produced.map((n, i) => Math.max(0, n - kept[i]));
          overflow = lost.some(n => n > 0.01);
          growth = '<div class="offline-step north-production"><b>自然生产 · ' +
            Number(minutes.toFixed(2)) + ' 分钟</b><small>入库 ' + vec(kept) + ' 万</small>' +
            (overflow ? '<small class="offline-warn">仓库溢出 ' + vec(lost) + ' 万</small>' : '') +
            '<small>' + (first ? "操作前库存 " : "期末库存 ") + vec(available) + " 万</small></div>";
        }
        previous = items.at(-1);
        return (
          "<details><summary><time>" +
          time(t) +
          "</time><span>" +
          (overflow ? '<b class="offline-warn">有溢出 · </b>' : '') +
          (items.length ? esc(list.slice(0, 2).join("、")) : "结算至期末") +
          (list.length > 2 ? " 等 " + list.length + " 项" : "") +
          "</span></summary>" + growth +
          items
            .map(
              (x) =>
                '<div class="offline-step"><b>' +
                (x.alignment ? "对比结算 · " : "") +
                esc(title(x)) +
                "</b><small>" +
                (x.amount.some(Boolean)
                  ? (x.kind === "cost" ? "消耗 " : "到账 ") +
                    vec(x.amount) +
                    " 万 · "
                  : "") +
                "结余 " +
                vec(x.stock) +
                " 万</small>" +
                (x.production.some(Boolean)
                  ? "<small>时产 " + vec(x.rate) + " 万</small>"
                  : "") +
                back(x) + "</div>",
            )
            .join("") +
          "</details>"
        );
      })
      .join("");
  }
  function millControls(base, route, key) {
    const { first, last } = base.millWindow;
    const start = base.timeline[first].t;
    const end = base.timeline[last].t;
    const selected = route.timeline[first].t;
    const minutes = (end - start) / 60000;
    const gaps = millGaps.filter(g => g * 2 <= minutes);
    const savedGap = route === base ? 0 : route.millGap || 0;
    let gap = savedGap;
    const box = document.createElement("section");
    box.className = "north-mill";
    box.innerHTML =
      '<strong>第二磨坊 · 可集中升级</strong>' +
      '<p>最早可升 ' + dateLabel(start) + '<br>升满时间 ' + dateLabel(end) +
      '<br>过章时间和结算不变。</p>' +
      (gaps.length ? '<div class="mill-gaps" role="group" aria-label="最短操作间隔">' +
        '<span>最短间隔（分钟）<small>从最早可升时刻开始计时</small></span>' +
        gaps.map(g => '<button class="secondary" type="button" aria-label="' + g +
          ' 分钟" data-mill-gap="' + g + '">' + g + '</button>').join("") + '</div>' : '') +
      '<label>首批时间' + (gaps.length ? '（拖动取消间隔）' : '') +
      '<input type="range" min="0" step="1" aria-label="第二磨坊首批时间"></label>' +
      '<output aria-live="polite"></output><ol data-mill-preview aria-label="升级批次预览"></ol>' +
      '<div><button class="secondary" type="button" data-mill-apply>应用时间</button>' +
      '<button class="secondary" type="button" data-mill-all></button></div>';
    const field = box.querySelector("input");
    const apply = box.querySelector("[data-mill-apply]");
    const merge = box.querySelector("[data-mill-all]");
    const choices = box.querySelectorAll("[data-mill-gap]");
    field.max = minutes;
    const picked = () => start + Number(field.value) * 60000;
    function preview() {
      const at = picked();
      const plan = window.northMillSchedule(base, at, gap);
      const batches = new Map();
      for (const e of plan.timeline.slice(first, last + 1)) batches.set(e.t, e.level);
      const label = dateLabel(at) + " 升至 " + batches.get(at) + " 级，共 " + batches.size + " 批";
      box.querySelector("output").textContent = label;
      box.querySelector("[data-mill-preview]").innerHTML = Array.from(batches, ([t, level]) =>
        "<li>" + dateLabel(t) + " <b>升至 " + level + " 级</b></li>").join("");
      field.setAttribute("aria-valuetext", label);
      for (const button of choices)
        button.setAttribute("aria-pressed", String(+button.dataset.millGap === gap));
      apply.disabled = at === selected && gap === savedGap;
    }
    function reset() {
      gap = savedGap;
      field.value = (selected - start) / 60000;
      preview();
    }
    for (const button of choices) button.onclick = () => {
      if (root.dataset.state === "stale") return;
      const value = +button.dataset.millGap;
      gap = gap === value ? 0 : value;
      field.value = gap;
      preview();
    };
    field.addEventListener("north:reset", reset);
    field.oninput = field.onchange = (event) => {
      event.stopPropagation();
      if (root.dataset.state === "stale") return;
      gap = 0;
      preview();
    };
    box.onclick = (event) => event.stopPropagation();
    reset();
    merge.textContent = selected === end ? "恢复分批" : "合为一批";
    const change = (at, interval, focus) => {
      if (root.dataset.state === "stale") return;
      if (at === start) delete base.millAt;
      else base.millAt = at;
      if (interval) base.millGap = interval;
      else delete base.millGap;
      const ledgerOpen = panel.querySelector(".local-ledger")?.open;
      write(key);
      if (ledgerOpen) panel.querySelector(".local-ledger").open = true;
      saveChoice();
      const control = panel.querySelector(".north-mill " + focus);
      control.focus({ preventScroll: true });
      control.closest(".north-mill").scrollIntoView({ block: "nearest" });
    };
    apply.onclick = () => change(picked(), gap, "input");
    merge.onclick = () => change(selected === end ? start : end, 0, "[data-mill-all]");
    panel.querySelector(".timeline").before(box);
  }
  function compareSearches(hero, key, id, active) {
    const previous = routeSelection(counterpart);
    const target = id === "ranking" && counterpart.useRankingAlternative && previous.armyOption
      ? previous.armyOption : previous.routes[id];
    const available = target && !(day === 2 && id === "fastest" &&
      target.chapterAt >= (counterpart.newbie ?? reference + 180 * 60000));
    const box = document.createElement("section");
    box.className = "north-search-compare";
    const heading = document.createElement("strong");
    heading.textContent = result.refined ? "当前为优化后方案" : "当前为原方案";
    box.append(heading);
    const note = document.createElement("small");
    if (!available) {
      note.textContent = "另一套方案没有这条路线，切换后显示可用路线。";
    } else {
      const [a, b] = result.refined ? [target, active] : [active, target];
      const grid = document.createElement("div");
      grid.className = "north-search-values";
      grid.dataset.current = result.refined ? "expanded" : "original";
      const line = (title, left, right, date) => {
        const label = document.createElement("span");
        label.textContent = title;
        if (date) {
          const tag = document.createElement("small");
          tag.textContent = date;
          label.append(tag);
        }
        grid.append(label);
        for (const value of [left, right]) {
          const field = document.createElement("span");
          if (title === "结余资源") field.className = "north-balance";
          if (["屯田", "紫箱", "蓝箱"].includes(title)) field.className = "north-split-counts";
          field.textContent = value;
          grid.append(field);
        }
      };
      line("对照", "原方案", "优化后");
      if (a.ranking && b.ranking) {
        line("新增繁荣", a.ranking.gain, b.ranking.gain);
      } else {
        const stamp = day === 4 ? time : dateLabel;
        const pair = (name, x, y) => {
          if (!Number.isFinite(x) || !Number.isFinite(y)) return;
          const first = stamp(x), second = stamp(y);
          const sameDay = first.slice(0, -5) === second.slice(0, -5);
          if (sameDay)
            line(name, first.slice(-5), second.slice(-5), first.slice(0, -5).trim());
          else line(name, first, second);
        };
        for (const n of [[], [11, 12], [13], [14, 15], [16, 17]][day]) {
          if (n === 11 && chapter11Done(input)) continue;
          pair("第" + n + "章", a.marks?.[n], b.marks?.[n]);
        }
        const describeArmy = counts =>
          counts?.map((n, i) => n ? "木铁石"[i] + n : "").join("");
        if (day === 1 && input.reviewLandCount === 4) {
          for (const pool of ["屯田", "紫箱", "蓝箱"]) {
            const before = reviewSupply(a, pool, true), after = reviewSupply(b, pool, true);
            if (before !== after) line(pool, before, after);
          }
          const old = compactPlots(plotSequence(a)), next = compactPlots(plotSequence(b));
          if (old !== next) line("后5块", old, next);
        }
        if (day === 4) {
          const draws = (input.events ?? []).filter(e =>
            e.key === "military" && e.count && e.t >= input.start &&
            ["auto", "exclude"].includes(e.mode) && e.t <= Math.max(a.end, b.end)
          ).sort((x, y) => x.t - y.t);
          for (const draw of draws) {
            const split = route => {
              // An amount after completion belongs to the settlement only.
              if (draw.t > route.end) return "已达标";
              const counts = route.choice?.byEvent?.[draw.id ?? String(draw.t)];
              return describeArmy(counts);
            };
            const old = split(a), next = split(b);
            if (old && next && old !== next) line("军屯", old, next, time(draw.t));
          }
        } else {
          // Use the actual payouts. The preview in the form may contain
          // a different distribution, or an already expired harvest.
          const batches = route => new Map(route.timeline
            .filter(e => e.kind === "income" && e.title.startsWith("军屯 · "))
            .map(e => [e.t, describeArmy(e.amount.map(n => n / 103500))]));
          const upcoming = batches(b);
          for (const [at, old] of batches(a)) {
            const next = upcoming.get(at);
            if (next && next !== old) line("军屯", old, next, stamp(at));
          }
        }
        if (!result.partial && !counterpart.partial) {
          if (day !== 4 || a.end !== a.marks?.[17] || b.end !== b.marks?.[17])
            pair("全部达标", a.end, b.end);
          const minutes = Math.round((b.end - a.end) / (day === 4 ? 1 : 60000));
          const delta = Math.abs(minutes);
          const duration = (delta >= 60 ? Math.floor(delta / 60) + " 小时" : "") +
            (delta % 60 ? (delta >= 60 ? " " : "") + delta % 60 + " 分钟" : "");
          note.textContent = minutes
            ? "优化后" + (minutes < 0 ? "提前 " : "晚 ") + duration + "达标。"
            : "两套方案达标时间相同。";
        }
        const times = result.refined ? [previous.comparisonAt, comparisonAt] : [comparisonAt, previous.comparisonAt];
        const until = Math.max(...times);
        const different = times[0] !== times[1];
        const minutes = (t) => (until - t) / (day === 4 ? 1 : 60000);
        const balance = (route, at) => {
          if (!different) return route.comparisonExact ?? route.comparisonValue;
          const report = route.comparison;
          if (result.partial || counterpart.partial || result.unconfirmed ||
              counterpart.unconfirmed || !route.ledgerVerified ||
              report?.asOf !== at || !Number.isFinite(route.comparisonExact)) return;
          const extra = minutes(at);
          if (!extra) return route.comparisonExact;
          if (!Number.isInteger(extra) || !(report.productionMinutes >= extra) ||
              report.finalProduction?.length !== 3) return;
          // Extend only the displayed total. Keep the two ledgers, unused
          // supplies, route times and saved sessions at their own cutoffs.
          const gain = report.finalProduction.reduce((n, rate) => n + rate * extra / 60, 0);
          return route.comparisonExact + gain;
        };
        const left = balance(a, times[0]), right = balance(b, times[1]);
        if (different && (times[0] !== a.end || times[1] !== b.end))
          pair("结算", ...times);
        if (Number.isFinite(left) && Number.isFinite(right)) {
          const number = n => n.toLocaleString("zh-CN", { maximumFractionDigits: 1 });
          const shown = (route, at, value) =>
            at === until && Number.isFinite(route.comparisonWan)
              ? route.comparisonValue : Math.round(value);
          const leftShown = shown(a, times[0], left), rightShown = shown(b, times[1], right);
          // Keep exact half-points when possible. Repeating minute fractions
          // do not fit both columns on mobile, so explain the rounded totals.
          const gain = Math.sign(right - left) * Math.round(Math.abs(right - left));
          const mismatch = gain !== rightShown - leftShown;
          const precise = mismatch && [left, right].every(n =>
            Math.abs(n * 2 - Math.round(n * 2)) < 1e-6);
          line("结余资源", number(precise ? left : leftShown), number(precise ? right : rightShown),
            different ? stamp(until) : undefined);
          if (different) {
            const first = times[0] < times[1] ? 0 : 1;
            note.textContent += (first ? "优化后方案" : "原方案") +
              "补计 " + minutes(times[first]) + " 分钟产量。";
          }
          note.textContent += !gain ? "两套方案结余相同。" :
            "优化后结余" + (gain > 0 ? "多 " : "少 ") + number(Math.abs(gain)) + "。";
          if (mismatch && !precise)
            note.textContent += "差额按两套方案的实际结余相减后取整。";
        } else if (different) {
          note.textContent += "结算时间不同，资源总数不能直接比较。";
        }
      }
      box.append(grid);
    }
    if (note.textContent) box.append(note);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary";
    button.dataset.searchSwitch = "";
    button.disabled = adviceJobs.has(result);
    button.textContent = button.disabled ? "建议比较中…" :
      result.refined ? "切回原方案" : "查看优化后方案";
    button.onclick = event => {
      event.stopPropagation();
      if (button.disabled || root.dataset.state === "stale" || !root.contains(button)) return;
      const ledgerOpen = panel.querySelector(".local-ledger")?.open;
      // Preserve the object held by the form's native session controller.
      otherSearch.set(result, { ...result });
      for (const name of Object.keys(result)) delete result[name];
      Object.assign(result, counterpart);
      if (day === 4) {
        // The last chapter stores the selected tab separately. Let its
        // controller render, set the ready state and save in one operation.
        if (!available) window.localRender(root, result, input, key);
        panel.querySelector('[data-economic-route][aria-pressed="true"]').click();
      } else {
        window.localRender(root, result, input, key);
        saveChoice();
      }
      if (ledgerOpen) panel.querySelector(".local-ledger").open = true;
      const next = panel.querySelector("[data-search-switch]");
      next?.focus({ preventScroll: true });
      next?.closest(".north-search-compare").scrollIntoView({ block: "nearest" });
    };
    const hint = document.createElement("small");
    hint.textContent = keepComparison(root, result, input, counterpart)
      ? "本标签页可恢复本章最近一次对照。会话只保存当前方案。"
      : "离开本页只保留当前方案。";
    box.append(button, hint);
    hero.querySelector(".offline-note").before(box);
  }
  const altOrder = freeOpening && result.openingComparison?.alternativeOrder;
  const trial = day === 1 && result.openingTrials &&
    openingTrialPanel(root, result.openingTrials, result.openingOrders, time,
      (!freeOpening || altOrder) && result.openingComparison?.orders, altOrder);
  const write = (key) => {
    const creditOpen = panel.querySelector(".north-credit")?.open;
    const preview = day === 2 && key === "investment" &&
      (result.previewPlan === "preview" ? result.advice :
        result.previewPlan === "previewExtra" ? result.advice?.extra : undefined);
    const id = ids[key],
      base =
        id === "ranking" && armyOption && result.useRankingAlternative
          ? armyOption
          : preview?.route ?? routes[id],
      adjustable = day === 3 && !base.ranking && base.millWindow,
      r = adjustable ? window.northMillSchedule(base) : base,
      e = r.economy;
    result.selectedRoute = id;
    if (day === 2)
      root.dataset.route =
        key === "ordinary"
          ? "fastest"
          : key === "noNight"
            ? "noNight"
            : "resource";
    const unused = { ...(r.planEconomy ?? e).unused };
    if (day === 2 && e.expeditionRemaining)
      unused.蓝箱 -= e.expeditionRemaining;
    const usage = Object.entries(unused)
      .filter(([, v]) => v > 0)
      .map(
        ([k, n]) =>
          esc(k) +
          (k === "自选资源" ? " " + fmt(n) + " 万" : " × " + Number(n)),
      )
      .join("，");
    const fourth = day === 4 && dayFourView({ ...result, routes }, input);
    const detailsOpen = !!panel.querySelector(".economy-details[open]");
    const plotsOpen = !!panel.querySelector(".north-land-rates[open]");
    const scoreOpen = !!panel.querySelector(".north-rank-split[open]");
    const changesOpen = !!panel.querySelector(".north-rank-changes[open]");
    comparisonRows = undefined;
    panel.innerHTML = fourth
      ? ui.day4(fourth, input, {
          grouped: true,
          selected: key,
        })
      : common(r, key, preview);
    if (comparisonRows) detailTable(detailsOpen);
    const hero = panel.querySelector(".result-hero");
    if (day === 3 && !reviewing) {
      for (const label of panel.querySelectorAll("[data-route-summary] > span:first-child strong")) {
        const chapters = label.textContent.split("；");
        if (chapters.length !== 2) continue;
        label.classList.add("north-chapter-times");
        label.replaceChildren(...chapters.map((text) => {
          const line = document.createElement("span");
          line.textContent = text;
          return line;
        }));
      }
    }
    if (r.ranking && armyOption) {
      rankingArmy(hero, r);
      if (changesOpen) hero?.querySelector(".north-rank-changes")?.setAttribute("open", "");
    }
    if (day === 3 && r.ranking?.breakdown && r.ranking.gain) {
      const score = hero?.querySelector("[data-ranking-summary] .ranking-gain");
      if (reviewing && r.ranking.baseGain === 0) {
        const note = score?.closest("p")?.nextElementSibling;
        if (note?.matches("p:not([role])"))
          note.textContent = "第 14、15 章和资源地 5 级已完成。只计算本次新增繁荣，不含第 16、17 章奖励。";
      }
      score?.closest("p")?.after(rankingBreakdown(r.ranking.breakdown, scoreOpen));
    }
    const picker = hero?.querySelector(".route-actions");
    if (picker) {
      picker.setAttribute("role", "group");
      picker.setAttribute("aria-label", "查看规划路线");
      picker.classList.toggle("four-routes", picker.children.length === 4);
    }
    // The day-four renderer puts the ordinary route comparison above the
    // ranking when that tab is selected. Keep the tabs in place and surface
    // the ranking itself, including its own cutoff, resources and timeline.
    if (fourth && r.ranking && picker) {
      const timeline = panel.querySelector("[data-rank-timeline]");
      const card = timeline?.closest("article");
      const title = card?.querySelector(".card-head");
      const score = card?.querySelector("p");
      if (title && score && card !== hero) {
        const detail = document.createElement("section");
        detail.className = "north-rank-result";
        const balance = document.createElement("dl");
        balance.className = "north-rank-balance";
        balance.setAttribute("aria-label", "截止时剩余资源");
        balance.innerHTML = ["木材", "铁矿", "石料"]
          .map((name, i) => {
            const n = Number((e.stock[i] / 10000).toFixed(2));
            return (
              "<div><dt>剩余" +
              name +
              "</dt><dd>" +
              n +
              "<small> 万</small></dd></div>"
            );
          })
          .join("");
        const scope = document.createElement("p");
        scope.className = "hint";
        scope.textContent =
          fourth.ranking.scope +
          (unused.自选资源
            ? " 未分配赛季资源 " + fmt(unused.自选资源) + " 万。"
            : "");
        detail.append(score);
        const split = r.ranking.breakdown;
        if (split?.items?.length) detail.append(rankingBreakdown(split, scoreOpen));
        if (r.ranking.basicGain != null) {
          const extra = r.ranking.gain - r.ranking.basicGain;
          const note = document.createElement("p");
          note.className = "hint";
          note.textContent = extra > 0
            ? "同一军屯安排下，计入进阶科技比常规方案多 " + extra.toLocaleString("zh-CN") +
              " 繁荣。展开上方明细核对起始等级。"
            : "已试算进阶科技，未找到分数更高的方案，保留常规升级顺序。";
          if (r.ranking.optionalResearch?.length)
            note.textContent += " 已按解锁状态试算" + r.ranking.optionalResearch
              .map(item => item.name + "（当前 " + item.level + " 级）").join("、") + "。";
          detail.append(note);
        }
        if (r.ranking.idleLoss) {
          const storage = document.createElement("p");
          storage.className = "hint";
          const total = values => values.reduce((sum, n) => sum + n, 0);
          const lost = total(e.loss);
          storage.textContent = "若等到截止时才升级，预计因满仓少收 " +
            fmt(total(r.ranking.idleLoss)) + " 万资源。" +
            (lost > 0.01 ? "按此顺序仍会溢出 " + fmt(lost) + " 万。" : "按此顺序升级可避免溢出。");
          detail.append(storage);
        }
        detail.append(balance, scope, timeline);
        hero.replaceChildren(title, picker, detail);
        card.remove();
      }
    }
    if ((fourth || day === 3) && !r.ranking && picker) {
      const events =
        day === 3
          ? r.timeline.filter(
              (e) =>
                e.kind === "income" &&
                !e.alignment &&
                e.title.startsWith("军屯 · "),
            )
          : (input.events ?? [])
              .filter(
                (e) =>
                  e.key === "military" &&
                  e.count &&
                  e.t >= input.start &&
                  e.t <= comparisonAt &&
                  (r.choice?.byEvent?.[e.id ?? String(e.t)] ||
                    (e.amount &&
                      e.unit &&
                      !["auto", "exclude"].includes(e.mode))),
              )
              .sort((a, b) => a.t - b.t);
      if (events.length) {
        const list = document.createElement("dl");
        list.className = "north-troop-times north-harvest";
        list.setAttribute("aria-label", "本路线军屯安排");
        for (const event of events) {
          const label = document.createElement("dt");
          const value = document.createElement("dd");
          const settlement = event.t > r.end;
          if (day === 3) {
            const mode =
              input[event.t < reference ? "militaryMode3" : "militaryMode4"];
            const prefix = ["auto", "exclude"].includes(mode)
              ? "智能军屯"
              : "军屯";
            label.textContent = prefix + " · " + dateLabel(event.t);
            value.textContent = event.title.slice("军屯 · ".length);
          } else {
            label.textContent =
              (settlement ? "仅结算" : "军屯") + " · " + time(event.t);
            const counts =
              r.choice?.byEvent?.[event.id ?? String(event.t)] ??
              event.amount.map((n) => n / event.unit);
            counts.forEach((n, i) => {
              if (!n) return;
              if (value.childNodes.length) value.append("、");
              const part = document.createElement("span");
              part.textContent = ["木材", "铁矿", "石料"][i] + " × " + n;
              value.append(part);
            });
            if (settlement) {
              label.className = "settlement";
              value.className = "settlement";
            }
          }
          list.append(label, value);
        }
        (hero.querySelector(".time-cards") ?? picker).after(list);
        const flexible = fourth && events.filter(e =>
          ["auto", "exclude"].includes(e.mode) && e.t <= r.end);
        if (fourth && (result.dailyCoverage?.length || (!result.refined && flexible.length > 1))) {
          const box = document.createElement("details");
          box.className = "north-daily-search";
          const summary = document.createElement("summary");
          summary.textContent = result.refined ? "跨日军屯怎么选出的？" : "如何调整每天的军屯？";
          box.append(summary);
          if (result.dailyCoverage?.length) {
            const labels = { fastest: "最速过章", yield: "最高收益", rest: "拒绝熬夜" };
            box.append("按入选的升级顺序，分别调整达标前可用的军屯。以下次数不含原组合。");
            const rows = document.createElement("ul");
            for (const { routes, slots, width, total, distant } of result.dailyCoverage) {
              const row = document.createElement("li");
              const label = document.createElement("span");
              label.textContent = routes.map(key => labels[key]).join("、");
              const note = document.createElement("b");
              note.textContent = (width === slots ? slots + " 批全部组合"
                : slots + " 批，每次调整连续 " + width + " 批" +
                  (distant ? "，另试任意两批和三批" : "")) +
                " · " + total.toLocaleString("zh-CN") + " 次";
              row.append(label, note);
              rows.append(row);
            }
            box.append(rows);
          } else {
            box.append("点「继续优化」可按天调整智能军屯，一起比较不同日期的木、铁、石分配。");
          }
          box.append("手选的组合保持不变。标为「仅结算」的军屯不用于本路线的升级。");
          list.after(box);
        }
      }
      {
        const draws = r.timeline.filter(e => e.beforeReset && e.pool === "屯田");
        const lost = day === 3 && r.timeline.find(e =>
          e.kind === "farm-overflow" && e.t === input.day4 && e.t > r.start)?.lost;
        if (draws.length || lost) {
          const hint = document.createElement("div");
          hint.className = "north-farm-reset";
          const title = document.createElement("strong");
          title.textContent = "屯田上限 20 次 · " + (draws.length ? "刷新前先用" : "刷新提醒");
          hint.append(title);
          for (const e of draws) {
            const line = document.createElement("span");
            line.textContent = time(e.t) + "　" + ["木材", "铁矿", "石料"][e.resource] +
              " × " + e.count + "（共 " + fmt(e.unit * e.count) + " 万）";
            hint.append(line);
          }
          const note = document.createElement("span");
          note.textContent = lost
            ? "07:00 刷新时" + (draws.length ? "仍" : "") + "将损失 " + lost + " 次屯田。"
            : "已计入时间轴，给 07:00 新增的屯田留出次数。";
          hint.append(note);
          if (lost && !result.refined && !result.partial && input.task?.prod !== false &&
              input.start < input.cutoff) {
            const action = document.createElement("button");
            action.type = "button";
            action.className = "secondary";
            action.dataset.tryFarm = "";
            action.textContent = counterpart ? "查看优化后方案" : "试算提前屯田";
            action.onclick = event => {
              event.stopPropagation();
              panel.querySelector(counterpart ? "[data-search-switch]" : "[data-local-more]")?.click();
            };
            hint.append(action);
          }
          (hero.querySelector(".time-cards") ?? picker).after(hint);
        }
      }
      if (fourth) {
        const schedule = creditSchedule(r.timeline);
        if (schedule)
          (
            hero.querySelector(".north-daily-search") ??
            hero.querySelector(".north-harvest") ??
            hero.querySelector(".time-cards") ??
            picker
          ).after(schedule);
        const gate = troopChecks?.[r.barracksAt16];
        if (gate && gate.finish <= r.chapter16At) {
          const section = document.createElement("div");
          section.className = "north-troop-gate";
          const label = document.createElement("strong");
          label.textContent = "军营 " + r.barracksAt16 + " 级 · 三将各 " +
            gate.targetLevel + " 级";
          const detail = document.createElement("span");
          detail.textContent = gate.battles
            ? "还需打 " + gate.land + " 级地 " + gate.battles + " 场，" +
              (gate.extraUsed ? "每将补 " + gate.extraUsed + " 体力，" : "") +
              (gate.waitMinutes ? "预计 " + time(gate.finish) + " 达到等级要求。" : "无需等体力。") +
              "未计行军和战斗时间。"
            : "起算时等级已达标。";
          detail.append("过章前请补满 25,000 兵。");
          section.append(label, detail);
          (hero.querySelector(".time-cards") ?? picker).after(section);
        }
      }
    }
    if (day === 1 && hero && !r.completeReview) {
      const plots = plotSequence(r);
      const full = plots.length === 9;
      if (full || input.reviewLandCount === 4 || result.barracksReview) {
        const summary = document.createElement("section");
        summary.className = "north-review-plots";
        const title = document.createElement("strong");
        title.textContent = dateLabel(r.end) + " 完成外城开发";
        summary.append(title);
        const batch = (label, names, offset = 0) => {
          const land = document.createElement("span");
          if (full && !result.barracksReview) {
            land.className = "north-plot-batch";
            const title = document.createElement("span");
            title.textContent = label;
            land.append(title);
            names.forEach((name, index) => {
              const tile = document.createElement("span");
              tile.className = "north-plot-tile";
              tile.dataset.resource = name;
              tile.textContent = name;
              tile.setAttribute("role", "img");
              tile.setAttribute("aria-label", "第" + (offset + index + 1) + "块，" + name + "地");
              land.append(tile);
            });
            summary.append(land);
            return;
          }
          land.append(label + "　");
          plotGroups(names).forEach((p, i) => {
            const item = document.createElement("span");
            item.textContent = p.name + " " + p.count + " 块";
            if (i) land.append(" → ");
            land.append(item);
          });
          summary.append(land);
        };
        if (full) {
          batch("第 11 章", plots.slice(0, 4));
          batch("第 12 章", plots.slice(4), 4);
        } else batch("新增顺序", plots);
        if (full && r.choice?.military?.some(Boolean)) {
          const row = document.createElement("span");
          row.textContent = r.timeline.some(e => e.kind === "income" && e.title.startsWith("军屯 · "))
            ? "军屯　" + r.choice.military.map((n, i) =>
              n ? "木铁石"[i] + n : "").filter(Boolean).join("、")
            : "军屯　达标前未使用";
          summary.append(row);
        }
        for (const pool of ["屯田", "紫箱", "蓝箱"]) {
          const next = pool === "屯田" && full && !input.firstFarmCount && input.start < input.morning;
          const showReserve = next && input.farmCount > 5 && r.end >= input.morning;
          const text = reviewSupply(r, pool, false, showReserve);
          if (pool !== "屯田" && text === "未使用") continue;
          const row = document.createElement("span");
          const label = next ? "次日普通屯田" :
            pool === "屯田" && full && input.firstFarmCount ? "两天屯田合计" : pool;
          row.textContent = label + "　" + (next && input.farmCount === 0 ? "无可用次数" : text) +
            (pool === "屯田" && text.includes("保留") ? " 次" : "");
          summary.append(row);
          if (showReserve) {
            const left = r.economy.unused.屯田 ?? 0;
            const used = r.timeline.reduce((n,e) => n + (e.pool === "屯田" ? e.count : 0),0);
            const note = document.createElement("span");
            note.className = "north-farm-reserve";
            note.textContent = "已用 " + used + " / " + input.farmCount + " 次，";
            const reserve = document.createElement("span");
            reserve.textContent = "保留 " + left + " 次" + (left ? "（折合 " + left * 12 + " 万）" : "");
            note.append(reserve);
            summary.append(note);
          }
        }
        const paired = !freeOpening && result.openingComparison?.paired?.[id];
        if (paired) {
          const other = paired === r ? result.routes[id] : paired;
          const choice = document.createElement("details");
          choice.className = "north-harvest-pair";
          const name = route => route.choice.military.map((n, i) =>
            n === 2 ? "双" + "木铁石"[i] : n ? "木铁石"[i] : "").join("");
          const label = document.createElement("summary");
          label.textContent = "同一时间过章，也可军屯" + name(other);
          choice.append(label);
          const lead = document.createElement("span");
          lead.textContent = dateLabel(comparisonAt) + " 结余（万）";
          choice.append(lead);
          for (const route of [r, other]) {
            const amounts = document.createElement("span");
            const [w, i] = route.comparison.stock;
            amounts.textContent = (route === r ? "当前" : "备选") + "　木 " + fmt(w) + "　铁 " + fmt(i);
            choice.append(amounts);
          }
          const note = document.createElement("small");
          note.textContent = "石料和总量不变。仅调整本路线的军屯、屯田、升级和选地顺序。";
          const button = document.createElement("button");
          button.type = "button";
          button.className = "secondary";
          button.dataset.pairedHarvest = id;
          button.textContent = "换成军屯" + name(other);
          button.onclick = event => {
            event.stopPropagation();
            if (root.dataset.state === "stale") return;
            result.usePairedHarvest ??= {};
            result.usePairedHarvest[id] = paired !== r;
            window.localRender(root, result, input, key);
            saveChoice();
            const next = root.querySelector("[data-paired-harvest]");
            if (next) {
              const box = next.closest("details");
              box.open = true;
              next.focus({ preventScroll: true });
              box.scrollIntoView({ block: "center", behavior: "instant" });
            }
          };
          choice.append(note, button);
          summary.append(choice);
        }
        hero.querySelector(".time-cards")?.after(summary);
        const landEvents = r.timeline.filter(e => e.kind === "yield" && e.title.startsWith("外城"));
        if (landEvents.length && landEvents.every(e => e.rate?.length === 3)) {
          const details = document.createElement("details");
          details.className = "north-land-rates";
          details.open = plotsOpen;
          const heading = document.createElement("summary");
          heading.textContent = r.plotAudit?.length ? "逐块查看开工、生效和时产" : "逐块查看生效时间和时产";
          const hint = document.createElement("p");
          hint.textContent = "生效后时产 · 木 / 铁 / 石（万）";
          details.append(heading, hint);
          for (const [index, event] of landEvents.entries()) {
            const line = document.createElement("div");
            const label = document.createElement("strong");
            label.textContent = (full ? (index + 1) + ". " : "") + dateLabel(event.t) + " · " + plots[index] +
              " +" + fmt(event.production.find(n => n > 0)) + " 万";
            const plot = r.plotAudit?.[index];
            if (plot) {
              const start = document.createElement("span");
              start.className = "north-plot-start";
              start.textContent = dateLabel(plot.start) + " 开工 · " + Number(plot.level) +
                " 级 · " + (event.t - plot.start) / 60000 + " 分钟";
              line.append(start);
            }
            line.append(label, vec(event.rate));
            details.append(line);
          }
          summary.after(details);
        }
      }
      const learning = r.timeline.filter(e => e.kind === "cost" &&
        (e.key === "goose" || e.key === "square"));
      if (learning.length) {
        const order = document.createElement("section");
        order.className = "north-formations";
        order.setAttribute("aria-label", "阵法学习顺序");
        const heading = document.createElement("strong");
        heading.textContent = learning.length === 1 ? "剩余阵法" : input.goosePriority === false
          ? "阵法按资源安排" : "优先雁形阵";
        order.append(heading);
        for (const step of learning) {
          const row = document.createElement("span");
          row.textContent = (step.key === "goose" ? "雁形阵" : "方圆阵") +
            " · " + dateLabel(step.t);
          order.append(row);
        }
        hero.querySelector(".time-cards")?.after(order);
      }
    }
    if (day === 2 && hero) {
      const bindPreviews = () => {
        const check = hero.querySelector("[data-advice-check]");
        if (check && preview) check.onclick = event => {
          event.stopPropagation();
          if (root.dataset.state === "stale") return;
          check.dispatchEvent(new CustomEvent("north:advice", {
            bubbles: true, detail: adviceSteps(preview).filter(step => step.field),
          }));
        };
        for (const button of hero.querySelectorAll("[data-preview-plan]"))
          button.onclick = event => {
            event.stopPropagation();
            if (root.dataset.state === "stale") return;
            const mode = button.dataset.previewPlan;
            if (preview) delete result.previewPlan;
            else result.previewPlan = mode;
            write(key);
            saveChoice();
            const back = panel.querySelector('[data-preview-plan="' + mode + '"]');
            back?.focus({ preventScroll: true });
            back?.closest(".north-route-switch").scrollIntoView({ block: "center", behavior: "instant" });
          };
      };
      bindPreviews();
      const job = adviceJobs.get(result);
      if (job) {
        const stop = hero.querySelector("[data-stop-advice]");
        if (stop) stop.onclick = job.stop;
        // Patch only the waiting row. A tab change, an expanded ledger or
        // the user's current position must survive a delayed suggestion.
        job.refresh = () => {
          // The streaming recommendation updates the same result object.
          // Wait for it before allowing either plan to replace that object.
          const toggle = hero.querySelector("[data-search-switch]");
          if (toggle && root.dataset.state !== "stale") {
            toggle.disabled = false;
            toggle.textContent = result.refined ? "切回原方案" : "查看优化后方案";
          }
          const row = hero.querySelector("[data-advice-status]");
          if (!row) return;
          if (root.dataset.state === "stale") return row.remove();
          const anchor = row.getBoundingClientRect().bottom < 0
            ? panel.querySelector(".alloc-card") : null;
          const before = anchor?.getBoundingClientRect().top;
          if (result.advice?.kind === "rescue") {
            hero.querySelector("[data-manual-note]")?.remove();
            hero.querySelector("[data-manual-tip]")?.remove();
          }
          row.outerHTML = chapterAdvice(result.advice, null, result.newbie ?? reference + 180 * 60000);
          bindPreviews();
          if (anchor) {
            const offset = anchor.getBoundingClientRect().top - before;
            if (offset) window.scrollBy(0, offset);
          }
        };
      }
    }
    if (day <= 3 && hero) {
      const schedule = creditSchedule(r.timeline, day === 1 && r.chapter12At);
      if (schedule) {
        schedule.open = !!creditOpen;
        (hero.querySelector(".time-cards") ?? hero.querySelector(".offline-note"))?.after(schedule);
      }
    }
    const tip = hero?.querySelector("[data-manual-tip]");
    if (tip && manual) {
      const { base, unchanged } = manual;
      const alternatives = manual.alternatives.slice().sort((a, b) => b.value - a.value || a.at - b.at);
      let steps = alternatives;
      const hint = document.createElement("p");
      hint.className = "hint";
      hint.textContent =
        "按当前升级策略和作息试算，未改动你的设置。修改后重新规划可能选出其他升级顺序。";
      if (day === 3) {
        const pick = tip.querySelector(".manual-pick");
        if (pick) pick.textContent = "军屯试算";
        hint.textContent =
          "按当前升级顺序和作息试算至" +
          dateLabel(result.manualComparison.until) +
          "，重新规划时顺序和收益可能变化。";
        if (
          unchanged &&
          unchanged.at === base.at &&
          base.researchAt > unchanged.researchAt
        ) {
          // Show the gain from just buying earlier alongside the harvest
          // changes, using the same noon cutoff for every row.
          const rows = tip.querySelectorAll(".manual-grid [role=row]");
          const gain = Math.round(unchanged.value - base.value);
          const first = alternatives[0];
          if (rows.length === alternatives.length + 2) {
            const direct = rows[1].cloneNode(true);
            direct.firstElementChild.textContent = "只提前升级";
            direct.lastElementChild.textContent =
              "+" + gain.toLocaleString("zh-CN");
            rows[1].after(direct);
            steps = [unchanged, ...alternatives];
            const data = [null, base, ...steps];
            tip
              .querySelectorAll(".manual-grid [role=row]")
              .forEach((row, i) => {
                const cell = document.createElement("span");
                cell.setAttribute("role", i ? "cell" : "columnheader");
                cell.dataset.name = "资源地5级";
                cell.textContent = i
                  ? data[i].researchAt
                    ? ui.date(data[i].researchAt).split(" ")[1]
                    : "—"
                  : cell.dataset.name;
                row.lastElementChild.before(cell);
              });
          }
          const sameGain =
            unchanged.value >= first.value - 0.5 && unchanged.at <= first.at;
          hint.textContent =
            "按" +
            dateLabel(result.manualComparison.until) +
            "的库存和未用补给比较。";
          if (sameGain) {
            const labels = tip.querySelectorAll("summary span");
            labels[0].textContent = "军屯试算 · 保留原军屯";
            labels[1].textContent =
              ui.date(unchanged.researchAt).split(" ")[1] + " 升资源地 5 级";
            labels[2].textContent =
              ui.date(unchanged.at).split(" ")[1] + " 过章 · 时间不变";
            tip.querySelector("summary strong").textContent =
              "比原设置多 " + gain.toLocaleString("zh-CN") + " 资源";
          }
        }
        tip.before(hint);
      } else if (day === 1 && manual?.alternatives?.[0]?.plan) {
        const pick = tip.querySelector(".manual-pick");
        if (pick) pick.textContent = manual.base.farms ? "只改军屯 · 查看步骤" : "军屯试算 · 查看步骤";
        hint.textContent = manual.base.farms
          ? "次日普通屯田保持 " + farmSplit(manual.base.farms) +
            "。按全部可行军屯方案中最晚的达标时间结算。"
          : "按当前升级策略试算，普通屯田可能变化。";
        hint.textContent += "原设置已保留，重新规划可能换用其他顺序。";
        tip.append(hint);
      } else tip.append(hint);
      manualSteps(tip, steps, manual);
    }
    const jointTip = hero?.querySelector("[data-joint-harvest]");
    if (jointTip && jointHarvest) {
      const pick = jointTip.querySelector(".manual-pick");
      if (pick) pick.textContent = "同时调整军屯和普通屯田";
      const hint = document.createElement("p");
      hint.className = "hint";
      hint.textContent = "当前次日普通屯田为 " + farmSplit(jointHarvest.base.farms) +
        "。请展开对应步骤核对两种分配，单改军屯无法复现这份安排。原设置已保留。";
      jointTip.querySelector("summary").after(hint);
      manualSteps(jointTip, jointHarvest.alternatives, jointHarvest);
    }
    function routeSwitch(attr, flag, label, text, heading, times) {
      const block = document.createElement("div");
      block.className = "offline-refine north-route-switch";
      const info = document.createElement("div");
      if (heading) {
        const title = document.createElement("strong");
        title.textContent = heading;
        info.append(title);
      }
      const note = document.createElement("small");
      if (times) {
        const list = document.createElement("span");
        list.className = "north-priority-times";
        list.setAttribute("aria-label", "当前时间与切换后的时间");
        for (const [name, from, to] of times) {
          const title = document.createElement("span");
          title.textContent = name + " ";
          const change = document.createElement("span");
          change.textContent = changeTime(from, to);
          list.append(title, change);
        }
        note.append(list);
      }
      if (attr === "data-outer-toggle" ||
          (attr === "data-opening-toggle" && (result.openingComparison?.fixedIncome || result.openingComparison?.delayedCredit || result.openingComparison?.palaceBoxes)))
        note.style.whiteSpace = "pre-line";
      note.append(text);
      info.append(note);
      const button = document.createElement("button");
      button.className = "secondary";
      button.setAttribute(attr, "");
      button.type = "button";
      button.textContent = label;
      block.append(info, button);
      hero?.querySelector(".time-cards")?.after(block);
      button.onclick = (event) => {
        event.stopPropagation();
        if (root.dataset.state === "stale") return;
        result[flag] = !result[flag];
        if (day !== 4) {
          const target = flag === "useFreeOpening" && result.openingComparison?.mixed === "millFirst"
            ? "noNight" : key;
          window.localRender(root, result, input, target);
          saveChoice();
        } else panel.querySelector('[data-economic-route="' + key + '"]').click();
        const next = panel.querySelector("[" + attr + "]");
        if (!next) return;
        next.focus({ preventScroll: true });
        // Switching can collapse an expanded comparison above this button.
        // Keep the new time and the return control in view on short screens.
        const card = next.closest(".north-route-switch");
        const rect = card?.getBoundingClientRect();
        if (rect?.height && (rect.top < 72 || rect.bottom > window.innerHeight))
          card.scrollIntoView({ block: "center", behavior: "instant" });
      };
      return block;
    }
    // The route comparison includes later production. Only resources
    // on hand at the last action can be carried into chapter 13.
    function carryStock(plan) {
      const box = document.createElement("div");
      box.className = "north-order-stock";
      const time = document.createElement("b");
      time.textContent = clock(plan.end) + " 外城完成 · 可带入第13章";
      const amounts = document.createElement("div");
      for (const [i, label] of ["木", "铁", "石"].entries()) {
        const cell = document.createElement("span");
        const num = document.createElement("b");
        num.textContent = Math.round(plan.economy.stock[i]).toLocaleString("zh-CN");
        cell.append(label, num);
        amounts.append(cell);
      }
      box.append(time, amounts);
      return box;
    }
    const clock = (t) => ui.date(t).split(" ")[1];
    const changeTime = (from, to) =>
      ui.date(from).split(" ")[0] === ui.date(to).split(" ")[0]
        ? clock(from) + " → " + clock(to)
        : dateLabel(from) + " → " + dateLabel(to);
    const projected = revisedMorning(result);
    if (projected && id === "fastest") {
      const selected = base === projected;
      const original = result.routes.fastest;
      const { chapter14At, chapter15At, techAt } = result.outlook;
      const delays = [
        ["第14章", original.chapter14At, chapter14At],
        ["第15章", original.chapter15At, chapter15At],
        ["资源地5级", original.timeline.find(e => e.key === "tech" && e.level === 5)?.t, techAt],
      ].filter(([, from, to]) => from && from < limit && to >= limit);
      const heading = selected ? "午前按预计地况计算" : "午前新增地暂按全九级估算";
      const note = delays.map(([name, from, to]) =>
        name + "预计延至午后\n" + changeTime(from, to)).join("\n") ||
        (selected ? "本页库存、用箱和升级步骤已与午后估算衔接。" :
          "按预计的八、九级地重算后，午前收支会变化。午后估算使用重算后的库存。");
      routeSwitch("data-outer-toggle", "useRevisedMorning",
        selected ? "查看全九级估算" : "按预计地况查看", note, heading);
    }
    if (opening?.[id] && input.reviewLandCount === 4) {
      const other = freeOpening ? result.routes[id] : opening[id];
      const delta = result.openingComparison?.delta?.[id];
      const gain = Math.round(delta == null ? other.comparisonExact - r.comparisonExact
        : freeOpening ? -delta : delta);
      if (id === "rest" || freeOpening || gain || r.chapter12At !== other.chapter12At) {
        const label = freeOpening ? "返回参考顺序" :
          other.chapter12At < r.chapter12At ? "查看更早方案" : "查看自由安排";
        routeSwitch(
          "data-opening-toggle", "useFreeOpening",
          label,
          "第 11 章已完成。按" + dateLabel(result.openingComparison?.at ?? comparisonAt) + " 结算，切换后" +
            (gain ? (gain > 0 ? "多 " : "少 ") + Math.abs(gain).toLocaleString("zh-CN") + " 资源。" : "结余相同。"),
          "第 12 章　" + changeTime(r.chapter12At, other.chapter12At),
        );
      }
    } else if (opening?.[id] && (result.openingComparison?.quarryRush ||
        result.openingComparison?.midnightStone || result.openingComparison?.rateLead)) {
      const other = freeOpening ? preferredHarvest(result, id) : opening[id];
      const { at, delta, rateLead } = result.openingComparison;
      const gain = Math.round(delta[id] * (freeOpening ? -1 : 1));
      const amount = gain === 0 ? "结余相同" : (gain > 0 ? "多 " : "少 ") +
        Math.abs(gain).toLocaleString("zh-CN") + " 资源";
      const army = route => route.choice.military
        .map((n, i) => n === 2 ? "双" + "木铁石"[i] : n ? "木铁石"[i] : "").join("");
      const harvest = army(r) === army(other) ? "军屯仍为" + army(r) :
        "军屯从" + army(r) + "换为" + army(other);
      const lead = {wood:"木材",iron:"铁矿",stone:"石料"}[rateLead];
      const earlier = (r.chapter12At - other.chapter12At) / 60000;
      routeSwitch("data-opening-toggle", "useFreeOpening",
        freeOpening ? "返回推荐顺序" : lead && earlier > 0 ? "查看提前 " + earlier + " 分钟的方案" : "对比自由安排",
        (lead ? lead + "时产较高，" : "") + harvest +
          "。切换三条路线后，本路线按" + dateLabel(at) + "结算，" + amount + "。",
        "第12章　" + changeTime(r.chapter12At, other.chapter12At) +
          "\n外城完成　" + changeTime(r.end, other.end));
      if (result.openingComparison.midnightStone && id !== "rest" &&
          routes.rest.chapter12At < r.chapter12At) {
        const earlier = (r.chapter12At - routes.rest.chapter12At) / 60000;
        const diff = routes.rest.comparisonValue - r.comparisonValue;
        const note = document.createElement("div");
        note.className = "offline-refine north-route-switch";
        note.innerHTML = '<div><strong></strong><small></small></div>' +
          '<button class="secondary" type="button" data-earlier-rest>查看拒绝熬夜</button>';
        note.querySelector("strong").textContent = "拒绝熬夜早 " + earlier + " 分钟过第 12 章";
        note.querySelector("small").textContent = dateLabel(routes.rest.chapter12At) +
          " 过章，按" + dateLabel(comparisonAt) + "结算，" +
          (diff === 0 ? "结余相同" : (diff > 0 ? "多 " : "少 ") +
            Math.abs(diff).toLocaleString("zh-CN") + " 资源") + "。";
        note.querySelector("button").onclick = event => {
          event.stopPropagation();
          if (root.dataset.state === "stale") return;
          const tab = '[data-economic-route="noNight"]';
          panel.querySelector(tab).click();
          panel.querySelector(tab).focus();
        };
        hero.querySelector(".time-cards").after(note);
      }
    } else if (opening?.[id] && result.openingComparison?.runner) {
      const other = freeOpening ? result.routes[id] : opening[id];
      const { at, delta } = result.openingComparison;
      const gain = Math.round(delta ? delta[id] * (freeOpening ? -1 : 1)
        : other.comparisonExact - r.comparisonExact);
      // Read the actual ledger. The same number of raids can supply different
      // workshops depending on which resource receives the extra harvest.
      const split = (route) => {
        const counts = [0, 0, 0];
        for (const e of route.timeline)
          if (e.pool === "蓝箱") counts[e.resource] += e.count;
        return counts.join(" / ");
      };
      const current = split(r), next = split(other);
      const allocation = "蓝箱（木 / 铁 / 石）" + current +
        (current === next ? "，分配不变。" : " → " + next + "。");
      routeSwitch(
        "data-opening-toggle", "useFreeOpening",
        freeOpening ? "返回神行推荐" : "对比自由安排",
        id === "fastest" && r.chapter12At === other.chapter12At && !gain
          ? "最速路线不变。切换后可在最高收益、拒绝熬夜查看其他安排。"
          : allocation + "按" + dateLabel(at) + " 结算，切换后" +
            (gain ? (gain > 0 ? "多 " : "少 ") + Math.abs(gain).toLocaleString("zh-CN") + " 资源。" : "结余相同。"),
        "神行 · 讨贼 " + input.bandits + " 次",
        [["第11章", r.chapter11At, other.chapter11At], ["第12章", r.chapter12At, other.chapter12At]],
      );
    } else if (opening?.[id] && result.openingComparison?.orders) {
      const { orders, at, delta, alternativeOrder } = result.openingComparison;
      const other = freeOpening ? result.routes[id] : opening[id];
      const gain = Math.round(delta ? delta[id] * (freeOpening ? -1 : 1)
        : other.comparisonExact - r.comparisonExact);
      const balance = gain ? (gain > 0 ? "多 " : "少 ") +
        Math.abs(gain).toLocaleString("zh-CN") + " 资源" : "结余相同";
      const order = id === "rest" ? orders.rest : orders.day;
      const alternative = alternativeOrder === "research" ? "科技优先" :
        alternativeOrder === "forge" ? "铁匠铺优先" : "自由安排";
      const title = freeOpening ? alternative : "参考顺序 · " + openingLabels[order];
      const back = alternativeOrder ? "返回参考顺序" : "返回分批升级";
      routeSwitch("data-opening-toggle", "useFreeOpening",
        freeOpening ? back : "对比" + alternative,
        "按" + dateLabel(at) + " 结算，切换后" + balance + "。三条路线一起切换，军屯仍是木＋铁。",
        title, [["第11章", r.chapter11At, other.chapter11At], ["第12章", r.chapter12At, other.chapter12At],
          ["外城完成", r.end, other.end]]);
    } else if (opening?.[id] && ["research", "researchFree", "researchOption"].includes(result.openingComparison?.mixed)) {
      const { mixed, at, delta } = result.openingComparison;
      const primaryResearch = mixed !== "researchOption";
      const tech = primaryResearch !== freeOpening;
      const alternative = mixed === "research" ? "铁匠铺优先" : "自由安排";
      const other = freeOpening ? result.routes[id] : opening[id];
      const gain = Math.round(delta ? delta[id] * (freeOpening ? -1 : 1) :
        other.comparisonExact - r.comparisonExact);
      const balance = gain ? (gain > 0 ? "多 " : "少 ") +
        Math.abs(gain).toLocaleString("zh-CN") + " 资源" : "结余相同";
      routeSwitch(
        "data-opening-toggle", "useFreeOpening",
        (freeOpening ? "返回" : "对比") + (tech ? alternative : "科技优先"),
        "按" + dateLabel(at) + " 结算，切换后" + balance + "。三条路线一起切换，军屯仍是木＋铁。",
        tech ? "科技优先 · 先升多谋、勇武、神速" : alternative + " · 木铁军屯",
        [["第11章", r.chapter11At, other.chapter11At], ["第12章", r.chapter12At, other.chapter12At],
          ["外城完成", r.end, other.end]],
      );
    } else if (opening?.[id] && result.openingComparison?.mixed === "millFirst") {
      const base = result.routes.rest, alternate = opening.rest;
      const { at, delta } = result.openingComparison;
      const change = Math.round((freeOpening ? -1 : 1) *
        (delta?.rest ?? alternate.comparisonExact - base.comparisonExact));
      const balance = change
        ? (change > 0 ? "多 " : "少 ") + Math.abs(change).toLocaleString("zh-CN") + " 资源"
        : "结余相同";
      const [from, to] = freeOpening ? [alternate, base] : [base, alternate];
      routeSwitch(
        "data-opening-toggle", "useFreeOpening",
        freeOpening ? "返回木工所优先" : "对比磨坊优先",
        "按" + dateLabel(at) + " 结算，切换后" + balance + "。其余两条路线的步骤不变。",
        "拒绝熬夜 · 第12章",
        [["过章", from.chapter12At, to.chapter12At], ["外城完成", from.end, to.end]],
      );
    } else if (opening?.[id]) {
      const common = result.openingComparison;
      const mill = id === "rest" && result.useMillFirst && common?.millFirst;
      const otherPlan = freeOpening ? mill || reserve?.plan || result.routes[id] : opening[id];
      const optional = result.barracksReview || (input.goosePriority === false && input.career === "store");
      let heading = "第11章　" + changeTime(r.chapter11At, otherPlan.chapter11At) +
        "\n第12章　" + changeTime(r.chapter12At, otherPlan.chapter12At);
      if (r.chapter11At === otherPlan.chapter11At && !common?.buffered) {
        heading = "第11章均在 " + clock(r.chapter11At) + " 通过\n" +
          (r.chapter12At === otherPlan.chapter12At
            ? "第12章均在 " + clock(r.chapter12At) + " 通过"
            : "第12章　" + changeTime(r.chapter12At, otherPlan.chapter12At));
      }
      if (chapter11Done(input))
        heading = "第11章已完成\n" + heading.split("\n").at(-1);
      if (common?.buffered) {
        heading = r.chapter12At === otherPlan.chapter12At
          ? "第12章仍在 " + clock(r.chapter12At) + " 通过，晨间升级顺序改变"
          : "第12章　" + changeTime(r.chapter12At, otherPlan.chapter12At);
      }
      const timing = common?.delta && common.at !== comparisonAt
        ? "本组结算到 " + clock(comparisonAt) + "。切换三条路线时，统一按" +
          dateLabel(common.at) + " 比较，"
        : "切换后三条路线一起更新。按" + dateLabel(comparisonAt) + " 结算，";
      const delta = Math.round(common?.delta
        ? (mill ? common.millFirstDelta : (reserve?.delta ?? common.delta)[id]) * (freeOpening ? -1 : 1)
        : otherPlan.comparisonExact - r.comparisonExact);
      const balance = delta
        ? (delta > 0 ? "多 " : "少 ") + Math.abs(delta).toLocaleString("zh-CN") + " 资源"
        : "结余相同";
      const workshops = common?.mixed === "workshops";
      let armyNote = "";
      if (common?.armyStart) {
        // Use the alternate ledger, including when the player is already
        // viewing it. A positive final balance can hide a tight payment.
        const costs = opening[id].timeline.filter(e => e.kind === "cost" && e.t === input.morning);
        for (const event of costs) {
          const i = event.stock.findIndex((n, j) => n < event.rate[j] / 60 - 1e-6);
          if (i < 0) continue;
          armyNote = "自由安排在 " + clock(event.t) + " " + event.title + "后，" +
            ["木材", "铁矿", "石料"][i] + "只剩 " + Math.floor(event.stock[i]) + "，不足一分钟产量。";
          break;
        }
        if (!armyNote && opening[id].chapter11At > result.routes[id].chapter11At)
          armyNote = "自由安排先升资源建筑，会推迟第11章。";
        else if (!armyNote && opening[id].chapter12At < result.routes[id].chapter12At)
          armyNote = "自由安排可提前通过第12章。";
      }
      const harvest = common?.fixedHarvest;
      const harvestName = { "0": "双木", "1": "双铁", "2": "双石", WS: "木石", IS: "铁石" }[harvest];
      const boxed = common?.palaceBoxes;
      const fixed = common?.fixedIncome || common?.delayedCredit || boxed;
      const armyText = plan => plan.choice.military.map((count, i) =>
        count ? "木铁石"[i] + count : "").filter(Boolean).join("、");
      function boxChange(a,b) {
        const morning = plan => {
          const left = input.boxes.slice();
          for (const e of plan.timeline) {
            if (e.t >= input.morning) break;
            if (e.pool === "蓝箱") left[0] -= e.count;
            if (e.pool === "紫箱") left[1] -= e.count;
          }
          return left.map((n,i) => n ? n + (i ? " 紫" : " 蓝") : "").filter(Boolean).join("、") || "无";
        };
        const from = morning(a), to = morning(b);
        if (from !== to) return "留到次日的箱子　" + from + " → " + to;
        return from === "无" ? "两套方案首晚均用完箱子。" : "两套方案均留 " + from + " 到次日。";
      }
      let fixedNote;
      if (fixed) {
        const earlier = (r.chapter12At - otherPlan.chapter12At) / 60000;
        const sameArmy = armyText(r) === armyText(otherPlan);
        if (r.chapter11At === otherPlan.chapter11At)
          heading = earlier
            ? "第12章　" + changeTime(r.chapter12At, otherPlan.chapter12At)
            : "第12章均在 " + dateLabel(r.chapter12At) + " 通过";
        const shift = n => (n > 0 ? "早 " : "晚 ") + Math.abs(n) + " 分钟";
        const first = (r.chapter11At - otherPlan.chapter11At) / 60000;
        const delay = first && input.seasonalEvents?.length
          ? "第11章" + shift(first) + "，第12章" + (earlier ? shift(earlier) : "不变") + "。\n"
          : earlier ? shift(earlier) + "，" : "";
        fixedNote = delay + "军屯" + (sameArmy ? "仍为" + armyText(r) :
          "由" + armyText(r) + "改为" + armyText(otherPlan)) +
          (boxed ? "\n" + boxChange(r,otherPlan) + "\n" :
            input.seasonalEvents?.length ? "\n三条路线同步切换，到账时间不变。\n" :
            "\n三条路线同步切换，07:00 补给不变。\n") +
          "按" + dateLabel(common.at) + " 结算，" + balance + "。";
      }
      const message = fixed
        ? fixedNote
        : common?.surplus
        ? "切换后普通屯田保留 " + (otherPlan.economy.unused.屯田 ?? 0) + " 次。" +
          timing + "计入未用屯田后" + balance + "。"
        : common?.raid
        ? "讨贼方案按次日升级缺口开箱，未用的箱子和屯田可保留。" +
          timing + "所选路线预计" + balance + "。"
        : harvestName
        ? "保留" + harvestName + "军屯。" +
          (harvest === "2"
            ? "展开「赛季自选兑换」查看每次升级前的用量。"
            : common.earlyQuarry
            ? "提前升满石工所可更早过第12章。"
            : harvest.length === 2
            ? "参考顺序首晚先升石工所。"
            : "参考顺序中，最速先升科技，收益先升资源建筑。") +
          timing + "本路线" + balance + "。"
        : common?.armyStart
        ? armyNote + "两组都按 " + dateLabel(common.at) + " 结算，切换后" + balance + "。"
        : common?.timber
        ? (id === "fastest"
          ? "最速路线不变。切换后可在「最高收益」和「拒绝熬夜」查看首晚先升木工所的方案。"
          : timing + "所选路线预计" + balance + "。最速路线保持不变。")
        : workshops && id !== "fastest"
        ? "切换后仅「最速过章」的步骤改变，两套方案按 " + dateLabel(common.at) + " 比较。"
        : common?.buffered
        ? (id === "fastest"
            ? "自由安排最快 " + clock(opening.fastest.chapter12At) +
              " 过章，07:00 升级时有资源结余不足一分钟产量。"
            : "选择「最速过章」和「自由安排」可在 " +
              clock(opening.fastest.chapter12At) + " 过第12章。") +
          "切换后，本路线到 " + dateLabel(comparisonAt) + " " + balance + "。"
        : timing + "所选路线预计" + balance + "。";
      routeSwitch(
        "data-opening-toggle",
        "useFreeOpening",
        boxed ? (freeOpening ? "返回带箱推荐" : "对比自由安排")
          : common?.delayedCredit ? (freeOpening ? "返回定时兑换推荐" : "对比自由安排")
          : fixed ? (freeOpening ? "返回固定补给推荐" : "对比自由安排")
          : common?.surplus ? (freeOpening ? "返回按需屯田" : "对比自由安排")
          : common?.raid ? (freeOpening ? "返回讨贼方案" : "对比自由安排")
          : harvestName ? (freeOpening ? "返回参考顺序" :
          common.earlyQuarry ? "对比早升石工所" : "对比自由安排")
          : common?.armyStart ? (freeOpening ? "返回镇军推荐" : "对比自由安排")
          : common?.timber ? (freeOpening ? "返回先升科技" : "对比早升木工所")
          : workshops ? (freeOpening ? "返回第12章优先" : "对比第11章优先")
          : common?.mixed === "fixedPair" ? (freeOpening ? "返回木铁推荐" : "对比自由安排")
          : common?.mixed
          ? freeOpening ? "返回铁匠铺优先"
            : common.mixed === "quarry" ? "对比先升石工所" : "对比自由安排"
          : freeOpening
          ? (result.barracksReview || chapter11Done(input) ? "返回参考顺序" : common?.buffered ? "返回稳妥安排" : optional ? "返回原顺序" : "返回第11章优先")
          : optional && otherPlan.chapter12At < r.chapter12At
            ? "查看更早方案" : "查看自由安排",
        message,
        heading,
      );
      function suggestRoute(target, attr, title, note, action) {
        const box = document.createElement("div");
        box.className = "offline-refine north-route-switch";
        box.innerHTML = '<div><strong></strong><small></small></div>' +
          '<button type="button" class="secondary"></button>';
        box.querySelector("strong").textContent = title;
        box.querySelector("small").textContent = note;
        box.querySelector("small").style.whiteSpace = "pre-line";
        const button = box.querySelector("button");
        button.textContent = action;
        button.setAttribute(attr, "");
        button.onclick = event => {
          event.stopPropagation();
          if (root.dataset.state === "stale") return;
          const tab = '[data-economic-route="' + target + '"]';
          panel.querySelector(tab).click();
          const back = panel.querySelector("[" + attr + "]");
          (back || panel.querySelector(tab)).focus();
        };
        hero.querySelector(".time-cards").after(box);
      }
      if (!freeOpening && common?.delayedCredit && (id === "yield" || id === "fastest")) {
        const minutes = (routes.yield.chapter12At - routes.fastest.chapter12At) / 60000;
        const gain = routes.yield.comparisonValue - routes.fastest.comparisonValue;
        if (minutes > 0 && gain > 0) {
          const faster = id === "yield";
          const target = faster ? routes.fastest : routes.yield;
          const pair = target.choice.military.indexOf(2);
          const army = pair < 0 ? armyText(target) : "双" + "木铁石"[pair];
          suggestRoute(faster ? "ordinary" : "investment", "data-credit-trade",
            "第 12 章可" + (faster ? "提前 " : "推迟 ") + minutes + " 分钟通过",
            army + "军屯，" + clock(target.chapter12At) + " 过章。\n到 " + clock(comparisonAt) +
              " 结余" + (faster ? "少 " : "多 ") + gain.toLocaleString("zh-CN") + " 资源。",
            faster ? "查看最速过章" : "查看最高收益");
        }
      }
      if (id === "rest" && !freeOpening && common?.millFirst) {
        const other = mill ? result.routes.rest : common.millFirst;
        const formation = plan => plan.timeline.find(e => e.kind === "cost" && e.key === "square").t;
        const minutes = Math.abs(other.chapter12At - r.chapter12At) / 60000;
        const gain = Math.round(other.comparisonExact - r.comparisonExact);
        const change = gain ? (gain > 0 ? "多 " : "少 ") +
          Math.abs(gain).toLocaleString("zh-CN") + " 资源" : "不变";
        const orderCard = routeSwitch("data-mill-first-toggle", "useMillFirst",
          mill ? "返回方圆阵优先" : "改为先升磨坊",
          "军屯和选地不变。按 " + clock(comparisonAt) + " 结算，切换后结余" + change + "。",
          (mill ? "先学方圆阵，过章晚 " : "先升磨坊，过章早 ") + minutes + " 分钟",
          [["方圆阵", formation(r), formation(other)], ["第12章", r.chapter12At, other.chapter12At],
            ["外城完成", r.end, other.end]]);
        orderCard.querySelector("small").after(carryStock(r));
      }
      if (!freeOpening && common?.delayedCredit && routes.rest && !mill) {
        const resting = id === "rest";
        const night = resting ? routes.yield : r;
        const target = resting ? routes.yield : routes.rest;
        const barracks = night.timeline.find(e => e.kind === "cost" && e.key === "barracks" &&
          e.t > input.morning - 7 * 3600000 && e.t < input.morning);
        const morning = barracks && routes.rest.timeline.find(e => e.kind === "cost" &&
          e.key === "barracks" && e.level === barracks.level && e.t === input.morning);
        if (morning) {
          // Compare the active tabs at their shared settlement time,
          // never the amount carried at each route's own finish.
          const sameTime = target.chapter12At === r.chapter12At && target.end === r.end;
          const gain = target.comparisonValue - r.comparisonValue;
          const sameStock = r.comparison.stock.every((v,i) => Math.abs(v - target.comparison.stock[i]) < 1e-5);
          const title = clock(barracks.t) + " 的军营升级可等到 " + clock(morning.t);
          if (sameTime && sameStock && !gain) {
            if (!resting) suggestRoute("noNight", "data-earlier-rest", title,
              "第 12 章仍在 " + clock(r.chapter12At) + " 通过，外城完成时间和木铁石结余相同。",
              "查看拒绝熬夜");
          } else if (!common.millFirst && routes.yield.chapter12At === routes.fastest.chapter12At &&
                     Number.isFinite(gain)) {
            const timing = sameTime
              ? "第 12 章仍在 " + clock(r.chapter12At) + " 通过，外城完成时间不变。"
              : "第 12 章　" + changeTime(r.chapter12At, target.chapter12At) +
                "\n外城完成　" + changeTime(r.end, target.end);
            const diff = gain ? "结余" + (gain > 0 ? "多 " : "少 ") +
              Math.abs(gain).toLocaleString("zh-CN") + " 资源" : sameStock ? "结余相同" : "总量相同，木铁石分配不同";
            suggestRoute(resting ? "investment" : "noNight", "data-night-compare",
              resting ? "改在 " + clock(barracks.t) + " 升军营" : title,
              timing + "\n到 " + clock(comparisonAt) + " " + diff + "。",
              resting ? "查看最高收益" : "查看拒绝熬夜");
          }
        }
      }
      if (!freeOpening && common?.reserve) {
        const block = document.createElement("div");
        block.className = "north-route-switch north-reserves";
        const title = document.createElement("strong");
        title.textContent = "预留第二笔兑换，升 13 级磨坊";
        const row = (element, labels) => {
          for (const label of labels) {
            const cell = document.createElement("span");
            cell.textContent = label;
            element.append(cell);
          }
          return element;
        };
        block.append(title, row(document.createElement("div"),
          ["军屯 · 首批地", "过章", clock(common.at) + " 结余"]));
        for (const item of common.reserve) {
          const plan = item.plan || result.routes[id];
          const army = ["木", "铁", "石"].map((label, i) =>
            plan.choice.military[i] === 2 ? "双" + label : plan.choice.military[i] ? label : "").join("");
          const plots = plan.timeline.filter(e => e.kind === "landStart");
          const land = plots[0]?.title.match(/外城([木铁石])/)?.[1];
          const change = plots.findIndex(e => e.title !== plots[0].title);
          const count = change < 0 ? plots.length : change;
          const button = row(document.createElement("button"), [
            army + (land ? " · " + land + "×" + count : ""), clock(plan.chapter12At),
            Math.round(item.value).toLocaleString("zh-CN")
          ]);
          button.type = "button";
          button.dataset.reserveOrder = item.key;
          const pressed = reserve ? item === reserve : !item.plan;
          button.setAttribute("aria-pressed", String(pressed));
          button.onclick = event => {
            event.stopPropagation();
            if (pressed || root.dataset.state === "stale") return;
            result.reserveChoice = item.key;
            window.localRender(root, result, input, key);
            saveChoice();
            const next = panel.querySelector('[data-reserve-order][aria-pressed="true"]');
            next?.focus({ preventScroll: true });
            next?.closest(".north-reserves")?.scrollIntoView({ block: "nearest" });
          };
          block.append(button);
        }
        const note = document.createElement("small");
        const remaining = r.timeline.filter(e => e.t > r.chapter12At && e.pool === "自选资源");
        const lots = remaining.reduce((sum,e) => sum + e.count, 0);
        note.textContent = lots
          ? "过章后还有 " + (lots / 10) + " 万自选，" +
            remaining.map(e => clock(e.t) + " 兑" + "木铁石"[e.resource] + " " + e.count / 10 + " 万").join("、") +
            "。下方库存已计入。"
          : "点选一行，同步切换三条路线。";
        block.append(note, carryStock(r));
        hero?.querySelector(".time-cards")?.after(block);
      }
    }
    if (improved?.[id]) {
      const gain = Math.round(
        (improved[id].comparisonExact ?? improved[id].comparisonValue) -
          (result.routes[id].comparisonExact ??
            result.routes[id].comparisonValue),
      );
      let heading, text;
      if (day === 3 && result.routes[id].balancedPlots) {
        const plots = (route) =>
          route.choice.plots15
            .map((count, i) => (count ? count + "木铁石"[i] : ""))
            .join("");
        heading = "第15章外城 · " + plots(r);
        text = useInvestment
          ? "已切换外城分配。"
          : "改为" + plots(improved[id]) + "，过章与达标时间不变。";
        text += "到" + dateLabel(comparisonAt) + "，预计多 ";
      } else if (day === 3) {
        const research = (route) =>
          route.timeline.find((e) => e.key === "tech" && e.level === 5).t;
        heading =
          "资源地 5 级　" +
          changeTime(research(result.routes[id]), research(improved[id]));
        text =
          (useInvestment ? "已提前升级，" : "保留原军屯，") +
          "截至" +
          dateLabel(comparisonAt) +
          " 预计多 ";
      } else
        text = useInvestment
          ? "当前为本地备选，比参考顺序多 "
          : "当前为参考顺序。本地备选可多拿 ";
      text += gain.toLocaleString("zh-CN") + " 资源。";
      if (improved.rest && improved.yield)
        text += "同步切换收益与拒绝熬夜路线。";
      routeSwitch(
        "data-investment-toggle",
        "useInvestment",
        useInvestment ? "返回参考顺序" : "查看更高收益",
        text,
        heading,
      );
    }
    const other = useAlternate ? result.routes.fastest : alternate;
    if (day === 2 && id === "fastest" && other) {
      const saved = result.routes.fastest.economy.unused.紫箱;
      const used = result.routes.fastest.timeline.reduce(
        (n, e) => n + (e.expeditionUsed ?? 0),
        0,
      );
      routeSwitch(
        "data-local-alt",
        "useAlternate",
        useAlternate ? "返回留箱方案" : "查看提前升满方案",
        useAlternate
          ? "过章时间不变，石工所提前 " +
              Math.round((result.routes.fastest.end - alternate.end) / 60000) +
              " 分钟升满，无需远征蓝箱。"
          : "当前保留 " +
              saved +
              " 个紫箱，升满时需用 " +
              used +
              " 个预计远征蓝箱。",
        (useAlternate ? "提前升满" : "保留紫箱") +
          "　" +
          changeTime(result.routes.fastest.end, alternate.end),
      );
    } else if (stoneTable && id !== "fastest") {
      const gain = stoneTable.balanceGain?.[id];
      const difference = gain
        ? "同按 " + clock(stoneTable.at) + " 结算，切换后" +
          ((stone ? gain : -gain) > 0 ? "多 " : "少 ") +
          Math.abs(gain).toLocaleString("zh-CN") + " 资源。"
        : "";
      routeSwitch(
        "data-local-alt",
        "useAlternate",
        stone ? "切换智能军屯" : "切换双石军屯",
        "切换后最速路线优先第" + (stone ? "15" : "14") + "章，三条路线按 " +
          clock(stone ? result.comparisonAt : stoneTable.at) + " 结算。" + difference,
        stone ? "双石军屯 · 优先第14章" : "智能军屯 · 优先第15章",
      );
    } else if (id === "fastest" && earlierBarracks) {
      const current = routes.fastest;
      if (useAlternate && earlyPair) {
        const reference = result.alternative;
        const target = useEarlyPair ? reference : earlyPair;
        const gain = Math.round(earlyPair.comparisonExact - reference.comparisonExact);
        const minutes = Math.round((reference.end - earlyPair.end) / 60000);
        routeSwitch(
          "data-alignment-toggle",
          "useFasterAlignment",
          useEarlyPair ? "恢复原顺序" : "提前达标",
          "两章时间和军屯不变。调整补建筑顺序" +
            (useEarlyPair ? "后已提前 " : "可提前 ") + minutes + " 分钟达标，" +
            "按 " + clock(comparisonAt) + " 结算" +
            (gain ? "多 " + gain.toLocaleString("zh-CN") + " 资源。" : "结余相同。"),
          "全部达标　" + changeTime(current.end, target.end),
        );
      }
      routeSwitch(
        "data-local-alt",
        "useAlternate",
        useAlternate ? "优先第15章" : "优先第14章",
        stoneTable
          ? (stone ? "切换智能军屯，" : "两天都军屯双石，") +
            "三条路线改按 " + clock(stone ? result.comparisonAt : stoneTable.at) + " 结算。"
          : "",
        useAlternate ? "当前优先过第14章" : "当前优先过第15章",
        [
          ["第14章", current.chapter14At, other.chapter14At],
          ["第15章", current.chapterAt, other.chapterAt],
          ["全部达标", current.end, other.end],
        ],
      );
    } else if (id === "fastest" && other) {
      const sameEnd = day === 3 && result.routes.fastest.end === alternate.end;
      const researchTime = (route) =>
        route.timeline.find((e) => e.key === "tech" && e.level === 5)?.t;
      const heading =
        sameEnd &&
        researchTime(result.routes.fastest) &&
        researchTime(alternate)
          ? "资源地 5 级　" +
            changeTime(
              researchTime(result.routes.fastest),
              researchTime(alternate),
            )
          : day === 3
            ? "全部达标　" +
              changeTime(result.routes.fastest.end, alternate.end)
            : "";
      const text =
        day === 3
          ? "两种顺序都在 " +
            dateLabel(other.chapterAt) +
            " 过第15章。" +
            (sameEnd
              ? "全部达标时间不变，提前升级可多 " +
                Math.round(
                  alternate.comparisonExact -
                    result.routes.fastest.comparisonExact,
                ).toLocaleString("zh-CN") +
                " 资源。"
              : useAlternate
                ? "已切换到备选顺序。"
                : "备选可提前达标。")
          : (useAlternate
              ? "当前为备选顺序。默认顺序"
              : "当前为默认顺序。备选顺序") +
            time(other.chapterAt) +
            " 过第16章，" +
            time(other.end) +
            " 达成全部目标。";
      routeSwitch(
        "data-local-alt",
        "useAlternate",
        useAlternate ? "返回默认顺序" : "查看备选顺序",
        text,
        heading,
      );
    }
    if (day === 1 && input.seasonalEvents?.length && !preview) {
      // Read the active timeline, including a switched or restored plan.
      // A future receipt may affect the comparison but cannot pay a step.
      const arrivals = input.seasonalEvents.filter(e => e.flexible || e.fixed.some(Boolean))
        .sort((a,b) => a.t - b.t);
      const card = document.createElement(arrivals.length > 1 ? "details" : "div");
      card.className = "north-arrivals";
      if (arrivals.length > 1) {
        const summary = document.createElement("summary");
        summary.textContent = "定时补给 · " + arrivals.length + " 笔，首笔 " + dateLabel(arrivals[0].t);
        card.append(summary);
      }
      for (const [index,e] of arrivals.entries()) {
        const row = document.createElement("div");
        const label = document.createElement("strong");
        label.textContent = dateLabel(e.t) + " 到账";
        const amounts = e.fixed.map((v,i) => v ? ["木材","铁矿","石料"][i] + " " + fmt(v*10000) + " 万" : "");
        if (e.flexible) amounts.push("可分配 " + fmt(e.flexible*10000) + " 万");
        const note = document.createElement("span");
        const next = r.timeline.find(item => item.kind === "cost" && item.t >= e.t);
        note.textContent = next
          ? "下一步　" + clock(next.t) + " " + next.title
          : e.t > r.end ? (e.t <= comparisonAt ? "仅计入对比结算" : "本路线结束后到账")
          : "到账后无需再升级";
        row.append(label, document.createTextNode(amounts.filter(Boolean).join("、")), note);
        // Sum credits once per visit, including sub-lot carry from earlier
        // grants. A deposit after the last plot is a forecast only.
        if (e.flexible && !arrivals.slice(index + 1).some(a => a.t === e.t && a.flexible)) {
          const detail = document.createElement("span");
          detail.className = "north-credit-balance";
          if (e.t > r.end) {
            const stock = r.economy.stock;
            const low = stock.indexOf(Math.min(...stock));
            detail.textContent = "未计入期末库存，可带入第 13 章。按当前结余，建议优先补" + "木铁石"[low] + "。";
          } else {
            let balance = 0;
            for (const item of r.timeline) {
              if (item.t > e.t) break;
              balance += (item.flexibleGrant || 0) - (item.expired || 0);
              if (item.pool === "自选资源" && item.t < e.t) balance -= item.amount[item.resource];
            }
            const lots = balance - balance % 1000;
            const draw = r.timeline.find(item => item.pool === "自选资源" && item.t >= e.t);
            detail.textContent = "到账后可兑 " + fmt(lots) + " 万" +
              (balance > lots ? "，零头 " + fmt(balance - lots) + " 万" : "") +
              (draw ? " · " + clock(draw.t) + (draw.t > r.chapter12At ? " 转入库存" : " 兑换") : "");
          }
          row.append(detail);
        }
        card.append(row);
      }
      if (arrivals.length) hero?.querySelector(".time-cards")?.after(card);
    }
    const orders = day === 1 && result.openingOrders;
    if (trial && !preview) hero?.querySelector(".time-cards")?.after(trial);
    if (orders && !preview) {
      const card = document.createElement("div");
      card.className = "north-order-result";
      const label = document.createElement("b");
      label.textContent = "首晚安排 · " + openingLabels[id === "rest" ? orders.rest : orders.day];
      const note = document.createElement("small");
      note.textContent = id === "rest" && orders.rest !== "auto"
        ? "00:00 后休息到 07:00。前四块外城地" +
          (orders.wood ? "第 " + orders.wood + " 块选木材，其余选石料。" : "均选石料。")
        : "按所选顺序进行对比，改为自动安排可搜索其他升级顺序。";
      const edit = document.createElement("button");
      edit.className = "secondary";
      edit.type = "button";
      edit.dataset.editOrders = "";
      edit.textContent = "调整首晚安排";
      edit.onclick = () => root.dispatchEvent(new Event("north:orders", { bubbles: true }));
      card.append(label, note, edit);
      hero?.querySelector(".time-cards")?.after(card);
    }
    if (!preview) hero?.insertAdjacentHTML(
      "beforeend",
      '<div class="offline-refine"><small>已比较 ' +
        Number(candidates) +
        " 个候选方案 · 本地估算，未证明最优</small>" +
        (orders && orders.day !== "auto" && orders.rest !== "auto"
          ? "<small>两种作息均已指定顺序</small>"
          : counterpart || result.refined
          ? "<small>" + (result.refined ? "已完成扩展搜索" : "初次规划") +
            (result.dailyChecks && !r.ranking ? " · 跨日军屯试算 " + Number(result.dailyChecks) + " 次" : "") + "</small>"
          : '<button type="button" class="secondary" data-local-more>继续优化</button><small role="status" data-refine-status></small>') +
        (result.reviewSearch
          ? '<small class="north-review-search">两种作息共推演 ' +
            Number(result.reviewSearch.count).toLocaleString("en-US") + ' 条可行路线' +
            (result.reviewSearch.military > 1 ? '，涵盖 ' + Number(result.reviewSearch.military) + ' 种军屯组合' : '') +
            (input.boxes?.some(Boolean) ? '。已按整箱' + (input.farmCount ? '和屯田次数' : '') + '分配资源' :
              result.reviewSearch.splits > 1 ? '，比较了 ' + Number(result.reviewSearch.splits) + ' 种屯田分配' : '') +
            '。</small>'
          : result.canSearchReview && !counterpart
          ? '<small class="north-review-search">继续优化会逐一比较木、铁、石的升级顺序' +
            (input.boxes?.some(Boolean) ? '，同时比较整箱' + (input.farmCount ? '和屯田' : '') + '分配' :
              input.farmCount ? '和剩余屯田的分配' : '') + '。</small>'
          : "") +
        '</div><p class="offline-note">' +
        (day === 4 && r.ranking
          ? "冲榜只看截止前的新增繁荣。过章时间和资源收益请切换到其他路线查看。"
          : (day === 2 && comparisonAt < reference + 310 * 60000
              ? "各路线按 " +
                ui.date(comparisonAt) +
                " 的库存和剩余补给比较，未计入远征蓝箱。"
              : base === projected ? "仅列出按预计地况在第四天中午前能完成的操作。"
                : esc(result.note)) +
            (day === 3 && id === "rest" && r.earlierAlignment
              ? " 两天军屯均选石料，全部达标提前 " +
                r.earlierAlignment +
                (counterpart ? " 分钟。" : " 分钟。「继续优化」可比较更晚达标、结余较多的方案。")
              : "") +
            (useInvestment && !improved[id]
              ? " 当前对比采用本地备选收益。"
              : "") +
            (alternate && !stoneTable && id !== "fastest"
              ? useAlternate
                ? " 当前对比使用最速过章的备选顺序。"
                : day === 2
                  ? " 打开最速过章可查看提前升满第二石工所的方案。"
                  : day === 3
                    ? earlierBarracks
                      ? " 最速过章可切换为优先过第14章。"
                      : result.earlierResearch
                        ? " 最速过章还可提前升资源地 5 级。"
                        : " 最速过章另有更早达成全部目标的顺序。"
                    : " 最速过章还有更早的备选顺序。"
              : "")) +
        "</p>",
    );
    if (counterpart && !preview && hero) compareSearches(hero, key, id, r);
    const remaining =
      day === 3
        ? "未使用资源：" +
          [
            ["蓝箱", "个"],
            ["紫箱", "个"],
            ["屯田", "次"],
            ...(unused.自选资源 ? [["自选资源", "万"]] : []),
          ]
            .map(
              ([name, unit]) =>
                name +
                " " +
                (unit === "万"
                  ? fmt(unused[name])
                  : Number(unused[name] ?? 0)) +
                " " +
                unit,
            )
            .join("，") +
          "。"
        : usage
          ? "计划结束时未使用 " + usage
          : "";
    const credits = r.timeline.filter((e) => e.flexibleGrant || e.expired);
    if (credits.length) {
      const lost = credits.reduce((total, e) => total + (e.expired || 0), 0);
      const remainder = (r.planEconomy ?? e).flexRemainder;
      const note = document.createElement("p");
      note.className = "hint";
      note.textContent =
        "赛季自选资源每次兑换 0.1 万的整数倍。请按时间轴在每天 07:00 前兑换，零头不结转。" +
        (lost ? "本路线已失效 " + fmt(lost) + " 万。" : "") +
        (remainder
          ? "剩余零头 " + fmt(remainder) + " 万，不计入可用余额。"
          : "");
      (panel.querySelector(".alloc-card") || hero)?.append(note);
    }
    if (remaining)
      panel
        .querySelector(".alloc-card")
        ?.insertAdjacentHTML(
          "beforeend",
          '<p class="hint">' + remaining + "</p>",
        );
    if (day === 3) {
      const plots = r.timeline.filter((event) => event.outer);
      if (plots.length) {
        const count = (key) =>
          plots.reduce(
            (total, { outer }) => total + outer[key].reduce((n, v) => n + v, 0),
            0,
          );
        const land = document.createElement("details");
        land.className = "offline-panel local-outer";
        land.innerHTML =
          "<summary>新增外城地 · 八级 " +
          count("eight") +
          " 块，九级 " +
          count("nine") +
          " 块</summary>" +
          "<p>按生效时间排列。每块八级地时产 2,800，九级地时产 3,100。</p>" +
          plots
            .map(({ t, title, outer, production }) => {
              const batches = [
                ["八级", outer.eight],
                ["九级", outer.nine],
              ]
                .filter(([, lands]) => lands.some(Boolean))
                .map(
                  ([label, lands]) =>
                    label +
                    " " +
                    lands
                      .map((n, i) => (n ? "木铁石"[i] + "×" + n : ""))
                      .filter(Boolean)
                      .join("、"),
                );
              return (
                '<div class="offline-step"><b><time>' +
                time(t) +
                "</time>" +
                esc(title) +
                "</b><small>" +
                esc(batches.join("　")) +
                " · 时产 +" +
                production.reduce((n, v) => n + v, 0).toLocaleString("zh-CN") +
                "</small></div>"
              );
            })
            .join("");
        panel.querySelector(".alloc-card")?.append(land);
      }
    }
    const book = document.createElement("details");
    book.className = "card offline-panel local-ledger";
    book.innerHTML =
      "<summary>逐笔资源账本</summary><small>单位 万 · 截至 " +
      time(e.asOf ?? (day === 3 && !r.ranking ? comparisonAt : r.end)) +
      "</small>" +
      (r.ledgerVerified ? '<p class="north-verified">' +
        (r === base ? "已逐笔核对库存、产量和补给" : "原账本已核对，磨坊按调整时间显示") +
        "</p>" : "") +
      rows([
        ["期初库存", e.initial.stock],
        ["生产", e.production],
        ["任务与补给", e.income],
        [credits.length ? "开箱、屯田与自选" : "开箱与屯田", e.allocated],
        ["升级消耗", e.cost],
        ...(e.loss?.some((x) => x > 0.01) ? [["仓库溢出", e.loss]] : []),
        ["期末库存", e.stock],
        ["最终时产", e.finalProduction],
      ]) +
      outerSchedule(r) + innerReceipts(r) + taskReceipts(r) + dailyReceipts(r) +
      "<p>展开查看每一步，资源顺序为木、铁、石</p>" +
      ledgerSteps(r, true);
    bindReceipts(book);
    if (!r.completeReview) panel.append(book);
    if (day < 4)
      window.northCarryCard?.(panel, result, r, reference,
        preview ? "建议预览" : { yield: "最高收益", fastest: day === 2 ? "最速任务" : "最速过章",
          rest: "拒绝熬夜", ranking: "冲榜" }[id], input.career, input.seasonalEvents);
    if (adjustable) millControls(base, r, key);
    const fallback = !preview && !quick && result.contingencyRoute;
    if (
      day === 2 &&
      fallback?.timeline &&
      Number.isFinite(fallback.chapterAt)
    ) {
      const forecast = document.createElement("details");
      forecast.className = "card offline-panel local-ledger";
      forecast.innerHTML =
        "<summary>不计远征奖励的候补账本 · 本地估算 " +
        time(fallback.chapterAt) +
        " 过章</summary><p>不限操作时段，仅按已填补给和产量推算，未计后续每日补给。以过章为目标，不要求第二石工所满级。以下流水独立计算，不与主路线叠加。</p>" +
        "<small>木、铁、石结余，单位万</small>" +
        innerReceipts(fallback) + taskReceipts(fallback) + dailyReceipts(fallback) +
        ledgerSteps(fallback, true);
      bindReceipts(forecast);
      panel.append(forecast);
      const inspect = panel.querySelector("[data-no-award]");
      if (inspect) inspect.onclick = () => {
        forecast.open = true;
        const summary = forecast.querySelector("summary");
        summary.focus({preventScroll: true});
        summary.scrollIntoView({block:"center"});
      };
    }
    const more = panel.querySelector("[data-local-more]");
    if (more && fourth && result.canExtendDaily && !r.ranking) {
      const label = document.createElement("label");
      label.className = "north-extend-daily";
      label.innerHTML = '<input type="checkbox" data-extend-daily><span>多试几天的军屯搭配' +
        '<small>最多 6 批时逐一比较，更长路线加试跨日搭配。耗时较长，可随时停止。</small></span>';
      const check = label.querySelector("input");
      check.checked = extendedDaily.has(result);
      label.onclick = label.oninput = e => e.stopPropagation();
      label.onchange = e => {
        e.stopPropagation();
        if (check.checked) extendedDaily.add(result);
        else extendedDaily.delete(result);
      };
      more.parentNode.prepend(label);
    }
    if (more) more.onclick = () => refineRoute(root, panel, key, more,
      earlierBarracks ? (useAlternate ? "14" : "15") : undefined, result, input);
    if (day !== 4)
      for (const el of panel.querySelectorAll("[data-economic-route]"))
        el.onclick = (ev) => {
          ev.stopPropagation();
          if (root.dataset.state === "stale") return;
          write(el.dataset.economicRoute);
          saveChoice();
        };
  };
  const resume =
    result.refined && !result.selectedRoute
      ? root.dataset.refiningRoute
      : undefined;
  delete root.dataset.refiningRoute;
  delete root.dataset.refiningPriority;
  const key =
    resume ??
    selected ??
    Object.keys(ids).find((k) => ids[k] === result.selectedRoute);
  write(
    routes[ids[key]] &&
      !(
        day === 2 &&
        key === "ordinary" &&
        input.expeditionBoxes !== 0 &&
        routes.fastest.chapterAt >= (result.newbie ?? reference + 180 * 60000)
      )
      ? key
      : day === 3 && routes.ranking
        ? "ranking"
        : result.partial || reviewing
          ? "ordinary"
          : "investment",
  );
  // The fourth-day form also persists its own selection through a delegated
  // click listener. Synchronize it once, only if this route still exists.
  if (
    day === 4 &&
    resume &&
    selected !== resume &&
    result.selectedRoute === ids[resume]
  )
    panel.querySelector('[data-economic-route][aria-pressed="true"]')?.click();
};
// The existing chapter 16–17 renderer expects typed actions and a comparison balance.
function dayFourView(result, input) {
  const buildings = {
    wood: "W",
    iron: "I",
    stone: "S",
    mill: "F",
    palace: "P",
    recruit: "C",
    warehouse: "H",
    barracks: "B",
  };
  const packs = {
    蓝箱: "blue",
    紫箱: "purple",
    "紫箱（2万）": "purple20",
    金箱: "gold",
    自选资源: "flexible",
    屯田: "farms",
  };
  function action(e) {
    const { t, amount, resource, count, unit, level } = e;
    if (e.kind === "flexible-expired")
      return { t, type: e.kind, amount: e.expired };
    if (e.kind === "cost")
      return {
        t,
        type: "upgrade",
        kind: buildings[e.key.replace("2", "")],
        index: Number(e.key.endsWith("2")),
        level,
        cost: amount,
      };
    if (
      e.kind === "chapter" &&
      e.title === "完成第16章" &&
      input.chapter !== 17
    )
      return { t, type: "chapter17" };
    if (e.kind === "income") {
      const army =
        e.title.includes("军屯") &&
        input.events?.find((x) => x.key === "military" && x.t === t);
      return {
        t,
        type: "receipt",
        seasonalReceipt: e.title.includes("赛季限定额外资源"),
        source: army?.source ?? e.title.replace(/^领取任务/, "task-"),
        amount,
      };
    }
    if (e.kind === "supply") {
      if (e.flexibleGrant && e.title.includes("赛季限定"))
        return {
          t, type: "event", seasonalReceipt: true,
          event: {
            type: "flexible", source: e.title.split(" · ")[0],
            amount: e.flexibleGrant,
          },
        };
      const event = input.events?.find(
        (x) =>
          x.key === "fenglang" && x.t === t && e.title.startsWith(x.source),
      );
      if (event) return { t, type: "event", event };
    }
    if (e.kind === "allocation") {
      if (e.pool === "屯田") return { t, type: "farm", count, unit, resource };
      if (!e.pool || e.pool === "自选资源")
        return { t, type: "flexible", amount };
      return {
        t,
        type: "boxes",
        [packs[e.pool]]: [0, 1, 2].map((i) => (i === resource ? count : 0)),
      };
    }
  }
  function convert(r) {
    if (!r) return null;
    const ledger = r.comparison ?? r.economy;
    const comparison = {
      ...ledger,
      value: r.comparisonExact ?? r.comparisonValue,
    };
    for (const [pack, name] of Object.entries(packs))
      comparison[name] = ledger.unused[pack] ?? 0;
    comparison.warnings = [...r.timeline, ...(r.settlement ?? [])].filter(
      (e) => e.kind === "farm-overflow",
    );
    // Automatic receipts after completion affect balances, not plan actions.
    comparison.seasonalHistory = (r.settlement ?? [])
      .map(action)
      .filter((e) => e?.type === "flexible" || e?.type === "flexible-expired");
    return {
      chapter17: r.chapter16At,
      finish: r.end,
      comparison,
      history: r.timeline.map(action).filter(Boolean),
    };
  }
  const { yield: income, fastest, rest, ranking: r } = result.routes;
  let upgradeIndex = 0;
  // Show small boxes first within one payment. Keep the underlying ledger
  // in withdrawal order, including the opening supply and running balances.
  const rankEvents = r?.timeline.slice() ?? [];
  const isBox = (e) =>
    ["blue", "purple", "purple20", "gold"].includes(packs[e?.pool]);
  for (let from = 0; from < rankEvents.length; from++) {
    const farm = rankEvents[from].pool === "屯田";
    if (!farm && !isBox(rankEvents[from])) continue;
    let to = from + 1;
    while (
      (farm ? rankEvents[to]?.pool === "屯田" : isBox(rankEvents[to])) &&
      rankEvents[to].t === rankEvents[from].t
    )
      to++;
    const batch = rankEvents
      .slice(from, to)
      .sort((a, b) => (farm ? 0 : a.unit - b.unit) || a.resource - b.resource);
    rankEvents.splice(from, to - from, ...batch);
    from = to - 1;
  }
  const armyAdvice = (input.events ?? [])
    .filter(
      (e) => e.key === "military" && e.t <= r?.end && r.choice?.byEvent?.[e.id ?? String(e.t)],
    )
    .map((e) => {
      const plan = r.choice.byEvent[e.id ?? String(e.t)];
      const combo = plan
        .map((n, i) => n && ["木材", "铁矿", "石料"][i] + n + "次")
        .filter(Boolean)
        .join("、");
      return e.source + "选" + combo;
    });
  const ranking = r && {
    until: r.end,
    gain: r.ranking.gain,
    militaryPlan: r.choice?.byEvent,
    stock: r.economy.stock,
    scope:
      (armyAdvice.length
        ? "冲榜单独分配军屯，" + armyAdvice.join("，") + "。"
        : "") + "按本地建筑与科技升级估算，不含章节和土地繁荣。",
    remaining: { flexible: r.economy.unused["自选资源"] ?? 0 },
    timeline: rankEvents.flatMap((e) => {
      const { t, title } = e;
      if (e.kind === "cost")
        return [
          {
            t,
            title: title.replace("①", "1").replace("②", "2"),
            cost: e.amount,
            gain: r.ranking.goals[upgradeIndex++]?.gain,
          },
        ];
      if (e.kind === "allocation") {
        if (e.pool === "屯田")
          return [
            {
              t,
              title: `屯田${e.count}次→${["木材", "铁矿", "石料"][e.resource]}`,
            },
          ];
        if (isBox(e)) {
          const pack = {
            blue: "蓝箱（5千）",
            purple: "紫箱（1万）",
            purple20: "紫箱（2万）",
            gold: "金箱（10万）",
          }[packs[e.pool]];
          return [
            {
              t,
              title: `${pack}${e.count}个→${["木材", "铁矿", "石料"][e.resource]}`,
            },
          ];
        }
        if (e.pool === "自选资源") return [{ t, title }];
        const i = e.amount.findIndex((v) => v > 0);
        return [{ t, title: title + " · " + e.amount[i] / 1e4 + " 万" }];
      }
      // The native ranking renderer inserts military receipts from the input.
      if (e.kind === "income" && !title.includes("军屯")) {
        return [
          {
            t,
            title:
              title +
              " · 木／铁／石 " +
              e.amount.map((v) => v / 1e4).join("／") +
              " 万",
            receipt: true,
          },
        ];
      }
      if (e.kind === "supply" && title.startsWith("初始可用")) return [];
      if (
        e.kind === "supply" ||
        e.kind === "farm-overflow" ||
        e.kind === "flexible-expired"
      )
        return [{ t, title, receipt: true }];
      return [];
    }),
  };
  return {
    comparisonTime: result.comparisonAt,
    manualComparison: result.useInvestment
      ? undefined
      : result.manualComparison,
    recommendation: convert(income),
    fastestChapter: convert(fastest),
    noNight: convert(rest),
    ranking,
  };
}
