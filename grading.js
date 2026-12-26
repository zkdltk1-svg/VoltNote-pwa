// A rubric is compiled locally from the learner's answer key.
// IDs refer to the fixed order of the two workbooks. No network calls.
const Grader = (() => {
  const circle = (n) => String.fromCodePoint(9312 + n);
  const bare = (s) =>
    s
      .trim()
      .replace(/^(?:[①-⑳]|\(\d{1,2}\)|\d{1,2}[.)](?!\d)|[-•] )\s*/, "")
      .replace(/\s*\(그 외\)\s*/g, "")
      .trim();
  const canonical = (s) =>
    s
      .normalize("NFC")
      .replace(/\s|\[|\]/g, "")
      .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
      .replace(/(?:루트|sqrt)\(([0-9]+)\)/gi, "√$1")
      .replace(/(?:루트|sqrt)(?=[0-9a-z(])/gi, "√")
      .replace(/델타|delta/gi, "△")
      .replace(/(?:ohm|옴)/gi, "Ω")
      .replace(/(?:mm\^?2(?!\d)|mm제곱)/gi, "mm²")
      .replace(/㎜/g, "mm")
      .replace(/㎟/g, "mm²")
      .replace(/㎸/g, "kV")
      .replace(/㎾/g, "kW")
      .replace(/밀리암페어/g, "mA")
      .replace(/킬로볼트/g, "kV")
      .replace(/볼트/g, "V")
      .replace(/암페어/g, "A")
      .replace(/(?<=\d)M(?=A|V|W|Ω)/g, "메가")
      .toLowerCase()
      .replace(/[。.]$/, "")
      .replace(/브흐홀[쯔츠]|부흐홀쯔|부흐홀츠|브흐홀쓰/g, "부흐홀츠")
      .replace(/인터록|인터락/g, "인터록")
      .replace(/스코트|스콧/g, "스콧")
      .replace(/브릿지/g, "브리지")
      .replace(/콘덴서|커패시터|축전기/g, "콘덴서")
      .replace(/서지보호기/g, "서지보호장치")
      .replace(/저감|감소|경감|줄이|줄어/g, "감소")
      .replace(/향상|증가|높이|높아|증대/g, "증가")
      .replace(/악화|저하/g, "저하")
      .replace(/배선용차단기/g, "배선차단기")
      .replace(/워너|웨너/g, "웨너")
      .replace(/메쉬/g, "메시")
      .replace(/(높|낮|적|크)(?:고|다|음|을것)$/, "$1다")
      .replace(/(?:입니다|이다|임)$/, "");
  const aliasGroups = [
    ["접지형계기용변압기", "GPT"],
    ["영상변류기", "ZCT"],
    ["계기용변압기", "PT", "VT"],
    ["변류기", "CT", "계기용변류기"],
    ["과전류계전기", "OCR"],
    ["부족전압계전기", "UVR"],
    ["과전압계전기", "OVR"],
    ["지락계전기", "GR"],
    ["단로기", "DS"],
    ["차단기", "CB"],
    ["부하개폐기", "LBS"],
    ["무정전전원공급장치", "무정전전원장치", "UPS"],
    ["서지보호장치", "SPD"],
    ["서지흡수기", "SA"],
    ["피뢰기", "LA"],
    ["누전차단기", "ELB"],
    ["배선차단기", "MCCB"],
    ["부흐홀츠계전기", "부흐홀츠릴레이"],
    ["변압비", "권수비"],
    ["청색", "파란색", "파랑"],
    ["녹색-노란색", "녹색과노란색", "녹황색", "녹색황색", "녹색노란색"],
    ["제3종", "3종"],
    ["감도", "민감성"],
    ["속도", "신속성", "신속도"],
    ["신뢰성", "신뢰도"],
    ["실리카겔", "실리카젤"],
    ["변류비", "CT비"],
    ["머레이루프법", "murrayloop법"],
    ["절연저항계", "메거", "메거법"],
    ["전압계", "볼트미터"],
  ];
  const aliases = new Map();
  for (const group of aliasGroups)
    for (const term of group)
      aliases.set(canonical(term), group.map(canonical));
  const units = {
    94: "m",
    110: "kv",
    136: "%",
    147: "m",
    149: "v",
    150: "v",
    152: "m",
    231: "v",
    232: "배",
    330: "kv",
    346: "a",
    377: "mm",
    380: "mm²",
    389: "m",
    392: "m",
    396: "m",
    423: "년",
    424: "년",
  };
  function same(value, answer, id, j = 0) {
    const v = canonical(value),
      a = canonical(answer);
    if (!v || !a) return false;
    if (
      v === a ||
      answer.split(" 또는 ").some((option) => canonical(option) === v)
    )
      return true;
    if (id === 330 && j === 0 && ["6.9", "7.5", "6.9kv", "7.5kv"].includes(v))
      return true;
    const unit =
      units[id] ||
      {
        369: ["kv", "kv", "kv", "사이클", "사이클", "사이클"],
        383: ["v", "v", "v", "hz"],
        425: Array.from({ length: 10 }, (_, n) => (n % 2 ? "일" : "회")),
      }[id]?.[j];
    const num = /^(\d+(?:\.\d+)?)(.*)$/;
    if (num.test(a) && num.test(v)) {
      const [, n, u] = a.match(num),
        [, m, w] = v.match(num);
      if (
        Number(n) === Number(m) &&
        (!u || !w || u === w) &&
        (u === w || unit === (u || w))
      )
        return true;
    }
    if (
      [117, 119, 120, 124, 125, 157, 216, 242, 297].includes(id) &&
      /^[a-z]+$/i.test(v) &&
      !/[a-z]/i.test(a)
    )
      return false;
    const base = a.replace(/\([a-z가-힣]+\)$/, "");
    if ([base, a].some((x) => x === v || aliases.get(x)?.includes(v)))
      return true;
    return false;
  }
  const comma = new Set([13, 68, 78, 139, 168, 275, 295, 417, 421]);
  const quotas = {
    39: [3],
    42: [4],
    121: [2],
    178: [1, 3],
    188: [3, 3],
    281: [3],
    304: [1, 2],
    306: [4],
    397: [2],
  };
  const heads = new Set([
    85, 86, 87, 92, 112, 171, 175, 178, 203, 211, 227, 248, 250, 282, 304, 309,
    315, 317, 347, 379, 391, 400,
  ]);
  // Short concept checks use conjunctions, with alternative spellings in each term.
  const keys = {
    1: [
      "자기소화|화재방지|난연",
      "코로나 임펄스",
      "소형 경량",
      "내습 내구 내진",
      "절연유 유지|점검|보수",
      "진동 소음",
      "단시간 과부하",
      "손실 감소",
      "가격|비용 비싸|고가|높",
      "충격파|서지 대책|낮|약",
      "접촉 위험|감전",
    ],
    2: [
      "열적열화|열열화",
      "전계열화|전기적열화",
      "응력열화|기계적열화",
      "환경열화",
    ],
    3: [
      "소형 경량",
      "절연 신뢰",
      "난연|자기소화 화재|연소",
      "절연유 유지|보수",
    ],
    4: [
      "철손 여자전류 적|감소",
      "자벽 결함 없",
      "판 얇",
      "포화자속 낮",
      "점적률 낮|나쁘",
      "압축응력 저하",
    ],
    10: [
      "상간단락 층간단락",
      "권선 철심 지락",
      "고저압|고압 혼촉",
      "권선 단선",
      "과부하 과열",
    ],
    15: ["내부고장 검출|보호|감지"],
    16: ["역률 저하|감소", "경부하", "부하 변동"],
    21: [
      "점도 낮 비열 크",
      "절연내력 크|높",
      "인화점 높 응고점 낮",
      "화학작용 없 침전물 없",
    ],
    22: ["절연유 팽창 수축 공기 출입|흡입|유출입"],
    24: ["흡습호흡기|콘서베이터|콘서베이터설치"],
    30: ["방열기 송풍기|팬 강제 냉각|통풍"],
    32: ["무부하 권수비 2차 전압 조정|조절"],
    34: ["전압강하 2차|부하 전압 일정|보상"],
    42: [
      "고효율 변압기",
      "운전대수 제어",
      "콘덴서 역률 개선",
      "최대수요전력 제어",
      "역률 우수|좋|높",
    ],
    53: ["부하전류 여자전류 2차 고전압 절연파괴"],
    54: ["보호범위 넓|확대|증가"],
    75: ["탭|tap 최소 동작전류", "레버|lever 동작시간"],
    79: ["차단기 차단용량", "보호계전기 정정", "전자력 추정|계산|산정"],
    96: ["단락|단자쇼트", "개방|개로 고전압"],
    130: ["허용전류", "전압강하", "기계적강도"],
    161: ["차단장치", "기동장치", "제어 보호"],
    164: ["결상", "역상", "단락", "지락", "회전자 구속"],
    180: [
      "선로정수 평형",
      "유도장해|유도장애 감소",
      "직렬공진 이상전압 방지",
      "전압강하 동일|평형|균등",
    ],
    181: ["코로나 손실", "통신선 유도", "코로나 잡음|소음", "전선 부식"],
    182: [
      "복도체|다도체",
      "굵은전선|전선굵기증가|전선직경증가",
      "가선금구 개선",
    ],
    195: [
      "전압 변성 조정",
      "전력 집중 분배",
      "조류 제어",
      "송배전 변전소 보호",
    ],
    198: ["비접지", "저항접지", "직접접지", "소호리액터접지|소호리액터"],
    221: ["접지전류 최대", "전위상승 허용", "대지저항률"],
    235: [
      "전류 크기|세기",
      "통전경로|전류경로",
      "통전시간|전류시간",
      "전원 종류",
    ],
    251: [
      "도체 전극 자체저항|전기저항",
      "접촉저항",
      "토양저항|대지저항|토양의전기저항",
    ],
    310: ["무효전력", "전압", "역률", "전류", "시간"],
    326: ["용단특성", "전차단특성", "단시간허용특성"],
    333: ["이상전압 대지 방전 속류 차단", "뇌전류 이상전압 보호"],
    336: ["애자 손상", "단자 볼트", "절연저항 측정|검사"],
    354: [
      "크기|전압 일치|같|동일",
      "위상 일치|같|동일",
      "파형 일치|같|동일",
      "주파수 일치|같|동일",
    ],
    401: [
      "운전개시 가동 절차 방법",
      "점검항목 점검표",
      "운전지침",
      "기기 단독 시운전 계획",
      "실가동 다이어그램|diagram",
    ],
    402: [
      "현장조건 부합|일치",
      "시공 가능",
      "다른사업|다른공정 상호부합|부합",
      "설계도서 누락 오류",
      "문제점 대책",
    ],
    403: [
      "안전관리 조직표",
      "안전보건 관리체제",
      "재해발생 현황",
      "산재 요양신청서 사본",
      "안전교육 실적",
    ],
    407: [
      "설계도서 검토",
      "설계변경 기술 검토",
      "설계변경 계약금액 심사",
      "기성 준공 검사",
      "발주자 기술 검토",
    ],
    408: [
      "설계변경 개요",
      "설계변경 도면",
      "설계설명서",
      "계산서",
      "수량산출서",
    ],
    409: [
      "하도급 현황",
      "인력 장비 투입",
      "작업계획서",
      "기자재 공급원 승인",
      "주간공정 계획 실적",
    ],
    410: ["안전관리조직", "교육실적", "안전점검실적"],
    413: [
      "시운전 일정",
      "시운전 항목 종류",
      "시운전 절차",
      "시험장비 확보 보정",
      "기계 기구 사용계획",
    ],
    420: [
      "설계감리 일지",
      "설계감리 지시부",
      "설계감리 기록부",
      "설계감리 요청서",
      "설계자 협의 기록",
    ],
  };
  keys[411] = keys[402].slice(0, 3);
  function compile(i, q, conditions = false) {
    const rows = [];
    let group = "",
      groupNo = 0;
    const put = (raw, opts = {}) => {
      const label =
        i === 421 ? raw.trim() : bare(raw.replace(/\(그 외\)/g, ""));
      if (label) rows.push({ label, group, groupNo, ...opts });
    };
    if (i === 0 || i === 900) {
      q.ans.split("\n").forEach((line, j) => {
        const [cond, effect] = bare(line).split(/\s*→\s*/);
        put(cond, { pair: j, kind: "condition" });
        if (effect && !conditions && i === 0)
          put(effect, { pair: j, kind: "effect" });
      });
    } else if (q.fields) {
      q.fields.forEach((v, j) => put(v, { slot: j, group: circle(j) }));
    } else if (comma.has(i)) {
      q.ans.split(/,\s*/).forEach((x) => put(x));
    } else if (i === 28) {
      q.ans.split("｜").forEach((x) => put(x));
    } else {
      const a = q.ans
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      a.forEach((line, n) => {
        if (
          /^\[[^\]]+\]$/.test(line) ||
          (heads.has(i) &&
            (/^[（(]\d+\)$/.test(line) ||
              line.endsWith("시오.") ||
              line.endsWith(":") ||
              (/^\(\d+\)/.test(line) &&
                /^[①-⑳]/.test(a[n + 1] || "") &&
                !line.includes("→") &&
                !line.includes(" : ") &&
                line.length < 55)))
        ) {
          group = bare(line).replace(/^\[|\]$|:$/g, "") || line;
          groupNo++;
          return;
        }
        if (i === 351) {
          line
            .split("→")
            .pop()
            .split(",")
            .forEach((x) => put(x));
          return;
        }
        if (i === 108) {
          line
            .split("—")
            .pop()
            .split(",")
            .forEach((x) => put(x));
          return;
        }
        if (i === 86 && n === 4) {
          line
            .split("→")
            .pop()
            .split(",")
            .forEach((x) => put(x));
          return;
        }

        const text = bare(line);
        if (text) put(text.replace(/^.*?(?:시오\.|인가\?|란\?)\s*→\s*/, ""));
      });
    }
    if (!rows.length) rows.push({ label: q.ans, group: "", groupNo: 0 });
    const groups = [...new Set(rows.map((r) => r.groupNo))].map((g, j) => {
      const indices = rows.flatMap((r, k) => (r.groupNo === g ? [k] : []));
      return {
        indices,
        need: Math.min(indices.length, quotas[i]?.[j] ?? indices.length),
      };
    });
    return { rows, groups, total: groups.reduce((s, g) => s + g.need, 0) };
  }
  const negative =
    /아니|않|없|불가|금지|부정|틀리|미일치|다르|상이|불일치|아님|안됨|안된다/;
  function keywordMatch(text, rule) {
    return rule
      .split(" ")
      .every((block) =>
        block.split("|").some((w) => text.includes(canonical(w))),
      );
  }
  function check(text, row, i, j) {
    const x = canonical(text),
      v = canonical(row.label);
    if (!x || !v) return 0;
    if (same(text, row.label, i, j)) return 3;
    if (i === 429) {
      const sequence = (value) =>
        value
          .replace(
            /[㉠-㉭]/g,
            (ch) => "ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ"[ch.codePointAt(0) - 0x3260],
          )
          .replace(/→|->|>/g, "");
      if (sequence(x) === sequence(v)) return 3;
    }
    if (i === 6 || i === 901 || i === 902 || (i >= 1600 && i <= 1605)) {
      const item = i >= 1600 ? i - 1600 : i === 902 ? j + 3 : j;
      const t = x.replace(/루트3|sqrt\(3\)|√\(3\)/g, "√3");
      const matches = [
        /(?:제?3|삼)고조파/.test(t) &&
          /순환/.test(t) &&
          /왜곡(?:되지않|이?없|방지|을?억제)|정현파/.test(t) &&
          !/순환하지않/.test(t),
        /v결선|브이결선/.test(t) && !/불가능|못|없|않|불가/.test(t),
        /상전류.*선전류.*(?:1\/√3|√3분의1)|상전류=선전류\/√3|선전류.*상전류.*√3배/.test(
          t,
        ) && !/부적합|아니|않/.test(t),
        /중성점/.test(t) && /불가|없|못|곤란|어렵/.test(t) && /지락/.test(t),
        /권수비|변압비/.test(t) && /순환전류/.test(t) && !/없|않/.test(t),
        /임피던스/.test(t) && /불평형|불균형/.test(t) && !/아니|않/.test(t),
      ];
      if (matches[item]) return 2;
    }
    if (row.slot != null) return 0;
    if (negative.test(x) && !negative.test(v)) return 0;
    if (i === 0) return 0;
    if (i === 421) return x === String(row.label.codePointAt(0) - 9311) ? 3 : 0;
    if (
      i === 354 &&
      (/불일치|다르|않|상이|반대|달라|같지/.test(x) ||
        (j === 0 && /위상|파형|주파수/.test(x) && !x.includes("크기")))
    )
      return 0;
    if (keys[i]?.[j]) return keywordMatch(x, keys[i][j]) ? 2 : 0;
    if (/\d|[=×%±<>→]/.test(v)) return 0;
    // Only propose long-form matches when several distinctive terms agree.
    const terms = [
      ...new Set(
        row.label
          .split(/[\s,·()]+/)
          .map((t) =>
            canonical(
              t.replace(
                /(으로부터|으로써|에서|으로|에는|하고|하여|되는|한다|한다\.|은|는|을|를|이|가|의|에|와|과|도)$/,
                "",
              ),
            ),
          )
          .filter(
            (t) =>
              t.length >= 2 &&
              !/^(경우|사용|대한|위한|위하여|하는|있는|있다|한다|하여|또는|기타|통해|것을|있도록|설명)$/.test(
                t,
              ),
          ),
      ),
    ];
    if (terms.length < 2) return 0;
    if (/증가|감소|저하|상승|높|낮|크다|작다|차단|방지|필요/.test(v)) {
      for (const w of [
        "증가",
        "감소",
        "저하",
        "상승",
        "높",
        "낮",
        "크다",
        "작다",
        "차단",
        "방지",
        "필요",
      ])
        if (v.includes(w) !== x.includes(w)) return 0;
    }
    return terms.every((t) => x.includes(t)) ? 1 : 0;
  }
  function paired(line, row) {
    const [left, right] = canonical(bare(line)).split(/→|->|⇒/);
    const subjects = [
      /극성/,
      /권수비|정격전압|변압비|전압비|턴수비/,
      /임피던스전압|%임피던스|퍼센트임피던스|임피던스강하|백분율임피던스|%z/,
      /저항.*리액턴스.*비|r[/:]x|저항.*비.*리액턴스/,
    ];
    if (
      !subjects[row.pair].test(left) ||
      subjects.filter((r) => r.test(left)).length !== 1
    )
      return 0;
    if (row.kind === "condition") {
      if (
        /불일치|미일치|않|아니|다르|상이|아님|달라|반대|안같|안일치|불필요|필요없|안된|일치하지|같지|동일하지/.test(
          left,
        )
      )
        return 0;
      return /일치|같|동일/.test(left) ? 2 : 0;
    }
    const effect = right ?? left;
    if (
      /없|아니|아님|발생하지|소손되지|증가하지|가열되지|불균형하지/.test(effect)
    )
      return 0;
    return [
      /권선.*(?:소손|소실|타버|연소)/,
      /권선.*(?:가열|과열|발열)/,
      /부하.*(?:불균|불평|불공평|분담.*(?:안|않))/,
      /위상차.*동손.*(?:증가|커지)/,
    ][row.pair].test(effect)
      ? 2
      : 0;
  }
  function grade(i, q, s = {}) {
    const { rows, groups, total } = compile(i, q, s.conditions);
    const draft = (s.draft || "").trim();
    const full = draft && canonical(draft) === canonical(q.ans);
    const lines =
      i === 421
        ? draft.split(/[,，\s]+/)
        : draft
            .split(/\n|;/)
            .flatMap((line) =>
              rows.some((row) => canonical(row.label) === canonical(bare(line)))
                ? [line]
                : line.split(/(?=[①-⑳])/),
            )
            .map((x) => x.trim())
            .filter(Boolean);
    const taken = new Set();
    const match = (line, j) =>
      i === 0 || i === 900
        ? paired(line, rows[j])
        : check(i === 421 ? line : bare(line), rows[j], i, j);
    rows.forEach((row, j) => {
      row.locked = !!s.retain?.[j];
      row.level =
        row.locked || full
          ? 3
          : row.slot != null
            ? check(s.parts?.[row.slot] || "", row, i, j)
            : 0;
    });
    if (!full && (i === 0 || i === 900)) {
      rows.forEach((row, j) => {
        if (
          lines.some(
            (l) => l.split(/[,;，]/).some((t) => match(t, j)) || match(l, j),
          )
        )
          row.level = 2;
      });
    } else if (!full && !q.fields) {
      const pieces = lines.flatMap((line) => {
        if (rows.length === 1 || rows.some((r, j) => match(line, j) === 3))
          return [line];
        if (
          rows.filter((r, j) => match(line, j) === 2).length === 1 &&
          line
            .split(/[,，]/)
            .every((t) => !rows.some((r, j) => match(t, j) >= 2))
        )
          return [line];
        return line.split(/[,，](?!\d{3}(?!\d))/).map((x) => x.trim());
      });
      const unique = [
        ...new Map(
          pieces.map((t) => [canonical(i === 421 ? t : bare(t)), t]),
        ).values(),
      ];
      for (let strength = 3; strength >= 1; strength--)
        unique.forEach((line, k) => {
          if (taken.has(k)) return;
          const j = rows.findIndex(
            (r, j) => !r.level && match(line, j) === strength,
          );
          if (j >= 0) {
            rows[j].level = strength;
            taken.add(k);
          }
        });
    }
    rows.forEach((row, j) => {
      row.ok = s.adjust?.[j] ?? row.level >= 2;
    });
    let earned = 0;
    for (const g of groups) {
      const hits = g.indices.filter((j) => rows[j].ok);
      earned += Math.min(hits.length, g.need);
      g.indices.forEach((j) => {
        rows[j].optional = hits.length >= g.need && !rows[j].ok;
      });
    }
    return {
      rows,
      groups,
      total,
      earned,
      score: Math.round((earned * 100) / total),
    };
  }
  return { grade, compile, same };
})();
if (typeof module !== "undefined") module.exports = Grader;
