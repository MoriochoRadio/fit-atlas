// @vitest-environment jsdom
import { createElement } from "react";
import * as ReactRuntime from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { toast } from "sonner";
import Home from "./Home";

Object.assign(globalThis, { React: ReactRuntime });

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const logsKey = "fit-atlas-logs";
const draftsKey = "fit-atlas-log-drafts";
const squat = {
  id: "seed-squat",
  date: "2026-12-21",
  exercise: "바벨 백 스쿼트",
  sets: 5,
  reps: 5,
  load: 80,
  minutes: 20,
  intensity: 7,
};
const row = {
  ...squat,
  id: "seed-row",
  exercise: "바벨 로우",
  sets: 3,
  reps: 8,
  load: 60,
};

const storedLogs = () =>
  JSON.parse(window.localStorage.getItem(logsKey) ?? "[]") as (typeof squat)[];
const storedDrafts = () =>
  JSON.parse(window.localStorage.getItem(draftsKey) ?? "{}");
const seed = (...logs: (typeof squat)[]) =>
  window.localStorage.setItem(logsKey, JSON.stringify(logs));
const sheet = () => screen.getByRole("dialog");
const input = (id: string) => document.getElementById(id) as HTMLInputElement;
/** 방금 뜬 알림의 "되돌리기"를 누른다. */
const undo = () =>
  act(() => {
    const [, options] = vi.mocked(toast.success).mock.lastCall!;
    const action = options?.action as unknown as { onClick: () => void };
    action.onClick();
  });
const openFromNext = (name: string) =>
  fireEvent.click(
    screen.getByRole("button", { name: new RegExp(`^${name}, 지난번`) })
  );

describe("기록 시트", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-23T18:00:00+09:00"));
    vi.mocked(toast.success).mockClear();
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
  });

  it("오늘 화면에서 지난번 무게를 바로 보고 한 번 눌러 그대로 저장하고 되돌린다", () => {
    seed(squat, row);
    render(createElement(Home));
    const next = screen.getByRole("region", { name: "다음 종목" });
    expect(next.textContent).toContain("80kg");
    expect(next.textContent).toContain("5회 × 5세트");

    fireEvent.click(
      within(next).getByRole("button", {
        name: "바벨 백 스쿼트 지난번과 같은 값으로 저장",
      })
    );
    expect(storedLogs()).toHaveLength(3);
    expect(storedLogs()[0]).toMatchObject({
      date: "2026-12-23",
      exercise: "바벨 백 스쿼트",
      sets: 5,
      reps: 5,
      load: 80,
      minutes: 20,
    });
    expect(screen.getByRole("region", { name: "오늘 한 운동" })).toBeTruthy();

    undo();
    expect(storedLogs()).toEqual([squat, row]);
  });

  it("무게만 올려 저장하면 다음 종목 고르기로 넘어가고, 거기에 지난 무게가 있다", () => {
    seed(squat, row);
    render(createElement(Home));
    openFromNext("바벨 백 스쿼트");
    fireEvent.click(
      within(sheet()).getByRole("button", { name: "중량 2.5 늘리기" })
    );
    expect(input("log-load").value).toBe("82.5");
    fireEvent.click(
      within(sheet()).getByRole("button", { name: "저장하고 다음 종목" })
    );

    expect(storedLogs()[0]).toMatchObject({ load: 82.5, date: "2026-12-23" });
    const list = within(sheet()).getByRole("region", { name: "다음 종목" });
    // 방금 한 종목은 다음 목록에서 빠진다.
    expect(
      within(list)
        .getAllByRole("button")
        .map(button => button.textContent)
    ).toEqual(["바벨 로우2일 전60kg · 8회 × 3세트"]);
    fireEvent.click(within(list).getByRole("button", { name: /바벨 로우/ }));
    expect(input("log-load").value).toBe("60");
  });

  it("숫자는 0 아래로 내려가지 않고, 잘못 적으면 저장하지 않고 까닭을 보여 준다", () => {
    seed({ ...squat, load: 2.5 });
    render(createElement(Home));
    openFromNext("바벨 백 스쿼트");
    const less = within(sheet()).getByRole("button", {
      name: "중량 2.5 줄이기",
    });
    fireEvent.click(less);
    fireEvent.click(less);
    expect(input("log-load").value).toBe("0");

    fireEvent.change(input("log-reps"), { target: { value: "0" } });
    fireEvent.click(within(sheet()).getByRole("button", { name: "저장" }));
    expect(storedLogs()).toHaveLength(1);
    expect(input("log-reps").getAttribute("aria-invalid")).toBe("true");
    expect(within(sheet()).getAllByRole("alert").length).toBeGreaterThan(0);
  });

  it("세트를 표시하다 시트를 닫아도 숫자가 남고, 앱을 다시 열어 이어 적는다", () => {
    seed(squat, row);
    render(createElement(Home));
    openFromNext("바벨 백 스쿼트");
    fireEvent.change(input("log-load"), { target: { value: "85" } });
    fireEvent.click(
      within(sheet()).getByRole("button", { name: "2세트 끝냄으로 표시" })
    );
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(storedLogs()).toHaveLength(2);

    cleanup();
    render(createElement(Home));
    const bar = screen.getByLabelText("적던 기록");
    expect(bar.textContent).toContain("2/5세트");
    fireEvent.click(within(bar).getByRole("button", { name: /이어 적기/ }));
    expect(input("log-load").value).toBe("85");
    fireEvent.click(within(sheet()).getByRole("button", { name: "저장" }));

    expect(storedLogs()[0].load).toBe(85);
    // 저장하면 초안은 남지 않는다.
    expect(storedDrafts()).toEqual({});
    expect(screen.queryByLabelText("적던 기록")).toBeNull();
  });

  it("저장을 되돌리면 적던 숫자도 함께 돌아온다", () => {
    seed(squat);
    render(createElement(Home));
    openFromNext("바벨 백 스쿼트");
    fireEvent.change(input("log-load"), { target: { value: "90" } });
    fireEvent.click(within(sheet()).getByRole("button", { name: "저장" }));
    undo();
    expect(storedLogs()).toEqual([squat]);
    expect(storedDrafts()["바벨 백 스쿼트"].values.load).toBe("90");
  });

  it("두 종목을 번갈아 적어도 서로의 숫자를 덮어쓰지 않는다", () => {
    seed(squat, row);
    render(createElement(Home));
    openFromNext("바벨 백 스쿼트");
    fireEvent.change(input("log-load"), { target: { value: "85" } });
    const recent = within(sheet()).getByRole("group", {
      name: "최근 기록한 종목으로 바꾸기",
    });
    fireEvent.click(within(recent).getByRole("button", { name: "바벨 로우" }));
    fireEvent.change(input("log-load"), { target: { value: "65" } });
    fireEvent.click(
      within(recent).getByRole("button", { name: "바벨 백 스쿼트" })
    );
    expect(input("log-load").value).toBe("85");
    fireEvent.click(within(recent).getByRole("button", { name: "바벨 로우" }));
    expect(input("log-load").value).toBe("65");
  });

  it("지난 기록을 고치면 날짜와 자리를 지키고, 되돌릴 수 있다", () => {
    seed(row, squat);
    render(createElement(Home));
    fireEvent.click(
      screen.getByRole("button", {
        name: "12월 21일 (월) 바벨 백 스쿼트 80kg · 5회 × 5세트 고치기",
      })
    );
    expect(screen.getByRole("dialog", { name: "기록 고치기" })).toBeTruthy();
    fireEvent.change(input("log-load"), { target: { value: "77.5" } });
    fireEvent.click(
      within(sheet()).getByRole("button", { name: "고친 내용 저장" })
    );
    expect(storedLogs()).toEqual([row, { ...squat, load: 77.5 }]);
    // 고치는 중의 숫자는 새 기록의 초안이 되지 않는다.
    expect(storedDrafts()).toEqual({});
    undo();
    expect(storedLogs()).toEqual([row, squat]);
  });

  it("기록을 지우고 되돌리면 원래 자리에 돌아온다", () => {
    const last = { ...row, id: "seed-last", exercise: "푸시업" };
    seed(row, squat, last);
    render(createElement(Home));
    fireEvent.click(
      screen.getByRole("button", {
        name: "12월 21일 (월) 바벨 백 스쿼트 80kg · 5회 × 5세트 고치기",
      })
    );
    fireEvent.click(within(sheet()).getByRole("button", { name: "지우기" }));
    expect(storedLogs()).toEqual([row, last]);
    undo();
    expect(storedLogs()).toEqual([row, squat, last]);
  });

  it("뒤로 가기로 화면이 바뀌면 시트를 닫고 적던 숫자는 남긴다", () => {
    seed(squat);
    render(createElement(Home));
    openFromNext("바벨 백 스쿼트");
    fireEvent.change(input("log-load"), { target: { value: "85" } });
    act(() => {
      window.history.pushState(null, "", "#progress");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(storedDrafts()["바벨 백 스쿼트"].values.load).toBe("85");
  });

  it("다른 탭이 저장한 기록을 지우지 않고 따라 읽는다", () => {
    seed(squat);
    render(createElement(Home));
    // 다른 탭이 로우를 하나 더 저장했다.
    seed(row, squat);
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: logsKey }));
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: "바벨 백 스쿼트 지난번과 같은 값으로 저장",
      })
    );
    expect(storedLogs().map(log => log.exercise)).toEqual([
      "바벨 백 스쿼트",
      "바벨 로우",
      "바벨 백 스쿼트",
    ]);
  });

  it("앱을 켜 둔 채 자정을 넘기면 다시 볼 때 오늘 날짜로 적는다", () => {
    seed(squat);
    render(createElement(Home));
    vi.setSystemTime(new Date("2026-12-24T07:00:00+09:00"));
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
      window.dispatchEvent(new Event("focus"));
    });
    openFromNext("바벨 백 스쿼트");
    fireEvent.click(within(sheet()).getByRole("button", { name: "저장" }));
    expect(storedLogs()[0].date).toBe("2026-12-24");
  });

  it("처음 온 사람은 종목부터 고르고, 해 본 적 없는 종목에 무게를 지어내지 않는다", () => {
    render(createElement(Home));
    fireEvent.click(screen.getByRole("button", { name: "첫 운동 기록하기" }));
    const starters = within(sheet()).getByRole("region", {
      name: "많이 하는 종목",
    });
    fireEvent.click(
      within(starters).getByRole("button", { name: /바벨 백 스쿼트/ })
    );
    expect(within(sheet()).getByText("처음 적는 종목입니다")).toBeTruthy();
    expect(input("log-load").value).toBe("0");
  });
});

describe("읽을 수 없게 된 기록", () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "#top");
  });
  afterEach(() => cleanup());

  it("깨진 저장값은 앱을 열어도 덮어쓰지 않고 따로 남긴다", () => {
    const broken = '[{"id":"a","date":"2026-12-21"';
    window.localStorage.setItem(logsKey, broken);
    render(createElement(Home));
    expect(window.localStorage.getItem("fit-atlas-logs-unreadable")).toBe(
      broken
    );
  });
});
