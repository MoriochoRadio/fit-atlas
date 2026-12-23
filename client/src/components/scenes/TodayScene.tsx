import {
  Check,
  ChevronRight,
  Dumbbell,
  HeartPulse,
  PersonStanding,
  Plus,
  Timer,
} from "lucide-react";
import { starterExercises } from "@/components/LogSheet";
import type { Exercise } from "@/lib/catalogTypes";
import type { CheckinRecommendation } from "@/lib/dailyCheckin";
import type { LogDrafts } from "@/lib/logDrafts";
import type { CinematicScene } from "@/lib/scenes";
import type { TrainingLog } from "@/lib/trainingMetrics";
import { formatMinutes, getWeekStrip } from "@/lib/weekStrip";
import type { WeeklyPlan } from "@/lib/weeklyPlan";
import {
  describeDose,
  doseText,
  relativeDay,
  summarizeLogs,
  type NextExercise,
  type WorkoutBoard,
} from "@/lib/workoutBoard";

type TodaySceneProps = {
  today: string;
  logs: TrainingLog[];
  board: WorkoutBoard;
  drafts: LogDrafts;
  weeklyPlan: WeeklyPlan;
  catalog: Exercise[];
  catalogCount: number;
  /** "30분 · 헬스장 · 전신 균형" */
  sessionLabel: string;
  checkinRecorded: boolean;
  checkinRecommendation: CheckinRecommendation;
  onNavigate: (scene: CinematicScene) => void;
  onOpenCheckin: () => void;
  onOpenLog: (exercise?: string) => void;
  onOpenPicker: () => void;
  onRepeat: (exercise: string) => void;
  onEdit: (log: TrainingLog) => void;
};

/** 최근 기록의 흐름을 글자 높이로 보여 주는 작은 선. 값이 두 개 이상일 때만 그린다. */
function Trail({ values }: { values: number[] }) {
  if (values.length < 2) return <span className="next-trail" />;
  const low = Math.min(...values);
  const span = Math.max(...values) - low || 1;
  const points = values
    .map(
      (value, index) =>
        `${(index / (values.length - 1)) * 60 + 2},${20 - ((value - low) / span) * 16}`
    )
    .join(" ");
  return (
    <svg
      className="next-trail"
      viewBox="0 0 64 24"
      width="64"
      height="24"
      aria-hidden="true"
    >
      <polyline points={points} />
    </svg>
  );
}

function NextRow({
  item,
  today,
  draftSets,
  onOpen,
  onRepeat,
}: {
  item: NextExercise;
  today: string;
  /** 적던 중이면 "3/5세트" */
  draftSets: string | null;
  onOpen: () => void;
  onRepeat: () => void;
}) {
  const dose = describeDose(item.last);
  return (
    <li>
      <button
        type="button"
        className="next-open"
        onClick={onOpen}
        aria-label={`${item.exercise}, 지난번 ${doseText(item.last)}, 숫자 고쳐서 기록`}
      >
        <span className="next-name">
          <b>{item.exercise}</b>
          <small>
            {draftSets
              ? `적던 중 ${draftSets}`
              : relativeDay(item.last.date, today)}
          </small>
        </span>
        <Trail values={item.trail} />
        <span className="next-dose">
          <strong>
            {dose.main}
            <small>{dose.unit}</small>
          </strong>
          {dose.sub && <span>{dose.sub}</span>}
        </span>
      </button>
      <button
        type="button"
        className="next-repeat"
        onClick={onRepeat}
        aria-label={`${item.exercise} 지난번과 같은 값으로 저장`}
      >
        <Check size={22} strokeWidth={2.4} aria-hidden="true" />
      </button>
    </li>
  );
}

export function TodayScene({
  today,
  logs,
  board,
  drafts,
  weeklyPlan,
  catalog,
  catalogCount,
  sessionLabel,
  checkinRecorded,
  checkinRecommendation,
  onNavigate,
  onOpenCheckin,
  onOpenLog,
  onOpenPicker,
  onRepeat,
  onEdit,
}: TodaySceneProps) {
  const now = new Date(`${today}T12:00:00`);
  const week = getWeekStrip(logs, weeklyPlan, now);
  const done = summarizeLogs(board.done);
  const hasLogs = logs.length > 0;

  return (
    <section
      id="scene-home"
      className="scene-view scene-view-home"
      tabIndex={-1}
    >
      <header className="today-head">
        <div>
          <p>
            {now.toLocaleDateString("ko-KR", {
              month: "long",
              day: "numeric",
              weekday: "long",
            })}
          </p>
          <h1>오늘의 운동</h1>
        </div>
        <button className="dark-button" onClick={onOpenPicker}>
          <Plus size={18} aria-hidden="true" />
          {hasLogs ? "다른 종목 기록" : "첫 운동 기록하기"}
        </button>
      </header>

      <section className="today-week" aria-label="이번 주 운동">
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
            </li>
          ))}
        </ol>
        <p>
          {week.entries > 0 ? (
            <>
              이번 주 <b>{week.activeDays}일</b> 운동 ·{" "}
              {formatMinutes(week.minutes)}
            </>
          ) : hasLogs ? (
            "이번 주는 아직 기록이 없습니다"
          ) : (
            "운동한 날이 초록으로 채워집니다"
          )}
        </p>
      </section>

      <div className="today-lists">
        {board.done.length > 0 && (
          <section className="today-done" aria-label="오늘 한 운동">
            <div className="today-list-head">
              <h2>오늘 한 운동</h2>
              <p>
                {done.exercises}종목 · {formatMinutes(done.minutes)}
                {done.volume > 0 &&
                  ` · 든 무게 합 ${Math.round(done.volume).toLocaleString()}kg`}
              </p>
            </div>
            <ul className="row-list">
              {board.done.map(log => (
                <li key={log.id}>
                  <button
                    type="button"
                    onClick={() => onEdit(log)}
                    aria-label={`${log.exercise} ${doseText(log)}, 기록 고치기`}
                  >
                    <Check size={18} strokeWidth={2.6} aria-hidden="true" />
                    <b>{log.exercise}</b>
                    <span>{doseText(log)}</span>
                    <em>고치기</em>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {board.next.length > 0 && (
          <section className="today-next" aria-label="다음 종목">
            <div className="today-list-head">
              <h2>{board.done.length ? "다음 종목" : "지난번 무게"}</h2>
              <p>
                줄을 누르면 고쳐서 적고,{" "}
                <Check size={14} strokeWidth={2.6} aria-label="체크 버튼" />를
                누르면 그대로 저장됩니다
              </p>
            </div>
            <ul className="row-list">
              {board.next.slice(0, 6).map(item => {
                const draft = drafts[item.exercise];
                return (
                  <NextRow
                    key={item.exercise}
                    item={item}
                    today={today}
                    draftSets={
                      draft
                        ? `${draft.doneSets}/${draft.values.sets}세트`
                        : null
                    }
                    onOpen={() => onOpenLog(item.exercise)}
                    onRepeat={() => onRepeat(item.exercise)}
                  />
                );
              })}
            </ul>
          </section>
        )}

        {!hasLogs && (
          <section className="today-start" aria-label="첫 기록">
            <div className="today-list-head">
              <h2>오늘 무엇을 하세요?</h2>
              <p>
                한 번 적어 두면 다음부터 지난번 무게가 여기에 먼저 보입니다.
                기록은 이 브라우저에만 저장됩니다.
              </p>
            </div>
            <ul className="row-list">
              {starterExercises.map(name => {
                const exercise = catalog.find(item => item.name === name);
                if (!exercise) return null;
                return (
                  <li key={name}>
                    <button type="button" onClick={() => onOpenLog(name)}>
                      <b>{name}</b>
                      <span>{exercise.regions.join(" · ")}</span>
                      <Plus size={18} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>

      <section className="today-links" aria-label="오늘의 주요 행동">
        <h2 className="sr-only">다른 화면으로</h2>
        <button type="button" onClick={() => onNavigate("session")}>
          <Timer size={18} aria-hidden="true" />
          <span>
            <b>오늘 루틴</b>
            <small>{sessionLabel}</small>
          </span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
        <button type="button" onClick={onOpenCheckin}>
          <HeartPulse size={18} aria-hidden="true" />
          <span>
            <b>컨디션</b>
            <small>
              {checkinRecorded
                ? checkinRecommendation.title
                : "입력하면 루틴 강도를 맞춰 줍니다"}
            </small>
          </span>
          <ChevronRight size={16} aria-hidden="true" />
        </button>
        <a
          href="#explore"
          onClick={event => {
            event.preventDefault();
            onNavigate("explore");
          }}
        >
          <Dumbbell size={18} aria-hidden="true" />
          <span>
            <b>운동 찾기</b>
            <small>{catalogCount.toLocaleString()}종 자세와 주의점</small>
          </span>
          <ChevronRight size={16} aria-hidden="true" />
        </a>
        <a
          href="#anatomy"
          onClick={event => {
            event.preventDefault();
            onNavigate("anatomy");
          }}
        >
          <PersonStanding size={18} aria-hidden="true" />
          <span>
            <b>부위 지도</b>
            <small>부위를 눌러 운동 찾기</small>
          </span>
          <ChevronRight size={16} aria-hidden="true" />
        </a>
        <a
          href="#wellness"
          onClick={event => {
            event.preventDefault();
            onNavigate("wellness");
          }}
        >
          <HeartPulse size={18} aria-hidden="true" />
          <span>
            <b>회복 가이드</b>
            <small>뻐근하거나 지친 날</small>
          </span>
          <ChevronRight size={16} aria-hidden="true" />
        </a>
      </section>
    </section>
  );
}
