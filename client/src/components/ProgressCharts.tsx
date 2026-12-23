import { useId, useState } from "react";
import {
  progressionValue,
  type ExerciseProgression,
} from "@/lib/exerciseProgression";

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
 * 한 종목의 변화 선 그래프. 중량 종목은 그날 중량, 달리기는 거리, 맨몸은 세트×횟수.
 * 선은 SVG(가로세로 비율을 풀어 칸에 맞춤), 점과 글씨는 HTML 로 둬서
 * 화면 폭이 바뀌어도 글자 크기와 점 모양이 그대로다.
 */
export function ExerciseTrendChart({
  progression: item,
}: {
  progression: ExerciseProgression;
}) {
  const [active, setActive] = useState<number | null>(null);
  const labelId = useId();
  const points = item.points.slice(-12);
  const { unit } = item;
  const values = points.map(point => progressionValue(point, item.measure));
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
  const change = Math.round((latest - values[0]) * 100) / 100;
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
                {item.points.length > points.length
                  ? `최근 ${points.length}번 동안 (${shortDate(points[0].date)}부터)`
                  : `첫 기록(${shortDate(points[0].date)})보다`}
              </>
            ) : (
              <>
                {shortDate(points[shown].date)}
                {points[shown].sets > 1 || points[shown].reps > 1
                  ? ` · ${points[shown].reps}회 × ${points[shown].sets}세트`
                  : ` · ${points[shown].minutes}분`}
              </>
            )}
          </p>
        </div>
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
