import { ArrowRight, ShieldCheck } from "lucide-react";
import { SeatedRecoveryPanel } from "@/components/GuidancePanels";
import { SectionTitle } from "@/components/SectionPrimitives";
import type { CheckinRecommendation } from "@/lib/dailyCheckin";
import { getRoutineTemplate, type RoutineGoal } from "@/lib/routineTemplates";
import type {
  RecoveryContext,
  SeatedRecoveryDuration,
} from "@/lib/seatedRecovery";

export const wellnessTabs = [
  { id: "recovery", label: "앉은 자리" },
  { id: "wellness", label: "생활 습관" },
  { id: "cardio-intervals", label: "유산소" },
  { id: "quiet-circuits", label: "무점프" },
  { id: "weekly-routine", label: "4주 루틴" },
  { id: "start-safely", label: "시작 전 확인" },
] as const;

export type WellnessTab = (typeof wellnessTabs)[number]["id"];

/** 예전에는 여섯 묶음이 세로로 이어져 휴대폰에서 스무 화면이 넘었다. 하나씩 보여 준다. */
function WellnessTabs({
  tab,
  onChange,
}: {
  tab: WellnessTab;
  onChange: (tab: WellnessTab) => void;
}) {
  return (
    <nav className="wellness-toc" aria-label="회복 화면 항목">
      {wellnessTabs.map(item => (
        <button
          type="button"
          key={item.id}
          className={tab === item.id ? "is-active" : ""}
          aria-current={tab === item.id ? "true" : undefined}
          aria-controls={item.id}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}

type WorkdayRecoverySceneProps = {
  tab: WellnessTab;
  onChangeTab: (tab: WellnessTab) => void;
  seatedRecoveryDuration: SeatedRecoveryDuration;
  onChangeDuration: (duration: SeatedRecoveryDuration) => void;
  checkinRecommendation: CheckinRecommendation;
  recoveryContext: RecoveryContext;
  onExploreExercise: (exerciseId: string) => void;
  onBuildLightSession: () => void;
  onGoToAnatomy: () => void;
  routineGoal: RoutineGoal;
  onChangeRoutineGoal: (goal: RoutineGoal) => void;
  routine: ReturnType<typeof getRoutineTemplate>;
};

export function WorkdayRecoveryScene({
  tab,
  onChangeTab,
  seatedRecoveryDuration,
  onChangeDuration,
  checkinRecommendation,
  recoveryContext,
  onExploreExercise,
  onBuildLightSession,
  onGoToAnatomy,
  routineGoal,
  onChangeRoutineGoal,
  routine,
}: WorkdayRecoverySceneProps) {
  return (
    <section
      id="scene-wellness"
      className="scene-view scene-view-wellness"
      tabIndex={-1}
    >
      <WellnessTabs tab={tab} onChange={onChangeTab} />
      <section
        id="recovery"
        className={`wellness-panel seated-recovery-section section-pad${tab === "recovery" ? " is-shown" : ""}`}
      >
        <SectionTitle
          title="앉은 자리 회복"
          description="오래 앉아 있었을 때 의자에서 하는 짧은 움직임입니다. 통증 치료가 아니며, 작은 범위로 반응을 보며 하세요."
        />
        <section className="recovery-start" aria-label="빠른 회복 시작">
          <p>특정 부위가 신경 쓰이면 그 부위 안내부터 보세요.</p>
          <button className="outline-button" onClick={onGoToAnatomy}>
            부위별로 확인 <ArrowRight size={16} aria-hidden="true" />
          </button>
        </section>
        <SeatedRecoveryPanel
          duration={seatedRecoveryDuration}
          onDuration={onChangeDuration}
          recommendation={checkinRecommendation}
          recoveryContext={recoveryContext}
          onExplore={onExploreExercise}
          onBuildSession={onBuildLightSession}
        />
      </section>

      <section
        id="weekly-routine"
        className={`wellness-panel routine-section section-pad${tab === "weekly-routine" ? " is-shown" : ""}`}
      >
        <SectionTitle
          title="목표별 4주 루틴"
          description="처음 시작할 때 쓰는 일반적인 틀입니다. 힘들면 같은 주를 한 번 더 하세요."
        />
        <div className="routine-goals">
          {(
            [
              "strength",
              "endurance",
              "weight_management",
              "general_health",
            ] as RoutineGoal[]
          ).map(item => (
            <button
              key={item}
              className={routineGoal === item ? "is-selected" : ""}
              aria-pressed={routineGoal === item}
              onClick={() => onChangeRoutineGoal(item)}
            >
              {
                {
                  strength: "근력",
                  endurance: "심폐",
                  weight_management: "체중 관리",
                  general_health: "전신 건강",
                }[item]
              }
            </button>
          ))}
        </div>
        <div className="routine-card">
          <div className="routine-intro">
            <h3>{routine.title}</h3>
            <p>{routine.intro}</p>
            <div className="routine-safety">
              <ShieldCheck size={16} />
              {routine.safetyNote}
            </div>
          </div>
          <div className="routine-weeks">
            {routine.weeks.map(week => (
              <article key={week.week}>
                <span>{week.week}주</span>
                <div>
                  <p className="small-label">
                    {week.theme} · {week.sessions}
                  </p>
                  <ul>
                    {week.focus.map(item => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  <p>{week.note}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </section>
  );
}
