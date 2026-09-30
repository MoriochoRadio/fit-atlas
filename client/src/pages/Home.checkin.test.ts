// @vitest-environment jsdom
import { createElement } from "react";
import * as ReactRuntime from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  waitFor,
  within,
} from "@testing-library/react";
import Home from "./Home";
import ErrorBoundary from "@/components/ErrorBoundary";
import { toLocalDateKey } from "@/lib/localDate";

Object.assign(globalThis, { React: ReactRuntime });

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

function goToScene(hash: string) {
  fireEvent.click(document.querySelector(`a[href="${hash}"]`) as HTMLElement);
}

describe("Home daily check-in", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "#top");
    Object.defineProperty(Element.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => cleanup());

  it("records nothing just because the app was opened", () => {
    render(createElement(Home));
    expect(window.localStorage.getItem("fit-atlas-daily-checkin")).toBeNull();
    expect(
      JSON.parse(
        window.localStorage.getItem("fit-atlas-rom-status-history") ?? "[]"
      )
    ).toEqual([]);
  });

  it("shows the weekly dashboard as awaiting input for a visitor who never checked in", () => {
    render(createElement(Home));
    goToScene("#progress");
    const dashboard = document.querySelector(
      ".rom-status-dashboard"
    ) as HTMLElement;
    expect(within(dashboard).getByText("0/7")).toBeTruthy();
    expect(
      [...dashboard.querySelectorAll(".rom-status-week article")].every(day =>
        day.textContent?.includes("입력")
      )
    ).toBe(true);
  });

  it("starts recording once a check-in slider is actually moved", () => {
    render(createElement(Home));
    goToScene("#session");
    const slider = document.querySelector(
      ".checkin-controls input[type='range']"
    ) as HTMLInputElement;
    fireEvent.change(slider, { target: { value: "5" } });

    const stored = JSON.parse(
      window.localStorage.getItem("fit-atlas-daily-checkin") ?? "null"
    );
    expect(stored?.energy).toBe(5);
    expect(
      JSON.parse(
        window.localStorage.getItem("fit-atlas-rom-status-history") ?? "[]"
      )
    ).toHaveLength(1);
  });

  it("keeps a check-in saved on an earlier visit", () => {
    const today = toLocalDateKey();
    window.localStorage.setItem(
      "fit-atlas-daily-checkin",
      JSON.stringify({ date: today, energy: 2, sleep: 2, stress: 4, pain: 3 })
    );
    render(createElement(Home));
    goToScene("#progress");
    const dashboard = document.querySelector(
      ".rom-status-dashboard"
    ) as HTMLElement;
    expect(within(dashboard).getByText("1/7")).toBeTruthy();
  });
});

describe("Home backup safety", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "#top");
    Object.defineProperty(Element.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => cleanup());

  it("reaches backup and import from the mobile menu, not only the desktop bar", () => {
    render(createElement(Home));
    const nav = document.querySelector(".topbar nav") as HTMLElement;
    expect(within(nav).getByRole("button", { name: "기록 백업" })).toBeTruthy();
    expect(within(nav).getByText("백업 가져오기")).toBeTruthy();
    expect(within(nav).getByRole("button", { name: "내 프로필" })).toBeTruthy();
  });

  it("does not treat a backup's placeholder check-in as one the user made", async () => {
    vi.spyOn(window, "confirm").mockImplementation(() => true);
    render(createElement(Home));

    const input = document
      .querySelector(".topbar-actions label")
      ?.querySelector("input[type='file']") as HTMLInputElement;
    const backup = {
      version: 5,
      exportedAt: "2026-08-20T00:00:00.000Z",
      logs: [],
      profile: {},
      checkin: { date: "2026-08-20", energy: 3, sleep: 3, stress: 3, pain: 1 },
      weeklyPlan: { weekStart: "2026-08-17", goal: "all_round", sessions: [] },
      explorePreferences: {},
      // 실제로 체크인한 적이 없으면 컨디션 기록도 비어 있다
      romStatusHistory: [],
      atlasInteraction: {},
    };
    const file = new File([JSON.stringify(backup)], "backup.json", {
      type: "application/json",
    });
    Object.defineProperty(input, "files", { value: [file] });
    fireEvent.change(input);
    await new Promise(resolve => setTimeout(resolve, 60));

    expect(
      JSON.parse(
        window.localStorage.getItem("fit-atlas-rom-status-history") ?? "[]"
      )
    ).toEqual([]);
  });

  it("asks before an import replaces what is already stored", async () => {
    const confirmSpy = vi
      .spyOn(window, "confirm")
      .mockImplementation(() => false);
    render(createElement(Home));

    const input = document
      .querySelector(".topbar-actions label")
      ?.querySelector("input[type='file']") as HTMLInputElement;
    const backup = {
      version: 5,
      exportedAt: "2026-08-20T00:00:00.000Z",
      logs: [],
      profile: {},
      checkin: { date: "2026-08-20", energy: 3, sleep: 3, stress: 3, pain: 1 },
      weeklyPlan: { weekStart: "2026-08-17", goal: "all_round", sessions: [] },
      explorePreferences: {},
      romStatusHistory: [],
      atlasInteraction: {},
    };
    const file = new File([JSON.stringify(backup)], "backup.json", {
      type: "application/json",
    });
    Object.defineProperty(input, "files", { value: [file] });
    fireEvent.change(input);
    await Promise.resolve();
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(confirmSpy).toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it("keeps running after importing a backup with damaged workout records", async () => {
    vi.spyOn(window, "confirm").mockImplementation(() => true);
    render(createElement(ErrorBoundary, null, createElement(Home)));

    const input = document
      .querySelector(".topbar-actions label")
      ?.querySelector("input[type='file']") as HTMLInputElement;
    const backup = {
      version: 5,
      logs: [
        null,
        {
          id: "text-minutes",
          date: "2026-08-20",
          exercise: "푸시업",
          sets: "2",
          reps: "10",
          load: "0",
          minutes: "20",
          intensity: "5",
        },
      ],
      profile: {},
      checkin: {},
      weeklyPlan: {},
    };
    const file = new File([JSON.stringify(backup)], "backup.json", {
      type: "application/json",
    });
    Object.defineProperty(input, "files", { value: [file] });
    fireEvent.change(input);

    // 파일 읽기가 비동기라 저장될 때까지 기다린다.
    await waitFor(() =>
      expect(
        JSON.parse(window.localStorage.getItem("fit-atlas-logs") ?? "[]")
      ).toEqual([
        {
          id: "text-minutes",
          date: "2026-08-20",
          exercise: "푸시업",
          sets: 2,
          reps: 10,
          load: 0,
          minutes: 20,
          intensity: 5,
        },
      ])
    );
    expect(document.querySelector(".topbar")).not.toBeNull();
    expect(document.body.textContent).not.toContain(
      "화면을 표시하지 못했습니다"
    );
  });

  it("opens even when this browser already holds damaged workout records", () => {
    window.localStorage.setItem("fit-atlas-logs", "[null]");
    render(createElement(ErrorBoundary, null, createElement(Home)));
    expect(document.querySelector(".topbar")).not.toBeNull();
  });
});

describe("Home check-in date in the user's time zone", () => {
  const originalTimeZone = process.env.TZ;

  beforeEach(() => {
    // 한국 시간 2026-10-01(목) 07:00 = UTC 2026-09-30 22:00
    process.env.TZ = "Asia/Seoul";
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-09-30T22:00:00.000Z"));
    window.localStorage.clear();
    window.history.replaceState(null, "", "#top");
    Object.defineProperty(Element.prototype, "scrollIntoView", {
      configurable: true,
      value: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    if (originalTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = originalTimeZone;
  });

  it("does not take yesterday's check-in as today's in the early morning", () => {
    window.localStorage.setItem(
      "fit-atlas-daily-checkin",
      JSON.stringify({
        date: "2026-09-30",
        energy: 2,
        sleep: 2,
        stress: 4,
        pain: 3,
      })
    );
    render(createElement(Home));

    expect(document.querySelector(".today-command-title h2")?.textContent).toBe(
      "오늘 컨디션을 아직 모릅니다"
    );
  });
});
