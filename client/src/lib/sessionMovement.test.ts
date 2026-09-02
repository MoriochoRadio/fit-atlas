import { describe, expect, it } from "vitest";
import { parseSessionMovement, parseSessionMovements } from "./sessionMovement";
import { buildSession } from "./sessionBuilder";

describe("parseSessionMovement", () => {
  it("keeps the first candidate up front and moves the rest aside", () => {
    expect(
      parseSessionMovement(
        "맨몸 굿모닝 또는 케틀벨 데드리프트 또는 월 힙 힌지 · 2세트"
      )
    ).toEqual({
      primary: "맨몸 굿모닝",
      alternatives: ["케틀벨 데드리프트", "월 힙 힌지"],
      dose: "2세트",
    });
  });

  it("reads a single exercise with its dose", () => {
    expect(parseSessionMovement("난간 지지 스텝업 · 좌우 2세트")).toEqual({
      primary: "난간 지지 스텝업",
      alternatives: [],
      dose: "좌우 2세트",
    });
  });

  it("leaves a plain coaching line alone", () => {
    expect(parseSessionMovement("대화 가능한 강도에서 지속")).toEqual({
      primary: "대화 가능한 강도에서 지속",
      alternatives: [],
    });
  });

  it("does not mistake a middle dot inside a name for a dose separator", () => {
    const movement = parseSessionMovement(
      "수파인 90·90 힐 프레스 또는 데드 버그 · 2세트"
    );
    expect(movement.primary).toBe("수파인 90·90 힐 프레스");
    expect(movement.dose).toBe("2세트");
  });

  it("treats a trailing segment that is not a dose as part of the movement", () => {
    const movement = parseSessionMovement("가동성 1–2개를 회복 구간에 배치");
    expect(movement.dose).toBeUndefined();
    expect(movement.primary).toBe("가동성 1–2개를 회복 구간에 배치");
  });
});

describe("session plans read as one movement per line", () => {
  const environments = ["home", "gym", "outdoor"] as const;
  const goals = ["strength", "endurance", "all_round"] as const;
  const checkin = {
    date: "2026-08-20",
    energy: 3,
    sleep: 3,
    stress: 3,
    pain: 1,
  };

  it("never shows a movement line longer than a readable sentence", () => {
    for (const goal of goals)
      for (const environment of environments) {
        const plan = buildSession({ goal, environment, duration: 30, checkin });
        for (const block of plan.blocks)
          for (const movement of parseSessionMovements(block.items)) {
            const shown = `${movement.primary}${movement.dose ? ` · ${movement.dose}` : ""}`;
            expect(shown.length).toBeLessThanOrEqual(80);
          }
      }
  });

  it("keeps every alternative available rather than dropping them", () => {
    const plan = buildSession({
      goal: "all_round",
      environment: "home",
      duration: 30,
      checkin,
    });
    const movements = parseSessionMovements(plan.blocks[1].items);
    const totalCandidates = movements.reduce(
      (sum, movement) => sum + 1 + movement.alternatives.length,
      0
    );
    expect(totalCandidates).toBeGreaterThan(movements.length);
  });
});
