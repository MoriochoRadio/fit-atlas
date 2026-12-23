import { HeartPulse, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { AnatomyMap } from "@/components/AnatomyMap";
import {
  RecoveryPathwayPanel,
  RecoveryStageGrid,
} from "@/components/GuidancePanels";
import { SectionTitle } from "@/components/SectionPrimitives";
import type { BodyRegion, Exercise } from "@/lib/catalogTypes";
import { recoveryGuides } from "@/lib/catalogContent";
import {
  recoveryProtocols,
  recoveryStageGuides,
} from "@/lib/recoveryProtocols";
import {
  getRecoveryPathway,
  recoveryPathways,
  type RecoveryPathwayId,
} from "@/lib/recoveryPathways";
import type { RegionActivity } from "@/lib/regionActivity";
import type { TrainingLog } from "@/lib/trainingMetrics";
import { doseText, relativeDay } from "@/lib/workoutBoard";

export type AnatomyMuscleRoles = {
  primary: BodyRegion[];
  supporting: BodyRegion[];
} | null;

const pageSize = 12;

type AnatomySceneProps = {
  today: string;
  activeRegion: BodyRegion;
  selectedAnatomyRegions: BodyRegion[];
  onToggleRegion: (region: BodyRegion) => void;
  activity: RegionActivity[];
  hasLogs: boolean;
  regionExercises: Exercise[];
  lastFor: (exercise: string) => TrainingLog | undefined;
  onLog: (exercise: string) => void;
  anatomyExercise: Exercise | null;
  anatomyMuscleRoles: AnatomyMuscleRoles;
  onOpenExercise: (exercise: Exercise) => void;
  recovery: (typeof recoveryGuides)[BodyRegion];
  activeRecoveryPathway: ReturnType<typeof getRecoveryPathway>;
  pathwayAlternatives: Exercise[];
  onChoosePathway: (id: RecoveryPathwayId) => void;
  onExploreAlternative: (exerciseId: string) => void;
};

export function AnatomyScene({
  today,
  activeRegion,
  selectedAnatomyRegions,
  onToggleRegion,
  activity,
  hasLogs,
  regionExercises,
  lastFor,
  onLog,
  anatomyExercise,
  anatomyMuscleRoles,
  onOpenExercise,
  recovery,
  activeRecoveryPathway,
  pathwayAlternatives,
  onChoosePathway,
  onExploreAlternative,
}: AnatomySceneProps) {
  const regions = selectedAnatomyRegions.length
    ? selectedAnatomyRegions
    : [activeRegion];
  const regionKey = regions.join("·");
  const [shown, setShown] = useState({ key: regionKey, count: pageSize });
  const shownCount = shown.key === regionKey ? shown.count : pageSize;
  const activityByRegion = new Map(activity.map(item => [item.region, item]));
  const setsByRegion = new Map(activity.map(item => [item.region, item.sets]));
  // 해 본 종목이 먼저 보여야 지난 무게로 바로 기록할 수 있다.
  const ordered = [...regionExercises].sort(
    (a, b) =>
      Number(Boolean(lastFor(b.name))) - Number(Boolean(lastFor(a.name)))
  );

  return (
    <section
      id="scene-anatomy"
      className="scene-view scene-view-anatomy"
      tabIndex={-1}
    >
      <section id="anatomy" className="anatomy-section section-pad">
        <SectionTitle
          title="부위 지도"
          description="부위를 누르면 그 부위 운동이 나옵니다. 여러 곳을 고르면 함께 쓰는 운동만 남습니다."
        />
        <div className="anatomy-grid">
          <div className="body-map-card">
            <AnatomyMap
              selectedRegions={selectedAnatomyRegions}
              onToggleRegion={onToggleRegion}
              muscleRoles={anatomyMuscleRoles}
              setsByRegion={setsByRegion}
            />
            {hasLogs && (
              <p className="body-map-legend">
                <span>최근 7일</span>
                <i className="is-none" /> 안 함
                <i className="is-worked" /> 1–5세트
                <i className="is-worked-more" /> 6세트 이상
              </p>
            )}
            <div
              className="region-selector"
              role="group"
              aria-label="근육 부위 다중 선택"
            >
              {(Object.keys(recoveryGuides) as BodyRegion[]).map(region => {
                const item = activityByRegion.get(region);
                return (
                  <button
                    key={region}
                    type="button"
                    aria-label={region}
                    className={
                      selectedAnatomyRegions.includes(region) ? "is-active" : ""
                    }
                    aria-pressed={selectedAnatomyRegions.includes(region)}
                    aria-describedby={hasLogs ? `region-${region}` : undefined}
                    onClick={() => onToggleRegion(region)}
                  >
                    <b>{region}</b>
                    {hasLogs && (
                      <small id={`region-${region}`}>
                        {item?.lastDate
                          ? item.sets
                            ? `${item.sets}세트`
                            : relativeDay(item.lastDate, today)
                          : "기록 없음"}
                      </small>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="anatomy-info">
            <div className="region-title">
              <h3>{regions.join(" · ")}</h3>
              <span aria-label="선택 부위 운동 비교 요약">
                {regions.length > 1 ? "함께 쓰는 운동" : "운동"}{" "}
                {regionExercises.length}개
              </span>
            </div>
            {selectedAnatomyRegions.length > 1 && (
              <p>선택한 모든 부위를 함께 자극하는 복합 운동만 표시합니다.</p>
            )}
            {anatomyExercise && (
              <p
                className="anatomy-muscle-legend"
                aria-label={`${anatomyExercise.name} 근육 역할`}
              >
                <b>{anatomyExercise.name}</b> 주로{" "}
                {anatomyMuscleRoles?.primary.join("·") || "–"}
                {anatomyMuscleRoles?.supporting.length
                  ? `, 함께 ${anatomyMuscleRoles.supporting.join("·")}`
                  : ""}
              </p>
            )}
            {ordered.length ? (
              <ul className="anatomy-exercise-list">
                {ordered.slice(0, shownCount).map(exercise => {
                  const last = lastFor(exercise.name);
                  return (
                    <li key={exercise.id}>
                      <button
                        type="button"
                        className="anatomy-open"
                        onClick={() => onOpenExercise(exercise)}
                      >
                        <b>{exercise.name}</b>
                        <span>
                          {last
                            ? `지난번 ${doseText(last)}`
                            : `${exercise.category} · ${exercise.difficulty}`}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="session-movement-log"
                        aria-label={`${exercise.name} 기록하기`}
                        onClick={() => onLog(exercise.name)}
                      >
                        기록
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="anatomy-list-empty">
                이 조합을 함께 쓰는 운동을 찾지 못했습니다. 한 부위를 해제해
                보세요.
              </p>
            )}
            {ordered.length > shownCount && (
              <button
                type="button"
                className="outline-button anatomy-more"
                onClick={() =>
                  setShown({ key: regionKey, count: shownCount + pageSize })
                }
              >
                {Math.min(pageSize, ordered.length - shownCount)}개 더 보기
              </button>
            )}
          </div>
        </div>

        <section className="recovery-card" aria-label={`${activeRegion} 회복`}>
          <h2>{recovery.title}</h2>
          <p>{recovery.intro}</p>
          <ol>
            {recovery.steps.map(step => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <p className="recovery-caution">
            <HeartPulse size={17} aria-hidden="true" /> {recovery.caution}
          </p>
          <details className="session-fold">
            <summary>
              <span>스트레칭·폼롤러·마사지건</span>
              <b>{activeRegion} 자세한 방법</b>
            </summary>
            <RecoveryProtocolPanel region={activeRegion} />
          </details>
          <details className="session-fold">
            <summary>
              <span>불편할 때 바꿔 할 운동</span>
              <b>부위별 대체 운동</b>
            </summary>
            <RecoveryPathwayPanel
              pathways={recoveryPathways}
              pathway={activeRecoveryPathway}
              alternatives={pathwayAlternatives}
              onChoose={onChoosePathway}
              onExplore={onExploreAlternative}
            />
          </details>
        </section>
      </section>
    </section>
  );
}

function RecoveryProtocolPanel({ region }: { region: BodyRegion }) {
  const protocol = recoveryProtocols[region];
  const stages = recoveryStageGuides[region];
  const groups = [
    ["스트레칭·가동성", protocol.stretch],
    ["폼롤러", protocol.foamRoller],
    ["마사지건", protocol.massageGun],
    ["부하 조절", protocol.loadManagement],
  ] as const;
  return (
    <section
      className="recovery-toolkit"
      aria-label={`${region} 회복 방법 상세`}
    >
      <RecoveryStageGrid stages={stages} />
      <div className="toolkit-grid">
        {groups.map(([label, steps]) => (
          <article key={label}>
            <p className="small-label">{label}</p>
            <ul>
              {steps.map(step => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <div className="toolkit-red-flags">
        <ShieldCheck size={17} aria-hidden="true" />
        <div>
          <p className="small-label">멈추고 진료를 먼저 받아야 하는 신호</p>
          <ul>
            {protocol.redFlags.map(flag => (
              <li key={flag}>{flag}</li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
