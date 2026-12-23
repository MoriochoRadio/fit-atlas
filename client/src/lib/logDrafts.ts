import type { LogFormValues } from "./logFormDefaults";

/**
 * 아직 저장하지 않은 기록. 세트 사이에 화면을 끄거나 자세를 보러 가면 폰이 탭을
 * 비워 버려 적던 숫자가 사라졌다. 종목마다 하나씩 두어서 두 종목을 번갈아 하는
 * 날(슈퍼세트)에도 서로 덮어쓰지 않는다.
 */
export type LogDraft = {
  values: LogFormValues;
  /** 끝냈다고 표시한 세트 수 */
  doneSets: number;
  /** 마지막 세트를 끝낸 시각(ms). 쉰 시간을 센다. */
  restStartedAt: number | null;
  updatedAt: number;
};

export type LogDrafts = Record<string, LogDraft>;

const DRAFTS_KEY = "fit-atlas-log-drafts";
/** 반나절이 지난 초안은 그날 운동이 아니다. */
const DRAFT_LIFETIME = 12 * 60 * 60 * 1000;

const textFields = [
  "date",
  "exercise",
  "sets",
  "reps",
  "load",
  "minutes",
  "distance",
  "intensity",
] as const;

function isDraft(value: unknown): value is LogDraft {
  if (!value || typeof value !== "object") return false;
  const draft = value as Partial<LogDraft>;
  const values = draft.values as Partial<LogFormValues> | undefined;
  return (
    typeof draft.updatedAt === "number" &&
    typeof draft.doneSets === "number" &&
    (draft.restStartedAt === null || typeof draft.restStartedAt === "number") &&
    Boolean(values) &&
    textFields.every(field => typeof values?.[field] === "string") &&
    (values?.distanceUnit === "km" || values?.distanceUnit === "m")
  );
}

export function parseLogDrafts(
  raw: string | null,
  now = Date.now()
): LogDrafts {
  try {
    const parsed: unknown = JSON.parse(raw ?? "{}");
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(
      Object.entries(parsed).filter(
        (entry): entry is [string, LogDraft] =>
          isDraft(entry[1]) &&
          entry[1].values.exercise === entry[0] &&
          now - entry[1].updatedAt < DRAFT_LIFETIME
      )
    );
  } catch {
    return {};
  }
}

export function readLogDrafts(): LogDrafts {
  try {
    return parseLogDrafts(window.localStorage.getItem(DRAFTS_KEY));
  } catch {
    return {};
  }
}

export function saveLogDrafts(drafts: LogDrafts) {
  try {
    if (Object.keys(drafts).length === 0)
      window.localStorage.removeItem(DRAFTS_KEY);
    else window.localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts));
  } catch {
    // 초안은 없어도 기록 저장에는 지장이 없다.
  }
}

/** 가장 마지막에 만진 초안. 아래 막대에 하나만 보여 준다. */
export function latestDraft(drafts: LogDrafts): LogDraft | null {
  return (
    Object.values(drafts).sort((a, b) => b.updatedAt - a.updatedAt)[0] ?? null
  );
}

/** 쉰 시간 "1:05" */
export function formatRest(startedAt: number, now: number) {
  const seconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
