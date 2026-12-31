"use strict";
(() => {
  const { topics, fields, lines } = Planner;
  const $ = (sel) => document.querySelector(sel);
  const key = "endLifePlanner";
  const { contact, price, productUrl } = PlannerOffers;
  const paths = {
    right: "M4 12h16m-6-6 6 6-6 6",
    left: "M20 12H4m6-6-6 6 6 6",
    up: "M6 18 18 6M6 6h12v12",
    lock: "M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2zm1 0V7a5 5 0 0 1 10 0v3m-5 4v3",
    menu: "M3 6h18M3 12h18M3 18h18",
    close: "M5 5l14 14M5 19 19 5",
    book: "M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14",
    shield: "M12 2l9 4v6q-1 7-9 10-8-3-9-10V6zM8 12l3 3 5-6",
    people:
      "M4 20v-2a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v2M10 3a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7m6 1a3 3 0 0 1 0 6m2 3q4 1 4 6",
    folder: "M2 7q0-3 2-3h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2zM3 10h18",
    monitor: "M4 3h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V5q0-2 2-2zM12 17v4m-5 0h10",
    mail: "M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2zM3 7l9 6 9-6",
    heart:
      "M12 21S2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-10 13-10 13zM6 11h3l2-3 2 6 2-3h3",
    leaf: "M21 3C18 6 4 1 4 13c0 9 15 10 17-4zM3 21 15 9",
    print: "M6 9V3h12v6m0 8h4V9H2v8h4m0-4h12v8H6zm12-2h1",
    check: "M4 12l5 5L20 6",
  };
  const icon = (name) =>
    '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    paths[name] +
    '"/></svg>';
  document.querySelectorAll("[data-icon]").forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (s) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[s],
    );
  const btn = (act, text, cls = "outline") =>
    `<button type="button" class="${cls}" data-act="${act}">${text}</button>`;
  const dialog = $("#dialog");
  let plan = Planner.empty(),
    personal,
    step = -1,
    mode = "family",
    selected = new Set(["card"]),
    last = null,
    issue = "",
    stale = false,
    timer,
    blocked = false;
  let payload = null;
  try {
    last = localStorage.getItem(key);
    if (last !== null) plan = Planner.parse(JSON.parse(last));
  } catch {
    blocked = true;
    issue =
      last !== null
        ? "本机旧数据无法识别，已暂停写入。请先从数据管理下载原文件。"
        : "浏览器存储不可用，修改仅在本页有效，请下载备份。";
  }
  function status() {
    $("#warning").hidden = !issue || !!personal;
    $("#warning").textContent = issue;
    $("#status").textContent = personal
      ? "示例模式"
      : issue
        ? "未保存，请先备份"
        : last === null
          ? "填写后自动保存在本机"
          : "已保存在本机";
  }
  function store(next = plan) {
    if (personal) return true;
    if (blocked || stale) return false;
    try {
      if (localStorage.getItem(key) !== last) {
        stale = true;
        issue = "其他窗口已更改记录。本页已暂停写入，请先备份当前内容，再刷新页面。";
        return false;
      }
      const raw = next === null ? null : JSON.stringify(next);
      if (raw === null) localStorage.removeItem(key);
      else localStorage.setItem(key, raw);
      last = raw;
      issue = "";
      return true;
    } catch {
      issue = "本次修改未保存。请检查存储权限与空间，并在关闭前下载备份。";
      return false;
    } finally {
      status();
    }
  }
  window.addEventListener("storage", (e) => {
    if (e.key === key || e.key === null) {
      stale = true;
      issue = "其他窗口可能已更改记录，请先备份本页再刷新。";
      status();
    }
  });
  window.addEventListener("beforeunload", (e) => {
    if (issue && !personal) {
      e.preventDefault();
      e.returnValue = true;
    }
  });
  function toast(text) {
    $("#toast").hidden = false;
    $("#toast").textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => ($("#toast").hidden = true), 2400);
  }
  function modal(title, html, wide = false) {
    dialog.className = wide ? "wide" : "";
    dialog.innerHTML = `<div class="dialogHead"><h2 id="dialogTitle">${title}</h2><button aria-label="关闭" data-act="close">${icon("close")}</button></div>${html}<p id="feedback" role="alert"></p>`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }
  dialog.addEventListener("close", () => {
    dialog.replaceChildren();
    payload = null;
  });
  function feedback(text) {
    $("#feedback").textContent = text;
  }
  const has = (id) => lines(plan, id).length > 0;
  function home() {
    const modules = topics.slice(0, -1);
    const count = modules.filter(([id]) => has(id)).length;
    $("#cards").innerHTML = modules
      .map(
        ([id, name, hint, symbol], i) =>
          `<a class="tile" href="#${id}"><span class="badge b${i}">${icon(symbol)}</span><div><h3>${name}</h3><p>${hint}</p></div>${has(id) ? '<span class="filled">已写</span>' : icon("right")}</a>`,
      )
      .join("");
    $("#progress").textContent = count
      ? `已记录 ${count} / 6 个主题，未填写的可以先留空。`
      : "六个主题，可以从任意一项开始。";
    $("#start").innerHTML = (count ? "继续规划" : "开始规划") + icon("right");
    $("#start").href = "#" + (modules.find(([id]) => !has(id))?.[0] || "summary");
  }
  function navigation() {
    $("#steps").innerHTML = topics
      .map(
        ([id, name, , symbol], i) =>
          `<a href="#${id}" ${i === step ? 'aria-current="step"' : ""}>${icon(symbol)}${name}${i < 6 && has(id) ? icon("check") : ""}</a>`,
      )
      .join("");
  }
  const read = (group, i) =>
    group === "digital" ? plan.digital[i] : group === "capsule" ? plan.letter.capsule : plan[group];
  function input(group, k, i = 0, custom) {
    const [label, opts, type] = custom || fields[group][k],
      v = read(group, i)?.[k] ?? "";
    const attrs = `spellcheck="false" data-field="${group}.${k}.${i}" autocomplete="off"`;
    let control;
    if (typeof opts === "object") {
      control = `<select ${attrs}>${group === "letter" ? "" : '<option value="">暂不选择</option>'}${Object.entries(
        opts,
      )
        .map(([x, t]) => `<option value="${x}" ${x === v ? "selected" : ""}>${t}</option>`)
        .join("")}</select>`;
    } else if (type === "area") {
      control = `<textarea ${attrs} rows="${k === "content" ? 8 : 3}" placeholder="${opts}">${esc(v)}</textarea>`;
    } else
      control = `<input type="${type || "text"}" ${attrs} value="${esc(v)}" placeholder="${opts}">`;
    return `<label class="field ${type === "area" ? "span" : ""}">${label}${control}</label>`;
  }
  const inputs = (g, i = 0, keys = Object.keys(fields[g])) =>
    keys.map((k) => input(g, k, i)).join("");
  const note = (text) => `<p class="note">${text}</p>`;
  const section = (html) => `<div class="form">${html}</div>`;
  const hints = [
    "可以只填一个称呼。把家人最需要知道的事放在这里。",
    "只记资料线索，不要填写证件号、完整卡号或密码。这是一份沟通清单，正式遗嘱请咨询律师。",
    "请勿填写密码、验证码或恢复密钥。实际处理方式以各平台的规则为准。",
    "先写下一个共同的画面，再写一句平时说不出口的话。",
    "这里只记录希望进一步讨论的意愿，不能作为医疗指示或捐献登记。拿不准的选项可以留空，和医生谈过再填。",
    "从你喜欢的纪念方式开始。实际安排请结合当地规定和家庭情况。",
    "打印前请逐项核对。可在系统打印窗口中选择「另存为 PDF」。",
  ];
  function form(id) {
    if (id === "card")
      return section(input("will", "name", 0, ["我的称呼", "姓名或昵称"]) + inputs("card"));
    if (id === "will")
      return (
        (plan.will.idcard
          ? note(
              "检测到旧版证件号。此字段仅随备份保存，不会打印。" +
                btn("forget", "移除证件号", "link"),
            )
          : "") + section(inputs(id))
      );
    if (id === "digital")
      return (
        (plan.digital.length ? plan.digital : [{}])
          .map(
            (_, i) =>
              `<fieldset><legend>账号 ${i + 1}</legend>${section(inputs(id, i))}${btn("remove-" + i, "移除这条记录", "link danger")}</fieldset>`,
          )
          .join("") + btn("add", "＋ 添加账号")
      );
    if (id === "letter")
      return (
        section(inputs(id, 0, ["to", "tone", "keywords"])) +
        btn("compose", "用本地模板生成草稿", "outline small") +
        section(input(id, "content")) +
        btn("print-letter", "单独打印信件", "link") +
        `<h2>时间胶囊</h2>${note("仅在信中注明开启时间，不会自动发送或锁定。")}${section(inputs("capsule"))}
 <h2>我心中的最后一天</h2>${section(inputs("lastDay"))}${btn("poem", "预览心愿卡", "outline small")}`
      );
    if (id === "summary") return summary();
    return section(inputs(id));
  }
  function editor() {
    const [id, title] = topics[step];
    navigation();
    $("#panel").innerHTML =
      `<div class="kicker">${step === 6 ? "分享与留存" : "主题 0" + (step + 1) + " / 06"}</div><h1>${title}</h1><p class="hint">${hints[step]}</p>${form(id)}
 <div class="flow">${step ? `<a class="link" href="#${topics[step - 1][0]}">${icon("left")}上一步</a>` : '<a class="link" href="#summary">直接预览</a>'}
 ${step < 6 ? `<a class="primary" href="#${topics[step + 1][0]}">${step === 5 ? "预览与打印" : "下一步"} ${icon("right")}</a>` : btn("data", "备份与管理", "outline")}</div>`;
    $("#steps [aria-current]").scrollIntoView({ block: "nearest", inline: "center" });
  }
  function route() {
    if (dialog.open) dialog.close();
    const id = location.hash.slice(1);
    if (id !== "summary") resetShare();
    step = topics.findIndex((t) => t[0] === id);
    if (personal && step < 0) {
      plan = personal;
      personal = null;
      resetShare();
    }
    $("#demo").hidden = !personal;
    $("#home").hidden = step >= 0;
    $("#editor").hidden = step < 0;
    document.title = step < 0 ? "临终规划师 · 给家人的一份清单" : topics[step][1] + " · 临终规划师";
    if (step < 0) {
      $("#panel").replaceChildren();
      home();
    } else editor();
    status();
    $("#content").focus({ preventScroll: true });
    window.scrollTo(0, 0);
    if (["topics", "guide", "faq"].includes(id)) document.getElementById(id).scrollIntoView();
  }
  function go(id) {
    if (location.hash === "#" + id) route();
    else location.hash = id;
  }
  function resetShare() {
    mode = "family";
    selected = new Set(["card"]);
  }
  window.addEventListener("hashchange", route);
  document.addEventListener("input", (e) => {
    const el = e.target;
    if (!el.dataset.field) return;
    const [group, k, i] = el.dataset.field.split(".");
    if (group === "digital" && !plan.digital.length) plan.digital.push({});
    read(group, i)[k] = el.value;
    if (group === "capsule" && el.value) {
      const other = k === "date" ? "event" : "date";
      plan.letter.capsule[other] = "";
      document.querySelector('[data-field="capsule.' + other + '.0"]').value = "";
    }
    store();
    navigation();
  });
  function compose() {
    if (plan.letter.content?.trim() && !confirm("使用模板替换当前信件正文？")) return;
    const { to = "spouse", tone = "warm", keywords } = plan.letter;
    const who = {
      spouse: "亲爱的",
      child: "亲爱的孩子",
      parent: "亲爱的爸妈",
      friend: "老朋友",
      sibling: "亲爱的手足",
    }[to];
    const [start, end] = {
      warm: [
        "有些话，见面时总觉得还有很多机会说。今天想把它们写下来。",
        "谢谢你陪我走过这么多日子。想我的时候，就做一件能让自己开心的小事吧。",
      ],
      plain: ["想跟你说说我一直记着的一件事。", "和你一起的日子，我很珍惜。好好吃饭，好好休息。"],
      humor: [
        "平时总嫌我话多，今天就允许我再多说几句吧。",
        "想我的时候，替我吃一顿喜欢的饭。甜点也别省。",
      ],
    }[tone];
    plan.letter.content = [
      who + "，",
      start,
      keywords?.trim() || "我很想念我们坐在一起，慢慢聊着家常的那些时光。",
      end,
      plan.will.name || "我",
    ].join("\n\n");
    store();
    editor();
    $('[data-field="letter.content.0"]').focus();
  }
  function printBlock(id, only = false) {
    const [_, name] = topics.find((t) => t[0] === id);
    let rows = lines(plan, id);
    if (only)
      rows = rows.filter(([k]) => !Object.values(fields.lastDay).some(([label]) => label === k));
    if (!rows.length) return "";
    return `<section><h3>${only ? "给家人的信" : name}</h3><dl>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl></section>`;
  }
  function preview() {
    const body = topics
      .slice(0, 6)
      .filter(([id]) => mode === "full" || selected.has(id))
      .map(([id]) => printBlock(id))
      .join("");
    return `<div class="paper"><h2>${personal ? "示例 · " : ""}${mode === "full" ? "我的完整规划" : "给家人的清单"}</h2><small>${new Date().toLocaleDateString("zh-CN")}　·　仅供沟通，不是法律文件或医疗指示</small>${body || note("还没有可预览的记录。请先填写内容，或选择其他主题。")}</div>
 <button class="primary" data-act="print" ${body ? "" : "disabled"}>${icon("print")}打印 / 保存 PDF</button>`;
  }
  function summary() {
    const options = topics
      .slice(0, 6)
      .map(
        ([id, name]) =>
          `<label><input type="checkbox" data-share="${id}" ${selected.has(id) ? "checked" : ""} >${name}</label>`,
      )
      .join("");
    return `<div class="switch">${["family", "full"].map((m, i) => `<button aria-pressed="${mode === m}" data-act="${m}">${i ? "完整版" : "家属版"}</button>`).join("")}</div>
 ${mode === "family" ? note("默认只包含联系卡。勾选其他主题会加入该主题全部内容，长清单会自动分页。") + `<div class="options">${options}</div>` : note("包含所有已填写的主题，可能有私密资料。请妥善保管文件。")}
 <div id="preview">${preview()}</div>`;
  }
  document.addEventListener("change", (e) => {
    const id = e.target.dataset.share;
    if (id) {
      if (e.target.checked) selected.add(id);
      else selected.delete(id);
      $("#preview").innerHTML = preview();
    }
  });

  function offer(org) {
    const storeLink =
      !org && /^https:\/\/[^\s/]+\//i.test(productUrl)
        ? '<a class="primary" target="_blank" rel="noopener noreferrer" href="' +
          esc(productUrl) +
          '">查看站外商品 ' +
          icon("up") +
          "</a>"
        : "";
    const subject = org ? "机构授权咨询｜家庭沟通手册" : "家庭版咨询｜家庭沟通手册";
    const body = org
      ? "你好，我想了解《我们找个时间聊一聊》的机构授权范围和报价。\r\n使用场景（选填）：\r\n预计份数（选填）："
      : "你好，我想了解《我们找个时间聊一聊》家庭版的价格、交付方式和售后说明。";
    modal(
      org ? "机构合作" : "家庭版手册",
      `<p class="price">${org ? "按使用人数与场次询价" : "建议体验价 ¥" + esc(price) + " / 家庭"}</p>
 <p>${org ? "含家庭手册和 2 页主持指南，提供 45 分钟活动流程与现场回应示例。请在邮件中说明预计人数、场次和印刷需求，确认授权后再分发。" : "8 页可打印 PDF，含谈话引导、联系卡、文件索引、照护提问、数字纪念、心愿页和复盘清单。供一个家庭自用，可重复打印。"}</p>
 ${note((storeLink ? "商品由第三方平台提供，价格、交付及售后以店铺页面为准。" : "目前仅接受咨询。请先确认报价、交付及售后条件。") + "本站不收款。邮件中请勿附带任何私人规划。")}
 <p>项目邮箱　<span class="address">${contact}</span></p>
 <div class="actions">${storeLink}<a class="${storeLink ? "outline" : "primary"}" href="mailto:${contact}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}">打开邮件草稿 ${icon("up")}</a>${btn("copy", "复制邮箱")}</div>`,
    );
  }
  function dataMenu() {
    if (personal) {
      modal(
        "示例模式",
        note("示例与个人数据隔离。退出示例后即可管理自己的记录。") + btn("exit", "返回我的规划"),
      );
      return;
    }
    modal(
      "数据管理",
      `<p>草稿以明文保存在当前浏览器。换设备、清缓存或结束隐私浏览前，请先做好备份。</p>
 ${blocked && last !== null ? btn("original", "下载无法识别的原文件") : ""}
 <div class="actions">${btn("protect", "加密备份", "primary")}${btn("plain", "明文备份")}</div>
 <h3>从备份恢复</h3><p>支持本站 JSON 备份和旧版文件，导入前会再次确认。</p>
 <label class="field">选择文件<input type="file" id="file" accept=".json,application/json"></label>
 <details><summary>播放本机音乐</summary><p>选择本机音频，关闭窗口后停止。不会上传或保存文件。</p>
 <label class="field">选择音频<input type="file" id="music" accept="audio/*"></label><audio controls hidden></audio></details>
 <div class="actions">${btn("clear", "清除本机记录", "link danger")}</div>`,
    );
  }
  let song;
  dialog.addEventListener("close", () => {
    if (song) {
      URL.revokeObjectURL(song);
      song = null;
    }
  });
  function download(text, label) {
    const a = document.createElement("a");
    a.download = "临终规划师-" + label + "-" + new Date().toISOString().slice(0, 10) + ".json";
    const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    a.href = url;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  function password(prompt) {
    return `<label class="field">${prompt}<input type="password" id="pass" autocomplete="off"></label>`;
  }
  function restorePrompt(data) {
    payload = data;
    const n = topics.slice(0, 6).filter(([id]) => lines(data, id).length).length;
    modal(
      "确认恢复备份",
      note(`识别到 ${n} 个有内容的主题。恢复后会替换当前全部记录，请确保已备份。`) +
        btn("restore", "替换当前记录", "primary") +
        " " +
        btn("close", "取消"),
    );
  }
  dialog.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (e.target.id === "music") {
      const audio = $("audio");
      if (song) URL.revokeObjectURL(song);
      audio.src = song = URL.createObjectURL(file);
      audio.hidden = false;
      return;
    }
    if (e.target.id !== "file") return;
    const fileInput = e.target;
    fileInput.value = "";
    if (file.size > 16 * 1024 * 1024) {
      feedback("文件过大，请选择 16 MB 以内的备份。");
      return;
    }
    try {
      const raw = JSON.parse((await file.text()).replace(/^\uFEFF/, ""));
      if (!fileInput.isConnected) return;
      if (raw.format === "end-planner/1") {
        payload = raw;
        modal("解密备份", password("输入备份口令") + btn("decrypt", "解密并检查", "primary"));
      } else restorePrompt(Planner.parse(raw));
    } catch {
      if (fileInput.isConnected) feedback("无法识别此备份的格式或版本。当前记录未更改。");
    }
  });
  async function crypt(action, button) {
    if (!crypto.subtle) return feedback("当前环境不支持加密，请在 HTTPS 站点使用。");
    const pass = $("#pass").value;
    if (action === "encrypt" && (pass.trim().length < 10 || $("#again").value !== pass))
      return feedback("请输入至少 10 位口令，并确认两次输入一致。");
    button.disabled = true;
    try {
      if (action === "encrypt") {
        const result = await Planner.seal(plan, pass);
        if (!button.isConnected) return;
        download(JSON.stringify(result), "加密备份");
        dialog.close();
      } else {
        const result = await Planner.open(payload, pass);
        if (button.isConnected) restorePrompt(result);
      }
    } catch {
      if (button.isConnected) feedback("操作失败，请检查口令、备份完整性与浏览器支持。");
    } finally {
      button.disabled = false;
    }
  }
  function displayPoem(theme = "dawn") {
    const items = lines(plan, "letter").filter(([label]) =>
      Object.values(fields.lastDay).some((f) => f[0] === label),
    );
    const card = items.map(([label, v]) => `<p><strong>${label}</strong>　${esc(v)}</p>`).join("");
    modal(
      "心愿卡",
      `<div class="poem ${theme}"><h2>${esc(plan.will.name || "我")}的最后一天</h2>${card || "<p>从一个时刻开始写吧。</p>"}</div><div class="actions">${["dawn", "sun", "night", "ink"].map((s, i) => btn("theme-" + s, ["晨雾", "暖阳", "星空", "水墨"][i], "outline small")).join("")}${btn("expand", "全屏阅读", "link")}</div>`,
    );
  }
  document.addEventListener("click", async (e) => {
    if (e.target.closest("dialog a[href^='#']")) dialog.close();
    const button = e.target.closest("[data-act]");
    if (!button) return;
    const action = button.dataset.act;
    if (action.startsWith("remove-")) {
      const i = Number(action.slice(7));
      if (
        !plan.digital.length ||
        !Object.values(plan.digital[i]).some(Boolean) ||
        confirm("移除这条账号记录？")
      ) {
        plan.digital.splice(i, 1);
        store();
        editor();
      }
      return;
    }
    if (action.startsWith("theme-")) {
      displayPoem(action.slice(6));
      return;
    }
    switch (action) {
      case "close":
        dialog.close();
        break;
      case "menu":
        modal("导航", $("header nav").innerHTML);
        break;
      case "demo":
        personal = plan;
        plan = Planner.sample();
        resetShare();
        go("summary");
        break;
      case "exit":
        dialog.close();
        go("home");
        break;
      case "poem":
        displayPoem();
        break;
      case "expand":
        dialog.classList.toggle("wide");
        button.textContent = dialog.classList.contains("wide") ? "退出全屏" : "全屏阅读";
        break;
      case "org":
        offer(true);
        break;
      case "family":
        if (step === 6) {
          mode = "family";
          editor();
        } else offer(false);
        break;
      case "full":
        mode = "full";
        editor();
        break;
      case "copy":
        try {
          await navigator.clipboard.writeText(contact);
          feedback("邮箱已复制。");
        } catch {
          feedback("请手动复制 " + contact);
        }
        break;
      case "compose":
        compose();
        break;
      case "add":
        if (plan.digital.length >= 1000) return toast("已达到 1000 条记录上限。");
        if (!plan.digital.length) plan.digital.push({});
        plan.digital.push({});
        store();
        editor();
        $('[data-field="digital.platform.' + (plan.digital.length - 1) + '"]').focus();
        break;
      case "forget":
        if (confirm("删除旧记录中的证件号？已导出的备份不受影响。")) {
          delete plan.will.idcard;
          store();
          editor();
        }
        break;
      case "print":
        window.print();
        break;
      case "print-letter":
        if (!plan.letter.content?.trim()) return toast("请先写下信的正文。");
        modal(
          "信件预览",
          `<div class="paper">${personal ? "示例" : ""}${printBlock("letter", true)}</div>${btn("print", "打印信件", "primary")}`,
        );
        break;
      case "data":
        dataMenu();
        break;
      case "original":
        download(last, "原始记录");
        break;
      case "plain":
        if (confirm("明文备份可被拿到文件的任何人阅读，确定继续？")) {
          download(JSON.stringify(plan, null, 2), "明文备份");
          dialog.close();
        }
        break;
      case "protect":
        modal(
          "加密备份",
          note(
            "使用独立口令，至少 10 位，建议用较长的随机口令。无法找回口令，务必单独保管。加密仅适用于下载文件。",
          ) +
            password("设置口令") +
            '<label class="field">重复口令<input id="again" type="password" autocomplete="off"></label>' +
            btn("encrypt", "下载加密文件", "primary"),
        );
        break;
      case "encrypt":
      case "decrypt":
        await crypt(action, button);
        break;
      case "restore":
        if (!store(payload))
          return feedback("无法保存新记录，原数据未更改。请检查存储或刷新页面。");
        plan = payload;
        resetShare();
        dialog.close();
        go("card");
        toast("已恢复备份");
        break;
      case "clear":
        if (!confirm("清除当前浏览器的全部规划记录？无法撤销，已下载的备份不受影响。")) return;
        if (blocked && last !== null && !stale) {
          try {
            if (localStorage.getItem(key) === last) blocked = false;
          } catch {}
        }
        if (!store(null)) return feedback("未能清除，请检查浏览器存储权限或刷新后再试。");
        plan = Planner.empty();
        resetShare();
        dialog.close();
        go("home");
        toast("本机记录已清除");
        break;
    }
  });
  route();
})();
