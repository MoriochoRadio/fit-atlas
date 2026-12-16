import { ArrowRight, Brain, Check, ChevronRight, Plus } from "lucide-react";
import { HeroRecentEquipmentResume } from "@/components/HeroRecentEquipmentResume";
import { formatLogDose } from "@/components/ProgressCharts";
import { WeeklyAtlasDetailReport } from "@/components/WeeklyAtlasDetailReport";
import type { catalogSummary } from "@/lib/catalogLoader";
import type { CheckinRecommendation } from "@/lib/dailyCheckin";
import { equipmentSessionSetup } from "@/lib/equipmentSessionSetup";
import { toLocalDateKey } from "@/lib/localDate";
import type {
  AtlasInteractionPreferences,
  HeroEquipment,
} from "@/lib/localStore";
import type { CinematicScene } from "@/lib/scenes";
import type {
  SessionBlock,
  SessionDuration,
  SessionEnvironment,
  SessionGoal,
} from "@/lib/sessionBuilder";
import { parseSessionMovements } from "@/lib/sessionMovement";
import type { TrainingLog } from "@/lib/trainingMetrics";
import { formatMinutes, getWeekStrip } from "@/lib/weekStrip";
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
  /** 고른 종목의 지난 값으로 기록 창을 연다. */
  onRepeatLog: (exercise: string) => void;
  machineSessionIntensity: { rpe: number; label: string; target: string };
  atlasRoute: { label: string; description: string };
  checkinRecommendation: CheckinRecommendation;
  catalogStats: typeof catalogSummary;
  sessionGoal: SessionGoal;
  sessionEnvironment: SessionEnvironment;
  sessionDuration: SessionDuration;
  /** 지금 설계된 세션의 준비·주요 움직임·마무리. */
  sessionBlocks: SessionBlock[];
  hasTrainingHistory: boolean;
  /** 최근 기록, 최신이 앞. */
  recentLogs: TrainingLog[];
  weeklyPlan: WeeklyPlan;
  weeklyPlanInsight: ReturnType<typeof getWeeklyPlanInsight>;
  weeklyCompletionFlow: {
    weekday: string;
    planned: number;
    completed: number;
  }[];
  weeklyDirection: string;
  onChangeWeeklyGoal: (goal: WeeklyPlan["goal"]) => void;
};

/** "2026-12-16" → 오늘 / 어제 / 3일 전 / 12.3 */
function relativeDay(date: string, today: string) {
  if (date === today) return "오늘";
  const diff = Math.round(
    (new Date(`${today}T12:00:00`).getTime() -
      new Date(`${date}T12:00:00`).getTime()) /
      86_400_000
  );
  if (diff === 1) return "어제";
  if (diff > 1 && diff < 7) return `${diff}일 전`;
  const [, month, day] = date.split("-");
  return `${Number(month)}.${Number(day)}`;
}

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
  onRepeatLog,
  machineSessionIntensity,
  atlasRoute,
  checkinRecommendation,
  catalogStats,
  sessionGoal,
  sessionEnvironment,
  sessionDuration,
  sessionBlocks,
  hasTrainingHistory,
  recentLogs,
  weeklyPlan,
  weeklyPlanInsight,
  weeklyCompletionFlow,
  weeklyDirection,
  onChangeWeeklyGoal,
}: HeroSceneProps) {
  const now = new Date();
  const today = toLocalDateKey(now);
  const todayLabel = now.toLocaleDateString("ko-KR", {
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

  const week = getWeekStrip(recentLogs, weeklyPlan, now);
  const lastLog = recentLogs[0];
  /** 종목별 가장 최근 기록 한 줄씩. 누르면 그 값으로 기록 창이 열린다. */
  const repeatable: TrainingLog[] = [];
  for (const log of recentLogs) {
    if (repeatable.some(item => item.exercise === log.exercise)) continue;
    repeatable.push(log);
    if (repeatable.length >= 5) break;
  }
  const loggedToday = week.days.some(day => day.isToday && day.logged > 0);
  const sessionMinutes = sessionBlocks.reduce(
    (sum, block) => sum + block.minutes,
    0
  );

  return (
    <section
      id="scene-home"
      className="scene-view scene-view-home"
      tabIndex={-1}
    >
      <header className="home-head">
        <div>
          <p className="hero-date">{todayLabel}</p>
          <h1>오늘의 운동</h1>
        </div>
        {atlasInteraction.recentEquipmentSession && (
          <button className="outline-button" onClick={onResumeRecentSession}>
            최근 세션 이어하기 <ArrowRight size={16} />
          </button>
        )}
      </header>

      {/* 이번 주 띠: 운동한 날만 초록으로 채운다. 홈에서 가장 먼저 읽히는 한 장. */}
      <section className="today-board" aria-label="이번 주 운동">
        <div className="today-board-summary">
          <h2>이번 주</h2>
          {week.entries > 0 ? (
            <p>
              <b>
                {week.activeDays}
                <small>일</small>
              </b>
              <span>
                기록 {week.entries}개 · {formatMinutes(week.minutes)}
                {weeklyPlanInsight.total > 0 &&
                  ` · 계획 ${weeklyPlanInsight.completed}/${weeklyPlanInsight.total}`}
              </span>
            </p>
          ) : lastLog ? (
            <p>
              <span>
                이번 주는 아직 기록이 없습니다. 마지막 기록은{" "}
                {relativeDay(lastLog.date, today)}입니다.
              </span>
            </p>
          ) : (
            <p>
              <span>
                운동 {catalogStats.exerciseCount.toLocaleString()}종에서 골라
                세트를 적으면, 운동한 날이 초록으로 채워집니다. 기록은 이
                기기에만 남습니다.
              </span>
            </p>
          )}
        </div>
        <ol className="week-strip">
          {week.days.map(day => (
            <li
              key={day.date}
              className={[
                day.logged ? "is-done" : "",
                day.isToday ? "is-today" : "",
                day.isFuture ? "is-future" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              aria-current={day.isToday ? "date" : undefined}
              aria-label={`${day.weekday}요일 ${day.dayOfMonth}일${day.isToday ? " 오늘" : ""}, ${
                day.logged
                  ? `기록 ${day.logged}개`
                  : day.planned
                    ? "계획 있음"
                    : "기록 없음"
              }`}
            >
              <span aria-hidden="true">{day.weekday}</span>
              <i aria-hidden="true">
                {day.logged ? (
                  <Check size={18} strokeWidth={2.6} />
                ) : (
                  day.dayOfMonth
                )}
              </i>
              <small aria-hidden="true">
                {day.logged ? `${day.logged}개` : day.planned ? "계획" : " "}
              </small>
            </li>
          ))}
        </ol>
        <div className="today-board-actions">
          <button className="dark-button" onClick={onOpenLog}>
            <Plus size={18} />
            {hasTrainingHistory
              ? loggedToday
                ? "운동 더 기록하기"
                : "오늘 운동 기록하기"
              : "첫 운동 기록하기"}
          </button>
          {!hasTrainingHistory && (
            <button
              className="outline-button"
              onClick={() => onNavigate("explore")}
            >
              운동 둘러보기
            </button>
          )}
        </div>
      </section>

      <div className="home-columns">
        {repeatable.length > 0 && (
          <section className="home-recent" aria-label="최근 운동 기록">
            <div className="home-recent-head">
              <h2>최근 기록</h2>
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
            </div>
            <p className="home-recent-hint">
              누르면 지난 값이 채워진 기록 창이 열립니다.
            </p>
            <ol>
              {repeatable.map(log => (
                <li key={log.id}>
                  <button
                    type="button"
                    onClick={() => onRepeatLog(log.exercise)}
                    aria-label={`${log.exercise} ${formatLogDose(log)}, 같은 값으로 다시 기록`}
                  >
                    <span>
                      <b>{log.exercise}</b>
                      <small>
                        {relativeDay(log.date, today)} · RPE {log.intensity}
                      </small>
                    </span>
                    <em>{formatLogDose(log)}</em>
                    <i aria-hidden="true">
                      <Plus size={16} />
                    </i>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="hero-workspace">
          {/*
            드래그로 돌리는 의사(擬似) 3D 기구를 걷어냈다. 실제로 하던 일은 장비
            선택과 강도 설정 두 가지뿐이라 그대로 읽히는 컨트롤로 남긴다.
            테마·모션 속도는 운동과 무관한 외형 설정이라 화면 설정으로 옮겼다.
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
            <span>{environmentLabel}</span>
            <small className="session-route-description">
              {atlasRoute.description}
              {intensityChosen
                ? ` · ${machineSessionIntensity.target} ${atlasInteraction.resistance}% · ${machineSessionIntensity.label} RPE ${machineSessionIntensity.rpe}`
                : ""}
            </small>

            {sessionBlocks.length > 0 && (
              <ol className="hero-session-blocks" aria-label="세션 순서">
                {sessionBlocks.map(block => (
                  <li
                    key={block.label}
                    style={{
                      flexGrow: Math.max(block.minutes, 1),
                      flexBasis: `${(block.minutes / Math.max(sessionMinutes, 1)) * 100}%`,
                    }}
                  >
                    <i aria-hidden="true" />
                    <span>
                      {block.label} <b>{block.minutes}분</b>
                    </span>
                    <small>
                      {parseSessionMovements(block.items)
                        .slice(0, 2)
                        .map(movement => movement.primary)
                        .join(", ")}
                    </small>
                  </li>
                ))}
              </ol>
            )}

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
                  <small>
                    {machineSessionIntensity.label} · RPE{" "}
                    {machineSessionIntensity.rpe}
                  </small>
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
              <span>이번 주 계획</span>
              <b>
                {weeklyPlanInsight.completed}/{weeklyPlanInsight.total || 0}{" "}
                세션
              </b>
              <small>
                {weeklyPlanInsight.total &&
                weeklyPlanInsight.completed === weeklyPlanInsight.total
                  ? "계획을 모두 마쳤습니다"
                  : "세션 설계에서 완료를 체크합니다"}
              </small>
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

        <WeeklyAtlasDetailReport
          // 요일별 기록은 맨 위 주간 띠가 보여 준다. 이 막대는 계획한 세션을
          // 하나라도 완료했을 때만 뜻이 있다.
          showFlow={weeklyPlanInsight.completed > 0}
          flow={weeklyCompletionFlow}
          goal={weeklyPlan.goal}
          onGoal={onChangeWeeklyGoal}
          direction={weeklyDirection}
          onOpenSession={() => onNavigate("session")}
        />
      </div>

      {/* 다른 화면으로 가는 길. 왼쪽 메뉴·아래 탭과 겹치므로 맨 아래 한 줄로 낮춘다. */}
      <section className="start-dock" aria-label="오늘의 주요 행동">
        <h2 className="sr-only">바로 가기</h2>
        <div className="start-dock-actions">
          <a
            className="start-action"
            href="#explore"
            onClick={event => {
              event.preventDefault();
              onNavigate("explore");
            }}
          >
            <span>운동 찾기</span>
            <b>{catalogStats.exerciseCount.toLocaleString()}종</b>
            <ChevronRight size={16} aria-hidden="true" />
          </a>
          <button className="start-action" onClick={onStartAllRoundSession}>
            <span>오늘 세션</span>
            <b>{sessionDuration}분</b>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
          <a
            className="start-action"
            href="#anatomy"
            onClick={event => {
              event.preventDefault();
              onNavigate("anatomy");
            }}
          >
            <span>바디 맵</span>
            <b>부위별</b>
            <ChevronRight size={16} aria-hidden="true" />
          </a>
          <a
            className="start-action"
            href="#wellness"
            onClick={event => {
              event.preventDefault();
              onNavigate("wellness");
            }}
          >
            <span>회복 가이드</span>
            <b>불편감·피로</b>
            <ChevronRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>
    </section>
  );
}
