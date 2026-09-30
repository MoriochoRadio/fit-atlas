import { describe, expect, it } from "vitest";
import { equipmentSessionSetup } from "./equipmentSessionSetup";
import { buildSession } from "./sessionBuilder";

const checkin = {
  date: "2026-08-14",
  energy: 4,
  sleep: 4,
  stress: 2,
  pain: 1,
} as const;

const equipmentWord = {
  cable: "케이블",
  dumbbell: "덤벨",
  treadmill: "트레드밀",
} as const;

describe("hero equipment → session", () => {
  it("leads to an environment whose session actually uses that equipment", () => {
    for (const [equipment, setup] of Object.entries(equipmentSessionSetup)) {
      const word = equipmentWord[equipment as keyof typeof equipmentWord];
      const plan = buildSession({
        goal: setup.goal,
        environment: setup.environment,
        duration: 45,
        checkin,
      });
      expect(plan.blocks[1].items.join(" "), equipment).toContain(word);
      // 집·매트 세션에는 이 장비가 없다. 그래서 환경을 함께 맞춰야 한다.
      const home = buildSession({
        goal: setup.goal,
        environment: "home",
        duration: 45,
        checkin,
      });
      expect(home.blocks[1].items.join(" "), equipment).not.toContain(word);
    }
  });
});
