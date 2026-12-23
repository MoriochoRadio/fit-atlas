import { describe, expect, it } from "vitest";
import {
  fromEditableLines,
  toEditableLines,
  parseSessionMovement,
  parseSessionMovements,
  personalizeMovements,
} from "./sessionMovement";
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

describe("카탈로그 이름으로 읽기", () => {
  it("강도 꼬리표 '이지'를 떼어 카탈로그 이름과 맞춘다", () => {
    expect(
      parseSessionMovement("스미스 머신 RDL 이지 또는 레그 프레스 · 2–3세트")
    ).toEqual({
      primary: "스미스 머신 RDL",
      alternatives: ["레그 프레스"],
      dose: "2–3세트",
    });
  });

  it("컨디션이 낮은 날의 꼬리말이 붙어도 수행량을 잃지 않는다", () => {
    const movement = parseSessionMovement(
      "케이블 하이 로우 이지 또는 케이블 리버스 컬 이지 · 2세트 · 평소보다 가볍게"
    );
    expect(movement.dose).toBe("2세트");
    expect(movement.alternatives).toEqual(["케이블 리버스 컬"]);
  });
});

describe("personalizeMovements", () => {
  const movements = parseSessionMovements([
    "스미스 머신 박스 스쿼트 이지 또는 레그 프레스 또는 핵 스쿼트 머신 이지 · 2세트",
    "스미스 머신 RDL 이지 또는 레그 프레스 · 2세트",
  ]);

  it("기록해 본 종목을 앞에 세우고 나머지는 대체 운동에 남긴다", () => {
    const [first] = personalizeMovements(movements, ["핵 스쿼트 머신"]);
    expect(first.primary).toBe("핵 스쿼트 머신");
    expect(first.alternatives).toEqual([
      "스미스 머신 박스 스쿼트",
      "레그 프레스",
    ]);
  });

  it("기록이 없으면 알려진 종목을 고르되 한 세션에 두 번 세우지 않는다", () => {
    expect(
      personalizeMovements(movements, []).map(item => item.primary)
    ).toEqual(["레그 프레스", "스미스 머신 RDL"]);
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

describe("순서 고치기", () => {
  const items = [
    "월 싯 이지 또는 레그 프레스 또는 스텝업 · 2세트",
    "편안한 호흡 · 1분",
  ];

  it("한 줄에 한 종목만, 화면에 보이는 이름과 수행량으로 채운다", () => {
    expect(toEditableLines(items, [])).toEqual([
      "레그 프레스 · 2세트",
      "편안한 호흡 · 1분",
    ]);
    // 내가 해 본 종목이 있으면 화면과 똑같이 그 이름이 나온다.
    expect(toEditableLines(items, ["스텝업"])[0]).toBe("스텝업 · 2세트");
  });

  it("고친 줄만 바뀌고, 손대지 않은 줄은 순서를 바꿔도 후보를 지킨다", () => {
    expect(
      fromEditableLines(
        ["편안한 호흡 · 3분", "레그 프레스 · 2세트", "버드 독"],
        items,
        []
      )
    ).toEqual(["편안한 호흡 · 3분", items[0], "버드 독"]);
  });
});
