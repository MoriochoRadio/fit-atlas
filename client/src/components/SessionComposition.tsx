import { useEffect, useRef } from "react";
import type { SessionBlock } from "@/lib/sessionBuilder";

export function SessionComposition({
  blocks,
  onOpenBlock,
}: {
  blocks: SessionBlock[];
  onOpenBlock?: (index: number) => void;
}) {
  const totalMinutes = Math.max(
    blocks.reduce((sum, block) => sum + block.minutes, 0),
    1
  );
  /**
   * 구성이 실제로 달라졌는지 가리는 지문. 시간 배분이 같아도 운동 구성이 바뀌면
   * 다른 세션이므로 items 까지 넣는다. 그래야 "시간 배분은 그대로"를 알려 줄 수 있다.
   */
  const signature = blocks
    .map(block => `${block.label}:${block.minutes}:${block.items.join(",")}`)
    .join("|");
  /**
   * 첫 렌더 뒤 자기 자신을 "이전"으로 저장하면 아무것도 바꾸지 않아도
   * "준비 0%p · 주요 움직임 0%p · 마무리 0%p"가 뜬다.
   * 구성이 실제로 달라졌을 때만 직전 구성을 남겨 비교한다.
   */
  const previousRef = useRef<{
    blocks: SessionBlock[];
    signature: string;
  } | null>(null);
  const previousMix =
    previousRef.current && previousRef.current.signature !== signature
      ? previousRef.current.blocks
      : null;
  useEffect(() => {
    if (previousRef.current?.signature !== signature)
      previousRef.current = { blocks, signature };
  }, [blocks, signature]);
  const previousTotal = previousMix
    ? Math.max(
        previousMix.reduce((sum, block) => sum + block.minutes, 0),
        1
      )
    : 1;
  const deltas = previousMix
    ? blocks.map(block => {
        const previous = previousMix.find(item => item.label === block.label);
        return {
          label: block.label,
          value:
            Math.round((block.minutes / totalMinutes) * 100) -
            Math.round(((previous?.minutes ?? 0) / previousTotal) * 100),
        };
      })
    : [];
  return (
    <div className="session-composition" aria-label="세션 구성 비중">
      <span>시간 배분</span>
      {/* 운동장 트랙처럼 한 줄을 시간 비중대로 나눈다. 칸의 폭이 곧 분량이다. */}
      <div className="session-composition-lanes">
        {blocks.map((block, index) => {
          const share = Math.round((block.minutes / totalMinutes) * 100);
          const style = { flexGrow: Math.max(block.minutes, 1) };
          const body = (
            <>
              <i aria-hidden="true">{index + 1}</i>
              <b>{block.label}</b>
              <small>
                {block.minutes}분 · {share}%
              </small>
            </>
          );
          return onOpenBlock ? (
            <button
              key={block.label}
              type="button"
              className="session-composition-block"
              style={style}
              onClick={() => onOpenBlock(index)}
              aria-label={`${block.label} 블록 상세 및 편집`}
            >
              {body}
            </button>
          ) : (
            <div
              key={block.label}
              className="session-composition-block"
              style={style}
            >
              {body}
            </div>
          );
        })}
      </div>
      {previousMix && (
        <>
          <p
            className="session-composition-compare"
            aria-label="이전 세션 비중 비교"
          >
            이전{" "}
            {previousMix
              .map(
                block =>
                  `${block.label} ${Math.round((block.minutes / previousTotal) * 100)}%`
              )
              .join(" · ")}{" "}
            → 현재 구성
          </p>
          <p
            className="session-composition-delta"
            aria-label="세션 비중 변화량"
          >
            {deltas.every(delta => delta.value === 0)
              ? "시간 배분은 그대로이고 운동 구성만 바뀌었습니다."
              : deltas
                  .map(
                    delta =>
                      `${delta.label} ${delta.value > 0 ? "+" : ""}${delta.value}%p`
                  )
                  .join(" · ")}
          </p>
        </>
      )}
    </div>
  );
}
