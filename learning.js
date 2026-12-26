// Dates are local calendar days. Adding hours would drift over DST changes.
const Learning = (() => {
  function day(date = new Date()) {
    return (
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
    );
  }
  function schedule(old, ok, today = day()) {
    if (!ok || !old) return { due: today + 1, step: 0 };
    if (old.due === null || old.due > today) return old;
    const gap = [2, 4][old.step];
    return { due: gap ? today + gap : null, step: old.step + 1 };
  }
  function initial(word) {
    return Array.from(word, (c) => {
      const n = c.charCodeAt(0) - 44032;
      if (n >= 0 && n < 11172)
        return "ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ"[Math.floor(n / 588)];
      return /\s/.test(c) ? c : "•";
    }).join("");
  }
  // Preserve original punctuation, numbering and all unmasked text.
  function chunks(answer, memo = "", focus = []) {
    let id = 0;
    const lines = answer.split("\n").map((line) => {
      if (/^\[[^\]]+\]$/.test(line.trim())) return [{ text: line }];
      if (focus.length) {
        let pos = 0;
        const output = [];
        while (pos < line.length) {
          let start = line.length,
            word = "";
          for (const candidate of focus) {
            if (!candidate) continue;
            let at = line.indexOf(candidate, pos);
            while (
              at >= 0 &&
              /[0-9.]/.test(candidate[0]) &&
              (/[0-9.]/.test(line[at - 1] || "") ||
                /[0-9]/.test(line[at + candidate.length] || ""))
            )
              at = line.indexOf(candidate, at + 1);
            if (
              at >= 0 &&
              (at < start || (at === start && candidate.length > word.length))
            ) {
              start = at;
              word = candidate;
            }
          }
          output.push({ text: line.slice(pos, start) });
          if (word) output.push({ text: word, id: id++ });
          pos = start + word.length;
        }
        return output;
      }
      return line.split(/(→|｜|,\s+|[①-⑳]|^\(\d+\))/).flatMap((part, k) => {
        if (k % 2) return [{ text: part }];
        const words = Array.from(
          part.matchAll(/[가-힣]+|[a-zA-Z]+\d*|\d+(?:[.,]\d+)*%?/g),
          (m) => {
            const text =
              m[0].replace(
                /(으로부터|한다\.?$|에서|으로|하고|하는|하므로|이므로|하여|에는|보다|이나|은|는|이|가|을|를|과|와|에|의|인)$/,
                "",
              ) || m[0];
            const score =
              (/\d/.test(text) ? 8 : 0) +
              (text.length > 1 && memo.includes(text) ? 6 : 0) +
              Math.min(5, text.length) -
              (/^(경우|있다|있도록|없다|하는|대한|한다|때문|있어|것|위해|것이다|다음|이상|있으면|시오|사용|같을|일치할|있고|방식|시키는|또는|있는|하도록|통하여)$/.test(
                text,
              )
                ? 10
                : 0);
            return { text, index: m.index, score };
          },
        );
        if (!words.length) return [{ text: part }];
        let picks = words
          .sort((a, b) => b.score - a.score)
          .slice(0, part.length > 28 ? 2 : 1)
          .sort((a, b) => a.index - b.index);
        let from = 0;
        const segments = [];
        for (const w of picks) {
          segments.push(
            { text: part.slice(from, w.index) },
            { text: w.text, id: id++ },
          );
          from = w.index + w.text.length;
        }
        return [...segments, { text: part.slice(from) }];
      });
    });
    if (!id) return [[{ text: answer, id: 0 }]];
    return lines;
  }
  // Keep just the active question in the lesson. A selection is a queue, not a stage.
  function focusSession(s) {
    if (!s || s.queue) return s;
    const current = s.list[s.pos];
    const queue = s.list.slice(s.pos + 1);
    // In older lessons, earlier cards had only been read, not tested.
    if (!s.quiz) queue.push(...s.list.slice(0, s.pos));
    return {
      ...s,
      list: [current],
      pos: 0,
      queue,
      examOnly: s.quiz && !s.typing,
    };
  }
  return { day, schedule, initial, chunks, focusSession };
})();
if (typeof module !== "undefined") module.exports = Learning;
