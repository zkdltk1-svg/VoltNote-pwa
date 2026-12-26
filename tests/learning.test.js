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
test("focus a single question and keep the selection in order", () => {
  const { focusSession } = require("../learning");
  const session = focusSession({ list: [6, 8, 10], pos: 0, quiz: false });
  assert.deepEqual(session.list, [6]);
  assert.deepEqual(session.queue, [8, 10]);
  assert.deepEqual(focusSession(session), session);
});
test("migrate unfinished lessons without losing typed text or previous cards", () => {
  const { focusSession } = require("../learning");
  const active = {
    list: [0, 2, 4, 6],
    pos: 2,
    stage: 0,
    line: 1,
    typing: true,
    quiz: false,
    draft: "작성중",
  };
  const moved = focusSession(active);
  assert.deepEqual(moved.list, [4]);
  assert.equal(moved.pos, 0);
  assert.equal(moved.line, 1);
  assert.equal(moved.draft, active.draft);
  assert.deepEqual(moved.queue, [6, 0, 2]);
  const quiz = focusSession({ ...active, quiz: true, typing: false });
  assert.deepEqual(quiz.queue, [6]);
  assert.equal(quiz.examOnly, true);
});
