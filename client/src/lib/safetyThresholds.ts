/**
 * "이 종목은 이 중량부터 자세를 먼저 확인한다" 같은 개인 규칙.
 *
 * 통증·부상 이력은 사람마다 종목과 부하가 다르게 걸린다. recoveryContext 의
 * 세 가지 상태로는 "데드리프트 60kg 이상에서만 드러나는 문제" 같은 것을 담을 수 없어,
 * 사용자가 직접 적어 둔 기준을 그 종목을 다룰 때 다시 보여 주기 위한 것이다.
 *
 * 진단이나 처방이 아니라 사용자가 스스로 남긴 메모다. 앱은 판단하지 않고 그대로 보여 준다.
 */
export type SafetyThreshold = {
  id: string;
  /** 카탈로그 종목명. 부분 일치로 찾으므로 "데드리프트"처럼 넓게 적어도 된다. */
  exercise: string;
  /** 이 중량(kg)부터 안내를 띄운다. 0 이면 중량과 무관하게 항상. */
  loadKg: number;
  /** 그때 스스로에게 보여 줄 문장. */
  note: string;
};

export const MAX_SAFETY_THRESHOLDS = 8;
export const SAFETY_NOTE_MAX_LENGTH = 120;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

/** 저장된 값은 사용자가 직접 쓴 자유 입력이므로 범위를 좁혀 읽는다. */
export function readSafetyThresholds(value: unknown): SafetyThreshold[] {
  if (!Array.isArray(value)) return [];
  const cleaned = value.flatMap(item => {
    if (!isRecord(item)) return [];
    const exercise =
      typeof item.exercise === "string" ? item.exercise.trim() : "";
    const note = typeof item.note === "string" ? item.note.trim() : "";
    const id = typeof item.id === "string" ? item.id.slice(0, 64) : "";
    if (!exercise || !note || !id) return [];
    const rawLoad =
      typeof item.loadKg === "number" ? item.loadKg : Number(item.loadKg);
    const loadKg =
      Number.isFinite(rawLoad) && rawLoad >= 0
        ? Math.min(Math.round(rawLoad), 1000)
        : 0;
    return [
      {
        id,
        exercise: exercise.slice(0, 60),
        loadKg,
        note: note.slice(0, SAFETY_NOTE_MAX_LENGTH),
      },
    ];
  });
  return Array.from(
    new Map(cleaned.map(item => [item.id, item])).values()
  ).slice(0, MAX_SAFETY_THRESHOLDS);
}

function matchesExercise(threshold: SafetyThreshold, exerciseName: string) {
  const target = exerciseName.replace(/\s+/g, "");
  const rule = threshold.exercise.replace(/\s+/g, "");
  return target.includes(rule) || rule.includes(target);
}

/**
 * 지금 다루는 종목·중량에 걸리는 규칙. 중량을 모르는 자리(세션 설계 등)에서는
 * load 를 주지 않으면 중량 조건을 따지지 않고 그 종목의 규칙을 모두 돌려준다.
 */
export function findSafetyThresholds(
  thresholds: SafetyThreshold[],
  exerciseName: string,
  load?: number
): SafetyThreshold[] {
  return thresholds.filter(threshold => {
    if (!matchesExercise(threshold, exerciseName)) return false;
    if (load === undefined) return true;
    return load >= threshold.loadKg;
  });
}
