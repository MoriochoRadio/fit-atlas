<img src="docs/readme/banner.png" width="100%" alt="Fit Atlas — 운동 사전 990종 · 루틴 · 기록을 담은 브라우저 앱. 1인, 2026년 8 ~ 12월, AI 에이전트로 만들고 결과물을 검증 · 정리. 운동 990종(1,008종에서 강도 이름 항목 정리), 테스트 407개 통과(60개 파일, 2026-12-24 실행), 16연속 배포 실패 복구(GitHub Actions 기록 기준). 오른쪽은 운동 찾기 화면">

<div align="center">

[![Deploy](https://github.com/MoriochoRadio/fit-atlas/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/MoriochoRadio/fit-atlas/actions/workflows/deploy-pages.yml) ![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white) ![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black) ![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white) ![Vitest](https://img.shields.io/badge/Vitest-3-6E9F18?logo=vitest&logoColor=white)

**바로 보기 → [moriochoradio.github.io/fit-atlas](https://moriochoradio.github.io/fit-atlas/)**

**한국어** | [English](README.en.md)

</div>

> [!IMPORTANT]
> 1인 개인 프로젝트입니다. 앱 초안은 AI 에이전트(Manus)가 만들었고 그 결과물을 Claude와 함께 검증 · 정리한 뒤 2026-12에 화면을 다시 짰으며, 내가 한 일과 AI가 한 일은 [아래](#ai와-나눈-일)에 나눠 적었습니다. 일반적인 운동 정보를 담은 앱이며 의료 진단 · 치료를 대신하지 않고, 기록은 쓰는 브라우저에만 저장됩니다.

## 한눈에 보기

<table>
<tr><th width="110" align="left">기획 의도</th><td>운동을 찾는 일부터 순서를 짜고 기록하고 회복을 살피는 일까지 한 앱에 담자</td></tr>
<tr><th align="left">기간 · 인원</th><td>2026.08 ~ 12 (커밋이 있는 날은 14일) · 1인 · 개인 프로젝트</td></tr>
<tr><th align="left">기술</th><td>TypeScript · React 19 · Vite 7 · Tailwind CSS 4 · Vitest · GitHub Actions · GitHub Pages</td></tr>
<tr><th align="left">내 역할</th><td><b>요구사항을 정해 AI 에이전트에게 맡김, 화면을 보고 고칠 점을 지적, 고친 결과를 실행해 확인한 뒤 반영하고 테스트 · 배포 결과를 확인</b></td></tr>
<tr><th align="left">주요 결과</th><td>운동 <b>990종</b>과 화면 6개를 담은 사이트가 GitHub Pages에서 열림 (2026-12-24 확인)<br>배포 <b>16회 연속 실패</b>(GitHub Actions 기록 기준)의 원인을 Claude와 함께 찾아 복구, 복구한 실행부터 23회 중 21회 성공 (2026-12-24 기준)<br>타입 검사 · 테스트 <b>407개</b>(60개 파일) · 빌드 통과 (2026-12-24 실행)</td></tr>
</table>

<p align="center">
<a href="#1-왜-만들었나">왜 만들었나</a> ·
<a href="#2-무엇을-하나">무엇을 하나</a> ·
<a href="#3-어떻게-만들었나">어떻게 만들었나</a> ·
<a href="#4-결과와-한계">결과와 한계</a> ·
<a href="#5-리뷰">리뷰</a> ·
<a href="#코드와-실행">코드와 실행</a>
</p>

## 1. 왜 만들었나

운동을 시작할 때 막히는 것은 의지가 아니라 정보의 형태라고 보았습니다. 무엇이 내 수준에 맞는지, 어느 근육을 쓰는지, 어디가 아프면 멈춰야 하는지가 흩어져 있고, 무엇을 할지 모르는 단계에서는 기록부터 시작하기 어렵습니다([이전 README](docs/프로젝트_기록.md)의 '왜 만들었나', 앱을 만든 뒤인 2026-09-02에 적음). 요구사항 문서에도 운동 사전 · 자세와 주의 사항 · 개인화 · 기록 · 회복 안내가 한 앱의 범위로 적혀 있습니다([요구사항 대조](docs/qa_requirements.md), 2026-08-19 기준).

| 문제 | 지금은 | 이 프로젝트는 |
|---|---|---|
| **흩어진&nbsp;정보** | 운동마다 자세 · 쓰는 근육 · 주의할 점을 따로 찾아봐야 함 | 990종을 이름 · 부위 · 장비로 찾고, 운동마다 자세 단서 · 쓰는 근육 · 자주 하는 실수 · 참고 링크를 한 장에 모음 |
| **시작&nbsp;단계** | 무엇을 할지 정하지 못하면 기록도 시작하기 어려움 | 목표 · 장소 · 시간(15 · 30 · 45분)을 고르면 준비 · 주요 움직임 · 마무리 순서를 짜 줌 |
| **계정과&nbsp;서버** | 로그인해야 기록이 저장되고 서버 · DB가 있어야 도는 구조였음 (이 앱의 첫 구조, 2026-08-13 ~ 14 커밋) | 로그인 · 서버 없이 브라우저에 저장하고 JSON 파일로 백업 · 가져오기 (둘째 날 커밋 `b3afeaa`에서 정적 앱으로 바뀜) |

## 2. 무엇을 하나

운동 이름이나 부위를 넣으면 맞는 운동과 자세 안내가 나오고, 목표 · 장소 · 시간을 고르면 그날 할 순서가 나옵니다. 기록을 남기면 종목별 지난번 값과 변화 그래프로 돌아옵니다. 화면은 오늘 · 루틴 · 운동 찾기 · 부위 지도 · 내 기록 · 회복 여섯 개입니다.

<img src="docs/readme/screens.png" width="100%" alt="휴대폰 화면 네 장. 1 운동 찾기: 푸쉬업으로 검색해 31개가 나온 목록. 2 루틴: 30분 전신 균형 세션, 준비 5분 · 주요 움직임 18분 · 마무리 7분과 종목마다 기록 버튼. 3 오늘: 종목별 지난번 무게와 한 번 눌러 저장하는 체크 버튼. 4 내 기록: 종목마다 숫자 두 칸(왼쪽 최근 · 오른쪽 최고, 열 제목은 화면 위로 넘어가 보이지 않음)과 바벨 백 스쿼트 70 → 80kg 변화 그래프. 3 · 4번은 예시 기록 13건을 넣고 찍은 화면">

| 쓰는 사람 | 할 수 있는 일 |
|---|---|
| **운동을 시작하려는 사람** | 부위 · 목적 · 난이도 · 장비로 좁혀 찾고, 쉬운 변형과 자주 하는 실수를 함께 봄 |
| **운동을 기록하는 사람** | 지난번 무게를 보고 한 번 눌러 저장하고, 종목별 최근 · 최고 값과 월별 캘린더로 돌아봄 |
| **오래 앉아 있는 사람** | 5분 · 10분 회복 루틴과 영양 · 수면 안내를 봄 |

## 3. 어떻게 만들었나

앱 초안은 AI 에이전트 Manus가 만들었고, 그 결과물을 Claude와 함께 배포 기록 · 화면 · 숫자로 점검해 찾은 문제를 고쳤고, 2026-12에는 화면과 스타일을 기록 중심으로 다시 짰습니다. `main`에 올리면 GitHub Actions가 타입 검사 · 테스트 · 빌드를 거쳐 GitHub Pages에 배포하며, 앱은 서버 없이 브라우저 안에서만 돕니다.

```mermaid
flowchart LR
    A[요구사항<br/>사전 · 루틴 · 기록 · 회복] --> B[Manus<br/>앱 초안 · 커밋 160개]
    B --> C[Claude와 점검 · 정리 · 개편<br/>커밋 59개]
    C --> D[실행해 확인 · 반영<br/>테스트 · 화면]
    D --> E[검사 · 테스트 · 빌드<br/>GitHub Actions]
    E --> F[GitHub Pages<br/>정적 사이트]
    F --> G[브라우저<br/>기록은 localStorage]
    classDef mine fill:#FFFFFF,stroke:#C8322B,stroke-width:3px,color:#C8322B
    classDef plain fill:#FFFFFF,stroke:#9AA0A8,stroke-width:1px,color:#2B3038
    class A,D mine
    class B,C,E,F,G plain
```

<p align="center"><sub>빨간 굵은 테두리 = 내가 정하고 확인한 단계 · 회색 = AI 도구와 자동화가 맡은 단계 · 전체 커밋 234개 중 나머지 15개는 자동화 계정 명의 (2026-12-24 기준)</sub></p>

### AI와 나눈 일

| | 맡은 일 |
|---|---|
| **AI&nbsp;코딩&nbsp;도구** | Manus: 화면 · 운동 카탈로그 · 테스트 · 문서까지 앱 초안 전체 (커밋 160개, 2026-08-13 ~ 21)<br>Claude: 정리 단계의 원인 분석과 코드 수정, 2026-12의 화면 · 스타일 전면 개편, 테스트 추가(34 → 60개 파일) (커밋 59개, 모두 공동 작성 표시) |
| **나** | 요구사항을 정해 AI 에이전트에게 맡김, 화면을 보고 고칠 점을 지적, 고친 결과를 실행해 확인한 뒤 반영하고 테스트 · 배포 결과를 확인, 저장소 공개와 GitHub Pages 설정 |

<table>
<tr><th width="70" align="left">상황</th><td>에이전트의 커밋 메시지 16개에는 모두 타입 검사 · 테스트 · 빌드를 마쳤다고 적혀 있었지만, GitHub Actions 기록에서는 같은 커밋들의 배포가 <b>16회 연속 실패</b>(2026-08-21)하고 있었습니다. 에이전트가 한 디자인 개편을 포함한 변경이 사이트에 올라가지 않은 상태였습니다.</td></tr>
<tr><th align="left">한 일</th><td>Claude와 함께 Actions 기록을 확인해 원인을 찾았습니다. 작은 화면 조각 12개(합쳐 31.7 kB)를 따로 불러오게 쪼갠 변경이 테스트 2건을 깨뜨리고 있어 이를 되돌리고, 용량이 큰 운동 목록 묶음과 그림 저장 라이브러리만 늦게 불러오게 남겼습니다(원인과 수치는 복구 커밋 <code>d1a0d73</code>의 기록 기준).</td></tr>
<tr><th align="left">결과</th><td>2026-08-25에 배포가 다시 통과했고, 그 복구 실행부터 <b>23회 중 21회가 성공</b>했습니다(2026-12-24 기준). 실패한 2회는 모두 다음 실행에서 통과했습니다.</td></tr>
</table>

## 4. 결과와 한계

| 항목 | 결과 |
|---|---|
| 배포된 사이트 | 주소가 열리고 첫 화면이 보임 · 같은 커밋을 로컬에서 빌드해 화면 6개를 확인 (2026-12-24) |
| 운동 카탈로그 | **990종** · 9개 분류. 공개 운동 데이터(free-exercise-db)를 바탕으로 한 534종 + 에이전트가 작성한 456종 |
| 자동 검사 | 타입 검사 · 테스트 **407개**(60개 파일) · 빌드 통과 (2026-12-24, Node.js 24에서 실행) |
| 배포 기록 | 전체 156회 중 성공 109회 · 실패 47회, 복구한 2026-08-25 실행부터는 23회 중 21회 성공 (2026-12-24, 이 README를 올리기 전 기준). 가장 긴 연속 실패는 16회이며, 복구 커밋 제목과 이전 기록의 "33회"는 당시 적은 값으로 Actions 기록에서는 재현되지 않음 |
| 정리 전 → 후 | 운동 수 1,008 → **990**(이름에 강도만 붙인 항목 정리) · 중복 데이터 29,448줄 삭제 · 스타일 원문 299 kB → 113 kB · "푸쉬업" 검색 0건(커밋 기록) → 31건 |

> [!WARNING]
> **한계** — 기록은 쓰는 브라우저에만 있어 기기를 바꾸면 백업 파일로 옮겨야 합니다. 운동 설명은 공개 지침과 공개 데이터를 바탕으로 AI 에이전트가 쓴 것이고, 전문가가 검수한 기록은 저장소에 없습니다. 운동마다 붙은 참고 링크 990개는 주소가 15가지뿐이며 그중 917개가 일반 지침 두 페이지를 가리킵니다. 동작 영상이 없고, 맞춤 제안은 정해 둔 규칙으로만 하며, 실제 사용자가 써 본 결과는 재지 않았습니다.

## 5. 리뷰

커밋 메시지에 테스트를 마쳤다고 적혀 있어도 배포가 되고 있는지는 따로 봐야 했고, **커밋 메시지는 증거가 아니라는 것**을 배웠습니다. 1,008종 가운데 235개가 이름에 강도만 붙인 항목이었고, 겹치는 18개를 빼고 나머지 이름을 바로잡으니 990종이 된 것처럼, 숫자는 직접 세어 보기 전까지 알 수 없다는 것도 익혔습니다.

**다시 한다면** 에이전트에게 맡기는 첫날부터 배포 성공을 완료 조건으로 걸고, 커밋 메시지가 아니라 Actions 실행 결과로 확인하겠습니다.

## 코드와 실행

| 위치 | 내용 |
|---|---|
| [`client/src/pages/Home.tsx`](client/src/pages/Home.tsx) · [`client/src/components/scenes/`](client/src/components/scenes/) | 화면 여섯 개와 상태 연결 |
| [`client/src/lib/`](client/src/lib/) | 운동 카탈로그 11개 파일(`catalogPage01 ~ 11.ts`), 검색 · 루틴 · 기록 · 백업 로직과 그 테스트(60개 파일 중 51개) |
| [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) | 타입 검사 → 테스트 → 빌드 → GitHub Pages 배포 |
| [`docs/`](docs/) | 요구사항 대조표와 운동 콘텐츠의 출처 문서 |

```bash
pnpm install
pnpm dev                                # 개발 서버 — 터미널에 뜨는 주소로 열기
pnpm check && pnpm test && pnpm build   # 타입 검사 · 테스트 · 빌드
```

Node.js 24와 pnpm 10.4.1(배포 워크플로와 같은 버전)에서 설치 · 개발 서버 · 검사 · 테스트 · 빌드를 확인했습니다(2026-12-24). API 키와 서버는 필요 없습니다.

## 더 보기

| 문서 | 내용 |
|---|---|
| [프로젝트&nbsp;기록&nbsp;전체](docs/프로젝트_기록.md) | 이전 README 전체 (기능 상세 · 데이터와 백업 · 배포 방법 · 프로젝트 구조 · 회고) |
| [요구사항&nbsp;대조](docs/qa_requirements.md) | 처음 요구사항과 구현을 맞춰 본 표 (2026-08-19 기준, 운동 수는 당시 값) |
| [콘텐츠&nbsp;모델](docs/content_model.md) · [출처&nbsp;목록](docs/research_sources.md) | 운동 · 회복 항목의 데이터 형식과 참고한 공개 지침 |
| [개발&nbsp;기록&nbsp;보관](https://github.com/MoriochoRadio/fit-atlas/tree/docs/archive) | Manus로 만들던 시기의 진행 기록 · QA 보고 (`docs/archive` 브랜치) |

<sub>일반 운동 정보이며 의료 진단 · 치료를 대신하지 않음 · 운동 데이터 일부는 free-exercise-db, 지침은 WHO · CDC · ACSM 등의 공개 자료 · MIT License</sub>
