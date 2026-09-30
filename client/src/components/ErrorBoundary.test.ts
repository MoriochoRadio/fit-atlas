// @vitest-environment jsdom
import { createElement } from "react";
import * as ReactRuntime from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import ErrorBoundary from "./ErrorBoundary";

Object.assign(globalThis, { React: ReactRuntime });

function Broken(): never {
  throw new TypeError("Cannot read properties of null (reading 'minutes')");
}

describe("ErrorBoundary", () => {
  beforeEach(() => {
    window.localStorage.clear();
    // React가 잡은 오류를 콘솔에 다시 찍는 것은 이 테스트에서 소음일 뿐이다.
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("explains the failure in Korean without dumping a stack trace", () => {
    render(createElement(ErrorBoundary, null, createElement(Broken)));

    expect(
      screen.getByRole("heading", { name: "화면을 표시하지 못했습니다" })
    ).toBeTruthy();
    expect(document.body.textContent).not.toContain("An unexpected error");
    expect(document.querySelector("pre")).toBeNull();
    expect(screen.getByRole("button", { name: /백업 받기/ })).toBeTruthy();
  });

  it("clears only this app's data on this device after the user confirms", () => {
    window.localStorage.setItem("fit-atlas-logs", "[null]");
    window.localStorage.setItem("fit-atlas-profile", "{}");
    window.localStorage.setItem("theme", "light");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(createElement(ErrorBoundary, null, createElement(Broken)));

    fireEvent.click(
      screen.getByRole("button", { name: /이 기기 데이터 초기화/ })
    );

    expect(confirm).toHaveBeenCalled();
    expect(window.localStorage.getItem("fit-atlas-logs")).toBeNull();
    expect(window.localStorage.getItem("fit-atlas-profile")).toBeNull();
    expect(window.localStorage.getItem("theme")).toBe("light");
  });

  it("keeps the data when the user cancels the reset", () => {
    window.localStorage.setItem("fit-atlas-logs", "[]");
    vi.spyOn(window, "confirm").mockReturnValue(false);
    render(createElement(ErrorBoundary, null, createElement(Broken)));

    fireEvent.click(
      screen.getByRole("button", { name: /이 기기 데이터 초기화/ })
    );

    expect(window.localStorage.getItem("fit-atlas-logs")).toBe("[]");
  });
});
