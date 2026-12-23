import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarPlus,
  Check,
  HeartPulse,
  Pencil,
  Plus,
} from "lucide-react";
import { HeroRecentEquipmentResume } from "@/components/HeroRecentEquipmentResume";
import { SectionTitle } from "@/components/SectionPrimitives";
import type { CheckinRecommendation, DailyCheckin } from "@/lib/dailyCheckin";
import { equipmentSessionSetup } from "@/lib/equipmentSessionSetup";
import { goalCopy } from "@/lib/goalCopy";
import type {
  AtlasInteractionPreferences,
  HeroEquipment,
} from "@/lib/localStore";
import type { getPersonalizedProgram } from "@/lib/personalization";
import {
  sessionQuickStarts,
  type buildSession,
  type SessionDuration,
  type SessionEnvironment,
  type SessionGoal,
} from "@/lib/sessionBuilder";
import {
  parseSessionMovements,
  personalizeMovements,
  type SessionMovement,
} from "@/lib/sessionMovement";
import type { TrainingLog } from "@/lib/trainingMetrics";
import type { getWeeklyPlanInsight, WeeklyPlan } from "@/lib/weeklyPlan";
import { doseText } from "@/lib/workoutBoard";
import type { RecoveryRoutineRecord } from "@/lib/wellnessPreferences";

type SessionPlan = ReturnType<typeof buildSession>;

const goalNames: Record<SessionGoal, string> = {
  all_round: "전신 균형",
  strength: "기초 근력",
  endurance: "심폐 리듬",
};
const environmentNames: Record<SessionEnvironment, string> = {
  home: "집·매트",
  gym: "헬스장",
  outdoor: "야외·걷기",
};
const equipmentNames: Record<HeroEquipment, string> = {
  cable: "케이블",
  dumbbell: "덤벨",
  treadmill: "트레드밀",
};

function ChoiceRow<T extends string | number>({
  label,
  options,
  value,
  onChange,
  groupLabel,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  groupLabel?: string;
}) {
  return (
    <div className="session-choice-group">
      <span aria-hidden="true">{label}</span>
      <div role="group" aria-label={groupLabel ?? label}>
        {options.map(option => (
          <button
            key={option.value}
            type="button"
            className={value === option.value ? "is-selected" : ""}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/**
 * 한 자리에 넣을 수 있는 운동이 스무 개 넘는 경우가 있다. 한 가지를 앞에 두고
 * 나머지는 접어 두되, 고르면 그 자리에 바꿔 넣는다.
 */
function SessionMovementItem({
  movement,
  loggable,
  lastFor,
  doneToday,
  onLog,
  onOpenGuide,
}: {
  movement: SessionMovement;
  loggable: (name: string) => boolean;
  lastFor: (name: string) => TrainingLog | undefined;
  doneToday: Set<string>;
  onLog: (name: string, dose?: string) => void;
  onOpenGuide: (name: string) => void;
}) {
  const [swapped, setSwapped] = useState<string | null>(null);
  const [showAlternatives, setShowAlternatives] = useState(false);
  const candidates = [movement.primary, ...movement.alternatives];
  const name =
    swapped && candidates.includes(swapped) ? swapped : movement.primary;
  const last = lastFor(name);
  const canLog = loggable(name);
  const isDone = doneToday.has(name);
  const note = [movement.dose, last && `지난번 ${doseText(last)}`]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <div className="session-movement-row">
        <div>
          {canLog ? (
            <button
              type="button"
              className="session-movement-primary"
              onClick={() => onOpenGuide(name)}
              aria-label={`${name} 자세 보기`}
            >
              {name}
            </button>
          ) : (
            <b className="session-movement-primary">{name}</b>
          )}
          {note && <span className="session-movement-dose">{note}</span>}
        </div>
        {canLog && (
          <button
            type="button"
            className={`session-movement-log${isDone ? " is-done" : ""}`}
            onClick={() => onLog(name, movement.dose)}
            aria-label={`${name} ${isDone ? "오늘 기록함, 한 번 더 기록" : "기록하기"}`}
          >
            {isDone ? (
              <Check size={18} strokeWidth={2.6} aria-hidden="true" />
            ) : (
              "기록"
            )}
          </button>
        )}
      </div>
      {movement.alternatives.length > 0 && (
        <>
          <button
            type="button"
            className="session-movement-swap"
            aria-expanded={showAlternatives}
            onClick={() => setShowAlternatives(current => !current)}
          >
            {showAlternatives
              ? "접기"
              : `다른 운동으로 바꾸기 ${movement.alternatives.length}`}
          </button>
          {showAlternatives && (
            <ul className="session-movement-alternatives">
              {candidates
                .filter(candidate => candidate !== name)
                .map(candidate => (
                  <li key={candidate}>
                    <button
                      type="button"
                      onClick={() => {
                        setSwapped(candidate);
                        setShowAlternatives(false);
                      }}
                    >
                      {candidate}
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

type SessionSceneProps = {
  goal: keyof typeof goalCopy;
  onChangeGoal: (goal: keyof typeof goalCopy) => void;
  plan: ReturnType<typeof getPersonalizedProgram>;
  onOpenProfile: () => void;
  checkin: DailyCheckin;
  onChangeCheckin: (
    field: "energy" | "sleep" | "stress" | "pain",
    value: number
  ) => void;
  checkinRecommendation: CheckinRecommendation;
  /** 오늘 컨디션을 실제로 입력했는지. */
  checkinRecorded: boolean;
  /** 홈의 "컨디션"에서 왔을 때 값이 바뀐다. 접힌 칸을 열고 그리로 옮긴다. */
  checkinRequest: number;
  sessionGoal: SessionGoal;
  onChangeSessionGoal: (goal: SessionGoal) => void;
  sessionEnvironment: SessionEnvironment;
  onChangeSessionEnvironment: (environment: SessionEnvironment) => void;
  sessionDuration: SessionDuration;
  onChangeSessionDuration: (duration: SessionDuration) => void;
  onApplyQuickStart: (quickStart: (typeof sessionQuickStarts)[number]) => void;
  sessionGuidanceOpen: boolean;
  onToggleSessionGuidance: () => void;
  sessionPlan: SessionPlan;
  atlasInteraction: AtlasInteractionPreferences;
  /** 기구를 실제로 고른 적이 있는지. 기본값을 고른 것처럼 칠하지 않는다. */
  equipmentChosen: boolean;
  onChangeEquipment: (equipment: HeroEquipment) => void;
  onChangeResistance: (resistance: number) => void;
  onResumeRecentSession: () => void;
  machineSessionIntensity: { rpe: number; label: string; target: string };
  onOpenBlock: (index: number) => void;
  onOpenSessionLog: () => void;
  onLogMovement: (exercise: string, dose?: string) => void;
  onOpenGuide: (exercise: string) => void;
  isKnownExercise: (name: string) => boolean;
  recentExercises: string[];
  lastFor: (exercise: string) => TrainingLog | undefined;
  doneToday: Set<string>;
  onAddSessionToWeek: () => void;
  weeklyPlan: WeeklyPlan;
  weeklyPlanInsight: ReturnType<typeof getWeeklyPlanInsight>;
  weeklyDirection: string;
  recoverySignal: string | null;
  recoveryHistory: RecoveryRoutineRecord[];
  onChangeWeeklyGoal: (goal: WeeklyPlan["goal"]) => void;
  onToggleWeeklySession: (sessionId: string) => void;
  onStartPlanLog: (session: WeeklyPlan["sessions"][number]) => void;
};

export function SessionScene({
  goal,
  onChangeGoal,
  plan,
  onOpenProfile,
  checkin,
  onChangeCheckin,
  checkinRecommendation,
  checkinRecorded,
  checkinRequest,
  sessionGoal,
  onChangeSessionGoal,
  sessionEnvironment,
  onChangeSessionEnvironment,
  sessionDuration,
  onChangeSessionDuration,
  onApplyQuickStart,
  sessionGuidanceOpen,
  onToggleSessionGuidance,
  sessionPlan,
  atlasInteraction,
  equipmentChosen,
  onChangeEquipment,
  onChangeResistance,
  onResumeRecentSession,
  machineSessionIntensity,
  onOpenBlock,
  onOpenSessionLog,
  onLogMovement,
  onOpenGuide,
  isKnownExercise,
  recentExercises,
  lastFor,
  doneToday,
  onAddSessionToWeek,
  weeklyPlan,
  weeklyPlanInsight,
  weeklyDirection,
  recoverySignal,
  recoveryHistory,
  onChangeWeeklyGoal,
  onToggleWeeklySession,
  onStartPlanLog,
}: SessionSceneProps) {
  const checkinRef = useRef<HTMLDetailsElement | null>(null);
  useEffect(() => {
    if (!checkinRequest || !checkinRef.current) return;
    checkinRef.current.open = true;
    // 장면이 바뀌며 맨 위로 올라간 다음에 옮긴다.
    const timer = window.setTimeout(
      () => checkinRef.current?.scrollIntoView({ block: "center" }),
      80
    );
    return () => window.clearTimeout(timer);
  }, [checkinRequest]);

  const totalMinutes = Math.max(
    sessionPlan.blocks.reduce((sum, block) => sum + block.minutes, 0),
    1
  );
  const recent = atlasInteraction.recentEquipmentSession;
  const recentIsCurrent =
    recent !== null &&
    recent.equipment === atlasInteraction.heroEquipment &&
    equipmentSessionSetup[recent.equipment].goal === sessionGoal &&
    equipmentSessionSetup[recent.equipment].environment === sessionEnvironment;

  return (
    <section
      id="scene-session"
      className="scene-view scene-view-session"
      tabIndex={-1}
    >
      <section id="session" className="session-section section-pad">
        <SectionTitle
          title="루틴"
          description="목표와 장소, 시간을 고르면 순서를 짜 줍니다. 하면서 바로 기록하세요."
        />
        <div className="session-layout">
          <div className="session-options">
            <div
              className="session-quick-starts"
              role="group"
              aria-label="빠른 오늘 세션 시작"
            >
              {sessionQuickStarts.map(preset => {
                const isSelected =
                  sessionGoal === preset.goal &&
                  sessionEnvironment === preset.environment &&
                  sessionDuration === preset.duration;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={isSelected ? "is-current" : ""}
                    aria-pressed={isSelected}
                    onClick={() => onApplyQuickStart(preset)}
                  >
                    <b>{preset.label}</b>
                    <small>{preset.detail}</small>
                  </button>
                );
              })}
            </div>
            <ChoiceRow
              label="목표"
              options={(["all_round", "strength", "endurance"] as const).map(
                value => ({ value, label: goalNames[value] })
              )}
              value={sessionGoal}
              onChange={onChangeSessionGoal}
            />
            <ChoiceRow
              label="장소"
              options={(["home", "gym", "outdoor"] as const).map(value => ({
                value,
                label: environmentNames[value],
              }))}
              value={sessionEnvironment}
              onChange={onChangeSessionEnvironment}
            />
            <ChoiceRow
              label="시간"
              options={([15, 30, 45] as const).map(value => ({
                value,
                label: `${value}분`,
              }))}
              value={sessionDuration}
              onChange={onChangeSessionDuration}
            />

            <details className="session-fold checkin-card" ref={checkinRef}>
              <summary>
                <span>컨디션</span>
                <b>
                  {checkinRecorded
                    ? checkinRecommendation.title
                    : "아직 입력 안 함"}
                </b>
              </summary>
              <p>
                {checkinRecorded
                  ? checkinRecommendation.guidance
                  : "값을 움직이면 오늘 상태로 저장하고 세션 강도를 맞춥니다."}
              </p>
              <div className="checkin-controls">
                {(
                  [
                    ["energy", "에너지"],
                    ["sleep", "수면"],
                    ["stress", "스트레스"],
                    ["pain", "통증·불편감"],
                  ] as const
                ).map(([field, label]) => (
                  <label key={field}>
                    <span>
                      {label}{" "}
                      <b>{checkinRecorded ? `${checkin[field]}/5` : "–"}</b>
                    </span>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.5"
                      value={checkin[field]}
                      onChange={event =>
                        onChangeCheckin(field, Number(event.target.value))
                      }
                    />
                  </label>
                ))}
              </div>
              <button
                type="button"
                className="session-guidance-toggle"
                aria-expanded={sessionGuidanceOpen}
                onClick={onToggleSessionGuidance}
              >
                {sessionGuidanceOpen
                  ? "조절 기준 접기"
                  : "피로·통증 조절 기준 보기"}
              </button>
              {sessionGuidanceOpen && (
                <p>
                  피로·통증·수면 반응이 좋지 않으면 시간을 줄이거나 움직이는
                  범위를 좁히세요.
                </p>
              )}
            </details>

            <details className="session-fold">
              <summary>
                <span>기구·강도</span>
                <b>
                  {equipmentChosen
                    ? `${equipmentNames[atlasInteraction.heroEquipment]} · `
                    : ""}
                  {machineSessionIntensity.label} · RPE{" "}
                  {machineSessionIntensity.rpe}
                </b>
              </summary>
              <ChoiceRow
                label="기구"
                groupLabel="장비 선택"
                options={(["cable", "dumbbell", "treadmill"] as const).map(
                  value => ({ value, label: equipmentNames[value] })
                )}
                value={equipmentChosen ? atlasInteraction.heroEquipment : null}
                onChange={onChangeEquipment}
              />
              <label className="session-resistance">
                <span>
                  강도{" "}
                  <b>
                    {atlasInteraction.resistance}% ·{" "}
                    {machineSessionIntensity.label} RPE{" "}
                    {machineSessionIntensity.rpe}
                  </b>
                </span>
                <input
                  type="range"
                  min={20}
                  max={90}
                  step={2}
                  value={atlasInteraction.resistance}
                  aria-label="세션 강도"
                  onChange={event =>
                    onChangeResistance(Number(event.target.value))
                  }
                />
              </label>
              <p>처음 적는 종목의 힘든 정도(RPE) 시작값으로 들어갑니다.</p>
            </details>
            {recent && !recentIsCurrent && (
              <HeroRecentEquipmentResume
                label={equipmentSessionSetup[recent.equipment].label}
                resistance={recent.resistance}
                onResume={onResumeRecentSession}
              />
            )}
          </div>

          <article className="session-plan">
            <div className="session-plan-head">
              <h3>{sessionPlan.title}</h3>
              {checkinRecorded && <p>{sessionPlan.adjustment}</p>}
            </div>
            <div
              className="session-composition"
              role="group"
              aria-label="세션 구성 비중"
            >
              {sessionPlan.blocks.map((block, index) => (
                <button
                  key={block.label}
                  type="button"
                  style={{ flexGrow: Math.max(block.minutes, 1) }}
                  onClick={() => onOpenBlock(index)}
                  aria-label={`${block.label} 블록 상세 및 편집`}
                >
                  <i aria-hidden="true" />
                  <span>
                    {block.label}{" "}
                    <b>
                      {block.minutes}분
                      <span className="sr-only">
                        {" "}
                        · {Math.round((block.minutes / totalMinutes) * 100)}%
                      </span>
                    </b>
                  </span>
                  <Pencil size={14} aria-hidden="true" />
                </button>
              ))}
            </div>
            <div className="session-blocks">
              {sessionPlan.blocks.map(block => (
                <div key={block.label} className="session-block">
                  <p className="small-label">
                    {block.label} · 약 {block.minutes}분
                  </p>
                  <ul className="session-movement-list">
                    {personalizeMovements(
                      parseSessionMovements(block.items),
                      recentExercises
                    ).map((movement, index) => (
                      <li key={`${index}-${movement.primary}`}>
                        <SessionMovementItem
                          movement={movement}
                          loggable={isKnownExercise}
                          lastFor={lastFor}
                          doneToday={doneToday}
                          onLog={onLogMovement}
                          onOpenGuide={onOpenGuide}
                        />
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="session-plan-actions">
              <button
                type="button"
                className="outline-button"
                onClick={onAddSessionToWeek}
              >
                <CalendarPlus size={18} aria-hidden="true" /> 이번 주 계획에
                추가
              </button>
              <button
                type="button"
                className="dark-button"
                onClick={onOpenSessionLog}
              >
                <Plus size={18} aria-hidden="true" /> 운동 기록 열기
              </button>
            </div>
            <p className="session-safety">
              <HeartPulse size={16} aria-hidden="true" />
              {sessionPlan.safetyNote}
            </p>
          </article>
        </div>
      </section>

      <section
        className="weekly-plan-section section-pad"
        aria-label="이번 주 계획"
      >
        <div className="weekly-plan-head">
          <h2>이번 주 계획</h2>
          <p>
            <b>
              {weeklyPlanInsight.completed}/{weeklyPlanInsight.total}
            </b>{" "}
            완료
          </p>
        </div>
        <div
          className="weekly-progress-track"
          role="img"
          aria-label={`주간 계획 ${weeklyPlanInsight.total}개 중 ${weeklyPlanInsight.completed}개 완료`}
        >
          <i
            style={{
              width: `${
                weeklyPlanInsight.total
                  ? (weeklyPlanInsight.completed / weeklyPlanInsight.total) *
                    100
                  : 0
              }%`,
            }}
          />
        </div>
        <p className="weekly-direction">{weeklyDirection}</p>
        <ul className="weekly-sessions">
          {weeklyPlan.sessions.map(session => (
            <li
              key={session.id}
              className={session.completed ? "is-completed" : ""}
            >
              <button
                type="button"
                className="weekly-check"
                onClick={() => onToggleWeeklySession(session.id)}
                aria-label={`${session.label} ${session.completed ? "완료 해제" : "완료 처리"}`}
                aria-pressed={session.completed}
              >
                <i aria-hidden="true">
                  {session.completed && <Check size={16} strokeWidth={2.6} />}
                </i>
              </button>
              <div>
                <h3>{session.label}</h3>
                <p>
                  {session.weekday}요일 · {session.duration}분
                  {session.recordedAt ? " · 운동 기록과 연결됨" : ""}
                </p>
              </div>
              <button
                type="button"
                className="weekly-log-button"
                onClick={() => onStartPlanLog(session)}
                aria-label={`${session.label} ${session.recordedAt ? "한 번 더 기록" : "기록하기"}`}
              >
                기록
              </button>
            </li>
          ))}
        </ul>
        <div className="weekly-plan-foot">
          <ChoiceRow
            label="목표"
            groupLabel="이번 주 운동 목표"
            options={[
              { value: "all_round" as const, label: "전신" },
              { value: "strength" as const, label: "근력" },
              { value: "endurance" as const, label: "심폐" },
            ]}
            value={weeklyPlan.goal}
            onChange={onChangeWeeklyGoal}
          />
          <p>
            목표를 바꾸면 아직 안 한 세션과 위의 루틴이 함께 바뀝니다. 완료한
            세션은 그대로 둡니다.
          </p>
        </div>
        {recoverySignal && (
          <div className="weekly-recovery">
            <p aria-label="주간 회복 추세 신호">{recoverySignal}</p>
            <ol aria-label="주간 회복 날짜별 추세">
              {[...recoveryHistory].reverse().map((record, index) => (
                <li
                  key={`${record.completedAt ?? record.completedOn}-${index}`}
                >
                  <span>{record.completedOn.slice(5).replace("-", ".")}</span>
                  <b>
                    {record.reflection === "lighter"
                      ? "↑ 가벼워짐"
                      : record.reflection === "pause"
                        ? "쉬어가기"
                        : record.reflection === "same"
                          ? "비슷함"
                          : "체감 없음"}
                  </b>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>

      <section id="program" className="program-section section-pad">
        <div className="program-head">
          <h2>목표별 시작 종목</h2>
          <button type="button" className="text-button" onClick={onOpenProfile}>
            나이·체중·경험 설정 <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>
        <div className="program-card">
          <div className="goal-pills" role="group" aria-label="프로그램 목표">
            {(Object.keys(goalCopy) as Array<keyof typeof goalCopy>).map(
              item => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onChangeGoal(item)}
                  aria-pressed={goal === item}
                  className={goal === item ? "is-selected" : ""}
                >
                  {item}
                </button>
              )
            )}
          </div>
          <p className="program-meta">
            <b>
              {plan.sessionsPerWeek} · {plan.targetRpe}
            </b>{" "}
            {plan.note} {plan.personalizationNote}
          </p>
          <ul className="program-exercise-list">
            {plan.recommendations.map(name => {
              const last = lastFor(name);
              return (
                <li key={name}>
                  {isKnownExercise(name) ? (
                    <button type="button" onClick={() => onOpenGuide(name)}>
                      <b>{name}</b>
                      <span>
                        {last ? `지난번 ${doseText(last)}` : "자세 보기"}
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                  ) : (
                    <b>{name}</b>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="profile-context">{plan.sexConsideration}</p>
        </div>
      </section>
    </section>
  );
}
