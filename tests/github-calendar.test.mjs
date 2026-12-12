import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";
import { calendarDate, calendarKeyIndex, contributionAnchor, contributionColumns, contributionFit, contributionMonths, contributionView, parsePublicCalendar } from "../src/lib/github-calendar.ts";

const calendarModule = new URL("../src/lib/github-calendar.ts", import.meta.url).href;
const aliasHook = registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(specifier === "@/lib/github-calendar" ? calendarModule : specifier, context);
  },
});
const { fetchGithubContributions } = await import("../src/lib/actions/github.ts");
aliasHook.deregister();

const cell = (id, date, level, count) => {
  const tooltipId = "contribution-day-component-" + id;
  return '<td id="' + tooltipId + '" data-date="' + date + '" data-level="' + level + '"></td>'
    + '<tool-tip for="' + tooltipId + '">' + count + ' contributions on the date.</tool-tip>';
};

const calendarHtml = (start, end, cells) =>
  '<div data-graph-url="/users/sample/contributions" data-from="' + start + ' 00:00:00 UTC" data-to="' + end
  + ' 23:59:59 UTC">' + cells + '</div>';

test("public GitHub cells are sorted, grouped by UTC week and counted from source tooltips", () => {
  const result = parsePublicCalendar(calendarHtml("2026-11-21", "2026-11-23",
    cell("sun", "2026-11-22", 2, "4") + cell("sat", "2026-11-21", 0, "No") + cell("mon", "2026-11-23", 4, "1,024"),
  ));
  assert.deepEqual(result.grid.map(week => week.map(day => day.date)), [["2026-11-21"], ["2026-11-22", "2026-11-23"]]);
  assert.deepEqual(result.grid.flat().map(({count, level}) => [count, level]), [[0, 0], [4, 2], [1024, 4]]);
  assert.equal(result.totalContributions, 1028);
  assert.equal(result.mostActiveDay.count, 1024);
  assert.equal(calendarDate("2026-11-22").getUTCDay(), 0);
});

test("the server action uses the profile's dates and levels even with a token configured", async t => {
  const priorToken = process.env.GITHUB_TOKEN;
  process.env.GITHUB_TOKEN = "test-token";
  t.after(() => {
    if (priorToken === undefined) delete process.env.GITHUB_TOKEN;
    else process.env.GITHUB_TOKEN = priorToken;
  });
  const html = calendarHtml("2026-12-11", "2026-12-12",
    cell("fri", "2026-12-11", 1, "2") + cell("sat", "2026-12-12", 0, "No"),
  );
  const fetch = t.mock.method(globalThis, "fetch", async () => new Response(html));
  const result = await fetchGithubContributions("sample");
  assert.deepEqual(result.grid.flat(), [
    { date: "2026-12-11", count: 2, level: 1 },
    { date: "2026-12-12", count: 0, level: 0 },
  ]);
  assert.equal(result.totalContributions, 2);
  assert.equal(fetch.mock.callCount(), 1);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(url, "https://github.com/users/sample/contributions");
  assert.equal(new Headers(options.headers).has("Authorization"), false);
  assert.equal(options.next.revalidate, 300);
});

test("incomplete, duplicate and invalid contribution cells fail closed", () => {
  const monday = cell("mon", "2026-11-23", 0, "No");
  const tuesday = cell("tue", "2026-11-24", 1, "2");
  const wednesday = cell("wed", "2026-11-25", 0, "No");
  const range = cells => calendarHtml("2026-11-23", "2026-11-25", cells);
  assert.equal(parsePublicCalendar(range(monday + wednesday)), null);
  assert.equal(parsePublicCalendar(range(monday + tuesday)), null);
  assert.equal(parsePublicCalendar(range(tuesday + wednesday)), null);
  assert.equal(parsePublicCalendar(range(monday + tuesday + cell("duplicate", "2026-11-24", 0, "No") + wednesday)), null);
  assert.equal(parsePublicCalendar(range(monday + tuesday.replace(/<tool-tip.*$/, "") + wednesday)), null);
  assert.equal(parsePublicCalendar(range(monday + tuesday.replace('data-level="1"', 'data-level=""') + wednesday)), null);
  assert.equal(parsePublicCalendar(range(monday + tuesday.replace(">2 contributions", ">,, contributions") + wednesday)), null);
  assert.equal(parsePublicCalendar(calendarHtml("2026-02-29", "2026-02-29", cell("invalid", "2026-02-29", 0, "No"))), null);
});

test("keyboard movement is bounded", () => {
  assert.equal(calendarKeyIndex(2, 12, "ArrowLeft"), 0);
  assert.equal(calendarKeyIndex(3, 12, "ArrowRight"), 10);
  assert.equal(calendarKeyIndex(11, 12, "ArrowDown"), 11);
  assert.equal(calendarKeyIndex(4, 12, "End"), 11);
  assert.equal(calendarKeyIndex(4, 12, "Tab"), null);
});

test("sculpture preserves partial weeks, actual dates and zero days", () => {
  const friday = { date: "2026-11-20", count: 0, level: 0 };
  const sunday = { date: "2026-11-22", count: 4, level: 1 };
  const monday = { date: "2026-11-23", count: 16, level: 3 };
  const peak = { date: "2026-11-24", count: 64, level: 4 };
  const columns = contributionColumns([[friday], [sunday, monday, peak]]);
  assert.deepEqual(columns.map(({day, x, z}) => [day, x, z]), [[friday, 0, 5], [sunday, 1, 0], [monday, 1, 1], [peak, 1, 2]]);
  assert.ok(columns[0].height > 0);
  assert.deepEqual(columns.map(({intensity}) => intensity), [0, .25, .5, 1]);
  assert.ok(contributionAnchor(columns[3]).y < 0);
  assert.deepEqual(contributionColumns([]), []);
});

test("month labels use the week that actually contains the month boundary", () => {
  const dates = (...values) => values.map(date => ({ date, count: 0, level: 0 }));
  assert.deepEqual(contributionMonths([
    dates("2026-11-29", "2026-11-30", "2026-12-01"), dates("2026-12-06"), dates("2027-01-01"),
  ]), [
    { date: "2026-11-29", week: 0 }, { date: "2026-12-01", week: 0 }, { date: "2027-01-01", week: 2 },
  ]);
});

test("full-year projection fits the whole calendar while inspection keeps touch-sized pitch", () => {
  for (const width of [286,352,742,1296]) {
    const fit = contributionFit(width,53,false);
    assert.equal(fit.boardWidth,width);
    assert.ok(Math.abs(fit.pitch*(53+contributionView.tail)-width)<1e-9);
    assert.ok(fit.height >= fit.pitch*8.7);
  }
  const detail = contributionFit(352,53,true);
  assert.ok(detail.pitch>=15);
  assert.ok(detail.boardWidth>352);
});
