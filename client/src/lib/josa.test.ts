import { describe, expect, it } from "vitest";
import { hasFinalConsonant, josa, withJosa } from "./josa";

describe("josa", () => {
  it("picks 을/를 by whether the word ends in a consonant", () => {
    expect(withJosa("푸시업", "을")).toBe("푸시업을");
    expect(withJosa("바벨 백 스쿼트", "을")).toBe("바벨 백 스쿼트를");
    expect(withJosa("레그 프레스", "을")).toBe("레그 프레스를");
    expect(withJosa("데드 버그", "을")).toBe("데드 버그를");
  });

  it("picks 이/가 and 은/는 the same way", () => {
    expect(withJosa("어깨", "이")).toBe("어깨가");
    expect(withJosa("무릎", "이")).toBe("무릎이");
    expect(withJosa("매트", "은")).toBe("매트는");
    expect(withJosa("덤벨", "은")).toBe("덤벨은");
  });

  it("treats a ㄹ ending as taking 로, not 으로", () => {
    expect(withJosa("덤벨", "으로")).toBe("덤벨로");
    expect(withJosa("케틀벨", "으로")).toBe("케틀벨로");
    expect(withJosa("매트", "으로")).toBe("매트로");
  });

  it("uses 로 after a vowel and 으로 after any other consonant", () => {
    expect(withJosa("범위 줄이기", "으로")).toBe("범위 줄이기로");
    expect(withJosa("의자 스쿼트", "으로")).toBe("의자 스쿼트로");
    expect(withJosa("중량 낮춤", "으로")).toBe("중량 낮춤으로");
  });

  it("looks past a closing parenthesis to the last spoken syllable", () => {
    expect(withJosa("체스트 푸시(복수 응답)", "을")).toBe(
      "체스트 푸시(복수 응답)을"
    );
    expect(withJosa("푸시업(좁은 손)", "을")).toBe("푸시업(좁은 손)을");
    expect(withJosa("시소 프레스(교대)", "을")).toBe("시소 프레스(교대)를");
  });

  it("reads a trailing digit the way it is spoken", () => {
    expect(withJosa("랜드마인 180", "을")).toBe("랜드마인 180을");
    expect(withJosa("스쿼트 2", "을")).toBe("스쿼트 2를");
    expect(withJosa("인터벌 4", "을")).toBe("인터벌 4를");
  });

  it("reads a trailing letter the way it is spoken", () => {
    expect(withJosa("스미스 머신 RDL", "을")).toBe("스미스 머신 RDL을");
    expect(withJosa("스미스 머신 RDL", "으로")).toBe("스미스 머신 RDL로");
    expect(withJosa("워리어 II", "을")).toBe("워리어 II를");
    expect(withJosa("TRX 로우", "을")).toBe("TRX 로우를");
  });

  it("keeps the unit-style words in progress summaries correct", () => {
    expect(withJosa("50kg", "을")).toBe("50kg을");
    expect(withJosa("20회", "을")).toBe("20회를");
  });

  it("reports whether a word ends in a consonant", () => {
    expect(hasFinalConsonant("푸시업")).toBe(true);
    expect(hasFinalConsonant("스쿼트")).toBe(false);
    expect(hasFinalConsonant("버그")).toBe(false);
    expect(hasFinalConsonant("···")).toBeNull();
  });

  it("falls back to the consonant form when there is nothing to read", () => {
    expect(josa("", "을")).toBe("을");
    expect(josa("—", "이")).toBe("이");
  });
});
