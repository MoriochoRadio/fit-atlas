import { withJosa } from "./josa";
import { getDistanceKm, type TrainingLog } from "./trainingMetrics";

export type ProgressionMeasure = "load" | "distance" | "minutes" | "reps";

export const measureInfo: Record<
  ProgressionMeasure,
  { label: string; unit: string }
> = {
  load: { label: "중량", unit: "kg" },
  distance: { label: "거리", unit: "km" },
  minutes: { label: "시간", unit: "분" },
  reps: { label: "총 반복", unit: "회" },
};

export type ProgressionPoint = {
  date: string;
  /** 세트 × 횟수 × 중량. 중량 0인 맨몸 운동은 0이 되므로 reps 를 함께 본다. */
  volume: number;
  load: number;
  reps: number;
  sets: number;
  minutes: number;
  distanceKm: number;
};

export type ExerciseProgression = {
  exercise: string;
  sessions: number;
  points: ProgressionPoint[];
  first: ProgressionPoint;
  latest: ProgressionPoint;
  /** 가장 높았던 날. 같은 값이면 먼저 해낸 날을 남긴다. */
  best: { value: number; date: string };
  /** 비교 기준이 되는 값. 중량을 쓰면 중량, 달리기는 거리나 시간, 맨몸이면 총 반복 수. */
  measure: ProgressionMeasure;
  measureLabel: string;
  unit: string;
  change: number;
  direction: "올라감" | "유지" | "내려감";
  summary: string;
};

function toPoint(log: TrainingLog): ProgressionPoint {
  return {
    date: log.date,
    volume: log.sets * log.reps * log.load,
    load: log.load,
    reps: log.reps,
    sets: log.sets,
    minutes: log.minutes,
    distanceKm: Math.round(getDistanceKm(log) * 100) / 100,
  };
}

/**
 * 이 종목을 무엇으로 견줄지. 러닝처럼 세트가 뜻이 없는 종목을 반복 수로 견주면
 * 최고 기록이 언제나 "1회"가 된다.
 */
function measureFor(points: ProgressionPoint[]): ProgressionMeasure {
  if (points.some(point => point.load > 0)) return "load";
  if (points.some(point => point.distanceKm > 0)) return "distance";
  if (points.every(point => point.sets <= 1 && point.reps <= 1))
    return "minutes";
  return "reps";
}

export function progressionValue(
  point: ProgressionPoint,
  measure: ProgressionMeasure
) {
  if (measure === "load") return point.load;
  if (measure === "distance") return point.distanceKm;
  if (measure === "minutes") return point.minutes;
  return point.sets * point.reps;
}

/**
 * 한 종목의 기록을 오래된 순으로 모아 첫 기록과 최근 기록을 견준다.
 * 누적 볼륨만으로는 "무엇이 늘었는지"를 알 수 없어서, 중량을 쓰는 종목은 중량으로,
 * 맨몸처럼 중량이 0인 종목은 총 반복 수로 비교한다.
 */
export function getExerciseProgression(
  logs: TrainingLog[],
  exercise: string,
  minimumSessions = 2
): ExerciseProgression | null {
  const points = logs
    .filter(log => log.exercise === exercise)
    .map(toPoint)
    .sort((left, right) => left.date.localeCompare(right.date));
  if (points.length < minimumSessions) return null;

  const first = points[0];
  const latest = points[points.length - 1];
  const measure = measureFor(points);
  const { label: measureLabel, unit } = measureInfo[measure];
  const valueOf = (point: ProgressionPoint) => progressionValue(point, measure);
  const best = points.reduce(
    (top, point) =>
      valueOf(point) > top.value
        ? { value: valueOf(point), date: point.date }
        : top,
    { value: valueOf(first), date: first.date }
  );

  const change = Math.round((valueOf(latest) - valueOf(first)) * 100) / 100;
  const direction = change > 0 ? "올라감" : change < 0 ? "내려감" : "유지";
  const summary =
    change === 0
      ? `${first.date}부터 ${measureLabel} ${withJosa(`${valueOf(latest)}${unit}`, "을")} 유지했습니다.`
      : `${first.date} ${valueOf(first)}${unit} → ${latest.date} ${valueOf(latest)}${unit}`;

  return {
    exercise,
    sessions: points.length,
    points,
    first,
    latest,
    best,
    measure,
    measureLabel,
    unit,
    change,
    direction,
    summary,
  };
}

/**
 * 기록이 가장 많이 쌓인 종목부터 진척을 정리한다.
 * 한 번만 한 종목은 견줄 대상이 없으므로 제외한다.
 */
export function getTrackedProgressions(
  logs: TrainingLog[],
  limit = 4,
  minimumSessions = 2
): ExerciseProgression[] {
  const counts = new Map<string, number>();
  for (const log of logs)
    counts.set(log.exercise, (counts.get(log.exercise) ?? 0) + 1);

  return Array.from(counts.keys())
    .flatMap(exercise => {
      const progression = getExerciseProgression(
        logs,
        exercise,
        minimumSessions
      );
      return progression ? [progression] : [];
    })
    .sort(
      (left, right) =>
        right.sessions - left.sessions ||
        right.latest.date.localeCompare(left.latest.date)
    )
    .slice(0, limit);
}
