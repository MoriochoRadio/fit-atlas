import type { Exercise } from "@/lib/catalogTypes";

/** 최근 본 운동·즐겨찾기. 비어 있으면 부르는 쪽에서 아예 그리지 않는다. */
export function SavedExercisePanel({
  title,
  exercises,
  onOpen,
}: {
  title: "최근 본 운동" | "즐겨찾기";
  exercises: Exercise[];
  onOpen: (exercise: Exercise) => void | Promise<void>;
}) {
  return (
    <section
      className="saved-exercise-panel"
      aria-label={`${title} 빠른 재진입`}
    >
      <h3>{title}</h3>
      <ul className="row-list">
        {exercises.map(exercise => (
          <li key={exercise.id}>
            <button
              type="button"
              aria-label={`${exercise.name} 자세·안전 안내 다시 열기`}
              onClick={() => void onOpen(exercise)}
            >
              <b>{exercise.name}</b>
              <span>{exercise.category}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
