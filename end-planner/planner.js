"use strict";
// Only known fields cross the storage boundary. Unknown backup formats must never
// silently replace an existing plan.
const Planner = (() => {
  const topics = [
    ["card", "家人联系卡", "先联系谁，重要文件在哪里", "people"],
    ["will", "资产与遗嘱要点", "整理资产线索和分配想法", "folder"],
    ["digital", "数字遗产", "账号、相册与数字纪念", "monitor"],
    ["letter", "给家人的信", "写一封信，记下心中的一天", "mail"],
    ["medical", "医疗与照护", "留下想和医生、家人讨论的事", "heart"],
    ["funeral", "告别安排", "记录仪式和纪念方式", "leaf"],
    ["summary", "预览与打印", "选择想分享的内容", "print"],
  ];
  const fields = {
    card: {
      contact: ["第一联系人", "称呼或关系，例如姐姐"],
      phone: ["联系方法", "电话或其他联系线索，可留空"],
      backup: ["备用联系人", "如果暂时联系不上，可以找谁？"],
      location: ["重要文件放在哪里", "例如书房的蓝色文件夹。只写线索，不填密码。", "area"],
      task: ["请先帮我做的一件事", "例如请邻居照看家里的猫", "area"],
    },
    will: {
      house: ["房产", "例如产权资料放在哪个文件夹", "area"],
      savings: ["存款与理财", "只记录机构或资料位置，不写账号或金额", "area"],
      insurance: ["保险", "保单放在哪里？如何找到服务机构？", "area"],
      other: ["其他资产", "还有什么需要让家人知道？", "area"],
      beneficiary: ["受益人与分配想法", "记录想和家人、律师进一步讨论的问题", "area"],
    },
    digital: {
      platform: ["平台名称", "例如微信、云相册"],
      account: ["账号提示", "只留提示，不写密码"],
      action: [
        "希望如何处理",
        { delete: "注销删除", transfer: "移交给家人", memorial: "转为纪念账号", keep: "保留不动" },
      ],
      note: ["备注", "例如先下载家庭照片"],
    },
    letter: {
      to: [
        "写给谁",
        { spouse: "伴侣", child: "子女", parent: "父母", friend: "挚友", sibling: "兄弟姐妹" },
      ],
      tone: ["语气", { warm: "温暖", plain: "平实", humor: "轻松" }],
      keywords: ["想说的话或回忆", "例如我们一起种的那棵枇杷树", "area"],
      content: ["信的正文", "可以直接写，也可以先生成一封草稿。", "area"],
    },
    capsule: {
      date: ["希望开启的日期", "", "date"],
      event: [
        "或选择一个时机",
        {
          "1y": "1 年后",
          "3y": "3 年后",
          "5y": "5 年后",
          "10y": "10 年后",
          birthday: "下一个生日",
        },
      ],
    },
    lastDay: {
      morning: ["清晨", "醒来时听见什么？"],
      forenoon: ["上午", "和谁在一起？"],
      noon: ["中午", "想吃什么？"],
      afternoon: ["下午", "想去哪里？"],
      dusk: ["傍晚", "想看什么风景？"],
      night: ["深夜", "最后想说什么？"],
    },
    medical: {
      cpr: ["心肺复苏", { yes: "希望进行", no: "不希望进行", depends: "视情况而定" }],
      ventilator: [
        "机械通气（呼吸机）",
        { yes: "希望使用", no: "不希望使用", short: "希望短期使用" },
      ],
      nutrition: ["人工营养与水分", { yes: "希望提供", no: "不希望提供", depends: "视情况而定" }],
      organ: ["器官捐献意愿", { yes: "愿意捐献", no: "不愿意捐献", partial: "希望部分捐献" }],
      place: ["希望在哪里接受照护", { hospital: "医院", home: "家中", hospice: "安宁疗护机构" }],
      note: ["想和医生讨论的问题", "例如我最关心的生活质量是什么？", "area"],
    },
    funeral: {
      body: ["遗体处理意愿", { cremate: "火化", bury: "土葬", other: "其他方式" }],
      ash: [
        "骨灰安置意愿",
        {
          cemetery: "墓地安葬",
          hall: "骨灰堂寄存",
          scatter: "撒入江河大海",
          tree: "树葬 / 花葬",
          home: "带回家中保存",
          other: "其他",
        },
      ],
      detail: ["具体安排", "例如希望安葬的地点", "area"],
      scale: [
        "仪式规模",
        {
          none: "不办仪式",
          small: "小范围（10 人以内）",
          medium: "中等（50 人以内）",
          large: "大型追悼会",
        },
      ],
      religion: [
        "文化或宗教仪式",
        {
          none: "无宗教仪式",
          buddhism: "佛教",
          christian: "基督教",
          islam: "伊斯兰教",
          folk: "传统民俗",
          other: "其他",
        },
      ],
      special: ["纪念方式与其他心愿", "喜欢的花、衣物、音乐，或希望家人一起做的事", "area"],
      budget: ["预算与费用线索", "可先留空，和家人了解当地实际报价后再填", "area"],
    },
  };
  const record = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  function check(ok) {
    if (!ok) throw Error("备份结构或版本不兼容，原数据未更改。");
  }
  function group(name, value, extra = []) {
    check(record(value));
    const allowed = { ...fields[name], ...Object.fromEntries(extra.map((k) => [k, []])) };
    const result = {};
    for (const [key, raw] of Object.entries(value)) {
      check(Object.hasOwn(allowed, key));
      if (name === "letter" && key === "capsule") continue;
      const v = raw === null && name === "capsule" ? "" : raw;
      check(typeof v === "string");
      const options = allowed[key][1];
      if (v && record(options)) check(Object.hasOwn(options, v));
      if (name === "capsule" && key === "date" && v) {
        check(
          /^\d{4}-\d\d-\d\d$/.test(v) &&
            Number.isFinite(Date.parse(v)) &&
            new Date(v).toISOString().slice(0, 10) === v,
        );
      }
      result[key] = v;
    }
    return result;
  }
  const empty = () => ({
    version: 4,
    card: {},
    will: {},
    digital: [],
    letter: { capsule: {} },
    medical: {},
    funeral: {},
    lastDay: {},
  });
  function parse(raw) {
    check(record(raw) && [1, 2, 3, 4].includes(raw.version));
    const plan = empty();
    check(Object.keys(raw).every((k) => Object.hasOwn(plan, k)));
    check(
      ["will", "medical", "funeral", "digital", "letter", "lastDay", "card"].some((k) =>
        Object.hasOwn(raw, k),
      ),
    );
    for (const key of ["card", "will", "letter", "lastDay", "medical", "funeral"]) {
      const extra = key === "will" ? ["name", "idcard"] : key === "letter" ? ["capsule"] : [];
      if (Object.hasOwn(raw, key)) plan[key] = group(key, raw[key], extra);
    }
    plan.letter.capsule = group(
      "capsule",
      raw.letter?.capsule === undefined ? {} : raw.letter.capsule,
    );
    if (raw.digital !== undefined) {
      check(Array.isArray(raw.digital) && raw.digital.length <= 1000);
      plan.digital = raw.digital.map((r) => group("digital", r));
    }
    return plan;
  }
  function entries(name, row) {
    return Object.entries(fields[name])
      .filter(([k]) => row[k]?.trim())
      .map(([k, [label, opts]]) => [label, record(opts) ? opts[row[k]] : row[k]]);
  }
  function lines(plan, id) {
    if (id === "digital")
      return plan.digital.flatMap((row, i) => {
        const parts = entries(id, row).map(([k, v]) => k + "：" + v);
        return parts.length ? [["账号 " + (i + 1), parts.join(" · ")]] : [];
      });
    if (id === "card")
      return [
        ...(plan.will.name?.trim() ? [["称呼", plan.will.name]] : []),
        ...entries(id, plan.card),
      ];
    if (id === "letter") {
      const { to, content, keywords, capsule } = plan.letter;
      return [
        ...(content?.trim() || keywords?.trim()
          ? [
              ["写给", fields.letter.to[1][to || "spouse"]],
              content?.trim() ? ["正文", content] : ["回忆", keywords],
            ]
          : []),
        ...entries("capsule", capsule),
        ...entries("lastDay", plan.lastDay),
      ];
    }
    return entries(id, plan[id]);
  }
  function sample() {
    return parse({
      version: 4,
      card: {
        contact: "姐姐",
        phone: "通讯录里的「大姐」",
        backup: "小姨",
        location: "书房第二层的蓝色文件夹",
        task: "请先帮我安顿好家里的猫。",
      },
      will: { name: "小林", insurance: "蓝色文件夹的第二个分隔页，留有保单和服务电话。" },
      digital: [{ platform: "云相册", action: "transfer", note: "把旅行照片备份给家人。" }],
      letter: {
        to: "parent",
        tone: "warm",
        keywords: "那棵枇杷树",
        content:
          "亲爱的爸妈，\n\n每次吃到枇杷，我都会想起院子里那棵树。谢谢你们留给我这么多甜甜的回忆。\n\n小林",
        capsule: { event: "birthday" },
      },
      lastDay: { morning: "听窗外的鸟鸣", dusk: "和家人沿湖散步" },
      medical: { note: "想了解照护期间如何让家人多陪伴我。" },
      funeral: { special: "希望大家带一张喜欢的照片来，讲讲那天的故事。" },
    });
  }
  const pack = (bytes) => {
    let s = "";
    for (let i = 0; i < bytes.length; i += 8192)
      s += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(s);
  };
  const unpack = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const encode = (s) => new TextEncoder().encode(s);
  async function derive(password, salt) {
    const base = await crypto.subtle.importKey("raw", encode(password), "PBKDF2", false, [
      "deriveKey",
    ]);
    return crypto.subtle.deriveKey(
      { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
  }
  async function seal(plan, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16)),
      iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await derive(password, salt);
    const data = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encode(JSON.stringify(plan)),
    );
    return {
      format: "end-planner/1",
      salt: pack(salt),
      iv: pack(iv),
      data: pack(new Uint8Array(data)),
    };
  }
  async function open(file, password) {
    check(
      file.format === "end-planner/1" &&
        [file.salt, file.iv, file.data].every((x) => typeof x === "string"),
    );
    const salt = unpack(file.salt),
      iv = unpack(file.iv);
    check(salt.length === 16 && iv.length === 12);
    const key = await derive(password, salt);
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, unpack(file.data));
    return parse(JSON.parse(new TextDecoder().decode(plain)));
  }
  return { topics, fields, empty, parse, lines, sample, seal, open };
})();
if (typeof module !== "undefined") module.exports = Planner;
