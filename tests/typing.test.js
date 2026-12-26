const { test } = require("node:test");
const assert = require("node:assert/strict");
const { compare, lines } = require("../typing");
test("typing ignores spacing and composes Korean, preserves symbols and units", () => {
  assert.equal(compare("한 글", "한글".normalize("NFD")).complete, true);
  assert.equal(compare("1 / √3", "1/√3").complete, true);
  assert.equal(compare("1 / √3", "1/3").wrong, true);
  assert.equal(compare("1mA", "1MA").wrong, true);
  assert.equal(compare("100", "10").wrong, false);
  assert.equal(compare("100", "1000").wrong, true);
  assert.equal(compare("의미", "의자").correct, 1);
});
test("headings and numbers stay out of the learner's copy", () => {
  assert.deepEqual(lines({ ans: "[구분]\n① 단어\n② 1/√3" }), [
    { group: "구분", text: "단어" },
    { group: "구분", text: "1/√3" },
  ]);
  assert.equal(lines({ ans: "②, ⑤, ⑦" })[0].text, "②, ⑤, ⑦");
  assert.deepEqual(
    lines({ fields: ["a", "b"] }).map((r) => r.text),
    ["a", "b"],
  );
  assert.equal(lines({ ans: "(1) 설명하시오. → 답안" })[0].text, "답안");
});
