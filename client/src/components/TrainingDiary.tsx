import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { summarizeLogs, doseText } from "@/lib/workoutBoard";
import type { TrainingLog } from "@/lib/trainingMetrics";

const pageDays = 5;

function monthLabel(month: string) {
  const [year, value] = month.split("-");
  return `${year}년 ${Number(value)}월`;
}

function shiftMonth(month: string, by: number) {
  const [year, value] = month.split("-").map(Number);
  return new Date(Date.UTC(year, value - 1 + by, 1)).toISOString().slice(0, 7);
}

/** 월요일부터 시작하는 달력 칸. 1일 앞의 빈칸은 null. */
function monthCells(month: string) {
  const [year, value] = month.split("-").map(Number);
  const lead = (new Date(Date.UTC(year, value - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, value, 0)).getUTCDate();
  return [
    ...Array.from({ length: lead }, () => null),
    ...Array.from(
      { length: days },
      (_, index) => `${month}-${String(index + 1).padStart(2, "0")}`
    ),
  ];
}

function dayLabel(date: string) {
  const [, month, day] = date.split("-");
  const weekday = new Intl.DateTimeFormat("ko-KR", { weekday: "short" }).format(
    new Date(`${date}T12:00:00`)
  );
  return `${Number(month)}월 ${Number(day)}일 (${weekday})`;
}

/**
 * 달력과 지난 기록. 날짜를 누르면 그날 기록만 남고, 기록을 누르면 고치는 창이 열린다.
 * 예전에는 최근 5일만 보였고 잘못 적은 기록을 고칠 길이 없었다.
 */
export function TrainingDiary({
  logs,
  today,
  onEdit,
}: {
  logs: TrainingLog[];
  today: string;
  onEdit: (log: TrainingLog) => void;
}) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [visibleDays, setVisibleDays] = useState(pageDays);
  const byDate = useMemo(() => {
    const map = new Map<string, TrainingLog[]>();
    for (const log of logs)
      map.set(log.date, [log, ...(map.get(log.date) ?? [])]);
    return new Map(
      Array.from(map).sort(([left], [right]) => right.localeCompare(left))
    );
  }, [logs]);
  const dates = Array.from(byDate.keys());
  const firstMonth = dates[dates.length - 1]?.slice(0, 7) ?? month;
  const lastMonth =
    dates[0] && dates[0].slice(0, 7) > today.slice(0, 7)
      ? dates[0].slice(0, 7)
      : today.slice(0, 7);
  const monthDays = dates.filter(date => date.startsWith(month)).length;
  // 고른 날의 기록을 다 지우면 선택도 풀린 것으로 본다.
  const day = selectedDay && byDate.has(selectedDay) ? selectedDay : null;
  const shown = day ? [day] : dates.slice(0, visibleDays);

  const moveMonth = (by: number) => {
    setMonth(current => shiftMonth(current, by));
    setSelectedDay(null);
  };

  return (
    <section className="diary" aria-label="날짜별 운동 기록">
      <div className="diary-calendar">
        <div className="diary-month">
          <button
            type="button"
            aria-label="이전 달"
            disabled={month <= firstMonth}
            onClick={() => moveMonth(-1)}
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <h3 aria-live="polite">
            {monthLabel(month)} <small>{monthDays}일 운동</small>
          </h3>
          <button
            type="button"
            aria-label="다음 달"
            disabled={month >= lastMonth}
            onClick={() => moveMonth(1)}
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="diary-weekdays" aria-hidden="true">
          {["월", "화", "수", "목", "금", "토", "일"].map(name => (
            <span key={name}>{name}</span>
          ))}
        </div>
        <div className="diary-grid">
          {monthCells(month).map((date, index) => {
            if (!date) return <span key={`blank-${index}`} />;
            const count = byDate.get(date)?.length ?? 0;
            const number = Number(date.slice(8));
            const className = [
              date === today ? "is-today" : "",
              date > today ? "is-future" : "",
              count ? "has-log" : "",
              date === day ? "is-selected" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return count ? (
              <button
                key={date}
                type="button"
                className={className}
                aria-pressed={date === day}
                aria-label={`${dayLabel(date)} 기록 ${count}개`}
                onClick={() =>
                  setSelectedDay(current => (current === date ? null : date))
                }
              >
                {number}
              </button>
            ) : (
              <span key={date} className={className}>
                {number}
              </span>
            );
          })}
        </div>
      </div>
      <div className="diary-list">
        {day && (
          <button
            type="button"
            className="text-button"
            onClick={() => setSelectedDay(null)}
          >
            모든 날짜 보기
          </button>
        )}
        <ol>
          {shown.map(date => {
            const entries = byDate.get(date) ?? [];
            const total = summarizeLogs(entries);
            return (
              <li key={date}>
                <p className="diary-date">
                  <b>{dayLabel(date)}</b>
                  <span>
                    {total.exercises}종목 · {total.minutes}분
                  </span>
                </p>
                <ul className="row-list">
                  {entries.map(log => (
                    <li key={log.id}>
                      <button
                        type="button"
                        aria-label={`${dayLabel(date)} ${log.exercise} ${doseText(log)} 고치기`}
                        onClick={() => onEdit(log)}
                      >
                        <span>{log.exercise}</span>
                        <b>{doseText(log)}</b>
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
        {!day && dates.length > visibleDays && (
          <button
            type="button"
            className="outline-button"
            onClick={() => setVisibleDays(count => count + pageDays)}
          >
            지난 기록 더 보기
          </button>
        )}
      </div>
    </section>
  );
}
