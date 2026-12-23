import type { TrainingLog } from "./trainingMetrics";

/** 홈의 "다음 종목" 한 줄. */
export type NextExercise = {
  exercise: string;
  /** 가장 최근 기록. 다음에 들 무게의 기준이 된다. */
  last: TrainingLog;
  /** 최근 4주에 기록한 날 수. */
  recentDays: number;
  /** 오래된 순 중량(맨몸 종목은 총 반복). 작은 선 그래프에 쓴다. */
  trail: number[];
};

export type WorkoutBoard = {
  /** 오늘 남긴 기록, 적은 순서대로. */
  done: TrainingLog[];
  /** 오늘 아직 적지 않은 종목. 최근 4주에 자주 한 종목이 앞선다. */
  next: NextExercise[];
};

const RECENT_DAYS = 28;
const TRAIL_LENGTH = 8;

function daysBetween(from: string, to: string) {
  return Math.round(
    (new Date(`${to}T12:00:00`).getTime() -
      new Date(`${from}T12:00:00`).getTime()) /
      86_400_000
  );
}

/**
 * 오늘 한 운동과 아직 안 한 종목을 나눈다.
 *
 * 다음 종목의 순서: 최근 4주에 기록한 날이 많은 종목이 먼저다. 날 수가 같으면
 * 더 오래 쉰 종목을 앞에 둔다. 최근 순으로만 세우면 어제 한 종목이 맨 위에 와서,
 * 부위를 나눠 하는 사람에게는 오늘 안 할 종목부터 보인다.
 */
export function getWorkoutBoard(
  logs: TrainingLog[],
  today: string,
  limit = 6
): WorkoutBoard {
  // logs 는 새 기록이 앞이다. 뒤집으면 오늘 적은 순서가 된다.
  const done = logs.filter(log => log.date === today).reverse();
  const doneNames = new Set(done.map(log => log.exercise));

  const byExercise = new Map<string, TrainingLog[]>();
  for (const log of logs) {
    if (doneNames.has(log.exercise) || log.date > today) continue;
    const list = byExercise.get(log.exercise) ?? [];
    list.push(log);
    byExercise.set(log.exercise, list);
  }

  const next = Array.from(byExercise, ([exercise, entries]) => {
    // sort 는 안정 정렬이라 같은 날짜 안에서는 저장 순서(새것 먼저)가 남는다.
    const newestFirst = [...entries].sort((a, b) =>
      b.date.localeCompare(a.date)
    );
    const usesLoad = newestFirst.some(log => log.load > 0);
    return {
      exercise,
      last: newestFirst[0],
      recentDays: new Set(
        newestFirst
          .filter(log => daysBetween(log.date, today) < RECENT_DAYS)
          .map(log => log.date)
      ).size,
      trail: newestFirst
        .slice(0, TRAIL_LENGTH)
        .map(log => (usesLoad ? log.load : log.sets * log.reps))
        .reverse(),
    };
  })
    .sort(
      (a, b) =>
        b.recentDays - a.recentDays || a.last.date.localeCompare(b.last.date)
    )
    .slice(0, limit);

  return { done, next };
}

/** "2026-12-16" → 오늘 / 어제 / 3일 전 / 12월 3일 / 2025년 12월 3일 */
export function relativeDay(date: string, today: string) {
  const diff = daysBetween(date, today);
  if (diff === 0) return "오늘";
  if (diff === 1) return "어제";
  if (diff > 1 && diff < 7) return `${diff}일 전`;
  const [year, month, day] = date.split("-");
  const label = `${Number(month)}월 ${Number(day)}일`;
  return year === today.slice(0, 4) ? label : `${year}년 ${label}`;
}

/** 시간·거리로 읽는 기록인가(러닝, 사이클처럼 세트가 뜻이 없는 운동). */
export function isTimeBased(log: TrainingLog) {
  return (
    Boolean(log.distance || log.distanceKm) ||
    (!log.load && log.sets <= 1 && log.reps <= 1)
  );
}

/** 오늘 기록 묶음의 합계. 한 줄 요약에 쓴다. */
export function summarizeLogs(logs: TrainingLog[]) {
  return {
    exercises: new Set(logs.map(log => log.exercise)).size,
    minutes: logs.reduce((sum, log) => sum + log.minutes, 0),
    volume: logs.reduce((sum, log) => sum + log.sets * log.reps * log.load, 0),
  };
}

export type Dose = { main: string; unit: string; sub: string };

/**
 * 한 기록을 큰 숫자 하나와 나머지로 나눈다. 다음에 들 무게를 볼 때 가장 먼저 읽는 값은
 * 중량이고, 맨몸이면 횟수, 달리기면 거리나 시간이다.
 */
export function describeDose(
  log: Pick<
    TrainingLog,
    | "sets"
    | "reps"
    | "load"
    | "minutes"
    | "distance"
    | "distanceUnit"
    | "distanceKm"
  >
): Dose {
  const distance = log.distance ?? log.distanceKm;
  if (distance)
    return {
      main: distance.toLocaleString(),
      unit: log.distance === undefined ? "km" : (log.distanceUnit ?? "km"),
      sub: `${log.minutes}분`,
    };
  if (!log.load && log.sets <= 1 && log.reps <= 1)
    return { main: String(log.minutes), unit: "분", sub: "" };
  if (!log.load)
    return { main: String(log.reps), unit: "회", sub: `${log.sets}세트` };
  return {
    main: log.load.toLocaleString(),
    unit: "kg",
    sub: `${log.reps}회 × ${log.sets}세트`,
  };
}

/** "80kg · 5회 × 5세트" */
export function doseText(log: Parameters<typeof describeDose>[0]) {
  const dose = describeDose(log);
  return `${dose.main}${dose.unit}${dose.sub ? ` · ${dose.sub}` : ""}`;
}
