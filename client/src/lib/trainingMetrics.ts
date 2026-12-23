import { toLocalDateKey } from "./localDate";

export type TrainingLog = {
  id: string;
  date: string;
  exercise: string;
  sets: number;
  reps: number;
  load: number;
  minutes: number;
  intensity: number;
  distanceKm?: number;
  distance?: number;
  distanceUnit?: "km" | "m";
};

export function getDistanceKm(
  log: Pick<TrainingLog, "distanceKm" | "distance" | "distanceUnit">
) {
  if (typeof log.distance === "number")
    return log.distanceUnit === "m" ? log.distance / 1000 : log.distance;
  return log.distanceKm ?? 0;
}

export function getVolume(log: Pick<TrainingLog, "sets" | "reps" | "load">) {
  return log.sets * log.reps * log.load;
}

export function getTotalVolume(logs: TrainingLog[]) {
  return logs.reduce((sum, log) => sum + getVolume(log), 0);
}

/** 세트 × 횟수의 합. 중량을 쓰지 않는 운동의 운동량을 읽는 값이다. */
export function getTotalReps(logs: TrainingLog[]) {
  return logs.reduce((sum, log) => sum + log.sets * log.reps, 0);
}

/**
 * 이 기록 묶음을 "kg"으로 읽을지 "회"로 읽을지.
 * 중량을 한 번도 쓰지 않았다면 볼륨이 0 이라 그래프도 숫자도 전부 비어 보인다.
 * 이 앱은 집·맨몸 운동을 크게 다루므로 그럴 때는 반복 수로 읽는다.
 */
export function getWorkMeasure(logs: TrainingLog[]): "load" | "reps" {
  // 기록이 아직 없으면 관례대로 "볼륨"으로 부른다. 실제로 쌓인 기록이
  // 전부 중량 없는 운동일 때만 반복 수로 바꿔 읽는다.
  if (logs.length === 0) return "load";
  return logs.some(log => log.load > 0) ? "load" : "reps";
}

export function getTotalMinutes(logs: TrainingLog[]) {
  return logs.reduce((sum, log) => sum + log.minutes, 0);
}

export function getWeeklyVolume(
  logs: TrainingLog[],
  referenceDate = new Date()
) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(referenceDate);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const key = toLocalDateKey(date);
    return {
      day: new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(date),
      volume: logs
        .filter(log => log.date === key)
        .reduce((sum, log) => sum + getVolume(log), 0),
      reps: logs
        .filter(log => log.date === key)
        .reduce((sum, log) => sum + log.sets * log.reps, 0),
    };
  });
}

export function getCalendarDays(
  logs: TrainingLog[],
  referenceDate = new Date()
) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(referenceDate);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const key = toLocalDateKey(date);
    return {
      key,
      day: date.getDate(),
      weekday: new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(
        date
      ),
      count: logs.filter(log => log.date === key).length,
    };
  });
}

export function getFourWeekTrends(
  logs: TrainingLog[],
  referenceDate = new Date()
) {
  return Array.from({ length: 4 }, (_, index) => {
    const end = new Date(referenceDate);
    end.setHours(12, 0, 0, 0);
    end.setDate(end.getDate() - (3 - index) * 7);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    const selected = logs.filter(
      log =>
        log.date >= toLocalDateKey(start) && log.date <= toLocalDateKey(end)
    );
    return {
      label:
        index === 3
          ? "최근 7일"
          : `${start.getMonth() + 1}.${start.getDate()}~`,
      minutes: selected.reduce((sum, log) => sum + log.minutes, 0),
      distanceKm:
        Math.round(
          selected.reduce((sum, log) => sum + getDistanceKm(log), 0) * 10
        ) / 10,
      load: selected.reduce((sum, log) => sum + log.minutes * log.intensity, 0),
    };
  });
}
