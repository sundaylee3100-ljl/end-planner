"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const P = require("../end-planner/planner");
test("V2.5 records migrate without changing the source or printing ID numbers", () => {
  const old = {
    version: 3,
    will: { name: "小李", idcard: "private", other: "private-other" },
    medical: { ventilator: "short" },
    letter: { content: "家书", capsule: { date: null, event: "birthday" } },
    lastDay: { night: "家人" },
    funeral: { body: "bury" },
    digital: [{ platform: "照片", action: "transfer" }],
  };
  const next = P.parse(old);
  assert.equal(old.version, 3);
  assert.equal(next.will.idcard, "private");
  assert.deepEqual(P.lines(next, "card"), [["称呼", "小李"]]);
  assert.equal(P.lines(next, "letter").at(-1)[1], "家人");
  assert.equal(P.lines(next, "digital")[0][1].includes("移交给家人"), true);
  assert.equal(P.lines(next, "medical")[0][1], "希望短期使用");
  assert.equal(JSON.stringify(P.lines(next, "will")).includes('"private"'), false);
  assert.deepEqual(P.parse(next), next);
});
test("empty plans are empty and older partial records can be restored", () => {
  const next = P.parse({ version: 2, will: {}, letter: {} });
  assert.deepEqual(next, P.empty());
  for (const [id] of P.topics.slice(0, 6)) assert.deepEqual(P.lines(next, id), []);
});
test("reject invalid shape, future version, invalid date, unexpected values and excessive rows", () => {
  for (const bad of [
    null,
    {},
    [],
    { version: 4 },
    { version: 5, will: {} },
    { version: 3, digital: "x" },
    { version: 3, will: null },
    { version: 3, will: { name: {} } },
    { version: 3, letter: { capsule: { date: "2026-02-31" } } },
    { version: 3, medical: { place: "other" } },
    { version: 3, unknown: 1, will: {} },
    { version: 3, digital: Array(1001).fill({}) },
  ])
    assert.throws(() => P.parse(bad));
});
test("roundtrip encrypted data and reject a wrong passphrase", async () => {
  const plan = P.sample(),
    secret = "only-for-testing-123";
  const result = await P.seal(plan, secret);
  assert.equal(JSON.stringify(result).includes(plan.will.name), false);
  assert.deepEqual(await P.open(result, secret), plan);
  await assert.rejects(P.open(result, "incorrect-passphrase"));
});
