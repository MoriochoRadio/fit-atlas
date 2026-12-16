import { useId, useMemo, useState } from "react";
import type { ExerciseProgression } from "@/lib/exerciseProgression";
import { toLocalDateKey } from "@/lib/localDate";
import type { TrainingLog } from "@/lib/trainingMetrics";
import { getDistanceKm } from "@/lib/trainingMetrics";

/** 한 기록의 분량을 한 줄로: 거리 기록은 km, 세트 구조가 없으면 시간, 그 밖엔 세트×횟수·중량 */
export function formatLogDose(log: TrainingLog) {
  const distance = getDistanceKm(log);
  if (distance) return `${Math.round(distance * 10) / 10}km · ${log.minutes}분`;
  if (!log.load && log.sets <= 1 && log.reps <= 1) return `${log.minutes}분`;
  return `${log.sets}×${log.reps}${log.load ? ` · ${log.load}kg` : ""}`;
}

/** 축 눈금: 0을 꼭 넣지 않고 값 범위 둘레에서 보기 좋은 세 칸을 고른다. */
function niceTicks(min: number, max: number, count = 3) {
  if (min === max) {
    const pad = Math.max(1, Math.abs(max) * 0.1);
    min -= pad;
    max += pad;
  }
  const raw = (max - min) / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step =
    [1, 2, 2.5, 5, 10].map(m => m * magnitude).find(s => s >= raw) ??
    10 * magnitude;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let value = start; value <= end + step / 2; value += step)
    ticks.push(Math.round(value * 100) / 100);
  return ticks;
}

function shortDate(date: string) {
  const [, month, day] = date.split("-");
  return `${Number(month)}.${Number(day)}`;
}

/**
 * 종목별 변화 선 그래프. 중량 종목은 그날 중량, 맨몸 종목은 세트×횟수.
 * 선은 SVG(가로세로 비율을 풀어 칸에 맞춤), 점과 글씨는 HTML 로 둬서
 * 화면 폭이 바뀌어도 글자 크기와 점 모양이 그대로다.
 */
export function ExerciseTrendChart({
  progressions,
}: {
  progressions: ExerciseProgression[];
}) {
  const [selected, setSelected] = useState(0);
  const [active, setActive] = useState<number | null>(null);
  const labelId = useId();
  const item = progressions[Math.min(selected, progressions.length - 1)];
  const points = item.points.slice(-12);
  const unit = item.measure === "load" ? "kg" : "회";
  const values = points.map(point =>
    item.measure === "load" ? point.load : point.sets * point.reps
  );
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  const x = (index: number) =>
    points.length === 1 ? 50 : (index / (points.length - 1)) * 100;
  const y = (value: number) => 100 - ((value - low) / (high - low || 1)) * 100;
  const path = values
    .map((value, index) => `${index ? "L" : "M"}${x(index)},${y(value)}`)
    .join(" ");
  const area = `${path} L${x(values.length - 1)},100 L${x(0)},100 Z`;
  const latest = values[values.length - 1];
  const change = latest - values[0];
  const shown = active ?? values.length - 1;

  return (
    <div className="trend-chart">
      <div className="trend-chart-head">
        <div>
          <p id={labelId} className="trend-chart-label">
            {item.exercise} · {item.measureLabel}
          </p>
          <p className="trend-chart-value">
            {values[shown].toLocaleString()}
            <small>{unit}</small>
          </p>
          <p className="trend-chart-change">
            {active === null ? (
              <>
                <b className={change > 0 ? "is-up" : ""}>
                  {change > 0 ? "+" : ""}
                  {change.toLocaleString()}
                  {unit}
                </b>{" "}
                첫 기록({shortDate(points[0].date)}) 대비 · {item.sessions}회
                기록
              </>
            ) : (
              <>
                {points[shown].date} · {points[shown].sets}세트 ×{" "}
                {points[shown].reps}회
              </>
            )}
          </p>
        </div>
        {progressions.length > 1 && (
          <label className="trend-chart-select">
            <span className="sr-only">종목 고르기</span>
            <select
              value={selected}
              onChange={event => {
                setSelected(Number(event.target.value));
                setActive(null);
              }}
            >
              {progressions.map((progression, index) => (
                <option key={progression.exercise} value={index}>
                  {progression.exercise}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      <div className="trend-chart-plot" aria-labelledby={labelId}>
        <div className="trend-chart-grid" aria-hidden="true">
          {[...ticks].reverse().map(tick => (
            <span key={tick} style={{ top: `${y(tick)}%` }}>
              <i>{tick.toLocaleString()}</i>
            </span>
          ))}
        </div>
        <svg
          className="trend-chart-svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path className="trend-chart-area" d={area} />
          <path
            className="trend-chart-line"
            d={path}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <ol className="trend-chart-points">
          {points.map((point, index) => (
            <li
              key={`${point.date}-${index}`}
              style={{ left: `${x(index)}%`, top: `${y(values[index])}%` }}
            >
              <button
                type="button"
                className={index === shown ? "is-active" : ""}
                aria-label={`${point.date} ${values[index]}${unit}`}
                onMouseEnter={() => setActive(index)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(index)}
                onBlur={() => setActive(null)}
                onClick={() => setActive(index)}
              />
            </li>
          ))}
        </ol>
      </div>
      <div className="trend-chart-axis" aria-hidden="true">
        <span>{shortDate(points[0].date)}</span>
        {points.length > 2 && (
          <span>
            {shortDate(points[Math.floor((points.length - 1) / 2)].date)}
          </span>
        )}
        <span>{shortDate(points[points.length - 1].date)}</span>
      </div>
    </div>
  );
}

/** 세로 막대. 마지막 막대(오늘·이번 주)만 강조색, 나머지는 옅은 강조색. */
export function ColumnChart({
  label,
  data,
  unit,
  format = value => value.toLocaleString(),
}: {
  label: string;
  data: { key: string; label: string; value: number; detail?: string }[];
  unit: string;
  format?: (value: number) => string;
}) {
  const max = Math.max(...data.map(item => item.value), 1);
  const ticks = niceTicks(0, max, 2).filter(tick => tick >= 0);
  const top = ticks[ticks.length - 1] || 1;
  return (
    <div className="column-chart" role="img" aria-label={label}>
      <div className="column-chart-plot">
        <div className="column-chart-grid" aria-hidden="true">
          {[...ticks].reverse().map(tick => (
            <span key={tick} style={{ bottom: `${(tick / top) * 100}%` }}>
              <i>{format(tick)}</i>
            </span>
          ))}
        </div>
        <div className="column-chart-bars">
          {data.map((item, index) => (
            <div
              key={item.key}
              className={`column-chart-bar${index === data.length - 1 ? " is-current" : ""}${item.value ? "" : " is-empty"}`}
              title={`${item.label}: ${item.value.toLocaleString()}${unit}${item.detail ? ` · ${item.detail}` : ""}`}
            >
              <i style={{ height: `${(item.value / top) * 100}%` }} />
            </div>
          ))}
        </div>
      </div>
      <div className="column-chart-labels" aria-hidden="true">
        {data.map(item => (
          <span key={item.key}>{item.label}</span>
        ))}
      </div>
    </div>
  );
}

/** 최근 5주 달력. 운동한 날만 강조색으로 칠한다(기록 수가 많을수록 진하게). */
export function ActivityCalendar({ logs }: { logs: TrainingLog[] }) {
  const days = useMemo(() => {
    const counts = new Map<string, number>();
    for (const log of logs)
      counts.set(log.date, (counts.get(log.date) ?? 0) + 1);
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    // 월요일 시작, 이번 주를 포함해 5주
    const mondayOffset = (today.getDay() + 6) % 7;
    const start = new Date(today);
    start.setDate(today.getDate() - mondayOffset - 28);
    return Array.from({ length: 35 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      const key = toLocalDateKey(date);
      return {
        key,
        day: date.getDate(),
        count: counts.get(key) ?? 0,
        future: date > today,
        today: key === toLocalDateKey(today),
      };
    });
  }, [logs]);
  const activeDays = days.filter(day => day.count > 0).length;
  return (
    <div className="activity-calendar">
      <div className="activity-calendar-head">
        <span>최근 5주</span>
        <b>{activeDays}일 운동</b>
      </div>
      <div className="activity-calendar-week" aria-hidden="true">
        {["월", "화", "수", "목", "금", "토", "일"].map(day => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <ol className="activity-calendar-grid">
        {days.map(day => (
          <li
            key={day.key}
            className={[
              day.count ? `has-${Math.min(day.count, 3)}` : "",
              day.future ? "is-future" : "",
              day.today ? "is-today" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            aria-label={`${day.key} ${day.count ? `${day.count}개 기록` : "기록 없음"}`}
          >
            {day.day}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** 날짜별로 묶은 기록. 운동 앱의 "기록" 탭처럼 날짜 머리 아래 종목 줄. */
export function LogHistory({
  logs,
  limitDays = 5,
}: {
  logs: TrainingLog[];
  limitDays?: number;
}) {
  const groups = useMemo(() => {
    const byDate = new Map<string, TrainingLog[]>();
    for (const log of [...logs].sort((a, b) => b.date.localeCompare(a.date))) {
      const list = byDate.get(log.date) ?? [];
      list.push(log);
      byDate.set(log.date, list);
    }
    return Array.from(byDate.entries()).slice(0, limitDays);
  }, [logs, limitDays]);
  return (
    <ol className="log-history">
      {groups.map(([date, entries]) => {
        const minutes = entries.reduce((sum, log) => sum + log.minutes, 0);
        const weekday = new Intl.DateTimeFormat("ko-KR", {
          weekday: "short",
        }).format(new Date(`${date}T12:00:00`));
        return (
          <li key={date}>
            <div className="log-history-date">
              <b>
                {shortDate(date)} ({weekday})
              </b>
              <span>
                {entries.length}종목 · {minutes}분
              </span>
            </div>
            <ul>
              {entries.map(log => {
                return (
                  <li key={log.id}>
                    <span>{log.exercise}</span>
                    <b>{formatLogDose(log)}</b>
                    <small>RPE {log.intensity}</small>
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}
