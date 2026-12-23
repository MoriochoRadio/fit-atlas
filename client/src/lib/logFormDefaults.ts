import type { Exercise } from "./catalogTypes";
import type { TrainingLog } from "./trainingMetrics";

export type LogFormValues = {
  date: string;
  exercise: string;
  sets: string;
  reps: string;
  load: string;
  minutes: string;
  distance: string;
  distanceUnit: "km" | "m";
  intensity: string;
};

/** 기록이 하나도 없을 때 쓰는 값. 가벼운 시작을 가정한다. */
export const emptyLogFormValues: Omit<LogFormValues, "date" | "exercise"> = {
  sets: "3",
  reps: "8",
  load: "40",
  minutes: "35",
  distance: "",
  distanceUnit: "km",
  intensity: "6",
};

const timeBasedCategories = ["러닝", "유산소"];

/** 세트 대신 시간·거리로 적는 종목인가. 지난 기록이 있으면 그 모양을 따른다. */
export function isTimeBasedExercise(
  exercise: Pick<Exercise, "category"> | undefined,
  last?: Pick<TrainingLog, "distance" | "distanceKm" | "load" | "sets" | "reps">
) {
  if (last)
    return (
      Boolean(last.distance || last.distanceKm) ||
      (!last.load && last.sets <= 1 && last.reps <= 1)
    );
  return exercise ? timeBasedCategories.includes(exercise.category) : false;
}

/**
 * 처음 적는 종목의 시작값. 예전에는 종목과 상관없이 3×8·40kg·35분이라
 * 푸시업을 처음 적어도 40kg 이 들어가 있었다. 무게는 짐작해서 채우지 않고 비워 둔다(0).
 */
export function startingValuesFor(
  exercise: Pick<Exercise, "category"> | undefined
): typeof emptyLogFormValues {
  if (isTimeBasedExercise(exercise))
    return {
      ...emptyLogFormValues,
      sets: "1",
      reps: "1",
      load: "0",
      minutes: "20",
      intensity: "5",
    };
  return {
    ...emptyLogFormValues,
    sets: "3",
    reps: "10",
    load: "0",
    minutes: "10",
  };
}

/** 저장된 기록을 고치기 위해 입력 칸으로 되돌린다. 옛 백업의 distanceKm 도 읽는다. */
export function logToFormValues(log: TrainingLog): LogFormValues {
  const distance = log.distance ?? log.distanceKm;
  return {
    date: log.date,
    exercise: log.exercise,
    sets: String(log.sets),
    reps: String(log.reps),
    load: String(log.load),
    minutes: String(log.minutes),
    distance: distance === undefined ? "" : String(distance),
    distanceUnit:
      log.distance === undefined ? "km" : (log.distanceUnit ?? "km"),
    intensity: String(log.intensity),
  };
}

/** 입력 칸의 글자를 기록 한 건으로. 거리가 비면 거리 칸 자체를 두지 않는다. */
export function formValuesToLog(
  id: string,
  values: LogFormValues
): TrainingLog {
  const distance = values.distance.trim() ? Number(values.distance) : undefined;
  return {
    id,
    date: values.date,
    exercise: values.exercise,
    sets: Number(values.sets),
    reps: Number(values.reps),
    load: Number(values.load),
    minutes: Number(values.minutes),
    intensity: Number(values.intensity),
    ...(distance ? { distance, distanceUnit: values.distanceUnit } : {}),
  };
}

function byDateDescending(left: TrainingLog, right: TrainingLog) {
  return right.date.localeCompare(left.date);
}

/** 같은 종목의 가장 최근 기록. 같은 날짜가 여러 건이면 목록에서 앞선 것을 쓴다. */
export function findLastEntryFor(logs: TrainingLog[], exercise: string) {
  return logs
    .filter(log => log.exercise === exercise)
    .sort(byDateDescending)
    .at(0);
}

/**
 * 매번 세트·횟수·중량을 처음부터 치는 대신 같은 종목의 직전 기록을 채워 준다.
 * 대개 지난번과 같거나 한 단계만 다르므로, 기본값이 맞으면 그대로 저장하면 된다.
 */
export function buildLogFormValues(
  logs: TrainingLog[],
  exercise: string,
  today: string,
  starting: typeof emptyLogFormValues = emptyLogFormValues
): LogFormValues {
  const last = findLastEntryFor(logs, exercise);
  if (!last) return { ...starting, date: today, exercise };
  return { ...logToFormValues(last), date: today };
}

/**
 * 최근에 기록한 종목을 중복 없이 최신순으로. 990개짜리 선택 목록을 훑지 않고도
 * 자주 하는 운동을 바로 고를 수 있게 하려는 것이다.
 */
export function getRecentLoggedExercises(logs: TrainingLog[], limit = 5) {
  const names: string[] = [];
  for (const log of [...logs].sort(byDateDescending)) {
    if (names.includes(log.exercise)) continue;
    names.push(log.exercise);
    if (names.length >= limit) break;
  }
  return names;
}

/** 직전 기록과 견줘 무엇이 달라졌는지. 저장 전에 눈으로 확인할 한 줄이다. */
export function describeChangeFromLast(
  logs: TrainingLog[],
  values: LogFormValues
) {
  const last = findLastEntryFor(logs, values.exercise);
  if (!last) return null;
  const changes: string[] = [];
  const compare = (label: string, before: number, after: string) => {
    const next = Number(after);
    if (!Number.isFinite(next) || next === before) return;
    changes.push(`${label} ${before} → ${next}`);
  };
  compare("세트", last.sets, values.sets);
  compare("횟수", last.reps, values.reps);
  compare("중량", last.load, values.load);
  compare("시간", last.minutes, values.minutes);
  compare("RPE", last.intensity, values.intensity);
  if (changes.length === 0)
    return `${koreanDate(last.date)} 기록과 같은 구성입니다.`;
  return `${koreanDate(last.date)} 대비 ${changes.join(" · ")}`;
}

/** "2026-08-24" → "8월 24일" */
function koreanDate(date: string) {
  const [, month, day] = date.split("-");
  return `${Number(month)}월 ${Number(day)}일`;
}
