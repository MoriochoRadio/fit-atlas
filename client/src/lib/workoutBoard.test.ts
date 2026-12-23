import { describe, expect, it } from "vitest";
import type { TrainingLog } from "./trainingMetrics";
import {
  describeDose,
  doseText,
  getWorkoutBoard,
  isTimeBased,
  relativeDay,
  summarizeLogs,
} from "./workoutBoard";

const today = "2026-12-23";
let serial = 0;
const log = (
  date: string,
  exercise: string,
  overrides: Partial<TrainingLog> = {}
): TrainingLog => ({
  id: `log-${serial++}`,
  date,
  exercise,
  sets: 3,
  reps: 10,
  load: 40,
  minutes: 10,
  intensity: 6,
  ...overrides,
});

describe("getWorkoutBoard", () => {
  it("오늘 적은 종목은 다음 종목에서 빠지고 적은 순서대로 남는다", () => {
    const board = getWorkoutBoard(
      [
        log(today, "푸시업"), // 나중에 적은 것이 앞에 저장된다
        log(today, "스쿼트"),
        log("2026-12-21", "스쿼트"),
        log("2026-12-21", "로우"),
      ],
      today
    );
    expect(board.done.map(item => item.exercise)).toEqual(["스쿼트", "푸시업"]);
    expect(board.next.map(item => item.exercise)).toEqual(["로우"]);
  });

  it("자주 한 종목이 먼저, 횟수가 같으면 더 오래 쉰 종목이 먼저다", () => {
    const board = getWorkoutBoard(
      [
        log("2026-12-22", "벤치"),
        log("2026-12-20", "스쿼트"),
        log("2026-12-19", "로우"),
        log("2026-12-15", "스쿼트"),
      ],
      today
    );
    expect(board.next.map(item => item.exercise)).toEqual([
      "스쿼트",
      "로우",
      "벤치",
    ]);
  });

  it("지난 무게는 가장 최근 날짜의 값이고 흐름은 오래된 순이다", () => {
    const [next] = getWorkoutBoard(
      [
        log("2026-12-10", "스쿼트", { load: 60 }),
        log("2026-12-20", "스쿼트", { load: 70 }),
        log("2026-12-15", "스쿼트", { load: 65 }),
      ],
      today
    ).next;
    expect(next.last.load).toBe(70);
    expect(next.trail).toEqual([60, 65, 70]);
  });

  it("4주보다 오래된 종목도 사라지지 않고 뒤에 남는다", () => {
    const board = getWorkoutBoard(
      [log("2026-12-20", "로우"), log("2026-09-01", "런지")],
      today
    );
    expect(board.next.map(item => [item.exercise, item.recentDays])).toEqual([
      ["로우", 1],
      ["런지", 0],
    ]);
  });
});

describe("relativeDay", () => {
  it("가까운 날은 말로, 먼 날은 날짜로 쓴다", () => {
    expect(relativeDay("2026-12-23", today)).toBe("오늘");
    expect(relativeDay("2026-12-22", today)).toBe("어제");
    expect(relativeDay("2026-12-18", today)).toBe("5일 전");
    expect(relativeDay("2026-12-01", today)).toBe("12월 1일");
    expect(relativeDay("2025-12-01", today)).toBe("2025년 12월 1일");
  });
});

describe("isTimeBased · summarizeLogs", () => {
  it("거리나 시간만 있는 기록을 가려낸다", () => {
    expect(isTimeBased(log(today, "달리기", { distance: 5 }))).toBe(true);
    expect(
      isTimeBased(log(today, "사이클", { sets: 1, reps: 1, load: 0 }))
    ).toBe(true);
    expect(isTimeBased(log(today, "푸시업", { load: 0 }))).toBe(false);
  });

  it("같은 종목을 두 번 적어도 종목 수는 하나로 센다", () => {
    expect(summarizeLogs([log(today, "로우"), log(today, "로우")])).toEqual({
      exercises: 1,
      minutes: 20,
      volume: 2400,
    });
  });
});

describe("doseText", () => {
  it("무게가 있으면 무게가 먼저, 맨몸이면 횟수가 먼저다", () => {
    expect(
      doseText(log(today, "스쿼트", { load: 82.5, reps: 5, sets: 5 }))
    ).toBe("82.5kg · 5회 × 5세트");
    expect(doseText(log(today, "푸시업", { load: 0, reps: 12 }))).toBe(
      "12회 · 3세트"
    );
  });

  it("거리나 시간으로 적은 종목은 1회 × 1세트를 보여 주지 않는다", () => {
    const run = { load: 0, sets: 1, reps: 1, minutes: 32 };
    expect(doseText(log(today, "달리기", run))).toBe("32분");
    expect(
      doseText(
        log(today, "달리기", { ...run, distance: 5.2, distanceUnit: "km" })
      )
    ).toBe("5.2km · 32분");
    // 거리 단위가 생기기 전에 적은 기록
    expect(
      describeDose(log(today, "달리기", { ...run, distanceKm: 4 }))
    ).toEqual({ main: "4", unit: "km", sub: "32분" });
  });
});
