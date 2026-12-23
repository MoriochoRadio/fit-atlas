// @vitest-environment jsdom
import { createElement } from "react";
import * as ReactRuntime from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { TrainingLog } from "@/lib/trainingMetrics";
import { TrainingDiary } from "./TrainingDiary";

Object.assign(globalThis, { React: ReactRuntime });

const today = "2026-12-23";
const log = (date: string, exercise: string, id = `${date}-${exercise}`) =>
  ({
    id,
    date,
    exercise,
    sets: 3,
    reps: 8,
    load: 50,
    minutes: 12,
    intensity: 6,
  }) satisfies TrainingLog;

const shownDates = () =>
  Array.from(document.querySelectorAll(".diary-date b")).map(
    item => item.textContent
  );

describe("TrainingDiary", () => {
  afterEach(() => cleanup());

  it("달력의 첫 칸을 월요일에 맞추고 그 달에 운동한 날 수를 말한다", () => {
    render(
      createElement(TrainingDiary, {
        logs: [log(today, "스쿼트"), log("2026-12-01", "로우")],
        today,
        onEdit: () => undefined,
      })
    );
    // 2026년 12월 1일은 화요일이라 앞에 빈칸이 하나 있다.
    const cells = Array.from(document.querySelector(".diary-grid")!.children);
    expect(cells.length).toBe(1 + 31);
    expect(cells[1].textContent).toBe("1");
    expect(
      screen.getByRole("heading", { name: "2026년 12월 2일 운동" })
    ).toBeTruthy();
  });

  it("이전 달은 첫 기록이 있는 달까지만, 해를 넘겨 이동한다", () => {
    render(
      createElement(TrainingDiary, {
        logs: [log("2027-01-02", "스쿼트"), log("2026-12-30", "로우")],
        today: "2027-01-03",
        onEdit: () => undefined,
      })
    );
    const previous = screen.getByRole("button", { name: "이전 달" });
    const next = screen.getByRole("button", { name: "다음 달" });
    expect((next as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(previous);
    expect(screen.getByRole("heading", { name: /2026년 12월/ })).toBeTruthy();
    expect((previous as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(next);
    expect(screen.getByRole("heading", { name: /2027년 1월/ })).toBeTruthy();
  });

  it("날짜를 누르면 그날 기록만 남고, 다시 모든 날짜로 돌아온다", () => {
    render(
      createElement(TrainingDiary, {
        logs: [log("2026-12-21", "로우"), log("2026-12-19", "스쿼트")],
        today,
        onEdit: () => undefined,
      })
    );
    expect(shownDates()).toEqual(["12월 21일 (월)", "12월 19일 (토)"]);
    fireEvent.click(
      screen.getByRole("button", { name: "12월 19일 (토) 기록 1개" })
    );
    expect(shownDates()).toEqual(["12월 19일 (토)"]);
    fireEvent.click(screen.getByRole("button", { name: "모든 날짜 보기" }));
    expect(shownDates()).toHaveLength(2);
  });

  it("다섯 날씩 보여 주고 더 보기로 처음 기록까지 갈 수 있다", () => {
    const logs = Array.from({ length: 7 }, (_, index) =>
      log(`2026-12-${String(20 - index).padStart(2, "0")}`, "스쿼트")
    );
    render(
      createElement(TrainingDiary, { logs, today, onEdit: () => undefined })
    );
    expect(shownDates()).toHaveLength(5);
    fireEvent.click(screen.getByRole("button", { name: "지난 기록 더 보기" }));
    expect(shownDates()).toHaveLength(7);
    expect(
      screen.queryByRole("button", { name: "지난 기록 더 보기" })
    ).toBeNull();
  });

  it("기록을 누르면 그 기록을 고치러 간다", () => {
    const onEdit = vi.fn();
    const target = log("2026-12-19", "스쿼트");
    render(
      createElement(TrainingDiary, {
        logs: [log("2026-12-21", "로우"), target],
        today,
        onEdit,
      })
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "12월 19일 (토) 스쿼트 50kg · 8회 × 3세트 고치기",
      })
    );
    expect(onEdit).toHaveBeenCalledWith(target);
  });
});
