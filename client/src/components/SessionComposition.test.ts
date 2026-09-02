// @vitest-environment jsdom
import { createElement } from "react";
import * as ReactRuntime from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { SessionComposition } from "./SessionComposition";
import type { SessionBlock } from "@/lib/sessionBuilder";

Object.assign(globalThis, { React: ReactRuntime });

const mix = (warmup: number, main: number, finish: number): SessionBlock[] => [
  { label: "준비", minutes: warmup, items: [] },
  { label: "주요 움직임", minutes: main, items: [] },
  { label: "마무리", minutes: finish, items: [] },
];

describe("SessionComposition", () => {
  afterEach(() => cleanup());

  it("does not compare the mix against itself on first render", () => {
    render(createElement(SessionComposition, { blocks: mix(5, 18, 7) }));
    expect(document.querySelector(".session-composition-compare")).toBeNull();
    expect(document.querySelector(".session-composition-delta")).toBeNull();
  });

  it("stays quiet when a re-render carries the same mix", () => {
    const { rerender } = render(
      createElement(SessionComposition, { blocks: mix(5, 18, 7) })
    );
    rerender(createElement(SessionComposition, { blocks: mix(5, 18, 7) }));
    expect(document.querySelector(".session-composition-delta")).toBeNull();
  });

  it("shows what changed once the mix actually differs", () => {
    const { rerender } = render(
      createElement(SessionComposition, { blocks: mix(5, 18, 7) })
    );
    rerender(createElement(SessionComposition, { blocks: mix(3, 8, 4) }));
    const delta = document.querySelector(".session-composition-delta");
    expect(delta).not.toBeNull();
    expect(delta?.textContent).not.toContain("준비 0%p");
  });

  it("says the split held when only the exercises changed", () => {
    const withItems = (items: string[]): SessionBlock[] => [
      { label: "준비", minutes: 5, items },
      { label: "주요 움직임", minutes: 18, items },
      { label: "마무리", minutes: 7, items },
    ];
    const { rerender } = render(
      createElement(SessionComposition, { blocks: withItems(["A"]) })
    );
    rerender(createElement(SessionComposition, { blocks: withItems(["B"]) }));
    expect(
      document.querySelector(".session-composition-delta")?.textContent
    ).toContain("시간 배분은 그대로");
  });

  it("renders each block with its share of the session", () => {
    render(createElement(SessionComposition, { blocks: mix(5, 18, 7) }));
    const text = document.querySelector(".session-composition")?.textContent;
    expect(text).toContain("18분");
    expect(text).toContain("60%");
  });
});
