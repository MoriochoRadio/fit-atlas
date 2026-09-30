// @vitest-environment jsdom
import { createElement } from "react";
import * as ReactRuntime from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { SeatedRecoveryPanel } from "./GuidancePanels";
import {
  defaultDailyCheckin,
  getCheckinRecommendation,
} from "@/lib/dailyCheckin";

Object.assign(globalThis, { React: ReactRuntime });

function renderWithHistory(
  reflections: ["lighter" | "same" | "pause", "lighter" | "same" | "pause"]
) {
  const [latest, previous] = reflections;
  window.localStorage.setItem(
    "fit-atlas-wellness-preferences",
    JSON.stringify({
      recoveryHistory: [
        {
          duration: 5,
          completedOn: "2026-09-29",
          completedAt: "2026-09-29T09:00:00.000Z",
          reflection: previous,
          note: "",
        },
        {
          duration: 5,
          completedOn: "2026-09-30",
          completedAt: "2026-09-30T09:00:00.000Z",
          reflection: latest,
          note: "",
        },
      ],
    })
  );
  render(
    createElement(SeatedRecoveryPanel, {
      duration: 5,
      onDuration: vi.fn(),
      recommendation: getCheckinRecommendation(defaultDailyCheckin),
      recoveryContext: "none",
      onExplore: vi.fn(),
      onBuildSession: vi.fn(),
    })
  );
}

describe("recovery history change sentence", () => {
  beforeEach(() => window.localStorage.clear());
  afterEach(() => cleanup());

  it("uses 으로 after a label ending in a consonant (가벼워짐·비슷함)", () => {
    renderWithHistory(["lighter", "same"]);
    expect(document.body.textContent).toContain(
      "직전 비슷함 → 최근 가벼워짐으로 바뀌었습니다."
    );
    cleanup();
    window.localStorage.clear();
    renderWithHistory(["same", "pause"]);
    expect(document.body.textContent).toContain(
      "직전 쉬어가기 → 최근 비슷함으로 바뀌었습니다."
    );
  });

  it("keeps 로 after a label ending in a vowel (쉬어가기)", () => {
    renderWithHistory(["pause", "lighter"]);
    expect(document.body.textContent).toContain(
      "직전 가벼워짐 → 최근 쉬어가기로 바뀌었습니다."
    );
  });
});
