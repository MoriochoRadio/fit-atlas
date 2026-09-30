import { describe, expect, it } from "vitest";
import { exerciseDetails } from "./exerciseDetails";
import { exercises } from "./fitnessData";
import { josa, type JosaForm } from "./josa";

/**
 * 카탈로그 문장은 "{이름}을 마친 뒤", "{이름}은 …", "{부위}을 사용해" 같은 틀로 쓰여
 * "트레드밀 워밍업 워크을", "더블 케틀벨 스내치은 어깨을"처럼 받침과 맞지 않는 조사가
 * 3,375곳(444종목) 있었다. 생성 스크립트는 남아 있지 않아 데이터를 직접 고쳤고,
 * 같은 일이 다시 생기지 않도록 여기서 카탈로그 전체를 검사한다.
 */

/** 문장 틀에 부위 자리로 들어가는 말. catalogTypes 의 부위 7개 + 근육 이름. */
const bodyTerms = [
  "가슴",
  "등",
  "어깨",
  "팔",
  "코어",
  "둔근",
  "하체",
  "복부",
  "종아리",
  "대퇴사두근",
  "삼두근",
  "이두근",
  "햄스트링",
  "광배근",
  "전완",
  "승모근",
];
const forms: JosaForm[] = [
  "으로",
  "을",
  "를",
  "은",
  "는",
  "이",
  "가",
  "과",
  "와",
  "로",
];
const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const boundary = `(?=$|[\\s.,·:;!?)\\]'"’”…/])`;

function catalogTexts() {
  const texts: { id: string; text: string }[] = [];
  const walk = (id: string, value: unknown) => {
    if (typeof value === "string") texts.push({ id, text: value });
    else if (Array.isArray(value)) value.forEach(item => walk(id, item));
    else if (value && typeof value === "object")
      Object.entries(value).forEach(([key, item]) => {
        if (!["id", "url", "englishName"].includes(key)) walk(id, item);
      });
  };
  exercises.forEach(exercise => {
    walk(exercise.id, exercise);
    walk(exercise.id, exerciseDetails[exercise.id]);
  });
  return texts;
}

describe("catalog particles (조사)", () => {
  it("matches every particle after an exercise name or body part to its final consonant", () => {
    const terms = [...exercises.map(exercise => exercise.name), ...bodyTerms]
      .filter((term, index, all) => all.indexOf(term) === index)
      .sort((a, b) => b.length - a.length);
    const pattern = new RegExp(
      `(${terms.map(escape).join("|")})(${forms.join("|")})${boundary}`,
      "g"
    );
    const mismatches = catalogTexts().flatMap(({ id, text }) =>
      [...text.matchAll(pattern)]
        .filter(([, term, form]) => josa(term, form as JosaForm) !== form)
        .map(([whole]) => `${id}: ${whole}`)
    );
    expect(mismatches).toEqual([]);
  });

  it("has no 을/를 that disagrees with the word before it anywhere in the catalog", () => {
    // 이름·부위 목록에 없는 말도 을/를 만큼은 전부 본다. 동사 어미와 헷갈릴 일이 없는 조사다.
    const mismatches = catalogTexts().flatMap(({ id, text }) =>
      [
        ...text.matchAll(
          new RegExp(`([가-힣A-Za-z0-9]+)(을|를)${boundary}`, "g")
        ),
      ]
        .filter(([, word, form]) => josa(word, form as JosaForm) !== form)
        .map(([whole]) => `${id}: ${whole}`)
    );
    expect(mismatches).toEqual([]);
  });

  it("reads the cases QA reported correctly", () => {
    const finishOf = (id: string) => exerciseDetails[id].finish;
    expect(finishOf("treadmill-warmup-walk-easy")).toContain(
      "트레드밀 워밍업 워크를 마친 뒤"
    );
    expect(
      exercises.find(
        exercise => exercise.id === "verified-double-kettlebell-snatch"
      )?.description
    ).toMatch(/^더블 케틀벨 스내치는 /);
  });
});
