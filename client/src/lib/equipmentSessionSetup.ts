import type { HeroEquipment } from "./localStore";
import type { SessionEnvironment, SessionGoal } from "./sessionBuilder";

/**
 * 히어로에서 고른 장비가 어떤 세션 목표·환경으로 이어지는지.
 * 세 장비 모두 sessionBuilder 에서 헬스장 목록에만 나온다(집·매트 목록은 맨몸·밴드·의자).
 * 환경을 함께 맞추지 않으면 "케이블 머신 기준 … 세션 · 집·매트"처럼 앞뒤가 맞지 않았다.
 */
export const equipmentSessionSetup: Record<
  HeroEquipment,
  {
    goal: SessionGoal;
    environment: SessionEnvironment;
    label: string;
    goalLabel: string;
  }
> = {
  cable: {
    goal: "strength",
    environment: "gym",
    label: "케이블 머신",
    goalLabel: "기초 근력",
  },
  dumbbell: {
    goal: "all_round",
    environment: "gym",
    label: "덤벨",
    goalLabel: "전신 균형",
  },
  treadmill: {
    goal: "endurance",
    environment: "gym",
    label: "트레드밀",
    goalLabel: "심폐 리듬",
  },
};
