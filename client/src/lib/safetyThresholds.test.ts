import { describe, expect, it } from "vitest";
import {
  findSafetyThresholds,
  MAX_SAFETY_THRESHOLDS,
  readSafetyThresholds,
  type SafetyThreshold,
} from "./safetyThresholds";

const rule = (overrides: Partial<SafetyThreshold> = {}): SafetyThreshold => ({
  id: "rule-1",
  exercise: "바벨 데드리프트",
  loadKg: 60,
  note: "세트 전 골반 정렬과 허리 중립을 확인",
  ...overrides,
});

describe("readSafetyThresholds", () => {
  it("returns nothing for a value that is not a list", () => {
    expect(readSafetyThresholds(undefined)).toEqual([]);
    expect(readSafetyThresholds({ exercise: "스쿼트" })).toEqual([]);
  });

  it("keeps a well-formed rule", () => {
    expect(readSafetyThresholds([rule()])).toEqual([rule()]);
  });

  it("drops a rule missing the exercise or the note", () => {
    expect(readSafetyThresholds([rule({ exercise: "  " })])).toEqual([]);
    expect(readSafetyThresholds([rule({ note: "" })])).toEqual([]);
  });

  it("treats a missing or negative load as no weight condition", () => {
    expect(readSafetyThresholds([rule({ loadKg: -5 })])[0].loadKg).toBe(0);
    expect(
      readSafetyThresholds([{ ...rule(), loadKg: undefined }])[0].loadKg
    ).toBe(0);
  });

  it("caps how many rules and how long a note can be", () => {
    const many = Array.from({ length: 20 }, (_, index) =>
      rule({ id: `rule-${index}` })
    );
    expect(readSafetyThresholds(many)).toHaveLength(MAX_SAFETY_THRESHOLDS);
    expect(
      readSafetyThresholds([rule({ note: "가".repeat(400) })])[0].note.length
    ).toBe(120);
  });

  it("keeps only one rule per id", () => {
    expect(
      readSafetyThresholds([rule(), rule({ note: "나중에 쓴 메모" })])
    ).toHaveLength(1);
  });
});

describe("findSafetyThresholds", () => {
  const thresholds = [
    rule(),
    rule({
      id: "rule-2",
      exercise: "스쿼트",
      loadKg: 60,
      note: "무릎 방향 확인",
    }),
    rule({
      id: "rule-3",
      exercise: "풀업",
      loadKg: 0,
      note: "어깨부터 데워 두기",
    }),
  ];

  it("fires only at or above the weight that was set", () => {
    expect(
      findSafetyThresholds(thresholds, "바벨 데드리프트", 70)
    ).toHaveLength(1);
    expect(
      findSafetyThresholds(thresholds, "바벨 데드리프트", 60)
    ).toHaveLength(1);
    expect(findSafetyThresholds(thresholds, "바벨 데드리프트", 40)).toEqual([]);
  });

  it("always fires for a rule with no weight condition", () => {
    expect(findSafetyThresholds(thresholds, "풀업", 0)).toHaveLength(1);
  });

  it("matches a broader rule against a specific catalog name", () => {
    // "스쿼트"라고만 적어 둔 규칙이 프론트 스쿼트에도 걸린다
    expect(
      findSafetyThresholds(thresholds, "프론트 스쿼트(클린그립)", 80)
    ).toHaveLength(1);
  });

  it("ignores spacing differences between the rule and the catalog name", () => {
    expect(
      findSafetyThresholds(
        [rule({ exercise: "바벨데드리프트" })],
        "바벨 데드리프트",
        70
      )
    ).toHaveLength(1);
  });

  it("skips the weight condition when the load is unknown", () => {
    expect(findSafetyThresholds(thresholds, "바벨 데드리프트")).toHaveLength(1);
  });

  it("returns nothing for an unrelated exercise", () => {
    expect(findSafetyThresholds(thresholds, "캣·카우 가동성", 0)).toEqual([]);
  });
});
