import { describe, expect, it } from "vitest";
import type { BodyRegion } from "./catalogTypes";
import { getRegionActivity } from "./regionActivity";
import type { TrainingLog } from "./trainingMetrics";

const catalog = new Map<string, { regions: BodyRegion[] }>([
  ["스쿼트", { regions: ["하체", "둔근", "코어"] }],
  ["로우", { regions: ["등", "팔"] }],
]);
const log = (date: string, exercise: string, sets: number): TrainingLog => ({
  id: `${date}-${exercise}`,
  date,
  exercise,
  sets,
  reps: 8,
  load: 40,
  minutes: 10,
  intensity: 6,
});
const find = (logs: TrainingLog[], region: BodyRegion) =>
  getRegionActivity(logs, catalog, "2026-12-23").find(
    item => item.region === region
  );

describe("getRegionActivity", () => {
  it("오늘을 포함한 7일만 세트로 세고, 그전 기록은 마지막 날짜로만 남긴다", () => {
    const logs = [
      log("2026-12-23", "스쿼트", 5),
      log("2026-12-17", "스쿼트", 3),
      log("2026-12-16", "스쿼트", 4),
      log("2026-12-10", "로우", 4),
    ];
    expect(find(logs, "하체")).toMatchObject({
      sets: 8,
      lastDate: "2026-12-23",
    });
    expect(find(logs, "등")).toMatchObject({ sets: 0, lastDate: "2026-12-10" });
  });

  it("셋째 부위부터는 세지 않고, 카탈로그에 없는 종목은 건너뛴다", () => {
    const logs = [
      log("2026-12-23", "스쿼트", 5),
      log("2026-12-23", "내가 만든 운동", 5),
    ];
    expect(find(logs, "코어")).toMatchObject({ sets: 0, lastDate: null });
    expect(find(logs, "가슴")).toMatchObject({ sets: 0, lastDate: null });
  });
});
