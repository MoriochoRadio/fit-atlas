import { Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { ExerciseCard } from "@/components/ExerciseCard";
import { ExplorePresetPanel } from "@/components/ExplorePresetPanel";
import { SavedExercisePanel } from "@/components/SavedExercisePanel";
import { SectionTitle } from "@/components/SectionPrimitives";
import { recoveryGuides } from "@/lib/catalogContent";
import { getCatalogPageCount } from "@/lib/catalogLoader";
import type { Exercise } from "@/lib/catalogTypes";
import type { DailyCheckin } from "@/lib/dailyCheckin";
import type { ExerciseDetail } from "@/lib/exerciseDetails";
import type { ExerciseSort } from "@/lib/exerciseSorting";
import {
  defaultExploreFilters,
  type ExploreFilters,
  type RomFilter,
} from "@/lib/exploreFilterState";
import type { ExplorePath } from "@/lib/explorePaths";
import type { ExploreFilterPreset } from "@/lib/explorePreferences";
import type { RelaxationSuggestion } from "@/lib/filterRelaxation";
import { preferredCategoryOptions } from "@/lib/profilePreferences";
import type { getRomReadinessRecommendation } from "@/lib/romReadiness";
import type { TrainingLog } from "@/lib/trainingMetrics";

type ExploreSceneProps = {
  today: string;
  filters: ExploreFilters;
  onChangeFilters: (patch: Partial<ExploreFilters>) => void;
  onResetFilters: () => void;
  relaxations: RelaxationSuggestion[];
  /** 적용된 조건과, 그 조건 하나만 풀 때 쓰는 키 */
  activeFilters: { key: keyof ExploreFilters; label: string }[];
  hasFilterState: boolean;
  filtersOpen: boolean;
  onToggleFilters: () => void;
  explorePaths: readonly ExplorePath[];
  onApplyPath: (path: ExplorePath) => void;
  onApplySavedPreferences: () => void;
  romReadiness: ReturnType<typeof getRomReadinessRecommendation>;
  onApplyRomReadiness: () => void;
  checkin: DailyCheckin;
  checkinRecorded: boolean;
  totalCount: number;
  loadedCount: number;
  catalogLoading: boolean;
  loadedCatalogPages: number;
  onLoadMore: () => void;
  filteredExercises: Exercise[];
  visibleExercises: Exercise[];
  visibleExerciseCount: number;
  detailsByExerciseId: Map<string, ExerciseDetail>;
  lastFor: (exercise: string) => TrainingLog | undefined;
  onLog: (exercise: string) => void;
  favoriteExerciseIds: string[];
  onToggleFavorite: (exerciseId: string) => void;
  onViewExercise: (exercise: Exercise) => void;
  onFindEasier: (exercise: Exercise) => void;
  filterPresets: ExploreFilterPreset[];
  presetName: string;
  onChangePresetName: (name: string) => void;
  onSavePreset: () => void;
  onApplyPreset: (preset: ExploreFilterPreset) => void;
  onDeletePreset: (preset: ExploreFilterPreset) => void;
  favoriteExercises: Exercise[];
  recentExercises: Exercise[];
  onOpenSavedExercise: (exercise: Exercise) => Promise<void> | void;
};

export function ExploreScene({
  today,
  filters,
  onChangeFilters,
  onResetFilters,
  relaxations,
  activeFilters,
  hasFilterState,
  filtersOpen,
  onToggleFilters,
  explorePaths,
  onApplyPath,
  onApplySavedPreferences,
  romReadiness,
  onApplyRomReadiness,
  checkin,
  checkinRecorded,
  totalCount,
  loadedCount,
  catalogLoading,
  loadedCatalogPages,
  onLoadMore,
  filteredExercises,
  visibleExercises,
  visibleExerciseCount,
  detailsByExerciseId,
  lastFor,
  onLog,
  favoriteExerciseIds,
  onToggleFavorite,
  onViewExercise,
  onFindEasier,
  filterPresets,
  presetName,
  onChangePresetName,
  onSavePreset,
  onApplyPreset,
  onDeletePreset,
  favoriteExercises,
  recentExercises,
  onOpenSavedExercise,
}: ExploreSceneProps) {
  const { keyword, category, focus, equipment, sort } = filters;
  // 조건이 없으면 아직 다 받지 않은 카탈로그라도 전체 수를 말한다.
  const matchCount = activeFilters.length
    ? filteredExercises.length
    : totalCount;
  const hasMore =
    visibleExerciseCount < filteredExercises.length ||
    loadedCatalogPages < getCatalogPageCount();
  const selectFilter = (
    key: "region" | "focus" | "difficulty" | "equipment",
    label: string,
    options: readonly string[]
  ) => (
    <label>
      {label}
      <select
        value={filters[key]}
        onChange={event => onChangeFilters({ [key]: event.target.value })}
        aria-label={`${label} 필터`}
      >
        <option>전체</option>
        {options.map(option => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );

  return (
    <section
      id="scene-explore"
      className="scene-view scene-view-explore"
      tabIndex={-1}
    >
      <section id="explore" className="explore-section section-pad">
        <SectionTitle
          title="운동 찾기"
          description="자세와 주의점을 보고 바로 기록할 수 있습니다."
        />
        <div className="search-panel">
          <div className="search-row">
            <label className="search-field">
              <Search size={18} aria-hidden="true" />
              <input
                type="search"
                enterKeyHint="search"
                value={keyword}
                onChange={event =>
                  onChangeFilters({ keyword: event.target.value })
                }
                placeholder="이름, 부위, 장비 (예: 허벅지)"
                aria-label="운동 검색"
              />
            </label>
            <button
              type="button"
              className={`filter-toggle${activeFilters.length ? " has-filters" : ""}`}
              onClick={onToggleFilters}
              aria-expanded={filtersOpen}
              aria-controls="advanced-exercise-filters"
              aria-label="부위·목적·난이도 상세 조건"
            >
              <SlidersHorizontal size={18} aria-hidden="true" />
              <span>조건</span>
            </button>
          </div>
          <div
            className="quick-category-options"
            role="group"
            aria-label="운동 종류 빠른 필터"
          >
            {preferredCategoryOptions.map(item => (
              <button
                key={item}
                type="button"
                className={category === item ? "filter-active" : ""}
                aria-pressed={category === item}
                onClick={() => onChangeFilters({ category: item })}
              >
                {item === "전체" ? "전체 보기" : item}
              </button>
            ))}
          </div>

          <div
            id="advanced-exercise-filters"
            className={`filter-panel${filtersOpen ? " is-open" : ""}`}
          >
            {filtersOpen && (
              <div className="filter-row">
                {selectFilter("region", "부위", Object.keys(recoveryGuides))}
                {selectFilter("focus", "목적", [
                  "근력",
                  "체력",
                  "심폐",
                  "가동성",
                  "균형",
                  "협응",
                  "파워",
                ])}
                {selectFilter("difficulty", "난이도", ["입문", "중급", "상급"])}
                {selectFilter("equipment", "장비", ["장비 없음", "장비 필요"])}
              </div>
            )}
            <div className="session-choice-group">
              <span aria-hidden="true">가동 범위</span>
              <div
                className="rom-filter"
                role="group"
                aria-label="가동 범위 필터"
              >
                {(["전체", "작음", "보통", "큼"] as RomFilter[]).map(item => (
                  <button
                    key={item}
                    type="button"
                    className={filters.rom === item ? "is-selected" : ""}
                    aria-pressed={filters.rom === item}
                    aria-label={`가동 범위 ${item}`}
                    onClick={() => onChangeFilters({ rom: item })}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            {checkinRecorded && (
              <div className="rom-readiness-inline">
                <p>
                  <b>{romReadiness.title}</b>
                  <span>
                    오늘 통증 {checkin.pain}/5 · 에너지 {checkin.energy}/5
                  </span>
                </p>
                <button
                  type="button"
                  className="outline-button"
                  onClick={onApplyRomReadiness}
                >
                  {romReadiness.actionLabel}
                </button>
              </div>
            )}
            <div
              className="explore-paths"
              role="group"
              aria-label="빠른 운동 시작"
            >
              {explorePaths.map(path => {
                const isSelected =
                  category === path.category &&
                  focus === path.focus &&
                  equipment === path.equipment;
                return (
                  <button
                    key={path.id}
                    type="button"
                    className={isSelected ? "is-selected" : ""}
                    aria-pressed={isSelected}
                    onClick={() => onApplyPath(path)}
                  >
                    {path.label}
                  </button>
                );
              })}
              <button type="button" onClick={onApplySavedPreferences}>
                선호 조건 적용
              </button>
            </div>
            <ExplorePresetPanel
              presetName={presetName}
              presets={filterPresets}
              onPresetName={onChangePresetName}
              onSave={onSavePreset}
              onApply={onApplyPreset}
              onDelete={onDeletePreset}
            />
          </div>

          <div className="explore-result-bar">
            <p aria-live="polite" aria-label="검색 결과 수">
              <b>{matchCount.toLocaleString()}</b>개
              {catalogLoading && (
                <Loader2
                  size={14}
                  className="animate-spin"
                  aria-label="불러오는 중"
                />
              )}
            </p>
            {activeFilters.length > 0 && (
              <div
                className="explore-filter-chips"
                role="group"
                aria-label="적용된 탐색 조건"
              >
                {activeFilters.map(({ key, label }) => (
                  <button
                    key={key}
                    type="button"
                    aria-label={`${label} 조건 빼기`}
                    onClick={() =>
                      onChangeFilters({ [key]: defaultExploreFilters[key] })
                    }
                  >
                    {label}
                    <X size={14} aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
            {hasFilterState && (
              <button
                type="button"
                className="filter-reset"
                onClick={onResetFilters}
              >
                조건 초기화
              </button>
            )}
            <select
              className="sort-select"
              value={sort}
              onChange={event =>
                onChangeFilters({ sort: event.target.value as ExerciseSort })
              }
              aria-label="정렬 기준"
            >
              <option value="recommended">추천순</option>
              <option value="difficulty">쉬운 순</option>
              <option value="duration">짧은 순</option>
            </select>
          </div>
        </div>

        <div className="exercise-grid">
          {visibleExercises.map((exercise, index) => (
            <ExerciseCard
              key={exercise.id}
              exercise={exercise}
              detail={detailsByExerciseId.get(exercise.id)!}
              index={index}
              today={today}
              last={lastFor(exercise.name)}
              onLog={() => onLog(exercise.name)}
              isFavorite={favoriteExerciseIds.includes(exercise.id)}
              onToggleFavorite={() => onToggleFavorite(exercise.id)}
              onViewed={() => onViewExercise(exercise)}
              onAlt={() => onFindEasier(exercise)}
            />
          ))}
        </div>
        {filteredExercises.length === 0 && (
          <div className="empty-library">
            <h3>일치하는 운동이 없습니다.</h3>
            {relaxations.length > 0 ? (
              <>
                <p>조건 하나만 빼면 다시 나옵니다.</p>
                <div
                  className="empty-library-relaxations"
                  role="group"
                  aria-label="조건 하나만 풀어 보기"
                >
                  {relaxations.map(item => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() =>
                        onChangeFilters({
                          [item.key]: defaultExploreFilters[item.key],
                        })
                      }
                    >
                      <b>
                        {item.label} · {item.value}
                      </b>
                      <span>빼면 {item.count}개</span>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <p>다른 말로 찾거나 조건을 줄여 보세요.</p>
            )}
            <button className="outline-button" onClick={onResetFilters}>
              모든 조건 초기화
            </button>
          </div>
        )}
        {filteredExercises.length > 0 && hasMore && (
          <div className="catalog-pagination">
            <p aria-live="polite">
              {visibleExercises.length}개 표시 · {matchCount.toLocaleString()}개
              중
              <span className="sr-only">
                , 지금까지 {loadedCount}개를 불러왔습니다
              </span>
            </p>
            <button
              className="outline-button catalog-load-more"
              onClick={() => void onLoadMore()}
              disabled={catalogLoading}
            >
              {catalogLoading ? "불러오는 중" : "운동 더 보기"}
            </button>
          </div>
        )}
        {(recentExercises.length > 0 || favoriteExercises.length > 0) && (
          <div className="saved-exercise-panels">
            {recentExercises.length > 0 && (
              <SavedExercisePanel
                title="최근 본 운동"
                exercises={recentExercises}
                onOpen={onOpenSavedExercise}
              />
            )}
            {favoriteExercises.length > 0 && (
              <SavedExercisePanel
                title="즐겨찾기"
                exercises={favoriteExercises}
                onOpen={onOpenSavedExercise}
              />
            )}
          </div>
        )}
      </section>
    </section>
  );
}
