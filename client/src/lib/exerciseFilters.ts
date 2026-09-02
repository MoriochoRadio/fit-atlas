import type { BodyRegion, Exercise } from "./fitnessData";

export type ExerciseFilters = {
  keyword: string;
  category: string;
  focus: string;
  region: string;
  difficulty: string;
  equipment: string;
};

/**
 * 사용자가 흔히 쓰는 표기를 카탈로그 표기로 맞춘다.
 * 카탈로그는 한 가지 표기로 통일돼 있으므로(푸시·스쿼트·벤치·런지) 입력 쪽만 바꾸면 된다.
 * "푸쉬업"으로 검색하면 0건이 나오던 문제가 이 표에서 해결된다.
 */
const SPELLING_VARIANTS: ReadonlyArray<readonly [RegExp, string]> = [
  [/쉬/g, "시"], // 푸쉬업 → 푸시업
  [/스콰트|스쾃|스콰|스쿼시/g, "스쿼트"],
  [/취/g, "치"], // 벤취프레스 → 벤치프레스
  [/런쥐/g, "런지"],
  [/플렁크|플랑크/g, "플랭크"],
  [/데드리프팅/g, "데드리프트"],
  [/덤벨|아령/g, "덤벨"],
  [/바벨|역기/g, "바벨"],
  [/런닝/g, "러닝"],
];

/**
 * 카탈로그는 외래어 종목명과 해부학 용어로 적혀 있는데, 사람들은 일상어로 찾는다.
 * "팔굽혀펴기"·"허벅지"로 검색하면 990개 중 0건이 나오던 문제를 이 표가 메운다.
 * 표기만 다른 말은 위 SPELLING_VARIANTS 에, 아예 다른 낱말은 여기에 둔다.
 */
const EVERYDAY_SYNONYMS: ReadonlyArray<readonly [RegExp, string]> = [
  // 종목을 부르는 일상어
  [/팔굽혀펴기|팔굽혀|엎드려뻗쳐/g, "푸시업"],
  [/윗몸일으키기|윗몸/g, "싯업"],
  [/턱걸이|철봉매달리기/g, "풀업"],
  [/매달리기|매달림/g, "행"],
  [/물구나무|물구나무서기/g, "핸드스탠드"],
  [/제자리뛰기|제자리 뛰기|뜀뛰기/g, "점프"],
  [/계단오르기|계단 오르기|계단운동/g, "스텝업"],
  [/앉았다일어서기|앉았다 일어서기/g, "스쿼트"],
  // 부위를 부르는 일상어 → 카탈로그의 부위 표기
  [/복근|뱃살|배근육/g, "코어"],
  [/허벅지|허벅다리|다리근육/g, "하체"],
  [/종아리|장딴지/g, "카프"],
  [/엉덩이|힙업|골반근육/g, "둔근"],
  [/등근육|넓은등/g, "등"],
  [/팔뚝|이두|삼두근육/g, "팔"],
];

/** 띄어쓰기·하이픈·괄호처럼 사람마다 다르게 쓰는 구분자는 비교에서 제외한다. */
const SEPARATORS = /[\s\-–—_·・.,()[\]{}/\'"`]+/g;

function normalize(value: string): string {
  let text = value.toLowerCase();
  for (const [pattern, replacement] of SPELLING_VARIANTS)
    text = text.replace(pattern, replacement);
  return text.replace(SEPARATORS, "");
}

/**
 * 검색어에만 적용한다. 카탈로그 쪽에 적용하면 "코어"가 "복근"으로 바뀌는 식으로
 * 원문이 흐트러진다. 입력을 카탈로그 표기 쪽으로 옮기는 방향만 쓴다.
 */
function normalizeQuery(value: string): string {
  let text = value.toLowerCase();
  for (const [pattern, replacement] of EVERYDAY_SYNONYMS)
    text = text.replace(pattern, replacement);
  return normalize(text);
}

// 운동 객체는 바뀌지 않으므로 정규화 결과를 캐시해 입력할 때마다 다시 계산하지 않는다.
const searchIndex = new WeakMap<Exercise, string>();

function searchableFor(exercise: Exercise): string {
  const cached = searchIndex.get(exercise);
  if (cached !== undefined) return cached;
  const text = normalize(
    [
      exercise.name,
      exercise.englishName,
      exercise.category,
      exercise.regions.join(" "),
      exercise.focus,
      exercise.equipment,
    ].join(" ")
  );
  searchIndex.set(exercise, text);
  return text;
}

/**
 * 검색어를 낱말로 쪼개 모두 포함하는지 본다.
 * 순서를 바꿔 쳐도("풀다운 랫") 찾을 수 있고, 붙여 써도("랫풀다운") 같은 결과가 나온다.
 */
export function matchesKeyword(exercise: Exercise, keyword: string): boolean {
  const tokens = keyword.split(/\s+/).map(normalizeQuery).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = searchableFor(exercise);
  return tokens.every(token => haystack.includes(token));
}

export function filterExercises(
  exercises: Exercise[],
  filters: ExerciseFilters
) {
  return exercises.filter(exercise => {
    const categoryMatches =
      filters.category === "전체" || exercise.category === filters.category;
    const focusMatches =
      filters.focus === "전체" || exercise.focus === filters.focus;
    const regionMatches =
      filters.region === "전체" ||
      exercise.regions.includes(filters.region as BodyRegion);
    const difficultyMatches =
      filters.difficulty === "전체" ||
      exercise.difficulty === filters.difficulty;
    const equipmentMatches =
      filters.equipment === "전체" ||
      (filters.equipment === "장비 없음"
        ? exercise.equipment === "없음"
        : exercise.equipment !== "없음");
    return (
      categoryMatches &&
      focusMatches &&
      regionMatches &&
      difficultyMatches &&
      equipmentMatches &&
      matchesKeyword(exercise, filters.keyword)
    );
  });
}

export function getCatalogStats(exercises: Exercise[]) {
  return {
    exerciseCount: exercises.length,
    categoryCount: new Set(exercises.map(exercise => exercise.category)).size,
  };
}
