// Text comparison for practice only. Final scores still use Grader.
const Typing = (() => {
  const stages = ["따라쓰기", "핵심어 채우기", "힌트 보고 쓰기", "실전 테스트"];
  function typedChar(ch) {
    if (/[①-⑳]/.test(ch)) return String(ch.codePointAt(0) - 9311);
    if (/[㉠-㉭]/.test(ch))
      return "ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ"[ch.codePointAt(0) - 0x3260];
    if (/[ⓐ-ⓩ]/.test(ch))
      return String.fromCharCode(97 + ch.codePointAt(0) - 0x24d0);
    return /[가-힣ㄱ-ㅎㅏ-ㅣA-Za-z0-9]/.test(ch) ? ch : "";
  }
  function compare(reference, value) {
    // The original expression stays visible. Only practice ignores notation.
    const clean = (s) =>
      Array.from(s.normalize("NFC")).flatMap((ch) => Array.from(typedChar(ch)));
    const target = clean(reference);
    let entry = value;
    if (reference.includes("√")) entry = entry.replace(/루트|sqrt/gi, "");
    if (reference.includes("△")) entry = entry.replace(/델타|delta/gi, "");
    if (reference.includes("Ω")) entry = entry.replace(/옴|ohm/gi, "");
    const actual = clean(entry);
    let correct = 0;
    while (correct < target.length && target[correct] === actual[correct])
      correct++;
    return {
      correct,
      total: target.length,
      wrong: correct < actual.length,
      complete: correct === target.length && correct === actual.length,
    };
  }
  function lines(q) {
    if (q.fields?.length)
      return q.fields.map((text, i) => ({
        text,
        group: String.fromCodePoint(9312 + i) + "번 빈칸",
      }));
    const rows = [];
    let group = "";
    for (const line of q.ans.split("\n")) {
      let raw = line.trim();
      if (/(?:시오\.|인가요[?]|인가[?])\s*→/.test(raw))
        raw = raw.split("→").slice(1).join("→").trim();
      if (/시오\.$/.test(raw)) {
        group = raw;
        continue;
      }
      if (!raw) continue;
      if (/^\[[^\]]+\]$/.test(raw)) {
        group = raw.slice(1, -1);
        continue;
      }
      const text = raw.replace(
        /^(?:[①-⑳]|\(\d+\))\s*(?=[가-힣a-zA-Z0-9%△])/,
        "",
      );
      rows.push({ text, group });
    }
    return rows.length ? rows : [{ text: q.ans, group: "" }];
  }
  function create({
    db,
    bank,
    save,
    study,
    start,
    esc,
    inputs,
    main,
    shuffle,
  }) {
    const current = () => bank[db.s.list[db.s.pos]];
    const chunks = (q) => {
      if (q.fields?.length)
        return q.fields.map((text, id) => [
          { text: String.fromCodePoint(9312 + id) + " " },
          { text, id },
        ]);
      return Learning.chunks(q.ans, q.memo, q.focus);
    };
    const words = (q) =>
      chunks(q)
        .flat()
        .filter((p) => p.id != null)
        .map((p) => p.text);
    const attr = (s) => esc(s).replaceAll('"', "&quot;");
    const source = () => lines(current())[db.s.line || 0];
    function copyMarkup(text, value) {
      const result = compare(text, value);
      let pos = 0;
      return Array.from(text.normalize("NFC"), (ch) => {
        const length = typedChar(ch).length;
        if (!length) return esc(ch);
        const status =
          pos + length <= result.correct
            ? "match"
            : pos <= result.correct
              ? result.wrong
                ? "mistake"
                : "cursor"
              : "";
        pos += length;
        return status
          ? '<span class="' + status + '">' + esc(ch) + "</span>"
          : esc(ch);
      }).join("");
    }
    function content(i) {
      const s = db.s,
        q = bank[i];
      const rail =
        '<div class="typeRail">' +
        stages
          .map(
            (name, j) =>
              '<span class="' +
              (j === s.stage ? "here" : j < s.stage ? "past" : "") +
              '">' +
              (j + 1) +
              " " +
              ["따라쓰기", "빈칸", "힌트", "실전"][j] +
              "</span>",
          )
          .join("") +
        "</div>";
      let body = "";
      if (s.stage === 0) {
        const rows = lines(q),
          row = source(),
          n = s.line || 0;
        body = `<div class="row"><b class="blue">모범 답안${row.group ? " · " + esc(row.group) : ""}</b><small>${n + 1} / ${rows.length}줄</small></div>
        <div class="copySource"></div>
        <textarea autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="따라쓰기" id="copyInput" placeholder="한글·영문·숫자만 입력하세요.">${esc(s.draft)}</textarea>
        <div class="typeStatus" role="status"></div>
        <details><summary>전체 답안과 암기 단서</summary><div class="explain">${esc(q.ans)}</div>${q.memo ? `<p class="blue">${esc(q.memo)}</p>` : ""}</details>`;
      } else if (s.stage === 1) {
        const rows = chunks(q);
        body = `<div class="row"><b class="blue">빈칸 채우기 · 기호 생략</b><button class="pill" onclick="writer.assist()">${s.help ? "정답 닫기" : "정답 보기"}</button></div>
        <div class="fillText">${rows.map((line) => "<div>" + line.map(({ text, id }) => (id == null ? esc(text) : `<input data-word="${id}" placeholder="${id + 1}" aria-label="핵심어 ${id + 1}" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="off" style="width:${Math.min(22, Math.max(5, text.length + 2))}em" value="${attr(s.parts?.[id] || "")}">`)).join("") + "</div>").join("")}</div>
        <div class="typeStatus" role="status"></div><div id="wordKey" ${s.help ? "" : "hidden"}>${words(
          q,
        )
          .map((x, j) => `<span>${j + 1}. ${esc(x)}</span>`)
          .join("")}</div>`;
      } else {
        const hints = [...new Set(words(q))];
        if (q.fields)
          hints.sort((a, b) => a.localeCompare(b, "ko", { numeric: true }));
        body =
          `<div class="guide"><b>핵심어 힌트${q.fields ? " · 가나다순" : ""}</b><p>${esc(hints.join(" · "))}</p></div><small>답안을 완성하고 연습 채점을 해보세요. 실전 점수에는 반영되지 않습니다.</small>` +
          inputs(s, q);
      }
      return '<section class="writing">' + rail + body + "</section>";
    }
    function assist() {
      db.s.help = !db.s.help;
      save();
      main.querySelector("#wordKey").hidden = !db.s.help;
      main.querySelector(".writing .pill").textContent = db.s.help
        ? "정답 닫기"
        : "정답 보기";
    }
    function actions() {
      const s = db.s,
        n = s.line || 0,
        last = s.pos === s.list.length - 1;
      if (s.stage === 2 && !s.open)
        return '<button class="soft" onclick="writer.step(true)">이전</button><button class="primary" onclick="db.s.open=true;study();document.querySelector(\'.comparison\').scrollIntoView({block:\'nearest\'})">연습 채점</button>';
      const next =
        s.stage === 0 && n < lines(current()).length - 1
          ? "다음 줄"
          : last
            ? stages[s.stage + 1] + " 시작"
            : "다음 문제";
      return (
        (s.stage || s.pos || n
          ? '<button class="soft" onclick="writer.step(true)">이전</button>'
          : "") +
        `<button id="writeNext" class="primary" onclick="writer.step()">${next}</button>`
      );
    }
    function step(back = false, skip = false) {
      const s = db.s;
      if (!back && !skip && s.stage < 2 && !complete()) return;
      if (back && s.stage === 2 && s.open) {
        s.open = false;
        delete s.adjust;
        study();
        return;
      }
      const offset = back ? -1 : 1;
      const line = (s.line || 0) + offset;
      if (s.stage === 0 && line >= 0 && line < lines(current()).length)
        s.line = line;
      else {
        s.pos += offset;
        if (s.pos < 0) {
          s.pos = s.list.length - 1;
          s.stage--;
        }
        if (s.pos === s.list.length) {
          s.pos = 0;
          s.stage++;
        }
        s.line = back && s.stage === 0 ? lines(current()).length - 1 : 0;
      }
      if (s.stage === 3)
        return start(shuffle(s.list), s.title, true, true, true);
      s.draft = "";
      s.parts = [];
      s.open = false;
      delete s.retain;
      delete s.adjust;
      delete s.help;
      study();
      if (!back)
        main
          .querySelector("#copyInput,[data-word],.slots input,textarea")
          ?.focus();
    }
    function complete() {
      const s = db.s;
      if (s.stage === 0) return compare(source().text, s.draft).complete;
      return words(current()).every(
        (w, i) => compare(w, s.parts?.[i] || "").complete,
      );
    }
    function refresh() {
      const s = db.s,
        status = main.querySelector(".typeStatus");
      if (!status) return;
      let ready = false;
      if (s.stage === 0) {
        const text = source().text,
          r = compare(text, s.draft);
        main.querySelector(".copySource").innerHTML = copyMarkup(text, s.draft);
        status.textContent = r.complete
          ? "✓ 따라쓰기 완료"
          : r.wrong
            ? r.correct === r.total
              ? "끝에 더 입력한 글자를 지워 주세요."
              : r.correct + 1 + "번째 글자부터 확인하세요."
            : `${r.correct} / ${r.total}자 · 공백과 기호 제외`;
        status.classList.toggle("error", r.wrong);
        ready = r.complete;
      } else {
        let hits = 0;
        const targets = words(current());
        main.querySelectorAll("[data-word]").forEach((input, j) => {
          const r = compare(targets[j], input.value);
          input.classList.toggle("hit", r.complete);
          input.setAttribute("aria-invalid", r.wrong);
          if (r.complete) hits++;
        });
        ready = hits === targets.length;
        status.textContent = ready
          ? "✓ 모두 맞혔어요"
          : hits + " / " + targets.length + "개 일치 · 공백과 기호 제외";
      }
      status.classList.toggle("success", ready);
      main.querySelector("#writeNext").disabled = !ready;
      main.querySelector(".writeSkip").hidden = ready;
    }
    function bind() {
      const s = db.s;
      if (s.open || !s.typing || s.quiz || s.stage >= 2) return;
      const fields = Array.from(
        main.querySelectorAll(
          ".study textarea,.study input[type=text],.study [data-word]",
        ),
      );
      if (!fields.length) return;

      fields.forEach((el, j) => {
        const edit = (e) => {
          if (s.stage === 0) s.draft = el.value;
          else (s.parts ??= [])[j] = el.value;
          if (el.dataset.composing || e.isComposing) return;
          save();
          refresh();
        };
        el.addEventListener("compositionstart", () => {
          el.dataset.composing = "1";
          main.querySelector("#writeNext").disabled = true;
        });
        el.addEventListener("compositionend", (e) => {
          delete el.dataset.composing;
          edit(e);
        });
        el.addEventListener("input", edit);
        el.addEventListener("keydown", (e) => {
          if (
            e.key !== "Enter" ||
            e.isComposing ||
            e.keyCode === 229 ||
            el.dataset.composing
          )
            return;
          e.preventDefault();
          if (complete()) step();
          else if (s.stage === 1) {
            const remaining = fields
              .slice(j + 1)
              .concat(fields.slice(0, j + 1));
            remaining
              .find((input) => !input.classList.contains("hit"))
              ?.focus();
          }
        });
      });
      main
        .querySelector(".buttons")
        .insertAdjacentHTML(
          "afterend",
          '<button class="writeSkip change" onclick="writer.step(false,true)">이번 연습 건너뛰기</button>',
        );
      refresh();
    }
    return { content, actions, step, bind, assist };
  }
  return { compare, lines, create, stages };
})();
if (typeof module !== "undefined") module.exports = Typing;
