const { test } = require("node:test");
const assert = require("node:assert/strict");
const { grade } = require("../grading.js");
test("unordered items, no duplicate credit and manual review", () => {
  const q = { ans: "① 하나\n② 둘\n③ 셋\n④ 넷" };
  const s = { draft: "넷, 둘, 하 나, 하나" };
  assert.equal(grade(500, q, s).score, 75);
  assert.equal(grade(500, q, { ...s, adjust: { 2: true } }).score, 100);
  assert.equal(
    grade(500, q, { retain: { 0: true, 1: true, 3: true }, draft: "셋" }).score,
    100,
  );
  assert.equal(grade(500, q, {}).score, 0);
});
test("fixed slots and units", () => {
  const q = { fields: ["1.2[m]", "25[m]"], ans: "" };
  assert.equal(grade(94, q, { parts: ["25", "1.2"] }).earned, 0);
  assert.equal(grade(94, q, { parts: ["1.2m", "25"] }).earned, 2);
  assert.equal(grade(94, q, { parts: ["1.2mm", "2.5"] }).earned, 0);
});
test("limit credit to requested count", () => {
  const q = { ans: "A\nB\nC\nD" };
  assert.equal(grade(39, q, { draft: "D,A,B" }).score, 100);
  assert.equal(grade(39, q, { draft: "B,B,B" }).earned, 1);
});
test("polarity and negation", () => {
  const q = { ans: "극성 → 결과" };
  assert.equal(grade(0, q, { draft: "극성 일치" }).score, 50);
  assert.equal(grade(0, q, { draft: "극성이 같지 않다" }).score, 0);
  assert.equal(grade(0, q, { draft: "극성 불일치" }).score, 0);
});
test("delta connection: equivalent phrasing and reversed current ratio", () => {
  const q = { ans: "sample" };
  assert.equal(grade(1602, q, { draft: "상전류는 선전류의 1/√3" }).score, 100);
  assert.equal(grade(1602, q, { draft: "상전류는 선전류의 √3배" }).score, 0);
  assert.equal(grade(1601, q, { draft: "V결선 운전 불가능" }).score, 0);
});
