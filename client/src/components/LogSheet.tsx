import {
  Check,
  ChevronDown,
  ChevronLeft,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ModalDialog } from "@/components/ModalDialog";
import type { Exercise } from "@/lib/catalogTypes";
import { matchesKeyword } from "@/lib/exerciseFilters";
import { formatRest } from "@/lib/logDrafts";
import {
  describeChangeFromLast,
  type LogFormValues,
} from "@/lib/logFormDefaults";
import type { LogFormErrors } from "@/lib/logFormValidation";
import type { SafetyThreshold } from "@/lib/safetyThresholds";
import type { TrainingLog } from "@/lib/trainingMetrics";
import { doseText, relativeDay, type NextExercise } from "@/lib/workoutBoard";

/** 처음 적는 사람에게 보여 줄, 이름만 들어도 아는 종목. 카탈로그에 있는 것만 쓴다. */
export const starterExercises = [
  "바벨 백 스쿼트",
  "덤벨 벤치 프레스",
  "랫 풀다운",
  "레그 프레스",
  "푸시업",
  "프런트 플랭크",
  "빠른 걷기",
] as const;

const maxSetMarks = 12;

/** 1초마다 다시 그려 쉰 시간을 보여 준다. */
export function RestClock({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  return <time className="rest-clock">{formatRest(startedAt, now)}</time>;
}

type NumberField = "sets" | "reps" | "load" | "minutes";

/** 큰 − / + 단추가 달린 숫자 칸. 길게 누르면 계속 바뀐다. */
function Stepper({
  label,
  unit,
  field,
  step,
  value,
  error,
  onChange,
}: {
  label: string;
  unit?: string;
  field: NumberField;
  step: number;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const valueRef = useRef(value);
  valueRef.current = value;
  const holdRef = useRef<{ timer: number; repeated: boolean } | null>(null);

  const change = (delta: number) => {
    const current = Number(valueRef.current);
    const base = Number.isFinite(current) ? current : 0;
    // 빈 칸이나 글자는 0에서 시작하고 0 아래로 내려가지 않는다.
    const next = String(Math.max(0, Math.round((base + delta) * 10) / 10));
    valueRef.current = next;
    onChange(next);
  };
  const release = () => {
    if (holdRef.current) window.clearTimeout(holdRef.current.timer);
  };
  const hold = (delta: number) => {
    release();
    const state = { timer: 0, repeated: false };
    holdRef.current = state;
    const repeat = () => {
      state.repeated = true;
      change(delta);
      state.timer = window.setTimeout(repeat, 110);
    };
    state.timer = window.setTimeout(repeat, 450);
  };
  useEffect(() => release, []);

  const button = (delta: number, name: string, icon: ReactNode) => (
    <button
      type="button"
      className="log-step"
      aria-label={name}
      onPointerDown={() => hold(delta)}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={release}
      onContextMenu={event => event.preventDefault()}
      onClick={() => {
        const repeated = holdRef.current?.repeated;
        holdRef.current = null;
        if (!repeated) change(delta);
      }}
    >
      {icon}
    </button>
  );

  return (
    <div className={`log-stepper log-stepper-${field}`}>
      <label htmlFor={`log-${field}`}>
        {label}
        {unit && <small> {unit}</small>}
      </label>
      {button(-step, `${label} ${step} 줄이기`, <Minus size={22} />)}
      <input
        id={`log-${field}`}
        inputMode={field === "load" ? "decimal" : "numeric"}
        value={value}
        onFocus={event => event.currentTarget.select()}
        onChange={event => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `log-${field}-error` : undefined}
      />
      {button(step, `${label} ${step} 늘리기`, <Plus size={22} />)}
      {error && (
        <small
          id={`log-${field}-error`}
          className="log-field-error"
          role="alert"
        >
          {error}
        </small>
      )}
    </div>
  );
}

export type LogSheetProps = {
  mode: "new" | "edit";
  picking: boolean;
  values: LogFormValues;
  /** 시간·거리로 적는 종목이면 세트 칸 대신 시간 칸을 앞에 둔다. */
  timeBased: boolean;
  errors: LogFormErrors;
  today: string;
  logs: TrainingLog[];
  last: TrainingLog | null;
  recentExercises: string[];
  next: NextExercise[];
  doneToday: string[];
  draftExercises: string[];
  favorites: Exercise[];
  catalog: Exercise[];
  catalogReady: boolean;
  thresholds: SafetyThreshold[];
  doneSets: number;
  restStartedAt: number | null;
  onChange: (patch: Partial<LogFormValues>) => void;
  onDoneSets: (count: number) => void;
  onPick: (exercise: string) => void;
  onPicking: (picking: boolean) => void;
  onSave: (keepGoing: boolean) => void;
  onDelete: () => void;
  onOpenGuide: (exercise: string) => void;
  onClose: () => void;
};

export function LogSheet(props: LogSheetProps) {
  const { mode, picking, values, timeBased, errors, today, last } = props;
  const editing = mode === "edit";
  const hiddenError = Boolean(
    errors.date ||
      errors.intensity ||
      errors.distance ||
      (timeBased ? errors.sets : errors.minutes)
  );
  const [detailsOpen, setDetailsOpen] = useState(editing);
  const showDetails = detailsOpen || hiddenError;
  const change = describeChangeFromLast(props.logs, values);
  const setCount = Math.floor(Number(values.sets));
  const marks =
    !editing && !timeBased && setCount >= 1
      ? Math.min(setCount, maxSetMarks)
      : 0;

  const minutesField = (
    <Stepper
      label="운동 시간"
      unit="분"
      field="minutes"
      step={5}
      value={values.minutes}
      error={errors.minutes}
      onChange={minutes => props.onChange({ minutes })}
    />
  );
  const distanceField = (
    <label className="log-distance">
      <span className="log-field-name">거리 · 선택</span>
      <span className="log-distance-box">
        <input
          inputMode="decimal"
          placeholder={timeBased ? "예: 5" : "유산소일 때만"}
          value={values.distance}
          aria-invalid={errors.distance ? true : undefined}
          onChange={event => props.onChange({ distance: event.target.value })}
        />
        <select
          value={values.distanceUnit}
          aria-label="거리 단위"
          onChange={event =>
            props.onChange({ distanceUnit: event.target.value as "km" | "m" })
          }
        >
          <option value="km">km</option>
          <option value="m">m</option>
        </select>
      </span>
      {errors.distance && (
        <small className="log-field-error" role="alert">
          {errors.distance}
        </small>
      )}
    </label>
  );
  const setsField = (
    <Stepper
      label="세트"
      field="sets"
      step={1}
      value={values.sets}
      error={errors.sets}
      onChange={sets => props.onChange({ sets })}
    />
  );
  const strengthFields = (
    <>
      <Stepper
        label="중량"
        unit="kg"
        field="load"
        step={2.5}
        value={values.load}
        error={errors.load}
        onChange={load => props.onChange({ load })}
      />
      <Stepper
        label="횟수"
        unit="회"
        field="reps"
        step={1}
        value={values.reps}
        error={errors.reps}
        onChange={reps => props.onChange({ reps })}
      />
      {setsField}
    </>
  );

  return (
    <ModalDialog
      className={`log-modal log-sheet${picking ? " is-picking" : ""}`}
      labelledBy="log-title"
      onClose={props.onClose}
    >
      <div className="log-sheet-bar">
        {picking && values.exercise && props.logs.length > 0 ? (
          <button
            type="button"
            className="icon-button"
            aria-label="숫자 적는 화면으로 돌아가기"
            onClick={() => props.onPicking(false)}
          >
            <ChevronLeft size={20} />
          </button>
        ) : null}
        <h2 id="log-title">{editing ? "기록 고치기" : "운동 기록 추가"}</h2>
        <button
          onClick={props.onClose}
          className="icon-button"
          aria-label="닫기"
        >
          <X size={20} />
        </button>
      </div>

      {props.logs.length === 0 && !editing && (
        <p className="log-helper">
          모든 수치를 완벽히 기억할 필요는 없습니다. 기억나는 만큼만 적고 나중에
          고쳐도 됩니다.
        </p>
      )}

      {picking && (
        <ExercisePicker
          today={today}
          next={props.next}
          doneToday={props.doneToday}
          draftExercises={props.draftExercises}
          favorites={props.favorites}
          catalog={props.catalog}
          catalogReady={props.catalogReady}
          logs={props.logs}
          onPick={props.onPick}
        />
      )}

      <div className="log-form log-entry">
        <div className="log-exercise-head">
          <div>
            <h3>{values.exercise}</h3>
            {editing ? (
              <p>{relativeDay(values.date, today)} 기록</p>
            ) : last ? (
              <p>
                지난번 <b>{doseText(last)}</b>{" "}
                <span>{relativeDay(last.date, today)}</span>
              </p>
            ) : (
              <p>처음 적는 종목입니다</p>
            )}
          </div>
          <div className="log-exercise-links">
            <button type="button" onClick={() => props.onPicking(true)}>
              종목 바꾸기
            </button>
            <button
              type="button"
              onClick={() => props.onOpenGuide(values.exercise)}
            >
              자세 보기
            </button>
          </div>
        </div>

        {!editing && props.recentExercises.length > 0 && (
          <div
            className="log-recent-exercises"
            role="group"
            aria-label="최근 기록한 종목으로 바꾸기"
          >
            {props.recentExercises.map(exercise => (
              <button
                key={exercise}
                type="button"
                className={values.exercise === exercise ? "is-current" : ""}
                aria-pressed={values.exercise === exercise}
                onClick={() => props.onPick(exercise)}
              >
                {exercise}
              </button>
            ))}
          </div>
        )}

        {props.thresholds.length > 0 && (
          <div className="log-safety-notice" role="status">
            <ShieldCheck size={16} />
            <div>
              <b>내가 정해 둔 확인 사항</b>
              {props.thresholds.map(threshold => (
                <p key={threshold.id}>{threshold.note}</p>
              ))}
            </div>
          </div>
        )}

        <section className="log-numbers" aria-label="기록할 숫자">
          {timeBased ? (
            <>
              {minutesField}
              {distanceField}
            </>
          ) : (
            strengthFields
          )}
        </section>
        {!editing && change && (
          <p className="log-change-hint" aria-live="polite">
            {change}
          </p>
        )}

        {marks > 0 && (
          <section className="log-sets" aria-label="끝낸 세트 표시">
            <div className="log-sets-head">
              <span>
                {props.doneSets
                  ? `${props.doneSets}세트 끝`
                  : "세트를 끝낼 때마다 누르세요"}
              </span>
              {props.restStartedAt !== null && props.doneSets > 0 && (
                <span className="log-rest">
                  쉰 시간 <RestClock startedAt={props.restStartedAt} />
                </span>
              )}
            </div>
            <div className="log-set-marks">
              {Array.from({ length: marks }, (_, index) => {
                const done = index < props.doneSets;
                return (
                  <button
                    key={index}
                    type="button"
                    className={done ? "is-done" : ""}
                    aria-pressed={done}
                    aria-label={`${index + 1}세트 ${done ? "끝냄" : "끝냄으로 표시"}`}
                    onClick={() =>
                      // 마지막으로 끝낸 세트를 다시 누르면 그 표시만 거둔다.
                      props.onDoneSets(
                        index + 1 === props.doneSets ? index : index + 1
                      )
                    }
                  >
                    {done ? <Check size={20} strokeWidth={2.6} /> : index + 1}
                  </button>
                );
              })}
            </div>
            {props.doneSets > 0 && props.doneSets < setCount && (
              <button
                type="button"
                className="log-sets-trim"
                onClick={() => props.onChange({ sets: String(props.doneSets) })}
              >
                오늘은 {props.doneSets}세트로 끝내기
              </button>
            )}
          </section>
        )}

        <section
          className={`log-details${showDetails ? " is-open" : ""}`}
          aria-label="시간·강도·날짜"
        >
          <button
            type="button"
            className="log-details-toggle"
            aria-expanded={showDetails}
            aria-controls="log-details-body"
            onClick={() => setDetailsOpen(open => !open)}
          >
            <span>
              {timeBased ? "" : `${values.minutes || "–"}분 · `}힘든 정도{" "}
              {values.intensity}/10 · {relativeDay(values.date, today)}
            </span>
            <em>
              {showDetails ? "접기" : "바꾸기"}
              <ChevronDown size={16} aria-hidden="true" />
            </em>
          </button>
          <div id="log-details-body" className="log-details-body">
            {timeBased ? setsField : minutesField}
            <label className="log-rpe">
              <span className="log-field-name">
                힘든 정도 (RPE) <b>{values.intensity}/10</b>
              </span>
              <input
                type="range"
                min="1"
                max="10"
                value={values.intensity}
                style={
                  {
                    "--range-pct": `${((Number(values.intensity) - 1) / 9) * 100}%`,
                  } as CSSProperties
                }
                onChange={event =>
                  props.onChange({ intensity: event.target.value })
                }
              />
              <small className="log-rpe-scale" aria-hidden="true">
                <i>1 아주 가벼움</i>
                <i>10 더는 못 함</i>
              </small>
            </label>
            <label className="log-date">
              <span className="log-field-name">운동한 날</span>
              <input
                type="date"
                max={today}
                value={values.date}
                onChange={event => props.onChange({ date: event.target.value })}
                aria-invalid={errors.date ? true : undefined}
              />
              {errors.date && (
                <small className="log-field-error" role="alert">
                  {errors.date}
                </small>
              )}
            </label>
            {timeBased ? null : distanceField}
          </div>
        </section>

        <div className="log-submit-bar">
          {editing ? (
            <>
              <button
                type="button"
                className="outline-button log-delete"
                onClick={props.onDelete}
              >
                <Trash2 size={18} /> 지우기
              </button>
              <button
                type="button"
                className="dark-button"
                onClick={() => props.onSave(false)}
              >
                고친 내용 저장
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="outline-button"
                onClick={() => props.onSave(false)}
              >
                저장
              </button>
              <button
                type="button"
                className="dark-button"
                onClick={() => props.onSave(true)}
              >
                저장하고 다음 종목
              </button>
            </>
          )}
        </div>
      </div>
    </ModalDialog>
  );
}

type PickerProps = Pick<
  LogSheetProps,
  | "today"
  | "next"
  | "doneToday"
  | "draftExercises"
  | "favorites"
  | "catalog"
  | "catalogReady"
  | "logs"
  | "onPick"
>;

function ExercisePicker({
  today,
  next,
  doneToday,
  draftExercises,
  favorites,
  catalog,
  catalogReady,
  logs,
  onPick,
}: PickerProps) {
  const [query, setQuery] = useState("");
  const lastByExercise = useMemo(() => {
    const map = new Map<string, TrainingLog>();
    for (const log of logs) {
      const known = map.get(log.exercise);
      if (!known || log.date > known.date) map.set(log.exercise, log);
    }
    return map;
  }, [logs]);
  const searching = query.trim().length > 0;
  const matched = useMemo(() => {
    if (!searching) return [];
    const found = catalog.filter(exercise => matchesKeyword(exercise, query));
    // 내가 해 본 종목이 먼저, 그다음 이름이 짧은(기본형) 종목이 먼저 나온다.
    return found
      .sort(
        (a, b) =>
          Number(lastByExercise.has(b.name)) -
            Number(lastByExercise.has(a.name)) || a.name.length - b.name.length
      )
      .slice(0, 40);
  }, [catalog, lastByExercise, query, searching]);

  const row = (name: string, note?: string) => {
    const last = lastByExercise.get(name);
    return (
      <li key={name}>
        <button type="button" onClick={() => onPick(name)}>
          <span>
            <b>{name}</b>
            <small>
              {draftExercises.includes(name)
                ? "적던 중"
                : last
                  ? relativeDay(last.date, today)
                  : note}
            </small>
          </span>
          {last && <em>{doseText(last)}</em>}
        </button>
      </li>
    );
  };
  const known = new Set([...next.map(item => item.exercise), ...doneToday]);
  const extraFavorites = favorites.filter(item => !known.has(item.name));

  return (
    <div className="log-picker">
      <label className="log-search-box">
        <span className="sr-only">종목 검색</span>
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          enterKeyHint="search"
          value={query}
          placeholder="종목 이름이나 부위 (예: 스쿼트, 허벅지)"
          aria-label="기록할 운동 검색"
          onChange={event => setQuery(event.target.value)}
        />
      </label>
      {searching ? (
        <section aria-label="검색 결과">
          <p className="log-picker-count" aria-live="polite">
            {matched.length
              ? `${matched.length === 40 ? "앞의 40" : matched.length}개`
              : catalogReady
                ? "맞는 종목이 없습니다. 다른 말로 찾아보세요."
                : "종목을 불러오는 중입니다."}
          </p>
          <ul className="log-picker-list">
            {matched.map(exercise =>
              row(
                exercise.name,
                `${exercise.category} · ${exercise.regions.join("·")}`
              )
            )}
          </ul>
        </section>
      ) : (
        <>
          {next.length > 0 && (
            <section aria-label="다음 종목">
              <h3>다음 종목</h3>
              <ul className="log-picker-list">
                {next.map(item => row(item.exercise))}
              </ul>
            </section>
          )}
          {extraFavorites.length > 0 && (
            <section aria-label="즐겨찾기">
              <h3>즐겨찾기</h3>
              <ul className="log-picker-list">
                {extraFavorites.map(item => row(item.name, item.category))}
              </ul>
            </section>
          )}
          {logs.length === 0 && (
            <section aria-label="많이 하는 종목">
              <h3>처음이라면</h3>
              <ul className="log-picker-list">
                {starterExercises.map(name => {
                  const exercise = catalog.find(item => item.name === name);
                  return exercise
                    ? row(
                        name,
                        `${exercise.category} · ${exercise.regions.join("·")}`
                      )
                    : null;
                })}
              </ul>
            </section>
          )}
          {doneToday.length > 0 && (
            <section aria-label="오늘 한 종목">
              <h3>오늘 한 종목 한 번 더</h3>
              <ul className="log-picker-list">
                {doneToday.map(name => row(name))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/**
 * 적던 기록이 있으면 어느 화면에서든 아래에 떠 있는 막대. 자세를 보러 갔다가
 * 한 번에 돌아온다.
 */
export function ActiveLogBar({
  exercise,
  doneSets,
  sets,
  restStartedAt,
  onResume,
  onDiscard,
}: {
  exercise: string;
  doneSets: number;
  sets: string;
  restStartedAt: number | null;
  onResume: () => void;
  onDiscard: () => void;
}) {
  return (
    <aside className="active-log-bar" aria-label="적던 기록">
      <button type="button" className="active-log-resume" onClick={onResume}>
        <span>
          <b>{exercise}</b>
          <small>
            {doneSets ? `${doneSets}/${sets}세트` : "적던 기록"}
            {restStartedAt !== null && doneSets > 0 && (
              <>
                {" · 쉰 시간 "}
                <RestClock startedAt={restStartedAt} />
              </>
            )}
          </small>
        </span>
        <em>이어 적기</em>
      </button>
      <button
        type="button"
        className="active-log-discard"
        aria-label={`${exercise} 적던 기록 버리기`}
        onClick={onDiscard}
      >
        <X size={18} />
      </button>
    </aside>
  );
}
