// Static site. Only an explicit copy, share or GitHub navigation can move
// feedback out of this document. Never put a draft in a session or a URL.
(() => {
  const version = "S19-c53c6ff119a8";
  const tools = {
    "opening-simulator": "落地推演",
    chapter1112: "第 11—12 章",
    chapter13: "第 13 章",
    chapter1415: "第 14—15 章",
    chapter1617: "第 16—17 章",
    land9: "出生州九级地",
    upgrades: "升级消耗速查",
  };
  const types = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

  function create() {
    const dialog = document.createElement("dialog");
    dialog.id = "northFeedback";
    dialog.setAttribute("aria-labelledby", "northFeedbackTitle");
    dialog.innerHTML = `
      <header><h2 id="northFeedbackTitle">问题反馈</h2>
        <button type="button" aria-label="关闭反馈并清空内容" data-dismiss>×</button>
      </header>
      <p class="report-location"></p>
      <form autocomplete="off" novalidate>
        <label>问题类型
          <select name="category">
            <option>使用问题</option><option>计算出错</option>
            <option>页面加载</option><option>改进建议</option>
          </select>
        </label>
        <label>诊断编号（选填）
          <input name="code" maxlength="36" placeholder="报错时显示的编号" spellcheck="false">
        </label>
        <label>发生了什么？
          <textarea name="description" rows="3" maxlength="1000" required
            placeholder="请写下你点了什么、看到的结果和预期结果。"></textarea>
        </label>
        <div class="report-files">
          <button type="button" data-choose>添加截图</button><span data-count></span>
          <input type="file" hidden multiple accept="image/jpeg,image/png,image/webp">
        </div>
        <small>可粘贴 PNG、JPG、WebP，每张最多 2 MiB。请遮住昵称、联系方式和订单信息。</small>
        <ul aria-label="已选截图"></ul>
        <p role="alert" hidden></p>
        <small>关闭后清空内容，预览不会发送反馈。</small>
        <div class="report-footer"><button type="submit" class="report-main">预览反馈</button></div>
      </form>
      <section hidden>
        <label>反馈文字<textarea rows="6" readonly></textarea></label>
        <div data-pictures></div>
        <div class="report-actions">
          <button type="button" data-edit-report>返回修改</button>
          <button type="button" data-clip>复制文字</button>
        </div>
        <button type="button" class="report-main" data-send>系统分享</button>
        <p role="status" aria-live="polite"></p>
        <small data-share-hint></small>
        <details><summary>给项目提交公开反馈</summary>
          <p>复制上面的文字，打开 GitHub 后登录，填写标题、粘贴文字并手动附图。请确认没有隐私信息再公开提交。</p>
          <a href="https://github.com/cannywan794-hash/beijing-s19/issues/new" rel="noopener noreferrer" target="_blank">打开 GitHub 新建问题 ↗</a>
        </details>
      </section>
      <dialog class="report-zoom" aria-label="查看截图">
        <button type="button">返回反馈</button><img alt="截图预览">
      </dialog>`;
    document.body.append(dialog);
    const find = (selector) => dialog.querySelector(selector);
    const form = find("form"), preview = find("section");
    const choose = find("[data-choose]"), fileInput = find('[type="file"]');
    const description = find("[name=description]"), code = find("[name=code]");
    const category = find("select"), text = find("textarea[readonly]");
    const status = find('[role="status"]'), error = find('[role="alert"]');
    const send = find("[data-send]"), clip = find("[data-clip]");
    const zoom = find(".report-zoom");
    zoom.querySelector("button").onclick = () => zoom.close();
    zoom.addEventListener("close", () => zoom.querySelector("img").removeAttribute("src"));
    const items = [];
    let revision = 0;

    function warn(message = "") {
      error.hidden = !message;
      error.textContent = message;
    }
    function count() {
      find("[data-count]").textContent = "已选 " + items.length + " / 3 张";
      choose.disabled = items.length === 3;
      items.forEach(({ li }, i) => {
        li.querySelector("[data-remove]").setAttribute("aria-label", "移除第 " + (i + 1) + " 张截图");
        li.querySelector("[data-enlarge]").setAttribute("aria-label", "放大第 " + (i + 1) + " 张截图");
      });
    }
    function remove(item) {
      item.li.remove();
      items.splice(items.indexOf(item), 1);
      if (item.url) URL.revokeObjectURL(item.url);
      if (item.reader?.readyState === 1) item.reader.abort();
    }
    function append(file) {
      const li = document.createElement("li");
      li.innerHTML = '<button type="button" data-enlarge><img alt="所选截图"></button><button type="button" data-remove>移除</button>';
      const img = li.querySelector("img");
      const item = { file, li };
      if (URL.createObjectURL && URL.revokeObjectURL) {
        item.url = URL.createObjectURL(file);
        img.src = item.url;
      } else {
        item.reader = new FileReader();
        item.reader.onload = () => { img.src = item.reader.result; };
        item.reader.onerror = () => decline();
        item.reader.readAsDataURL(file);
      }
      function decline() {
        if (!items.includes(item)) return;
        remove(item);
        count();
        warn("截图无法读取，请重新选择。");
        edit();
      }
      img.onerror = decline;
      items.push(item);
      find("ul").append(li);
      li.querySelector("[data-remove]").onclick = () => {
        remove(item);
        count();
        warn();
        choose.focus();
      };
    }
    function attach(files) {
      const errors = new Set();
      for (const file of files) {
        if (!Object.hasOwn(types, file.type)) errors.add("只支持 PNG、JPG 或 WebP。");
        else if (!file.size || file.size > 2 * 1024 * 1024)
          errors.add("截图不能为空或超过 2 MiB。");
        else if (items.length === 3) errors.add("最多添加 3 张截图。");
        else {
          try { append(file); } catch { errors.add("无法预览图片，请换一张截图。"); }
        }
      }
      count();
      warn([...errors].join(" "));
    }
    choose.onclick = () => fileInput.click();
    dialog.addEventListener("click", (e) => {
      const button = e.target.closest("[data-enlarge]");
      if (!button) return;
      const src = button.querySelector("img").getAttribute("src");
      if (!src || zoom.open) return;
      zoom.querySelector("img").src = src;
      zoom.showModal();
    });
    fileInput.onchange = () => {
      attach(fileInput.files);
      fileInput.value = "";
    };
    dialog.addEventListener("paste", (e) => {
      if (form.hidden || !e.clipboardData?.files?.length) return;
      e.preventDefault();
      attach(e.clipboardData.files);
    });
    function edit() {
      revision++;
      form.hidden = false;
      find(".report-location").hidden = false;
      preview.hidden = true;
      find("details").open = false;
      find("[data-pictures]").replaceChildren();
      text.value = "";
      status.textContent = "";
      find("h2").textContent = "问题反馈";
      dialog.scrollTop = 0;
    }
    function payload() {
      const data = { title: "2A北境 · 开荒指引反馈", text: text.value };
      if (items.length)
        data.files = items.map(({ file }, i) =>
          new File([file], "screenshot-" + (i + 1) + "." + types[file.type], { type: file.type }),
        );
      return data;
    }
    form.onsubmit = (e) => {
      e.preventDefault();
      const content = description.value.trim();
      if (!content || content.length > 1000) {
        warn("请填写 1 至 1000 字的问题说明。");
        description.focus();
        return;
      }
      const id = code.value.trim();
      if (id && !/^[a-z0-9_-]{1,36}$/i.test(id)) {
        warn("诊断编号只能包含字母、数字、短横线或下划线，也可以留空。");
        code.focus();
        return;
      }
      warn();
      form.hidden = true;
      find(".report-location").hidden = true;
      preview.hidden = false;
      find("h2").textContent = "确认反馈";
      text.value = [
        "【2A北境 · " + category.value + "】",
        find(".report-location").textContent,
        id && "诊断编号 " + id,
        content,
        "引擎版本 " + version,
      ].filter(Boolean).join("\n");
      const pictures = find("[data-pictures]");
      pictures.replaceChildren(...items.map(({ li }) => li.querySelector("[data-enlarge]").cloneNode(true)));
      send.hidden = typeof navigator.share !== "function";
      if (!send.hidden && items.length) {
        try { send.hidden = !navigator.canShare?.(payload()); }
        catch { send.hidden = true; }
      }
      send.disabled = false;
      send.textContent = items.length ? "分享文字和 " + items.length + " 张截图" : "系统分享";
      find("[data-share-hint]").textContent = send.hidden
        ? "复制文字后发给群管理员。" + (items.length ? "请在聊天里另附原图。" : "")
        : "分享时请自行选择接收人。仅复制文字不会包含截图。";
      dialog.scrollTop = 0;
      find("[data-edit-report]").focus({ preventScroll: true });
    };
    find("[data-edit-report]").onclick = edit;
    clip.onclick = async () => {
      const active = revision;
      try {
        await navigator.clipboard.writeText(text.value);
        if (active === revision) status.textContent = "文字已复制，可以粘贴到聊天或 GitHub。";
      } catch {
        if (active !== revision) return;
        text.focus();
        text.select();
        status.textContent = "请长按选中的文字复制。";
      }
    };
    send.onclick = async () => {
      const active = revision;
      send.disabled = true;
      try {
        await navigator.share(payload());
        if (active === revision) status.textContent = "请在接收应用中确认发送结果。";
      } catch (e) {
        if (active === revision)
          status.textContent = e.name === "AbortError" ? "已取消分享。" : "无法分享，请复制文字并另附截图。";
      } finally {
        if (active === revision) send.disabled = false;
      }
    };
    function reset() {
      form.reset();
      edit();
      for (const item of items.slice()) remove(item);
      count();
      warn();
    }
    find("[data-dismiss]").onclick = () => dialog.close();
    dialog.addEventListener("close", () => { if (!dialog.open) reset(); });
    return (reason) => {
      if (dialog.open) return;
      reset();
      const tool = document.documentElement.dataset.activeTool;
      const name = Object.hasOwn(tools, tool) ? tools[tool] : "开荒指引";
      const mobile = document.documentElement.hasAttribute("data-embedded");
      const failure = reason === "plan" || reason === "refine";
      const context = failure ? (reason === "plan" ? "开始规划" : "继续优化") : "";
      find(".report-location").textContent =
        [name, context, mobile ? "手机兼容版" : "标准版"].filter(Boolean).join(" · ");
      if (failure) {
        category.selectedIndex = 1;
        const diagnostic = reason === "plan" &&
          document.querySelector("#toolMount [data-diagnostic-id]")?.textContent.trim();
        if (diagnostic && /^[a-z0-9_-]{1,36}$/i.test(diagnostic)) code.value = diagnostic;
      }
      dialog.showModal();
    };
  }
  let open;
  document.addEventListener("click", (e) => {
    const button = e.target.closest("button[data-report]");
    if (!button) return;
    if (!open) open = create();
    open(button.dataset.report);
  });
})();

;
"use strict";
// Both transports use the simulator's own snapshot and undo stack. Keep the
// transfer local to this mounted editor, even when another session opens.
window.northSimBackup = ({
  root,
  sim,
  snapshot,
  inspection,
  active,
  commit,
  clock,
  report,
  toast,
}) => {
  const format = "sanmou-opening-simulator";
  const maxBytes = 5000000;
  const find = (selector) => root.querySelector(selector);
  const file = find("#import-file");
  const bar = find(".history-transfer");
  const revisions = [1, 2, 3, 4].map((n) => "opening-simulation-rules-" + n);
  revisions.push(sim.ruleVersion);

  function backup() {
    return {
      format,
      version: sim.version,
      ruleVersion: sim.ruleVersion,
      ...snapshot(),
    };
  }
  function parse(text) {
    if (text.length > maxBytes || new Blob([text]).size > maxBytes)
      throw Error("方案超过 5 MB");
    let record;
    try {
      record = JSON.parse(text.trim());
    } catch {
      throw Error("请使用完整的方案 JSON");
    }
    if (
      !record ||
      typeof record !== "object" ||
      (record.format != null && record.format !== format)
    )
      throw Error("不是开荒推演方案");
    if (record.ruleVersion && !revisions.includes(record.ruleVersion))
      throw Error("尚不支持该推演规则版本");
    const source = record.plan ?? record;
    const { plan, state } = sim.replay(source);
    const raw = record.cursorTime ?? state.time;
    if (
      !Number.isInteger(raw) &&
      !(typeof raw === "string" && /^\d+$/.test(raw))
    )
      throw Error("方案时间无效");
    if (Number(raw) < 0) throw Error("方案时间无效");
    const time = Math.max(Number(raw), state.time);
    sim.advance(state, time);
    const f = record.formation;
    const formation =
      typeof f === "string" &&
      /^[1-5]{3}$/.test(f) &&
      [...f].every((id) => state.heroes[id + "0"])
        ? f
        : "111";
    return { plan, time, formation, legacy: source.schema < 4 };
  }
  function restore({ plan, time, formation, legacy }) {
    const message = legacy
      ? "已导入旧方案，可点烤鸡库存的数字填写当前剩余数量。"
      : "已导入方案，可撤销恢复导入前的编排。";
    commit(plan, time, message, formation);
    toast(message);
  }
  // A newer file, a text transfer or an edit can supersede an in-flight read.
  // Compare the complete plan, not only the step count (undo + branch).
  let revision = 0;
  const signature = () => JSON.stringify([snapshot(), inspection()]);
  find("#import-open").onclick = () => file.click();
  file.onchange = async () => {
    const selected = file.files[0];
    if (!selected) return;
    file.value = "";
    const id = ++revision;
    const original = signature();
    try {
      if (selected.size > maxBytes) throw Error("方案文件超过 5 MB");
      let text;
      try {
        text = await selected.text();
      } catch {
        throw Error("文件无法读取，也可以用文字备份导入");
      }
      if (!active() || id !== revision) return;
      if (original !== signature() || find("dialog[open]"))
        return report(
          "读取期间推演已变化，已保留当前编排。需要导入时请重新选文件。",
          true,
        );
      restore(parse(text));
    } catch (error) {
      if (active() && id === revision)
        report("导入失败：" + error.message, true);
    }
  };

  const open = document.createElement("button");
  open.id = "simTextBackup";
  open.type = "button";
  open.className = "link";
  open.textContent = "文字备份";
  bar.appendChild(open);
  const dialog = document.createElement("dialog");
  dialog.className = "north-backup";
  dialog.setAttribute("aria-labelledby", "simBackupTitle");
  dialog.innerHTML = `
    <form method="dialog"><h2 id="simBackupTitle">推演文字备份</h2>
      <button aria-label="关闭文字备份">×</button></form>
    <div role="group" aria-label="备份方式">
      <button type="button" data-out>复制方案</button>
      <button type="button" data-in>粘贴导入</button>
    </div>
    <p id="simBackupHint"></p>
    <textarea aria-label="方案 JSON" aria-describedby="simBackupHint" spellcheck="false" autocomplete="off"></textarea>
    <p role="status"></p>
    <button type="button" data-action></button>`;
  root.appendChild(dialog);
  const el = (selector) => dialog.querySelector(selector);
  const output = el("[data-out]"),
    input = el("[data-in]");
  const area = el("textarea"),
    hint = el("#simBackupHint");
  const status = el("[role=status]"),
    action = el("[data-action]");
  let pending,
    original,
    written,
    copyId = 0;

  function resetPreview() {
    pending = null;
    status.removeAttribute("data-error");
    status.textContent = "";
    action.textContent = "检查方案";
  }
  function show(importing) {
    ++copyId;
    resetPreview();
    output.setAttribute("aria-pressed", String(!importing));
    input.setAttribute("aria-pressed", String(importing));
    area.readOnly = !importing;
    area.value = importing ? written : JSON.stringify(backup());
    area.placeholder = importing ? "在这里粘贴完整的 JSON" : "";
    if (importing) {
      hint.textContent = "先检查方案，再确认导入。导入后可撤销。";
    } else {
      hint.textContent =
        "备份当前完整编排、时间和出战组合。请把文字保存到备忘录。";
      action.textContent = "复制全部文字";
    }
    area.scrollTop = 0;
  }
  function launch(warning = "") {
    ++revision;
    original = signature();
    written = "";
    show(false);
    status.textContent = warning;
    dialog.showModal();
  }
  open.onclick = () => launch();
  output.onclick = () => {
    if (!area.readOnly) show(false);
  };
  input.onclick = () => {
    if (area.readOnly) show(true);
    area.focus();
  };
  area.oninput = () => {
    if (area.readOnly) return;
    written = area.value;
    resetPreview();
  };
  dialog.addEventListener("close", () => {
    if (dialog.open) return;
    ++copyId;
    pending = original = written = null;
    area.value = "";
    status.textContent = "";
  });
  action.onclick = async () => {
    if (area.readOnly) {
      const id = ++copyId;
      try {
        await navigator.clipboard.writeText(area.value);
        if (id === copyId && dialog.open)
          status.textContent = "已复制，请粘贴到备忘录保存。";
      } catch {
        if (id !== copyId || !dialog.open) return;
        area.focus();
        area.select();
        status.textContent = "已选中全部文字，请长按复制。";
      }
      return;
    }
    try {
      if (!pending || pending.text !== area.value) {
        const result = parse(area.value);
        pending = { result, text: area.value };
        const { plan, time, formation } = result;
        status.textContent =
          "「" +
          plan.name +
          "」 · " +
          plan.events.length +
          " 步 · " +
          clock(time) +
          " · 组合 " +
          formation +
          "。确认后替换当前编排。";
        action.textContent = "确认导入";
        return;
      }
      if (!active() || signature() !== original)
        throw Error("当前编排已变化，请关闭后重新导入");
      restore(pending.result);
      dialog.close();
    } catch (error) {
      resetPreview();
      status.setAttribute("data-error", "");
      status.textContent = "未导入：" + error.message;
    }
  };
  find("#export-plan").onclick = () => {
    try {
      const data = backup();
      const url = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      try {
        const link = document.createElement("a");
        link.href = url;
        link.download =
          (data.plan.name.replace(/[\\/:*?"<>|]/g, "_") || "开荒方案") +
          ".json";
        link.click();
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      toast("已请求下载。若未保存，请用文字备份。");
    } catch {
      launch("当前浏览器无法下载文件，可复制文字保存。");
    }
  };
};

;
"use strict";
// Transfer only the current chapter's inputs. Session identifiers, previous
// plans, other pages, and computed HTML never cross this boundary.
(() => {
  const names = {
    chapter1112: "第 11—12 章", chapter13: "第 13 章",
    chapter1415: "第 14—15 章", chapter1617: "第 16—17 章",
  };
  const format = "2A北境-S19-章节参数-v1";
  const maxLength = 65536;
  const object = v => v !== null && typeof v === "object" && !Array.isArray(v);
  function check(ok) {
    if (!ok) throw Error("备份不完整或格式不支持，请复制整段章节参数。");
  }
  function exact(source, template) {
    check(object(source) && Object.keys(source).length === Object.keys(template).length &&
      Object.keys(template).every(k => Object.hasOwn(source, k)));
  }
  function levels(data, paired = false) {
    check(object(data));
    for (const [key, val] of Object.entries(data)) {
      check(/^[a-zA-Z0-9]{1,25}$/.test(key) && !Object.hasOwn(Object.prototype, key));
      const entries = paired ? val : [val];
      check(Array.isArray(entries) && entries.length >= 1 && entries.length <= 2);
      check(entries.every(x => typeof x === "string" && /^\d{0,3}$/.test(x)));
    }
    return data;
  }
  function fieldValue(key, v) {
    if (typeof v === "boolean") return v;
    check(typeof v === "string");
    if (!v) return "";
    if (key === "__beforeLevels") return JSON.stringify(levels(JSON.parse(v), true));
    if (/TimeRows$/.test(key)) {
      const rows = JSON.parse(v);
      check(Array.isArray(rows) && rows.length <= 128);
      for (const row of rows)
        check(Array.isArray(row) && row.length === 5 &&
          row.every(x => typeof x === "string" && /^[0-9.:eE+-]{0,32}$/.test(x)));
      return JSON.stringify(rows);
    }
    if (key === "c13Gains") {
      const data = JSON.parse(v);
      check(object(data));
      if (!Object.keys(data).length) return "{}";
      const { sieges } = data;
      check(Array.isArray(sieges) && sieges.length <= 128);
      return JSON.stringify({ sieges: sieges.map(({ enabled, day, time, levels }) => {
        check(typeof enabled === "boolean" && ["2", "3"].includes(day) &&
          typeof time === "string" && /^[0-9:]{0,5}$/.test(time) &&
          Array.isArray(levels) && levels.length && levels.length <= 128 &&
          levels.every(n => [4,6,8,10].includes(n)));
        return { enabled, day, time, levels };
      }) });
    }
    check(/^[a-zA-Z0-9 _.,:+-]{0,128}$/.test(v));
    return v;
  }

  // The middle chapters store a value and UI flags per field. Pack only
  // non-default flags, so a text backup stays short enough for mobile paste.
  function pack(id, snapshot) {
    const fields = {}, flags = {};
    for (const [key, raw] of Object.entries(snapshot.fields)) {
      const field = object(raw) ? raw : { value:raw };
      fields[key] = fieldValue(key, field.value);
      const attrs = {};
      if (field.checked) attrs.checked = true;
      if (field.manual) attrs.manual = true;
      for (const name of ["otherFarm", "beforeClaimLevel"])
        if (field[name] !== undefined) attrs[name] = field[name];
      if (Object.keys(attrs).length) flags[key] = attrs;
    }
    const doc = { format, chapter:id, fields, flags };
    if (id === "chapter1112") {
      doc.beforeLevels = levels(snapshot.beforeLevels ?? {});
      doc.morningDateEdited = !!snapshot.morningDateEdited;
    }
    return JSON.stringify(doc);
  }
  function unpack(id, template, text) {
    check(text && text.length <= maxLength);
    const doc = JSON.parse(text);
    check(doc?.format === format && typeof doc.chapter === "string" && Object.hasOwn(names,doc.chapter));
    if (doc.chapter !== id) throw Error("这份备份属于" + names[doc.chapter] + "，请先切换到该章节再导入。");
    exact(doc.fields, template.fields);
    check(object(doc.flags) && Object.keys(doc.flags).every(k => Object.hasOwn(template.fields,k)));
    const state = { schema:1, fields:{} };
    for (const key of ["ruleVersion","version","resultRevision"])
      if (template[key] !== undefined) state[key] = template[key];
    for (const [key, raw] of Object.entries(template.fields)) {
      const value = fieldValue(key, doc.fields[key]);
      const flags = doc.flags[key] ?? {};
      check(typeof value === typeof (object(raw) ? raw.value : raw) && object(flags));
      if (!object(raw)) {
        check(!Object.keys(flags).length);
        state.fields[key] = value;
        continue;
      }
      const field = { value, checked:false, manual:false };
      for (const [flag, v] of Object.entries(flags)) {
        if (flag === "checked" || flag === "manual") check(typeof v === "boolean");
        else check((flag === "beforeClaimLevel" || (flag === "otherFarm" && key === "farm4")) &&
          typeof v === "string" && /^\d{0,4}$/.test(v));
        field[flag] = v;
      }
      state.fields[key] = field;
    }
    if (id === "chapter1112") {
      state.beforeLevels = levels(doc.beforeLevels);
      check(typeof doc.morningDateEdited === "boolean");
      state.morningDateEdited = doc.morningDateEdited;
    }
    return state;
  }

  window.northChapterBackup = ({ id, transfer, mount, signal, title }) => {
    if (signal.aborted || !Object.hasOwn(names, id)) return;
    const dialog = document.createElement("dialog");
    dialog.id = "northChapterBackup";
    dialog.setAttribute("aria-labelledby", "backupTitle");
    dialog.innerHTML = `
      <header><h2 id="backupTitle">章节备份</h2>
        <button aria-label="关闭章节备份" data-dismiss>×</button></header>
      <div class="backup-tabs">
        <button data-export>复制参数</button><button data-import>导入参数</button>
      </div>
      <p data-hint></p>
      <label><b data-label></b><textarea rows="4" spellcheck="false" autocapitalize="off"
        autocomplete="off" autocorrect="off" aria-label="章节参数文字"></textarea></label>
      <div data-summary></div>
      <small data-note></small>
      <p data-status role="status" aria-live="polite"></p>
      <button class="primary" data-action-backup></button>`;
    document.body.append(dialog);
    const find = sel => dialog.querySelector(sel);
    const input = find("textarea"), status = find("[data-status]"), summary = find("[data-summary]");
    const action = find("[data-action-backup]");
    const from = find("[data-export]"), to = find("[data-import]");
    let importing, reviewed, draft = "", revision = 0;
    const clear = () => {
      revision++;
      input.value = draft = "";
      reviewed = null;
      dialog.remove();
      signal.removeEventListener("abort", clear);
    };
    signal.addEventListener("abort", clear, { once:true });
    dialog.addEventListener("close", clear, { once:true });
    find("[data-dismiss]").onclick = () => dialog.close();

    function show(state) {
      const fields = state.fields;
      const value = k => fields[k]?.value ?? fields[k];
      const clock = id === "chapter1617" ? "第 " + value("sDay") + " 天 " + value("sClock")
        : value(id === "chapter1112" ? "start" : id === "chapter13" ? "c13StartTime" : "startTime");
      const prefix = id === "chapter13" ? "c13Stock" : "stock";
      const stock = [...(id === "chapter1112" ? "012" : "WIS")].map(k => value(prefix+k) || "—");
      let extra = 0;
      for (const key of Object.keys(fields))
        if (/TimeRows$/.test(key) && value(key)) extra += JSON.parse(value(key)).length;
      const cities = id === "chapter13" ? JSON.parse(value("c13Gains") || "{}").sieges?.length : 0;
      const rows = [[names[id], clock || "未填时间"], ["木 / 铁 / 石（万）", stock.join(" / ")]];
      if (extra) rows.push(["追加补给", extra + " 笔"]);
      if (cities) rows.push(["攻城记录", cities + " 次"]);
      summary.replaceChildren();
      for (const [name, data] of rows) {
        const row = document.createElement("div");
        const strong = document.createElement("b");
        strong.textContent = data;
        row.append(name, strong);
        summary.append(row);
      }
    }
    function invalidate() {
      reviewed = null;
      summary.replaceChildren();
      status.textContent = "";
      action.textContent = importing ? "预览导入" : "复制本章参数";
    }
    function mode(next) {
      if (importing === next) return;
      if (importing) draft = input.value;
      revision++;
      importing = next;
      from.setAttribute("aria-pressed", String(!next));
      to.setAttribute("aria-pressed", String(next));
      input.readOnly = !next;
      input.value = next ? draft : "";
      input.placeholder = next ? "粘贴完整的章节备份文字" : "";
      action.disabled = false;
      find("[data-label]").textContent = title;
      find("[data-hint]").textContent = next
        ? "先核对库存和时间，确认后另建会话，保留原会话。"
        : "在另一浏览器打开同一章节，点「工具箱 → 章节备份 → 导入参数」。";
      find("[data-note]").textContent = next
        ? "导入后请核对表单并重新规划。" + (window.northTemporary ? "当前浏览器仅能在本页暂存。" : "")
        : "仅含当前章节的表单参数。请自行保管，复制不会上传。";
      invalidate();
      if (!next) {
        try {
          const current = transfer.snapshot();
          const text = pack(id, current);
          show(unpack(id, current, text));
          input.value = text;
        } catch {
          status.textContent = "暂时无法生成备份，请检查输入或稍后重试。";
          action.disabled = true;
        }
      }
      dialog.scrollTop = 0;
    }
    from.onclick = () => mode(false);
    to.onclick = () => mode(true);
    input.oninput = invalidate;
    action.onclick = async () => {
      if (!dialog.open || signal.aborted) return;
      if (!importing) {
        const active = revision;
        try {
          await navigator.clipboard.writeText(input.value);
          if (revision === active) status.textContent = "已复制，可在另一浏览器中粘贴。";
        } catch {
          if (revision !== active) return;
          input.focus();
          input.select();
          input.setSelectionRange(0, input.value.length);
          status.textContent = "已选中整段文字，请长按复制。";
        }
        return;
      }
      if (reviewed !== input.value) {
        invalidate();
        try {
          const state = unpack(id, transfer.snapshot(), input.value);
          show(state);
          reviewed = input.value;
          input.blur();
          action.textContent = "确认导入新会话";
          action.scrollIntoView({ block:"nearest" });
        } catch (error) {
          status.textContent = error.message?.startsWith("这份备份属于") ? error.message
            : "请检查章节和版本，粘贴完整的备份文字。";
        }
        return;
      }
      if (mount.querySelector("#calculate:disabled, #c13Calculate:disabled, [data-refining-route]")) {
        status.textContent = "规划进行中，请先完成或停止计算。";
        return;
      }
      try {
        const state = unpack(id, transfer.snapshot(), reviewed);
        const now = new Date(Date.now() + 8 * 3600000).toISOString().slice(11,16);
        if (!transfer.create("导入 · " + names[id] + " " + now, state)) {
          status.textContent = "无法保存，请检查存储空间及其他页面的改动。";
          return;
        }
        if (dialog.isConnected) dialog.close();
        const note = document.createElement("p");
        note.className = "north-imported";
        note.setAttribute("role", "status");
        note.textContent = "已导入新会话，请核对参数并重新规划。" + (window.northTemporary ? "仅在本页暂存。" : "");
        const target = document.querySelector("#toolMount .north-banner") || document.querySelector("#toolMount");
        target.prepend(note);
        target.scrollIntoView({block:"start"});
      } catch {
        status.textContent = "导入失败，请检查备份和会话保存状态。";
      }
    };
    mode(false);
    dialog.showModal();
  };
})();

;
"use strict";
(() => {
  const byId = (id) => document.getElementById(id);
  const stages = {
    "opening-simulator": [
      "落地推演",
      "第 1—13 章",
      "先设初始状态，再点「编队」选人，点土地推演。",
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
    第11章剩余任务: "只勾选已领奖的项目。军营点一次表示已领 7 级奖励，再点一次表示已领 10 级奖励。8、9 级请填实际等级。",
    第12章剩余任务: "补全四座资源建筑的等级，并确认已学阵法。",
    职业与屯田: "已用次数不用填。单列首日剩余屯田后，第二天只填新增次数。",
    赛季额外资源: "只填尚未计入库存的奖励，没有就保持为 0。",
    剩余任务: "勾选已领奖的项目，其余建筑与科技按当前等级填写。",
    同盟攻城收益: "有攻城计划就按开箱时间添加，没有可直接进入下一步。",
    内城产量变化: "核对当前和预计地况，规划会据此调整每小时产量。",
    建筑与科技: "对照第二座建筑和当前科技等级。决水下邳不要求精训营任务。",
    第14章完成情况: "已领取的奖励不会再发一次。按实际任务进度勾选。",
    迁城状态: "选择国都占领情况和迁城进度，确认俸禄是否已领。",
    练级计算器:
      "按三将中最低的等级和经验填写。规划会分别计算两种军营等级的兵力门槛。",
    后续补给: "核对后续每天可用的补给，已计入库存的资源无需再填。",
    规划设置: "确认库存结算日期和时间。",
  };
  tips["赛季限定额外资源"] = tips["赛季额外资源"];
  const tools = document.createElement("dialog");
  tools.className = "north-tools";
  tools.innerHTML =
    '<form method="dialog"><b>开荒工具箱</b><button type="button" id="northTheme"></button>' +
    '<button aria-label="关闭工具箱" autofocus>×</button></form>' +
    Object.entries(stages)
      .map(
        ([id, [title, subtitle]]) =>
          '<a data-stage="' + id + '" href="./opening.html?tool=' +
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
  const keepPage = () =>
    document.documentElement.hasAttribute("data-embedded") ||
    window.northTemporary || navigator.onLine === false;
  const home = document.createElement("a");
  home.href = "./#guide";
  home.textContent = "返回首页";
  tools.append(home);
  const feedback = document.createElement("button");
  feedback.type = "button";
  feedback.dataset.report = "usage";
  feedback.innerHTML = "问题反馈<small>附截图或提建议　›</small>";
  const backup = document.createElement("button");
  backup.type = "button";
  backup.id = "northBackup";
  backup.hidden = true;
  backup.innerHTML = "章节备份<small>复制参数或导入新会话　›</small>";
  tools.append(backup, feedback);
  const offline = document.createElement("p");
  offline.id = "offlineStatus";
  offline.setAttribute("role", "status");
  offline.hidden = true;
  tools.append(offline);
  const updates = window.northUpdates?.(tools);
  tools.setAttribute("aria-labelledby", "northToolTitle");
  const toolTitle = tools.querySelector("b");
  toolTitle.id = "northToolTitle";
  // Use the session control so both entry points share the saved preference
  // and its fallback when the browser disallows persistent storage.
  const theme = byId("northTheme");
  function updateThemeAction() {
    theme.hidden = !byId("themeToggle");
    theme.textContent = document.documentElement.dataset.theme === "dark"
      ? "切换浅色" : "切换深色";
  }
  theme.onclick = () => {
    byId("themeToggle")?.click();
    updateThemeAction();
  };
  function openTools(stagesOnly = false) {
    updateThemeAction();
    toolTitle.textContent = stagesOnly ? "切换阶段" : "开荒工具箱";
    updates?.toggle(stagesOnly);
    feedback.hidden = stagesOnly;
    backup.hidden = stagesOnly || !backup.onclick;
    offline.hidden = stagesOnly || !offline.textContent;
    for (const link of tools.querySelectorAll("a")) {
      const id = link.dataset.stage;
      link.hidden = link === home
        ? !stagesOnly
        : stagesOnly && (!id || !id.startsWith("chapter") && id !== "opening-simulator");
    }
    tools.showModal();
    tools.scrollTop = 0;
  }
  byId("northTools").onclick = () => openTools();
  // Use the workspace's own session-aware tab actions. Keep real links for
  // open-in-new-tab and for browsers without the workspace controls.
  function stageButton(id) {
    if (!Object.hasOwn(stages, id)) return;
    if (id.startsWith("chapter"))
      return document.querySelector('#calcMenu [data-chapter="' + id + '"]');
    return byId({
      "opening-simulator": "tabSim",
      land9: "tabLand9",
      upgrades: "tabUpgrades",
    }[id]);
  }
  function changeStage(id, button) {
    if (tools.open) tools.close();
    const active = () => document.documentElement.dataset.activeTool;
    if (active() === id) return;
    const running = document.querySelector(
      "#toolMount #calculate:disabled, #toolMount #c13Calculate:disabled",
    );
    if (!running) button.click();
    const banner = document.querySelector(".north-banner");
    if (active() !== id) {
      // A concurrent edit can veto a save. Don't follow the link and
      // discard the current fields or leave the address on the wrong tab.
      const url = new URL(location.href);
      if (url.searchParams.get("tool") !== active()) {
        url.searchParams.set("tool", active());
        try { history.replaceState(history.state, "", url); } catch {}
      }
      let notice = banner.querySelector(".north-switch-error");
      if (!notice) {
        notice = document.createElement("strong");
        notice.className = "north-temporary north-switch-error";
        notice.setAttribute("role", "alert");
        banner.append(notice);
      }
      notice.textContent = running
        ? "正在规划，请等结果出来或停止规划后再切换。"
        : "当前内容未保存，已保留在本页。请在「会话」中查看原因或另存副本后再切换。";
      notice.toggleAttribute("data-running", !!running);
    }
    const title = banner.querySelector("h1");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    window.scrollTo({top: 0, left: 0, behavior: "instant"});
  }
  document.addEventListener("click", (e) => {
    if (
      e.defaultPrevented || e.button || e.ctrlKey || e.metaKey ||
      e.shiftKey || e.altKey
    ) return;
    if (keepPage() && e.target.closest("a.north-brand, a.north-next:not([data-stage])")) {
      e.preventDefault();
      openTools(true);
      return;
    }
    const link = e.target.closest(".north-tools a[data-stage], a.north-next[data-stage]");
    if (!link || link.target || link.hasAttribute("download")) return;
    const id = link.dataset.stage;
    const button = stageButton(id);
    if (!button) return;
    e.preventDefault();
    changeStage(id, button);
  });
  window.addEventListener("popstate", () => {
    // WebKit fires popstate synchronously for the temporary fragment.
    if (window.localShowTool?.changingHash) return;
    const id = new URL(location.href).searchParams.get("tool");
    const button = stageButton(id);
    if (button && document.documentElement.dataset.activeTool !== id)
      changeStage(id, button);
  });
  byId("northHelp").onclick = () => {
    const simulatorHelp = document.querySelector(
      ".opening-simulator #help-open",
    );
    if (simulatorHelp) simulatorHelp.click();
    else document.querySelector(".offline-help")?.showModal();
  };
  // The workspace's own opener lives in the hidden desktop tabs. Keep
  // the visible opener in sync even on Escape, the scrim, and a switch.
  const sessionsButton = byId("northSessions");
  sessionsButton.setAttribute("aria-controls", "sessionSidebar");
  sessionsButton.setAttribute("aria-expanded", "false");
  function sessionViewport() {
    const sidebar = byId("sessionSidebar");
    const list = byId("sessionList");
    const field = byId("sessionSearch");
    const search = byId("sessionSearchToggle");
    const dialog = byId("sessionDialog");
    if (!sidebar || !list || !field || !search || !dialog) return;
    search.setAttribute("aria-controls", field.id);
    search.setAttribute("aria-expanded", "false");
    search.addEventListener("click", () => {
      search.setAttribute("aria-expanded", String(!field.parentElement.hidden));
    });
    // A name can stop matching the search that led to it. Only clear
    // that filter if the workspace actually removed the edited row.
    let editing;
    list.addEventListener("click", e => {
      editing = e.target.closest('[data-action="rename"]')?.dataset.id;
    }, true);
    dialog.addEventListener("close", () => {
      const id = editing;
      editing = null;
      if (!id || dialog.returnValue !== "confirm") return;
      const find = () => Array.from(list.querySelectorAll(".session-select"))
        .find(row => row.dataset.id === id);
      if (field.value && !find()) {
        field.value = "";
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }
      const row = find();
      if (row && document.body.classList.contains("sessions-open")) {
        row.focus({ preventScroll: true });
        row.scrollIntoView({ block: "nearest", behavior: "instant" });
      }
    });
    const view = window.visualViewport;
    const phone = window.matchMedia("(max-width: 1100px)");
    let frame, wasOpen = false;
    function measure() {
      if (!sidebar.isConnected) return;
      const open = document.body.classList.contains("sessions-open");
      sessionsButton.setAttribute("aria-expanded", String(open));
      const root = byId("workspaceShell").style;
      if (open && phone.matches) {
        // Android WebViews may resize only the visual viewport for the
        // keyboard. Don't reflow the controls while pinch-zooming.
        const visible = view && view.scale === 1 && view.height > 0;
        const top = visible ? Math.max(0, view.offsetTop) : 0;
        const height = visible ? view.height : window.innerHeight;
        const bottom = Math.max(0, window.innerHeight - top - height);
        root.setProperty("--north-session-height", height + "px");
        root.setProperty("--north-session-top", top + "px");
        root.setProperty("--north-session-bottom", bottom + "px");
        sidebar.classList.toggle("north-short", height <= 520);
        if (!wasOpen) sidebar.scrollTop = 0;
      } else if (wasOpen) {
        for (const part of ["height", "top", "bottom"])
          root.removeProperty("--north-session-" + part);
        sidebar.classList.remove("north-short");
        if (!open && phone.matches && document.activeElement === document.body)
          sessionsButton.focus({ preventScroll: true });
      }
      wasOpen = open;
    }
    function resize() {
      if (frame || !document.body.classList.contains("sessions-open")) return;
      frame = requestAnimationFrame(() => { frame = null; measure(); });
    }
    const toggle = new MutationObserver(() => {
      if (!sidebar.isConnected) return toggle.disconnect();
      if (wasOpen !== document.body.classList.contains("sessions-open")) measure();
    });
    toggle.observe(document.body, { attributeFilter: ["class"] });
    window.addEventListener("resize", resize);
    view?.addEventListener?.("resize", resize);
    view?.addEventListener?.("scroll", resize);
    measure();
  }
  byId("northSessions").onclick = () => {
    if (document.body.classList.contains("sessions-open"))
      byId("sessionClose").click();
    else byId("sessionOpen").click();
  };
  // Keep the map and counts on the full filtered set. Only render a page
  // of editable rows on phones, even when selecting a distant pin.
  function guideLandCoordinates(field) {
    if (field.closest(".north-coordinate")) return;
    // Most numeric phone keyboards have no separator. Keep the single
    // field so pasted game coordinates (including a city name) still work.
    const row = document.createElement("div");
    row.className = "north-coordinate";
    field.before(row);
    const comma = document.createElement("button");
    comma.type = "button";
    comma.className = "secondary";
    comma.textContent = "插入逗号";
    comma.onpointerdown = (event) => event.preventDefault();
    comma.onclick = () => {
      field.focus();
      const separator = field.value.search(/[,，.。]/);
      if (separator >= 0) {
        field.setSelectionRange(separator + 1, separator + 1);
      } else if (field.value.length) {
        const at = field.selectionStart || field.value.length;
        field.setRangeText(",", at, at, "end");
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }
    };
    row.append(field, comma);
  }

  window.northLandPager = (root, view, redraw, save) => {
    const get = selector => root.querySelector(selector);
    const result = get("#l9Result");
    const narrow = window.matchMedia("(max-width:900px)");
    const size = 50;
    const nav = document.createElement("nav");
    nav.className = "north-land-nav";
    nav.setAttribute("aria-label", "九级地查询导航");
    nav.innerHTML =
      '<button type="button" data-go="query">条件</button>' +
      '<button type="button" data-go="filter">筛选</button>' +
      '<button type="button" data-go="map">地图</button>' +
      '<button type="button" data-go="list">列表</button>' +
      '<label><span></span><select aria-label="跳到地块列表第几页"></select></label>';
    const summary = document.createElement("div");
    summary.className = "north-land-summary";
    summary.innerHTML = '<strong role="status"></strong><span>勾选已占 · 点坐标复制</span>';
    const footer = document.createElement("div");
    footer.className = "north-land-pages";
    footer.innerHTML =
      '<button type="button" class="secondary">上一页</button>' +
      '<span></span><button type="button" class="secondary">下一页</button>';
    result.prepend(nav);
    const table = get(".l9-table-wrap");
    table.before(summary);
    table.after(footer);
    const targets = {
      query: get(".l9-query"),
      filter: get("#l9Types"),
      map: get(".l9-map"),
      list: summary,
    };
    const select = nav.querySelector("select");
    const [prev, next] = footer.querySelectorAll("button");
    const buttons = [...nav.querySelectorAll("button")];
    let pages = 0, total = -1, frame;
    function highlight() {
      frame = null;
      if (!narrow.matches || result.hidden) return;
      const top = nav.getBoundingClientRect().bottom + 20;
      const active = !summary.hidden && summary.getBoundingClientRect().top < top
        ? "list" : targets.map.getBoundingClientRect().top < top ? "map" : "filter";
      for (const button of buttons) {
        if (button.dataset.go === active) button.setAttribute("aria-current", "location");
        else button.removeAttribute("aria-current");
      }
    }
    function schedule() {
      if (!frame && narrow.matches && !result.hidden)
        frame = requestAnimationFrame(highlight);
    }
    function jump(node) {
      node.scrollIntoView({ block: "start", behavior: "instant" });
      schedule();
    }
    for (const button of buttons) button.onclick = () => {
      const key = button.dataset.go;
      if (key === "list") jump(get("#l9Rows .is-selected") || (summary.hidden ? get("#l9Empty") : summary));
      else jump(targets[key]);
    };
    function turn(page) {
      if (!narrow.matches || page < 0 || page >= pages) return;
      view.landPage = page;
      redraw();
      save();
      jump(summary);
    }
    prev.onclick = () => turn(view.landPage - 1);
    next.onclick = () => turn(view.landPage + 1);
    select.onchange = () => turn(Number(select.value));
    function resize() {
      if (!result.hidden) redraw();
    }
    narrow.addEventListener ? narrow.addEventListener("change", resize) : narrow.addListener?.(resize);
    window.addEventListener("scroll", schedule, { passive: true });
    return {
      get paged() { return narrow.matches; },
      reset() { view.landPage = 0; },
      reveal(index) {
        if (!narrow.matches) return;
        view.landPage = Math.floor(index / size);
        save();
      },
      slice(rows, limit) {
        if (!narrow.matches) return rows.slice(0, limit);
        pages = Math.ceil(rows.length / size);
        const page = Number.isInteger(view.landPage) ? view.landPage : 0;
        view.landPage = Math.max(0, Math.min(page, pages - 1));
        const start = view.landPage * size;
        const end = Math.min(rows.length, start + size);
        if (total !== rows.length) {
          total = rows.length;
          select.textContent = "";
          for (let n = 0; n < pages; n++) {
            const option = document.createElement("option");
            option.value = n;
            option.textContent = "第 " + (n + 1) + " 页 · " + (n * size + 1) + "–" + Math.min((n + 1) * size, total);
            select.append(option);
          }
        }
        select.value = view.landPage;
        select.parentElement.hidden = footer.hidden = pages < 2;
        prev.disabled = !start;
        next.disabled = end === total;
        const counter = (view.landPage + 1) + " / " + pages;
        nav.querySelector("span").textContent = counter;
        footer.querySelector("span").textContent = counter;
        summary.hidden = !total;
        summary.firstChild.textContent = total ? "地块 " + (start + 1) + "–" + end + " / " + total : "";
        schedule();
        return rows.slice(start, end);
      },
      destroy() {
        if (frame) cancelAnimationFrame(frame);
        window.removeEventListener("scroll", schedule);
        narrow.removeEventListener ? narrow.removeEventListener("change", resize) : narrow.removeListener?.(resize);
      },
    };
  };

  // Keep selection separate from the live rotation. Commit through the same
  // input event as typing so the simulator owns validation and persistence.
  function initialSummary({progression, chicken}, chapter, day, clock) {
    const data = progression.chapters[chapter];
    if (!data || !/^(?:[01]?\d|2[0-3]):?[0-5]\d$/.test(clock)) return "";
    const digits = clock.replace(":", "");
    const minutes = day * 1440 + Number(digits.slice(0, -2)) * 60 + Number(digits.slice(-2));
    const bonus = minutes >= progression.noon ? progression.noonSlots : 0;
    const inner = data.inner.reduce((a,b) => a + b, 0);
    const earned = chicken.chapterRewards.slice(0, chapter - 1).reduce((a,b) => a + b, 0);
    return "内城 " + inner + " 块 · 外城上限 " + (data.outer + bonus) + " 块" +
      (bonus ? "（含午间 +" + bonus + "）" : "") +
      "\n章节累计发放烤鸡 " + earned + " 只，请填剩余量。";
  }
  function guideUpgrades(mount, listen, nodes) {
    const rows = byId("upRows"), levels = byId("upLevels");
    const list = byId("upListWrap"), detail = byId("upDetail");
    const from = byId("upFrom"), to = byId("upTo");
    if (!rows || !levels || !list || !detail || !from || !to) return;
    const search = document.createElement("div");
    search.className = "north-up-search";
    search.innerHTML =
      '<input type="search" autocomplete="off" aria-controls="upRows">' +
      '<button type="button" class="secondary">清空</button>' +
      '<span role="status"></span>';
    const field = search.querySelector("input");
    const clear = search.querySelector("button");
    const status = search.querySelector("span");
    list.before(search);
    const actions = document.createElement("div");
    actions.className = "north-up-actions";
    actions.innerHTML =
      '<button type="button">换一项</button><button type="button">改等级</button>' +
      '<button type="button" aria-controls="upLevels" aria-pressed="false"></button>';
    const [choose, edit, focus] = actions.querySelectorAll("button");
    byId("upChange").after(actions);
    nodes.push(search, actions);
    from.setAttribute("aria-label", "当前等级");
    to.setAttribute("aria-label", "目标等级");
    const jump = node => node.scrollIntoView({block:"start", behavior:"instant"});
    let group, selected, only = false;
    function filter() {
      const query = field.value.trim().replace(/\s+/g, "");
      let count = 0;
      for (const row of rows.rows) {
        const name = row.querySelector(".up-name").textContent;
        row.hidden = !!query && !name.includes(query);
        if (!row.hidden) count++;
      }
      search.classList.toggle("has-query", !!query);
      clear.hidden = !query;
      status.hidden = !query;
      status.textContent = !query ? "" : count
        ? "找到 " + count + " 项，点名称查看逐级消耗"
        : "没有匹配项，请换个名称或清空搜索。";
      // The original footer always sums the entire category.
      byId("upTotal").hidden = !!query;
      detail.classList.toggle("north-up-other", !!query && !rows.querySelector('tr[aria-selected="true"]:not([hidden])'));
    }
    function range() {
      if (detail.hidden) return;
      const a = Number(from.value) + 1, b = Number(to.value);
      if (a === 1 && b === levels.rows.length) only = false;
      focus.hidden = a === 1 && b === levels.rows.length;
      focus.textContent = only ? "显示全部等级" : "只看 " + (a === b ? b : a + "–" + b) + " 级";
      focus.setAttribute("aria-pressed", String(only));
      levels.classList.toggle("north-up-only", only);
    }
    function refresh() {
      const kind = mount.querySelector('[data-group][aria-checked="true"]')?.dataset.group;
      const item = rows.querySelector('[aria-selected="true"]')?.dataset.item;
      if (kind !== group || item !== selected) only = false;
      if (kind !== group || list.hidden) field.value = "";
      group = kind;
      selected = item;
      search.hidden = list.hidden || !rows.rows.length;
      field.placeholder = kind === "techs" ? "搜索科技名称或别名" : "搜索建筑名称";
      field.setAttribute("aria-label", field.placeholder);
      filter();
      range();
    }
    listen(field, "input", filter);
    listen(field, "keydown", e => {
      if (e.key !== "Enter" || e.isComposing || e.keyCode === 229) return;
      e.preventDefault();
      const matches = rows.querySelectorAll("tr:not([hidden])");
      if (matches.length === 1) matches[0].click();
    });
    listen(clear, "click", () => { field.value = ""; filter(); field.focus(); });
    function showList() {
      if (list.hidden) byId("upToggle").click();
      refresh();
      jump(byId("upOverview"));
    }
    listen(choose, "click", showList);
    listen(mount, "click", event => {
      if (list.hidden && rows.rows.length && event.target.closest("[data-sort]")) showList();
    });
    listen(edit, "click", () => jump(detail));
    listen(focus, "click", () => {
      only = !only;
      range();
      jump(actions);
    });
    // Rows are replaced after asynchronous loading, retry, sorting, or
    // selection. Leave calculations and persisted ranges to the form.
    const observer = new MutationObserver(refresh);
    observer.observe(rows, { childList: true });
    observer.observe(levels, { childList: true });
    nodes.push({ remove: () => observer.disconnect() });
    refresh();
  }
  function addFormationPicker(desk, nodes) {
    const field = desk.querySelector("#formation");
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "north-pick-team";
    trigger.textContent = "编队";
    trigger.setAttribute("aria-haspopup", "dialog");
    field.closest("label").after(trigger);
    const dialog = document.createElement("dialog");
    dialog.className = "north-formation";
    dialog.setAttribute("aria-labelledby", "northFormationTitle");
    dialog.innerHTML = `
      <h2 id="northFormationTitle">选择出战队伍</h2>
      <p class="north-formation-help"></p>
      <button type="button" data-second hidden>＋ 添加二队</button>
      <div class="north-slots"></div>
      <p class="north-lineup" role="status"></p>
      <footer><button type="button">取消</button>
        <button type="button" data-apply>确认编队</button></footer>`;
    desk.after(dialog);
    nodes.push(trigger, dialog);
    const slots = dialog.querySelector(".north-slots");
    const summary = dialog.querySelector(".north-lineup");
    const teams = () => Array.from(desk.querySelectorAll("[data-jump-team]"),
      el => el.dataset.jumpTeam);
    const locked = () => field.disabled || !!desk.closest('[data-inspecting="true"]');
    let draft;
    function update() {
      for (const button of slots.querySelectorAll("button")) {
        const { team, slot } = button.dataset;
        const active = slot === "all" ? draft.every(n => n === team) : draft[slot] === team;
        button.setAttribute("aria-pressed", String(active));
      }
      const counts = teams().map(team => {
        const count = draft.filter(n => n === team).length;
        return count ? "一二三四五"[team - 1] + "队 " + count + " 人" : "";
      });
      summary.textContent = draft.join("") + "　" + counts.filter(Boolean).join(" · ");
    }
    trigger.onclick = () => {
      const available = teams();
      if (locked() || !available.length) return;
      draft = [0, 1, 2].map(i => available.includes(field.value[i]) ? field.value[i] : available[0]);
      slots.textContent = "";
      const single = available.length === 1;
      for (const slot of single ? [] : ["all", "0", "1", "2"]) {
        const row = document.createElement("div");
        const label = slot === "all" ? "整队" : "名额 " + (Number(slot) + 1);
        row.setAttribute("role", "group");
        row.setAttribute("aria-label", label);
        row.textContent = label;
        for (const team of available) {
          const button = document.createElement("button");
          button.type = "button";
          button.dataset.slot = slot;
          button.dataset.team = team;
          button.textContent = team;
          button.setAttribute("aria-label", label + "选" + "一二三四五"[team - 1] + "队");
          button.onclick = () => {
            if (slot === "all") draft.fill(team);
            else draft[slot] = team;
            update();
          };
          row.append(button);
        }
        slots.append(row);
      }
      dialog.querySelector("[data-second]").hidden = !single;
      dialog.querySelector(".north-formation-help").textContent = single
        ? "当前由一队三人出战。添加二队后，就可以从两队中选人混编。"
        : "每个名额选一个队号，也可以整队出战。队内武将按顺序轮换。";
      update();
      dialog.showModal();
    };
    dialog.querySelector("footer button").onclick = () => dialog.close();
    dialog.querySelector("[data-second]").onclick = () => {
      dialog.close();
      if (!locked()) byId("teams").querySelector('[data-add-team="2"]')?.click();
    };
    dialog.querySelector("[data-apply]").onclick = () => {
      dialog.close();
      const available = teams();
      const value = draft.join("");
      if (locked() || !draft.every(team => available.includes(team)) || field.value === value) return;
      field.value = value;
      field.dispatchEvent(new Event("input", { bubbles: true }));
    };
  }

  // Replay only on request. The simulator and planner have separate sessions,
  // and inspecting an earlier battle does not replace the saved plan.
  function simulationLibrary() {
    const library = JSON.parse(
      (window.northTemporary || localStorage).getItem("sanmou:web:sessions:simulator:v1"),
    );
    if (!library) return [];
    const sessions = library.sessions.filter((s) =>
      typeof s?.id === "string" && s.id && s.pages?.["opening-simulator"]?.state,
    );
    const index = sessions.findIndex((s) => s.id === library.lastActive);
    if (index > 0) sessions.unshift(...sessions.splice(index, 1));
    return sessions;
  }
  function simulation(second, session) {
    const record = session.pages["opening-simulator"].state;
    if (record.cursorTime != null && (!Number.isInteger(record.cursorTime) ||
        record.cursorTime < 0 || record.cursorTime >= 2880)) throw Error("cursor");
    const sim = window.OpeningSimulator;
    if (record.ruleVersion !== sim.ruleVersion)
      return { error: "推演规则版本不同，请先打开落地推演，核对并保存方案。" };
    const { state } = sim.replay(record.plan);
    const time = Math.max(state.time, record.cursorTime ?? state.time);
    if (!Number.isInteger(time) || time < 0 || time >= 2880) throw Error("time");
    const day = Math.floor(time / 1440);
    if (second ? state.chapter !== 13 || day !== 1 : ![11, 12].includes(state.chapter))
      return { error: "「" + session.name + "」当前为第" + (day + 1) + "天第" +
        state.chapter + "章。请先在落地推演中推进到" +
        (second ? "第二天第 13 章。" : "第 11 或 12 章。") };
    const clock = [Math.floor(time / 60) % 24, time % 60]
      .map((v) => String(v).padStart(2, "0")).join(":");
    const rows = ["W", "I", "S"].map((kind) =>
      Object.keys(state.lands).filter((k) => k.startsWith(kind))
        .map((k) => state.lands[k]).sort((a, b) => b - a),
    );
    const lands = {};
    let description;
    if (!second && time >= 1440 + 420) {
      description = "已到次日 07:00，不再填入首日屯田等级。请核对领奖后的库存。";
    } else if (!second) {
      rows.forEach((row, i) => { lands["firstFarmLevel" + i] = row[0]; });
      description = "首日屯田取内城最高等级，木 " + rows[0][0] +
        "、铁 " + rows[1][0] + "、石 " + rows[2][0] + "。";
    } else if (rows.some((row, i) =>
      row.length !== [5, 5, 4][i] || row.some((lv) => lv < 9 || lv > 12))) {
      description = "内城木铁石未全部达到 9 级，只填时间和日期。请手动核对地况。";
    } else {
      rows.forEach((row, i) => {
        for (const lv of [12, 11, 10, 9])
          lands["c13Current" + "WIS"[i] + lv] = row.filter((x) => x === lv).length;
      });
      description = "当前内城等级\n" +
        rows.map((row, i) => "木铁石"[i] + "　" + row.join(" · ")).join("\n");
    }
    return { name: session.name, chapter: state.chapter, day, clock, lands, description };
  }
  function shiftDate(date, offset) {
    const value = Date.parse(date + "T00:00:00Z");
    if (!Number.isFinite(value)) return "";
    const result = new Date(value + offset * 86400000).toISOString().slice(0, 10);
    return /^\d{4}-\d\d-\d\d$/.test(result) && !result.startsWith("0000") ? result : "";
  }
  // Chapter forms have independent dates. Keep the launch date with the
  // simulation identity, outside its replay data and exported battle history.
  const dateKey = "north:simulation-dates:1";
  const simulationId = s => JSON.stringify([s.id, s.createdAt]);
  function launchDates() {
    try {
      const data = JSON.parse((window.northTemporary || localStorage).getItem(dateKey));
      if (data && typeof data === "object" && !Array.isArray(data))
        return new Map(Object.entries(data).filter(([, value]) =>
          typeof value === "string" && /^\d{4}-\d\d-\d\d$/.test(value) && shiftDate(value, 0) === value));
    } catch {}
    return new Map();
  }
  function rememberLaunch(dates, sessions, id, date) {
    if (dates.get(id) === date) return true;
    dates.set(id, date);
    const current = {};
    for (const s of sessions) {
      const key = simulationId(s);
      if (dates.has(key)) current[key] = dates.get(key);
    }
    try {
      (window.northTemporary || localStorage).setItem(dateKey, JSON.stringify(current));
      return true;
    } catch { return false; }
  }
  // Treat the split Beijing date and clock as civil minutes. Never use
  // the phone's timezone to choose which side of the 07:00 reset applies.
  const minute = (date, time) =>
    date && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
      ? Date.parse(date + "T" + time + ":00Z") / 60000 : NaN;
  const stamp = value => new Date(value * 60000).toISOString().slice(0, 16);
  const harvestTime = (second, current, morning) => Math.min(morning - 1, second
    ? Math.max(Math.floor(current / 1440) * 1440 + 22 * 60, current + 60)
    : current + 120);
  function scheduleGuide(second, mount, listen, nodes) {
    const start = byId(second ? "c13StartTime" : "startTime");
    const reset = byId(second ? "c13Day3Date" : "day4Date");
    if (!start || !reset) return;
    const day = second ? "第三天" : "第四天";
    const fields = second ? ["c13Grain2Time"] :
      ["captureTime", "migrateTime", "store3Time", "store4Time"];
    const date = field => mount.querySelector('[data-date-for="' + field.id + '"]');
    const read = field => minute(date(field).value, field.value);
    const short = value => stamp(value).slice(5).replace("-", "/").replace("T", " ");
    const notify = field => {
      for (const name of ["input", "change"])
        field.dispatchEvent(new Event(name, { bubbles: true }));
    };
    const phase = document.createElement("div");
    phase.className = "north-phase";
    phase.innerHTML = '<div role="group" aria-label="选择当前开荒进度">' +
      '<button type="button" data-phase="plan">' + (second ? "第二天" : "第三天") +
      '规划</button><button type="button" data-phase="review">' + day +
      '复查</button></div><p role="status"></p>';
    start.closest(".time-line").after(phase);
    nodes.push(phase);
    // Keep this a regular session field even while the guided view is closed.
    const forecast = second && mount.querySelector(".north-expedition");
    if (forecast) byId("c13StoneLv").closest(".mgrid").after(forecast);
    const [plan, review] = phase.querySelectorAll("button");
    const note = phase.querySelector("p");
    let capital, capitalTime;
    if (!second) {
      // A clock typed during download can be later than the default
      // capture or move. Offer one correction at a time, in that order.
      capitalTime = document.createElement("div");
      capitalTime.className = "north-clock-tip";
      capitalTime.innerHTML = '<span></span><button type="button" data-capital-time></button>';
      capitalTime.querySelector("button").onclick = event => {
        const id = event.currentTarget.dataset.capitalTime;
        if (!capitalTime.hidden && tips[id]) applyTime(id);
      };
      phase.append(capitalTime);
      capital = document.createElement("p");
      capital.className = "north-capital-note";
      capital.setAttribute("role", "status");
      byId("captureTimeWrap").before(capital);
      nodes.push(capital);
    }
    const warnings = new Map();
    const tips = {};
    for (const id of fields) {
      const tip = document.createElement("div");
      tip.className = "north-clock-tip";
      tip.innerHTML = '<span></span><button type="button" data-time-for="' + id + '"></button>';
      byId(id).closest(".field").append(tip);
      tips[id] = tip;
      nodes.push(tip);
      tip.querySelector("button").onclick = () => applyTime(id, true);
    }
    function applyTime(id, focusField = false) {
      const field = byId(id);
      const issue = warnings.get(field);
      if (!issue) return;
      const [d, time] = stamp(issue.suggested).split("T");
      date(field).value = d;
      field.value = time;
      notify(field);
      if (focusField) field.focus({ preventScroll: true });
    }
    const dayMinutes = 24 * 60, resetMinute = 7 * 60;
    const resetAt = current =>
      Math.floor((current - resetMinute) / dayMinutes) * dayMinutes + resetMinute;
    function choose(offset) {
      const current = read(start);
      if (!Number.isFinite(current)) return;
      const value = stamp(resetAt(current) + offset * dayMinutes).slice(0, 10);
      if (reset.value === value) return;
      reset.value = value;
      notify(reset);
    }
    plan.onclick = () => choose(1);
    review.onclick = () => choose(0);
    function sync() {
      warnings.clear();
      const current = read(start);
      const morning = minute(reset.value, "07:00");
      const valid = Number.isFinite(current);
      const since = current - morning;
      const limit = second ? dayMinutes : 5 * 60;
      const regular = since >= -dayMinutes && since < 0;
      const checking = since >= 0 && since < limit;
      plan.disabled = !valid;
      review.disabled = !valid || current - resetAt(current) >= limit;
      plan.setAttribute("aria-pressed", String(regular));
      review.setAttribute("aria-pressed", String(checking));
      let text;
      if (!valid) text = "请填写完整的当前日期和时间。";
      else if (!Number.isFinite(morning)) text = "选择开荒进度或填写" + day + "日期。";
      else if (checking) text = short(morning) + " 已刷新，库存填领奖后数值，屯田和军屯只填剩余次数。";
      else if (regular) text = short(morning) + " 刷新，军演和职业补给请勿提前计入库存。";
      else if (second && since < -dayMinutes) text = "距离第三天刷新超过一天，请核对开服日期和当前进度。";
      else text = second ? "已到第四天，请核对第三天日期。" :
        "请核对第四天日期，只能在第四天 12:00 前规划。";
      if (!valid || !Number.isFinite(morning) || since >= limit || (!second && since < -dayMinutes))
        warnings.set(valid ? reset : start, { message: text });
      if (!second && valid && !regular && !checking && review.disabled)
        text += "如果今天是第三天，请点「第三天规划」。";
      if (note.textContent !== text) note.textContent = text;
      function check(id, enabled, min, max, suggested, message) {
        const field = byId(id), t = read(field);
        const invalid = enabled && !(t >= min && t < max);
        const tip = tips[id];
        tip.hidden = !invalid;
        if (!invalid) return;
        warnings.set(field, { message, suggested });
        tip.querySelector("span").textContent = message;
        tip.querySelector("button").textContent = "填入 " + short(suggested);
      }
      const store = byId(second ? "c13Career" : "career").value === "store";
      const planned = byId(second ? "c13Grain2" : "store3").value === "planned";
      // A past day-two harvest is deliberately ignored by the original
      // form. It must never be moved to the future and paid out again.
      const grain = second ? "c13Grain2Time" : "store3Time";
      const past = second && read(byId(grain)) < current;
      check(grain, store && planned && since < 0, current, morning,
        harvestTime(second, current, morning),
        past ? "时间已过，不补算五谷。尚未领取才需要修改。" :
          "请填" + day + " 07:00 前的五谷时间，已领取请选「已使用」。");
      if (!second) {
        const capture = byId("captured").value === "no";
        const reminder = capture
          ? "攻占时木、铁、石各得 " + window.northCapitalReward + " 万，之后各增产 1,000/小时。请勿提前计入库存和时产。"
          : "已攻占国都，库存填领奖后的余额，时产填当前数值。首占奖励和攻占增产不再重复计算。";
        if (capital.textContent !== reminder) capital.textContent = reminder;
        const at = read(byId("captureTime"));
        const earliest = capture && at > current ? at : current;
        check("captureTime", valid && capture, current, Infinity, current + 180,
          "预计攻占时间不能早于当前时间。");
        check("migrateTime", valid && byId("migrated").value === "no",
          earliest, Infinity, Math.max(earliest, current + 300),
          "预计迁城时间不能早于当前时间或攻占时间。");
        check("store4Time", store && byId("store4").value === "custom" && (regular || checking),
          Math.max(current, morning), morning + limit, Math.max(current, morning + 60),
          "请填第四天 07:00 至午前的时间，不能早于当前时间。");
        const id = (regular || checking) &&
          ["captureTime","migrateTime"].find(key => warnings.has(byId(key)));
        capitalTime.hidden = !id;
        if (id) {
          const issue = warnings.get(byId(id));
          const button = capitalTime.querySelector("button");
          button.dataset.capitalTime = id;
          capitalTime.querySelector("span").textContent = issue.message;
          button.textContent = (id === "captureTime" ? "预计攻占" : "预计迁城") +
            "改为 " + short(issue.suggested);
        }
      }
    }
    const watched = new Set([start.id, reset.id, ...fields, "c13Career", "c13Grain2",
      "career", "store3", "store4", "captured", "migrated"]);
    function changed(event) {
      const field = event.target;
      if (!watched.has(field.id)) return;
      // The chapter form refreshes its controls on input. Some date
      // pickers commit only change. Forward a missing input only if the
      // underlying controls are still on the other side of 07:00.
      if (event.type === "change" && (field === start || field === reset)) {
        const since = read(start) - minute(reset.value, "07:00");
        const reviewing = second ? byId("c13Grain2Fields").hidden : byId("farm3").disabled;
        if (Number.isFinite(since) && reviewing !== (since >= 0))
          field.dispatchEvent(new Event("input", { bubbles: true }));
      }
      sync();
    }
    listen(mount, "input", changed);
    listen(mount, "change", changed);
    listen(byId(second ? "c13NowBtn" : "nowBtn"), "click", sync);
    sync();
    return (card) => {
      for (const [field, issue] of warnings) {
        if (!card.contains(field)) continue;
        if (field.id === "c13Grain2Time" && read(field) < read(start)) continue;
        const d = date(field);
        return { field: d && !d.value ? d : field, message: issue.message };
      }
    };
  }
  function innerLandGuide(mount, listen, nodes, third) {
    const card = third ? mount.querySelector("#storePanel")?.closest(".in-card") :
      mount.querySelector("[data-chapter13-land]");
    if (!card) return;
    const keys = third ? ["land3", "land4"] : ["c13Current", "c13Land", "c13Morning"];
    const copy = third ? "沿用第三天地况" : "沿用当前地况";
    const invisible = third ? "[hidden],.dynamic:not(.show)" : "[hidden]";
    const groups = keys.map((key, index) => {
      const rows = Array.from("WIS", k =>
        [12,11,10,9].map(level => byId(key + k + level)));
      const grid = rows[0][0].parentElement;
      const note = document.createElement("div");
      note.className = "north-land-check";
      note.innerHTML = '<span role="status"></span>' + (index
        ? '<button type="button" class="secondary">' + copy + '</button>' : "");
      grid.after(note);
      nodes.push(note);
      return { rows, fields: rows.flat(), grid, note, button: note.querySelector("button") };
    });
    const current = groups[0];
    const values = group => group.fields.map(f => f.value);
    function refresh() {
      let issue;
      for (const group of groups) {
        const { rows, note, button } = group;
        const messages = [];
        const hidden = group.grid.closest(invisible);
        for (const [i, row] of rows.entries()) {
          const bad = row.find(f => f.validity.badInput ||
            !Number.isInteger(Number(f.value)) || Number(f.value) < 0);
          const total = row.reduce((n, f) => n + Number(f.value), 0);
          const target = !third && i === 2 ? 4 : 5;
          if (!bad && total === target) continue;
          const delta = total - target;
          const message = "木铁石"[i] + "地" + (bad ? "请填非负整数" :
            (delta > 0 ? "多 " : "缺 ") + Math.abs(delta) + " 块");
          messages.push(message);
          if (!hidden && !issue)
            issue = { field: bad || row.find(f => f.validity.rangeOverflow) ||
              row.find(f => delta > 0 ? Number(f.value) > 0 : !Number(f.value)) || row[0], message };
        }
        const state = note.firstChild;
        const text = messages.join("，") || (third ? "木 5 · 铁 5 · 石 5" : "木 5 · 铁 5 · 石 4");
        if (state.textContent !== text) state.textContent = text;
        note.classList.toggle("is-invalid", !!messages.length);
        if (button) {
          const action = group.undo ? "撤销沿用" : copy;
          button.hidden = third && !group.undo && !!current.grid.closest(invisible);
          if (button.textContent !== action) button.textContent = action;
          button.disabled = !group.undo && (current.note.classList.contains("is-invalid") ||
            values(current).every((value, i) => value === group.fields[i].value));
        }
      }
      return issue;
    }
    for (const group of groups.slice(1)) {
      group.button.onclick = () => {
        const next = group.undo || values(current);
        const prior = group.undo ? null : values(group);
        const fields = group.fields.filter((f, i) => {
          if (f.value === next[i]) return false;
          f.value = next[i];
          return true;
        });
        for (const f of fields)
          for (const event of ["input", "change"]) f.dispatchEvent(new Event(event, { bubbles: true }));
        group.undo = prior;
        refresh();
      };
    }
    function changed(event) {
      const group = groups.find(g => g.grid.contains(event.target));
      if (!group) return;
      group.undo = null;
      refresh();
    }
    if (third) {
      const observer = new MutationObserver(refresh);
      for (const id of ["storePanel", "land3Details"])
        observer.observe(byId(id), { attributes: true, attributeFilter: ["class"] });
      nodes.push({ remove: () => observer.disconnect() });
    }
    listen(card, "input", changed);
    listen(card, "change", changed);
    refresh();
    return scope => scope.contains(card) ? refresh() : null;
  }
  // Use the selected route's verified ledger, never its comparison wealth.
  // Carry only numbers that have the same meaning in both chapter forms.
  const carryStages = ["", "chapter1112", "chapter13", "chapter1415", "chapter1617"];
  window.northCarryCard = (panel, result, route, reset, label, career, receipts) => {
    const { day } = result, target = carryStages[day + 1];
    if (!target || ![1, 2, 3].includes(day) || result.partial || result.unconfirmed || route.completeReview ||
        !route.ledgerVerified || !Number.isFinite(route.chapterAt)) return;
    const { asOf, stock, finalProduction } = route.economy;
    const valid = row => Array.isArray(row) && row.length === 3 &&
      row.every(v => Number.isFinite(v) && v >= -0.00001);
    // A late forecast or an early pass may not belong to the next form's
    // planning day. Do not shift the clock or guess intermediate rewards.
    if (!valid(stock) || !valid(finalProduction) || !Number.isSafeInteger(reset) ||
        !Number.isSafeInteger(asOf) || asOf < route.chapterAt || asOf < reset ||
        asOf >= reset + 86400000 || asOf % 60000 || (reset + 28800000) % 86400000 !== 7 * 3600000 ||
        reset < 0 || reset > 253402128000000 ||
        !finalProduction.every(v => v > 0)) return;
    const stamp = t => new Date(t + 28800000).toISOString().slice(0, 16);
    const [date, time] = stamp(asOf).split("T");
    const nextReset = stamp(reset + 86400000).slice(0, 10);
    const units = row => row.map(v => String(Number((v / 10000).toFixed(4))));
    const data = {
      target, date, time, nextReset, label, career,
      stock: units(stock), prod: units(finalProduction),
    };
    // Only transfer unreceived grants in the same game day. The balance
    // and any grant at the exact finish minute already belong to this plan.
    if (day === 1 && Array.isArray(receipts)) {
      data.pending = receipts.filter(e => e.t > asOf && e.t < reset + 86400000 &&
        (e.flexible > 0 || e.fixed.some(Boolean))).map(e => [
          stamp(e.t).slice(11), ...[e.flexible, ...e.fixed].map(v => v ? String(v) : "")
        ]);
    }
    const { unused, expeditionRemaining = 0 } = route.economy;
    if (unused) {
      data.balance = {
        blue: unused.蓝箱 ?? 0, purple: unused.紫箱 ?? 0, farms: unused.屯田 ?? 0,
        expedition: expeditionRemaining,
        estimated: day === 2 && route.timeline?.some(e => e.expeditionGrant),
      };
    }
    const bar = document.createElement("div");
    bar.className = "north-carry";
    const text = document.createElement("span");
    text.textContent = date.slice(5).replace("-", "/") + " " + time + " · 期末库存和时产";
    const action = document.createElement("button");
    action.type = "button";
    action.dataset.carry = target;
    action.textContent = "核对并带入" + stages[target][1] + " ›";
    action.onclick = ev => {
      ev.stopPropagation();
      if (action.disabled || !panel.contains(action)) return;
      panel.dispatchEvent(new CustomEvent("north:carry", { bubbles: true, detail: data }));
    };
    bar.append(text, action);
    panel.append(bar);
  };

  // Future income is an optional schedule, never a stock adjustment.
  // Preserve every existing chapter 13 row, including incomplete edits.
  function offerReceipts(dialog, pending, mount, available) {
    if (!pending?.length) return;
    const box = document.createElement("section");
    box.className = "north-carry-supplies";
    const fields = ["Time","Flexible","W","I","S","TimeRows"].map(k => byId("seasonalCurrent" + k));
    const before = fields.map(el => el?.value);
    const busy = fields.some(el => !el || !available(el) || !mount.contains(el)) ||
      (before[0] && before[0] !== "07:00") || before.slice(1,5).some(v => v && v !== "0") ||
      (before[5] && before[5] !== "[]");
    const message = document.createElement("p");
    const list = document.createElement("ul");
    for (const [clock,...amounts] of pending) {
      const item = document.createElement("li");
      item.textContent = clock + "　" + amounts.map((v,i) =>
        v && ["自选","木","铁","石"][i] + v + " 万").filter(Boolean).join("、");
      list.append(item);
    }
    const toggle = document.createElement("input");
    toggle.type = "checkbox";
    toggle.dataset.carryReceipts = "";
    if (!busy) {
      const label = document.createElement("label");
      label.className = "north-claimed11";
      label.append(toggle, "同时带入 " + pending.length + " 笔待到账资源");
      box.append(label);
    }
    message.textContent = busy
      ? "第 13 章已有安排或当前不可编辑。请单独核对待到账资源。"
      : "按原时间到账，不计入起始库存。" +
        (pending.some(([clock]) => clock < "07:00") ? "凌晨的补给在 07:00 刷新前到账。" : "");
    box.append(list, message);
    dialog.querySelector(".north-carry-note").before(box);
    if (busy) return;
    const values = [...pending[0], JSON.stringify(pending.slice(1))];
    return {
      toggle, before, fields: fields.map((el,i) => [el,values[i]])
    };
  }

  // Never turn unopened boxes into inventory. Each destination uses a
  // distinct field for existing supplies, separate from future resets.
  function offerSupplies(dialog, target, balance) {
    if (!balance) return;
    const { blue, purple, farms, expedition, estimated } = balance;
    const ids = {
      chapter13: ["c13HalfBoxes", "c13OneBoxes"],
      chapter1415: ["halfBoxes", "oneBoxes", "farm3"],
      chapter1617: ["initialBlue", "initialPurple", "initialFarms"],
    }[target];
    const note = dialog.querySelector(".north-carry-note");
    const fields = ids.map((id, i) => [byId(id), [blue, purple, farms][i]]);
    if (fields.some(([el, n]) => !el || !Number.isSafeInteger(n) || n < 0 ||
        n > Number(el.max || 10000)) || !Number.isSafeInteger(expedition) ||
        expedition < 0 || expedition > blue) {
      note.textContent += " 补给数量无法核对，请手动填写。";
      return;
    }
    const changes = fields.flatMap(([el, n], i) => {
      if (el.value !== "" && Number(el.value) === n) return [];
      const unit = i === 2 ? "次" : "个";
      const name = ["蓝箱", "紫箱（1万）", "普通屯田"][i];
      const line = document.createElement("li");
      const title = document.createElement("span");
      title.textContent = name;
      const value = document.createElement("strong");
      value.textContent = (el.value || "空") + " → " + n + " " + unit;
      line.append(title, value);
      return [line];
    });
    const tips = [];
    // c13Farm3 is tomorrow's total. It cannot accept just the remaining
    // day-two count without the player's estimate for tomorrow.
    if (target === "chapter13" && farms)
      tips.push("次日还剩 " + farms + " 次屯田。请把结转次数计入第三天可用总数。");
    if (estimated && expedition)
      tips.push("剩余蓝箱中有 " + expedition + " 个来自预计远征奖励，请按实领数量核对。");
    else if (estimated)
      tips.push("这条路线已用完预计的远征蓝箱，请核对实际到账情况。");
    if (!changes.length && !tips.length) return;
    const box = document.createElement("section");
    box.className = "north-carry-supplies";
    dialog.querySelector('[role="status"]').before(box);
    let toggle;
    if (changes.length) {
      const label = document.createElement("label");
      label.className = "north-claimed11";
      toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.dataset.carrySupplies = "";
      label.append(toggle, "同时按账本替换以下补给");
      const list = document.createElement("ul");
      list.append(...changes);
      box.append(label, list);
    }
    for (const tip of tips) {
      const warning = document.createElement("p");
      warning.textContent = tip;
      box.append(warning);
    }
    if (toggle) return {
      toggle,
      fields: fields.map(([el, n]) => [el, String(n)]),
      before: fields.map(([el]) => el.value),
    };
  }

  // Each chapter owns its own job, charges and resource choices. A change
  // from storekeeper can remove mixed choices from the live select, so
  // obtain the replacement before dispatching any input or change event.
  function offerCareer(dialog, target, career) {
    if (!career || target === "chapter1617") return;
    const second = target === "chapter13";
    const job = byId(second ? "c13Career" : "career");
    const next = [...job.options].find(o => o.value === career);
    if (!next || next.disabled || job.value === career) return;
    const previous = job.selectedOptions[0].textContent;
    const box = document.createElement("section");
    box.className = "north-carry-supplies north-carry-career";
    box.innerHTML = '<label class="north-claimed11"><input type="checkbox" data-carry-career></label><p></p>';
    const toggle = box.querySelector("input");
    toggle.parentElement.append("沿用上阶段职业　" + previous + " → " + next.textContent);
    const controls = [job], replacements = [];
    const details = [];
    for (const day of second ? [3] : [3, 4]) {
      const count = byId((second ? "c13MilFarm" : "milFarm") + day);
      const mode = byId((second ? "c13MilType" : "milType") + day);
      controls.push(count, mode);
      const auto = day === (second ? 3 : 4) && !count.dataset.manual;
      const amount = auto ? (career === "store" ? "2" : "1") : count.value;
      const title = "第" + (day === 3 ? "三" : "四") + "天军屯";
      if (auto && amount !== count.value)
        details.push(title + "默认 " + count.value + " → " + amount + " 次");
      else if (!auto && count.value !== "")
        details.push(title + "保留 " + amount + " 次");
      if (career === "store" || /^[012]$/.test(mode.value)) continue;
      const row = document.createElement("label");
      row.hidden = true;
      const choice = document.createElement("select");
      choice.dataset.carryArmy = day;
      choice.add(new Option("请选择", ""));
      for (const o of mode.options)
        if (/^[012]$/.test(o.value)) choice.add(new Option(o.textContent, o.value));
      row.append(title + "原选「" + mode.selectedOptions[0].textContent + "」，请改选", choice);
      box.append(row);
      replacements.push({mode, choice});
    }
    if (career === "store" || job.value === "store")
      details.push(career === "store" ? "请核对五谷丰登时间和地况" : "不再计算五谷丰登");
    box.querySelector("p").textContent = details.length
      ? "勾选后，" + details.join("，") + "。" : "不勾选则保留本页职业。";
    dialog.querySelector('[role="status"]').before(box);
    const original = controls.map(el => ({
      el, value: el.value, manual: el.dataset.manual, disabled: el.disabled,
    }));
    return {
      toggle,
      update() {
        for (const { choice } of replacements) choice.parentElement.hidden = !toggle.checked;
        return toggle.checked && replacements.some(({ choice }) => !choice.value);
      },
      changed: () => next.disabled || !job.contains(next) || original.some(
        ({el, value, manual, disabled}) => !el.isConnected || el.value !== value ||
          el.dataset.manual !== manual || el.disabled !== disabled),
      entries: () => [[job, career], ...replacements.map(({mode, choice}) => [mode, choice.value])],
      summary: () => toggle.checked ? "职业已改为" + next.textContent + "。" : "职业仍为" + previous + "。",
    };
  }

  // A blank inventory is not evidence of a new page. A player may have
  // saved just the city or harvest times. On read failure keep their times.
  function unusedChapter(session, target) {
    try {
      const saved = JSON.parse((window.northTemporary || localStorage).getItem("sanmou:web:sessions:v1"));
      const pages = saved.schema === 1 && saved.sessions.find(s => s.id === session)?.pages;
      return !!pages && typeof pages === "object" && !Array.isArray(pages) && !(target in pages);
    } catch { return false; }
  }

  function offerTimes(dialog, mount, data, career, fresh) {
    const second = data.target === "chapter13";
    const current = minute(data.date, data.time);
    const morning = minute(data.nextReset, "07:00");
    const watched = new Map();
    function watch(el) {
      watched.set(el, el.value);
      return el.value;
    }
    const job = watch(byId(second ? "c13Career" : "career"));
    const city = [], grain = [];
    function add(list, name, id, at) {
      const date = mount.querySelector('[data-date-for="' + id + '"]');
      const clock = byId(id);
      const old = minute(watch(date), watch(clock));
      const [d, t] = stamp(at).split("T");
      const from = Number.isFinite(old) ? stamp(old).replace("T", " ") : "未填写";
      list.push({ name, old, at, from, to: d + " " + t, entries: [[date, d], [clock, t]] });
    }
    if (!second) {
      if (watch(byId("captured")) === "no") add(city, "攻占", "captureTime", current + 180);
      if (watch(byId("migrated")) === "no") add(city, "迁城", "migrateTime", current + 300);
    }
    if (watch(byId(second ? "c13Grain2" : "store3")) === "planned")
      add(grain, second ? "第二天五谷" : "第三天五谷", second ? "c13Grain2Time" : "store3Time",
        harvestTime(second, current, morning));
    if (!second && watch(byId("store4")) === "custom")
      add(grain, "第四天五谷", "store4Time", morning + 60);
    if (!city.length && !grain.length) return;
    const status = dialog.querySelector('[role="status"]');
    const section = () => {
      const box = document.createElement("section");
      box.className = "north-carry-supplies";
      status.before(box);
      return box;
    };
    let toggle;
    if (city.some(x => x.at !== x.old)) {
      const box = section();
      box.innerHTML = '<label class="north-claimed11"><input type="checkbox" data-carry-city></label><p></p>';
      toggle = box.querySelector("input");
      toggle.parentElement.append("带入后 " + city.map(x =>
        (x.at - current) / 60 + " 小时" + x.name).join("，"));
      toggle.checked = fresh;
      box.querySelector("p").textContent = city.map(x => x.name + "　" + x.to).join("\n") +
        "\n不勾选则保留原时间\n" + city.map(x => x.name + "　" + x.from).join("\n");
    }
    // Never reschedule an existing harvest. A past one can already be
    // included in the stock. At 06:59 there is no later pre-reset minute.
    const store = () => (career?.toggle.checked ? data.career : job) === "store";
    const estimate = x => fresh && x.at > current;
    const harvest = grain.length ? section() : null;
    if (harvest) {
      const text = document.createElement("p");
      text.textContent = grain.map(x => x.name + "　" + (estimate(x) ? "预计 " + x.to :
        fresh ? "刷新前请核对是否已用" : "保留 " + x.from +
          (x.old < current && second ? "（已过，不补算）" : ""))).join("\n") +
          "\n若已领取，请在表单选「已使用」。";
      harvest.append(text);
    }
    return {
      update() { if (harvest) harvest.hidden = !store(); },
      changed: () => [...watched].some(([el, value]) => !mount.contains(el) || el.value !== value),
      entries: () => [
        ...(toggle?.checked ? city : []),
        ...(store() ? grain.filter(estimate) : []),
      ].flatMap(x => x.entries),
    };
  }

  function receiveLedger(data, mount, submit, signal, save, session) {
    const { target, date, time, nextReset, label, stock, prod } = data;
    const second = target === "chapter13", fourth = target === "chapter1617";
    const clock = second ? "c13StartTime" : fourth ? "sClock" : "startTime";
    const schedule = fourth
      ? [[byId("sDay"), date === nextReset ? "5" : "4"]]
      : [[byId(second ? "c13Day3Date" : "day4Date"), nextReset],
         [mount.querySelector('[data-date-for="' + clock + '"]'), date]];
    schedule.push([byId(clock), time]);
    const resources = [];
    for (const [i, suffix] of [..."WIS"].entries()) {
      resources.push([byId((second ? "c13Stock" : "stock") + suffix), stock[i]]);
      resources.push([byId((second ? "c13Prod" : "prod") + suffix), prod[i]]);
    }
    const fields = [...schedule, ...resources];
    if (fields.some(([el]) => !el || !mount.contains(el))) return;
    const initial = fields.map(([el]) => el.value);
    const movingDay = fourth && byId("sDay").value !== schedule[0][1];
    // A fourth-day review disables the third-day controls. A verified
    // chapter 13 ledger always returns to the day before that reset.
    // Keep the two farm4 balances separate via the normal time change.
    const backToThird = target === "chapter1415" &&
      byId("farm4").dataset.farmMode === "remaining" &&
      (date < nextReset || (date === nextReset && time < "07:00"));
    // The destination may be showing a later reset than this ledger.
    // Applying the incoming schedule reopens today's receipt controls.
    // Only permit fields disabled by that reset, never unrelated locks.
    const backToSecond = second && (date < nextReset || (date === nextReset && time < "07:00"));
    const available = el => !el.disabled ||
      (backToSecond && el.hasAttribute("data-disabled-by-reset")) || (backToThird &&
      byId("farm4").dataset.farmMode === "remaining" &&
      (el.id === "farm3" || (el.id === "milType3" && Number(byId("milFarm3").value) > 0)));
    const existing = resources.some(([el]) => el.value !== "") || movingDay;
    // Changing the day in chapter 16 normally clears today's military count.
    // Don't let this shortcut remove a manual setting as a side effect.
    const blocked = () => {
      if (fourth && byId("sChapter").value !== "16")
        return "当前已选第 17 章。请核对章节，不能直接带入第 16 章的起始库存。";
      if (movingDay && Number(byId("currentArmyCount").value))
        return "切换开服日会清空当天军屯次数。请先在表单中核对日期和军屯，再重新带入。";
      return "";
    };
    const dialog = document.createElement("dialog");
    dialog.className = "north-transfer north-carry-preview";
    dialog.setAttribute("aria-labelledby", "northCarryTitle");
    dialog.innerHTML =
      '<h2 id="northCarryTitle" tabindex="-1" autofocus>核对上阶段结余</h2><p></p>' +
      '<table><thead><tr><th>资源</th><th>库存（万）</th><th>时产（万）</th></tr></thead><tbody></tbody></table>' +
      '<p class="north-carry-note"></p><label class="north-claimed11"><input type="checkbox">替换本页时间、库存和时产</label>' +
      '<p role="status"></p><footer><button type="button">取消</button>' +
      '<button type="button" class="north-next">确认填入</button></footer>';
    dialog.querySelector("p").textContent = label + " · 北京时间" +
      (fourth ? " · 第" + schedule[0][1] + "天" : "") + "\n" + date + " " + time;
    const table = dialog.querySelector("tbody");
    stock.forEach((v, i) => {
      const row = table.insertRow();
      row.insertCell().textContent = "木铁石"[i];
      [v, prod[i]].forEach((value, col) => {
        const cell = row.insertCell();
        cell.textContent = value;
        const old = resources[2 * i + col][0].value;
        if (old !== "" && old !== value) {
          const before = document.createElement("small");
          before.textContent = "原 " + old;
          cell.append(before);
        }
      });
    });
    const note = dialog.querySelector(".north-carry-note");
    note.textContent = "库存不含未开箱和剩余屯田。" +
      (fourth ? "请核对开服日、章节和建筑等级。本页军屯和五谷丰登单独设置。" :
        "下次刷新 " + nextReset.slice(5).replace("-", "/") + " 07:00，请核对职业和任务。");
    const status = dialog.querySelector('[role="status"]');
    const fresh = !fourth && !existing && unusedChapter(session, target);
    if (backToThird && !fresh) note.textContent += " 确认后回到第三天，第四天的复查余量会单独保留。";
    const [cancel, apply] = dialog.querySelectorAll("footer button");
    const allow = dialog.querySelector("input");
    allow.parentElement.hidden = !existing;
    const mismatch = blocked();
    const career = !mismatch && offerCareer(dialog, target, data.career);
    const times = !fourth ? offerTimes(dialog, mount, data, career, fresh) : null;
    const supplies = !mismatch && offerSupplies(dialog, target, data.balance);
    const receipts = second && offerReceipts(dialog, data.pending, mount, available);
    if (mismatch) {
      allow.parentElement.hidden = true;
      status.textContent = mismatch;
    } else if (existing) status.textContent = "本页已有设置，确认替换后需要重新规划。";
    const update = () => {
      times?.update();
      const incomplete = career && career.update();
      apply.textContent = incomplete ? "请选军屯资源" : "确认填入";
      apply.disabled = !!mismatch || (existing && !allow.checked) || !!incomplete;
    };
    dialog.addEventListener("change", update);
    update();
    const close = () => dialog.close();
    cancel.onclick = close;
    signal.addEventListener("abort", close);
    dialog.onclose = () => {
      signal.removeEventListener("abort", close);
      dialog.remove();
    };
    apply.onclick = () => {
      if (apply.disabled || signal.aborted || mismatch || (existing && !allow.checked)) return;
      const useSupplies = supplies?.toggle?.checked;
      const useReceipts = receipts?.toggle?.checked;
      const optional = [useSupplies && supplies, useReceipts && receipts].filter(Boolean);
      const entries = fields.concat(...optional.map(group => group.fields));
      const original = initial.concat(...optional.map(group => group.before));
      const extras = [...(career && career.toggle.checked ? career.entries() : []), ...(times?.entries() || [])];
      if (submit.disabled || blocked() || (career && (career.changed() || career.update())) ||
          times?.changed() ||
          entries.some(([el], i) => el.value !== original[i]) ||
          entries.concat(extras).some(([el]) => !mount.contains(el) || !available(el))) {
        status.textContent = "当前表单已变化，未填入。请返回上阶段重新核对。";
        apply.disabled = true;
        return;
      }
      const changes = entries.concat(extras).filter(([el, value]) => el.value !== value);
      for (const [el, value] of changes) el.value = value;
      for (const [el] of changes) {
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }
      close();
      const report = document.createElement("p");
      report.className = "field-note";
      report.setAttribute("role", "status");
      report.textContent = save?.() === false
        ? "已填入，未能保存。请在会话中检查保存状态。"
        : "已带入" + label + "的预计结余。" + (career ? career.summary() : "") +
          (useReceipts ? "已带入待到账资源，请核对时间。" : "") +
          (useSupplies ? "已按账本替换补给。" : supplies ? "仍用本页原补给，请核对箱子和屯田。" : "") +
          (target === "chapter1415" && prod.some(v => Number(v) < 3)
            ? "有时产不足 3 万，请核对第 14 章产量任务是否已领奖。"
            : supplies && !useSupplies ? "" : "请按实领数量核对。");
      mount.querySelector(".in-card .card-head").after(report);
    };
    document.body.append(dialog);
    dialog.showModal();
    // Older WebViews focus a button even with autofocus on the title.
    dialog.scrollTop = 0;
  }

  function addSimulationReader(head, second, submit, signal, save) {
    // 83 also marks 84. The barracks control advances through 85 and 86.
    // Use the form controls so higher levels and manual undo are preserved.
    const chapter11 = [82, 83, 85, 86, 87, 88, 89, 90, 91];
    const claimed = id => byId("claim" + id).checked;
    function completeChapter11() {
      for (const id of chapter11)
        if (!claimed(id)) byId("claim" + (id === 85 ? 86 : id)).click();
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "north-read";
    button.textContent = "从推演填入";
    head.append(button);
    const status = document.createElement("p");
    status.className = "field-note";
    status.setAttribute("role", "status");
    status.hidden = true;
    head.after(status);
    const report = (message) => {
      status.hidden = false;
      status.textContent = message;
    };
    const unreadable = "无法读取推演，请先在落地推演中检查方案。";
    function open(preferred) {
      if (submit.disabled) return report("请先停止规划或等计算结束。");
      let sessions;
      try { sessions = simulationLibrary(); }
      catch { return report(unreadable); }
      if (!sessions.length) return report("还没有保存的推演，请先在工具箱打开「落地推演」。");
      if (preferred && !sessions.some((s) => s.id === preferred))
        return report("找不到刚才的推演，请检查会话后再试。");
      status.hidden = true;
      const clock = byId(second ? "c13StartTime" : "start");
      const date = document.querySelector('[data-date-for="' + clock.id + '"]');
      const reset = byId(second ? "c13Day3Date" : "morningDate");
      const dialog = document.createElement("dialog");
      dialog.className = "north-transfer";
      dialog.setAttribute("aria-labelledby", "northTransferTitle");
      dialog.innerHTML =
        '<h2 id="northTransferTitle">核对落地推演</h2>' +
        '<label>推演会话<select aria-label="推演会话"></select></label>' +
        '<p role="status"></p>' +
        '<label>开服首日<input type="date" required></label>' +
        '<div aria-live="polite"></div><section></section>' +
        '<label class="north-claimed11" hidden><input type="checkbox">' +
        '我已领完第 11 章奖励</label>' +
        '<p aria-live="polite"></p>' +
        '<footer><button type="button" autofocus>取消</button>' +
        '<button type="button" class="north-next">确认填入</button></footer>';
      const source = dialog.querySelector("select");
      source.parentElement.hidden = sessions.length < 2;
      sessions.forEach((s, i) => {
        const option = document.createElement("option");
        option.value = s.id;
        option.textContent = (i + 1) + " · " + s.name;
        source.append(option);
      });
      if (preferred) source.value = preferred;
      const start = dialog.querySelector('input[type="date"]');
      const complete = dialog.querySelector(".north-claimed11 input");
      const note = dialog.querySelector("p:last-of-type");
      const apply = dialog.querySelector(".north-next");
      const info = dialog.querySelector('[role="status"]');
      const schedule = dialog.querySelector("div");
      const summary = dialog.querySelector("section");
      const dates = launchDates();
      let selected, preview, edited = false;
      function explain() {
        if (complete.parentElement.hidden || !complete.checked) {
          note.textContent = "保留库存、产量和任务进度。请按实际情况重新规划。";
          return;
        }
        note.textContent = "补齐第 11 章任务和领奖记录。时产请包含内城两块 6 级地。" +
          (preview.day === 1 && preview.clock >= "07:00"
            ? "前 4 块外城地也计入时产，只规划后 5 块。"
            : "次日 07:00 前仍规划 9 块新增地。");
      }
      complete.onchange = explain;
      function refresh() {
        if (!preview) return;
        const at = shiftDate(start.value, preview.day);
        const next = shiftDate(start.value, second ? 2 : 1);
        apply.disabled = !at || !next || !start.validity.valid;
        const origin = edited ? "手动指定" : dates.has(simulationId(selected)) ? "沿用上次确认" : "按表单日期推算";
        schedule.textContent = apply.disabled ? "请核对开服日期。" :
          "开服日　　" + origin + "\n当前时间　" + at + " " + preview.clock + "\n" +
          (second ? "第三天" : "第二天") + "　　 " + next;
      }
      function selectSession() {
        selected = sessions.find((s) => s.id === source.value);
        let result;
        try { result = simulation(second, selected); }
        catch { result = { error: unreadable }; }
        preview = result.error ? null : result;
        apply.disabled = true;
        start.parentElement.hidden = schedule.hidden = summary.hidden = note.hidden = !preview;
        complete.checked = false;
        complete.parentElement.hidden = second || preview?.chapter !== 12 || chapter11.every(claimed);
        explain();
        if (!preview) {
          info.textContent = result.error;
          return;
        }
        info.textContent = "「" + preview.name + "」 · 第 " + preview.chapter +
          " 章 · 第 " + (preview.day + 1) + " 天";
        summary.textContent = preview.description;
        if (!edited) start.value = dates.get(simulationId(selected)) || shiftDate(date.value, -preview.day);
        refresh();
      }
      source.onchange = selectSession;
      start.oninput = start.onchange = () => { edited = true; refresh(); };
      selectSession();
      if (!preview && sessions.length === 1) return report(info.textContent);
      const close = () => dialog.close();
      dialog.querySelector("button").onclick = close;
      apply.onclick = () => {
        refresh();
        if (apply.disabled || submit.disabled || !dialog.open || signal.aborted) return;
        // A different tab may have edited this exact plan while the dialog
        // was open. Never substitute another tab's active session.
        const signature = (s) => {
          const { plan, cursorTime, ruleVersion } = s.pages["opening-simulator"].state;
          return JSON.stringify([s.name, plan, cursorTime, ruleVersion]);
        };
        const id = simulationId(selected);
        let library;
        try { library = simulationLibrary(); }
        catch { close(); return report(unreadable); }
        const fresh = library.find(s => simulationId(s) === id);
        if (!fresh || signature(fresh) !== signature(selected)) {
          close();
          return report("这份推演已更新或删除，未填入参数。请重新选择并核对。");
        }
        const latest = launchDates();
        if (latest.get(id) !== dates.get(id) && latest.get(id) !== start.value) {
          close();
          return report("开服日已在其他页面更改，未填入参数。请重新核对。");
        }
        const { name, day, clock: time, lands } = preview;
        // Set the whole batch before dispatching changes. The day-one clock
        // derives its next reset automatically until the date is edited.
        const values = [[reset, shiftDate(start.value, second ? 2 : 1)],
          [date, shiftDate(start.value, day)], [clock, time],
          ...Object.entries(lands).map(([id, v]) => [byId(id), String(v)])];
        const changes = values.filter(([input, value]) => input.value !== value);
        if (!second && !changes.some(([input]) => input === reset) &&
            changes.some(([input]) => input === date || input === clock))
          changes.unshift(values[0]);
        for (const [input, value] of changes) input.value = value;
        for (const [input] of changes) {
          input.dispatchEvent(new Event("input", { bubbles: true }));
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }
        const markDone = !complete.parentElement.hidden && complete.checked;
        if (markDone) completeChapter11();
        close();
        if ((changes.length || markDone) && save?.() === false)
          return report("本页已填入，保存失败。请查看会话状态。");
        report(!rememberLaunch(latest, library, id, start.value)
          ? "已填入，未能记住开服日。下次带入时请重新核对日期。"
          : markDone ? "已标记第 11 章全部领奖，请核对当前库存和产量。"
          : "已核对「" + name + "」推演。请确认库存、产量和任务进度。");
      };
      signal.addEventListener("abort", close);
      dialog.onclose = () => {
        signal.removeEventListener("abort", close);
        dialog.remove();
      };
      document.body.append(dialog);
      dialog.showModal();
    }
    button.onclick = () => open();
    return open;
  }
  // This function is also inlined after the small slow-network draft.
  // Both grids use interleaved stock / hourly output, ordered wood, iron, stone.
  function resourceFill(grid, firstDay) {
    if (!grid || grid.nextElementSibling?.classList.contains("north-fill")) return;
    const inputs = Array.from(grid.querySelectorAll("input"));
    if (inputs.length !== 6) return;
    const bar = document.createElement("div");
    bar.className = "north-fill";
    grid.after(bar);
    const cleanups = [];
    const update = ["库存", "时产"].map((kind, column) => {
      const fields = inputs.filter((_, i) => i % 2 === column);
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.fill = column ? "production" : "stock";
      bar.append(button);
      let undo, displayed;
      function offer() {
        const active = fields.filter(el => !el.disabled && !el.readOnly);
        if (active.some(el => el.validity.badInput)) return;
        const filled = active.filter(el => el.value !== "");
        const blanks = active.filter(el => el.value === "");
        if (!blanks.length || !filled.length) return;
        const value = filled[0].value.trim();
        const min = column && !firstDay ? 0.01 : 0;
        if (!/^(?:\d+\.?\d*|\.\d+)$/.test(value) || !Number.isFinite(+value) || +value < min ||
            filled.some(el => +el.value !== +value || !el.value.trim())) return;
        return { blanks, value: value.replace(/\.$/, "") };
      }
      function render() {
        const action = undo || offer();
        displayed = action?.value;
        button.hidden = !action;
        if (action) {
          button.textContent = undo ? "撤销补齐" + kind :
            "补齐" + kind + " · " + action.value + " 万";
          button.classList.toggle("undo", !!undo);
        }
        bar.hidden = !bar.querySelector("button:not([hidden])");
      }
      // An edit after filling always wins, even when the field is
      // changed back to its previous value by a saved session.
      function edited() {
        undo = null;
        render();
      }
      for (const field of fields) {
        field.addEventListener("input", edited);
        field.addEventListener("change", edited);
        cleanups.push(() => {
          field.removeEventListener("input", edited);
          field.removeEventListener("change", edited);
        });
      }
      button.onclick = () => {
        const reverse = !!undo;
        const action = undo || offer();
        if (!action || action.value !== displayed)
          return edited();
        const changed = [];
        for (const field of action.blanks) {
          if (field.disabled || field.readOnly || field.validity.badInput ||
              field.value !== (reverse ? action.value : "")) continue;
          field.value = reverse ? "" : action.value;
          changed.push(field);
          for (const type of ["input", "change"])
            field.dispatchEvent(new Event(type, { bubbles: true }));
        }
        undo = !reverse && changed.length ? {value: action.value, blanks: changed} : null;
        render();
      };
      return render;
    });
    update.forEach(render => render());
    return () => {
      cleanups.forEach(fn => fn());
      bar.remove();
    };
  }

  let dispose = () => {};
  let first = true;
  window.northGuide = (id, session, save, transfer) => {
    window.northGuide.activeSession = session;
    dispose();
    for (const link of tools.querySelectorAll("[data-stage]")) {
      if (link.dataset.stage === id) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    const mount = byId("toolMount"),
      shell = mount.parentElement;
    // Older WeChat WebViews ignore the :has(.date-clock) grid rule.
    for (const clock of mount.querySelectorAll(".field > .date-clock"))
      clock.parentElement.classList.add("north-clock");
    // Give long resource choices their own row even on WebViews without :has.
    for (const field of mount.querySelectorAll(
      "#militaryMode,#c13MilType3,#armyCombo,#currentArmyCombo,#store4,#captured",
    )) {
      const cell = field.closest(".mini");
      if (!cell) continue;
      cell.parentElement.classList.add("north-pair");
      if (field.id !== "captured") cell.classList.add("north-wide");
      if (field.id === "captured" || field.id === "armyCombo")
        cell.parentElement.lastElementChild.classList.add("north-wide");
      if (field.id === "store4") cell.parentElement.firstElementChild.classList.add("north-wide");
    }
    for (const field of mount.querySelectorAll(".mil-table select"))
      field.closest(".field").classList.add("north-military");
    const initialMount = first;
    if (first) sessionViewport();
    if (first && document.body.classList.contains("sessions-open"))
      byId("sessionClose").click();
    first = false;
    const controller = new AbortController(),
      { signal } = controller;
    backup.onclick = transfer && window.northChapterBackup ? () => {
      tools.close();
      window.northChapterBackup({ id, transfer, mount, signal, title: stages[id][0] });
    } : null;
    // Old WebViews accept the options object but ignore its signal. Explicitly
    // detach handlers on elements that survive switching between chapters.
    function listen(target, event, handler) {
      target.addEventListener(event, handler);
      signal.addEventListener("abort", () =>
        target.removeEventListener?.(event, handler),
      );
    }
    if (id.startsWith("chapter")) {
      const clearFill = resourceFill(mount.querySelector(".res-mini"), id === "chapter1112");
      if (clearFill) signal.addEventListener("abort", clearFill);
    }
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
      ? '<a class="north-next" data-stage="' + next + '" href="./opening.html?tool=' +
        next +
        '">下一阶段 · ' +
        stages[next][1] +
        "　›</a>"
      : '<a class="north-next" href="./#guide">返回阶段选择　›</a>';
    const banner = make(
      "header",
      "north-banner",
      "<div>三国 · 谋定天下　 —　 S19 决水下邳</div><h1>" +
        title +
        "</h1><p>" +
        subtitle +
        "　·　" +
        detail.replace(/ · (.+)$/, '<span class="north-topics"><span> · </span>$1</span>') +
        "</p>",
    );
    const warnStorage = () => {
      if (banner.querySelector(".north-temporary")) return;
      const warning = document.createElement("strong");
      warning.className = "north-temporary";
      warning.setAttribute("role", "status");
      warning.textContent = window.northTemporary
        ? "进度仅在本页暂存，可用工具箱切换。刷新或离开前请截图保存。"
        : "浏览器无法保存进度。仍可计算，离开前请截图保存结果。";
      banner.append(warning);
    };
    let blocked = false;
    try {
      localStorage.getItem("sanmou:web:tool:v1");
    } catch {
      blocked = true;
      warnStorage();
    }
    // Saving a rescue copy uses the same storage that the browser blocked.
    document.documentElement.classList.toggle("north-storage-blocked", blocked);
    updates?.mount(id, banner, save);
    if (id === "chapter1112" && byId("firstFarmOptions")) {
      // The level and the receipt are independent. The barracks checkbox
      // also has an intermediate (Lv.7 only) state on touch screens.
      const receipts = document.createElement("p");
      receipts.className = "north-morning north-first-receipts";
      receipts.setAttribute("role", "status");
      byId("claim86").closest(".in-card").querySelector(".card-head").after(receipts);
      nodes.push(receipts);
      const goals = [
        [82,"palace",7,"君王殿"], [85,"barracks",7,"军营"], [86,"barracks",10,"军营"],
        [91,"warehouse",7,"仓库"], [87,"might",3,"勇武"], [88,"intelligence",3,"多谋"],
        [89,"defence",3,"铁壁"], [90,"speed",3,"神速"],
      ];
      const showReceipts = () => {
        const pending = [];
        for (const [id, key, goal, label] of goals) {
          const level = byId("lv_" + key);
          if (!level.disabled && level.valueAsNumber >= goal && !byId("claim" + id).checked)
            pending.push(label + goal + "级");
        }
        const army = byId("claim86").checked ? "已领到 10 级" :
          byId("claim85").checked ? "仅领 7 级" : "未领取";
        const status = Number(byId("lv_barracks").value) >= 7 ? "军营奖励" + army + "。" : "";
        const text = status + (pending.length
          ? "规划开始时会计入" + pending.join("、") + "的奖励。已领的请勾选，并填领奖后的库存。"
          : "");
        receipts.hidden = !text;
        if (receipts.textContent !== text) receipts.textContent = text;
      };
      listen(mount, "change", showReceipts);
      listen(mount, "input", showReceipts);
      showReceipts();
      const note = document.createElement("p");
      note.className = "north-morning";
      note.setAttribute("role", "status");
      const farms = byId("firstFarmOptions");
      const orders = byId("northOpening");
      if (orders) {
        const day = byId("openingDay"), rest = byId("openingRest"), wood = byId("openingWood");
        const policy = byId("openingPolicy");
        const reset = orders.querySelector("[data-auto-opening]");
        const updateOrders = () => {
          orders.hidden = farms.hidden || byId("career").value !== "store" ||
            byId("militaryMode").value !== "WI" || Number(byId("militaryCount").value) !== 2 ||
            Number(byId("lv_palace").value) !== 6 || !byId("goosePriority").checked;
          byId("openingPlot").hidden = rest.value === "auto";
          const active = day.value !== "auto" || rest.value !== "auto";
          const local = policy.value === "local";
          byId("openingPolicyRow").hidden = active;
          orders.querySelector("summary small").textContent = active ? "已指定顺序" :
            local ? "优先本地搜索" : "自动安排";
          reset.hidden = !active && !local;
        };
        listen(reset, "click", () => {
          day.value = rest.value = "auto";
          policy.value = "reference";
          wood.value = "0";
          day.dispatchEvent(new Event("change", { bubbles: true }));
          day.focus({ preventScroll: true });
        });
        listen(mount, "change", updateOrders);
        listen(mount, "input", updateOrders);
        listen(mount, "north:apply-orders", e => {
          if (orders.hidden || submit.disabled || planState() !== "current") return;
          const choice = e.detail;
          if (!choice || !Number.isInteger(choice.wood) || choice.wood < 0 || choice.wood > 4 ||
              ![...day.options].some(o => o.value === choice.day && o.value !== "auto") ||
              ![...rest.options].some(o => o.value === choice.rest && o.value !== "auto")) return;
          day.value = choice.day;
          rest.value = choice.rest;
          wood.value = String(choice.wood);
          day.dispatchEvent(new Event("change", { bubbles: true }));
          submit.click();
        });
        listen(mount, "north:orders", () => {
          if (!orders.hidden) reveal(day);
          else reveal(byId("militaryMode"));
        });
        updateOrders();
      }
      const countLabel = mount.querySelector('label[for="farmCount"]');
      farms.closest("article").append(note);
      nodes.push(note);
      const explain = () => {
        const separate =
          !farms.hidden && Number(byId("firstFarmCount").value) > 0;
        countLabel.textContent = separate ? "第二天新增屯田" : "第二天可用屯田";
        if (farms.hidden) {
          note.textContent =
            "已到第二天 07:00。军演、职业和讨贼奖励请计入现有库存与箱子，屯田、军屯只填剩余次数。";
          return;
        }
        const career = byId("career").value;
        const bonus = {
          army: "屯垦木铁石各 7.8 万",
          advisor: "经商 22 个紫箱，科技消耗降低 5%",
          runner: "以战养战木铁石各 5 万",
        }[career];
        const bandits = Number(byId("bandits").value);
        const items = ["军演木铁石各 4.7 万", bonus];
        if (bandits)
          items.push(
            "讨贼 " + bandits * (career === "runner" ? 15 : 11) + " 个蓝箱",
          );
        note.textContent =
          "次日 07:00 · " + items.filter(Boolean).join("，") + "。";
        const excess =
          Number(byId("firstFarmCount").value) +
          Number(byId("farmCount").value) -
          20;
        if (separate && excess > 0)
          note.textContent +=
            "屯田上限 20 次，刷新前至少用掉 " + excess + " 次可避免损失。";
      };
      listen(mount, "change", explain);
      listen(mount, "input", explain);
      explain();
    }
    if (id === "upgrades" && !mount.querySelector(".north-up-search"))
      guideUpgrades(mount, listen, nodes);
    if (id === "land9") guideLandCoordinates(byId("l9Center"));
    if (id === "opening-simulator") {
      const desk = mount.querySelector(".sim-console");
      const summary = document.createElement("div");
      summary.className = "north-initial-summary";
      summary.setAttribute("role", "status");
      const initial = byId("initial-form");
      initial.querySelector(".initial-clock-grid").after(summary);
      nodes.push(summary);
      function updateSummary() {
        summary.textContent = initialSummary(window.OpeningSimulatorPresets,
          Number(byId("initial-chapter").value), Number(byId("initial-day").value),
          byId("initial-time").value);
      }
      listen(byId("initial-open"), "click", updateSummary);
      for (const name of ["chapter", "time", "day"]) {
        const field = byId("initial-" + name);
        listen(field, "change", updateSummary);
        listen(field, "input", updateSummary);
      }
      addFormationPicker(desk, nodes);
      const jumps = document.createElement("nav");
      jumps.className = "north-sim-jumps";
      jumps.setAttribute("aria-label", "推演快捷导航");
      for (const [text, selector] of [
        ["内城", ".sim-lands"],
        ["外城", ".outer-panel"],
        ["队伍", ".sim-teams"],
        ["事件记录", ".sim-log"],
        ["备份", ".history-transfer"],
      ]) {
        const target = mount.querySelector(selector);
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = text;
        button.onclick = () => {
          target.tabIndex = -1;
          target.focus({ preventScroll: true });
          // The console grows when a second row of teams or the history
          // inspection bar appears. Measure it at the time of the jump.
          const style = getComputedStyle(desk);
          const offset =
            style.position === "sticky"
              ? desk.offsetHeight + (parseFloat(style.top) || 0)
              : 0;
          window.scrollTo({
            top:
              window.scrollY + target.getBoundingClientRect().top - offset - 8,
            behavior: "instant",
          });
        };
        jumps.append(button);
      }
      desk.append(jumps);
      nodes.push(jumps);
    }
    const stack = mount.querySelector(".calc-grid > .stack:first-child");
    if (!stack || !id.startsWith("chapter")) {
      if (!next) return;
      const bar = make("div", "north-transition", nextLink, true);
      if (id === "opening-simulator") {
        const link = bar.querySelector("a");
        const transfer = document.createElement("button");
        transfer.type = "button";
        transfer.textContent = "核对并带入";
        bar.prepend(transfer);
        const root = mount.querySelector(".opening-simulator");
        function update() {
          if (signal.aborted) return;
          bar.hidden = root.dataset.inspecting === "true";
          if (bar.hidden) return;
          const chapter = Number(byId("current-chapter").value);
          const second = chapter === 13;
          const target = second ? "chapter13" : next;
          transfer.hidden = second ? byId("event-day").value !== "1" : ![11, 12].includes(chapter);
          link.dataset.stage = target;
          link.href = "./opening.html?tool=" + target;
          link.textContent = (transfer.hidden ? "下一阶段 · " : "") + stages[target][1] + "　›";
        }
        transfer.onclick = () => {
          const target = link.dataset.stage;
          changeStage(target, stageButton(target));
          if (document.documentElement.dataset.activeTool === target)
            byId("toolMount").dispatchEvent(new CustomEvent("north:read-simulation", { detail: session }));
        };
        listen(mount, "submit", update);
        listen(mount, "change", update);
        listen(mount, "click", update);
        // Each simulator render updates this flag, including async imports.
        const observer = new MutationObserver(update);
        observer.observe(root, { attributeFilter: ["data-inspecting"] });
        signal.addEventListener("abort", () => observer.disconnect());
        update();
      }
      return;
    }
    const submit = mount.querySelector("#calculate,#c13Calculate"),
      output = mount.querySelector("#result,#c13Result");
    const timeIssue = (id === "chapter13" || id === "chapter1415") &&
      scheduleGuide(id === "chapter13", mount, listen, nodes);
    const landIssue = (id === "chapter13" || id === "chapter1415") &&
      innerLandGuide(mount, listen, nodes, id === "chapter1415");
    const head = stack.querySelector(".in-card .card-head");
    const readSimulation = head && (id === "chapter1112" || id === "chapter13") &&
      addSimulationReader(head, id === "chapter13", submit, signal, save);
    if (save) listen(output, "north:choice", save);
    const key = "north:steps:1:" + session + ":" + id;
    let restored = {};
    try {
      restored = JSON.parse((window.northTemporary || localStorage).getItem(key)) || {};
    } catch {}
    const finished = new Set(
      Array.isArray(restored?.done) ? restored.done : [],
    );
    // A stale plan is still readable, but can no longer be used to advance.
    const planState = () => {
      if (output.hidden || !output.classList.contains("show")) return "empty";
      return output.dataset.state === "stale" ? "stale" : "current";
    };
    let renderedState;
    const summary = mount.querySelector("#errors,#c13Error,#error");
    const compact = matchMedia("(max-width:850px)");
    let current = restored.at || "",
      previousStep = restored.previousStep || "",
      all = false,
      retry = !!summary?.querySelector('[id^="inputIssue_"]'),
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
    const actions = document.createElement("div");
    actions.className = "north-replan";
    actions.innerHTML =
      '<span role="status"></span><button type="button" data-report="plan" hidden>反馈问题</button><button type="button" data-old>查看上次结果</button><button type="button" data-repeat>重新规划</button>';
    const lastPlan = actions.querySelector("[data-old]");
    const repeat = actions.querySelector("[data-repeat]");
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
    const shortcuts = document.createElement("nav");
    shortcuts.className = "north-jumps";
    shortcuts.setAttribute("aria-label", "规划结果导航");
    shortcuts.innerHTML =
      '<button type="button" data-edit>修改参数</button><button type="button" data-routes>结果概览</button><button type="button" data-timeline>时间轴</button><button type="button" data-book>资源账本</button>';
    pane.append(strip, actions, shortcuts, mount, foot);
    // The session drawer is collapsed on phones. Surface save failures in
    // the active form too, including a conflict with a more recent tab.
    const sessionWarning = byId("sessionWarning");
    if (sessionWarning) {
      const warning = document.createElement("aside");
      warning.className = "north-temporary north-save-error";
      warning.setAttribute("role", "alert");
      warning.textContent = "进度未保存，请保留本页。打开「会话」查看原因或另存为新会话。";
      const showStatus = () => {
        if (!sessionWarning.isConnected || !strip.isConnected) return;
        if (byId("sessionSaveStatus")?.textContent === "未保存") {
          if (!warning.isConnected) strip.after(warning);
        } else warning.remove();
      };
      const observer = new MutationObserver(showStatus);
      observer.observe(sessionWarning, {
        childList: true,
        subtree: true,
        attributeFilter: ["hidden"],
      });
      signal.addEventListener("abort", () => observer.disconnect());
      showStatus();
    }
    signal.addEventListener("abort", () => pane.replaceWith(mount));
    const prev = foot.querySelector("[data-prev]"),
      forward = foot.querySelector("[data-next]");
    const names = () =>
      cards.map((c) =>
        c.querySelector("h2").textContent.replace(/[?？\s]/g, ""),
      );
    // The original form keeps a hidden timeline template before the live plan.
    const planPanel = () => output.querySelector(".local-native") || output;
    const timeline = () =>
      planPanel().querySelector(".timeline, details[data-rank-timeline]");
    const ledger = () => planPanel().querySelector("details.local-ledger");
    const picker = shortcuts.querySelector("[data-routes]");
    const routeButtons = () => Array.from(planPanel().querySelectorAll("button[data-economic-route]"));
    const selectedRoute = () => routeButtons().find(b => b.getAttribute("aria-pressed") === "true");
    function syncJumps() {
      shortcuts.hidden = all || current !== "规划结果";
      if (shortcuts.hidden) return;
      shortcuts.querySelector("[data-timeline]").hidden = !timeline();
      shortcuts.querySelector("[data-book]").hidden = !ledger();
      const label = selectedRoute()?.textContent.trim();
      const active = !!label && planState() === "current";
      // A workspace observer updates the original buttons on child changes.
      // Avoid feeding it a fresh text node each time we read those buttons.
      const text = active ? label : "结果概览";
      if (picker.textContent !== text || picker.hasAttribute("aria-haspopup") !== active ||
          !picker.hasAttribute("aria-label")) {
        picker.textContent = text;
        picker.setAttribute("aria-label", active ? "切换路线，当前为" + label : "返回结果概览");
        if (active) picker.setAttribute("aria-haspopup", "dialog");
        else picker.removeAttribute("aria-haspopup");
      }
    }
    function sectionNode(section) {
      if (section === "book") return ledger();
      if (section === "fallback") return planPanel().querySelectorAll("details.local-ledger")[1];
      if (section === "timeline") return timeline();
    }
    function visibleSection() {
      // A touch on a sticky control can shift the document just before the
      // click. Use the section being read below it, not the last line above.
      const edge = shortcuts.getBoundingClientRect().bottom + Math.min(144, innerHeight / 4);
      for (const section of ["fallback", "book", "timeline"]) {
        const node = sectionNode(section);
        if (!node || (node.tagName === "DETAILS" && !node.open)) continue;
        const block = node.tagName === "DETAILS" ? node : node.closest("article") || node;
        const box = block.getBoundingClientRect();
        if (box.top <= edge && box.bottom > edge) return section;
      }
      return "overview";
    }
    function jumpTo(section, focus = true) {
      const target = sectionNode(section) || strip;
      const collapsible = target.tagName === "DETAILS";
      if (collapsible) target.open = true;
      const heading = collapsible
        ? target.querySelector("summary")
        : target !== strip && target.closest("article")?.querySelector("h2");
      const destination = heading || target;
      if (focus) {
        if (!collapsible) destination.tabIndex = -1;
        destination.focus({ preventScroll: true });
      }
      destination.scrollIntoView({ block: "start", behavior: "instant" });
    }
    function chooseRoute() {
      if (!picker.hasAttribute("aria-haspopup")) return jumpTo("overview");
      const section = visibleSection();
      const dialog = document.createElement("dialog");
      dialog.className = "north-route-picker";
      dialog.setAttribute("aria-labelledby", "northRouteTitle");
      dialog.innerHTML = '<header><h2 id="northRouteTitle">切换路线</h2>' +
        '<button type="button" aria-label="关闭路线选择">×</button></header>' +
        '<div></div><button type="button" data-overview>返回结果概览</button>';
      const close = () => dialog.close();
      dialog.querySelector("header button").onclick = close;
      dialog.querySelector("[data-overview]").onclick = () => {
        close();
        jumpTo("overview");
      };
      const selected = selectedRoute();
      for (const control of routeButtons()) {
        const option = document.createElement("button");
        option.type = "button";
        option.disabled = control.disabled;
        option.textContent = control.textContent;
        option.setAttribute("aria-pressed", String(control === selected));
        option.onclick = () => {
          close();
          // Use the live button so all chapters retain their own validation,
          // route persistence, suggestion state and ranking behavior.
          if (planState() !== "current" || !control.isConnected || control.disabled) return;
          if (control !== selectedRoute()) control.click();
          jumpTo(section);
        };
        dialog.querySelector("div").append(option);
      }
      signal.addEventListener("abort", close);
      dialog.onclose = () => {
        signal.removeEventListener("abort", close);
        dialog.remove();
      };
      document.body.append(dialog);
      dialog.showModal();
    }
    shortcuts.onclick = (event) => {
      const button = event.target.closest("button");
      if (!button) return;
      if (button.hasAttribute("data-edit"))
        return show(renderedState === "stale" ? previousStep : names()[0]);
      if (button === picker) return chooseRoute();
      jumpTo(button.hasAttribute("data-book") ? "book" : "timeline");
    };
    // A browser can restore the old pixel position before the closed ledger
    // is tall enough. Reopen the last visible section only in this tab.
    const sectionKey = "north:result-section:1";
    listen(window, "pagehide", () => {
      try {
        sessionStorage.removeItem(sectionKey);
        if (!compact.matches || shortcuts.hidden || planState() !== "current") return;
        const section = visibleSection();
        if (section === "overview") return;
        sessionStorage.setItem(sectionKey, JSON.stringify({
          key, section, route: selectedRoute()?.dataset.economicRoute,
        }));
      } catch {}
    });
    function resumeSection() {
      let saved;
      try {
        saved = JSON.parse(sessionStorage.getItem(sectionKey));
        sessionStorage.removeItem(sectionKey);
      } catch { return; }
      if (!saved || saved.key !== key || !compact.matches || shortcuts.hidden ||
          performance.getEntriesByType?.("navigation")?.[0]?.type !== "reload") return;
      const valid = () => !signal.aborted && !shortcuts.hidden && planState() === "current" &&
        selectedRoute()?.dataset.economicRoute === saved.route && sectionNode(saved.section);
      const node = valid();
      if (!node) return;
      if (node.tagName === "DETAILS") node.open = true;
      requestAnimationFrame(() => {
        if (node === valid()) jumpTo(saved.section, false);
      });
    }
    const persist = () => {
      try {
        (window.northTemporary || localStorage).setItem(
          key,
          JSON.stringify({ at: current, previousStep, done: [...finished] }),
        );
      } catch {
        warnStorage();
      }
    };
    function updateActions() {
      const stale = renderedState === "stale";
      actions.hidden = all || !(stale || retry);
      actions.querySelector("[data-report]").hidden = !retry;
      actions.querySelector("span").textContent = retry
        ? "核对参数后可直接重试"
        : stale && id === "chapter1415" && byId("resultNote")?.textContent === window.northCapitalNotice
        ? "首占奖励已改为各 " + window.northCapitalReward + " 万"
        : "参数已变更";
      lastPlan.hidden = !stale || current === "规划结果";
      repeat.textContent = retry ? "重试规划" : "重新规划";
      repeat.disabled = submit.disabled;
    }
    const show = (name, scroll = true) => {
      cards = [...stack.querySelectorAll(":scope > .in-card:not([hidden])")];
      const labels = names();
      if (!labels.length) return;
      renderedState = planState();
      const hasResult = renderedState === "current",
        stale = renderedState === "stale",
        result = name === "规划结果" && (hasResult || stale);
      if (hasResult) labels.forEach((label) => finished.add(label));
      const i = result ? labels.length : Math.max(0, labels.indexOf(name));
      if (result && labels.includes(current)) previousStep = current;
      current = result ? "规划结果" : labels[i];
      syncJumps();
      updateActions();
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
        button.disabled = j === labels.length && !hasResult && !stale;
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
        if (j === labels.length && stale) {
          button.querySelector("span").textContent = "上次结果";
          button.querySelector("small").textContent = "待更新";
        }
        nav.append(button);
      });
      strip.querySelector("b").textContent = all
        ? "全部参数"
        : result && stale
          ? "上次结果"
          : current;
      strip.querySelector("span").textContent = all
        ? subtitle
        : "第 " + (i + 1) + " / " + (labels.length + 1) + " 步";
      stripButton.textContent = all
        ? "分步填写"
        : compact.matches
          ? "步骤清单"
          : "展开表单";
      prev.textContent =
        result && stale ? "返回修改" : i === 0 ? "切换阶段" : "上一步";
      forward.textContent = i === labels.length - 1 ? "开始规划" : "下一步　→";
      forward.disabled = submit.disabled;
      forward.hidden = result;
      foot.querySelector("a").hidden = !result || stale;
      foot.querySelector("p").textContent =
        result && stale
          ? "本页保留修改前的结果。请重新规划后再按时间轴执行。"
          : result
            ? "按时间轴执行。库存或任务进度发生变化时，返回相应步骤重新计算。"
            : tips[current] || "请核对当前进度后继续。";
      persist();
      if (scroll) {
        window.scrollTo({ top: 0, behavior: "instant" });
        strip.tabIndex = -1;
        strip.focus({ preventScroll: true });
      }
    };
    listen(compact, "change", () => show(current, false));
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
      if (compact.matches) {
        const expanded = side.classList.toggle("expanded");
        stripButton.setAttribute("aria-expanded", String(expanded));
        if (expanded) side.scrollIntoView({ block: "nearest" });
      } else mode.click();
    };
    prev.onclick = () => {
      let i = current === "规划结果" ? cards.length : names().indexOf(current);
      if (current === "规划结果" && renderedState === "stale")
        show(previousStep);
      else if (i > 0) show(names()[i - 1]);
      else if (keepPage()) openTools(true);
      else location.href = "./#guide";
    };
    // Reuse the chapter validator's field references, including those inside
    // collapsed details. The step must open before the native focus handler.
    function reveal(field) {
      if (!field || !stack.contains(field)) return false;
      const i = cards.indexOf(field.closest(".in-card"));
      if (i < 0) return false;
      const label = names()[i];
      finished.delete(label);
      if (!all) show(label, false);
      for (let n = field.parentElement; n && n !== stack; n = n.parentElement) {
        if (n.tagName === "DETAILS") n.open = true;
      }
      field.scrollIntoView({ block: "center" });
      field.focus({ preventScroll: true });
      return true;
    }
    // Preview actions only navigate. The user decides which original
    // values to edit, using the form's normal save and stale-result logic.
    if (id === "chapter13") {
      const check = document.createElement("aside");
      check.className = "north-advice-check";
      check.innerHTML = '<strong></strong><span></span><div>' +
        '<button type="button" class="secondary" data-check-back>返回预览</button>' +
        '<button type="button" class="secondary" data-check-next>核对下一项</button></div>';
      nodes.push(check);
      const back = check.querySelector("[data-check-back]");
      const nextItem = check.querySelector("[data-check-next]");
      const clear = () => {
        check.remove();
        back.onclick = nextItem.onclick = null;
      };
      listen(submit, "click", clear);
      listen(output, "north:choice", clear);
      listen(output, "north:advice", event => {
        const origin = event.target;
        if (planState() !== "current" || !origin.matches("[data-advice-check]")) return;
        const steps = event.detail;
        function visit(index) {
          const step = steps[index];
          const field = byId(step.field);
          const row = field?.closest(".field");
          if (!row || field.disabled || !output.contains(origin)) return clear();
          check.querySelector("strong").textContent =
            "第 " + (index + 1) + " / " + steps.length + " 项 · 第三天" + step.label;
          check.querySelector("span").textContent = step.text;
          nextItem.hidden = index + 1 === steps.length;
          nextItem.onclick = () => visit(index + 1);
          row.before(check);
          if (!reveal(field)) clear();
        }
        back.onclick = () => {
          clear();
          if (!output.contains(origin)) return;
          if (!all) show("规划结果", false);
          const target = origin.closest(".north-route-switch");
          if (origin.disabled) target.tabIndex = -1;
          (origin.disabled ? target : origin).focus({ preventScroll: true });
          target.scrollIntoView({ block: "center", behavior: "instant" });
        };
        visit(0);
      });
    }
    const linkedField = (a) => a?.hash && byId(a.hash.slice(1));
    summary?.addEventListener(
      "click",
      (e) => {
        const a = e.target.closest('a[href^="#"]');
        if (a && !all) reveal(linkedField(a));
      },
      { capture: true, signal },
    );
    function checkResources() {
      // All four native forms use different labels for the same six inputs.
      for (const f of cards[0].querySelectorAll("input")) {
        if (
          f.disabled ||
          f.closest("[hidden]") ||
          !/^(?:c13)?(?:stock|prod)[012WIS]$/i.test(f.id)
        )
          continue;
        const amount = Number(f.value);
        const positive = id === "chapter1415" && /^prod/.test(f.id);
        if (
          f.value.trim() &&
          Number.isFinite(amount) &&
          amount >= 0 &&
          (!positive || amount > 0) &&
          !f.validity.rangeUnderflow
        )
          continue;
        if (current !== names()[0]) retry = true;
        reveal(f);
        const label = f.getAttribute("aria-label") || "当前资源";
        const minimum = positive || Number(f.min) > 0 ? "大于零的" : "非负";
        f.setCustomValidity("请为" + label + "填写" + minimum + "数值。");
        f.reportValidity();
        f.setCustomValidity("");
        return false;
      }
      return true;
    }
    function checkArrivalTimes(scope) {
      for (const field of scope.querySelectorAll("[data-arrival]")) {
        if (field.disabled) continue;
        const siege = field.dataset.arrival === "siege";
        if (siege && !field.closest(".north-gain").querySelector("input[type=checkbox]").checked)
          continue;
        if ((!siege && !field.value) || northClockPattern.test(field.value)) continue;
        reveal(field);
        field.setCustomValidity("请填写有效的到账时分，例如 0930 或 09:30。");
        field.reportValidity();
        field.setCustomValidity("");
        return false;
      }
      return true;
    }
    // Anonymous rows are inside collapsible panels and have no ID for
    // the native error summary. Reveal them before the planner reads them.
    submit.addEventListener("click", (event) => {
      if (checkArrivalTimes(stack)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    }, { capture: true, signal });
    const run = () => {
      if (!submit.disabled && checkResources()) submit.click();
    };
    lastPlan.onclick = () => show("规划结果");
    repeat.onclick = run;
    forward.onclick = () => {
      const labels = names(),
        i = labels.indexOf(current);
      if (current === "规划结果" || i === labels.length - 1) return run();
      if (i === 0 && !checkResources()) return;
      if (!checkArrivalTimes(cards[i])) return;
      const issue = (timeIssue && timeIssue(cards[i])) || (landIssue && landIssue(cards[i]));
      if (issue) {
        reveal(issue.field);
        issue.field.setCustomValidity(issue.message);
        issue.field.reportValidity();
        issue.field.setCustomValidity("");
        return;
      }
      finished.add(current);
      show(labels[i + 1]);
    };
    stack.addEventListener(
      "input",
      (e) => {
        const card = e.target.closest(".in-card");
        const label = names()[cards.indexOf(card)];
        if (finished.delete(label)) persist();
        // Clear only single-field errors from the last submission. Shared
        // issues and live validation belong to the chapter form.
        const field = e.target;
        if (!summary || !field.validity?.valid || !field.value.trim()) return;
        for (const issue of summary.querySelectorAll('a[id^="inputIssue_"]')) {
          if (linkedField(issue) !== field) continue;
          const refs = stack.querySelectorAll(
            '[aria-describedby~="' + issue.id + '"]',
          );
          if (refs.length !== 1 || refs[0] !== field) continue;
          const ids = field
            .getAttribute("aria-describedby")
            .split(/\s+/)
            .filter((id) => id !== issue.id);
          if (ids.length) field.setAttribute("aria-describedby", ids.join(" "));
          else field.removeAttribute("aria-describedby");
          if (!ids.some((id) => /^(inputIssue_|fieldError_)/.test(id))) {
            field.removeAttribute("aria-invalid");
            field.removeAttribute("data-error-mark");
          }
          issue.remove();
          if (!summary.querySelector('[id^="inputIssue_"],a[href^="#"]')) {
            summary.replaceChildren();
            summary.classList.remove("show");
          }
        }
      },
      { capture: true, signal },
    );
    listen(
      mount,
      "keydown",
      (e) => {
        if (
          !all &&
          e.key === "Enter" &&
          e.target.matches("input") &&
          !e.isComposing &&
          !output.contains(e.target) &&
          !e.target.closest("dialog")
        ) {
          e.preventDefault();
          e.target.blur();
          forward.click();
        }
      },
    );
    submit.addEventListener(
      "click",
      () => {
        waiting = !all;
        retry = false;
        updateActions();
      },
      { signal },
    );
    mount.querySelector("#cancel,#cancelPlan,#c13Cancel")?.addEventListener(
      "click",
      () => {
        waiting = false;
      },
      { capture: true, signal },
    );
    const sync = () => {
      if (signal.aborted) return;
      if (!submit.disabled)
        banner.querySelector(".north-switch-error[data-running]")?.remove();
      syncJumps();
      const state = planState();
      if (waiting && !submit.disabled) {
        const err =
          summary &&
          !summary.hidden &&
          summary.textContent.trim() &&
          (summary.id === "errors" || summary.classList.contains("show"));
        if (err) {
          waiting = false;
          retry = true;
          updateActions();
          const field =
            linkedField(summary.querySelector('a[href^="#"]')) ||
            stack.querySelector("[aria-invalid=true]");
          if (!reveal(field)) summary.scrollIntoView({ block: "center" });
        } else if (state === "current" && output.querySelector("[data-refine-status][data-failed]")) {
          // Keep the retry action in view instead of jumping to the heading.
          waiting = false;
        } else if (state === "current") {
          waiting = false;
          show("规划结果");
          return;
        }
      }
      if (forward.disabled !== submit.disabled)
        forward.disabled = submit.disabled;
      if (repeat.disabled !== submit.disabled)
        repeat.disabled = submit.disabled;
      const list = stack.querySelectorAll(":scope > .in-card:not([hidden])");
      if (
        list.length !== cards.length ||
        [...list].some((c, j) => c !== cards[j]) ||
        state !== renderedState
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
    if (initialMount) resumeSection();
    if (next) listen(output, "north:carry", event => {
      if (event.detail.target !== next || planState() !== "current" || submit.disabled) return;
      const button = stageButton(next);
      if (!button) return;
      changeStage(next, button);
      if (document.documentElement.dataset.activeTool === next)
        byId("toolMount").dispatchEvent(new CustomEvent("north:receive-ledger", {
          detail: { session, data: event.detail },
        }));
    });
    listen(mount, "north:receive-ledger", event => {
      if (event.detail.session !== session || event.detail.data.target !== id) return;
      show(names()[0], false);
      receiveLedger(event.detail.data, mount, submit, signal, save, session);
    });
    if (readSimulation) listen(mount, "north:read-simulation", (event) => {
      show(names()[0], false);
      readSimulation(event.detail);
    });
  };
})();

// Keep one session field for the variable-length lists. Use the form's
// existing date anchor so changing the season date moves the whole schedule.
// Chapters 11–15 use a game day anchored to 07:00 Beijing time.
// Chapters 16–17 use minutes from midnight on the first calendar day.
const northClockPattern = /^([01]\d|2[0-3]):[0-5]\d$/;
function northMinute(value) {
  if (!northClockPattern.test(value))
    throw Error("请填写有效的到账时分。");
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
}
function northArrival(reset, current, value) {
  const minute = (northMinute(value) + 1020) % 1440;
  return reset + (minute - (current ? 1440 : 0)) * 60000;
}
// The game day runs from 07:00 to 06:59. Show the calendar date before
// submission so a midnight receipt can be checked against the event clock.
function northArrivalLabel(t) {
  if (!Number.isFinite(t)) return "";
  return new Date(t + 28800000).toISOString().slice(5, 16)
    .replace("-", "/").replace("T", " ") + " 到账";
}
window.northReceipts = (root, day, attachClocks) => {
  const first = day === 1, daily = day === 4;
  const byId = (id) => root.querySelector("#" + id);
  const groups = [];
  let start, reset;
  function group(current, clockId, flexId, prefix) {
    const flex = byId(flexId);
    const fixed = (first ? [0, 1, 2] : ["W", "I", "S"]).map((k) => byId(prefix + k));
    if (daily) {
      for (const input of [flex, ...fixed]) {
        input.step = "0.0001";
        input.inputMode = "decimal";
      }
    }
    let body = flex.closest(".detail-body, .income-season, details");
    if (body.tagName === "DETAILS") {
      const content = document.createElement("div");
      content.className = "detail-body";
      content.append(...body.querySelectorAll(":scope > .mgrid"));
      body.append(content);
      body = content;
    }
    let status = byId(current ? "seasonalCurrentStatus" : "seasonalNextStatus");
    if (!status && first) {
      status = document.createElement("span");
      status.className = "summary-meta";
      body.closest("details").querySelector("summary").append(status);
    }
    const clock = document.createElement("label");
    clock.className = "north-gain-time";
    clock.innerHTML = (daily ? "每日到账" : "到账时间") +
      '<input type="time" value="07:00" id="' + clockId + '">';
    const time = clock.querySelector("input");
    time.dataset.arrival = "season";
    const field = document.createElement("input");
    field.type = "hidden";
    field.id = clockId + "Rows";
    const rows = document.createElement("div");
    const more = document.createElement("button");
    more.className = "secondary north-add-grant";
    more.type = "button";
    more.textContent = "＋ 再加一笔";
    const tip = document.createElement("p");
    tip.className = "north-gain-note";
    tip.textContent = daily
      ? "每天重复，留空按 07:00。只计算当前时间之后的收入。可分配资源每 0.1 万兑换一份，未用额度在 07:00 清零。"
      : "时间留空按 07:00。每天 07:00 换日，凌晨到账算在前一天。";
    if (daily) body.querySelector(".income-caption")?.remove();
    const message = document.createElement("p");
    message.className = "north-gain-note";
    body.querySelector(".mgrid, .field").before(clock, tip, message);
    body.append(field, rows, more);

    // Session storage captures controls by ID. Keep anonymous row inputs in
    // one JSON field, including incomplete edits, across tool switches.
    let saved = "";
    function values() {
      return Array.from(rows.children, (el) =>
        Array.from(el.querySelectorAll("input"), (input) => input.value),
      );
    }
    function save(notify = false) {
      field.value = saved = JSON.stringify(values());
      refresh();
      if (notify) field.dispatchEvent(new Event("input", { bubbles: true }));
    }
    function add(data) {
      const el = document.createElement("div");
      el.className = "north-gain";
      el.innerHTML = '<div class="north-gain-bar"><strong></strong><button type="button" aria-label="删除这笔资源">删除</button></div>' +
        '<div class="north-gain-pair"><label>到账时间<input type="time" data-arrival="season"></label>' +
        ["可分配资源", "固定木材", "固定铁矿", "固定石料"].map((name) =>
          "<label>" + name + '（万）<input type="number" min="0" inputmode="decimal" step="0.0001"></label>'
        ).join("") + '</div><p class="north-gain-note"></p>';
      // Bind before restoring drafts. A native time input drops partial
      // values, which would silently move a pending receipt to 07:00.
      attachClocks(el);
      el.querySelectorAll("input").forEach((n, i) => (n.value = data[i] ?? ""));
      el.querySelector("button").onclick = () => {
        el.remove();
        save(true);
      };
      rows.append(el);
      return el.querySelector("[data-arrival]");
    }
    more.onclick = () => {
      const added = add(["07:00"]);
      save(true);
      added.focus();
      added.select();
    };
    body.addEventListener("focusout", ({ target }) => {
      if (target.dataset.arrival !== "season" || target.value || target.disabled) return;
      target.value = "07:00";
      target.dispatchEvent(new Event("input", { bubbles: true }));
    });
    for (const event of ["input", "change"]) {
      rows.addEventListener(event, () => save());
      for (const input of [time, flex, ...fixed]) input.addEventListener(event, refresh);
    }
    function refresh() {
      if (saved !== field.value) {
        rows.textContent = "";
        saved = field.value;
        try {
          for (const data of JSON.parse(saved || "[]"))
            if (Array.isArray(data)) add(data);
        } catch {
          field.value = saved = "";
        }
      }
      const ended = current && start >= reset;
      more.disabled = ended;
      let past = false, malformed = false;
      const filled = [];
      function update(input, credit, amounts, text) {
        const atReset = !input.value || input.value === "07:00";
        const remaining = !daily && !current && start >= reset && atReset;
        const expired = !daily && !ended && !atReset && northClockPattern.test(input.value) &&
          northArrival(reset, current, input.value) < start;
        input.disabled = credit.disabled = ended;
        for (const el of amounts) el.disabled = ended || remaining;
        const invalid = !ended && !atReset && !northClockPattern.test(input.value);
        if (invalid) malformed = true;
        if ([credit, ...amounts].some(el => !el.disabled && Number(el.value) > 0)) {
          filled.push(input.value || "07:00");
          if (expired) past = true;
        }
        text.classList.toggle("north-expired", expired || invalid);
        text.textContent = ended ? "当天已结束，本笔不计入。"
          : invalid ? "请填写有效的到账时分，例如 0930 或 09:30。"
          : expired ? "已过到账时间，本笔不计入。未分配的余额请填在 07:00 的可分配资源里。"
          : remaining ? "固定收入已算入当前库存，只填还未兑换的余额。"
          : !daily && !atReset ? northArrivalLabel(northArrival(reset, current, input.value)) : "";
        text.hidden = !text.textContent;
      }
      update(time, flex, fixed, message);
      if (current && day === 2)
        for (const el of [time,flex,...fixed]) el.toggleAttribute("data-disabled-by-reset",ended);
      Array.from(rows.children).forEach((el, i) => {
        el.querySelector("strong").textContent = "第 " + (i + 2) + " 笔";
        const [input, credit, ...amounts] = el.querySelectorAll("input");
        update(input, credit, amounts, el.querySelector("p"));
      });
      if (status) status.textContent = ended ? "已结束"
        : malformed ? "请核对时间"
        : past ? "已过时间的收入不重复计入"
        : filled.length > 1 ? filled.length + " 笔" : filled[0] || "";
    }
    function read(output, events, input) {
      refresh();
      const fixedKey = first ? (current ? "extraCurrent" : "extraNext")
        : (current ? "seasonalCurrentFixed" : "seasonalFixed");
      const flexKey = first ? (current ? "flexCurrent" : "flexNext")
        : (current ? "seasonalCurrentFlexible" : "seasonalFlexible");
      if (current && start >= reset) {
        if (first) {
          output[fixedKey] = [0, 0, 0];
          output[flexKey] = 0;
        }
        return;
      }
      const amounts = daily ? [flex.value, ...fixed.map((el) => el.value)] :
        [input[flexKey] ?? 0, ...(input[fixedKey] ?? [0, 0, 0])];
      const data = [[time.value, ...amounts], ...values()];
      const sums = [0, 0, 0, 0];
      for (const [index, [value, ...raw]] of data.entries()) {
        const atReset = !value || value === "07:00";
        const t = daily ? northMinute(value || "07:00") : northArrival(reset, current, value || "07:00");
        if (!daily && !atReset && t < start) continue;
        if (!daily && atReset && !current && start >= reset) raw.fill(0, 1);
        const unit = first && !index ? 1 : 10000;
        const numbers = raw.map((v) => {
          const n = Number(v);
          if (!Number.isFinite(n) || n < 0 || !Number.isSafeInteger(Math.round(n * unit)))
            throw Error("赛季资源须为非负数字。");
          return Math.round(n * unit);
        });
        if (atReset) numbers.forEach((n, i) => (sums[i] += n));
        else if (numbers.some(Boolean)) {
          const [flexible, ...fixed] = numbers.map((n) => daily ? n : n / 10000);
          events.push({ t, fixed, flexible });
        }
      }
      if (daily) {
        output.seasonAmounts = sums.slice(1);
        output.seasonFlex = sums[0];
      } else if (data.length > 1 || (time.value && time.value !== "07:00") || (!current && start >= reset)) {
        const [credit, ...stock] = sums.map((n) => first ? n : n / 10000);
        output[fixedKey] = stock;
        output[flexKey] = credit;
      }
    }
    groups.push({ refresh, read });
    return time;
  }
  if (!daily) group(true, first ? "currentTime" : "seasonalCurrentTime",
    first ? "flexCurrent" : "seasonalCurrentFlexible", first ? "current" : "seasonalCurrent");
  const clock = daily ? group(false, "seasonTime", "seasonFlex", "season") :
    first ? group(false, "nextTime", "flexNext", "next") :
    group(false, day === 2 ? "c13SeasonTime" : "seasonalTime", "seasonalFlexible", "seasonal");
  clock.sync = (now, anchor) => {
    start = now;
    reset = anchor;
    for (const g of groups) g.refresh();
  };
  clock.read = (input = {}) => {
    const events = [], result = {};
    if (!daily) clock.sync(input.start, input.morning ?? input.day3 ?? input.day4);
    for (const g of groups) g.read(result, events, input);
    if (events.length) result[daily ? "dailyReceipts" : "seasonalEvents"] =
      events.sort((a, b) => a.t - b.t);
    return result;
  };
  return clock;
};

window.northDaily = (events, receipts, start, end, label) => {
  if (!receipts) return events;
  for (let day = Math.floor(start / 1440); day <= Math.floor(end / 1440); day++) {
    receipts.forEach(({ t: minute, fixed, flexible }, index) => {
      const t = day * 1440 + minute;
      if (t <= start || t > end) return;
      function append(key, type, amount, name) {
        events.push({ id: "day" + (day + 1) + "-" + key + "-" + (index + 1),
          t, key, source: label(day + 1) + "赛季限定" + name, type, amount });
      }
      if (fixed.some(Boolean)) append("season", "fixed", fixed.slice(), "额外资源");
      if (flexible) append("season-flexible", "flexible", flexible, "可分配资源");
    });
  }
  return events.sort((a, b) => a.t - b.t);
};

// Only the preview is limited to one cycle. The planner still receives
// every day of the original schedule, including multiple grants per minute.
window.northDailyPreview = (byId, start, reset, events, time, boxes) => {
  const forecast = byId("incomeSummary");
  const isSeason = (e) => e.key === "season" || e.key === "season-flexible";
  const expedition = events.find((e) => e.key === "fenglang");
  const schedule = events.filter((e) => {
    if (e.id === "current-military" || e.t <= start) return false;
    if (isSeason(e)) return e.t <= start + 1440;
    return e.key === "fenglang" ? e === expedition : e.t === reset;
  });
  const early = schedule.find((e) => isSeason(e) && e.t < reset);
  byId("incomeHeading").textContent = early ? "每日补给" : time(reset) + " 起 · 每日补给";
  byId("incomeDateNotice").textContent = early
    ? "赛季资源从" + time(early.t) + " 开始到账，其他补给从" + time(reset) + " 开始。当天剩余军屯填上方。"
    : "刷新前的剩余军屯填上方。切换开服日后，请核对下一次补给时间。";
  if (!schedule.length) {
    forecast.textContent = "未安排次日补给。";
    return;
  }
  const list = document.createDocumentFragment();
  const amount = (n) => (n / 10000).toLocaleString("zh-CN", { maximumFractionDigits: 4 }) + "万";
  function text(parent, tag, value) {
    const el = document.createElement(tag);
    el.textContent = value;
    parent.append(el);
    return el;
  }
  if (schedule.some(isSeason))
    text(list, "p", "赛季资源只列未来 24 小时，后续每天按相同时刻到账。");
  let last, group;
  for (const e of schedule) {
    if (e.t !== last) {
      last = e.t;
      group = document.createElement("div");
      group.className = "north-income-batch";
      group.dataset.minute = String(e.t);
      text(group, "strong", time(e.t));
      list.append(group);
    }
    const row = document.createElement("div");
    row.dataset.income = e.key;
    const label = isSeason(e)
      ? (e.type === "fixed" ? "赛季固定" : "赛季可分配")
      : e.source.replace(/^第.+?天/, "");
    text(row, "span", label);
    const detail = text(row, "span", "");
    if (e.key === "military" && (e.mode === "auto" || e.mode === "exclude")) {
      text(detail, "span", e.count + " 次，共 " + amount(e.count * e.unit));
      text(detail, "small", e.mode === "exclude" ? "智能分配，排除木铁" : "智能分配");
    } else if (e.type === "fixed") {
      if (e.amount.every(n => n === e.amount[0]))
        detail.textContent = "木铁石各 " + amount(e.amount[0]);
      else {
        const parts = e.amount.map((n, k) => n ? "木铁石"[k] + amount(n) : "").filter(Boolean);
        parts.forEach((v, k) => text(detail, "span", v + (k < parts.length - 1 ? "、" : "")));
      }
    } else if (e.type === "flexible") detail.textContent = amount(e.amount);
    else if (e.type === "farms") detail.textContent = e.count + " 次";
    else for (const box of boxes(e).split("、")) text(detail, "span", box);
    group.append(row);
  }
  forecast.replaceChildren(list);
};

window.northGains = (season, attachClocks) => {
  const root = document.createElement("div");
  root.innerHTML = `<input type="hidden" id="c13Gains" value="{}">
    <p class="north-gain-note">按全部接管并开箱的时间计算。每天 07:00 换日，凌晨开箱选前一天。已计入库存或产量的城池不用再填。</p>
    <div data-cities></div><button class="secondary" type="button" data-add-city></button>`;
  const field = root.querySelector("input");
  const cities = root.querySelector("[data-cities]");
  const forecast = document.createElement("div");
  forecast.className = "north-expedition";
  forecast.innerHTML = `<div class="field">
    <label for="c13Expedition">预计远征蓝箱（个）</label>
    <div class="north-boxes">
      <input id="c13Expedition" type="number" inputmode="numeric" step="1" min="0" max="10000" value="400" aria-describedby="c13BoxHint">
      <button type="button" class="secondary" value="0">不计入</button>
      <button type="button" class="secondary" value="400">默认 400</button>
    </div></div><p class="north-gain-note" role="status" id="c13BoxHint"></p>`;
  root.prepend(forecast);
  const boxes = forecast.querySelector("input");
  const boxHint = forecast.querySelector("p");
  function showBoxes() {
    const n = boxes.valueAsNumber;
    const past = startAt >= resetAt + 310 * 60000;
    forecast.firstElementChild.hidden = past;
    const message = past ? "已到第三天 12:10，远征只计已填库存和剩余箱数。"
      : !boxes.value || !boxes.validity.valid ? "请填 0 到 10000 的整数。"
      : n === 0 ? "三条路线均不计远征，仍会规划第二石工所到 10 级。"
      : "第三天 12:10 预计到账 " + n / 2 + " 万资源。请勿重复填入库存。";
    if (boxHint.textContent !== message) boxHint.textContent = message;
  }
  boxes.addEventListener("input", showBoxes);
  boxes.addEventListener("change", showBoxes);
  for (const button of forecast.querySelectorAll("button")) {
    button.onclick = () => {
      boxes.value = button.value;
      for (const type of ["input", "change"])
        boxes.dispatchEvent(new Event(type, { bubbles: true }));
    };
  }
  const add = root.querySelector("[data-add-city]");
  const note = season.querySelector("#seasonalResourcesNote");
  const clock = window.northReceipts(season, 2, attachClocks);
  const levels = {
    4: [5000, 200],
    6: [7000, 300],
    8: [10000, 400],
    10: [15000, 1000],
  };
  const options = Object.keys(levels)
    .map((n) => '<option value="' + n + '">' + n + "级城</option>")
    .join("");
  let review = false;
  function save(notify = false) {
    const sieges = Array.from(cities.children, (el) => ({
      enabled: el.querySelector("input").checked,
      day: el.querySelector("[data-day]").value,
      time: el.querySelector("[data-arrival]").value,
      levels: [
        Number(el.querySelector("select").value),
        ...Array.from(el.querySelectorAll("[data-level]"), (b) =>
          Number(b.dataset.level),
        ),
      ],
    }));
    field.value = JSON.stringify({ sieges });
    if (notify) field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  function card(parent) {
    const el = document.createElement("div");
    el.className = "north-gain";
    parent.append(el);
    el.addEventListener("input", () => save());
    el.addEventListener("change", () => {
      save();
      refresh();
    });
    return el;
  }
  function city(item) {
    const el = card(cities);
    el.innerHTML = `<div class="north-gain-bar"><label><input type="checkbox"> 计入</label><button type="button" aria-label="删除这次攻城">删除</button></div>
      <div class="north-gain-pair">
        <label>主攻城池<select>${options}</select></label>
        <label>一起接管<select aria-label="添加接管城池"><option value="">＋ 接管城池</option>${options}</select></label>
      </div><div class="north-taken"></div>
      <div class="north-gain-pair"><label>预计到账<select data-day><option value="2">第二天</option><option value="3">第三天</option></select></label>
      <label>开箱时间<input type="time" data-arrival="siege" aria-label="攻城预计到账时间"></label></div>
      <p class="north-gain-note" aria-live="polite"></p>`;
    const [main, take, day] = el.querySelectorAll("select");
    const enabled = el.querySelector("input");
    const taken = el.querySelector(".north-taken");
    const receipt = el.querySelector("p");
    const [first, ...others] = item.levels;
    main.value = first;
    enabled.checked = item.enabled;
    day.value = item.day;
    attachClocks(el);
    const when = el.querySelector("[data-arrival]");
    when.value = item.time ?? "";
    when.addEventListener("input", update);
    function update() {
      const at = when.value;
      if (enabled.checked && !northClockPattern.test(at)) {
        receipt.classList.add("north-expired");
        receipt.textContent = "请填写有效的开箱时分，例如 2210 或 22:10。";
        return;
      }
      const t = enabled.checked ? arrival(resetAt, day.value, at) : NaN;
      const expired = t < startAt;
      receipt.classList.toggle("north-expired", !!expired);
      if (expired) {
        receipt.textContent = "已过开箱时间，本次不再计入。请更新库存和时产。";
        return;
      }
      let [bonus, rate] = levels[main.value];
      for (const b of taken.children) {
        const v = levels[b.dataset.level];
        bonus += v[0];
        rate += v[1];
      }
      receipt.textContent = enabled.checked
        ? [northArrivalLabel(t), "木铁石各 +" + bonus / 10000 + " 万，时产各 +" + rate].filter(Boolean).join("，")
        : "本次攻城暂不计入规划";
    }
    function tag(n) {
      if (!Object.hasOwn(levels, n)) return;
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.level = n;
      b.setAttribute("aria-label", "移除" + n + "级接管城");
      b.textContent = n + "级 ×";
      b.onclick = () => {
        b.remove();
        update();
        save(true);
      };
      taken.append(b);
    }
    el.updateReceipt = update;
    others.forEach(tag);
    update();
    take.onchange = () => {
      if (!take.value) return;
      tag(take.value);
      take.value = "";
      update();
      save(true);
    };
    main.onchange = enabled.onchange = update;
    el.querySelector("button").onclick = () => {
      el.remove();
      label();
      save(true);
    };
  }
  function label() {
    add.textContent = cities.children.length ? "＋ 另打一座城" : "＋ 添加攻城";
  }
  add.onclick = () => {
    city({
      levels: [8],
      enabled: true,
      day: review ? "3" : "2",
      time: "22:00",
    });
    label();
    save(true);
  };
  field.restore = () => {
    cities.textContent = "";
    try {
      const data = JSON.parse(field.value);
      (data.sieges ?? []).forEach(city);
      // Migrate older sessions that stored day-three rows with sieges.
      const rows = season.querySelector("#c13SeasonTimeRows");
      if (!rows.value && data.grants) rows.value = JSON.stringify(data.grants);
    } catch {
      cities.textContent = "";
      field.value = "{}";
    }
    label();
  };
  let startAt, resetAt;
  function arrival(day3, day, value) {
    return northArrival(day3, Number(day) === 2, value);
  }
  function refresh() {
    for (const el of cities.children) el.updateReceipt();
    clock.sync(startAt, resetAt);
  }
  field.sync = (start, day3) => {
    startAt = start;
    resetAt = day3;
    showBoxes();
    review = start >= day3;
    if (note)
      note.textContent =
        "可分配资源由规划器分给木、铁、石。已过时间的定时收入请计入库存，未分配的余额请填在当天 07:00。";
    refresh();
  };
  field.read = (input) => {
    save();
    const { sieges } = JSON.parse(field.value);
    const output = clock.read(input);
    if (input.start < input.day3 + 310 * 60000) {
      if (!boxes.value || !boxes.validity.valid)
        throw Error("预计远征蓝箱请填 0 到 10000 的整数。");
      if (boxes.valueAsNumber !== 400) output.expeditionBoxes = boxes.valueAsNumber;
    }
    const active = [];
    for (const item of sieges) {
      if (!item.enabled) continue;
      if (!item.time) throw Error("请填写同盟攻城到账时间。");
      const t = arrival(input.day3, item.day, item.time);
      if (t >= input.start) active.push({ t, levels: item.levels });
    }
    if (active.length + (output.seasonalEvents?.length || 0) > 32)
      throw Error("同盟攻城和定时资源合计最多 32 笔，请合并同一时间的资源。");
    if (active.length) output.sieges = active;
    return output;
  };
  label();
  return root;
};
