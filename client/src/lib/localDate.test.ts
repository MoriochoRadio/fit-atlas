import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { toLocalDateKey } from "./localDate";
import { getCalendarDays, getFourWeekTrends } from "./trainingMetrics";
import { getConsecutiveDayStreak, getTrainingLoad } from "./trainingInsights";
import {
  addRomAlternativeToWeeklyPlan,
  createWeeklyPlan,
  getWeeklyPlanInsight,
} from "./weeklyPlan";
import { getCurrentWeekRomStatus } from "./romStatusHistory";
import { defaultDailyCheckin } from "./dailyCheckin";
import type { TrainingLog } from "./trainingMetrics";

/**
 * 한국 시간 2026-10-01(목) 07:00 = UTC 2026-09-30 22:00.
 * UTC로 날짜를 자르면 이 시각의 "오늘"이 9월 30일(수)이 된다.
 */
const kstMorning = new Date("2026-09-30T22:00:00.000Z");
const originalTimeZone = process.env.TZ;

const todayLog: TrainingLog = {
  id: "today",
  date: "2026-10-01",
  exercise: "빠른 걷기",
  sets: 1,
  reps: 1,
  load: 0,
  minutes: 30,
  intensity: 4,
};

describe("local calendar date (KST early morning)", () => {
  beforeAll(() => {
    process.env.TZ = "Asia/Seoul";
  });
  afterAll(() => {
    if (originalTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimeZone;
  });

  it("uses the user's calendar day, not the UTC one", () => {
    expect(toLocalDateKey(kstMorning)).toBe("2026-10-01");
    expect(toLocalDateKey(new Date(2026, 0, 5, 0, 0))).toBe("2026-01-05");
    expect(toLocalDateKey(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  });

  it("puts today's log in the last (Thursday) cell of the weekly calendar", () => {
    const days = getCalendarDays([todayLog], kstMorning);
    expect(days.at(-1)).toMatchObject({
      key: "2026-10-01",
      weekday: "목",
      count: 1,
    });
  });

  it("counts a log made today in the recent 7-day load and the 4-week trend", () => {
    expect(getTrainingLoad([todayLog], kstMorning).sessions).toBe(1);
    expect(getFourWeekTrends([todayLog], kstMorning).at(-1)?.minutes).toBe(30);
  });

  it("counts consecutive days on the local calendar", () => {
    const yesterday = { ...todayLog, id: "yesterday", date: "2026-09-30" };
    expect(
      getConsecutiveDayStreak([todayLog, yesterday], kstMorning).days
    ).toBe(2);
  });

  it("counts today's log as logged this week and keys ROM alternatives by today", () => {
    const plan = createWeeklyPlan("all_round", kstMorning);
    expect(plan.weekStart).toBe("2026-09-28");
    expect(
      getWeeklyPlanInsight(plan, [todayLog], defaultDailyCheckin, kstMorning)
        .loggedThisWeek
    ).toBe(1);
    const withAlternative = addRomAlternativeToWeeklyPlan(
      plan,
      "데드버그",
      kstMorning
    );
    expect(withAlternative.sessions.at(-1)?.id).toBe("rom-2026-10-01-데드버그");
  });

  it("places today's check-in on Thursday in the weekly status strip", () => {
    const week = getCurrentWeekRomStatus([], kstMorning);
    expect(week.map(day => day.date)).toEqual([
      "2026-09-28",
      "2026-09-29",
      "2026-09-30",
      "2026-10-01",
      "2026-10-02",
      "2026-10-03",
      "2026-10-04",
    ]);
  });
});
