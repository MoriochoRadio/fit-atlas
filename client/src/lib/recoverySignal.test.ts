import { describe, expect, it } from "vitest";
import { describeRecoverySignal } from "./recoverySignal";

describe("describeRecoverySignal", () => {
  it("체감을 남긴 적이 없으면 아무 말도 하지 않는다", () => {
    expect(describeRecoverySignal([])).toBeNull();
    expect(describeRecoverySignal([{ reflection: null }])).toBeNull();
  });

  it("가장 최근에 쉬어가기를 골랐으면 그것이 먼저다", () => {
    expect(
      describeRecoverySignal([
        { reflection: "pause" },
        { reflection: "lighter" },
      ])
    ).toContain("가볍게 시작");
  });

  it("최근 두 번이 모두 가벼워짐일 때만 유지하라고 한다", () => {
    expect(
      describeRecoverySignal([
        { reflection: "lighter" },
        { reflection: "lighter" },
      ])
    ).toContain("가벼워짐");
    expect(
      describeRecoverySignal([
        { reflection: "lighter" },
        { reflection: "same" },
      ])
    ).toContain("들쭉날쭉");
  });
});
