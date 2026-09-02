export type SessionMovement = {
  /** 먼저 보여 줄 한 가지. 후보 중 첫 번째다. */
  primary: string;
  /** 같은 자리에 넣을 수 있는 나머지. 없으면 빈 배열. */
  alternatives: string[];
  /** 세트·시간 같은 수행량. 없을 수 있다. */
  dose?: string;
};

/** " · 2세트"처럼 수행량으로 읽히는 꼬리. "수파인 90·90"의 붙여 쓴 · 와는 다르다. */
const DOSE_PATTERN = /(세트|회|초|분|강도)/;

/**
 * 세션 항목은 "운동A 또는 운동B 또는 … · 2세트" 한 줄로 저장돼 있다.
 * 그대로 보여 주면 한 줄이 500자를 넘어(후보 27개) 무엇을 하라는 건지 읽을 수 없다.
 * 첫 후보와 수행량만 앞에 두고 나머지는 따로 펼쳐 볼 수 있게 쪼갠다.
 */
export function parseSessionMovement(item: string): SessionMovement {
  const segments = item.split(" · ");
  const tail = segments.length > 1 ? segments[segments.length - 1] : undefined;
  const hasDose = tail !== undefined && DOSE_PATTERN.test(tail);
  const body = hasDose ? segments.slice(0, -1).join(" · ") : item;

  const [primary, ...alternatives] = body
    .split(" 또는 ")
    .map(candidate => candidate.trim())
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
