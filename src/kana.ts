export type Script = "Hiragana" | "Katakana";
export type Kana = { glyph: string; reading: string; sound: string; base: string; example?: string };
export type Skill = "arrange" | "study" | "write" | "read" | "listen" | "find" | "recall" | "dictation";
type Task = { glyph: string; skill: Skill };
type Evidence = { level: number; due: number; misses: number; confusedWith?: string; recovery?: boolean };
type Memory = Evidence & { skills?: Partial<Record<Skill, Evidence>>; lastPractice?: number };
export type Progress = {
  cards: Record<string, Memory>;
  session?: { queue: Task[]; group: string[]; reviews: string[]; mistakes: string[]; completed: number };
};
export const fresh: Progress = { cards: {} };

const rows = [
  ["あいうえお", "a i u e o"], ["かきくけこ", "ka ki ku ke ko"],
  ["さしすせそ", "sa shi su se so"], ["たちつてと", "ta chi tsu te to"],
  ["なにぬねの", "na ni nu ne no"], ["はひふへほ", "ha hi fu he ho"],
  ["まみむめも", "ma mi mu me mo"], ["やゆよ", "ya yu yo"],
  ["らりるれろ", "ra ri ru re ro"], ["わをん", "wa wo n"],
  ["がぎぐげご", "ga gi gu ge go"], ["ざじずぜぞ", "za ji zu ze zo"],
  ["だぢづでど", "da ji zu de do"], ["ばびぶべぼ", "ba bi bu be bo"],
  ["ぱぴぷぺぽ", "pa pi pu pe po"], ["ゔ", "vu"],
];
const small = [
  ["ゃ", "や", "きゃ", "kya"], ["ゅ", "ゆ", "きゅ", "kyu"], ["ょ", "よ", "きょ", "kyo"],
  ["っ", "つ", "きって", "kitte"], ["ぁ", "あ", "ふぁ", "fa"], ["ぃ", "い", "ふぃ", "fi"],
  ["ぅ", "う", "とぅ", "tu"], ["ぇ", "え", "ふぇ", "fe"], ["ぉ", "お", "ふぉ", "fo"],
  ["ゎ", "わ", "くゎ", "kwa"], ["ゕ", "か", "ゕ", "ka"], ["ゖ", "け", "ゖ", "ke"],
];
const chart = [
  { title: "Basic kana", lines: [
    ...rows.slice(0, 7).map(([glyphs]) => glyphs),
    "や ゆ よ", "らりるれろ", "わ   を", "ん    ",
  ] },
  { title: "Dakuten", lines: ["がぎぐげご", "ざじずぜぞ", "だぢづでど", "ばびぶべぼ", "  ゔ  "] },
  { title: "Handakuten", lines: ["ぱぴぷぺぽ"] },
  { title: "Small kana", lines: ["ぁぃぅぇぉ", "ゃ ゅ ょ", "  っ  ", "ゎ    ", "ゕ  ゖ "] },
];

export function kanaChart(script: Script, visible: Kana[]) {
  const byGlyph = new Map(visible.map(item => [item.glyph, item]));
  return chart.map(({ title, lines }) => ({
    title,
    lines: lines.map(line => Array.from(line, ch => ch === " " ? undefined : byGlyph.get(convertKana(script, ch))))
      .filter(line => line.some(Boolean)),
  })).filter(section => section.lines.length);
}

function convertKana(script: Script, value: string) {
  return script === "Hiragana" ? value : Array.from(value, ch => String.fromCharCode(ch.charCodeAt(0) + 96)).join("");
}

export function alphabet(script: Script): Kana[] {
  const convert = (s: string) => convertKana(script, s);
  const regular = rows.flatMap(([letters, readings]) => Array.from(letters, (ch, i) => ({
    glyph: convert(ch), reading: readings.split(" ")[i], base: convert(ch === "ゔ" ? "う" : ch),
    sound: ch === "を" ? "お" : ch === "ぢ" ? "じ" : ch === "づ" ? "ず" : ch,
  })));
  return [...regular, ...small.map(([ch, base, example, reading]) => ({
    glyph: convert(ch), base: convert(base), example: convert(example), reading,
    sound: example.length === 1 ? base : example,
  }))];
}
export function status(card: Memory | undefined, now: number) {
  if (!card) return "New";
  if (!card.level) return "Learning";
  if (card.due <= now) return "Review";
  return masterySkills.every(skill => (card.skills?.[skill]?.level ?? 0) >= 3) ? "Learned" : "Learning";
}

const day = 86400000;
const intervals = [0, day, 3 * day, 7 * day, 14 * day, 30 * day, 60 * day];
const core: Skill[] = ["write", "read", "listen", "recall"];
const masterySkills: Skill[] = [...core, "find", "dictation"];

export function acceptsReading(item: Kana, input: string, listening: boolean) {
  const reading = input.trim().normalize("NFKC").toLowerCase();
  const variants: Record<string, string[]> = {
    shi: ["si"], chi: ["ti"], tsu: ["tu"], fu: ["hu"], ji: ["zi"], n: ["nn"],
  };
  return reading === item.reading || !!variants[item.reading]?.includes(reading)
    || (item.reading === "wo" && reading === "o")
    || (listening && item.reading === "o" && reading === "wo")
    || ("ぢヂ".includes(item.glyph) && reading === "di")
    || ("づヅ".includes(item.glyph) && reading === "du");
}

export function distractors(item: Kana, pool: Kana[], confusedWith?: string) {
  const similar = ["あお", "ぬめ", "れねわ", "さき", "るろ", "はほ", "シツ", "ソン", "クケ", "フワウ", "スヌ", "チテ"];
  const pair = similar.find(group => group.includes(item.glyph));
  function priority(k: Kana) {
    if (k.glyph === confusedWith) return 3;
    if (pair?.includes(k.glyph)) return 2;
    return Number(k.reading.slice(-1) === item.reading.slice(-1));
  }
  const options: Kana[] = [];
  for (const candidate of [...pool].sort((a, b) => priority(b) - priority(a))) {
    if ([item, ...options].some(k => k.sound === candidate.sound || k.reading === candidate.reading)) continue;
    options.push(candidate);
    if (options.length === 3) break;
  }
  return options;
}

function reviewSkills(card: Memory, now: number): Skill[] {
  if (!card.skills) return [...core];
  const skills = Object.keys(card.skills) as Skill[];
  const ranked = skills.sort((a, b) => {
    const left = card.skills![a]!, right = card.skills![b]!;
    return left.due - right.due || right.misses - left.misses || left.level - right.level;
  });
  const due = ranked.filter(skill => card.skills![skill]!.due <= now);
  const selected = due.length ? due : ranked.slice(0, 2);
  for (const skill of core) if (!card.skills[skill]) selected.push(skill);
  // Introduce unaided listening and reverse recognition after the first lesson.
  if (!card.skills.dictation && selected.includes("listen")) selected.push("dictation");
  if (!card.skills.arrange && selected.includes("read")) selected.push("arrange");
  if (!card.skills.find && selected.includes("read")) selected.push("find");
  return selected;
}

export function plan(letters: readonly { glyph: string }[], progress: Progress, now: number, reviewOnly = false): Progress {
  if (progress.session) return progress;
  const cards = { ...progress.cards };
  const glyphs = letters.map(item => item.glyph);
  const group = reviewOnly ? [] : glyphs.filter(g => !cards[g]?.level).slice(0, 4);
  const ranked = glyphs.filter(g => cards[g]?.level).sort((a, b) =>
    cards[a].due - cards[b].due || cards[b].misses - cards[a].misses);
  const due = ranked.filter(g => cards[g].due <= now);
  const optional = ranked.filter(g => cards[g].due > now).sort((a, b) =>
    (cards[a].lastPractice ?? 0) - (cards[b].lastPractice ?? 0));
  const reviews = group.length ? due.slice(0, 2) : (due.length ? due : optional).slice(0, 4);
  if (!group.length && !reviews.length) return progress;
  for (const glyph of group) cards[glyph] ??= { level: 0, due: 0, misses: 0 };
  const queue: Task[] = [];
  const work = reviews.map(glyph => ({ glyph, skills: reviewSkills(cards[glyph], now) }));
  function insertReviews() {
    for (const { glyph, skills } of work) {
      const skill = skills.shift();
      if (skill) queue.push({ glyph, skill });
    }
  }
  insertReviews();
  for (const glyph of group) queue.push({ glyph, skill: "study" }, { glyph, skill: "write" });
  for (const skill of ["read", "arrange", "listen", "recall"] as const) {
    insertReviews();
    const order = skill === "listen" ? [...group.slice(2), ...group.slice(0, 2)] : group;
    for (const glyph of order) queue.push({ glyph, skill });
  }
  while (work.some(entry => entry.skills.length)) insertReviews();
  return { cards, session: { queue, group, reviews, mistakes: [], completed: 0 } };
}

export function answer(progress: Progress, correct: boolean, now: number, confusedWith?: string): Progress {
  const session = progress.session;
  if (!session) return progress;
  const [task, ...queue] = session.queue;
  const { glyph, skill } = task;
  const card = progress.cards[glyph];
  const mistakes = [...session.mistakes];
  const cards = { ...progress.cards };
  if (skill !== "study") {
    const skills = { ...card.skills };
    const previous = skills[skill] ?? { level: 0, due: 0, misses: 0 };
    const pending = queue.some(t => t.glyph === glyph && t.skill === skill);
    if (!correct) {
      mistakes.push(glyph);
      skills[skill] = { level: 0, due: 0, misses: previous.misses + 1, confusedWith: confusedWith ?? previous.confusedWith };
      queue.splice(Math.min(3, queue.length), 0, task);
      if (skill !== "write" && !pending) queue.push(task);
    } else if (!pending && previous.due <= now) {
      // A short recovery check restarts the daily schedule without earning a spaced pass.
      const retry = !previous.level && previous.misses > 0;
      const level = previous.recovery ? 1 : Math.min(6, previous.level + 1);
      const delay = retry ? 10 * 60000 : intervals[level];
      skills[skill] = { ...previous, level, recovery: retry, due: now + delay };
    }
    const evidence = Object.values(skills);
    const unfinished = queue.some(t => t.glyph === glyph);
    cards[glyph] = {
      skills, misses: card.misses + Number(!correct), lastPractice: now,
      level: unfinished ? 0 : Math.min(...evidence.map(s => s.level)),
      due: Math.min(...evidence.map(s => s.due)),
    };
  }
  return { cards, session: queue.length ? { ...session, queue, mistakes, completed: session.completed + Number(correct) } : undefined };
}

export function padPoint(x: number, y: number, width: number, height: number) {
  return { x: x * 109 / width, y: y * 109 / height };
}

export type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

// KanjiVG mixes absolute, relative and smooth cubic segments within a stroke.
export function strokePoints(path: string, small = false, kanji = false) {
  const tokens = path.match(/[a-zA-Z]|-?(?:\d*\.)?\d+/g) ?? [];
  let x = Number(tokens[1]), y = Number(tokens[2]);
  let controlX = x, controlY = y;
  const points = [{ x, y }];
  let command = "";
  let index = 3;
  while (index < tokens.length) {
    if (/[a-z]/i.test(tokens[index])) command = tokens[index++];
    if (!/^[cCsS]$/.test(command)) return [];
    const absolute = command === command.toUpperCase();
    const smooth = command === "s" || command === "S";
    const delta = (origin: number) => Number(tokens[index++]) - (absolute ? origin : 0);
    const a = smooth ? x - controlX : delta(x);
    const b = smooth ? y - controlY : delta(y);
    const c = delta(x), d = delta(y), dx = delta(x), dy = delta(y);
    if (![a, b, c, d, dx, dy].every(Number.isFinite)) return [];
    controlX = x + c;
    controlY = y + d;
    for (let i = 1; i <= 12; i++) {
      const t = i / 12;
      const u = 1 - t;
      points.push({ x: x + 3*u*u*t*a + 3*u*t*t*c + t*t*t*dx, y: y + 3*u*u*t*b + 3*u*t*t*d + t*t*t*dy });
    }
    x += dx;
    y += dy;
  }
  if (kanji) return points;
  // Widen the guide around the pad centre. Touch samples stay in native pad coordinates.
  return points.map(point => {
    const x = small ? point.x * 0.7 + 17 : point.x;
    return { x: 54.5 + (x - 54.5) * 1.06, y: small ? point.y * 0.7 + 25 : point.y };
  });
}

function sample(points: Point[]) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + distance(points[i - 1], points[i]));
  const length = lengths[lengths.length - 1];
  let end = 1;
  const samples = Array.from({ length: 21 }, (_, i) => {
    const target = length * i / 20;
    while (end < points.length - 1 && lengths[end] < target) end++;
    const a = points[end - 1], b = points[end];
    const t = (target - lengths[end - 1]) / (lengths[end] - lengths[end - 1] || 1);
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
  });
  return { length, samples };
}

export function matchesStroke(expected: Point[], drawn: Point[]) {
  if (drawn.length < 2) return false;
  const guide = sample(expected), line = sample(drawn);
  if (line.length < guide.length * 0.55 || line.length > guide.length * 1.65) return false;
  const tolerance = Math.min(11, 3 + guide.length * 0.23);
  const errors = line.samples.map((p, i) => distance(p, guide.samples[i]));
  const reverseError = line.samples.reduce((sum, p, i) => sum + distance(p, guide.samples[20 - i]), 0);
  const total = errors.reduce((a, b) => a + b);
  return total < reverseError && Math.max(...errors) <= tolerance * 1.65 && total / errors.length < tolerance;
}
