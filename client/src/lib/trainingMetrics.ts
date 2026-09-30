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

export type PersonalRecord = {
  /** 중량을 쓰는 종목은 최고 중량, 맨몸 종목은 한 세션 최다 반복. */
  measure: "load" | "reps";
  value: number;
};

/**
 * 맨몸 운동은 중량이 0이라 최고 중량만 보면 "푸시업 0 kg"처럼 뜻 없는 값이 남는다.
 * 이 앱은 집·맨몸 운동을 크게 다루므로, 중량을 한 번도 쓰지 않은 종목은
 * 총 반복(세트 × 횟수)으로 최고 기록을 잡는다.
 */
export function getPersonalRecords(logs: TrainingLog[]) {
  const records: Record<string, PersonalRecord> = {};
  const usesLoad = new Set(
    logs.filter(log => log.load > 0).map(log => log.exercise)
  );
  for (const log of logs) {
    const measure: PersonalRecord["measure"] = usesLoad.has(log.exercise)
      ? "load"
      : "reps";
    const value = measure === "load" ? log.load : log.sets * log.reps;
    const current = records[log.exercise];
    if (!current || current.measure !== measure || value > current.value)
      records[log.exercise] = { measure, value };
  }
  return records;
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
      label: `${index + 1}주`,
      minutes: selected.reduce((sum, log) => sum + log.minutes, 0),
      distanceKm:
        Math.round(
          selected.reduce((sum, log) => sum + getDistanceKm(log), 0) * 10
        ) / 10,
      load: selected.reduce((sum, log) => sum + log.minutes * log.intensity, 0),
    };
  });
}
