export interface GithubContribution {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface GithubCalendarData {
  grid: GithubContribution[][];
  totalContributions: number;
  mostActiveDay?: GithubContribution;
  activeWeeks: number;
  currentYear: number;
}

export const calendarDate = (date: string) => new Date(date + "T00:00:00Z");
const keySteps: Partial<Record<string, number>> = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1 };

export function calendarKeyIndex(index: number, count: number, key: string) {
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  const move = keySteps[key];
  return move === undefined ? null : Math.max(0, Math.min(count - 1, index + move));
}

const baseHeight = .115;
const heightRange = 2.62;

export function contributionColumns(weeks: GithubContribution[][]) {
  const maximum = weeks.reduce((peak, week) => week.reduce((value, day) => Math.max(value, day.count), peak), 1);
  return weeks.flatMap((week, x) => week.map(day => {
    const intensity = Math.sqrt(day.count / maximum);
    return { day, x, z: calendarDate(day.date).getUTCDay(), intensity, height: baseHeight + intensity * heightRange };
  }));
}

export type ContributionColumn = ReturnType<typeof contributionColumns>[number];

// A rolled orthographic camera keeps the chronological axis horizontal.
function sculptureView(x: number, y: number, z: number) {
  const length = Math.hypot(x, y, z);
  const vertical = Math.hypot(y, z);
  const eye = { x: x / length, y: y / length, z: z / length };
  const up = { x: 0, y: z / vertical, z: -y / vertical };
  const right = { x: vertical / length, y: up.z * eye.x, z: -up.y * eye.x };
  return { eye, up, right, left: .88, floor: 6.05, tail: 4.08 };
}

export const contributionView = sculptureView(-.49, .75, .65);
export const contributionMonthOffset = contributionView.left + contributionView.right.z / contributionView.right.x * 6.58;

export function contributionFit(width: number, weekCount: number, inspect: boolean) {
  const units = weekCount + contributionView.tail;
  const fit = width / units;
  const pitch = inspect ? Math.max(15.25,fit) : fit;
  return { pitch, height: Math.max(66,pitch * 8.7), boardWidth: inspect ? Math.ceil(pitch * units) : width };
}

export function contributionMonths(weeks: GithubContribution[][]) {
  const months: { date: string; week: number }[] = [];
  for (const [week, days] of weeks.entries()) {
    for (const day of days) {
      if (months.at(-1)?.date.slice(0, 7) !== day.date.slice(0, 7)) {
        months.push({ date: day.date, week });
      }
    }
  }
  return months;
}

export function contributionAnchor(column: ContributionColumn) {
  const y = column.height * .68;
  const { right, up } = contributionView;
  return {
    x: contributionView.left + column.x + (right.y * y + right.z * column.z) / right.x,
    y: -contributionView.floor - (up.y * y + up.z * column.z) / right.x,
  };
}

const attribute = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

export function parsePublicCalendar(html: string): GithubCalendarData | null {
  const graph = /<div\b[^>]*\sdata-graph-url="[^"]+"[^>]*>/.exec(html)?.[0];
  if (!graph) return null;
  const start = attribute(graph, "data-from")?.split(" ")[0];
  const end = attribute(graph, "data-to")?.split(" ")[0];

  const counts = new Map<string, number>();
  for (const match of html.matchAll(/<tool-tip\b([^>]*)>([^<]*)<\/tool-tip>/g)) {
    const forId = attribute(match[1], "for");
    if (!forId?.startsWith("contribution-day-component-")) continue;
    const count = /^\s*(No|\d{1,3}(?:,\d{3})+|\d+)\s+contributions?\b/i.exec(match[2])?.[1];
    if (!count || counts.has(forId)) return null;
    counts.set(forId, count.toLowerCase() === "no" ? 0 : Number(count.replaceAll(",", "")));
  }

  const days: GithubContribution[] = [];
  for (const match of html.matchAll(/<td\b[^>]*\sid="contribution-day-component-[^"]+"[^>]*>/g)) {
    const id = attribute(match[0], "id");
    const date = attribute(match[0], "data-date");
    const level = attribute(match[0], "data-level");
    const count = id ? counts.get(id) : undefined;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || count === undefined || !Number.isSafeInteger(count)
      || !level || !/^[0-4]$/.test(level)) return null;
    days.push({ date, count, level: Number(level) as GithubContribution["level"] });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  const first = days[0];
  const last = days.at(-1);
  if (!first || !last || first.date !== start || last.date !== end) return null;

  const weeks: GithubContribution[][] = [];
  let mostActiveDay = first;
  let totalContributions = 0;
  let previousDay: number | undefined;
  const dayInMilliseconds = 86_400_000;
  for (const day of days) {
    const date = calendarDate(day.date);
    const timestamp = date.getTime();
    if (!Number.isFinite(timestamp) || date.toISOString().slice(0, 10) !== day.date) return null;
    if (previousDay !== undefined && timestamp - previousDay !== dayInMilliseconds) return null;
    previousDay = timestamp;

    if (weeks.length === 0 || date.getUTCDay() === 0) weeks.push([]);
    weeks.at(-1)!.push(day);
    totalContributions += day.count;
    if (day.count > mostActiveDay.count) mostActiveDay = day;
  }
  return {
    grid: weeks, totalContributions, mostActiveDay,
    activeWeeks: weeks.filter(week => week.some(day => day.count > 0)).length,
    currentYear: calendarDate(last.date).getUTCFullYear(),
  };
}
