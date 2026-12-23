export type SessionMovement = {
  /** 먼저 보여 줄 한 가지. 후보 중 첫 번째다. */
  primary: string;
  /** 같은 자리에 넣을 수 있는 나머지. 없으면 빈 배열. */
  alternatives: string[];
  /** 세트·시간 같은 수행량. 없을 수 있다. */
  dose?: string;
};

/**
 * 후보 이름 끝의 " 이지"는 강도 꼬리표이지 종목 이름이 아니다. 카탈로그에는 꼬리표 없는
 * 이름만 있어서, 그대로 보여 주면 "서포티드 코사크 스쿼트 이지"로 찾아도 나오지 않고
 * 그 이름으로 남긴 기록도 부위 분석과 이어지지 않는다.
 */
const INTENSITY_SUFFIX = / 이지$/;

/**
 * 컨디션이 낮은 날 sessionBuilder 가 모든 항목 끝에 붙이는 말. 세션 머리에 같은 안내가
 * 이미 있고, 남겨 두면 그 앞의 "2세트"를 수행량으로 읽지 못한다.
 */
const LIGHTER_NOTE = / · 평소보다 가볍게$/;

/** 여러 후보 중 처음 보는 사람도 알 만한 종목. 앞에 있을수록 먼저 고른다. */
const FAMILIAR_MOVEMENTS = [
  "레그 프레스",
  "머신 인클라인 체스트 프레스",
  "체스트 서포티드 덤벨 로우",
  "케이블 스트레이트 암 풀다운",
  "낮은 케이블 로우",
  "케틀벨 데드리프트",
  "맨몸 굿모닝",
  "내로우 인클라인 푸시업",
  "저항 밴드 풀어파트",
  "체어 싯 투 스탠드 포즈",
  "지지 레터럴 런지",
  "일립티컬",
  "빠른 걷기",
];

/** " · 2세트"처럼 수행량으로 읽히는 꼬리. "수파인 90·90"의 붙여 쓴 · 와는 다르다. */
const DOSE_PATTERN = /(세트|회|초|분|강도)/;

/**
 * 세션 항목은 "운동A 또는 운동B 또는 … · 2세트" 한 줄로 저장돼 있다.
 * 그대로 보여 주면 한 줄이 500자를 넘어(후보 27개) 무엇을 하라는 건지 읽을 수 없다.
 * 첫 후보와 수행량만 앞에 두고 나머지는 따로 펼쳐 볼 수 있게 쪼갠다.
 */
export function parseSessionMovement(rawItem: string): SessionMovement {
  const item = rawItem.replace(LIGHTER_NOTE, "");
  const segments = item.split(" · ");
  const tail = segments.length > 1 ? segments[segments.length - 1] : undefined;
  const hasDose = tail !== undefined && DOSE_PATTERN.test(tail);
  const body = hasDose ? segments.slice(0, -1).join(" · ") : item;

  const [primary, ...alternatives] = body
    .split(" 또는 ")
    .map(candidate => candidate.trim().replace(INTENSITY_SUFFIX, ""))
    .filter(Boolean);

  return {
    primary: primary ?? item,
    alternatives,
    ...(hasDose ? { dose: tail } : {}),
  };
}

export function parseSessionMovements(items: string[]): SessionMovement[] {
  return items.map(parseSessionMovement);
}

/**
 * 후보가 여럿이면 내가 기록해 본 종목을, 없으면 널리 알려진 종목을 앞에 세운다.
 * 나머지는 버리지 않고 대체 운동에 그대로 남긴다. 한 세션에 같은 종목을 두 번 세우지 않는다.
 */
export function personalizeMovements(
  movements: SessionMovement[],
  loggedExercises: string[]
): SessionMovement[] {
  const used = new Set<string>();
  return movements.map(movement => {
    const candidates = [movement.primary, ...movement.alternatives];
    const pick =
      [...loggedExercises, ...FAMILIAR_MOVEMENTS].find(
        name => candidates.includes(name) && !used.has(name)
      ) ?? movement.primary;
    used.add(pick);
    return {
      ...movement,
      primary: pick,
      alternatives: candidates.filter(name => name !== pick),
    };
  });
}

/**
 * 순서를 고치는 창에 채울 글. 후보 스무 개가 "또는"으로 이어진 저장값 대신
 * 화면에 보이는 대로 한 줄에 한 종목만 둔다.
 */
export function toEditableLines(items: string[], loggedExercises: string[]) {
  return personalizeMovements(
    parseSessionMovements(items),
    loggedExercises
  ).map(({ primary, dose }) => (dose ? `${primary} · ${dose}` : primary));
}

/** 손대지 않은 줄은 원래 값으로 되돌려 "다른 운동으로 바꾸기" 후보를 잃지 않는다. */
export function fromEditableLines(
  lines: string[],
  items: string[],
  loggedExercises: string[]
) {
  const original = new Map(
    toEditableLines(items, loggedExercises).map((line, index) => [
      line,
      items[index],
    ])
  );
  return lines.map(line => original.get(line) ?? line);
}
