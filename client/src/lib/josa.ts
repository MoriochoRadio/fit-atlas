/**
 * 한국어 조사는 앞말의 받침에 따라 갈린다. 템플릿에 "을"·"으로"를 고정해 두면
 * "바벨 백 스쿼트을", "중량 낮추기으로" 같은 문장이 나온다.
 * (카탈로그 990개 기준으로 "으로" 862건, "을" 568건이 틀린 표기였다.)
 */

type JosaPair = readonly [withFinal: string, withoutFinal: string];

const PAIRS = {
  을: ["을", "를"],
  를: ["을", "를"],
  이: ["이", "가"],
  가: ["이", "가"],
  은: ["은", "는"],
  는: ["은", "는"],
  과: ["과", "와"],
  와: ["과", "와"],
  으로: ["으로", "로"],
  로: ["으로", "로"],
  이나: ["이나", "나"],
  나: ["이나", "나"],
} as const satisfies Record<string, JosaPair>;

export type JosaForm = keyof typeof PAIRS;

/** 숫자를 한국어로 읽었을 때 마지막 음절에 받침이 있는지. 1·3·6·7·8·0 이 받침을 가진다. */
const DIGIT_HAS_FINAL: Record<string, boolean> = {
  "0": true, // 영
  "1": true, // 일
  "2": false, // 이
  "3": true, // 삼
  "4": false, // 사
  "5": false, // 오
  "6": true, // 육
  "7": true, // 칠
  "8": true, // 팔
  "9": false, // 구
};

/** 알파벳을 한국어로 읽었을 때 받침이 있는지. 예: L 은 "엘", M 은 "엠". */
const LETTER_HAS_FINAL: Record<string, boolean> = {
  a: false,
  b: false,
  c: false,
  d: false,
  e: false,
  f: false,
  g: false,
  h: false,
  i: false,
  j: false,
  k: false,
  l: true,
  m: true,
  n: true,
  o: false,
  p: false,
  q: false,
  r: true,
  s: false,
  t: false,
  u: false,
  v: false,
  w: false,
  x: false,
  y: false,
  z: false,
};

/**
 * 단위 약어는 글자 이름이 아니라 읽는 말로 받침이 정해진다.
 * "kg"은 "케이지"가 아니라 "킬로그램"이므로 받침이 있다.
 */
const UNIT_HAS_FINAL: Record<string, boolean> = {
  kg: true, // 킬로그램
  g: false, // 그램
  km: false, // 킬로미터
  m: false, // 미터
  cm: false, // 센티미터
  rpe: false, // 알피이
};

/** 받침이 ㄹ 인지. "으로/로"만 ㄹ 을 받침 없는 쪽으로 취급한다. */
function endsWithRieul(character: string) {
  const code = character.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 === 8;
  return character.toLowerCase() === "l";
}

/**
 * 조사 선택에 쓸 마지막 글자. 괄호·따옴표처럼 소리 없는 꼬리는 건너뛴다.
 * "체스트 푸시(복수 응답)" 은 ")" 가 아니라 "답" 을 기준으로 삼아야 한다.
 */
function pronouncedFinal(word: string) {
  for (let index = word.length - 1; index >= 0; index--) {
    const character = word[index];
    const code = character.charCodeAt(0);
    const isHangul = code >= 0xac00 && code <= 0xd7a3;
    const isDigit = character >= "0" && character <= "9";
    const isLetter = /[a-zA-Z]/.test(character);
    if (isHangul || isDigit || isLetter) return character;
  }
  return null;
}

/** 앞말이 받침으로 끝나는지. 판단할 글자가 없으면 null. */
export function hasFinalConsonant(word: string): boolean | null {
  const unit = word
    .trim()
    .match(/([a-zA-Z]+)$/)?.[1]
    ?.toLowerCase();
  if (unit && unit in UNIT_HAS_FINAL) return UNIT_HAS_FINAL[unit];
  const character = pronouncedFinal(word);
  if (character === null) return null;
  const code = character.charCodeAt(0);
  if (code >= 0xac00 && code <= 0xd7a3) return (code - 0xac00) % 28 !== 0;
  if (character >= "0" && character <= "9") return DIGIT_HAS_FINAL[character];
  return LETTER_HAS_FINAL[character.toLowerCase()] ?? false;
}

/**
 * 앞말에 맞는 조사만 돌려준다. 붙인 문자열이 필요하면 withJosa 를 쓴다.
 * 판단할 글자가 없으면 받침이 있는 쪽을 쓴다(한국어에서 더 무난하다).
 */
export function josa(word: string, form: JosaForm): string {
  const [withFinal, withoutFinal] = PAIRS[form];
  const final = hasFinalConsonant(word);
  if (final === null) return withFinal;
  // "으로/로"는 ㄹ 받침을 받침 없는 것처럼 다룬다. 예: 스미스 머신 RDL 로
  if (
    (form === "으로" || form === "로") &&
    endsWithRieul(pronouncedFinal(word)!)
  )
    return withoutFinal;
  return final ? withFinal : withoutFinal;
}

/** 앞말과 조사를 붙인 문자열. `${withJosa(name, "을")} 추가했습니다` 형태로 쓴다. */
export function withJosa(word: string, form: JosaForm): string {
  return `${word}${josa(word, form)}`;
}
