// @vitest-environment jsdom
import { createElement } from "react";
import * as ReactRuntime from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ExerciseCard } from "./ExerciseCard";
import { catalogPage01 } from "@/lib/catalogPage01";

Object.assign(globalThis, { React: ReactRuntime });

const { exercise, detail } = catalogPage01[0];

function renderCard() {
  render(
    createElement(ExerciseCard, {
      exercise,
      detail,
      index: 0,
      today: "2026-12-23",
      onLog: () => undefined,
      isFavorite: false,
      onToggleFavorite: () => undefined,
      onViewed: () => undefined,
      onAlt: () => undefined,
    })
  );
  const expand = screen.getByRole("button", { name: /자세·근거 보기/ });
  fireEvent.click(expand);
}

describe("ExerciseCard movement map", () => {
  afterEach(() => cleanup());

  it("does not print the stage cue that the lists below already carry", () => {
    renderCard();
    const stages = [...document.querySelectorAll(".ascii-stages article")];
    expect(stages.length).toBeGreaterThan(0);
    for (const stage of stages) {
      const cue = stage
        .querySelector("pre")
        ?.getAttribute("aria-label")
        ?.split(": ")
        .slice(1)
        .join(": ");
      expect(cue).toBeTruthy();
      // 화면 텍스트에는 같은 문장이 다시 나오지 않는다
      expect(stage.textContent).not.toContain(cue as string);
    }
  });

  it("still describes each stage for a screen reader", () => {
    renderCard();
    const labels = [...document.querySelectorAll(".ascii-stages pre")].map(
      node => node.getAttribute("aria-label") ?? ""
    );
    expect(labels).toHaveLength(3);
    expect(labels.every(label => label.includes("ASCII 도식: "))).toBe(true);
    expect(
      labels.every(label => label.split("ASCII 도식: ")[1].length > 3)
    ).toBe(true);
  });

  it("keeps the full setup and form-cue lists intact", () => {
    renderCard();
    const listAfter = (label: string) => {
      const heading = [...document.querySelectorAll(".small-label")].find(
        node => node.textContent?.trim() === label
      );
      let sibling = heading?.nextElementSibling ?? null;
      while (sibling && !/^(OL|UL)$/.test(sibling.tagName))
        sibling = sibling.nextElementSibling;
      return sibling ? [...sibling.querySelectorAll("li")] : [];
    };
    expect(listAfter("시작 자세").length).toBeGreaterThan(0);
    expect(listAfter("자세 단서").length).toBeGreaterThan(0);
  });
});
