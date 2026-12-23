// @vitest-environment jsdom
import { createElement } from "react";
import * as ReactRuntime from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import Home from "./Home";

Object.assign(globalThis, { React: ReactRuntime });

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe("Home recovery alternative flow", () => {
  const scrollIntoView = vi.fn();

  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, "", "#top");
    scrollIntoView.mockReset();
    Object.defineProperty(Element.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });
  });

  afterEach(() => cleanup());

  it("updates the search and region filter, then opens the independent library scene when a pathway alternative is clicked", async () => {
    render(createElement(Home));
    fireEvent.click(screen.getByRole("button", { name: "발목 불편" }));
    const ankleAlternative = screen
      .getAllByRole("button")
      .find(button => button.textContent?.includes("발목 니투월 락"));
    expect(ankleAlternative).toBeTruthy();
    fireEvent.click(ankleAlternative!);

    expect((screen.getByLabelText("운동 검색") as HTMLInputElement).value).toBe(
      "발목 니투월 락"
    );
    fireEvent.click(
      screen.getByRole("button", { name: "부위·목적·난이도 상세 조건" })
    );
    expect(
      (screen.getByLabelText("부위 필터") as HTMLSelectElement).value
    ).toBe("하체");
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-explore")
      ).toBe(true)
    );
  });

  it("renders distance units and the four-week rhythm card in the local record experience", () => {
    render(createElement(Home));
    const topbar = document.querySelector(".topbar");
    fireEvent.click(
      within(topbar as HTMLElement).getByRole("button", { name: /운동 기록/ })
    );
    expect(
      screen.getByRole("heading", { name: "내 기록", level: 2 })
    ).toBeTruthy();
    expect(screen.getByText("거리 · 선택")).toBeTruthy();
    expect(screen.getByRole("option", { name: "km" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "m" })).toBeTruthy();
  });

  it("synchronizes the 3D muscle model and text list, then opens a related exercise detail", async () => {
    render(createElement(Home));
    const model = await waitFor(() => screen.getByLabelText("앞뒤 근육 지도"));

    fireEvent.click(screen.getByLabelText("등 광배근 선택 해제"));
    fireEvent.click(screen.getByLabelText("등 광배근 선택"));
    // 앞과 뒤를 나란히 보여 주므로 돌리지 않아도 뒷면 근육이 바로 칠해진다.
    expect(
      within(model)
        .getByRole("button", { name: "등 광배근 선택 해제" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    expect(
      screen.getByRole("button", { name: "등" }).getAttribute("aria-pressed")
    ).toBe("true");
    expect(screen.getByRole("heading", { name: "등", level: 3 })).toBeTruthy();

    const relatedExercise = document.querySelector(
      ".anatomy-exercise-list button"
    ) as HTMLButtonElement;
    const exerciseName = relatedExercise.querySelector("b")?.textContent;
    expect(exerciseName).toBeTruthy();
    fireEvent.click(relatedExercise);
    await waitFor(() =>
      expect(
        (screen.getByLabelText("운동 검색") as HTMLInputElement).value
      ).toBe(exerciseName)
    );
    expect(
      document.querySelector(".site-shell")?.classList.contains("scene-explore")
    ).toBe(true);
  });

  it("shows both sides of the muscle model, filters with multiple regions, and exposes exercise muscle roles", async () => {
    render(createElement(Home));
    const model = await waitFor(() => screen.getByLabelText("앞뒤 근육 지도"));
    const multiSelect = screen.getByRole("group", {
      name: "근육 부위 다중 선택",
    });
    // 일곱 부위가 모두 한 화면에서 눌린다(앞면 전용·뒷면 전용 포함).
    ["가슴", "어깨", "팔", "코어", "등", "둔근", "하체"].forEach(region =>
      expect(
        within(model).getByRole("button", { name: new RegExp(`^${region} `) })
      ).toBeTruthy()
    );

    fireEvent.click(within(multiSelect).getByRole("button", { name: "가슴" }));
    expect(
      within(multiSelect)
        .getByRole("button", { name: "등" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    expect(
      within(multiSelect)
        .getByRole("button", { name: "가슴" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    expect(
      screen.getByText(
        "선택한 모든 부위를 함께 자극하는 복합 운동만 표시합니다."
      )
    ).toBeTruthy();

    fireEvent.click(
      screen.getAllByRole("button", { name: "자세·근거 보기" })[0]!
    );
    await waitFor(() =>
      expect(screen.getByLabelText(/근육 역할/)).toBeTruthy()
    );
    expect(
      document.querySelectorAll(".muscle-zone.is-primary").length
    ).toBeGreaterThan(0);
  });

  it("장비를 고르고 강도를 조절하면 세션 안내에 반영된다", async () => {
    // 드래그로 돌리던 의사 3D 기구를 걷어내고, 실제로 값을 만들던 장비·강도만 남겼다.
    render(createElement(Home));
    const picker = await waitFor(() =>
      screen.getByRole("group", { name: "장비 선택" })
    );
    fireEvent.click(within(picker).getByRole("button", { name: "덤벨" }));
    expect(
      within(picker)
        .getByRole("button", { name: "덤벨" })
        .getAttribute("aria-pressed")
    ).toBe("true");

    const resistance = screen.getByLabelText("세션 강도") as HTMLInputElement;
    fireEvent.change(resistance, { target: { value: "78" } });
    expect(resistance.value).toBe("78");
    await waitFor(() =>
      expect(screen.getAllByText(/78%/).length).toBeGreaterThan(0)
    );
  });

  it("장비를 바꾸고 강도를 올리면 현재 세션 기준에 반영된다", async () => {
    render(createElement(Home));
    const picker = await waitFor(() =>
      screen.getByRole("group", { name: "장비 선택" })
    );
    fireEvent.click(within(picker).getByRole("button", { name: "덤벨" }));
    fireEvent.change(screen.getByLabelText("세션 강도") as HTMLInputElement, {
      target: { value: "78" },
    });
    await waitFor(() =>
      expect(
        screen.getAllByText(/78% · 집중\s*RPE\s*8/).length
      ).toBeGreaterThan(0)
    );
  });

  it("renders the action-first start panel and opens the independent current session scene", async () => {
    render(createElement(Home));
    expect(
      screen.getByRole("heading", { name: "오늘의 운동", level: 1 })
    ).toBeTruthy();
    expect(screen.queryByRole("img", { name: /운동선수/ })).toBeNull();
    const startDock = screen.getByLabelText("오늘의 주요 행동");
    expect(within(startDock).getByText("운동 찾기")).toBeTruthy();
    expect(within(startDock).getByText("회복 가이드")).toBeTruthy();
    const todayRoutine = within(startDock).getByRole("button", {
      name: /오늘 루틴/,
    });
    expect(todayRoutine.textContent).toContain("30분");
    expect(todayRoutine.textContent).toContain("전신 균형");
    fireEvent.click(todayRoutine);

    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-session")
      ).toBe(true)
    );
    expect(
      screen.getByRole("heading", { name: "30분 전신 균형 세션 · 집·매트" })
    ).toBeTruthy();
  });

  it("오늘 화면은 기록 상태에서 시작하고 외형 설정은 두지 않는다", async () => {
    render(createElement(Home));
    const home = document.getElementById("scene-home") as HTMLElement;
    expect(within(home).getByLabelText("이번 주 운동")).toBeTruthy();
    // 기록이 없으면 바로 고를 수 있는 종목이, 있으면 지난번 무게가 먼저 나온다.
    expect(within(home).getByLabelText("첫 기록")).toBeTruthy();
    expect(within(home).queryByLabelText("다음 종목")).toBeNull();
    // 테마·모션 속도는 화면 설정에만 있다.
    expect(within(home).queryByRole("group", { name: "테마 선택" })).toBeNull();
    expect(screen.queryByRole("group", { name: "아틀라스 제어" })).toBeNull();
  });

  it("고른 장비에 맞는 목표·환경으로 세션을 시작한다", async () => {
    render(createElement(Home));
    const picker = await waitFor(() =>
      screen.getByRole("group", { name: "장비 선택" })
    );
    // 기본 환경은 집·매트다. 케이블·덤벨·트레드밀은 헬스장 장비라 고르면 환경도 맞춘다.
    const card = screen.getByRole("button", { name: /오늘 루틴/ });
    expect(card.textContent).toContain("집·매트");
    fireEvent.click(within(picker).getByRole("button", { name: "트레드밀" }));
    expect(card.textContent).toContain("헬스장");
    fireEvent.click(card);

    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-session")
      ).toBe(true)
    );
    expect(
      screen.getByRole("heading", { name: "30분 심폐 리듬 세션 · 헬스장" })
    ).toBeTruthy();
  });

  it("switches the main navigation through independent explore, body, progress, and wellness scenes", async () => {
    render(createElement(Home));
    const primaryNav = screen.getByRole("navigation", { name: "주요 메뉴" });

    fireEvent.click(
      within(primaryNav).getByRole("link", { name: "운동 찾기" })
    );
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-explore")
      ).toBe(true)
    );
    expect(
      screen.getByRole("heading", { name: "운동 찾기", level: 2 })
    ).toBeTruthy();

    fireEvent.click(
      within(primaryNav).getByRole("link", { name: "부위 지도" })
    );
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-anatomy")
      ).toBe(true)
    );
    expect(
      screen.getByRole("heading", {
        name: "부위 지도",
        level: 2,
      })
    ).toBeTruthy();

    fireEvent.click(within(primaryNav).getByRole("link", { name: "내 기록" }));
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-progress")
      ).toBe(true)
    );
    expect(
      screen.getByRole("heading", { name: "내 기록", level: 2 })
    ).toBeTruthy();

    fireEvent.click(within(primaryNav).getByRole("link", { name: "회복" }));
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-wellness")
      ).toBe(true)
    );
    expect(
      screen.getByRole("heading", {
        name: "앉은 자리 회복",
      })
    ).toBeTruthy();
  });

  it("opens a direct scene URL as the matching independent surface", async () => {
    window.history.replaceState(null, "", "#explore");
    render(createElement(Home));

    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-explore")
      ).toBe(true)
    );
    expect(
      screen.getByRole("heading", { name: "운동 찾기", level: 2 })
    ).toBeTruthy();
  });

  it("toggles scene transition sound from the dedicated settings dialog", async () => {
    render(createElement(Home));
    const topbar = document.querySelector(".topbar");
    fireEvent.click(
      within(topbar as HTMLElement)
        .getAllByRole("button", { name: "화면 설정" })
        .find(button => button.classList.contains("desktop-only"))!
    );
    const dialog = await waitFor(() =>
      screen.getByRole("dialog", { name: "화면 설정" })
    );
    const soundToggle = within(dialog).getByRole("checkbox", {
      name: /화면 전환 효과음/,
    }) as HTMLInputElement;
    // 헬스장·사무실에서 탭을 누를 때마다 소리가 나지 않도록 처음에는 꺼 둔다.
    expect(soundToggle.checked).toBe(false);
    fireEvent.click(soundToggle);
    expect(soundToggle.checked).toBe(true);
    expect(
      JSON.parse(
        window.localStorage.getItem("fit-atlas-scene-experience") ?? "{}"
      )
    ).toMatchObject({ soundEnabled: true });
  });

  it("opens scene settings from the mobile navigation entry without leaving its menu behind", async () => {
    render(createElement(Home));
    fireEvent.click(screen.getByRole("button", { name: "메뉴 열기" }));
    const navigation = screen.getByRole("navigation", { name: "주요 메뉴" });
    const mobileSettings = within(navigation)
      .getAllByRole("button", { name: "화면 설정" })
      .find(button => button.classList.contains("mobile-only"));
    fireEvent.click(mobileSettings!);
    await waitFor(() =>
      expect(screen.getByRole("dialog", { name: "화면 설정" })).toBeTruthy()
    );
    expect(navigation.classList.contains("is-open")).toBe(false);
  });

  it("synchronizes the active scene when browser history changes", async () => {
    render(createElement(Home));
    window.history.pushState(null, "", "#wellness");
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-wellness")
      ).toBe(true)
    );
  });

  it("restores the last scene when the app opens without an explicit scene hash", async () => {
    const firstVisit = render(createElement(Home));
    const primaryNav = screen.getByRole("navigation", { name: "주요 메뉴" });
    fireEvent.click(within(primaryNav).getByRole("link", { name: "내 기록" }));
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-progress")
      ).toBe(true)
    );
    firstVisit.unmount();
    window.history.replaceState(null, "", "/");

    render(createElement(Home));
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-progress")
      ).toBe(true)
    );
  });

  it("saves, applies, and deletes a named exercise filter preset", async () => {
    render(createElement(Home));
    const primaryNav = screen.getByRole("navigation", { name: "주요 메뉴" });
    fireEvent.click(
      within(primaryNav).getByRole("link", { name: "운동 찾기" })
    );
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-explore")
      ).toBe(true)
    );
    fireEvent.click(screen.getByRole("button", { name: "맨몸운동" }));
    fireEvent.change(screen.getByLabelText("필터 프리셋 이름"), {
      target: { value: "집 운동" },
    });
    fireEvent.click(screen.getByRole("button", { name: "현재 조건 저장" }));
    const preset = await waitFor(() =>
      screen
        .getAllByRole("button", { name: /집 운동/ })
        .find(button => !button.getAttribute("aria-label"))
    );
    expect(preset).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "러닝" }));
    fireEvent.click(preset!);
    expect(
      screen
        .getByRole("button", { name: "맨몸운동" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    fireEvent.click(
      screen.getByRole("button", { name: "집 운동 프리셋 삭제" })
    );
    expect(
      screen.queryByRole("button", { name: "집 운동 프리셋 삭제" })
    ).toBeNull();
  });

  it("최근 시작한 장비 세션을 다시 이어간다", async () => {
    render(createElement(Home));
    const picker = await waitFor(() =>
      screen.getByRole("group", { name: "장비 선택" })
    );
    fireEvent.click(within(picker).getByRole("button", { name: "덤벨" }));

    cleanup();
    render(createElement(Home));
    // 다시 열면 환경은 기본값(집·매트)으로 돌아와 있고, 이어하기로 되찾는다.
    expect(
      screen.getByRole("heading", { name: "30분 전신 균형 세션 · 집·매트" })
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", {
        name: "최근 덤벨 54% 설정으로 세션 다시 시작",
      })
    );
    expect(
      screen.getByRole("heading", { name: "30분 전신 균형 세션 · 헬스장" })
    ).toBeTruthy();
    expect(
      within(screen.getByRole("group", { name: "장비 선택" }))
        .getByRole("button", { name: "덤벨" })
        .getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("shows weekly completion flow, lets the user change the weekly goal, and gives the next direction", () => {
    render(createElement(Home));
    const report = screen.getByRole("region", { name: "이번 주 계획" });

    // 목표 설정과 다음 방향은 시작하는 사람에게 필요하므로 항상 남아 있다.
    expect(
      within(report).getByRole("img", { name: "주간 계획 3개 중 0개 완료" })
    ).toBeTruthy();
    expect(within(report).getByRole("button", { name: "근력" })).toBeTruthy();
    expect(
      within(report).getByText(
        "가장 부담이 적은 세션 하나로 이번 주를 시작해 보세요."
      )
    ).toBeTruthy();

    // 한 세션이라도 완료하면 진행 막대가 차고, 다음 방향 문구도 바뀐다.
    fireEvent.click(screen.getAllByRole("button", { name: /완료 처리/ })[0]!);
    expect(
      within(report).getByRole("img", { name: "주간 계획 3개 중 1개 완료" })
    ).toBeTruthy();
    expect(
      within(report).getByText(
        "완료한 세션 하나의 시간과 강도만 기록해 다음 주의 기준을 남겨 보세요."
      )
    ).toBeTruthy();
    fireEvent.click(within(report).getByRole("button", { name: "근력" }));
    expect(
      within(report)
        .getByRole("button", { name: "근력" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    screen
      .getAllByRole("button", { name: /완료 처리/ })
      .forEach(button => fireEvent.click(button));
    expect(
      within(report).getByText(
        "이번 주 계획을 마쳤습니다. 다음 세션에서는 시간·반복·저항 중 하나만 작게 조절하세요."
      )
    ).toBeTruthy();
  });

  it("opens the training log directly from a weekly plan row and completes it on save", () => {
    render(createElement(Home));
    const report = screen.getByRole("region", { name: "이번 주 계획" });
    fireEvent.click(
      within(report).getAllByRole("button", { name: /기록하기/ })[0]!
    );
    const sheet = screen.getByRole("dialog", { name: "운동 기록 추가" });
    fireEvent.click(within(sheet).getByRole("button", { name: "저장" }));
    expect(
      within(report).getByRole("img", { name: "주간 계획 3개 중 1개 완료" })
    ).toBeTruthy();
    expect(within(report).getByText(/운동 기록과 연결됨/)).toBeTruthy();
  });

  it("applies a quick exercise start path and makes the chosen condition visible", () => {
    render(createElement(Home));
    const launcher = screen.getByLabelText("빠른 운동 시작");

    fireEvent.click(
      within(launcher).getByRole("button", { name: /달리기·유산소/ })
    );

    const active = screen.getByRole("group", { name: "적용된 탐색 조건" });
    expect(active.textContent).toContain("러닝");
    expect(active.textContent).toContain("심폐");
    expect(
      screen.getByRole("button", { name: "러닝" }).getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("applies a quick session start and makes the current session conditions visible", () => {
    render(createElement(Home));
    const launcher = screen.getByLabelText("빠른 오늘 세션 시작");

    const gymStart = within(launcher).getByRole("button", {
      name: /30분 헬스장/,
    });
    fireEvent.click(gymStart);

    expect(gymStart.getAttribute("aria-pressed")).toBe("true");
    expect(
      screen.getByRole("heading", { name: "30분 기초 근력 세션 · 헬스장" })
    ).toBeTruthy();
    expect(document.querySelector(".site-shell")?.className).toContain(
      "atlas-motion-strength"
    );
  });

  it("reveals session adjustment guidance only on request and exposes wellness quick navigation", () => {
    render(createElement(Home));
    const guidanceToggle = screen.getByRole("button", {
      name: "피로·통증 조절 기준 보기",
    });
    expect(guidanceToggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByText(/피로·통증·수면 반응이 좋지 않으면/)).toBeNull();
    fireEvent.click(guidanceToggle);
    expect(guidanceToggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText(/피로·통증·수면 반응이 좋지 않으면/)).toBeTruthy();
    const wellnessNavigation = screen.getByRole("navigation", {
      name: "회복 화면 항목",
    });
    ["앉은 자리", "생활 습관", "유산소", "무점프", "시작 전 확인"].forEach(
      name =>
        expect(
          within(wellnessNavigation).getByRole("button", { name })
        ).toBeTruthy()
    );
  });

  it("화면 설정에서 테마를 바꾸면 저장되고 다시 열어도 유지된다", async () => {
    render(createElement(Home));
    fireEvent.click(screen.getAllByRole("button", { name: /화면 설정/ })[0]!);
    const themeGroup = await waitFor(() =>
      screen.getByRole("group", { name: "테마 선택" })
    );
    fireEvent.click(within(themeGroup).getByRole("button", { name: "오션" }));
    expect(document.querySelector(".site-shell")?.className).toContain(
      "atlas-theme-ocean"
    );
    cleanup();

    render(createElement(Home));
    expect(document.querySelector(".site-shell")?.className).toContain(
      "atlas-theme-ocean"
    );
  });

  it("세션 화면에서 블록을 편집하고, 화면 설정에서 속도를 바꾼다", async () => {
    // 블록 편집 진입점을 홈 기구에서 세션 구성(TIME MIX)으로 옮겼다.
    render(createElement(Home));
    fireEvent.click(screen.getByRole("button", { name: /오늘 루틴/ }));
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-session")
      ).toBe(true)
    );

    fireEvent.click(
      await waitFor(() =>
        screen.getByRole("button", { name: "준비 블록 상세 및 편집" })
      )
    );
    expect(
      screen.getByRole("heading", { name: "준비 블록 편집" })
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText("블록 이름"), {
      target: { value: "리듬 준비" },
    });
    fireEvent.change(screen.getByLabelText("움직임 · 한 줄에 하나씩"), {
      target: { value: "편안한 걷기\n캣·카우 · 6회" },
    });
    fireEvent.click(screen.getByRole("button", { name: /블록 저장/ }));
    expect(screen.queryByRole("dialog", { name: /블록 편집/ })).toBeNull();
    expect(screen.getByText("리듬 준비 · 약 5분")).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: /화면 설정/ })[0]!);
    const speeds = await waitFor(() =>
      screen.getByRole("group", { name: "모션 속도 선택" })
    );
    fireEvent.click(within(speeds).getByRole("button", { name: "빠름" }));
    expect(document.querySelector(".site-shell")?.className).toContain(
      "atlas-speed-fast"
    );
  });

  it("increases atlas visual density after the current weekly plan is completed", () => {
    render(createElement(Home));
    expect(document.querySelector(".site-shell")?.className).toContain(
      "atlas-performance-starting"
    );
    screen
      .getAllByRole("button", { name: /완료 처리/ })
      .forEach(button => fireEvent.click(button));
    expect(document.querySelector(".site-shell")?.className).toContain(
      "atlas-performance-surge"
    );
  });

  it("toggles the mobile navigation state without changing the active content flow", () => {
    render(createElement(Home));
    const menu = screen.getByRole("navigation", { name: "주요 메뉴" });
    expect(menu.className).toBe("nav");
    fireEvent.click(screen.getByRole("button", { name: "메뉴 열기" }));
    expect(menu.className).toBe("nav is-open");
  });

  it("changes the cinematic scene when primary navigation moves between training areas", () => {
    render(createElement(Home));
    const shell = document.querySelector(".site-shell");
    expect(shell?.className).toContain("scene-home");

    const primaryNav = screen.getByRole("navigation", { name: "주요 메뉴" });
    fireEvent.click(
      within(primaryNav).getByRole("link", { name: "운동 찾기" })
    );
    expect(shell?.className).toContain("scene-explore");
    expect(
      within(primaryNav)
        .getByRole("link", { name: "운동 찾기" })
        .getAttribute("aria-current")
    ).toBe("page");

    fireEvent.click(within(primaryNav).getByRole("link", { name: "회복" }));
    expect(shell?.className).toContain("scene-wellness");
    expect(
      within(primaryNav)
        .getByRole("link", { name: "회복" })
        .getAttribute("aria-current")
    ).toBe("page");
  });

  it("renders the first catalog page first, then appends the next page on demand", async () => {
    render(createElement(Home));
    expect(screen.getByText(/18개 표시 · 990개/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "운동 더 보기" }));
    await waitFor(() =>
      expect(screen.getByText(/36개 표시 · 990개/)).toBeTruthy()
    );
  });

  it("saves a favorite and a recently viewed exercise from its card", async () => {
    render(createElement(Home));
    fireEvent.change(screen.getByLabelText("운동 검색"), {
      target: { value: "바벨 백 스쿼트" },
    });
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "바벨 백 스쿼트" })
      ).toBeTruthy()
    );
    const card = screen
      .getByRole("heading", { name: "바벨 백 스쿼트" })
      .closest("article");
    expect(card).toBeTruthy();

    fireEvent.click(
      within(card!).getByRole("button", {
        name: "바벨 백 스쿼트 즐겨찾기 추가",
      })
    );
    expect(
      within(card!)
        .getByRole("button", { name: "바벨 백 스쿼트 즐겨찾기 해제" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    fireEvent.click(
      within(card!).getByRole("button", { name: "자세·근거 보기" })
    );

    await waitFor(() =>
      expect(screen.getAllByText("바벨 백 스쿼트").length).toBeGreaterThan(2)
    );
    expect(screen.getByLabelText("바벨 백 스쿼트 근거 적용 범위")).toBeTruthy();
    expect(
      screen.getByText(/전문 훈련 기관의 기술·훈련 원칙 자료/)
    ).toBeTruthy();
    expect(screen.getByText(/통증·불안정이 있으면 중단/)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /NSCA 바벨 스쿼트 기술 안내/ })
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "최근 본 운동" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "즐겨찾기" })).toBeTruthy();
    const recentPanel = screen.getByLabelText("최근 본 운동 빠른 재진입");
    fireEvent.click(
      within(recentPanel).getByRole("button", {
        name: "바벨 백 스쿼트 자세·안전 안내 다시 열기",
      })
    );
    await waitFor(() =>
      expect(
        (screen.getByLabelText("운동 검색") as HTMLInputElement).value
      ).toBe("바벨 백 스쿼트")
    );
    await waitFor(() =>
      expect(
        screen.getByLabelText("바벨 백 스쿼트 근거 적용 범위")
      ).toBeTruthy()
    );
  });

  it("renders the expanded visual guide from a representative bodyweight exercise detail card", async () => {
    render(createElement(Home));
    fireEvent.change(screen.getByLabelText("운동 검색"), {
      target: { value: "맨몸 스쿼트" },
    });

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "맨몸 스쿼트" })).toBeTruthy()
    );
    const card = screen
      .getByRole("heading", { name: "맨몸 스쿼트" })
      .closest("article");
    expect(card).toBeTruthy();
    fireEvent.click(
      within(card!).getByRole("button", { name: "자세·근거 보기" })
    );

    expect(within(card!).getByText("맨몸 스쿼트 흐름")).toBeTruthy();
    expect(
      within(card!).getAllByText(
        /발 전체를 바닥에|엉덩이·무릎을 함께|통증 없는 범위로/
      ).length
    ).toBeGreaterThanOrEqual(3);
    expect(
      within(card!).getByLabelText("맨몸 스쿼트 사진 없는 자세 안내")
    ).toBeTruthy();
    expect(within(card!).getByText("기대 효과")).toBeTruthy();
    expect(within(card!).getByText("동작 순서")).toBeTruthy();
    expect(within(card!).getByText("주로 쓰는 근육")).toBeTruthy();
    expect(within(card!).getByText("호흡")).toBeTruthy();
    expect(within(card!).getByText("어렵다면")).toBeTruthy();
    expect(
      within(card!).getByLabelText("맨몸 스쿼트 ASCII 동작 도식")
    ).toBeTruthy();
    expect(
      within(card!).getByText(
        /낮은 범위부터 균형을 유지하는 앉기·일어서기 흐름/
      )
    ).toBeTruthy();
    expect(within(card!).getByText("동작 도식")).toBeTruthy();
    expect(within(card!).getByText("중심축")).toBeTruthy();
    expect(within(card!).getByText("가동 범위 · 큼")).toBeTruthy();
    expect(within(card!).getByText("시작 자세")).toBeTruthy();
    expect(within(card!).getByText("자세 단서")).toBeTruthy();
    expect(within(card!).getByText("자주 하는 실수")).toBeTruthy();
    expect(
      within(card!).getByLabelText("맨몸 스쿼트 근거 적용 범위")
    ).toBeTruthy();
    expect(
      within(card!).getByRole("button", { name: "간단히 보기" })
    ).toBeTruthy();
    fireEvent.click(
      within(card!).getByRole("button", { name: "가동 범위 · 큼" })
    );
    expect(screen.getAllByText(/맨몸 스쿼트 · 큰 범위/).length).toBeGreaterThan(
      0
    );
    expect(screen.getAllByText("대체 운동 방식").length).toBeGreaterThan(0);
    const alternativeLink = screen
      .getAllByRole("button", { name: /리버스 런지/ })
      .find(element => element.className.includes("alternative-exercise-link"));
    expect(alternativeLink).toBeTruthy();
    fireEvent.click(alternativeLink!);
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "리버스 런지" })).toBeTruthy()
    );
    const alternativeCard = screen
      .getByRole("heading", { name: "리버스 런지" })
      .closest("article");
    expect(within(alternativeCard!).getByText("동작 순서")).toBeTruthy();
  });

  it("adds a ROM alternative to today’s routine and reflects half-step check-ins in the weekly dashboard", async () => {
    render(createElement(Home));
    fireEvent.change(screen.getByLabelText("운동 검색"), {
      target: { value: "맨몸 스쿼트" },
    });
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "맨몸 스쿼트" })).toBeTruthy()
    );
    const card = screen
      .getByRole("heading", { name: "맨몸 스쿼트" })
      .closest("article");
    fireEvent.click(
      within(card!).getByRole("button", { name: "자세·근거 보기" })
    );
    fireEvent.click(
      within(card!).getByRole("button", { name: "가동 범위 · 큼" })
    );
    const routineAdd = screen
      .getAllByRole("button", { name: /오늘 루틴/ })
      .find(element => element.className.includes("alternative-routine-add"));
    expect(routineAdd).toBeTruthy();
    fireEvent.click(routineAdd!);
    expect(screen.getByText("오늘의 범위 조절 · 리버스 런지")).toBeTruthy();
    fireEvent.change(screen.getByRole("slider", { name: /통증/ }), {
      target: { value: "2.5" },
    });
    expect(
      screen.getByLabelText("주간 피로 통증 및 추천 가동 범위 대시보드")
    ).toBeTruthy();
  });

  it("화면 설정에서 중심축을 끄고, 라이브러리를 가동 범위로 거른다", async () => {
    render(createElement(Home));
    fireEvent.click(screen.getAllByRole("button", { name: /화면 설정/ })[0]!);
    const axis = await waitFor(() =>
      screen.getByRole("button", { name: "표시" })
    );
    fireEvent.click(axis);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "숨김" })).toBeTruthy()
    );
    fireEvent.click(screen.getByRole("button", { name: /닫기/ }));

    const smallRomFilter = screen.getByRole("button", {
      name: "가동 범위 작음",
    });
    fireEvent.click(smallRomFilter);
    expect(smallRomFilter.getAttribute("aria-pressed")).toBe("true");
  });

  it("reflects today routine completion in the weekly status dashboard and exposes PNG export", () => {
    render(createElement(Home));
    expect(
      screen.getByRole("button", { name: "주간 상태 그래프 PNG로 내보내기" })
    ).toBeTruthy();
    const completionToggle = screen.getAllByRole("button", {
      name: /완료 처리/,
    })[0];
    fireEvent.click(completionToggle);
    expect(screen.getAllByText("루틴 완료 1/3 · 33%").length).toBeGreaterThan(
      0
    );
  });

  it("celebrates full routine completion and includes period and note fields in the export dashboard", () => {
    render(createElement(Home));
    expect(screen.getByLabelText("PNG 기록 기간")).toBeTruthy();
    expect(screen.getByLabelText("PNG 기록 메모")).toBeTruthy();
    expect(
      screen.getByLabelText("최근 4주 완료율 및 피로도 변화")
    ).toBeTruthy();
    screen
      .getAllByRole("button", { name: /완료 처리/ })
      .forEach(button => fireEvent.click(button));
    expect(screen.getByText("이번 주 계획을 모두 마쳤습니다.")).toBeTruthy();
  });

  it("prioritizes a conservative ROM path when today’s pain signal is high", () => {
    render(createElement(Home));
    fireEvent.change(screen.getByRole("slider", { name: /통증/ }), {
      target: { value: "4" },
    });
    expect(
      screen.getAllByText("통증이 크면 범위를 넓히지 마세요").length
    ).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "회복 가이드 보기" })
    ).toBeTruthy();
  });

  it("renders the expanded machine visual guide with a safe adjustment cue", async () => {
    render(createElement(Home));
    fireEvent.change(screen.getByLabelText("운동 검색"), {
      target: { value: "랫 풀다운" },
    });

    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "랫 풀다운" })).toBeTruthy()
    );
    const card = screen
      .getByRole("heading", { name: "랫 풀다운" })
      .closest("article");
    expect(card).toBeTruthy();
    fireEvent.click(
      within(card!).getByRole("button", { name: "자세·근거 보기" })
    );

    expect(within(card!).getByText("랫 풀다운 흐름")).toBeTruthy();
    expect(within(card!).getByText(/통증·불안정·호흡 흐트러짐/)).toBeTruthy();
    expect(
      within(card!).getAllByText(/반동 없이 장력 제어/).length
    ).toBeGreaterThan(0);
  });

  it("loads a non-contact combat starter drill with its visual guide and safety scope", async () => {
    render(createElement(Home));
    fireEvent.change(screen.getByLabelText("운동 검색"), {
      target: { value: "복싱 가드 스텝" },
    });

    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "복싱 가드 스텝 리셋" })
      ).toBeTruthy()
    );
    const card = screen
      .getByRole("heading", { name: "복싱 가드 스텝 리셋" })
      .closest("article");
    expect(card).toBeTruthy();
    fireEvent.click(
      within(card!).getByRole("button", { name: "자세·근거 보기" })
    );

    expect(within(card!).getByText("복싱 가드 스텝 리셋 흐름")).toBeTruthy();
    expect(
      within(card!).getAllByText(/대련·스파링·타격은 포함하지 않습니다/).length
    ).toBeGreaterThan(0);
  });

  it("switches the seated-work recovery routine and bridges to a light home session", async () => {
    render(createElement(Home));
    const recoveryPanel = screen.getByLabelText("장시간 앉기 뒤 회복 루틴");
    expect(within(recoveryPanel).getByText("5분 자리 리셋")).toBeTruthy();

    fireEvent.click(
      within(recoveryPanel).getByRole("button", { name: "10분" })
    );
    expect(
      within(recoveryPanel).getByText("10분 자리 회복·재시작")
    ).toBeTruthy();
    fireEvent.click(
      within(recoveryPanel).getByRole("button", { name: "현재 10분 루틴 저장" })
    );
    expect(
      within(recoveryPanel).getByText("이 10분 루틴을 저장했습니다.")
    ).toBeTruthy();
    fireEvent.click(
      within(recoveryPanel).getByRole("button", {
        name: "이번 10분 루틴 완료 기록",
      })
    );
    expect(
      within(recoveryPanel).getByText(
        "10분 완료 기록을 남겼습니다. 체감을 선택해 주세요."
      )
    ).toBeTruthy();
    fireEvent.click(
      within(recoveryPanel).getByRole("button", { name: "가벼워짐" })
    );
    expect(within(recoveryPanel).getByText(/체감: 가벼워짐/)).toBeTruthy();
    await waitFor(() =>
      expect(
        screen.getByLabelText("주간 회복 추세 신호").textContent
      ).toContain("가벼워짐")
    );
    await waitFor(() =>
      expect(
        screen.getByLabelText("주간 회복 날짜별 추세").textContent
      ).toContain("↑")
    );
    fireEvent.change(within(recoveryPanel).getByLabelText("이번 회복 메모"), {
      target: { value: "책상 높이를 조정하니 목이 편해짐" },
    });
    fireEvent.click(
      within(recoveryPanel).getByRole("button", { name: "메모 저장" })
    );
    fireEvent.click(within(recoveryPanel).getByRole("button", { name: "5분" }));
    fireEvent.click(
      within(recoveryPanel).getByRole("button", {
        name: "이번 5분 루틴 완료 기록",
      })
    );
    expect(
      within(recoveryPanel).getByRole("heading", { name: "최근 회복 기록" })
    ).toBeTruthy();
    const recoverySummary =
      within(recoveryPanel).getByLabelText("최근 회복 기록 요약");
    expect(
      within(recoveryPanel).getByLabelText("최근 회복 변화 비교")
    ).toBeTruthy();
    expect(
      within(recoveryPanel).getByLabelText("최근 4회 체감 흐름").textContent
    ).toContain("가벼워짐");
    expect(
      within(recoveryPanel).getByLabelText("최근 체감 기반 다음 회복 선택")
        .textContent
    ).toContain("같은 시간대");
    expect(within(recoverySummary).getByText("2회")).toBeTruthy();
    expect(within(recoverySummary).getByText("가벼워짐")).toBeTruthy();
    expect(within(recoverySummary).getByText("5분 · 1회")).toBeTruthy();
    expect(
      within(recoveryPanel).getAllByText("자리 회복", { exact: false }).length
    ).toBeGreaterThan(1);
    const memoSearch = within(recoveryPanel).getByLabelText("회복 메모 검색");
    fireEvent.change(memoSearch, { target: { value: "목이" } });
    expect(within(recoveryPanel).getByText("표시 1/2회")).toBeTruthy();
    fireEvent.click(
      within(recoveryPanel).getByRole("button", { name: "가벼워짐 기록 필터" })
    );
    expect(within(recoveryPanel).getByText("표시 1/2회")).toBeTruthy();
    expect(
      within(recoveryPanel).getByText(
        "가벼워짐 체감 · 메모 “목이” · 최근 변화 비교 유지"
      )
    ).toBeTruthy();
    expect(
      within(recoveryPanel).getByText("책상 높이를 조정하니 목이 편해짐")
    ).toBeTruthy();
    fireEvent.change(memoSearch, { target: { value: "손목" } });
    expect(
      within(recoveryPanel).getByText(
        "선택한 조건과 메모에 맞는 회복 기록이 없습니다."
      )
    ).toBeTruthy();
    fireEvent.click(
      within(recoveryPanel).getByRole("button", { name: "전체 기록 보기" })
    );
    expect(within(recoveryPanel).getByText("표시 2/2회")).toBeTruthy();
    fireEvent.click(
      within(recoveryPanel).getAllByRole("button", {
        name: /회복 기록 다시 열기/,
      })[1]!
    );
    expect(
      within(recoveryPanel).getByText("10분 자리 회복·재시작")
    ).toBeTruthy();
    expect(within(recoveryPanel).getByText(/체감: 가벼워짐/)).toBeTruthy();
    expect(
      (
        within(recoveryPanel).getByLabelText(
          "이번 회복 메모"
        ) as HTMLTextAreaElement
      ).value
    ).toBe("책상 높이를 조정하니 목이 편해짐");
    fireEvent.click(
      within(recoveryPanel).getByRole("button", {
        name: "10분 자리 회복 기록 삭제",
      })
    );
    expect(
      within(recoveryPanel).getByRole("button", {
        name: "이번 10분 루틴 완료 기록",
      })
    ).toBeTruthy();
    expect(
      within(recoveryPanel).getByText("이 브라우저에 저장된 최근 1회입니다.")
    ).toBeTruthy();
    expect(within(recoverySummary).getByText("1회")).toBeTruthy();
    fireEvent.click(
      within(recoveryPanel).getByRole("button", { name: "전체 초기화" })
    );
    expect(
      within(recoveryPanel).getByText(
        "이 브라우저에 저장된 회복 기록만 지웁니다. 저장한 루틴은 유지됩니다."
      )
    ).toBeTruthy();
    fireEvent.click(
      within(recoveryPanel).getByRole("button", { name: "전체 기록 삭제" })
    );
    expect(
      within(recoveryPanel).queryByRole("heading", { name: "최근 회복 기록" })
    ).toBeNull();
    expect(
      within(recoveryPanel).queryByLabelText("최근 회복 기록 요약")
    ).toBeNull();
    expect(
      within(recoveryPanel).getByText("이 10분 루틴을 저장했습니다.")
    ).toBeTruthy();
    fireEvent.click(
      within(recoveryPanel).getByRole("button", {
        name: /15분 가벼운 세션 설계/,
      })
    );

    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-session")
      ).toBe(true)
    );
    expect(
      screen.getByRole("heading", { name: "15분 전신 균형 세션 · 집·매트" })
    ).toBeTruthy();
  });

  it("provides a low-pressure first record prompt and a quick recovery start", () => {
    render(createElement(Home));

    expect(screen.getByRole("button", { name: /첫 기록 남기기/ })).toBeTruthy();
    expect(screen.getByLabelText("빠른 회복 시작")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /첫 기록 남기기/ }));
    expect(
      screen.getByText(/모든 수치를 완벽히 기억할 필요는 없습니다/)
    ).toBeTruthy();
  });

  it("closes the training log with the Escape key", () => {
    render(createElement(Home));

    fireEvent.click(screen.getByRole("button", { name: /첫 기록 남기기/ }));
    expect(screen.getByRole("dialog", { name: "운동 기록 추가" })).toBeTruthy();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "운동 기록 추가" })).toBeNull();
  });

  it("renders all four conservative cardio interval templates", () => {
    render(createElement(Home));
    expect(
      screen.getByRole("heading", {
        name: "종목별 인터벌·호흡",
      })
    ).toBeTruthy();
    expect(screen.getAllByText("걷기·달리기 인터벌").length).toBeGreaterThan(0);
    expect(screen.getAllByText("사이클 리듬 인터벌").length).toBeGreaterThan(0);
    expect(screen.getAllByText("로잉 기술 인터벌").length).toBeGreaterThan(0);
    expect(screen.getAllByText("수영 짧은 길이 인터벌").length).toBeGreaterThan(
      0
    );
    expect(screen.getAllByText(/RPE 5–6/).length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/숨이 정리된 뒤만 다음 길이/).length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/혼자 하지 않기/).length).toBeGreaterThan(0);
  });

  it("renders 10, 15, 20, and 30 minute low-noise no-jump circuit templates", () => {
    render(createElement(Home));
    expect(
      screen.getByRole("heading", {
        name: "저충격·저소음 서킷",
      })
    ).toBeTruthy();
    expect(
      screen.getAllByText("10분 · 매우 조용한 리셋").length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("15분 · 무도구 전신 협응").length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("20분 · 저소음 전신 기본").length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText("30분 · 저소음 전신 리듬").length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText(/소음 수준: 매우 낮음/).length).toBeGreaterThan(
      0
    );
    expect(
      screen.getAllByText(/점프·발 구르기 없이 작은 체중 이동/).length
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/점프·발 구르기·가구 충격 없음/).length
    ).toBeGreaterThan(0);
  });

  it("renders life-stage general guidance and the pre-exercise safety checklist", () => {
    render(createElement(Home));
    expect(
      screen.getAllByText("운동 시작 전 5가지 확인").length
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("고령층 일반 시작").length).toBeGreaterThan(0);
    expect(screen.getAllByText("산후 일반 안내").length).toBeGreaterThan(0);
    expect(
      screen.getAllByText(/개인 진단·치료·운동 처방이 아닌 일반 정보/).length
    ).toBeGreaterThan(0);
  });

  it("renders nutrition, hydration, and heat-exposure safety guidance after expanding wellness cards", () => {
    render(createElement(Home));
    ["운동 전후 식사", "사우나와 열 노출", "수분과 더운 날 활동"].forEach(
      title => {
        const card = screen
          .getByRole("heading", { name: title })
          .closest("article");
        expect(card).toBeTruthy();
        fireEvent.click(
          within(card!).getByRole("button", { name: "상세 가이드" })
        );
      }
    );
    expect(screen.getAllByText(/의료·영양 전문가 상담/).length).toBeGreaterThan(
      0
    );
    expect(screen.getAllByText(/실신감·혼란·심한 두통/).length).toBeGreaterThan(
      0
    );
    expect(screen.getAllByText(/심한 두통·실신감·혼란/).length).toBeGreaterThan(
      0
    );
  });

  it("saves local category, equipment, and environment preferences then applies them to explore and session design", () => {
    render(createElement(Home));
    // 프로필은 데스크톱 상단과 모바일 메뉴 양쪽에 있으므로 범위를 좁혀 고른다.
    const topbarActions = document.querySelector(
      ".topbar-actions"
    ) as HTMLElement;
    fireEvent.click(
      within(topbarActions).getByRole("button", { name: "내 프로필" })
    );
    fireEvent.change(screen.getByLabelText("선호 운동 종류"), {
      target: { value: "맨몸운동" },
    });
    fireEvent.change(screen.getByLabelText("선호 장비"), {
      target: { value: "bodyweight" },
    });
    fireEvent.change(screen.getByLabelText("주 활동 환경"), {
      target: { value: "outdoor" },
    });
    fireEvent.click(screen.getByRole("button", { name: "설정 저장" }));

    expect(
      JSON.parse(window.localStorage.getItem("fit-atlas-profile") ?? "{}")
    ).toMatchObject({
      preferredCategory: "맨몸운동",
      preferredEquipment: "bodyweight",
      preferredEnvironment: "outdoor",
    });
    expect(
      screen.getByRole("heading", { name: "30분 전신 균형 세션 · 야외·걷기" })
    ).toBeTruthy();

    const typeFilter = screen.getByRole("group", {
      name: "운동 종류 빠른 필터",
    });
    fireEvent.click(screen.getByRole("button", { name: "선호 조건 적용" }));
    expect(
      within(typeFilter)
        .getByRole("button", { name: "맨몸운동" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    fireEvent.click(
      screen.getByRole("button", { name: "부위·목적·난이도 상세 조건" })
    );
    expect(
      (screen.getByLabelText("장비 필터") as HTMLSelectElement).value
    ).toBe("장비 없음");
  });

  it("provides an accessible quick exercise-type filter that combines with existing filters and can reset", () => {
    render(createElement(Home));
    const typeFilter = screen.getByRole("group", {
      name: "운동 종류 빠른 필터",
    });
    const bodyweight = within(typeFilter).getByRole("button", {
      name: "맨몸운동",
    });

    expect(bodyweight.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(bodyweight);
    expect(bodyweight.getAttribute("aria-pressed")).toBe("true");
    expect(
      screen.getByRole("button", { name: "맨몸운동 조건 빼기" })
    ).toBeTruthy();
    expect(screen.getByLabelText("검색 결과 수").textContent).toMatch(/^\d+개/);

    fireEvent.click(
      screen.getByRole("button", { name: "부위·목적·난이도 상세 조건" })
    );
    fireEvent.change(screen.getByLabelText("장비 필터"), {
      target: { value: "장비 필요" },
    });
    expect(
      (screen.getByLabelText("장비 필터") as HTMLSelectElement).value
    ).toBe("장비 필요");
    expect(bodyweight.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "조건 초기화" }));
    expect(
      within(typeFilter)
        .getByRole("button", { name: "전체 보기" })
        .getAttribute("aria-pressed")
    ).toBe("true");
    expect(
      (screen.getByLabelText("장비 필터") as HTMLSelectElement).value
    ).toBe("전체");
  });

  it("sorts filtered exercise results from the accessible sort dropdown and resets to recommendations", () => {
    render(createElement(Home));
    const typeFilter = screen.getByRole("group", {
      name: "운동 종류 빠른 필터",
    });
    fireEvent.click(
      within(typeFilter).getByRole("button", { name: "요가·필라테스" })
    );

    fireEvent.click(
      screen.getByRole("button", { name: "부위·목적·난이도 상세 조건" })
    );
    const sort = screen.getByLabelText("정렬 기준") as HTMLSelectElement;
    expect(sort.value).toBe("recommended");
    fireEvent.change(sort, { target: { value: "duration" } });
    expect(sort.value).toBe("duration");
    expect(
      screen.getByRole("button", { name: "요가·필라테스 조건 빼기" })
    ).toBeTruthy();
    expect(screen.getByLabelText("검색 결과 수").textContent).toMatch(/^\d+개/);

    fireEvent.click(screen.getByRole("button", { name: "조건 초기화" }));
    expect(sort.value).toBe("recommended");
  });

  it("keeps detailed exercise filters out of the initial path until the user asks for them", () => {
    render(createElement(Home));
    const advanced = screen.getByRole("button", {
      name: "부위·목적·난이도 상세 조건",
    });
    expect(advanced.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByLabelText("부위 필터")).toBeNull();
    fireEvent.click(advanced);
    expect(advanced.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByLabelText("부위 필터")).toBeTruthy();
  });

  it("keeps sorting visible and explains active conditions with a direct empty-result reset", () => {
    render(createElement(Home));
    const sort = screen.getByLabelText("정렬 기준") as HTMLSelectElement;

    expect(sort.value).toBe("recommended");
    fireEvent.change(sort, { target: { value: "duration" } });
    expect(sort.selectedOptions[0]?.textContent).toBe("짧은 순");

    fireEvent.change(screen.getByLabelText("운동 검색"), {
      target: { value: "존재하지않는운동조건" },
    });
    expect(
      screen.getByRole("heading", { name: "일치하는 운동이 없습니다." })
    ).toBeTruthy();
    expect(screen.getByLabelText("적용된 탐색 조건").textContent).toContain(
      "존재하지않는운동조건"
    );

    fireEvent.click(screen.getByRole("button", { name: "모든 조건 초기화" }));
    expect((screen.getByLabelText("운동 검색") as HTMLInputElement).value).toBe(
      ""
    );
    expect(
      (screen.getByLabelText("정렬 기준") as HTMLSelectElement).value
    ).toBe("recommended");
    expect(
      screen.queryByRole("heading", { name: "일치하는 운동이 없습니다." })
    ).toBeNull();
  });

  it("keeps mobile quick navigation and direct session and ROM starts available", async () => {
    render(createElement(Home));
    const quickNav = screen.getByLabelText("모바일 빠른 이동");
    expect(within(quickNav).getByRole("link", { name: "루틴" })).toBeTruthy();
    expect(within(quickNav).getByRole("link", { name: "찾기" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /15분 집에서/ })).toBeTruthy();
    expect(screen.getByText(/준비 · 약/)).toBeTruthy();
    expect(screen.getByText(/주요 움직임 · 약/)).toBeTruthy();
    expect(screen.getByText(/마무리 · 약/)).toBeTruthy();
    expect(screen.getByLabelText("세션 구성 비중").textContent).toMatch(
      /분 · \d+%/
    );
    const sessionSection = document.getElementById("session");
    expect(sessionSection).toBeTruthy();
    fireEvent.click(
      within(sessionSection!).getByRole("button", { name: "기초 근력" })
    );
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: /30분 기초 근력 세션/ })
      ).toBeTruthy()
    );
    expect(
      screen.getByRole("button", { name: "이번 주 계획에 추가" })
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "운동 기록 열기" })).toBeTruthy();

    fireEvent.click(within(quickNav).getByRole("link", { name: "루틴" }));
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-session")
      ).toBe(true)
    );
    fireEvent.click(within(quickNav).getByRole("link", { name: "찾기" }));
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-explore")
      ).toBe(true)
    );
    const smallRom = screen.getByRole("button", { name: "가동 범위 작음" });
    fireEvent.click(smallRom);
    expect(smallRom.getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps exercise cards scannable before opening the detailed movement and evidence guidance", async () => {
    render(createElement(Home));
    const detailTrigger = screen.getAllByRole("button", {
      name: "자세·근거 보기",
    })[0];
    const card = detailTrigger.closest("article");
    expect(card).toBeTruthy();
    // 접힌 카드에는 종류·난이도·부위·장비 한 줄만 둔다.
    expect(
      card?.querySelector(".exercise-meta")?.textContent?.split(" · ").length
    ).toBe(4);
    expect(card?.querySelector(".exercise-detail")).toBeNull();
    expect(detailTrigger.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(detailTrigger);
    expect(card?.querySelector(".exercise-detail")).toBeTruthy();
    expect(
      within(card!).getByRole("button", { name: "간단히 보기" })
    ).toBeTruthy();
    expect(detailTrigger.getAttribute("aria-expanded")).toBe("true");
    expect(card?.querySelector(".english-name")?.textContent).toMatch(
      / · \d+.*(세트|회|분|초)/
    );
    fireEvent.click(
      within(card!).getByRole("button", { name: "같은 종류의 쉬운 운동" })
    );
    const typeFilter = screen.getByRole("group", {
      name: "운동 종류 빠른 필터",
    });
    const selectedType = within(typeFilter)
      .getAllByRole("button")
      .find(button => button.getAttribute("aria-pressed") === "true");
    expect(selectedType?.textContent).not.toBe("전체 보기");
  });

  it("adds atlas coordinates to exercise cards and exposes wellness details as an expandable reading region", () => {
    render(createElement(Home));
    const firstExerciseCard = screen
      .getAllByRole("button", { name: "자세·근거 보기" })[0]
      ?.closest("article");
    expect(firstExerciseCard?.getAttribute("data-atlas-index")).toBe("001");

    const wellnessCard = screen
      .getByRole("heading", { name: "운동 전후 식사" })
      .closest("article");
    expect(wellnessCard).toBeTruthy();
    const detailToggle = within(wellnessCard!).getByRole("button", {
      name: "상세 가이드",
    });
    expect(detailToggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(detailToggle);
    const detailId = detailToggle.getAttribute("aria-controls");
    expect(detailToggle.getAttribute("aria-expanded")).toBe("true");
    expect(detailId ? document.getElementById(detailId) : null).toBeTruthy();
  });

  it("keeps the selected body region explicit before moving from a related exercise to its detail", async () => {
    render(createElement(Home));
    const selector = screen.getByRole("group", { name: "근육 부위 다중 선택" });
    const back = within(selector).getByRole("button", { name: "등" });
    expect(back.getAttribute("aria-pressed")).toBe("true");
    const relatedList = document.querySelector(".anatomy-exercise-list");
    expect(relatedList?.querySelectorAll("button").length).toBeGreaterThan(0);

    const exercise = relatedList?.querySelector("button") as HTMLButtonElement;
    const name = exercise.querySelector("b")?.textContent;
    expect(name).toBeTruthy();
    fireEvent.click(exercise);
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-explore")
      ).toBe(true)
    );
    expect((screen.getByLabelText("운동 검색") as HTMLInputElement).value).toBe(
      name
    );
  });

  it("keeps the result count, selected-region comparison, and first-record outcome explicit", () => {
    render(createElement(Home));
    expect(screen.getByLabelText("검색 결과 수").textContent).toContain("990");
    const selector = screen.getByRole("group", { name: "근육 부위 다중 선택" });
    fireEvent.click(within(selector).getByRole("button", { name: "가슴" }));
    expect(
      screen.getByLabelText("선택 부위 운동 비교 요약").textContent
    ).toContain("함께 쓰는 운동");
    expect(
      within(screen.getByLabelText("첫 기록")).getByText(
        /다음부터 지난번 무게가 여기에 먼저 보입니다/
      )
    ).toBeTruthy();
  });

  it("keeps an empty progress dashboard focused on the weekly signal and first record action", () => {
    render(createElement(Home));
    expect(screen.getByText("이번 주 피로·통증·가동 범위")).toBeTruthy();
    const volumeChart = screen
      .getByRole("heading", { name: "최근 7일 볼륨" })
      .closest("div");
    expect(volumeChart).toBeTruthy();
    const firstRecord = screen.getByRole("button", { name: "첫 기록 남기기" });
    fireEvent.click(firstRecord);
    expect(screen.getByRole("dialog", { name: "운동 기록 추가" })).toBeTruthy();
  });

  it("keeps the wellness route and short recovery start available in the reading flow", () => {
    render(createElement(Home));
    const route = document.querySelector(".wellness-toc");
    expect(route?.querySelectorAll("button").length).toBeGreaterThan(0);
    // 짧은 5분 루틴이 누를 것 없이 처음부터 펼쳐져 있다.
    expect(screen.getByRole("heading", { name: "5분 자리 리셋" })).toBeTruthy();
    const durationSelector = screen.getByRole("group", {
      name: "앉은 자세 회복 루틴 시간 선택",
    });
    expect(
      within(durationSelector)
        .getByRole("button", { name: "5분" })
        .getAttribute("aria-pressed")
    ).toBe("true");
  });

  it("keeps recovery stages and what a weekly goal changes explicit", () => {
    render(createElement(Home));
    const recoveryStages = screen.getByLabelText("회복 프로토콜 단계");
    expect(within(recoveryStages).getByText("운동 전 준비")).toBeTruthy();
    expect(within(recoveryStages).getByText("부하 재개")).toBeTruthy();
    // 번호만 붙인 장식 대신, 목표를 누르면 무엇이 바뀌는지 알려 준다
    const plan = screen.getByRole("region", { name: "이번 주 계획" });
    expect(plan.textContent).toContain("목표를 바꾸면");
    expect(plan.textContent).toContain("완료한 세션은 그대로 둡니다");
  });

  it("feeds a changed weekly goal into the next session design", async () => {
    render(createElement(Home));
    const weeklyGoal = screen.getByRole("group", { name: "이번 주 운동 목표" });
    fireEvent.click(within(weeklyGoal).getByRole("button", { name: "근력" }));
    fireEvent.click(screen.getByRole("button", { name: /오늘 루틴/ }));
    await waitFor(() =>
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-session")
      ).toBe(true)
    );
    expect(
      document.querySelector(".session-plan-head h3")?.textContent
    ).toContain("기초 근력");
  });

  it("moves keyboard context to the active scene after mobile quick navigation", async () => {
    render(createElement(Home));
    fireEvent.click(
      within(screen.getByLabelText("모바일 빠른 이동")).getByRole("link", {
        name: "루틴",
      })
    );
    const sessionScene = document.getElementById("scene-session");
    await waitFor(() => {
      expect(
        document
          .querySelector(".site-shell")
          ?.classList.contains("scene-session")
      ).toBe(true);
      expect(document.activeElement).toBe(sessionScene);
    });
  });

  it("keeps the session plan separated into scannable coaching stages before save or log actions", () => {
    render(createElement(Home));
    const stages = document.querySelectorAll(".session-block");
    expect(stages.length).toBe(3);
    expect(
      Array.from(stages).map(
        stage => stage.querySelector(".small-label")?.textContent
      )
    ).toEqual(
      expect.arrayContaining([
        expect.stringContaining("준비"),
        expect.stringContaining("주요 움직임"),
        expect.stringContaining("마무리"),
      ])
    );
    expect(
      screen.getByRole("button", { name: "이번 주 계획에 추가" })
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "운동 기록 열기" })).toBeTruthy();
  });
});
