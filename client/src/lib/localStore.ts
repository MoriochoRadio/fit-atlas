import type { ProfilePreferences } from "./profilePreferences";
import {
  defaultProfilePreferences,
  readProfilePreferences,
} from "./profilePreferences";
import type { TrainingLog } from "./trainingMetrics";
import {
  defaultDailyCheckin,
  readDailyCheckin,
  type DailyCheckin,
} from "./dailyCheckin";
import {
  createWeeklyPlan,
  readWeeklyPlan,
  type WeeklyPlan,
} from "./weeklyPlan";
import {
  defaultExplorePreferences,
  readExplorePreferences,
  type ExplorePreferences,
} from "./explorePreferences";
import { readRomStatusHistory, type RomStatusRecord } from "./romStatusHistory";
import { toLocalDateKey } from "./localDate";
import { renamedExerciseNames } from "./catalogRenames";

const LOGS_KEY = "fit-atlas-logs";
const UNREADABLE_LOGS_KEY = "fit-atlas-logs-unreadable";
const PROFILE_KEY = "fit-atlas-profile";
const CHECKIN_KEY = "fit-atlas-daily-checkin";
const WEEKLY_PLAN_KEY = "fit-atlas-weekly-plan";
const EXPLORE_PREFERENCES_KEY = "fit-atlas-explore-preferences";
const AXIS_VISIBILITY_KEY = "fit-atlas-axis-visibility";
const ROM_STATUS_HISTORY_KEY = "fit-atlas-rom-status-history";
const ATLAS_THEME_KEY = "fit-atlas-atlas-theme";
const ATLAS_INTERACTION_KEY = "fit-atlas-atlas-interaction";
const SCENE_EXPERIENCE_KEY = "fit-atlas-scene-experience";

export const atlasThemes = ["lime", "ocean", "coral", "plum"] as const;
export type AtlasTheme = (typeof atlasThemes)[number];
export const defaultAtlasTheme: AtlasTheme = "lime";
export const atlasMotionSpeeds = ["slow", "normal", "fast"] as const;
export type AtlasMotionSpeed = (typeof atlasMotionSpeeds)[number];
export const heroEquipmentOptions = ["cable", "dumbbell", "treadmill"] as const;
export type HeroEquipment = (typeof heroEquipmentOptions)[number];
export type AtlasBlockEdit = {
  label: string;
  minutes: number;
  items: string[];
};
export type AtlasRecentEquipmentSession = {
  equipment: HeroEquipment;
  resistance: number;
  startedAt: number;
};
export type AtlasInteractionPreferences = {
  motionSpeed: AtlasMotionSpeed;
  blockEdits: Record<string, AtlasBlockEdit>;
  heroEquipment: HeroEquipment;
  resistance: number;
  recentEquipmentSession: AtlasRecentEquipmentSession | null;
};
export const defaultAtlasInteractionPreferences: AtlasInteractionPreferences = {
  motionSpeed: "normal",
  blockEdits: {},
  heroEquipment: "cable",
  resistance: 54,
  recentEquipmentSession: null,
};
export const cinematicScenes = [
  "home",
  "session",
  "explore",
  "anatomy",
  "progress",
  "wellness",
] as const;
export type CinematicScenePreference = (typeof cinematicScenes)[number];
export type SceneExperiencePreferences = {
  soundEnabled: boolean;
  lastScene: CinematicScenePreference;
};
export const defaultSceneExperiencePreferences: SceneExperiencePreferences = {
  soundEnabled: false,
  lastScene: "home",
};

function persistLocalValue(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export type FitAtlasBackup = {
  version: 5;
  exportedAt: string;
  logs: TrainingLog[];
  profile: ProfilePreferences;
  checkin: DailyCheckin;
  weeklyPlan: WeeklyPlan;
  explorePreferences: ExplorePreferences;
  /** 주간 피로·통증 기록. 버전 4까지는 빠져 있어 기기를 옮기면 사라졌다. */
  romStatusHistory: RomStatusRecord[];
  /** 사용자가 편집한 세션 블록과 최근 장비 설정. 마찬가지로 버전 4까지 빠져 있었다. */
  atlasInteraction: AtlasInteractionPreferences;
};

/** 숫자 또는 숫자로 읽히는 문자열만 받는다. "20"을 그대로 두면 합계가 "020"처럼 이어 붙는다. */
function readLogNumber(value: unknown): number | undefined {
  const number =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim() !== ""
        ? Number(value)
        : Number.NaN;
  return Number.isFinite(number) ? number : undefined;
}

/**
 * 운동 기록 한 건을 검증한다. 날짜·종목이 없으면 기록으로 볼 수 없어 버리고,
 * 읽을 수 없는 숫자 칸은 0으로 둔다(날짜·종목이 있는 기록은 잃지 않는다).
 * 예전에는 배열인지만 봐서 [null] 같은 백업을 가져오면 합계 계산에서 앱이 멈췄고,
 * 그 값이 저장소에 남아 새로고침해도 계속 뜨지 않았다.
 */
function readTrainingLog(value: unknown, index: number): TrainingLog | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const entry = value as Record<string, unknown>;
  if (
    typeof entry.date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(entry.date) ||
    typeof entry.exercise !== "string" ||
    entry.exercise.trim() === ""
  )
    return null;
  const count = (field: unknown) => Math.max(0, readLogNumber(field) ?? 0);
  const log: TrainingLog = {
    id:
      typeof entry.id === "string" && entry.id !== ""
        ? entry.id
        : `restored-${entry.date}-${index}`,
    date: entry.date,
    exercise: renamedExerciseNames.get(entry.exercise) ?? entry.exercise,
    sets: count(entry.sets),
    reps: count(entry.reps),
    load: count(entry.load),
    minutes: count(entry.minutes),
    intensity: count(entry.intensity),
  };
  const distance = readLogNumber(entry.distance);
  if (distance !== undefined && distance > 0) {
    log.distance = distance;
    log.distanceUnit = entry.distanceUnit === "m" ? "m" : "km";
  }
  const distanceKm = readLogNumber(entry.distanceKm);
  if (distanceKm !== undefined && distanceKm > 0) log.distanceKm = distanceKm;
  return log;
}

function readTrainingLogList(value: unknown): TrainingLog[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item, index) => {
    const log = readTrainingLog(item, index);
    return log ? [log] : [];
  });
}

/**
 * 앱은 열릴 때 읽은 기록을 곧바로 다시 저장한다. 그래서 저장값이 깨져 일부라도
 * 읽지 못하면, 그 자리에서 원래 글자가 새 값으로 덮여 되살릴 길이 없어졌다.
 * 한 건이라도 빠졌으면 원본을 옆 자리에 남겨 둔다.
 */
export function readTrainingLogs(): TrainingLog[] {
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(LOGS_KEY);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    const logs = readTrainingLogList(parsed);
    if (!Array.isArray(parsed) || logs.length < parsed.length)
      keepUnreadableLogs(raw);
    return logs;
  } catch {
    if (raw) keepUnreadableLogs(raw);
    return [];
  }
}

function keepUnreadableLogs(raw: string) {
  try {
    window.localStorage.setItem(UNREADABLE_LOGS_KEY, raw);
  } catch {
    // 저장 공간이 없으면 남길 수 없다. 읽은 기록까지 막지는 않는다.
  }
}

/** 다른 탭이 기록을 바꿨을 때 storage 이벤트를 가려내기 위해 쓴다. */
export const isTrainingLogsKey = (key: string | null) => key === LOGS_KEY;

export function saveTrainingLogs(logs: TrainingLog[]) {
  return persistLocalValue(LOGS_KEY, logs);
}

export function readLocalProfile() {
  return typeof window === "undefined"
    ? defaultProfilePreferences
    : readProfilePreferences(window.localStorage.getItem(PROFILE_KEY));
}

export function saveLocalProfile(profile: ProfilePreferences) {
  return persistLocalValue(PROFILE_KEY, profile);
}

export function readLocalCheckin() {
  return typeof window === "undefined"
    ? defaultDailyCheckin
    : readDailyCheckin(window.localStorage.getItem(CHECKIN_KEY));
}

/**
 * 저장된 체크인이 없으면 null 을 준다. readLocalCheckin 은 없을 때도 기본값을 돌려주므로
 * "사용자가 실제로 입력했는지"를 구분해야 하는 곳에서는 이쪽을 써야 한다.
 * 이 구분이 없어서 앱을 처음 연 것만으로 오늘 체크인이 기록되고,
 * 주간 대시보드가 "1/7일 입력"으로 보이는 문제가 있었다.
 */
export function readStoredCheckin(): DailyCheckin | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(CHECKIN_KEY);
  return raw === null ? null : readDailyCheckin(raw);
}

export function saveLocalCheckin(checkin: DailyCheckin) {
  return persistLocalValue(CHECKIN_KEY, checkin);
}

export function readLocalWeeklyPlan() {
  return typeof window === "undefined"
    ? createWeeklyPlan()
    : readWeeklyPlan(window.localStorage.getItem(WEEKLY_PLAN_KEY));
}

export function saveLocalWeeklyPlan(plan: WeeklyPlan) {
  return persistLocalValue(WEEKLY_PLAN_KEY, plan);
}

export function readLocalExplorePreferences() {
  return typeof window === "undefined"
    ? defaultExplorePreferences
    : readExplorePreferences(
        window.localStorage.getItem(EXPLORE_PREFERENCES_KEY)
      );
}

export function saveLocalExplorePreferences(preferences: ExplorePreferences) {
  return persistLocalValue(EXPLORE_PREFERENCES_KEY, preferences);
}

export function readAxisVisibility() {
  try {
    const value = JSON.parse(
      window.localStorage.getItem(AXIS_VISIBILITY_KEY) ?? "true"
    );
    return typeof value === "boolean" ? value : true;
  } catch {
    return true;
  }
}

export function saveAxisVisibility(visible: boolean) {
  return persistLocalValue(AXIS_VISIBILITY_KEY, visible);
}

export function readAtlasTheme(): AtlasTheme {
  try {
    const value = JSON.parse(
      window.localStorage.getItem(ATLAS_THEME_KEY) ??
        JSON.stringify(defaultAtlasTheme)
    );
    return atlasThemes.includes(value) ? value : defaultAtlasTheme;
  } catch {
    return defaultAtlasTheme;
  }
}

export function saveAtlasTheme(theme: AtlasTheme) {
  return persistLocalValue(ATLAS_THEME_KEY, theme);
}

function readAtlasBlockEdit(value: unknown): AtlasBlockEdit | null {
  if (!value || typeof value !== "object") return null;
  const entry = value as {
    label?: unknown;
    minutes?: unknown;
    items?: unknown;
  };
  if (
    typeof entry.label !== "string" ||
    typeof entry.minutes !== "number" ||
    !Number.isFinite(entry.minutes) ||
    !Array.isArray(entry.items) ||
    !entry.items.every(item => typeof item === "string")
  )
    return null;
  return {
    label: entry.label.slice(0, 40),
    minutes: Math.min(90, Math.max(1, Math.round(entry.minutes))),
    items: entry.items.filter(Boolean).slice(0, 8),
  };
}

/**
 * 저장된 값이 없으면 null. 기본 저항 54%를 "사용자가 고른 값"처럼 보여 주지 않기 위해
 * 실제로 조작한 적이 있는지 구분해야 하는 곳에서 쓴다.
 */
export function readStoredAtlasInteraction(): AtlasInteractionPreferences | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(ATLAS_INTERACTION_KEY);
  return raw === null ? null : readAtlasInteractionPreferences(raw);
}

/**
 * serialized 를 주면 그 문자열을, 주지 않으면 localStorage 를 읽는다.
 * 백업 파일에서 복원할 때 같은 검증을 다시 쓰기 위해 인자를 받는다.
 */
export function readAtlasInteractionPreferences(
  serialized?: string
): AtlasInteractionPreferences {
  try {
    const value = JSON.parse(
      serialized ??
        (typeof window === "undefined"
          ? "{}"
          : (window.localStorage.getItem(ATLAS_INTERACTION_KEY) ?? "{}"))
    );
    const motionSpeed = atlasMotionSpeeds.includes(value?.motionSpeed)
      ? value.motionSpeed
      : defaultAtlasInteractionPreferences.motionSpeed;
    const heroEquipment = heroEquipmentOptions.includes(value?.heroEquipment)
      ? value.heroEquipment
      : defaultAtlasInteractionPreferences.heroEquipment;
    const resistance =
      typeof value?.resistance === "number" && Number.isFinite(value.resistance)
        ? Math.max(0, Math.min(100, Math.round(value.resistance)))
        : defaultAtlasInteractionPreferences.resistance;
    const rawRecentSession = value?.recentEquipmentSession;
    const recentEquipmentSession =
      rawRecentSession &&
      typeof rawRecentSession === "object" &&
      heroEquipmentOptions.includes(rawRecentSession.equipment) &&
      typeof rawRecentSession.resistance === "number" &&
      Number.isFinite(rawRecentSession.resistance) &&
      typeof rawRecentSession.startedAt === "number" &&
      Number.isFinite(rawRecentSession.startedAt) &&
      rawRecentSession.startedAt > 0
        ? {
            equipment: rawRecentSession.equipment,
            resistance: Math.max(
              0,
              Math.min(100, Math.round(rawRecentSession.resistance))
            ),
            startedAt: Math.round(rawRecentSession.startedAt),
          }
        : null;
    const rawEdits =
      value?.blockEdits && typeof value.blockEdits === "object"
        ? (value.blockEdits as Record<string, unknown>)
        : {};
    const blockEdits = Object.fromEntries(
      Object.entries(rawEdits).flatMap(([key, item]) => {
        const edit = readAtlasBlockEdit(item);
        return edit ? [[key, edit]] : [];
      })
    );
    return {
      motionSpeed,
      blockEdits,
      heroEquipment,
      resistance,
      recentEquipmentSession,
    };
  } catch {
    return defaultAtlasInteractionPreferences;
  }
}

export function saveAtlasInteractionPreferences(
  preferences: AtlasInteractionPreferences
) {
  return persistLocalValue(ATLAS_INTERACTION_KEY, preferences);
}

export function readSceneExperiencePreferences(): SceneExperiencePreferences {
  try {
    const value = JSON.parse(
      window.localStorage.getItem(SCENE_EXPERIENCE_KEY) ?? "{}"
    );
    return {
      soundEnabled:
        typeof value?.soundEnabled === "boolean"
          ? value.soundEnabled
          : defaultSceneExperiencePreferences.soundEnabled,
      lastScene: cinematicScenes.includes(value?.lastScene)
        ? value.lastScene
        : defaultSceneExperiencePreferences.lastScene,
    };
  } catch {
    return defaultSceneExperiencePreferences;
  }
}

export function saveSceneExperiencePreferences(
  preferences: SceneExperiencePreferences
) {
  return persistLocalValue(SCENE_EXPERIENCE_KEY, preferences);
}

export function readLocalRomStatusHistory() {
  return typeof window === "undefined"
    ? []
    : readRomStatusHistory(window.localStorage.getItem(ROM_STATUS_HISTORY_KEY));
}

export function saveLocalRomStatusHistory(records: RomStatusRecord[]) {
  return persistLocalValue(ROM_STATUS_HISTORY_KEY, records);
}

export function createBackup(
  logs: TrainingLog[],
  profile: ProfilePreferences,
  checkin: DailyCheckin = defaultDailyCheckin,
  weeklyPlan: WeeklyPlan = createWeeklyPlan(),
  explorePreferences: ExplorePreferences = defaultExplorePreferences,
  romStatusHistory: RomStatusRecord[] = [],
  atlasInteraction: AtlasInteractionPreferences = defaultAtlasInteractionPreferences
): FitAtlasBackup {
  return {
    version: 5,
    exportedAt: new Date().toISOString(),
    logs,
    profile,
    checkin,
    weeklyPlan,
    explorePreferences,
    romStatusHistory,
    atlasInteraction,
  };
}

export function downloadBackup(
  logs: TrainingLog[],
  profile: ProfilePreferences,
  checkin: DailyCheckin,
  weeklyPlan: WeeklyPlan,
  explorePreferences: ExplorePreferences,
  romStatusHistory: RomStatusRecord[] = readLocalRomStatusHistory(),
  atlasInteraction: AtlasInteractionPreferences = readAtlasInteractionPreferences()
) {
  const blob = new Blob(
    [
      JSON.stringify(
        createBackup(
          logs,
          profile,
          checkin,
          weeklyPlan,
          explorePreferences,
          romStatusHistory,
          atlasInteraction
        ),
        null,
        2
      ),
    ],
    { type: "application/json" }
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `fit-atlas-backup-${toLocalDateKey()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export function parseBackup(serialized: string): FitAtlasBackup {
  const value = JSON.parse(serialized) as {
    version?: number;
    exportedAt?: unknown;
    logs?: unknown;
    profile?: unknown;
    checkin?: unknown;
    weeklyPlan?: unknown;
    explorePreferences?: unknown;
    romStatusHistory?: unknown;
    atlasInteraction?: unknown;
  };
  if (
    typeof value.version !== "number" ||
    value.version < 1 ||
    value.version > 5 ||
    !Array.isArray(value.logs) ||
    !value.profile
  )
    throw new Error("지원하지 않는 백업 파일입니다.");
  if (value.version === 2 && value.checkin === undefined)
    throw new Error("지원하지 않는 백업 파일입니다.");
  if (
    value.version >= 3 &&
    (value.checkin === undefined || value.weeklyPlan === undefined)
  )
    throw new Error("지원하지 않는 백업 파일입니다.");
  return {
    version: 5,
    exportedAt: typeof value.exportedAt === "string" ? value.exportedAt : "",
    logs: readTrainingLogList(value.logs),
    profile: readProfilePreferences(JSON.stringify(value.profile)),
    checkin: readDailyCheckin(
      JSON.stringify(value.checkin ?? defaultDailyCheckin)
    ),
    weeklyPlan: readWeeklyPlan(
      JSON.stringify(value.weeklyPlan ?? createWeeklyPlan())
    ),
    explorePreferences: readExplorePreferences(
      JSON.stringify(value.explorePreferences ?? defaultExplorePreferences)
    ),
    // 버전 4 이하 백업에는 없다. 빈 값으로 복원해 기존 파일도 계속 읽힌다.
    romStatusHistory: readRomStatusHistory(
      JSON.stringify(value.romStatusHistory ?? [])
    ),
    atlasInteraction: readAtlasInteractionPreferences(
      JSON.stringify(
        value.atlasInteraction ?? defaultAtlasInteractionPreferences
      )
    ),
  };
}
