import type React from "react";
import { useState } from "react";
import { ColumnChart, ExerciseTrendChart } from "@/components/ProgressCharts";
import { SectionTitle } from "@/components/SectionPrimitives";
import { RomStatusDashboard } from "@/components/RomStatusDashboard";
import { TrainingDiary } from "@/components/TrainingDiary";
import type {
  getFourWeekTrends,
  getWeeklyVolume,
  TrainingLog,
} from "@/lib/trainingMetrics";
import type { getInsightSummary } from "@/lib/trainingInsights";
import {
  progressionValue,
  type ExerciseProgression,
} from "@/lib/exerciseProgression";
import { withJosa } from "@/lib/josa";
import type { RegionActivity } from "@/lib/regionActivity";
import type {
  getCurrentWeekRomStatus,
  getFourWeekRomStatus,
} from "@/lib/romStatusHistory";
import { relativeDay } from "@/lib/workoutBoard";

const listSize = 6;

type ProgressSceneProps = {
  today: string;
  logs: TrainingLog[];
  insights: ReturnType<typeof getInsightSummary>;
  /** 한 번만 한 종목까지 모두, 많이 한 순서 */
  progressions: ExerciseProgression[];
  weeklyVolume: ReturnType<typeof getWeeklyVolume>;
  workMeasure: "load" | "reps";
  fourWeekTrends: ReturnType<typeof getFourWeekTrends>;
  regionActivity: RegionActivity[];
  weekRomStatus: ReturnType<typeof getCurrentWeekRomStatus>;
  fourWeekRomStatus: ReturnType<typeof getFourWeekRomStatus>;
  romDashboardRef: React.RefObject<HTMLElement | null>;
  romDashboardExporting: boolean;
  onExportRomDashboard: () => void;
  routineCompletion: { completed: number; total: number };
  dashboardExportMeta: { period: string; note: string };
  onChangeDashboardMeta: (key: "period" | "note", value: string) => void;
  onOpenLog: () => void;
  onEditLog: (log: TrainingLog) => void;
};

export function ProgressScene({
  today,
  logs,
  insights,
  progressions,
  weeklyVolume,
  workMeasure,
  fourWeekTrends,
  regionActivity,
  weekRomStatus,
  fourWeekRomStatus,
  romDashboardRef,
  romDashboardExporting,
  onExportRomDashboard,
  routineCompletion,
  dashboardExportMeta,
  onChangeDashboardMeta,
  onOpenLog,
  onEditLog,
}: ProgressSceneProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const selected =
    progressions.find(item => item.exercise === picked) ?? progressions[0];
  const monthMinutes = fourWeekTrends.reduce(
    (sum, week) => sum + week.minutes,
    0
  );
  const weekWork = weeklyVolume.reduce(
    (sum, day) => sum + (workMeasure === "load" ? day.volume : day.reps),
    0
  );
  const workUnit = workMeasure === "load" ? "kg" : "회";
  const trained = regionActivity.filter(item => item.sets > 0);
  /** 맨몸 종목은 한 번에 한 횟수의 합이라, 한 세트 횟수로 읽히지 않게 "총"을 붙인다. */
  const amount = (item: ExerciseProgression, value: number) =>
    `${item.measure === "reps" ? "총 " : ""}${value.toLocaleString()}${item.unit}`;
  const maxSets = Math.max(...trained.map(item => item.sets), 1);
  const checkinDays = weekRomStatus.filter(day => day.record).length;

  return (
    <section
      id="scene-progress"
      className="scene-view scene-view-progress"
      tabIndex={-1}
    >
      <section id="progress" className="progress-section section-pad">
        <SectionTitle title="내 기록" description="이 기기에만 저장됩니다." />

        {logs.length > 0 && (
          <dl className="progress-summary">
            <div>
              <dt>최근 4주 운동한 날</dt>
              <dd>
                {insights.consistency.activeDays}
                <small>일</small>
              </dd>
            </div>
            <div>
              <dt>최근 4주 시간</dt>
              <dd>
                {monthMinutes.toLocaleString()}
                <small>분</small>
              </dd>
            </div>
            <div>
              <dt>
                {workMeasure === "load" ? "최근 7일 든 무게" : "최근 7일 반복"}
              </dt>
              <dd>
                {weekWork.toLocaleString()}
                <small>{workUnit}</small>
              </dd>
            </div>
          </dl>
        )}

        {selected && (
          <section className="lift-progress" aria-label="종목별 진척">
            <div className="lift-list">
              <h3>종목별 변화</h3>
              <p className="lift-list-head" aria-hidden="true">
                <span>종목</span>
                <span>최근</span>
                <span>최고</span>
              </p>
              <ul className="row-list">
                {(showAll ? progressions : progressions.slice(0, listSize)).map(
                  item => {
                    const recentBest =
                      item.sessions > 1 &&
                      item.best.date === item.latest.date &&
                      item.best.value >
                        progressionValue(item.first, item.measure);
                    return (
                      <li key={item.exercise}>
                        <button
                          type="button"
                          aria-pressed={item === selected}
                          onClick={() => setPicked(item.exercise)}
                        >
                          <b>
                            {item.exercise}
                            <small>
                              {item.sessions}번 ·{" "}
                              {relativeDay(item.latest.date, today)}
                            </small>
                          </b>
                          <span>
                            <span className="sr-only">최근 </span>
                            {amount(
                              item,
                              progressionValue(item.latest, item.measure)
                            )}
                          </span>
                          <span className={recentBest ? "is-new-best" : ""}>
                            <span className="sr-only">최고 </span>
                            {amount(item, item.best.value)}
                          </span>
                        </button>
                      </li>
                    );
                  }
                )}
              </ul>
              {progressions.length > listSize && (
                <button
                  type="button"
                  className="text-button"
                  aria-expanded={showAll}
                  onClick={() => setShowAll(open => !open)}
                >
                  {showAll
                    ? "줄여 보기"
                    : `${progressions.length - listSize}개 종목 더 보기`}
                </button>
              )}
            </div>
            <div className="lift-chart">
              {selected.sessions > 1 ? (
                <ExerciseTrendChart
                  key={selected.exercise}
                  progression={selected}
                />
              ) : (
                <p className="lift-chart-empty">
                  {withJosa(selected.exercise, "은")} 아직 한 번만 기록했습니다.
                  한 번 더 기록하면 변화가 선으로 보입니다.
                </p>
              )}
            </div>
          </section>
        )}

        {logs.length > 0 && (
          <TrainingDiary logs={logs} today={today} onEdit={onEditLog} />
        )}

        <div className="progress-charts">
          <section>
            <h3>
              {workMeasure === "load" ? "최근 7일 볼륨" : "최근 7일 반복"}
            </h3>
            {logs.length ? (
              <>
                <p>
                  {workMeasure === "load"
                    ? "무게 × 횟수 × 세트를 더한 값 (kg)"
                    : "횟수 × 세트를 더한 값 (회)"}
                </p>
                <ColumnChart
                  label={
                    workMeasure === "load"
                      ? "최근 7일 운동 볼륨"
                      : "최근 7일 운동 반복 수"
                  }
                  unit={workUnit}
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
              </>
            ) : (
              <div className="chart-empty">
                <p>
                  아직 기록이 없습니다. 한 종목만 적어도 다음에 들 무게가
                  보입니다.
                </p>
                <button className="dark-button" onClick={onOpenLog}>
                  첫 기록 남기기
                </button>
              </div>
            )}
          </section>
          {logs.length > 0 && (
            <section>
              <h3>4주 운동 시간</h3>
              <p>
                한 칸이 7일 (분)
                {insights.aerobic.sessions
                  ? ` · 최근 7일 유산소 ${insights.aerobic.minutes}분${
                      insights.aerobic.distanceKm
                        ? `, ${insights.aerobic.distanceKm}km`
                        : ""
                    }`
                  : ""}
              </p>
              <ColumnChart
                label="최근 4주 운동 시간 추세"
                unit="분"
                data={fourWeekTrends.map(item => ({
                  key: item.label,
                  label: item.label,
                  value: item.minutes,
                  detail: item.distanceKm ? `${item.distanceKm}km` : undefined,
                }))}
              />
            </section>
          )}
          {trained.length > 0 && (
            <section>
              <h3>부위별 세트</h3>
              <p>최근 7일, 종목마다 주로 쓰는 두 부위까지</p>
              <ul className="region-bars">
                {[...regionActivity]
                  .sort((a, b) => b.sets - a.sets)
                  .map(item => (
                    <li key={item.region}>
                      <span>{item.region}</span>
                      <i
                        aria-hidden="true"
                        style={{ width: `${(item.sets / maxSets) * 100}%` }}
                      />
                      <b>{item.sets}</b>
                    </li>
                  ))}
              </ul>
            </section>
          )}
        </div>

        <details className="session-fold rom-fold">
          <summary>
            <span>컨디션 기록</span>
            <b>{checkinDays ? `이번 주 ${checkinDays}일 적음` : "아직 없음"}</b>
          </summary>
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
        </details>
      </section>
    </section>
  );
}
