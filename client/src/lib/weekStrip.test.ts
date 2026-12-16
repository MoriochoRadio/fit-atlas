import { describe, expect, it } from "vitest";
import type { TrainingLog } from "./trainingMetrics";
import { formatMinutes, getWeekStrip } from "./weekStrip";

const log = (date: string, minutes = 10): TrainingLog => ({
  id: `${date}-${minutes}`,
  date,
  exercise: "푸시업",
  sets: 3,
  reps: 10,
  load: 0,
  minutes,
  intensity: 5,
});

describe("getWeekStrip", () => {
  // 2026-12-17 은 목요일. 그 주는 12-14(월) ~ 12-20(일).
  const thursday = new Date(2026, 11, 17, 9, 0, 0);

  it("lays out Monday to Sunday around the reference date", () => {
    const strip = getWeekStrip([], { sessions: [] }, thursday);
    expect(strip.days.map(day => day.weekday).join("")).toBe("월화수목금토일");
    expect(strip.days[0].date).toBe("2026-12-14");
    expect(strip.days[6].date).toBe("2026-12-20");
    expect(strip.days.map(day => day.dayOfMonth)).toEqual([
      14, 15, 16, 17, 18, 19, 20,
    ]);
    expect(
      strip.days.filter(day => day.isToday).map(day => day.weekday)
    ).toEqual(["목"]);
    expect(strip.days.filter(day => day.isFuture).length).toBe(3);
  });

  it("counts only this week's records and sums their minutes", () => {
    const strip = getWeekStrip(
      [
        log("2026-12-13", 40),
        log("2026-12-14", 20),
        log("2026-12-14", 15),
        log("2026-12-17", 30),
      ],
      { sessions: [] },
      thursday
    );
    expect(strip.days[0].logged).toBe(2);
    expect(strip.days[3].logged).toBe(1);
    expect(strip.activeDays).toBe(2);
    expect(strip.entries).toBe(3);
    expect(strip.minutes).toBe(65);
  });

  it("marks planned sessions on their weekday", () => {
    const strip = getWeekStrip(
      [],
      {
        sessions: [
          {
            id: "a",
            label: "전신",
            weekday: "화",
            goal: "all_round",
            environment: "home",
            duration: 30,
            completed: false,
            addedFromDesigner: false,
          },
        ],
      },
      thursday
    );
    expect(strip.days.map(day => day.planned)).toEqual([0, 1, 0, 0, 0, 0, 0]);
  });

  it("crosses a month boundary without losing days", () => {
    const strip = getWeekStrip([], { sessions: [] }, new Date(2026, 11, 31, 9));
    expect(strip.days[0].date).toBe("2026-12-28");
    expect(strip.days[6].date).toBe("2027-01-03");
  });
});

describe("formatMinutes", () => {
  it("writes hours and minutes the Korean way", () => {
    expect(formatMinutes(45)).toBe("45분");
    expect(formatMinutes(60)).toBe("1시간");
    expect(formatMinutes(125)).toBe("2시간 5분");
    expect(formatMinutes(0)).toBe("0분");
  });
});
