import { describe, expect, it } from "vitest";
import {
  formatRest,
  latestDraft,
  parseLogDrafts,
  type LogDraft,
} from "./logDrafts";

const now = 1_800_000_000_000;
const draft = (exercise: string, minutesAgo: number): LogDraft => ({
  values: {
    date: "2026-12-23",
    exercise,
    sets: "5",
    reps: "5",
    load: "80",
    minutes: "20",
    distance: "",
    distanceUnit: "km",
    intensity: "7",
  },
  doneSets: 2,
  restStartedAt: now - minutesAgo * 60_000,
  updatedAt: now - minutesAgo * 60_000,
});

describe("쓰던 기록", () => {
  it("종목마다 따로 남아 두 종목을 번갈아 해도 서로 지우지 않는다", () => {
    const raw = JSON.stringify({
      스쿼트: draft("스쿼트", 5),
      로우: draft("로우", 1),
    });
    const drafts = parseLogDrafts(raw, now);
    expect(Object.keys(drafts)).toEqual(["스쿼트", "로우"]);
    expect(latestDraft(drafts)?.values.exercise).toBe("로우");
  });

  it("반나절이 지난 초안과 모양이 깨진 초안은 버린다", () => {
    const raw = JSON.stringify({
      어제: draft("어제", 13 * 60),
      깨짐: { ...draft("깨짐", 1), values: { exercise: "깨짐" } },
      멀쩡: draft("멀쩡", 1),
    });
    expect(Object.keys(parseLogDrafts(raw, now))).toEqual(["멀쩡"]);
    expect(parseLogDrafts("{{", now)).toEqual({});
    expect(parseLogDrafts(null, now)).toEqual({});
  });

  it("쉰 시간을 분과 초로 쓴다", () => {
    expect(formatRest(now - 65_000, now)).toBe("1:05");
    expect(formatRest(now + 5_000, now)).toBe("0:00");
  });
});
