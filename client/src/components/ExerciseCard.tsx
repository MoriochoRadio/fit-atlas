import { useContext, useEffect, useState } from "react";
import { ArrowRight, ChevronRight, Star } from "lucide-react";
import { MovementVisualGuide } from "@/components/GuidancePanels";
import { AsciiInteractionContext } from "@/lib/asciiInteractionContext";
import {
  getAsciiDiagramPresentation,
  getAsciiMovementDiagram,
} from "@/lib/asciiMovementDiagrams";
import { getExerciseEvidenceScope } from "@/lib/exerciseEvidence";
import {
  getExerciseTextGuide,
  type ExerciseTextGuide,
} from "@/lib/exerciseTextGuide";
import type { ExerciseDetail } from "@/lib/exerciseDetails";
import type { Exercise } from "@/lib/fitnessData";
import { getMovementVisual } from "@/lib/movementVisuals";
import type { TrainingLog } from "@/lib/trainingMetrics";
import { doseText, relativeDay } from "@/lib/workoutBoard";

export function ExerciseCard({
  exercise,
  detail,
  index,
  today,
  last,
  onLog,
  isFavorite,
  onToggleFavorite,
  onViewed,
  onAlt,
}: {
  exercise: Exercise;
  detail: ExerciseDetail;
  index: number;
  today: string;
  /** 이 종목의 마지막 기록. 있으면 카드에서 바로 지난 무게를 본다. */
  last?: TrainingLog;
  onLog: () => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onViewed: () => void;
  onAlt: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const visual = getMovementVisual(exercise.id);
  const textGuide = getExerciseTextGuide(exercise, detail);
  const evidence = getExerciseEvidenceScope(exercise);
  const detailId = `exercise-detail-${exercise.id}`;
  const { pendingExerciseName, clearPendingExercise } = useContext(
    AsciiInteractionContext
  );
  useEffect(() => {
    if (pendingExerciseName !== exercise.name) return;
    setExpanded(true);
    onViewed();
    clearPendingExercise();
  }, [clearPendingExercise, exercise.name, onViewed, pendingExerciseName]);
  return (
    <article
      data-atlas-index={String(index + 1).padStart(3, "0")}
      className={expanded ? "exercise-card is-expanded" : "exercise-card"}
    >
      <div className="exercise-top">
        <h3>{exercise.name}</h3>
        <button
          type="button"
          className={
            isFavorite ? "favorite-toggle is-favorite" : "favorite-toggle"
          }
          aria-label={`${exercise.name} ${isFavorite ? "즐겨찾기 해제" : "즐겨찾기 추가"}`}
          aria-pressed={isFavorite}
          onClick={onToggleFavorite}
        >
          <Star
            size={18}
            fill={isFavorite ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      </div>
      <p className="exercise-meta" aria-label={`${exercise.name} 핵심 정보`}>
        {exercise.category} · {exercise.difficulty} ·{" "}
        {exercise.regions.slice(0, 3).join("·")} ·{" "}
        {exercise.equipment === "없음" ? "장비 없음" : exercise.equipment}
      </p>
      {last ? (
        <p className="exercise-last">
          지난번 <b>{doseText(last)}</b> · {relativeDay(last.date, today)}
        </p>
      ) : (
        <p className="exercise-description">{exercise.description}</p>
      )}
      {expanded && (
        <div id={detailId} className="exercise-detail">
          {last && (
            <p className="exercise-description">{exercise.description}</p>
          )}
          <p className="english-name">
            {exercise.englishName} · {exercise.minutes}
          </p>
          <p className="small-label">기대 효과</p>
          <div className="benefit-row">
            {exercise.benefits.map(benefit => (
              <span key={benefit}>{benefit}</span>
            ))}
          </div>
          <div className="exercise-detail-columns">
            <div className="exercise-detail-figure">
              <TextExerciseGuide
                guide={textGuide}
                exerciseName={exercise.name}
              />
              {visual && (
                <section
                  className="visual-guide-block"
                  aria-label={`${exercise.name} 단계형 자세 안내`}
                >
                  <div className="visual-guide-note">
                    <span>01 · 02 · 03</span>
                    <p>
                      그림의 순서대로 짧게 리허설한 뒤,{" "}
                      <strong>통증·불안정·호흡 흐트러짐</strong>이 있으면 아래의
                      쉬운 변형으로 조절하세요.
                    </p>
                  </div>
                  <MovementVisualGuide
                    title={visual.title}
                    frames={visual.frames}
                  />
                </section>
              )}
            </div>
            <div className="exercise-detail-text">
              <p className="small-label">시작 자세</p>
              <ol>
                {detail.setup.map((step, stepIndex) => (
                  <li key={step}>
                    <b>{stepIndex + 1}.</b>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="small-label">자세 단서</p>
              <ol>
                {exercise.cues.map((cue, cueIndex) => (
                  <li key={cue}>
                    <b>{cueIndex + 1}.</b>
                    {cue}
                  </li>
                ))}
              </ol>
              <div className="detail-grid">
                <div>
                  <p className="small-label">쉬운 변형</p>
                  <ul>
                    {detail.regressions.map(item => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="small-label">다음 단계</p>
                  <ul>
                    {detail.progressions.map(item => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <p className="small-label">자주 하는 실수</p>
              <ul className="detail-errors">
                {detail.commonMistakes.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <button className="detail-alt" onClick={onAlt}>
                같은 종류의 쉬운 운동 <ArrowRight size={14} />
              </button>
              <p className="exercise-finish">
                <b>마무리</b>
                {detail.finish}
              </p>
              <p className="exercise-warning">{exercise.warning}</p>
              <section
                className="evidence-scope"
                aria-label={`${exercise.name} 근거 적용 범위`}
              >
                <p className="small-label">근거 적용 범위</p>
                <p>{evidence.sourceLabel}</p>
                <p>{evidence.guidanceLabel}</p>
                <small>{evidence.limit}</small>
              </section>
              <a href={exercise.reference.url} target="_blank" rel="noreferrer">
                {exercise.reference.label} <ArrowRight size={13} />
              </a>
            </div>
          </div>
        </div>
      )}
      <div className="exercise-card-foot">
        <button
          type="button"
          className="card-expand"
          aria-expanded={expanded}
          aria-controls={detailId}
          onClick={() => {
            const nextExpanded = !expanded;
            setExpanded(nextExpanded);
            if (nextExpanded) onViewed();
          }}
        >
          {expanded ? "간단히 보기" : "자세·근거 보기"}
          <ChevronRight
            size={15}
            className={expanded ? "rotate-icon" : ""}
            aria-hidden="true"
          />
        </button>
        <button
          type="button"
          className="card-log"
          aria-label={`${exercise.name} 기록하기`}
          onClick={onLog}
        >
          기록
        </button>
      </div>
    </article>
  );
}

function TextExerciseGuide({
  guide,
  exerciseName,
}: {
  guide: ExerciseTextGuide;
  exerciseName: string;
}) {
  const ascii = getAsciiMovementDiagram(exerciseName, guide);
  const presentation = getAsciiDiagramPresentation(guide);
  const { showAxis, onOpenRom } = useContext(AsciiInteractionContext);
  return (
    <section
      className="text-exercise-guide"
      aria-label={`${exerciseName} 사진 없는 자세 안내`}
    >
      <div className="text-guide-head">
        <h4>동작 순서</h4>
        {ascii && <p>{ascii.description}</p>}
      </div>
      {ascii && (
        <section
          className={`ascii-movement-diagram theme-${presentation.categoryTheme} region-${presentation.regionTheme}`}
          aria-label={`${exerciseName} ASCII 동작 도식`}
        >
          {/* 그림이 먼저, 범례는 그 아래 설명으로. */}
          <div className="ascii-stages">
            {ascii.stages.map((stage, index) => (
              <article key={stage.label}>
                <span>
                  {index + 1}. {stage.label}
                </span>
                {/*
                  stage.cue 는 setup[0] 과 cues[0..1] 을 그대로 다시 쓴 문장이라
                  바로 아래 SETUP·FORM CUES 목록과 겹친다. 같은 문장을 몇 줄 사이에
                  두 번 읽게 되므로 화면에서는 빼고, 도식만으로는 뜻이 통하지 않는
                  스크린 리더에는 aria-label 로 그대로 전한다.
                */}
                <pre aria-label={`${stage.label} ASCII 도식: ${stage.cue}`}>
                  {stage.art}
                </pre>
                <i aria-hidden="true">{presentation.stageArrows[index]}</i>
              </article>
            ))}
          </div>
          <div className="ascii-legend">
            <p className="small-label">동작 도식</p>
            <div>
              <span>{presentation.categoryLabel}</span>
              <span>{presentation.regionLabel}</span>
            </div>
            <p>
              <b>화살표</b> {presentation.motionLabel}
            </p>
          </div>
          <div
            className="ascii-axis-rom"
            aria-label={`중심축 ${presentation.jointFocus}, 가동 범위 ${presentation.rom}`}
          >
            {showAxis && (
              <>
                <div className="axis-points" aria-hidden="true">
                  <i />
                  <b />
                  <i />
                </div>
                <p>
                  <b>중심축</b> {presentation.jointFocus}
                </p>
              </>
            )}
            <button
              className={`rom-badge rom-${presentation.rom}`}
              onClick={() => onOpenRom(exerciseName, presentation)}
              aria-haspopup="dialog"
            >
              가동 범위 · {presentation.rom}
            </button>
            <small>{presentation.romDescription}</small>
          </div>
        </section>
      )}
      {/*
        guide.sequence 는 [setup[0], cues[0..1], finish] 를 다시 묶은 것이라
        바로 위 ASCII 도식(같은 문자열을 stage.cue 로 쓴다)과 아래 SETUP·FORM CUES·마무리에
        모두 그대로 나온다. 같은 문장을 한 카드에서 서너 번 읽게 되므로 여기서는 생략한다.
      */}
      <div className="text-guide-facts">
        <article>
          <span>주로 쓰는 근육</span>
          <p>{guide.primaryMuscles.join(" · ")}</p>
        </article>
        <article>
          <span>함께 쓰는 근육</span>
          <p>{guide.supportingMuscles.join(" · ")}</p>
        </article>
        <article>
          <span>호흡</span>
          <p>{guide.breathing.replace("↔ ", "")}</p>
        </article>
        <article>
          <span>어렵다면</span>
          <p>{guide.adjustment.replace("↓ ", "")}</p>
        </article>
      </div>
      {/* guide.stop 은 카드 맨 아래 주의 문장(exercise.warning)과 같은 글이라 여기서는 뺀다. */}
    </section>
  );
}
