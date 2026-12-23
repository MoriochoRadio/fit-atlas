import type { BodyRegion, Exercise } from "./catalogTypes";
import type { TrainingLog } from "./trainingMetrics";

export type RegionActivity = {
  region: BodyRegion;
  /** 최근 7일(오늘 포함) 세트 수 */
  sets: number;
  /** 마지막으로 쓴 날. 기록이 없으면 null */
  lastDate: string | null;
};

const regions: BodyRegion[] = [
  "가슴",
  "등",
  "어깨",
  "팔",
  "코어",
  "둔근",
  "하체",
];

function dayBefore(date: string, days: number) {
  const day = new Date(`${date}T12:00:00Z`);
  day.setUTCDate(day.getUTCDate() - days);
  return day.toISOString().slice(0, 10);
}

/**
 * 부위마다 최근 7일에 몇 세트를 했고 마지막이 언제인지. 운동 하나는 앞의 두 부위에만
 * 센다(카탈로그에서 주로 쓰는 부위). 카탈로그에 없는 이름의 기록은 셀 수 없어 뺀다.
 */
export function getRegionActivity(
  logs: TrainingLog[],
  exerciseByName: ReadonlyMap<string, Pick<Exercise, "regions">>,
  today: string
): RegionActivity[] {
  const weekStart = dayBefore(today, 6);
  const activity = new Map<BodyRegion, RegionActivity>(
    regions.map(region => [region, { region, sets: 0, lastDate: null }])
  );
  for (const log of logs) {
    if (log.date > today) continue;
    const exercise = exerciseByName.get(log.exercise);
    for (const region of exercise?.regions.slice(0, 2) ?? []) {
      const item = activity.get(region);
      if (!item) continue;
      if (log.date >= weekStart) item.sets += log.sets;
      if (!item.lastDate || log.date > item.lastDate) item.lastDate = log.date;
    }
  }
  return Array.from(activity.values());
}
