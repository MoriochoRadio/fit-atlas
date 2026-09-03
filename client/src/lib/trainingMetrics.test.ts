import { describe, expect, it } from "vitest";
import {
  getCalendarDays,
  getDistanceKm,
  getFourWeekTrends,
  getPersonalRecords,
  getTotalReps,
  getWorkMeasure,
  getTotalMinutes,
  getTotalVolume,
  getWeeklyVolume,
  type TrainingLog,
} from "./trainingMetrics";

const logs: TrainingLog[] = [
  {
    id: "1",
    date: "2026-08-10",
    exercise: "바벨 백 스쿼트",
    sets: 3,
    reps: 8,
    load: 40,
    minutes: 35,
    intensity: 6,
  },
  {
    id: "2",
    date: "2026-08-11",
    exercise: "바벨 백 스쿼트",
    sets: 3,
    reps: 5,
    load: 50,
    minutes: 30,
    intensity: 7,
  },
  {
    id: "3",
    date: "2026-08-11",
    exercise: "푸시업",
    sets: 3,
    reps: 10,
    load: 0,
    minutes: 20,
    intensity: 5,
  },
];

describe("training metrics", () => {
  it("calculates volume, time, and personal records locally", () => {
    expect(getTotalVolume(logs)).toBe(1710);
    expect(getTotalMinutes(logs)).toBe(85);
    // 맨몸 종목은 "0 kg" 대신 한 세션 최다 반복으로 남는다
    expect(getPersonalRecords(logs)).toEqual({
      "바벨 백 스쿼트": { measure: "load", value: 50 },
      푸시업: { measure: "reps", value: 30 },
    });
  });

  it("maps activity to the correct local week days", () => {
    const referenceDate = new Date("2026-08-13T12:00:00.000Z");
    const weekly = getWeeklyVolume(logs, referenceDate);
    const calendar = getCalendarDays(logs, referenceDate);
    expect(weekly[3]?.volume).toBe(960);
    expect(weekly[4]?.volume).toBe(750);
    expect(calendar[4]?.count).toBe(2);
  });

  it("normalizes kilometer and meter entries while comparing four weekly trends", () => {
    const reference = new Date("2026-08-14T12:00:00.000Z");
    const distanceLogs = [
      ...logs,
      {
        id: "4",
        date: "2026-08-14",
        exercise: "이지 러닝",
        sets: 1,
        reps: 1,
        load: 0,
        minutes: 24,
        intensity: 5,
        distance: 4,
        distanceUnit: "km" as const,
      },
      {
        id: "5",
        date: "2026-08-08",
        exercise: "로잉머신",
        sets: 1,
        reps: 1,
        load: 0,
        minutes: 12,
        intensity: 4,
        distance: 2000,
        distanceUnit: "m" as const,
      },
    ];
    expect(getDistanceKm(distanceLogs[3])).toBe(4);
    expect(getDistanceKm(distanceLogs[4])).toBe(2);
    expect(getFourWeekTrends(distanceLogs, reference).at(-1)).toMatchObject({
      minutes: 121,
      distanceKm: 6,
      load: 688,
    });
  });
});

describe("bodyweight-only training", () => {
  const bodyweight: TrainingLog[] = [
    {
      id: "1",
      date: "2026-09-01",
      exercise: "푸시업",
      sets: 3,
      reps: 12,
      load: 0,
      minutes: 20,
      intensity: 6,
    },
    {
      id: "2",
      date: "2026-09-02",
      exercise: "푸시업",
      sets: 4,
      reps: 15,
      load: 0,
      minutes: 22,
      intensity: 6,
    },
  ];
  const withLoad: TrainingLog[] = [
    ...bodyweight,
    {
      id: "3",
      date: "2026-09-03",
      exercise: "바벨 백 스쿼트",
      sets: 3,
      reps: 5,
      load: 80,
      minutes: 30,
      intensity: 7,
    },
  ];

  it("reads a load-free history by repetitions", () => {
    expect(getWorkMeasure(bodyweight)).toBe("reps");
    expect(getTotalReps(bodyweight)).toBe(96);
  });

  it("switches back to load as soon as any weight is recorded", () => {
    expect(getWorkMeasure(withLoad)).toBe("load");
  });

  it("keeps the conventional 볼륨 wording until something is actually logged", () => {
    expect(getWorkMeasure([])).toBe("load");
    expect(getTotalReps([])).toBe(0);
  });

  it("records a bodyweight best as its biggest session, not 0 kg", () => {
    const records = getPersonalRecords(bodyweight);
    expect(records["푸시업"]).toEqual({ measure: "reps", value: 60 });
  });

  it("keeps using weight for an exercise that was ever loaded", () => {
    const records = getPersonalRecords(withLoad);
    expect(records["바벨 백 스쿼트"]).toEqual({ measure: "load", value: 80 });
    expect(records["푸시업"].measure).toBe("reps");
  });

  it("counts repetitions per day for the weekly chart", () => {
    const week = getWeeklyVolume(bodyweight, new Date("2026-09-03T12:00:00Z"));
    expect(week.reduce((sum, day) => sum + day.reps, 0)).toBe(96);
    expect(week.reduce((sum, day) => sum + day.volume, 0)).toBe(0);
  });
});
