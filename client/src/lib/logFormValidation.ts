import { withJosa } from "./josa";
import type { LogFormValues } from "./logFormDefaults";

export type LogFormField =
  | "date"
  | "sets"
  | "reps"
  | "load"
  | "minutes"
  | "intensity"
  | "distance";

/** 칸 이름 → 그 칸에 보여 줄 문구. 비어 있으면 문제가 없다는 뜻이다. */
export type LogFormErrors = Partial<Record<LogFormField, string>>;

const LIMITS = {
  sets: { min: 1, max: 30, integer: true, label: "세트" },
  reps: { min: 1, max: 500, integer: true, label: "횟수" },
  load: { min: 0, max: 1000, integer: false, label: "중량" },
  minutes: { min: 1, max: 1440, integer: true, label: "운동 시간" },
  intensity: { min: 1, max: 10, integer: true, label: "강도" },
} as const;

function checkNumber(
  raw: string,
  limit: (typeof LIMITS)[keyof typeof LIMITS]
): string | undefined {
  const value = Number(raw);
  if (raw.trim() === "" || !Number.isFinite(value))
    return `${withJosa(limit.label, "을")} 숫자로 입력해 주세요.`;
  if (limit.integer && !Number.isInteger(value))
    return `${withJosa(limit.label, "은")} 정수로 입력해 주세요.`;
  if (value < limit.min || value > limit.max)
    return `${withJosa(limit.label, "은")} ${limit.min}–${limit.max} 사이여야 합니다.`;
  return undefined;
}

/**
 * 저장 버튼을 눌러야 "세트·횟수·시간·강도를 유효한 범위로" 한 줄만 뜨던 것을
 * 칸별로 나눈다. 어느 칸이 문제인지 바로 보이게 하려는 것이다.
 */
export function validateLogForm(
  values: LogFormValues,
  today: string
): LogFormErrors {
  const errors: LogFormErrors = {};

  if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date))
    errors.date = "날짜 형식이 올바르지 않습니다.";
  else if (values.date > today)
    errors.date = "오늘 또는 지난 날짜만 기록할 수 있습니다.";

  for (const field of [
    "sets",
    "reps",
    "load",
    "minutes",
    "intensity",
  ] as const) {
    const message = checkNumber(values[field], LIMITS[field]);
    if (message) errors[field] = message;
  }

  if (values.distance.trim()) {
    const distance = Number(values.distance);
    const max = values.distanceUnit === "km" ? 500 : 500_000;
    if (!Number.isFinite(distance) || distance <= 0)
      errors.distance = "거리는 0보다 큰 숫자여야 합니다.";
    else if (distance > max)
      errors.distance = `거리는 ${max.toLocaleString()}${values.distanceUnit} 이하여야 합니다.`;
  }

  return errors;
}

export function hasLogFormErrors(errors: LogFormErrors) {
  return Object.keys(errors).length > 0;
}
