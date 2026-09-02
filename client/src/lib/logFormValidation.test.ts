import { describe, expect, it } from "vitest";
import { hasLogFormErrors, validateLogForm } from "./logFormValidation";
import { emptyLogFormValues, type LogFormValues } from "./logFormDefaults";

const today = "2026-09-02";
const valid: LogFormValues = {
  ...emptyLogFormValues,
  date: today,
  exercise: "바벨 백 스쿼트",
};

describe("validateLogForm", () => {
  it("attaches the right Korean particle to each field name", () => {
    expect(validateLogForm({ ...valid, sets: "0" }, today).sets).toContain(
      "세트는"
    );
    expect(validateLogForm({ ...valid, load: "-1" }, today).load).toContain(
      "중량은"
    );
    expect(validateLogForm({ ...valid, minutes: "" }, today).minutes).toContain(
      "운동 시간을"
    );
  });

  it("accepts a well-formed entry", () => {
    expect(validateLogForm(valid, today)).toEqual({});
    expect(hasLogFormErrors(validateLogForm(valid, today))).toBe(false);
  });

  it("names the specific field that is out of range", () => {
    const errors = validateLogForm({ ...valid, sets: "0" }, today);
    expect(Object.keys(errors)).toEqual(["sets"]);
    expect(errors.sets).toContain("1–30");
  });

  it("reports every bad field at once rather than only the first", () => {
    const errors = validateLogForm(
      { ...valid, sets: "0", reps: "-5", intensity: "99" },
      today
    );
    expect(Object.keys(errors).sort()).toEqual(["intensity", "reps", "sets"]);
  });

  it("rejects a future date but allows a past one", () => {
    expect(
      validateLogForm({ ...valid, date: "2026-09-03" }, today).date
    ).toContain("지난 날짜");
    expect(
      validateLogForm({ ...valid, date: "2026-08-01" }, today).date
    ).toBeUndefined();
  });

  it("asks for an integer where fractions make no sense", () => {
    expect(validateLogForm({ ...valid, sets: "2.5" }, today).sets).toContain(
      "정수"
    );
    // 중량은 소수를 허용한다
    expect(
      validateLogForm({ ...valid, load: "42.5" }, today).load
    ).toBeUndefined();
  });

  it("treats an empty numeric field as missing rather than zero", () => {
    expect(validateLogForm({ ...valid, minutes: "" }, today).minutes).toContain(
      "숫자"
    );
  });

  it("ignores distance when it is left blank", () => {
    expect(
      validateLogForm({ ...valid, distance: "" }, today).distance
    ).toBeUndefined();
  });

  it("checks distance against the unit that was chosen", () => {
    expect(
      validateLogForm({ ...valid, distance: "600", distanceUnit: "km" }, today)
        .distance
    ).toContain("500");
    expect(
      validateLogForm({ ...valid, distance: "600", distanceUnit: "m" }, today)
        .distance
    ).toBeUndefined();
  });

  it("rejects a non-positive distance", () => {
    expect(
      validateLogForm({ ...valid, distance: "0" }, today).distance
    ).toContain("0보다");
  });
});
