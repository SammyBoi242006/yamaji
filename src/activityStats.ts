import type { Session } from "./study";

export const ranges = ["7 days", "4 weeks", "All time"] as const;
export type Range = typeof ranges[number];
export type Interval = { start: number; end: number; label: string };
type Activity = { time: number; kind: "quizzes" | "lessons" | "other" };
export const inPeriod = (time: number, period: Pick<Interval, "start" | "end">) => time >= period.start && time < period.end;

function intervals(range: Range, first: Date, today: Date): Interval[] {
  const year = today.getFullYear(), month = today.getMonth(), day = today.getDate();
  const daysAgo = (n: number) => new Date(year, month, day - n);
  const months = (year - first.getFullYear()) * 12 + month - first.getMonth() + 1;
  const all = range === "All time";
  const weekly = range === "4 weeks";
  // Calendar boundaries keep late-night sessions in their local day across DST.
  const span = all ? Math.ceil(months / 7) : weekly ? 7 : 1;
  const count = all ? Math.ceil(months / span) : weekly ? 4 : 7;
  return Array.from({ length: count }, (_, i) => {
    const offset = (count - i) * span;
    const start = all ? new Date(year, month + 1 - Math.min(months, offset), 1) : daysAgo(offset - 1);
    const end = i === count - 1 ? daysAgo(-1) :
      all ? new Date(year, month + 1 - offset + span, 1) : daysAgo(offset - span - 1);
    const label = weekly ? "Week " + (i + 1) : all && span >= 12 ? String(start.getFullYear()) :
      start.toLocaleDateString("en-US", all ? { month: "short" } : { weekday: "short" });
    return { start: start.getTime(), end: end.getTime(), label };
  });
}

export function activityStats(history: Session[], records: Record<string, number>, learner: string, range: Range, today: Date) {
  const sessions = history.filter(s => (!s.learner || s.learner === learner) && s.time <= today.getTime());
  const events: Activity[] = sessions.map(({ time }) => ({ time, kind: "quizzes" }));
  for (const [key, time] of Object.entries(records)) {
    if (time <= today.getTime()) events.push({ time, kind: /^(smart|pairs|reviews|card):/.test(key) ? "other" : "lessons" });
  }
  const first = new Date(events.reduce((t, e) => Math.min(t, e.time), today.getTime()));
  const buckets = intervals(range, first, today).map(period => {
    const counts = { quizzes: 0, lessons: 0, other: 0 };
    const days = new Set<string>();
    for (const event of events) {
      if (!inPeriod(event.time, period)) continue;
      counts[event.kind]++;
      days.add(new Date(event.time).toDateString());
    }
    return { ...period, ...counts, days: days.size, total: counts.quizzes + counts.lessons + counts.other };
  });
  return { buckets, sessions };
}

export function durationText(seconds: number) {
  if (seconds < 60) return seconds + "s";
  const minutes = Math.floor(seconds / 60);
  if (minutes >= 60) return Math.floor(minutes / 60) + "h " + (minutes % 60) + "m";
  return minutes + "m" + (seconds % 60 ? " " + (seconds % 60) + "s" : "");
}
