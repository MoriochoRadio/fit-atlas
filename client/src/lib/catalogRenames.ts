/**
 * 이름을 바로잡은 종목의 옛 이름 → 새 이름.
 * 운동 기록은 종목을 id 가 아니라 이름으로 저장하므로, 이름을 바꾸면 이미 남긴 기록이
 * 카탈로그와 끊긴다(부위 분석·개인 최고 기록에서 빠짐). 기록을 읽을 때 새 이름으로 옮긴다.
 */
export const renamedExerciseNames: ReadonlyMap<string, string> = new Map([
  // "Cable Low Row"를 소리대로 옮겨 "로우"가 겹쳤다.
  ["케이블 로우 로우", "낮은 케이블 로우"],
]);
