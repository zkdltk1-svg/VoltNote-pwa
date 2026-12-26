const { test } = require("node:test");
const assert = require("node:assert/strict");
const { chunks, initial, schedule, day } = require("../learning");
test("successful recall after 1, 3, 7 days, no early advancement", () => {
  let r = schedule(undefined, true, 100);
  for (const d of [101, 103, 107]) {
    assert.equal(r.due, d);
    assert.deepEqual(schedule(r, true, d - 1), r);
    r = schedule(r, true, d);
  }
  assert.equal(r.due, null);
  assert.deepEqual(schedule(r, false, 123), { due: 124, step: 0 });
});
test("uses local calendar days across year boundary", () => {
  assert.equal(
    day(new Date(2027, 0, 1, 0, 1)) - day(new Date(2026, 11, 31, 23, 59)),
    1,
  );
});
test("initials conceal numbers and abbreviations", () => {
  assert.equal(initial("한글 CT 12"), "ㅎㄱ •• ••");
});
test("longer keywords win and smaller numbers do not match within others", () => {
  const ans = "[구분]\n① 단어장 12\n② 단어 2";
  const lines = chunks(ans, "", ["단어", "단어장", "2"]);
  assert.deepEqual(
    lines
      .flat()
      .filter((x) => x.id != null)
      .map((x) => x.text),
    ["단어장", "단어", "2"],
  );
  assert.equal(lines.map((l) => l.map((t) => t.text).join("")).join("\n"), ans);
});
