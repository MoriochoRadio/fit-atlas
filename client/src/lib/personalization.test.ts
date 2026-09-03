import { describe, expect, it } from "vitest";
import { getPersonalizedProgram } from "./personalization";

describe("local personalized program", () => {
  it("uses a low-impact and lower-effort start when the profile calls for it", () => {
    const program = getPersonalizedProgram({
      age: 65,
      weightKg: 68,
      sex: "female",
      primaryGoal: "endurance",
      experience: "intermediate",
      recoveryContext: "none",
    });
    expect(program.recommendations).toContain("스테디 사이클");
    expect(program.recommendations).not.toContain("이지 러닝");
    expect(program.targetRpe).toBe("RPE 3–5");
  });

  it("uses a clinician-confirmation state for pregnancy or postpartum context", () => {
    const program = getPersonalizedProgram({
      age: 32,
      weightKg: 68,
      sex: "female",
      primaryGoal: "general_health",
      experience: "beginner",
      recoveryContext: "pregnancy_postpartum",
    });
    expect(program.sessionsPerWeek).toBe("의료진 확인 후 설정");
    expect(program.targetRpe).toBe("자가 처방 없음");
  });

  it("records sex as context without unsafe automatic loading changes", () => {
    const female = getPersonalizedProgram({
      age: 30,
      weightKg: 68,
      sex: "female",
      primaryGoal: "strength",
      experience: "beginner",
      recoveryContext: "none",
    });
    const male = getPersonalizedProgram({
      age: 30,
      weightKg: 68,
      sex: "male",
      primaryGoal: "strength",
      experience: "beginner",
      recoveryContext: "none",
    });
    expect(female.targetRpe).toBe(male.targetRpe);
    expect(female.sexConsideration).toContain("성별만으로");
    expect(male.sexConsideration).toContain("성별만으로");
  });

  it("adds balance and mobility options for older adult starting plans", () => {
    const program = getPersonalizedProgram({
      age: 68,
      weightKg: 64,
      sex: "undisclosed",
      primaryGoal: "general_health",
      experience: "beginner",
      recoveryContext: "none",
    });
    expect(program.recommendations).toEqual([
      "스테디 사이클",
      "의자 앉았다 일어나기",
      "한 발 서기",
      "캣·카우 가동성",
    ]);
    expect(program.targetRpe).toBe("RPE 3–5");
  });
});

describe("preferred equipment", () => {
  const base = {
    age: null,
    weightKg: null,
    sex: "undisclosed" as const,
    primaryGoal: "strength" as const,
    experience: "beginner" as const,
    recoveryContext: "none" as const,
  };

  it("keeps the gym-oriented plan when no preference is saved", () => {
    expect(getPersonalizedProgram(base).recommendations).toContain(
      "바벨 백 스쿼트"
    );
  });

  it("stops recommending a barbell to someone who saved 장비 없이", () => {
    const plan = getPersonalizedProgram({
      ...base,
      preferredEquipment: "bodyweight",
    });
    expect(plan.recommendations).not.toContain("바벨 백 스쿼트");
    expect(plan.recommendations).not.toContain("시티드 케이블 로우");
    expect(plan.recommendations).toContain("맨몸 스쿼트");
  });

  it("offers simple home equipment when that is what the user has", () => {
    const plan = getPersonalizedProgram({
      ...base,
      preferredEquipment: "basic_home",
    });
    expect(plan.recommendations).toContain("고블릿 스쿼트");
    expect(plan.recommendations).toContain("저항 밴드 로우");
  });

  it("leaves the gym plan alone for a gym or flexible preference", () => {
    for (const preferredEquipment of ["gym", "flexible"] as const)
      expect(
        getPersonalizedProgram({ ...base, preferredEquipment }).recommendations
      ).toContain("바벨 백 스쿼트");
  });

  it("substitutes the cardio pick for a bodyweight endurance plan", () => {
    const plan = getPersonalizedProgram({
      ...base,
      primaryGoal: "endurance",
      preferredEquipment: "bodyweight",
    });
    expect(plan.recommendations).not.toContain("스테디 사이클");
    expect(plan.recommendations).toContain("빠른 걷기");
  });
});
