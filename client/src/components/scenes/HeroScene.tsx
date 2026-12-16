import {
  ArrowRight,
  BookOpen,
  Brain,
  ChevronRight,
  HeartPulse,
  History,
  Plus,
  Timer,
} from "lucide-react";
import { HeroRecentEquipmentResume } from "@/components/HeroRecentEquipmentResume";
import { WeeklyAtlasDetailReport } from "@/components/WeeklyAtlasDetailReport";
import type { catalogSummary } from "@/lib/catalogLoader";
import type { CheckinRecommendation } from "@/lib/dailyCheckin";
import { equipmentSessionSetup } from "@/lib/equipmentSessionSetup";
import type {
  AtlasInteractionPreferences,
  HeroEquipment,
} from "@/lib/localStore";
import type { CinematicScene } from "@/lib/scenes";
import type {
  SessionDuration,
  SessionEnvironment,
  SessionGoal,
} from "@/lib/sessionBuilder";
import type { TrainingLog } from "@/lib/trainingMetrics";
import { formatLogDose } from "@/components/ProgressCharts";
import type { getWeeklyPlanInsight, WeeklyPlan } from "@/lib/weeklyPlan";

type HeroSceneProps = {
  onNavigate: (scene: CinematicScene) => void;
  atlasInteraction: AtlasInteractionPreferences;
  onChangeEquipment: (equipment: HeroEquipment) => void;
  onChangeResistance: (resistance: number) => void;
  /** 사용자가 장비·강도를 실제로 고른 적이 있는지. 기본값을 사실처럼 보이지 않게 한다. */
  intensityChosen: boolean;
  /** 오늘 컨디션을 실제로 입력했는지. */
  checkinRecorded: boolean;
  onStartEquipmentSession: () => void;
  onResumeRecentSession: () => void;
  onStartAllRoundSession: () => void;
  onOpenLog: () => void;
  machineSessionIntensity: { rpe: number; label: string; target: string };
  atlasRoute: { label: string; description: string };
  atlasPerformance: "surge" | "active" | "starting";
  atlasSignalSummary: { title: string; detail: string };
  checkinRecommendation: CheckinRecommendation;
  catalogStats: typeof catalogSummary;
  logCount: number;
  sessionGoal: SessionGoal;
  sessionEnvironment: SessionEnvironment;
  sessionDuration: SessionDuration;
  hasTrainingHistory: boolean;
  /** 최근 기록, 최신이 앞. 홈에서 마지막 몇 개만 보여 준다. */
  recentLogs: TrainingLog[];
  weeklyPlan: WeeklyPlan;
  weeklyPlanInsight: ReturnType<typeof getWeeklyPlanInsight>;
  weeklyCompletionPercent: number;
  weeklyCompletionFlow: {
    weekday: string;
    planned: number;
    completed: number;
  }[];
  weeklyDirection: string;
  onChangeWeeklyGoal: (goal: WeeklyPlan["goal"]) => void;
};

export function HeroScene({
  onNavigate,
  atlasInteraction,
  onChangeEquipment,
  onChangeResistance,
  intensityChosen,
  checkinRecorded,
  onStartEquipmentSession,
  onResumeRecentSession,
  onStartAllRoundSession,
  onOpenLog,
  machineSessionIntensity,
  atlasRoute,
  atlasPerformance,
  atlasSignalSummary,
  checkinRecommendation,
  catalogStats,
  logCount,
  sessionGoal,
  sessionEnvironment,
  sessionDuration,
  hasTrainingHistory,
  recentLogs,
  weeklyPlan,
  weeklyPlanInsight,
  weeklyCompletionPercent,
  weeklyCompletionFlow,
  weeklyDirection,
  onChangeWeeklyGoal,
}: HeroSceneProps) {
  const today = new Date();
  const todayLabel = today.toLocaleDateString("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });
  const goalLabel =
    sessionGoal === "strength"
      ? "기초 근력"
      : sessionGoal === "endurance"
        ? "심폐 리듬"
        : "전신 균형";
  const environmentLabel = {
    home: "집·매트",
    gym: "헬스장",
    outdoor: "야외·걷기",
  }[sessionEnvironment];
  return (
    <section
      id="scene-home"
      className="scene-view scene-view-home"
      tabIndex={-1}
    >
      <section className="hero">
        <div className="hero-copy">
          <div className="hero-title">
            <p className="hero-date">{todayLabel}</p>
            <h1>오늘의 운동</h1>
            <p className="hero-lede">
              운동 {catalogStats.exerciseCount.toLocaleString()}종에서 고르고,
              컨디션에 맞춰 세션을 짜고, 세트를 기록합니다. 기록은 이 기기에만
              남습니다.
            </p>
          </div>
          <div className="hero-actions">
            <button
              className="light-button"
              onClick={() =>
                atlasInteraction.recentEquipmentSession
                  ? onResumeRecentSession()
                  : onNavigate("session")
              }
            >
              {atlasInteraction.recentEquipmentSession
                ? "최근 세션 이어하기"
                : "오늘 세션"}{" "}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
        <div className="hero-workspace">
          {/*
            드래그로 돌리는 의사(擬似) 3D 기구를 걷어냈다. 실제로 하던 일은 장비
            선택과 강도 설정 두 가지뿐이라 그대로 읽히는 컨트롤로 남긴다.
            테마·모션 속도는 운동과 무관한 외형 설정이라 장면 설정으로 옮겼다.
          */}
          <article
            className="hero-session-card"
            aria-label={`오늘의 ${sessionDuration}분 ${goalLabel} 세션 요약`}
          >
            <p>{atlasRoute.label}</p>
            <b>
              {sessionDuration}
              <small>분</small>
            </b>
            <span>
              {goalLabel} · {environmentLabel}
            </span>
            <small className="session-route-description">
              {atlasRoute.description}
              {intensityChosen
                ? ` · ${machineSessionIntensity.target} ${atlasInteraction.resistance}% · ${machineSessionIntensity.label} RPE ${machineSessionIntensity.rpe}`
                : ""}
            </small>

            <div className="hero-session-controls">
              <div
                className="session-equipment-picker"
                role="group"
                aria-label="장비 선택"
              >
                {(
                  [
                    ["cable", "케이블"],
                    ["dumbbell", "덤벨"],
                    ["treadmill", "트레드밀"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={atlasInteraction.heroEquipment === value}
                    className={
                      atlasInteraction.heroEquipment === value
                        ? "is-selected"
                        : ""
                    }
                    onClick={() => onChangeEquipment(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label className="session-resistance">
                <span>
                  강도 <b>{atlasInteraction.resistance}%</b>
                  <small>{machineSessionIntensity.label}</small>
                </span>
                <input
                  type="range"
                  min={20}
                  max={90}
                  step={2}
                  value={atlasInteraction.resistance}
                  aria-label="세션 강도"
                  style={
                    {
                      "--range-pct": `${((atlasInteraction.resistance - 20) / 70) * 100}%`,
                    } as React.CSSProperties
                  }
                  onChange={event =>
                    onChangeResistance(Number(event.target.value))
                  }
                />
              </label>
            </div>

            <button
              className="hero-session-start"
              onClick={onStartEquipmentSession}
            >
              이 장비로 세션 설계 <ArrowRight size={16} />
            </button>
          </article>
        </div>
        <aside className="hero-side">
          <section className="today-command" aria-label="오늘의 시작">
            <div className="today-command-copy">
              <div className="today-command-title">
                <Brain size={18} aria-hidden="true" />
                {/* 체크인 전에는 기본값에서 나온 판정을 사실처럼 보여 주지 않는다. */}
                <h2>
                  {checkinRecorded
                    ? checkinRecommendation.title
                    : "오늘 컨디션을 아직 모릅니다"}
                </h2>
              </div>
              <p>
                {checkinRecorded
                  ? checkinRecommendation.guidance
                  : "에너지·수면·스트레스·통증을 입력하면 오늘의 세션 강도를 그에 맞춰 안내합니다."}
              </p>
              <button
                className="outline-button"
                onClick={() => onNavigate("session")}
              >
                {checkinRecorded ? "오늘의 기준 확인" : "컨디션 입력하기"}{" "}
                <ArrowRight size={15} />
              </button>
            </div>
          </section>
          <div className="hero-context" aria-label="오늘 운동 상태 요약">
            <article>
              <span>{intensityChosen ? "오늘의 강도" : "기본 시작 강도"}</span>
              <b>
                {machineSessionIntensity.label} · RPE{" "}
                {machineSessionIntensity.rpe}
              </b>
              <small>
                {intensityChosen
                  ? `${machineSessionIntensity.target} ${atlasInteraction.resistance}%`
                  : "장비와 강도를 고르면 반영됩니다"}
              </small>
            </article>
            <article>
              <span>이번 주</span>
              {hasTrainingHistory ? (
                <>
                  <b>{weeklyCompletionPercent}% 완료</b>
                  <small>
                    {weeklyPlanInsight.completed}/{weeklyPlanInsight.total || 0}{" "}
                    세션
                  </small>
                </>
              ) : (
                // 0% 완료 · 0/3 세션은 처음 온 사람에게 알려주는 것이 없다.
                <>
                  <b>아직 기록 없음</b>
                  <small>첫 세션을 마치면 쌓입니다</small>
                </>
              )}
            </article>
            {atlasInteraction.recentEquipmentSession && (
              <HeroRecentEquipmentResume
                label={
                  equipmentSessionSetup[
                    atlasInteraction.recentEquipmentSession.equipment
                  ].label
                }
                resistance={atlasInteraction.recentEquipmentSession.resistance}
                onResume={onResumeRecentSession}
              />
            )}
          </div>
        </aside>
      </section>

      <section className="start-dock" aria-label="오늘의 주요 행동">
        <h2 className="sr-only">바로 시작하기</h2>
        <div className="start-dock-actions">
          <a
            className="start-action start-action-explore"
            href="#explore"
            onClick={event => {
              event.preventDefault();
              onNavigate("explore");
            }}
          >
            <i aria-hidden="true">
              <BookOpen size={18} />
            </i>
            <span>운동 찾기</span>
            <b>
              {catalogStats.exerciseCount.toLocaleString()}종 · 자세·부위·근거
            </b>
            <ChevronRight size={18} aria-hidden="true" />
          </a>
          <button
            className="start-action start-action-session"
            onClick={onStartAllRoundSession}
          >
            <i aria-hidden="true">
              <Timer size={18} />
            </i>
            <span>오늘 세션</span>
            <b>{sessionDuration}분 맞춤 설계</b>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button
            className="start-action start-action-record"
            onClick={onOpenLog}
          >
            <i aria-hidden="true">
              <History size={18} />
            </i>
            <span>운동 기록</span>
            <b>{logCount ? `${logCount}개 기록됨` : "세트·횟수·중량"}</b>
            <Plus size={18} aria-hidden="true" />
          </button>
          <a
            className="start-action start-action-recover"
            href="#recovery"
            onClick={event => {
              event.preventDefault();
              onNavigate("wellness");
            }}
          >
            <i aria-hidden="true">
              <HeartPulse size={18} />
            </i>
            <span>회복 가이드</span>
            <b>불편감·피로 대처</b>
            <ChevronRight size={18} aria-hidden="true" />
          </a>
        </div>
      </section>
      <div className="home-columns">
        <div className="home-main">
          {/* 0% · 0/3 · 0건만 가득한 통계는 처음 온 사람에게 보여줄 것이 없다.
          기록이 쌓인 뒤에만 띄운다. 반면 주간 목표 설정은 시작하는 사람에게
          필요한 출발점이라 항상 남긴다. */}
          {hasTrainingHistory && (
            <section
              className={`weekly-atlas-report signal-${atlasPerformance}`}
              aria-label="주간 아틀라스 요약 리포트"
            >
              <div className="weekly-report-head">
                <div>
                  <h2>이번 주 흐름</h2>
                </div>
                <span>{atlasSignalSummary.title}</span>
              </div>
              <div className="weekly-report-body">
                <div
                  className="weekly-signal-orbit"
                  style={
                    {
                      "--report-progress": `${weeklyCompletionPercent}%`,
                    } as React.CSSProperties
                  }
                >
                  <b>
                    {weeklyCompletionPercent}
                    <small>%</small>
                  </b>
                  <span>완료</span>
                </div>
                <div className="weekly-report-metrics">
                  <article>
                    <span>완료 세션</span>
                    <b>
                      {weeklyPlanInsight.completed}
                      <small>/{weeklyPlanInsight.total || 0}</small>
                    </b>
                  </article>
                  <article>
                    <span>운동 기록</span>
                    <b>{weeklyPlanInsight.loggedThisWeek}</b>
                  </article>
                  <article>
                    <span>아틀라스</span>
                    <b>
                      {atlasPerformance === "surge"
                        ? "높음"
                        : atlasPerformance === "active"
                          ? "순조"
                          : "준비"}
                    </b>
                  </article>
                </div>
                <p>{atlasSignalSummary.detail}</p>
              </div>
            </section>
          )}
          <WeeklyAtlasDetailReport
            showFlow={hasTrainingHistory}
            flow={weeklyCompletionFlow}
            goal={weeklyPlan.goal}
            onGoal={onChangeWeeklyGoal}
            direction={weeklyDirection}
            onOpenSession={() => onNavigate("session")}
          />
        </div>
        <section className="home-recent" aria-label="최근 운동 기록">
          <div className="home-recent-head">
            <h2>최근 기록</h2>
            {recentLogs.length > 0 && (
              <a
                href="#progress"
                className="text-button"
                onClick={event => {
                  event.preventDefault();
                  onNavigate("progress");
                }}
              >
                전체 보기
              </a>
            )}
          </div>
          {recentLogs.length ? (
            <ol>
              {recentLogs.slice(0, 5).map(log => (
                <li key={log.id}>
                  <div>
                    <b>{log.exercise}</b>
                    <small>
                      {log.date.slice(5).replace("-", ".")} · {log.minutes}분 ·
                      RPE {log.intensity}
                    </small>
                  </div>
                  <span>{formatLogDose(log)}</span>
                </li>
              ))}
            </ol>
          ) : (
            <div className="home-recent-empty">
              <p>아직 남긴 기록이 없습니다.</p>
              <button className="outline-button" onClick={onOpenLog}>
                <Plus size={16} /> 기록 추가하기
              </button>
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
