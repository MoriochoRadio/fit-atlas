import { recoveryGuides } from "@/lib/catalogContent";
import {
  catalogSummary,
  entriesToExercises,
  getCatalogPageCount,
  getInitialCatalogEntries,
  loadCatalogEntriesByIds,
  loadCatalogPage,
  loadFullCatalog,
} from "@/lib/catalogLoader";
import type { BodyRegion, Exercise } from "@/lib/catalogTypes";
import {
  ArrowRight,
  BarChart3,
  HeartPulse,
  House,
  Menu,
  PersonStanding,
  Plus,
  Search,
  ShieldCheck,
  Timer,
  X,
} from "lucide-react";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { SceneExperienceDialog } from "@/components/SceneExperienceDialog";
import { ActiveLogBar, LogSheet } from "@/components/LogSheet";
import { ModalDialog } from "@/components/ModalDialog";
import {
  AnatomyScene,
  type AnatomyMuscleRoles,
} from "@/components/scenes/AnatomyScene";
import {
  defaultExploreFilters,
  filtersForKeyword,
  filtersFromPreset,
  type ExploreFilters,
} from "@/lib/exploreFilterState";
import { AsciiInteractionContext } from "@/lib/asciiInteractionContext";
import { explorePaths, type ExplorePath } from "@/lib/explorePaths";
import { equipmentSessionSetup } from "@/lib/equipmentSessionSetup";
import {
  findLastEntryFor,
  getRecentLoggedExercises,
  startingValuesFor,
} from "@/lib/logFormDefaults";
import { getTrackedProgressions } from "@/lib/exerciseProgression";
import { getFilterRelaxations } from "@/lib/filterRelaxation";
import { goalCopy } from "@/lib/goalCopy";
import { withJosa } from "@/lib/josa";
import {
  findSafetyThresholds,
  MAX_SAFETY_THRESHOLDS,
  SAFETY_NOTE_MAX_LENGTH,
} from "@/lib/safetyThresholds";
import { sceneByHash, type CinematicScene } from "@/lib/scenes";
import { TodayScene } from "@/components/scenes/TodayScene";
import { WellnessScene } from "@/components/scenes/WellnessScene";
import { ExploreScene } from "@/components/scenes/ExploreScene";
import { SessionScene } from "@/components/scenes/SessionScene";
import { ProgressScene } from "@/components/scenes/ProgressScene";
import {
  WorkdayRecoveryScene,
  type WellnessTab,
} from "@/components/scenes/WorkdayRecoveryScene";
import { toast } from "sonner";
import {
  getFourWeekTrends,
  getWorkMeasure,
  getWeeklyVolume,
  type TrainingLog,
} from "@/lib/trainingMetrics";
import { getPersonalizedProgram } from "@/lib/personalization";
import {
  defaultAtlasInteractionPreferences,
  defaultAtlasTheme,
  defaultSceneExperiencePreferences,
  downloadBackup,
  parseBackup,
  readAtlasInteractionPreferences,
  readAtlasTheme,
  readAxisVisibility,
  readLocalCheckin,
  readLocalExplorePreferences,
  readLocalProfile,
  readLocalRomStatusHistory,
  readLocalWeeklyPlan,
  readSceneExperiencePreferences,
  saveAtlasInteractionPreferences,
  saveAtlasTheme,
  saveAxisVisibility,
  readStoredAtlasInteraction,
  readStoredCheckin,
  saveLocalCheckin,
  saveLocalExplorePreferences,
  saveLocalProfile,
  saveLocalRomStatusHistory,
  saveLocalWeeklyPlan,
  saveSceneExperiencePreferences,
  type AtlasTheme,
  type HeroEquipment,
  type SceneExperiencePreferences,
} from "@/lib/localStore";
import {
  defaultExplorePreferences,
  recordRecentExercise,
  removeExploreFilterPreset,
  saveExploreFilterPreset,
  toggleFavoriteExercise,
  type ExploreFilterPreset,
  type ExplorePreferences,
} from "@/lib/explorePreferences";
import { filterExercises } from "@/lib/exerciseFilters";
import { sortExercises } from "@/lib/exerciseSorting";
import {
  applyRecoveryExplore,
  getRecoveryPathway,
  type RecoveryPathwayId,
} from "@/lib/recoveryPathways";
import { getInsightSummary } from "@/lib/trainingInsights";
import {
  describeRecoverySignal,
  useRecoveryHistory,
} from "@/lib/recoverySignal";
import { getRegionActivity } from "@/lib/regionActivity";
import { useLogSheet } from "@/lib/useLogSheet";
import { useToday } from "@/lib/useToday";
import { useTrainingLogs } from "@/lib/useTrainingLogs";
import { getExerciseTextGuide } from "@/lib/exerciseTextGuide";
import { getAsciiDiagramPresentation } from "@/lib/asciiMovementDiagrams";
import { getRomRecommendation } from "@/lib/romRecommendations";
import { getRomReadinessRecommendation } from "@/lib/romReadiness";
import {
  createRomStatusRecord,
  getCurrentWeekRomStatus,
  getFourWeekRomStatus,
  mergeRomStatusHistory,
  type RomStatusRecord,
} from "@/lib/romStatusHistory";
import { getRoutineTemplate, type RoutineGoal } from "@/lib/routineTemplates";
import { toLocalDateKey } from "@/lib/localDate";
import {
  getCheckinRecommendation,
  type DailyCheckin,
} from "@/lib/dailyCheckin";
import {
  buildSession,
  sessionQuickStarts,
  type SessionBlock,
  type SessionEnvironment,
  type SessionGoal,
  type SessionDuration,
} from "@/lib/sessionBuilder";
import { fromEditableLines, toEditableLines } from "@/lib/sessionMovement";
import {
  addDesignedSession,
  addRomAlternativeToWeeklyPlan,
  completeWeeklySessionWithRecord,
  getWeeklyPlanInsight,
  setWeeklyGoal,
  toggleWeeklySession,
  type WeeklyPlan,
} from "@/lib/weeklyPlan";
import type {
  RecoveryContext,
  SeatedRecoveryDuration,
} from "@/lib/seatedRecovery";
import {
  preferredCategoryOptions,
  preferredEnvironmentOptions,
  preferredEquipmentOptions,
} from "@/lib/profilePreferences";

type RomRecommendationTarget = {
  exerciseName: string;
  presentation: ReturnType<typeof getAsciiDiagramPresentation>;
};

const categories = preferredCategoryOptions;
// 이 12개 컴포넌트는 모두 합쳐 31.7 kB다. lazy로 쪼개면 초기 전송량은 거의 줄지 않으면서
// 요청만 12회 늘고, Suspense 경계 탓에 렌더 타이밍이 비결정적이 된다(회귀 테스트 2건이
// 이 이유로 깨져 CI가 33회 연속 실패했다). 큰 것(카탈로그 페이지·html2canvas)만 지연 로드한다.
const initialVisibleExerciseCount = 18;

const sceneTitles: Record<CinematicScene, string> = {
  home: "오늘",
  session: "루틴",
  explore: "운동 찾기",
  anatomy: "부위 지도",
  progress: "내 기록",
  wellness: "회복",
};

const mainNavigation = [
  { scene: "home", href: "#top", Icon: House },
  { scene: "session", href: "#session", Icon: Timer },
  { scene: "explore", href: "#explore", Icon: Search },
  { scene: "anatomy", href: "#anatomy", Icon: PersonStanding },
  { scene: "progress", href: "#progress", Icon: BarChart3 },
  { scene: "wellness", href: "#wellness", Icon: HeartPulse },
] as const satisfies readonly {
  scene: CinematicScene;
  href: string;
  Icon: typeof House;
}[];

/** 프로필에 저장한 목표 → 프로그램 카드의 목표 이름 */
const goalLabelByProfile = {
  strength: "근력증가",
  endurance: "체력증가",
  weight_management: "다이어트",
  general_health: "체력증가",
} as const;

/** 주간 계획과 세션에서 바로 기록을 열 때 쓰는 대표 종목. 모두 카탈로그에 있는 이름이다. */
const planExercises: Record<SessionGoal, Record<SessionEnvironment, string>> = {
  all_round: { home: "리버스 런지", gym: "레그 프레스", outdoor: "빠른 걷기" },
  strength: { home: "리버스 런지", gym: "레그 프레스", outdoor: "스텝업" },
  endurance: { home: "스텝업", gym: "스테디 사이클", outdoor: "빠른 걷기" },
};

/** 파비콘과 같은 바벨 표식. */
function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
        <path
          d="M5 12h14M5 8v8M19 8v8"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function playSceneTransitionSound() {
  if (typeof window === "undefined") return;
  const AudioContextConstructor =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextConstructor) return;
  try {
    const context = new AudioContextConstructor();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(330, now);
    oscillator.frequency.exponentialRampToValueAtTime(520, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.22);
    window.setTimeout(() => void context.close(), 280);
  } catch {
    // Audio output is optional and must never block scene navigation.
  }
}

export default function Home() {
  const [exploreFilters, setExploreFilters] = useState<ExploreFilters>(
    defaultExploreFilters
  );
  const {
    keyword,
    category,
    focus,
    region: regionFilter,
    difficulty,
    equipment,
    sort,
    rom: romFilter,
  } = exploreFilters;
  const updateExploreFilters = (patch: Partial<ExploreFilters>) =>
    setExploreFilters(current => ({ ...current, ...patch }));
  const [wellnessTab, setWellnessTab] = useState<WellnessTab>("recovery");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [atlasTheme, setAtlasTheme] = useState<AtlasTheme>(() =>
    typeof window === "undefined" ? defaultAtlasTheme : readAtlasTheme()
  );
  const [atlasInteraction, setAtlasInteraction] = useState(() =>
    typeof window === "undefined"
      ? defaultAtlasInteractionPreferences
      : readAtlasInteractionPreferences()
  );
  const [atlasTransition, setAtlasTransition] = useState<
    "theme" | "route" | null
  >(null);
  const [activeAtlasNode, setActiveAtlasNode] = useState<number | null>(null);
  const [atlasNodeDraft, setAtlasNodeDraft] = useState({
    label: "",
    minutes: "",
    items: "",
  });
  const [axisVisible, setAxisVisible] = useState(() =>
    typeof window === "undefined" ? true : readAxisVisibility()
  );
  const [romRecommendationTarget, setRomRecommendationTarget] =
    useState<RomRecommendationTarget | null>(null);
  const [pendingExerciseName, setPendingExerciseName] = useState<string | null>(
    null
  );
  const [catalogEntries, setCatalogEntries] = useState(() =>
    getInitialCatalogEntries()
  );
  const [loadedCatalogPages, setLoadedCatalogPages] = useState(1);
  const [visibleExerciseCount, setVisibleExerciseCount] = useState<number>(
    initialVisibleExerciseCount
  );
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [explorePreferences, setExplorePreferences] =
    useState<ExplorePreferences>(() =>
      typeof window === "undefined"
        ? defaultExplorePreferences
        : readLocalExplorePreferences()
    );
  const [presetName, setPresetName] = useState("");
  const [savedCatalogEntries, setSavedCatalogEntries] = useState(() =>
    getInitialCatalogEntries().filter(() => false)
  );
  const [activeRegion, setActiveRegion] = useState<BodyRegion>("등");
  const [selectedAnatomyRegions, setSelectedAnatomyRegions] = useState<
    BodyRegion[]
  >(["등"]);
  const [anatomyExercise, setAnatomyExercise] = useState<Exercise | null>(null);
  const [activeRecoveryPathwayId, setActiveRecoveryPathwayId] =
    useState<RecoveryPathwayId>("shoulder");
  const [goal, setGoal] = useState<keyof typeof goalCopy>(
    () =>
      goalLabelByProfile[
        readLocalProfile().primaryGoal as keyof typeof goalLabelByProfile
      ] ?? "근력증가"
  );
  const [routineGoal, setRoutineGoal] = useState<RoutineGoal>("strength");
  const [sessionGoal, setSessionGoal] = useState<SessionGoal>("all_round");
  const [sessionEnvironment, setSessionEnvironment] =
    useState<SessionEnvironment>(() =>
      typeof window === "undefined"
        ? "home"
        : readLocalProfile().preferredEnvironment
    );
  const [sessionDuration, setSessionDuration] = useState<SessionDuration>(30);
  const [sessionGuidanceOpen, setSessionGuidanceOpen] = useState(false);
  const [seatedRecoveryDuration, setSeatedRecoveryDuration] =
    useState<SeatedRecoveryDuration>(5);
  const [weeklyPlan, setWeeklyPlan] = useState<WeeklyPlan>(() =>
    typeof window === "undefined"
      ? readLocalWeeklyPlan()
      : readLocalWeeklyPlan()
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const [sceneSettingsOpen, setSceneSettingsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [sceneExperience, setSceneExperience] =
    useState<SceneExperiencePreferences>(() =>
      typeof window === "undefined"
        ? defaultSceneExperiencePreferences
        : readSceneExperiencePreferences()
    );
  const [activeScene, setActiveScene] = useState<CinematicScene>(() => {
    if (typeof window === "undefined") return "home";
    return (
      sceneByHash[window.location.hash] ??
      readSceneExperiencePreferences().lastScene
    );
  });
  const today = useToday();
  const logStore = useTrainingLogs(() => setStorageUnavailable(true));
  const { logs, setLogs } = logStore;
  const recoveryHistory = useRecoveryHistory();
  /** 홈의 "컨디션"을 누른 횟수. 바뀌면 루틴 화면이 그 칸을 연다. */
  const [checkinRequest, setCheckinRequest] = useState(0);
  const [profileForm, setProfileForm] = useState(() =>
    typeof window === "undefined" ? readLocalProfile() : readLocalProfile()
  );
  const [checkin, setCheckin] = useState<DailyCheckin>(() => {
    const saved =
      typeof window === "undefined" ? undefined : readLocalCheckin();
    const today = toLocalDateKey();
    return saved && saved.date === today
      ? saved
      : {
          ...(saved ?? { energy: 3, sleep: 3, stress: 3, pain: 1 }),
          date: today,
        };
  });
  /**
   * 장비·강도를 실제로 골랐는지. 기본 저항 54%를 사용자가 정한 값처럼
   * "오늘의 강도"로 보여 주지 않기 위해 구분한다.
   */
  const [equipmentChosen, setEquipmentChosen] = useState(
    () => readStoredAtlasInteraction() !== null
  );
  const [thresholdDraft, setThresholdDraft] = useState({
    exercise: "",
    loadKg: "",
    note: "",
  });
  /**
   * 오늘 체크인을 실제로 입력했는지. 슬라이더 기본값(3·3·3·1)과 구분해야
   * 앱을 열어 보기만 한 날이 "입력한 날"로 기록되지 않는다.
   */
  const [checkinRecorded, setCheckinRecorded] = useState(() => {
    const stored = readStoredCheckin();
    return stored !== null && stored.date === toLocalDateKey();
  });
  const [romStatusHistory, setRomStatusHistory] = useState<RomStatusRecord[]>(
    () => (typeof window === "undefined" ? [] : readLocalRomStatusHistory())
  );
  const [romDashboardExporting, setRomDashboardExporting] = useState(false);
  const [dashboardExportMeta, setDashboardExportMeta] = useState(() => ({
    period: "최근 7일",
    note: "",
  }));
  const [celebrationOpen, setCelebrationOpen] = useState(false);
  const romDashboardRef = useRef<HTMLElement | null>(null);
  const completionEffectInitialized = useRef(false);
  const previouslyComplete = useRef(false);
  const atlasTransitionTimer = useRef<number | null>(null);
  const atlasRouteInitialized = useRef(false);

  // 어제 연 탭을 그대로 되살리면 어제 컨디션이 오늘 것으로 남는다.
  useEffect(() => {
    if (checkin.date === today) return;
    const stored = readStoredCheckin();
    setCheckinRecorded(stored?.date === today);
    setCheckin(current => ({ ...current, date: today }));
    // 날짜가 바뀔 때만 확인한다.
  }, [today]);

  const sceneFocusReady = useRef(false);
  useEffect(() => {
    // 처음 열 때는 옮기지 않는다. 키보드가 메뉴를 건너뛰고 본문에서 시작했다.
    if (!sceneFocusReady.current) {
      sceneFocusReady.current = true;
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      document
        .getElementById(`scene-${activeScene}`)
        ?.focus({ preventScroll: true });
      document.getElementById("top")?.scrollIntoView({ behavior: "auto" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeScene]);

  // 탭 제목·방문 기록에서 지금 어느 화면인지 구분되게 한다.
  useEffect(() => {
    document.title =
      activeScene === "home"
        ? "Fit Atlas — 운동 기록과 990종 운동 사전"
        : `${sceneTitles[activeScene]} · Fit Atlas`;
  }, [activeScene]);

  useEffect(() => {
    const syncSceneFromHash = () => {
      const hashScene = sceneByHash[window.location.hash];
      if (hashScene) setActiveScene(hashScene);
    };
    syncSceneFromHash();
    window.addEventListener("hashchange", syncSceneFromHash);
    window.addEventListener("popstate", syncSceneFromHash);
    return () => {
      window.removeEventListener("hashchange", syncSceneFromHash);
      window.removeEventListener("popstate", syncSceneFromHash);
    };
  }, []);

  useEffect(() => {
    if (!checkinRecorded) return;
    if (!saveLocalCheckin(checkin)) setStorageUnavailable(true);
    setRomStatusHistory(current =>
      mergeRomStatusHistory(current, createRomStatusRecord(checkin))
    );
  }, [checkin, checkinRecorded]);

  useEffect(() => {
    if (!saveLocalRomStatusHistory(romStatusHistory))
      setStorageUnavailable(true);
  }, [romStatusHistory]);

  useEffect(() => {
    if (!saveLocalWeeklyPlan(weeklyPlan)) setStorageUnavailable(true);
  }, [weeklyPlan]);

  useEffect(() => {
    const isComplete =
      weeklyPlan.sessions.length > 0 &&
      weeklyPlan.sessions.every(session => session.completed);
    if (
      completionEffectInitialized.current &&
      isComplete &&
      !previouslyComplete.current
    )
      setCelebrationOpen(true);
    completionEffectInitialized.current = true;
    previouslyComplete.current = isComplete;
  }, [weeklyPlan]);

  useEffect(() => {
    if (!saveLocalExplorePreferences(explorePreferences))
      setStorageUnavailable(true);
  }, [explorePreferences]);

  useEffect(() => {
    if (!saveAxisVisibility(axisVisible)) setStorageUnavailable(true);
  }, [axisVisible]);

  useEffect(() => {
    if (!saveAtlasTheme(atlasTheme)) setStorageUnavailable(true);
  }, [atlasTheme]);

  useEffect(() => {
    if (!saveAtlasInteractionPreferences(atlasInteraction))
      setStorageUnavailable(true);
  }, [atlasInteraction]);

  useEffect(() => {
    setSceneExperience(current =>
      current.lastScene === activeScene
        ? current
        : { ...current, lastScene: activeScene }
    );
  }, [activeScene]);

  useEffect(() => {
    if (!saveSceneExperiencePreferences(sceneExperience))
      setStorageUnavailable(true);
  }, [sceneExperience]);

  const playAtlasTransition = (kind: "theme" | "route") => {
    if (atlasTransitionTimer.current)
      window.clearTimeout(atlasTransitionTimer.current);
    setAtlasTransition(null);
    window.setTimeout(() => setAtlasTransition(kind), 0);
    atlasTransitionTimer.current = window.setTimeout(() => {
      setAtlasTransition(null);
    }, 820);
  };

  useEffect(
    () => () => {
      if (atlasTransitionTimer.current)
        window.clearTimeout(atlasTransitionTimer.current);
    },
    []
  );

  useEffect(() => {
    if (!atlasRouteInitialized.current) {
      atlasRouteInitialized.current = true;
      return;
    }
    playAtlasTransition("route");
  }, [sessionEnvironment, sessionGoal]);

  useEffect(() => {
    setActiveAtlasNode(null);
  }, [sessionDuration, sessionEnvironment, sessionGoal]);

  useEffect(() => {
    const savedIds = [
      ...explorePreferences.favoriteExerciseIds,
      ...explorePreferences.recentExerciseIds,
    ];
    if (savedIds.length === 0) {
      setSavedCatalogEntries([]);
      return;
    }
    let cancelled = false;
    void loadCatalogEntriesByIds(savedIds).then(entries => {
      if (!cancelled) setSavedCatalogEntries(entries);
    });
    return () => {
      cancelled = true;
    };
  }, [
    explorePreferences.favoriteExerciseIds,
    explorePreferences.recentExerciseIds,
  ]);

  const catalogExercises = useMemo(
    () => entriesToExercises(catalogEntries),
    [catalogEntries]
  );
  const exerciseByName = useMemo(
    () => new Map(catalogExercises.map(exercise => [exercise.name, exercise])),
    [catalogExercises]
  );
  const logSheet = useLogSheet({
    store: logStore,
    today,
    exerciseByName,
    onCompletePlanSession: sessionId => {
      const before = weeklyPlan;
      setWeeklyPlan(current =>
        completeWeeklySessionWithRecord(
          current,
          sessionId,
          new Date().toISOString()
        )
      );
      return () => setWeeklyPlan(before);
    },
  });
  // 뒤로 가기로 화면이 바뀌면 메뉴와 시트도 닫는다. 적던 값은 남아서 아래 막대로 이어 적는다.
  useEffect(() => {
    setMenuOpen(false);
    if (logSheet.isOpen) logSheet.close();
  }, [activeScene]);
  const lastLogByExercise = useMemo(() => {
    const map = new Map<string, TrainingLog>();
    for (const log of logs) {
      const known = map.get(log.exercise);
      if (!known || log.date > known.date) map.set(log.exercise, log);
    }
    return map;
  }, [logs]);
  const lastLogFor = (name: string) => lastLogByExercise.get(name);
  const regionActivity = useMemo(
    () => getRegionActivity(logs, exerciseByName, today),
    [exerciseByName, logs, today]
  );
  const recentExerciseNames = useMemo(
    () => getRecentLoggedExercises(logs, 30),
    [logs]
  );
  const exercisesDoneToday = useMemo(
    () => new Set(logSheet.board.done.map(log => log.exercise)),
    [logSheet.board.done]
  );
  /** 카탈로그 전체는 필요할 때 한 번만 받는다. */
  const ensureFullCatalog = async () => {
    const entries = await loadFullCatalog();
    setCatalogEntries(entries);
    setLoadedCatalogPages(getCatalogPageCount());
    return entries;
  };

  useEffect(() => {
    const closeWithEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (logSheet.isOpen) logSheet.close();
      if (profileOpen) setProfileOpen(false);
      if (sceneSettingsOpen) setSceneSettingsOpen(false);
      if (menuOpen) setMenuOpen(false);
      if (romRecommendationTarget) setRomRecommendationTarget(null);
      if (activeAtlasNode !== null) setActiveAtlasNode(null);
    };
    window.addEventListener("keydown", closeWithEscape);
    return () => window.removeEventListener("keydown", closeWithEscape);
  }, [
    activeAtlasNode,
    logSheet.isOpen,
    menuOpen,
    profileOpen,
    romRecommendationTarget,
    sceneSettingsOpen,
  ]);

  const detailsByExerciseId = useMemo(
    () =>
      new Map(
        catalogEntries.map(({ exercise, detail }) => [exercise.id, detail])
      ),
    [catalogEntries]
  );
  const filteredExercises = useMemo(() => {
    const matches = filterExercises(catalogExercises, {
      keyword,
      category,
      focus,
      region: regionFilter,
      difficulty,
      equipment,
    });
    const romMatches =
      romFilter === "전체"
        ? matches
        : matches.filter(exercise => {
            const detail = detailsByExerciseId.get(exercise.id);
            return detail
              ? getAsciiDiagramPresentation(
                  getExerciseTextGuide(exercise, detail)
                ).rom === romFilter
              : false;
          });
    return sortExercises(romMatches, sort);
  }, [
    catalogExercises,
    category,
    detailsByExerciseId,
    difficulty,
    equipment,
    focus,
    keyword,
    regionFilter,
    romFilter,
    sort,
  ]);
  const visibleExercises = useMemo(
    () => filteredExercises.slice(0, visibleExerciseCount),
    [filteredExercises, visibleExerciseCount]
  );
  const activeExploreFilters = useMemo(() => {
    const labels = [
      { key: "keyword", label: keyword.trim() && `“${keyword.trim()}”` },
      { key: "category", label: category },
      { key: "focus", label: focus },
      { key: "region", label: regionFilter },
      { key: "difficulty", label: difficulty },
      { key: "equipment", label: equipment },
      { key: "rom", label: `가동 범위 ${romFilter}` },
    ] as const;
    return labels.filter(
      ({ key, label }) =>
        label && exploreFilters[key] !== defaultExploreFilters[key]
    );
  }, [
    category,
    difficulty,
    equipment,
    exploreFilters,
    focus,
    keyword,
    regionFilter,
    romFilter,
  ]);
  const hasExploreFilterState =
    activeExploreFilters.length > 0 || sort !== "recommended";
  useEffect(() => {
    setVisibleExerciseCount(current =>
      current === initialVisibleExerciseCount
        ? current
        : initialVisibleExerciseCount
    );
  }, [
    category,
    difficulty,
    equipment,
    focus,
    keyword,
    regionFilter,
    romFilter,
    sort,
  ]);
  const catalogStats = catalogSummary;
  const savedExerciseById = useMemo(
    () =>
      new Map(
        savedCatalogEntries.map(({ exercise }) => [exercise.id, exercise])
      ),
    [savedCatalogEntries]
  );
  const favoriteExercises = useMemo(
    () =>
      explorePreferences.favoriteExerciseIds.flatMap(id => {
        const exercise = savedExerciseById.get(id);
        return exercise ? [exercise] : [];
      }),
    [explorePreferences.favoriteExerciseIds, savedExerciseById]
  );
  const recentExercises = useMemo(
    () =>
      explorePreferences.recentExerciseIds.flatMap(id => {
        const exercise = savedExerciseById.get(id);
        return exercise ? [exercise] : [];
      }),
    [explorePreferences.recentExerciseIds, savedExerciseById]
  );

  const anatomyFilterRegions = selectedAnatomyRegions.length
    ? selectedAnatomyRegions
    : [activeRegion];
  const regionExercises = catalogExercises.filter(exercise =>
    anatomyFilterRegions.every(region => exercise.regions.includes(region))
  );
  const anatomyMuscleRoles = useMemo<AnatomyMuscleRoles>(
    () =>
      anatomyExercise
        ? {
            primary: anatomyExercise.regions.slice(0, 2),
            supporting: anatomyExercise.regions.slice(2),
          }
        : null,
    [anatomyExercise]
  );
  const recovery = recoveryGuides[activeRegion];
  const activeRecoveryPathway = getRecoveryPathway(activeRecoveryPathwayId);
  const pathwayAlternatives = activeRecoveryPathway.alternativeExerciseIds
    .map(id => catalogExercises.find(exercise => exercise.id === id))
    .filter((exercise): exercise is Exercise => Boolean(exercise));
  const plan = getPersonalizedProgram({
    age: profileForm.age ? Number(profileForm.age) : null,
    weightKg: profileForm.weightKg ? Number(profileForm.weightKg) : null,
    sex: profileForm.sex as "female" | "male" | "nonbinary" | "undisclosed",
    primaryGoal: goalCopy[goal],
    experience: profileForm.experience as
      | "beginner"
      | "intermediate"
      | "advanced",
    recoveryContext: profileForm.recoveryContext as
      | "none"
      | "reduced_readiness"
      | "pregnancy_postpartum",
    preferredEquipment: profileForm.preferredEquipment,
  });
  const routine = getRoutineTemplate(routineGoal);
  const weeklyVolume = useMemo(() => getWeeklyVolume(logs), [logs]);
  const fourWeekTrends = useMemo(() => getFourWeekTrends(logs), [logs]);
  /** 기록에 중량이 하나도 없으면 볼륨이 전부 0 이라 반복 수로 읽는다. */
  const workMeasure = getWorkMeasure(logs);
  const insights = useMemo(
    () => getInsightSummary(logs, new Date(), catalogExercises),
    [catalogExercises, logs]
  );
  /**
   * 슬라이더 기본값(3·3·3·1)을 그대로 계산하면 "가벼운 조정이 적절한 날"이 나온다.
   * 그래서 컨디션을 한 번도 적지 않은 사람도 모두 줄인 세션을 받았다.
   * 입력하기 전에는 조절하지 않은 계획을 보여 준다.
   */
  const effectiveCheckin = useMemo<DailyCheckin>(
    () =>
      checkinRecorded
        ? checkin
        : { date: checkin.date, energy: 4, sleep: 4, stress: 2, pain: 1 },
    [checkin, checkinRecorded]
  );
  const checkinRecommendation = useMemo(
    () => getCheckinRecommendation(effectiveCheckin),
    [effectiveCheckin]
  );
  const romReadiness = useMemo(
    () => getRomReadinessRecommendation(checkin),
    [checkin]
  );
  const weekRomStatus = useMemo(
    () => getCurrentWeekRomStatus(romStatusHistory),
    [romStatusHistory]
  );
  const fourWeekRomStatus = useMemo(
    () => getFourWeekRomStatus(romStatusHistory, weeklyPlan),
    [romStatusHistory, weeklyPlan]
  );
  const sessionPlan = useMemo(
    () =>
      buildSession({
        goal: sessionGoal,
        environment: sessionEnvironment,
        duration: sessionDuration,
        checkin: effectiveCheckin,
      }),
    [effectiveCheckin, sessionDuration, sessionEnvironment, sessionGoal]
  );
  const machineSessionIntensity = useMemo(() => {
    const rpe =
      atlasInteraction.resistance >= 76
        ? 8
        : atlasInteraction.resistance >= 58
          ? 6
          : atlasInteraction.resistance >= 36
            ? 4
            : 3;
    const label =
      rpe >= 8 ? "집중" : rpe >= 6 ? "보통" : rpe >= 4 ? "가볍게" : "회복";
    const target = {
      cable: "당기기·밀기 저항",
      dumbbell: "전신 부하",
      treadmill: "심폐 페이스",
    }[atlasInteraction.heroEquipment];
    return { rpe, label, target };
  }, [atlasInteraction.heroEquipment, atlasInteraction.resistance]);
  const weeklyPlanInsight = useMemo(
    () => getWeeklyPlanInsight(weeklyPlan, logs, effectiveCheckin),
    [effectiveCheckin, logs, weeklyPlan]
  );
  const atlasBlockKeyPrefix = `${sessionGoal}-${sessionEnvironment}-${sessionDuration}`;
  const atlasBlocks = useMemo(
    () =>
      sessionPlan.blocks.map(
        (block, index) =>
          atlasInteraction.blockEdits[`${atlasBlockKeyPrefix}-${index}`] ??
          block
      ),
    [atlasBlockKeyPrefix, atlasInteraction.blockEdits, sessionPlan.blocks]
  );
  const atlasSessionPlan = useMemo(
    () => ({ ...sessionPlan, blocks: atlasBlocks }),
    [atlasBlocks, sessionPlan]
  );
  const atlasPerformance = useMemo(() => {
    const completionRate = weeklyPlanInsight.total
      ? weeklyPlanInsight.completed / weeklyPlanInsight.total
      : 0;
    if (completionRate >= 1 || weeklyPlanInsight.loggedThisWeek >= 4)
      return "surge";
    if (completionRate >= 0.5 || weeklyPlanInsight.loggedThisWeek >= 2)
      return "active";
    return "starting";
  }, [weeklyPlanInsight]);
  const weeklyDirection = useMemo(() => {
    if (checkinRecommendation.mode === "stop_and_assess")
      return "통증 신호가 있으면 다음 운동보다 회복과 필요한 평가를 먼저 선택하세요.";
    if (weeklyPlanInsight.total === 0 || weeklyPlanInsight.completed === 0)
      return "가장 부담이 적은 세션 하나로 이번 주를 시작해 보세요.";
    if (weeklyPlanInsight.completed === weeklyPlanInsight.total)
      return "이번 주 계획을 마쳤습니다. 다음 세션에서는 시간·반복·저항 중 하나만 작게 조절하세요.";
    if (weeklyPlanInsight.loggedThisWeek === 0)
      return "완료한 세션 하나의 시간과 강도만 기록해 다음 주의 기준을 남겨 보세요.";
    return `남은 ${weeklyPlanInsight.remaining}개 세션은 현재 리듬을 유지하며 나누어 진행하세요.`;
  }, [checkinRecommendation.mode, weeklyPlanInsight]);
  const activeAtlasBlock =
    activeAtlasNode === null ? null : (atlasBlocks[activeAtlasNode] ?? null);
  const navigateToScene = (scene: CinematicScene) => {
    const nextHash = scene === "home" ? "#top" : `#${scene}`;
    if (window.location.hash !== nextHash)
      window.history.pushState(null, "", nextHash);
    if (scene !== activeScene && sceneExperience.soundEnabled)
      playSceneTransitionSound();
    setActiveScene(scene);
    setMenuOpen(false);
    setSceneSettingsOpen(false);
  };

  /** 다른 묶음을 고르면 긴 글 중간이 아니라 그 묶음의 처음부터 보여 준다. */
  const openWellnessTab = (tab: WellnessTab) => {
    setWellnessTab(tab);
    document
      .getElementById("scene-wellness")
      ?.scrollIntoView({ behavior: "auto", block: "start" });
  };

  /** 기구를 고르면 목표와 장소까지 그 기구에 맞추고, 다음에 이어 쓰게 기억한다. */
  const chooseEquipment = (equipment: HeroEquipment) => {
    setEquipmentChosen(true);
    const selected = equipmentSessionSetup[equipment];
    setSessionGoal(selected.goal);
    setSessionEnvironment(selected.environment);
    setAtlasInteraction(current => ({
      ...current,
      heroEquipment: equipment,
      recentEquipmentSession: {
        equipment,
        resistance: current.resistance,
        startedAt: Date.now(),
      },
    }));
  };

  const resumeRecentEquipmentSession = () => {
    const recent = atlasInteraction.recentEquipmentSession;
    if (!recent) return;
    const selected = equipmentSessionSetup[recent.equipment];
    setSessionGoal(selected.goal);
    setSessionEnvironment(selected.environment);
    setEquipmentChosen(true);
    setAtlasInteraction(current => ({
      ...current,
      heroEquipment: recent.equipment,
      resistance: recent.resistance,
      recentEquipmentSession: { ...recent, startedAt: Date.now() },
    }));
    toast.success(
      `최근 ${selected.label} ${recent.resistance}% 설정으로 바꿨습니다.`
    );
  };

  const openAtlasNode = (index: number) => {
    const block = atlasBlocks[index];
    if (!block) return;
    setAtlasNodeDraft({
      label: block.label,
      minutes: String(block.minutes),
      items: toEditableLines(block.items, recentExerciseNames).join("\n"),
    });
    setActiveAtlasNode(index);
  };

  const saveAtlasNode = () => {
    if (activeAtlasNode === null) return;
    const minutes = Number(atlasNodeDraft.minutes);
    const items = atlasNodeDraft.items
      .split("\n")
      .map(item => item.trim())
      .filter(Boolean)
      .slice(0, 8);
    if (
      !atlasNodeDraft.label.trim() ||
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > 90 ||
      items.length === 0
    ) {
      toast.error(
        "블록 이름, 1~90분 범위, 한 개 이상의 움직임을 확인해 주세요."
      );
      return;
    }
    setAtlasInteraction(current => ({
      ...current,
      blockEdits: {
        ...current.blockEdits,
        [`${atlasBlockKeyPrefix}-${activeAtlasNode}`]: {
          label: atlasNodeDraft.label.trim().slice(0, 40),
          minutes,
          items: fromEditableLines(
            items,
            atlasBlocks[activeAtlasNode]?.items ?? [],
            recentExerciseNames
          ),
        },
      },
    }));
    setActiveAtlasNode(null);
    playAtlasTransition("route");
    toast.success("바꾼 순서를 저장했습니다.");
  };

  const resetAtlasNode = () => {
    if (activeAtlasNode === null) return;
    setAtlasInteraction(current => {
      const blockEdits = { ...current.blockEdits };
      delete blockEdits[`${atlasBlockKeyPrefix}-${activeAtlasNode}`];
      return { ...current, blockEdits };
    });
    setActiveAtlasNode(null);
    playAtlasTransition("route");
  };

  const exportBackup = () =>
    downloadBackup(
      logs,
      profileForm,
      checkin,
      weeklyPlan,
      explorePreferences,
      romStatusHistory,
      atlasInteraction
    );

  /**
   * 가져오기는 지금 브라우저의 기록을 통째로 대체한다. 되돌릴 수 없으므로
   * 무엇이 얼마나 덮어써지는지 먼저 알리고 확인을 받는다.
   */
  const importBackupFile = async (file: File) => {
    let backup;
    try {
      backup = parseBackup(await file.text());
    } catch {
      toast.error("백업 파일을 읽지 못했습니다.");
      return;
    }
    const confirmed = window.confirm(
      [
        "가져오기는 이 브라우저의 기록을 백업 파일 내용으로 대체합니다.",
        "",
        `현재: 운동 기록 ${logs.length}개 · 컨디션 기록 ${romStatusHistory.length}일`,
        `가져올 파일: 운동 기록 ${backup.logs.length}개 · 컨디션 기록 ${backup.romStatusHistory.length}일`,
        "",
        "되돌릴 수 없습니다. 계속할까요?",
      ].join("\n")
    );
    if (!confirmed) return;
    setLogs(backup.logs);
    setProfileForm(backup.profile);
    setCheckin(backup.checkin);
    /**
     * 백업의 checkin 은 형식상 항상 들어 있어서, 그것만으로는 사용자가 실제로
     * 입력했는지 알 수 없다. 진짜 체크인은 언제나 같은 날짜의 컨디션 기록을
     * 함께 남기므로 그것을 근거로 삼는다. 없으면 오늘 체크인은 다시 "입력 대기"다.
     */
    setCheckinRecorded(
      backup.romStatusHistory.some(
        record => record.date === backup.checkin.date
      )
    );
    setWeeklyPlan(backup.weeklyPlan);
    setExplorePreferences(backup.explorePreferences);
    setRomStatusHistory(backup.romStatusHistory);
    setAtlasInteraction(backup.atlasInteraction);
    saveLocalProfile(backup.profile);
    saveLocalCheckin(backup.checkin);
    saveLocalWeeklyPlan(backup.weeklyPlan);
    saveLocalExplorePreferences(backup.explorePreferences);
    toast.success("백업을 복원했습니다.");
  };

  const addSafetyThreshold = () => {
    const exercise = thresholdDraft.exercise.trim();
    const note = thresholdDraft.note.trim();
    if (!exercise || !note) {
      toast.error("종목과 안내 문장을 모두 입력해 주세요.");
      return;
    }
    if (profileForm.safetyThresholds.length >= MAX_SAFETY_THRESHOLDS) {
      toast.error(`안전 기준은 ${MAX_SAFETY_THRESHOLDS}개까지 저장합니다.`);
      return;
    }
    const loadKg = Number(thresholdDraft.loadKg);
    setProfileForm(current => ({
      ...current,
      safetyThresholds: [
        ...current.safetyThresholds,
        {
          id: crypto.randomUUID(),
          exercise,
          loadKg:
            Number.isFinite(loadKg) && loadKg > 0 ? Math.round(loadKg) : 0,
          note: note.slice(0, SAFETY_NOTE_MAX_LENGTH),
        },
      ],
    }));
    setThresholdDraft({ exercise: "", loadKg: "", note: "" });
  };

  const removeSafetyThreshold = (id: string) =>
    setProfileForm(current => ({
      ...current,
      safetyThresholds: current.safetyThresholds.filter(item => item.id !== id),
    }));

  /** 지금 기록하려는 종목·중량에 걸리는 개인 안전 기준. */
  const sheetExercise = logSheet.sheetProps?.values.exercise ?? "";
  const sheetLoad = Number(logSheet.sheetProps?.values.load ?? 0);
  const activeSafetyThresholds = useMemo(
    () =>
      findSafetyThresholds(
        profileForm.safetyThresholds,
        sheetExercise,
        sheetLoad
      ),
    [profileForm.safetyThresholds, sheetExercise, sheetLoad]
  );

  const exerciseProgressions = useMemo(
    () => getTrackedProgressions(logs, Infinity, 1),
    [logs]
  );
  /** 결과가 0건일 때만 계산한다. 조건마다 카탈로그를 한 번씩 더 훑기 때문이다. */
  const filterRelaxations = useMemo(
    () =>
      filteredExercises.length === 0
        ? getFilterRelaxations(catalogExercises, exploreFilters)
        : [],
    [catalogExercises, exploreFilters, filteredExercises.length]
  );

  /** 컨디션이 낮은 날에는 고른 강도보다 낮은 RPE 로 시작한다. */
  const startingRpe = String(
    checkinRecommendation.mode === "ready"
      ? machineSessionIntensity.rpe
      : Math.min(
          machineSessionIntensity.rpe,
          checkinRecommendation.mode === "lighter" ? 4 : 3
        )
  );

  const startPlanSessionLog = (session: WeeklyPlan["sessions"][number]) => {
    const exercise = planExercises[session.goal][session.environment];
    const endurance = session.goal === "endurance";
    logSheet.openSeeded(
      {
        date: today,
        exercise,
        sets: endurance ? "1" : "2",
        reps: endurance ? "1" : "8",
        load: String(findLastEntryFor(logs, exercise)?.load ?? 0),
        minutes: String(session.duration),
        distance: "",
        distanceUnit: "km",
        intensity: startingRpe,
      },
      session.id
    );
  };

  /** 루틴의 한 줄에서 기록을 연다. 해 본 종목이면 지난 값, 처음이면 루틴의 세트 수로. */
  const logSessionMovement = (exercise: string, dose?: string) => {
    if (findLastEntryFor(logs, exercise) || logSheet.drafts[exercise]) {
      logSheet.openNew(exercise);
      return;
    }
    const sets = dose?.match(/(\d+)(?:–\d+)?세트/)?.[1];
    const reps = dose?.match(/(\d+)회/)?.[1];
    const starting = startingValuesFor(exerciseByName.get(exercise));
    logSheet.openSeeded(
      {
        ...starting,
        date: today,
        exercise,
        sets: sets ?? starting.sets,
        reps: reps ?? starting.reps,
        intensity: startingRpe,
      },
      null
    );
  };

  /** 어느 화면에서든 종목 이름으로 자세 안내를 펼친다. */
  const openExerciseGuide = (name: string) => {
    logSheet.close();
    setExploreFilters(current => ({
      ...filtersForKeyword(name),
      sort: current.sort,
    }));
    setPendingExerciseName(name);
    navigateToScene("explore");
  };

  useEffect(() => {
    const needsFullCatalog = Boolean(
      keyword ||
        category !== "전체" ||
        focus !== "전체" ||
        regionFilter !== "전체" ||
        difficulty !== "전체" ||
        equipment !== "전체" ||
        romFilter !== "전체"
    );
    if (!needsFullCatalog || loadedCatalogPages === getCatalogPageCount())
      return;
    let cancelled = false;
    setCatalogLoading(true);
    void loadFullCatalog()
      .then(entries => {
        if (cancelled) return;
        setCatalogEntries(entries);
        setLoadedCatalogPages(getCatalogPageCount());
      })
      .catch(() => {
        if (!cancelled)
          toast.error(
            "운동 목록을 추가로 불러오지 못했습니다. 다시 시도해 주세요."
          );
      })
      .finally(() => {
        if (!cancelled) setCatalogLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    category,
    difficulty,
    equipment,
    focus,
    keyword,
    loadedCatalogPages,
    regionFilter,
    romFilter,
  ]);

  // 기록 시트는 전체 종목을 검색하고, 루틴 화면은 이름이 카탈로그에 있는지 본다.
  useEffect(() => {
    if (!logSheet.isOpen && activeScene !== "session") return;
    if (loadedCatalogPages === getCatalogPageCount()) return;
    void ensureFullCatalog().catch(() =>
      toast.error("운동 목록을 불러오지 못했습니다. 다시 시도해 주세요.")
    );
  }, [activeScene, loadedCatalogPages, logSheet.isOpen]);

  const loadMoreExercises = async () => {
    if (visibleExerciseCount < filteredExercises.length) {
      setVisibleExerciseCount(current => current + initialVisibleExerciseCount);
      return;
    }
    if (loadedCatalogPages >= getCatalogPageCount() || catalogLoading) return;
    setCatalogLoading(true);
    try {
      const nextPage = await loadCatalogPage(loadedCatalogPages);
      // 저장한 운동을 먼저 열었다면 그 항목이 이미 들어 있을 수 있다.
      setCatalogEntries(current => {
        const loaded = new Set(current.map(entry => entry.exercise.id));
        return [
          ...current,
          ...nextPage.filter(entry => !loaded.has(entry.exercise.id)),
        ];
      });
      setLoadedCatalogPages(current => current + 1);
      setVisibleExerciseCount(current => current + initialVisibleExerciseCount);
    } catch {
      toast.error("다음 운동 목록을 불러오지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setCatalogLoading(false);
    }
  };

  const openAnatomyExercise = (exercise: Exercise) => {
    setAnatomyExercise(exercise);
    setExploreFilters(current => ({
      ...filtersForKeyword(exercise.name),
      sort: current.sort,
    }));
    setPendingExerciseName(exercise.name);
    navigateToScene("explore");
    toast.success(`${exercise.name}의 자세·방법·안전 단서를 엽니다.`);
  };

  const selectAnatomyRegion = (region: BodyRegion) => {
    setActiveRegion(region);
    setAnatomyExercise(null);
    setSelectedAnatomyRegions(current =>
      current.includes(region)
        ? current.filter(item => item !== region)
        : [...current, region]
    );
    if (loadedCatalogPages >= getCatalogPageCount()) return;
    void loadFullCatalog().then(entries => {
      setCatalogEntries(entries);
      setLoadedCatalogPages(getCatalogPageCount());
    });
  };

  const exploreRecoveryAlternative = async (exerciseId: string) => {
    let availableExercises = catalogExercises;
    if (!availableExercises.some(exercise => exercise.id === exerciseId)) {
      const entries = await loadFullCatalog();
      setCatalogEntries(entries);
      setLoadedCatalogPages(getCatalogPageCount());
      availableExercises = entriesToExercises(entries);
    }
    const result = applyRecoveryExplore(
      activeRecoveryPathway,
      exerciseId,
      availableExercises,
      {
        applyFilters: filters => updateExploreFilters(filters),
        scrollToTarget: () => navigateToScene("explore"),
      }
    );
    if (result)
      toast.success(`${result.exercise.name}의 자세·안전 단서를 확인하세요.`);
  };

  const exploreSeatedRecoveryExercise = async (exerciseId: string) => {
    let availableExercises = catalogExercises;
    if (!availableExercises.some(exercise => exercise.id === exerciseId)) {
      const entries = await loadFullCatalog();
      setCatalogEntries(entries);
      setLoadedCatalogPages(getCatalogPageCount());
      availableExercises = entriesToExercises(entries);
    }
    const exercise = availableExercises.find(item => item.id === exerciseId);
    if (!exercise) return;
    updateExploreFilters({
      keyword: exercise.name,
      category: "전체",
      focus: "전체",
      region: "전체",
    });
    navigateToScene("explore");
    toast.success(`${exercise.name}의 자세·안전 단서를 확인하세요.`);
  };

  const saveProfileSettings = () => {
    const apiProfile = {
      age: profileForm.age ? Number(profileForm.age) : null,
      weightKg: profileForm.weightKg ? Number(profileForm.weightKg) : null,
      sex: profileForm.sex as "female" | "male" | "nonbinary" | "undisclosed",
      primaryGoal: profileForm.primaryGoal as
        | "strength"
        | "endurance"
        | "weight_management"
        | "general_health",
      experience: profileForm.experience as
        | "beginner"
        | "intermediate"
        | "advanced",
      recoveryContext: profileForm.recoveryContext as
        | "none"
        | "reduced_readiness"
        | "pregnancy_postpartum",
    };
    if (
      apiProfile.age !== null &&
      (apiProfile.age < 13 || apiProfile.age > 120)
    ) {
      toast.error("연령은 13–120 범위에서 입력해 주세요.");
      return;
    }
    if (
      apiProfile.weightKg !== null &&
      (apiProfile.weightKg < 25 || apiProfile.weightKg > 400)
    ) {
      toast.error("체중은 25–400 kg 범위에서 입력해 주세요.");
      return;
    }
    if (!saveLocalProfile(profileForm)) {
      setStorageUnavailable(true);
      toast.error(
        "이 브라우저에 설정을 저장할 수 없습니다. 저장 공간과 개인정보 보호 설정을 확인해 주세요."
      );
      return;
    }
    setGoal(goalLabelByProfile[apiProfile.primaryGoal]);
    setSessionEnvironment(profileForm.preferredEnvironment);
    setProfileOpen(false);
    toast.success("설정을 저장하고 루틴에 반영했습니다.");
  };

  const applySavedExplorePreferences = () => {
    setExploreFilters({
      ...defaultExploreFilters,
      category: profileForm.preferredCategory,
      equipment:
        profileForm.preferredEquipment === "bodyweight"
          ? "장비 없음"
          : profileForm.preferredEquipment === "flexible"
            ? "전체"
            : "장비 필요",
    });
    navigateToScene("explore");
    toast.success("저장한 선호 조건으로 운동을 찾습니다.");
  };

  const resetExploreFilters = () => {
    setExploreFilters(defaultExploreFilters);
  };

  const saveCurrentExplorePreset = () => {
    const name = presetName.trim();
    if (!name) {
      toast.error("프리셋 이름을 입력해 주세요.");
      return;
    }
    const existing = explorePreferences.filterPresets.find(
      preset => preset.name === name
    );
    const preset: ExploreFilterPreset = {
      id: existing?.id ?? `preset-${Date.now()}`,
      name: name.slice(0, 28),
      keyword,
      category,
      focus,
      region: regionFilter,
      difficulty,
      equipment,
      sort,
      rom: romFilter,
    };
    setExplorePreferences(current => saveExploreFilterPreset(current, preset));
    setPresetName("");
    toast.success(`${preset.name} 필터 프리셋을 저장했습니다.`);
  };

  const applyExploreFilterPreset = (preset: ExploreFilterPreset) => {
    setExploreFilters(filtersFromPreset(preset));
    setVisibleExerciseCount(initialVisibleExerciseCount);
    setFiltersOpen(true);
    toast.success(`${preset.name} 조건을 적용했습니다.`);
  };

  const deleteExploreFilterPreset = (preset: ExploreFilterPreset) => {
    setExplorePreferences(current =>
      removeExploreFilterPreset(current, preset.id)
    );
    toast.success(`${preset.name} 프리셋을 삭제했습니다.`);
  };

  const openSavedExercise = async (exercise: Exercise) => {
    if (!detailsByExerciseId.has(exercise.id)) {
      setCatalogLoading(true);
      try {
        const entries = await loadCatalogEntriesByIds([exercise.id]);
        if (entries.length)
          setCatalogEntries(current =>
            current.some(entry => entry.exercise.id === exercise.id)
              ? current
              : [...current, ...entries]
          );
      } catch {
        toast.error(
          "저장한 운동의 상세 안내를 불러오지 못했습니다. 다시 시도해 주세요."
        );
        return;
      } finally {
        setCatalogLoading(false);
      }
    }
    setExploreFilters(filtersForKeyword(exercise.name));
    setAnatomyExercise(exercise);
    setPendingExerciseName(exercise.name);
    navigateToScene("explore");
    toast.success(`${exercise.name}의 자세·안전 안내를 다시 엽니다.`);
  };

  const applyExplorePath = (path: ExplorePath) => {
    setExploreFilters({
      ...defaultExploreFilters,
      category: path.category as (typeof categories)[number],
      focus: path.focus,
      equipment: path.equipment,
    });
    navigateToScene("explore");
  };

  const applyRomReadiness = () => {
    if (!romReadiness.rom) {
      navigateToScene("wellness");
      return;
    }
    setExploreFilters({ ...defaultExploreFilters, rom: romReadiness.rom });
    navigateToScene("explore");
  };

  const applySessionQuickStart = (
    preset: (typeof sessionQuickStarts)[number]
  ) => {
    setSessionGoal(preset.goal);
    setSessionEnvironment(preset.environment);
    setSessionDuration(preset.duration);
  };

  const exportRomStatusDashboard = async () => {
    if (!romDashboardRef.current || romDashboardExporting) return;
    setRomDashboardExporting(true);
    try {
      const { default: html2canvas } = await import("html2canvas");
      const canvas = await html2canvas(romDashboardRef.current, {
        backgroundColor: "#f6f8fb",
        scale: 2,
        useCORS: true,
      });
      const link = document.createElement("a");
      link.href = canvas.toDataURL("image/png");
      const periodSlug =
        dashboardExportMeta.period
          .trim()
          .replace(/[^0-9A-Za-z가-힣]+/g, "-")
          .replace(/^-|-$/g, "") || "weekly";
      link.download = `fit-atlas-rom-${periodSlug}-${toLocalDateKey()}.png`;
      link.click();
      toast.success("주간 상태 그래프를 PNG로 저장했습니다.");
    } catch {
      toast.error(
        "그래프 이미지를 만들지 못했습니다. 잠시 후 다시 시도해 주세요."
      );
    } finally {
      setRomDashboardExporting(false);
    }
  };

  return (
    <AsciiInteractionContext.Provider
      value={{
        showAxis: axisVisible,
        pendingExerciseName,
        clearPendingExercise: () => setPendingExerciseName(null),
        onOpenRom: (exerciseName, presentation) =>
          setRomRecommendationTarget({
            exerciseName: exerciseName,
            presentation,
          }),
        onExploreAlternative: exerciseName => {
          setRomRecommendationTarget(null);
          setExploreFilters(current => ({
            ...filtersForKeyword(exerciseName),
            sort: current.sort,
          }));
          setPendingExerciseName(exerciseName);
          navigateToScene("explore");
        },
        onAddToTodayRoutine: exerciseName => {
          setWeeklyPlan(current =>
            addRomAlternativeToWeeklyPlan(current, exerciseName)
          );
          toast.success(
            `${withJosa(exerciseName, "을")} 오늘의 운동 루틴에 추가했습니다.`
          );
        },
      }}
    >
      <div
        className={`site-shell scene-${activeScene}${logSheet.activeDraft ? " has-active-log" : ""} atlas-theme-${atlasTheme} atlas-motion-${sessionGoal} atlas-environment-${sessionEnvironment} atlas-speed-${atlasInteraction.motionSpeed} atlas-performance-${atlasPerformance}${atlasTransition ? ` atlas-transition-${atlasTransition}` : ""}`}
      >
        {celebrationOpen && (
          <div
            className="completion-celebration"
            role="status"
            aria-live="polite"
          >
            <div>
              <h2>이번 주 계획을 모두 마쳤습니다.</h2>
              <p>다음 주에는 무게·횟수·시간 가운데 하나만 조금 올려 보세요.</p>
            </div>
            <button
              onClick={() => setCelebrationOpen(false)}
              aria-label="축하 메시지 닫기"
            >
              확인
            </button>
          </div>
        )}
        <header className="topbar">
          <a
            className="brand"
            href="#top"
            aria-label="Fit Atlas 홈"
            onClick={event => {
              event.preventDefault();
              navigateToScene("home");
            }}
          >
            <BrandMark />
            <span>Fit Atlas</span>
          </a>
          <nav
            className={menuOpen ? "nav is-open" : "nav"}
            aria-label="주요 메뉴"
          >
            {mainNavigation.map(({ scene, href, Icon }) => (
              <a
                key={scene}
                href={href}
                aria-current={activeScene === scene ? "page" : undefined}
                onClick={event => {
                  event.preventDefault();
                  navigateToScene(scene);
                }}
              >
                <Icon size={18} aria-hidden="true" />
                {sceneTitles[scene]}
              </a>
            ))}
            <button
              type="button"
              className="mobile-only mobile-scene-settings"
              onClick={() => {
                setMenuOpen(false);
                setSceneSettingsOpen(true);
              }}
            >
              화면 설정
            </button>
            {/* 기록이 이 브라우저에만 있으므로 백업은 휴대폰에서도 닿아야 한다. */}
            <button
              type="button"
              className="mobile-only mobile-scene-settings"
              onClick={() => {
                setMenuOpen(false);
                setProfileOpen(true);
              }}
            >
              내 프로필
            </button>
            <button
              type="button"
              className="mobile-only mobile-scene-settings"
              onClick={() => {
                setMenuOpen(false);
                exportBackup();
              }}
            >
              기록 백업
            </button>
            <label className="mobile-only mobile-scene-settings">
              백업 가져오기
              <input
                className="sr-only"
                type="file"
                accept="application/json"
                onChange={async event => {
                  const file = event.target.files?.[0];
                  const input = event.currentTarget;
                  setMenuOpen(false);
                  if (file) await importBackupFile(file);
                  input.value = "";
                }}
              />
            </label>
          </nav>
          <div className="topbar-actions">
            <button
              className="ghost-button desktop-only"
              onClick={() => setProfileOpen(true)}
            >
              내 프로필
            </button>
            <button
              className="ghost-button desktop-only"
              onClick={() => setSceneSettingsOpen(true)}
            >
              화면 설정
            </button>
            <button
              className="ghost-button desktop-only"
              onClick={exportBackup}
            >
              백업
            </button>
            <label className="login-button desktop-only">
              가져오기
              <input
                className="sr-only"
                type="file"
                accept="application/json"
                onChange={async event => {
                  const file = event.target.files?.[0];
                  const input = event.currentTarget;
                  if (file) await importBackupFile(file);
                  input.value = "";
                }}
              />
            </label>
            <button className="dark-button" onClick={() => logSheet.openNew()}>
              <Plus size={16} /> 운동 기록
            </button>
            <button
              className="menu-button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-label="메뉴 열기"
            >
              <Menu size={20} />
            </button>
          </div>
        </header>

        <main id="top">
          {/* 폰의 아래 탭. 홈과 기록 분석이 빠져 있어 로고·햄버거로만 갈 수 있었다.
              자주 쓰는 다섯 곳을 두고, 부위 지도·회복은 위 메뉴와 홈 아래 목록에 둔다. */}
          <nav className="mobile-quick-nav" aria-label="모바일 빠른 이동">
            {(
              [
                ["home", "#top", "오늘", House],
                ["session", "#session", "루틴", Timer],
              ] as const
            ).map(([scene, href, label, Icon]) => (
              <a
                key={scene}
                href={href}
                aria-current={activeScene === scene ? "page" : undefined}
                onClick={event => {
                  event.preventDefault();
                  navigateToScene(scene);
                }}
              >
                <Icon size={20} aria-hidden="true" />
                <span>{label}</span>
              </a>
            ))}
            <button onClick={() => logSheet.openNew()}>
              <Plus size={20} aria-hidden="true" />
              <span>기록하기</span>
            </button>
            {(
              [
                ["explore", "#explore", "찾기", Search],
                ["progress", "#progress", "내 기록", BarChart3],
              ] as const
            ).map(([scene, href, label, Icon]) => (
              <a
                key={scene}
                href={href}
                aria-current={activeScene === scene ? "page" : undefined}
                onClick={event => {
                  event.preventDefault();
                  navigateToScene(scene);
                }}
              >
                <Icon size={20} aria-hidden="true" />
                <span>{label}</span>
              </a>
            ))}
          </nav>
          <TodayScene
            today={today}
            logs={logs}
            board={logSheet.board}
            drafts={logSheet.drafts}
            weeklyPlan={weeklyPlan}
            catalog={catalogExercises}
            catalogCount={catalogStats.exerciseCount}
            sessionLabel={sessionPlan.title.replace(" 세션 ", " ")}
            checkinRecorded={checkinRecorded}
            checkinRecommendation={checkinRecommendation}
            onNavigate={navigateToScene}
            onOpenCheckin={() => {
              setCheckinRequest(count => count + 1);
              navigateToScene("session");
            }}
            onOpenLog={logSheet.openNew}
            onOpenPicker={logSheet.openPicker}
            onRepeat={logSheet.repeatLast}
            onEdit={logSheet.openEdit}
          />
          <SessionScene
            goal={goal}
            onChangeGoal={setGoal}
            plan={plan}
            onOpenProfile={() => setProfileOpen(true)}
            checkin={checkin}
            onChangeCheckin={(field, value) => {
              setCheckinRecorded(true);
              setCheckin(current => ({
                ...current,
                date: today,
                [field]: value,
              }));
            }}
            checkinRecommendation={checkinRecommendation}
            checkinRecorded={checkinRecorded}
            checkinRequest={checkinRequest}
            sessionGoal={sessionGoal}
            onChangeSessionGoal={setSessionGoal}
            sessionEnvironment={sessionEnvironment}
            onChangeSessionEnvironment={setSessionEnvironment}
            sessionDuration={sessionDuration}
            onChangeSessionDuration={setSessionDuration}
            onApplyQuickStart={applySessionQuickStart}
            sessionGuidanceOpen={sessionGuidanceOpen}
            onToggleSessionGuidance={() =>
              setSessionGuidanceOpen(current => !current)
            }
            sessionPlan={atlasSessionPlan}
            atlasInteraction={atlasInteraction}
            equipmentChosen={equipmentChosen}
            onChangeEquipment={chooseEquipment}
            onChangeResistance={resistance => {
              setEquipmentChosen(true);
              setAtlasInteraction(current => ({ ...current, resistance }));
            }}
            onResumeRecentSession={resumeRecentEquipmentSession}
            machineSessionIntensity={machineSessionIntensity}
            onOpenBlock={openAtlasNode}
            onOpenSessionLog={logSheet.openPicker}
            onLogMovement={logSessionMovement}
            onOpenGuide={openExerciseGuide}
            isKnownExercise={name => exerciseByName.has(name)}
            recentExercises={recentExerciseNames}
            lastFor={lastLogFor}
            doneToday={exercisesDoneToday}
            onAddSessionToWeek={() => {
              setWeeklyPlan(current =>
                addDesignedSession(
                  current,
                  atlasSessionPlan,
                  sessionGoal,
                  sessionEnvironment,
                  sessionDuration
                )
              );
              toast.success("이번 주 계획에 추가했습니다.");
            }}
            weeklyPlan={weeklyPlan}
            weeklyPlanInsight={weeklyPlanInsight}
            weeklyDirection={weeklyDirection}
            recoverySignal={describeRecoverySignal(recoveryHistory)}
            recoveryHistory={recoveryHistory}
            onChangeWeeklyGoal={nextGoal => {
              if (nextGoal === weeklyPlan.goal) return;
              setWeeklyPlan(current => setWeeklyGoal(current, nextGoal));
              setSessionGoal(nextGoal);
            }}
            onToggleWeeklySession={sessionId =>
              setWeeklyPlan(current => toggleWeeklySession(current, sessionId))
            }
            onStartPlanLog={startPlanSessionLog}
          />
          <WorkdayRecoveryScene
            tab={wellnessTab}
            onChangeTab={openWellnessTab}
            seatedRecoveryDuration={seatedRecoveryDuration}
            onChangeDuration={setSeatedRecoveryDuration}
            checkinRecommendation={checkinRecommendation}
            recoveryContext={profileForm.recoveryContext as RecoveryContext}
            onExploreExercise={exploreSeatedRecoveryExercise}
            onBuildLightSession={() => {
              setSessionGoal("all_round");
              setSessionEnvironment("home");
              setSessionDuration(15);
              navigateToScene("session");
              toast.success(
                "집·매트 환경의 15분 가벼운 세션으로 설정했습니다."
              );
            }}
            onGoToAnatomy={() => navigateToScene("anatomy")}
            routineGoal={routineGoal}
            onChangeRoutineGoal={setRoutineGoal}
            routine={routine}
          />
          <ExploreScene
            filters={exploreFilters}
            onChangeFilters={updateExploreFilters}
            onResetFilters={resetExploreFilters}
            relaxations={filterRelaxations}
            activeFilters={activeExploreFilters}
            hasFilterState={hasExploreFilterState}
            filtersOpen={filtersOpen}
            onToggleFilters={() => setFiltersOpen(open => !open)}
            explorePaths={explorePaths}
            onApplyPath={applyExplorePath}
            onApplySavedPreferences={applySavedExplorePreferences}
            romReadiness={romReadiness}
            onApplyRomReadiness={applyRomReadiness}
            checkin={checkin}
            checkinRecorded={checkinRecorded}
            today={today}
            totalCount={catalogStats.exerciseCount}
            loadedCount={catalogExercises.length}
            lastFor={lastLogFor}
            onLog={logSheet.openNew}
            catalogLoading={catalogLoading}
            loadedCatalogPages={loadedCatalogPages}
            onLoadMore={loadMoreExercises}
            filteredExercises={filteredExercises}
            visibleExercises={visibleExercises}
            visibleExerciseCount={visibleExerciseCount}
            detailsByExerciseId={detailsByExerciseId}
            favoriteExerciseIds={explorePreferences.favoriteExerciseIds}
            onToggleFavorite={exerciseId =>
              setExplorePreferences(current =>
                toggleFavoriteExercise(current, exerciseId)
              )
            }
            onViewExercise={exercise => {
              setExplorePreferences(current =>
                recordRecentExercise(current, exercise.id)
              );
              setAnatomyExercise(exercise);
            }}
            onFindEasier={exercise =>
              updateExploreFilters({
                keyword: "",
                category: exercise.category,
                difficulty: "입문",
                sort: "difficulty",
              })
            }
            filterPresets={explorePreferences.filterPresets}
            presetName={presetName}
            onChangePresetName={setPresetName}
            onSavePreset={saveCurrentExplorePreset}
            onApplyPreset={applyExploreFilterPreset}
            onDeletePreset={deleteExploreFilterPreset}
            favoriteExercises={favoriteExercises}
            recentExercises={recentExercises}
            onOpenSavedExercise={openSavedExercise}
          />
          <AnatomyScene
            today={today}
            activity={regionActivity}
            hasLogs={logs.length > 0}
            lastFor={lastLogFor}
            onLog={logSheet.openNew}
            activeRegion={activeRegion}
            selectedAnatomyRegions={selectedAnatomyRegions}
            onToggleRegion={selectAnatomyRegion}
            regionExercises={regionExercises}
            anatomyExercise={anatomyExercise}
            anatomyMuscleRoles={anatomyMuscleRoles}
            onOpenExercise={openAnatomyExercise}
            recovery={recovery}
            activeRecoveryPathway={activeRecoveryPathway}
            pathwayAlternatives={pathwayAlternatives}
            onChoosePathway={id => {
              setActiveRecoveryPathwayId(id);
              setActiveRegion(getRecoveryPathway(id).region);
            }}
            onExploreAlternative={exploreRecoveryAlternative}
          />
          <ProgressScene
            logs={logs}
            insights={insights}
            progressions={exerciseProgressions}
            weeklyVolume={weeklyVolume}
            workMeasure={workMeasure}
            fourWeekTrends={fourWeekTrends}
            today={today}
            regionActivity={regionActivity}
            onEditLog={logSheet.openEdit}
            weekRomStatus={weekRomStatus}
            fourWeekRomStatus={fourWeekRomStatus}
            romDashboardRef={romDashboardRef}
            romDashboardExporting={romDashboardExporting}
            onExportRomDashboard={() => void exportRomStatusDashboard()}
            routineCompletion={{
              completed: weeklyPlanInsight.completed,
              total: weeklyPlanInsight.total,
            }}
            dashboardExportMeta={dashboardExportMeta}
            onChangeDashboardMeta={(key, value) =>
              setDashboardExportMeta(current => ({ ...current, [key]: value }))
            }
            onOpenLog={() => logSheet.openNew()}
          />
          <WellnessScene tab={wellnessTab} />
        </main>

        <footer className="site-footer">
          <div className="brand">
            <BrandMark />
            <span>Fit Atlas</span>
          </div>
          <p>움직임을 위한 지식, 일관성을 위한 기록.</p>
          <p>
            © 2026 Fit Atlas · 일반 운동 정보이며 진단·치료를 대신하지
            않습니다.
          </p>
        </footer>
        {storageUnavailable && (
          <div className="storage-warning" role="status">
            <ShieldCheck size={16} />
            <p>
              <strong>이 브라우저에서 자동 저장이 제한되었습니다.</strong> 현재
              화면의 변경 사항은 유지되지만, 탭을 닫으면 사라질 수 있습니다.
              브라우저 저장 공간 또는 개인정보 보호 설정을 확인한 뒤 다시 시도해
              주세요.
            </p>
          </div>
        )}

        {logSheet.activeDraft && (
          <ActiveLogBar
            exercise={logSheet.activeDraft.values.exercise}
            doneSets={logSheet.activeDraft.doneSets}
            sets={logSheet.activeDraft.values.sets}
            restStartedAt={logSheet.activeDraft.restStartedAt}
            onResume={() =>
              logSheet.openNew(logSheet.activeDraft?.values.exercise)
            }
            onDiscard={() => {
              if (logSheet.activeDraft)
                logSheet.discardWithUndo(logSheet.activeDraft.values.exercise);
            }}
          />
        )}
        {logSheet.sheetProps && (
          <LogSheet
            {...logSheet.sheetProps}
            favorites={favoriteExercises}
            catalog={catalogExercises}
            catalogReady={loadedCatalogPages === getCatalogPageCount()}
            thresholds={activeSafetyThresholds}
            onOpenGuide={openExerciseGuide}
          />
        )}
        {profileOpen && (
          <ModalDialog
            className="log-modal profile-modal"
            labelledBy="profile-title"
            onClose={() => setProfileOpen(false)}
          >
            <div className="modal-head">
              <div>
                <h2 id="profile-title">내 프로필</h2>
              </div>
              <button
                onClick={() => setProfileOpen(false)}
                className="icon-button"
                aria-label="닫기"
              >
                <X size={19} />
              </button>
            </div>
            <p className="modal-description">
              입력값은 이 기기에만 저장되며 보수적인 시작 난이도와 안내 맥락을
              정하는 데만 사용합니다. 질환·통증·임신 상태 등 의료 정보에 대한
              진단은 제공하지 않습니다.
            </p>
            <div className="log-form">
              <div className="form-grid">
                <label>
                  연령
                  <input
                    inputMode="numeric"
                    placeholder="예: 30"
                    value={profileForm.age}
                    onChange={event =>
                      setProfileForm({
                        ...profileForm,
                        age: event.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  체중 (kg)
                  <input
                    inputMode="decimal"
                    placeholder="예: 68"
                    value={profileForm.weightKg}
                    onChange={event =>
                      setProfileForm({
                        ...profileForm,
                        weightKg: event.target.value,
                      })
                    }
                  />
                </label>
              </div>
              <label>
                성별
                <select
                  value={profileForm.sex}
                  onChange={event =>
                    setProfileForm({
                      ...profileForm,
                      sex: event.target.value,
                    })
                  }
                >
                  <option value="undisclosed">응답하지 않음</option>
                  <option value="female">여성</option>
                  <option value="male">남성</option>
                  <option value="nonbinary">논바이너리</option>
                </select>
              </label>
              <div className="form-grid">
                <label>
                  주요 목표
                  <select
                    value={profileForm.primaryGoal}
                    onChange={event =>
                      setProfileForm({
                        ...profileForm,
                        primaryGoal: event.target.value,
                      })
                    }
                  >
                    <option value="strength">근력 증가</option>
                    <option value="endurance">체력 증가</option>
                    <option value="weight_management">체중 관리</option>
                    <option value="general_health">건강 증진</option>
                  </select>
                </label>
                <label>
                  경험 수준
                  <select
                    value={profileForm.experience}
                    onChange={event =>
                      setProfileForm({
                        ...profileForm,
                        experience: event.target.value,
                      })
                    }
                  >
                    <option value="beginner">입문</option>
                    <option value="intermediate">중급</option>
                    <option value="advanced">상급</option>
                  </select>
                </label>
              </div>
              <div className="form-grid">
                <label>
                  선호 운동 종류
                  <select
                    aria-label="선호 운동 종류"
                    value={profileForm.preferredCategory}
                    onChange={event =>
                      setProfileForm({
                        ...profileForm,
                        preferredCategory: event.target
                          .value as typeof profileForm.preferredCategory,
                      })
                    }
                  >
                    {preferredCategoryOptions.map(item => (
                      <option key={item} value={item}>
                        {item === "전체" ? "특정 종류 없음" : item}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  선호 장비
                  <select
                    aria-label="선호 장비"
                    value={profileForm.preferredEquipment}
                    onChange={event =>
                      setProfileForm({
                        ...profileForm,
                        preferredEquipment: event.target
                          .value as typeof profileForm.preferredEquipment,
                      })
                    }
                  >
                    {preferredEquipmentOptions.map(item => (
                      <option key={item} value={item}>
                        {
                          {
                            flexible: "상황에 맞게",
                            bodyweight: "장비 없이",
                            basic_home: "간단한 홈 장비",
                            gym: "헬스장 장비",
                          }[item]
                        }
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label>
                주 활동 환경
                <select
                  aria-label="주 활동 환경"
                  value={profileForm.preferredEnvironment}
                  onChange={event =>
                    setProfileForm({
                      ...profileForm,
                      preferredEnvironment: event.target
                        .value as typeof profileForm.preferredEnvironment,
                    })
                  }
                >
                  {preferredEnvironmentOptions.map(item => (
                    <option key={item} value={item}>
                      {
                        {
                          home: "집·매트",
                          gym: "헬스장",
                          outdoor: "야외·걷기",
                        }[item]
                      }
                    </option>
                  ))}
                </select>
              </label>
              <label>
                선택적 안전 모드
                <select
                  value={profileForm.recoveryContext}
                  onChange={event =>
                    setProfileForm({
                      ...profileForm,
                      recoveryContext: event.target.value,
                    })
                  }
                >
                  <option value="none">해당 없음</option>
                  <option value="reduced_readiness">
                    낮은 에너지·회복 저하·생애주기 변화
                  </option>
                  <option value="pregnancy_postpartum">
                    임신·산후 — 의료진 확인 우선
                  </option>
                </select>
              </label>
              <section
                className="safety-threshold-editor"
                aria-label="종목별 안전 기준"
              >
                <p className="small-label">내 안전 기준</p>
                <p className="safety-threshold-help">
                  통증·부상 이력이 특정 종목과 중량에서만 나타난다면 여기에 적어
                  두세요. 그 종목을 기록할 때 적어 둔 문장을 다시 보여 줍니다.
                  진단이 아니라 스스로 남기는 메모입니다.
                </p>
                {profileForm.safetyThresholds.length > 0 && (
                  <ul className="safety-threshold-list">
                    {profileForm.safetyThresholds.map(threshold => (
                      <li key={threshold.id}>
                        <div>
                          <b>
                            {threshold.exercise}
                            {threshold.loadKg > 0
                              ? ` · ${threshold.loadKg}kg 이상`
                              : " · 항상"}
                          </b>
                          <span>{threshold.note}</span>
                        </div>
                        <button
                          type="button"
                          aria-label={`${threshold.exercise} 안전 기준 삭제`}
                          onClick={() => removeSafetyThreshold(threshold.id)}
                        >
                          <X size={14} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="safety-threshold-form">
                  <label>
                    종목
                    <input
                      value={thresholdDraft.exercise}
                      placeholder="예: 데드리프트"
                      onChange={event =>
                        setThresholdDraft(current => ({
                          ...current,
                          exercise: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    중량 기준 (kg · 선택)
                    <input
                      inputMode="numeric"
                      value={thresholdDraft.loadKg}
                      placeholder="비우면 항상"
                      onChange={event =>
                        setThresholdDraft(current => ({
                          ...current,
                          loadKg: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <label>
                    이때 볼 안내
                    <input
                      value={thresholdDraft.note}
                      maxLength={SAFETY_NOTE_MAX_LENGTH}
                      placeholder="예: 세트 전 골반 정렬과 허리 중립 확인"
                      onChange={event =>
                        setThresholdDraft(current => ({
                          ...current,
                          note: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <button type="button" onClick={addSafetyThreshold}>
                    기준 추가
                  </button>
                </div>
              </section>
              <button
                className="dark-button form-submit"
                onClick={saveProfileSettings}
              >
                설정 저장 <ArrowRight size={16} />
              </button>
            </div>
          </ModalDialog>
        )}
        {romRecommendationTarget && (
          <RomRecommendationDialog
            target={romRecommendationTarget}
            onClose={() => setRomRecommendationTarget(null)}
          />
        )}
        {sceneSettingsOpen && (
          <SceneExperienceDialog
            preferences={sceneExperience}
            onChangeSound={soundEnabled =>
              setSceneExperience(current => ({ ...current, soundEnabled }))
            }
            onClose={() => setSceneSettingsOpen(false)}
            theme={atlasTheme}
            onChangeTheme={theme => {
              if (theme === atlasTheme) return;
              setAtlasTheme(theme);
              playAtlasTransition("theme");
            }}
            motionSpeed={atlasInteraction.motionSpeed}
            onChangeMotionSpeed={motionSpeed => {
              if (motionSpeed === atlasInteraction.motionSpeed) return;
              setAtlasInteraction(current => ({ ...current, motionSpeed }));
            }}
            axisVisible={axisVisible}
            onChangeAxisVisible={setAxisVisible}
          />
        )}
        {activeAtlasBlock && activeAtlasNode !== null && (
          <AtlasNodeDialog
            block={activeAtlasBlock}
            index={activeAtlasNode}
            draft={atlasNodeDraft}
            onDraft={setAtlasNodeDraft}
            onClose={() => setActiveAtlasNode(null)}
            onSave={saveAtlasNode}
            onReset={resetAtlasNode}
          />
        )}
      </div>
    </AsciiInteractionContext.Provider>
  );
}

function RomRecommendationDialog({
  target,
  onClose,
}: {
  target: RomRecommendationTarget;
  onClose: () => void;
}) {
  const recommendation = getRomRecommendation(target.presentation);
  const { onAddToTodayRoutine, onExploreAlternative } = React.useContext(
    AsciiInteractionContext
  );
  return (
    <ModalDialog
      className="log-modal rom-recommendation-modal"
      labelledBy="rom-recommendation-title"
      onClose={onClose}
    >
      <div className="modal-head">
        <div>
          <h2 id="rom-recommendation-title">
            {target.exerciseName} · {recommendation.title}
          </h2>
        </div>
        <button onClick={onClose} className="icon-button" aria-label="닫기">
          <X size={19} />
        </button>
      </div>
      <p className="modal-description">{recommendation.intro}</p>
      <div className="rom-recommendation-grid">
        <article>
          <p className="small-label">가볍게 풀기</p>
          <ul>
            {recommendation.stretch.map(item => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
        <article>
          <p className="small-label">대체 운동 방식</p>
          <ul>
            {recommendation.alternatives.map(item => (
              <li key={item.name}>
                <div className="alternative-exercise-actions">
                  <button
                    className="alternative-exercise-link"
                    onClick={() => onExploreAlternative(item.name)}
                  >
                    <b>{item.name}</b>
                    <span>{item.rationale}</span>
                    <ArrowRight size={14} />
                  </button>
                  <button
                    className="alternative-routine-add"
                    onClick={() => onAddToTodayRoutine(item.name)}
                  >
                    <Plus size={13} /> 오늘 루틴
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </article>
      </div>
      <p className="text-guide-stop">{recommendation.caution}</p>
    </ModalDialog>
  );
}

function AtlasNodeDialog({
  block,
  index,
  draft,
  onDraft,
  onClose,
  onSave,
  onReset,
}: {
  block: SessionBlock;
  index: number;
  draft: { label: string; minutes: string; items: string };
  onDraft: React.Dispatch<
    React.SetStateAction<{ label: string; minutes: string; items: string }>
  >;
  onClose: () => void;
  onSave: () => void;
  onReset: () => void;
}) {
  return (
    <ModalDialog
      className="log-modal atlas-node-modal"
      labelledBy="atlas-node-title"
      onClose={onClose}
    >
      <div className="modal-head">
        <div>
          <h2 id="atlas-node-title">{block.label} 블록 편집</h2>
        </div>
        <button onClick={onClose} className="icon-button" aria-label="닫기">
          <X size={19} />
        </button>
      </div>
      <p className="modal-description">
        현재 세션의 {index + 1}번째 칸,{" "}
        <strong>
          {block.minutes}분 {block.label}
        </strong>{" "}
        블록입니다. 수정한 내용은 이 브라우저의 같은 목표·장소·시간 조합에만
        저장됩니다.
      </p>
      <div className="log-form atlas-node-form">
        <div className="form-grid">
          <label>
            블록 이름
            <input
              value={draft.label}
              maxLength={40}
              onChange={event =>
                onDraft(current => ({
                  ...current,
                  label: event.target.value,
                }))
              }
            />
          </label>
          <label>
            예상 시간 (분)
            <input
              inputMode="numeric"
              value={draft.minutes}
              onChange={event =>
                onDraft(current => ({
                  ...current,
                  minutes: event.target.value,
                }))
              }
            />
          </label>
        </div>
        <label>
          움직임 · 한 줄에 하나씩
          <textarea
            value={draft.items}
            rows={6}
            maxLength={800}
            onChange={event =>
              onDraft(current => ({ ...current, items: event.target.value }))
            }
          />
        </label>
        <p className="form-safety">
          <ShieldCheck size={15} /> 통증·어지러움·비정상적인 숨참이 있으면
          계획보다 중단·조절을 우선하세요.
        </p>
        <div className="atlas-node-actions">
          <button className="recovery-secondary" onClick={onReset}>
            기본값으로 되돌리기
          </button>
          <button className="dark-button form-submit" onClick={onSave}>
            블록 저장 <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </ModalDialog>
  );
}
