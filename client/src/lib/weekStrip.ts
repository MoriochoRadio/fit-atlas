import { toLocalDateKey } from "./localDate";
import type { TrainingLog } from "./trainingMetrics";
import { getWeekStart, type WeeklyPlan } from "./weeklyPlan";

export type WeekStripDay = {
  /** YYYY-MM-DD */
  date: string;
  weekday: string;
  dayOfMonth: number;
  /** 그날 남긴 운동 기록 수 */
  logged: number;
  /** 그날 계획해 둔 세션 수 */
  planned: number;
  isToday: boolean;
  isFuture: boolean;
};

export type WeekStrip = {
  days: WeekStripDay[];
  /** 기록이 하나라도 있는 날 수 */
  activeDays: number;
  /** 이번 주 기록 수 */
  entries: number;
  /** 이번 주 기록한 운동 시간(분) */
  minutes: number;
};

const weekdays = ["월", "화", "수", "목", "금", "토", "일"];

/**
 * 홈 맨 위의 주간 띠. 월요일부터 일요일까지 하루 한 칸으로,
 * 실제로 기록을 남긴 날과 계획만 있는 날을 구분해 보여 준다.
 */
export function getWeekStrip(
  logs: TrainingLog[],
  plan: Pick<WeeklyPlan, "sessions">,
  referenceDate = new Date()
): WeekStrip {
  const today = toLocalDateKey(referenceDate);
  const start = new Date(`${getWeekStart(referenceDate)}T12:00:00`);
  const days = weekdays.map((weekday, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    const date = toLocalDateKey(day);
    return {
      date,
      weekday,
      dayOfMonth: day.getDate(),
      logged: logs.filter(log => log.date === date).length,
      planned: plan.sessions.filter(session => session.weekday === weekday)
        .length,
      isToday: date === today,
      isFuture: date > today,
    };
  });
  const first = days[0].date;
  const last = days[6].date;
  const weekLogs = logs.filter(log => log.date >= first && log.date <= last);
  return {
    days,
    activeDays: days.filter(day => day.logged > 0).length,
    entries: weekLogs.length,
    minutes: weekLogs.reduce((sum, log) => sum + (log.minutes || 0), 0),
  };
}

/** 125 → "2시간 5분", 60 → "1시간", 45 → "45분" */
export function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  if (!hours) return `${rest}분`;
  return rest ? `${hours}시간 ${rest}분` : `${hours}시간`;
}
