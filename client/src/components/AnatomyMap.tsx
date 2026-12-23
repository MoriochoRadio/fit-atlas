import type { BodyRegion } from "@/lib/catalogTypes";

type MuscleRoles = { primary: BodyRegion[]; supporting: BodyRegion[] } | null;

/**
 * 몸 오른쪽 절반(가운데가 x=0)만 그리고 왼쪽은 뒤집어 쓴다. 앞면은 x=75, 뒷면은 x=225.
 * 돌려 보는 그림이었을 때는 어깨·엉덩이가 화면 뒤로 숨어 한 번에 두 면을 볼 수 없었다.
 */
const shoulder =
  "M34 71 C45 69 53 78 54 90 C54 98 51 104 47 107 C41 98 37 88 34 80 Z";
const arm =
  "M46 110 C52 106 56 111 58 121 C60 132 60 139 57 143 C50 142 46 128 46 110 Z M53 148 C59 144 64 152 66 166 C68 179 68 188 65 195 L60 195 C55 181 52 165 53 148 Z";
const calf =
  "M11 299 C20 293 30 303 29 322 C28 342 20 357 17 371 L11 371 C9 346 7 320 11 299 Z";

const muscles: {
  region: BodyRegion;
  label: string;
  front?: string;
  back?: string;
}[] = [
  {
    region: "가슴",
    label: "대흉근",
    front:
      "M2 80 C10 75 24 73 32 80 C37 90 35 101 27 107 C17 111 6 109 2 105 Z",
  },
  { region: "어깨", label: "삼각근", front: shoulder, back: shoulder },
  { region: "팔", label: "상완근", front: arm, back: arm },
  {
    region: "코어",
    label: "복직근",
    front:
      "M2 111 C10 114 18 114 24 111 C28 124 27 144 25 160 C22 177 13 189 2 196 Z",
  },
  {
    region: "등",
    label: "광배근",
    back: "M2 62 C9 68 21 71 31 76 C37 88 37 105 33 119 C28 140 18 158 2 170 Z",
  },
  {
    region: "둔근",
    label: "둔근",
    back: "M2 186 C13 177 30 181 34 196 C37 211 31 221 18 223 C8 223 3 217 2 209 Z",
  },
  {
    region: "하체",
    label: "대퇴·종아리",
    front: `M5 204 C14 196 31 198 34 212 C37 236 33 264 27 284 C21 291 12 289 9 281 C5 256 3 228 5 204 Z ${calf}`,
    back: `M5 227 C14 231 27 229 35 221 C37 245 33 268 28 286 C21 291 12 289 9 281 C6 262 4 244 5 227 Z ${calf}`,
  },
];

function Mannequin() {
  return (
    <g className="body-figure">
      <ellipse cx="0" cy="30" rx="17" ry="21" />
      <path className="body-limb" strokeWidth="18" d="M0 48 L0 70" />
      <path d="M-34 70 C-20 64 20 64 34 70 C44 76 38 104 33 122 C29 142 28 158 34 190 C36 206 24 212 0 212 C-24 212 -36 206 -34 190 C-28 158 -29 142 -33 122 C-38 104 -44 76 -34 70 Z" />
      {[1, -1].map(side => (
        <g key={side} transform={`scale(${side} 1)`}>
          <path className="body-limb" strokeWidth="23" d="M42 83 L53 140" />
          <path className="body-limb" strokeWidth="17" d="M54 142 L63 196" />
          <path className="body-limb" strokeWidth="12" d="M64 200 L66 214" />
          <path className="body-limb" strokeWidth="33" d="M19 208 L18 280" />
          <path className="body-limb" strokeWidth="23" d="M18 284 L15 366" />
          <path className="body-limb" strokeWidth="13" d="M15 374 L20 381" />
        </g>
      ))}
    </g>
  );
}

/** 세 단계: 최근 7일에 안 씀 · 조금 · 많이(6세트 이상) */
function activityLevel(sets: number) {
  if (!sets) return "";
  return sets >= 6 ? "is-worked-more" : "is-worked";
}

export function AnatomyMap({
  selectedRegions,
  onToggleRegion,
  muscleRoles,
  setsByRegion,
}: {
  selectedRegions: BodyRegion[];
  onToggleRegion: (region: BodyRegion) => void;
  muscleRoles?: MuscleRoles;
  setsByRegion: ReadonlyMap<BodyRegion, number>;
}) {
  return (
    <div className="body-map" role="group" aria-label="앞뒤 근육 지도">
      <svg viewBox="0 0 300 412">
        <g transform="translate(75 0)">
          <Mannequin />
        </g>
        <g transform="translate(225 0)">
          <Mannequin />
        </g>
        {muscles.map(({ region, label, front, back }) => {
          const selected = selectedRegions.includes(region);
          const sets = setsByRegion.get(region) ?? 0;
          const role = muscleRoles?.primary.includes(region)
            ? "is-primary"
            : muscleRoles?.supporting.includes(region)
              ? "is-supporting"
              : "";
          return (
            <g
              key={region}
              className={[
                "muscle-zone",
                activityLevel(sets),
                selected ? "is-active" : "",
                role,
              ]
                .filter(Boolean)
                .join(" ")}
              role="button"
              tabIndex={0}
              aria-pressed={selected}
              aria-label={`${region} ${label} ${selected ? "선택 해제" : "선택"}`}
              onClick={() => onToggleRegion(region)}
              onKeyDown={event => {
                if (event.key !== "Enter" && event.key !== " ") return;
                event.preventDefault();
                onToggleRegion(region);
              }}
            >
              {(
                [
                  [front, 75],
                  [back, 225],
                ] as const
              ).map(([shape, x]) =>
                shape
                  ? [1, -1].map(side => (
                      <g
                        key={`${x}-${side}`}
                        transform={`translate(${x} 0) scale(${side} 1)`}
                      >
                        {/* 보이지 않는 넓은 테두리까지 눌린다. 어깨는 폭이 20 남짓이라
                            손가락으로는 잘 안 맞았다. */}
                        <path className="muscle-hit" d={shape} />
                        <path className="muscle-shape" d={shape} />
                      </g>
                    ))
                  : null
              )}
            </g>
          );
        })}
        <text x="75" y="406">
          앞
        </text>
        <text x="225" y="406">
          뒤
        </text>
      </svg>
    </div>
  );
}
