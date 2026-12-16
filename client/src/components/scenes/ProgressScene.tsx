import type React from "react";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Dumbbell,
  Plus,
  Sparkles,
  Timer,
} from "lucide-react";
import {
  ActivityCalendar,
  ColumnChart,
  ExerciseTrendChart,
  LogHistory,
} from "@/components/ProgressCharts";
import { Metric, SectionTitle } from "@/components/SectionPrimitives";
import { RomStatusDashboard } from "@/components/RomStatusDashboard";
import type {
  getCalendarDays,
  getFourWeekTrends,
  getPersonalRecords,
  getWeeklyVolume,
  TrainingLog,
} from "@/lib/trainingMetrics";
import type { getInsightSummary } from "@/lib/trainingInsights";
import type { ExerciseProgression } from "@/lib/exerciseProgression";
import type {
  getCurrentWeekRomStatus,
  getFourWeekRomStatus,
} from "@/lib/romStatusHistory";

type ProgressSceneProps = {
  logs: TrainingLog[];
  totalVolume: number;
  totalMinutes: number;
  insights: ReturnType<typeof getInsightSummary>;
  progressions: ExerciseProgression[];
  weeklyVolume: ReturnType<typeof getWeeklyVolume>;
  maxWeeklyWork: number;
  totalReps: number;
  workMeasure: "load" | "reps";
  fourWeekTrends: ReturnType<typeof getFourWeekTrends>;
  maxFourWeekLoad: number;
  calendarDays: ReturnType<typeof getCalendarDays>;
  pr: ReturnType<typeof getPersonalRecords>;
  weekRomStatus: ReturnType<typeof getCurrentWeekRomStatus>;
  fourWeekRomStatus: ReturnType<typeof getFourWeekRomStatus>;
  romDashboardRef: React.RefObject<HTMLElement | null>;
  romDashboardExporting: boolean;
  onExportRomDashboard: () => void;
  routineCompletion: { completed: number; total: number };
  dashboardExportMeta: { period: string; note: string };
  onChangeDashboardMeta: (key: "period" | "note", value: string) => void;
  onOpenLog: () => void;
};

export function ProgressScene({
  logs,
  totalVolume,
  totalMinutes,
  insights,
  progressions,
  weeklyVolume,
  totalReps,
  workMeasure,
  fourWeekTrends,
  pr,
  weekRomStatus,
  fourWeekRomStatus,
  romDashboardRef,
  romDashboardExporting,
  onExportRomDashboard,
  routineCompletion,
  dashboardExportMeta,
  onChangeDashboardMeta,
  onOpenLog,
}: ProgressSceneProps) {
  return (
    <section
      id="scene-progress"
      className="scene-view scene-view-progress"
      tabIndex={-1}
    >
      <section id="progress" className="progress-section section-pad">
        <SectionTitle
          title="기록 분석"
          description="종목·세트·횟수·중량·시간·강도를 기록하면 종목별 변화와 개인 최고 기록, 주간 운동량을 이 기기 안에서 계산합니다."
          action={
            <button
              className="outline-button progress-add-log"
              onClick={onOpenLog}
            >
              <Plus size={16} /> 새 기록
            </button>
          }
        />
        <div className="metric-row">
          <Metric
            icon={<Dumbbell size={16} />}
            label={workMeasure === "load" ? "누적 볼륨" : "누적 반복"}
            value={
              logs.length
                ? workMeasure === "load"
                  ? `${totalVolume.toLocaleString()} kg`
                  : `${totalReps.toLocaleString()}회`
                : "—"
            }
            caption={logs.length ? "기록된 세트 기준" : "기록을 추가해 시작"}
          />
          <Metric
            icon={<Timer size={16} />}
            label="운동 시간"
            value={logs.length ? `${totalMinutes.toLocaleString()}분` : "—"}
            caption={logs.length ? "누적 기록 기준" : "아직 기록 없음"}
          />
          <Metric
            icon={<Activity size={16} />}
            label="세션 수"
            value={`${logs.length}`}
            caption="기록된 운동"
          />
          <Metric
            icon={<CalendarDays size={16} />}
            label="이번 주"
            value={`${insights.load.sessions}`}
            caption="최근 7일 기록"
          />
        </div>

        <div className="progress-main">
          {progressions.length > 0 ? (
            <section
              className="exercise-progression-card"
              aria-label="종목별 진척"
            >
              <div className="card-title">
                <h3>종목별 변화</h3>
              </div>
              <ExerciseTrendChart progressions={progressions} />
              <p className="exercise-progression-note">
                두 번 이상 기록한 종목만 표시합니다. 중량을 쓰는 종목은
                중량으로, 맨몸 종목은 총 반복 수로 견줍니다. 숫자를 올리는
                것보다 통증 없는 범위를 유지하는 편이 우선입니다.
              </p>
              <ol className="exercise-progression-list">
                {progressions.map(item => (
                  <li key={item.exercise}>
                    <b>{item.exercise}</b>
                    <span className={`is-${item.direction}`}>
                      {item.measureLabel} {item.direction}
                    </span>
                    <small>{item.summary}</small>
                  </li>
                ))}
              </ol>
            </section>
          ) : (
            <section
              className="exercise-progression-card is-empty"
              aria-label="종목별 진척"
            >
              <div className="card-title">
                <h3>종목별 변화</h3>
              </div>
              <p className="exercise-progression-empty">
                같은 종목을 두 번 이상 기록하면 중량·반복이 어떻게 달라졌는지 선
                그래프로 보여 줍니다.
              </p>
            </section>
          )}
          <div className="pr-card">
            <h3>개인 최고 기록</h3>
            {Object.keys(pr).length ? (
              <div className="pr-list">
                {Object.entries(pr).map(([name, record]) => (
                  <div key={name}>
                    <span>{name}</span>
                    <b>
                      {record.value}
                      {record.measure === "load" ? " kg" : "회"}
                    </b>
                  </div>
                ))}
              </div>
            ) : (
              <div className="pr-empty">
                <span className="pr-orbit">
                  <Sparkles size={18} />
                </span>
                <p>
                  중량 기록을 추가하면 종목마다 최고 기록이 여기에 쌓입니다.
                </p>
              </div>
            )}
            <button className="text-button" onClick={onOpenLog}>
              기록 추가하기 <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <div className="analytics-grid">
          <div className="chart-card">
            <div className="card-title">
              <div>
                <h3>
                  {workMeasure === "load" ? "최근 7일 볼륨" : "최근 7일 반복"}
                </h3>
              </div>
              <span className="card-title-meta">
                {workMeasure === "load" ? "kg" : "회"}
              </span>
            </div>
            {logs.length ? (
              <ColumnChart
                label={
                  workMeasure === "load"
                    ? "최근 7일 운동 볼륨"
                    : "최근 7일 운동 반복 수"
                }
                unit={workMeasure === "load" ? "kg" : "회"}
                format={value =>
                  workMeasure === "load" && value >= 1000
                    ? `${Math.round(value / 100) / 10}k`
                    : value.toLocaleString()
                }
                data={weeklyVolume.map((item, index) => ({
                  key: `${index}-${item.day}`,
                  label: item.day,
                  value: workMeasure === "load" ? item.volume : item.reps,
                }))}
              />
            ) : (
              <div className="chart-empty">
                <p>
                  <strong>첫 기록 하나면 충분합니다.</strong>
                  <br />
                  종목·시간·강도만 남겨도 다음 세션의 기준이 생깁니다.
                </p>
                <div
                  className="first-record-route"
                  aria-label="첫 기록 다음 흐름"
                >
                  <span>운동·시간·RPE 입력</span>
                  <ChevronRight size={14} aria-hidden="true" />
                  <span>주간 흐름에 첫 신호 표시</span>
                </div>
                <button className="empty-state-action" onClick={onOpenLog}>
                  첫 기록 남기기 <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>
          <div className="four-week-card">
            <div className="card-title">
              <div>
                <h3>시간·거리·부하의 흐름</h3>
              </div>
              <span className="card-title-meta">분</span>
            </div>
            <ColumnChart
              label="최근 4주 운동 시간 추세"
              unit="분"
              data={fourWeekTrends.map(item => ({
                key: item.label,
                label: item.label,
                value: item.minutes,
                detail: `${item.distanceKm ? `${item.distanceKm}km` : "거리 없음"} · 부하 ${item.load}`,
              }))}
            />
            <ul className="four-week-legend">
              {fourWeekTrends.map(item => (
                <li key={item.label}>
                  <span>{item.label}</span>
                  <b>{item.minutes}분</b>
                  <small>
                    {item.distanceKm ? `${item.distanceKm}km` : "거리—"} · 부하{" "}
                    {item.load.toLocaleString()}
                  </small>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <section className="insight-list" aria-label="기록 해석">
          <article>
            <p className="small-label">훈련 부하</p>
            <h3>
              {insights.load.load
                ? `${insights.load.load} 부하점수`
                : "기록 대기"}
            </h3>
            <p>{insights.loadLabel}</p>
          </article>
          <article>
            <p className="small-label">꾸준함</p>
            <h3>
              {insights.consistency.activeDays
                ? `주 평균 ${insights.consistency.weeklyAverage}일`
                : "습관 만들기"}
            </h3>
            <p>{insights.consistencyLabel}</p>
          </article>
          <article>
            <p className="small-label">부위 균형</p>
            <h3>{insights.balance[0]?.region ?? "부위 분석 대기"}</h3>
            <p>{insights.balanceLabel}</p>
            {insights.balance.length > 0 && (
              <div className="balance-tags">
                {insights.balance.slice(0, 4).map(item => (
                  <span key={item.region}>{item.region}</span>
                ))}
              </div>
            )}
          </article>
          <article>
            <p className="small-label">유산소 강도 · RPE</p>
            <h3>
              {insights.aerobic.band}
              {insights.aerobic.sessions
                ? ` · RPE ${insights.aerobic.averageRpe}`
                : ""}
            </h3>
            <p>{insights.aerobic.label}</p>
          </article>
          <article>
            <p className="small-label">최근 7일 추세</p>
            <h3>
              {insights.trend.direction} · {insights.prTrend.direction}
            </h3>
            <p>
              {insights.trend.label} {insights.streak.label} ·{" "}
              {insights.prTrend.label}
            </p>
          </article>
        </section>

        <div className="calendar-card">
          <div className="calendar-card-side">
            <h3>날짜별 운동 기록</h3>
            <ActivityCalendar logs={logs} />
          </div>
          <div className="calendar-card-list">
            {logs.length ? (
              <LogHistory logs={logs} />
            ) : (
              <div className="calendar-empty">
                <CalendarDays size={20} />
                <p>
                  아직 기록된 운동이 없습니다. 세트와 강도를 남겨 다음 세션의
                  기준을 만들어 보세요.
                </p>
              </div>
            )}
          </div>
        </div>

        <RomStatusDashboard
          days={weekRomStatus}
          dashboardRef={romDashboardRef}
          exporting={romDashboardExporting}
          onExport={onExportRomDashboard}
          routineCompletion={routineCompletion}
          exportMeta={dashboardExportMeta}
          onChangeMeta={onChangeDashboardMeta}
          monthlySummary={fourWeekRomStatus}
        />
      </section>
    </section>
  );
}
