import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { WellnessDetailPanel } from "@/components/GuidancePanels";
import { SectionTitle } from "@/components/SectionPrimitives";
import { aerobicIntervalTemplates } from "@/lib/aerobicIntervals";
import { wellnessCards } from "@/lib/catalogContent";
import { lifeStageGuides, startChecklist } from "@/lib/lifeStageGuidance";
import { lowNoiseCircuitTemplates } from "@/lib/lowNoiseCircuits";
import { wellnessDetails } from "@/lib/wellnessDetails";
import type { WellnessTab } from "./WorkdayRecoveryScene";

/** 이 장면은 정적인 교육 자료만 담는다. 어느 묶음을 보일지만 밖에서 받는다. */
export function WellnessScene({ tab }: { tab: WellnessTab }) {
  const panel = (id: WellnessTab, className: string) =>
    `wellness-panel ${className} section-pad${tab === id ? " is-shown" : ""}`;
  return (
    <section className="scene-view scene-view-wellness">
      <section id="wellness" className={panel("wellness", "wellness-section")}>
        <SectionTitle
          title="생활 습관"
          description="영양·수면·사우나처럼 운동을 이어 가게 돕는 습관입니다. 운동을 대신하지는 않습니다."
        />
        <div className="wellness-grid">
          {wellnessCards.map((card, index) => (
            <WellnessCard key={card.title} card={card} index={index} />
          ))}
        </div>
      </section>

      <section
        id="cardio-intervals"
        className={panel("cardio-intervals", "interval-section")}
      >
        <SectionTitle
          title="종목별 인터벌·호흡"
          description="입문자 기준입니다. 말하기 어려울 만큼 숨차면 줄이고, 통증이나 어지러움이 있으면 멈추세요."
        />
        <div className="interval-grid">
          {aerobicIntervalTemplates.map(template => (
            <article className="interval-card" key={template.id}>
              <p className="small-label">{template.format}</p>
              <h3>{template.title}</h3>
              <dl>
                <div>
                  <dt>준비</dt>
                  <dd>{template.warmup}</dd>
                </div>
                <div>
                  <dt>작업</dt>
                  <dd>{template.work}</dd>
                </div>
                <div>
                  <dt>회복</dt>
                  <dd>{template.recovery}</dd>
                </div>
              </dl>
              <p className="interval-rpe">{template.rpe}</p>
              <p>{template.adjust}</p>
              <p className="interval-safety">
                <ShieldCheck size={14} /> {template.safety}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section
        id="quiet-circuits"
        className={panel("quiet-circuits", "interval-section")}
      >
        <SectionTitle
          title="저충격·저소음 서킷"
          description="뛰지 않는 전신 운동이라 아파트에서도 할 수 있습니다. 발소리가 커지면 보폭과 횟수를 먼저 줄이세요."
        />
        <div className="interval-grid">
          {lowNoiseCircuitTemplates.map(template => (
            <article className="interval-card" key={template.id}>
              <p className="small-label">{template.format}</p>
              <h3>{template.title}</h3>
              <dl>
                <div>
                  <dt>소음</dt>
                  <dd>{template.noise}</dd>
                </div>
                <div>
                  <dt>공간</dt>
                  <dd>{template.space}</dd>
                </div>
                <div>
                  <dt>구성</dt>
                  <dd>{template.blocks.join(" · ")}</dd>
                </div>
              </dl>
              <p className="interval-rpe">{template.intensity}</p>
              <p>{template.adjust}</p>
              <p className="interval-safety">
                <ShieldCheck size={14} /> {template.safety}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section
        id="start-safely"
        className={panel("start-safely", "life-stage-section")}
      >
        <SectionTitle
          title="시작 전 확인"
          description="이 안내는 개인 진단·치료·운동 처방이 아닌 일반 정보입니다. 임신·산후 상태, 질환, 수술·부상 이력 또는 새 증상은 의료진의 안내를 우선하세요."
        />
        <div className="start-checklist">
          <h3>운동 시작 전 5가지 확인</h3>
          <ul>
            {startChecklist.map(item => (
              <li key={item}>
                <Check size={15} />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="life-stage-grid">
          {lifeStageGuides.map(guide => (
            <article key={guide.id}>
              <h3>{guide.title}</h3>
              <p>{guide.scope}</p>
              <h4>시작</h4>
              <ul>
                {guide.start.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <h4>조절</h4>
              <ul>
                {guide.adjust.map(item => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="life-stage-stop">
                <ShieldCheck size={14} /> {guide.stop.join(" · ")}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="evidence-section">
        <div>
          <BookOpen size={18} aria-hidden="true" />
          <h2>출처와 한계</h2>
        </div>
        <div>
          <p>
            Fit Atlas는 운동 항목마다 공공 보건 지침 또는 전문 기관의 출처를
            연결합니다. 권고량은 일반적 참고 정보이며 개인별 질환, 임신·산후
            상태, 부상 이력, 복용 약물을 대체 평가하지 않습니다.
          </p>
          <a
            href="https://www.who.int/news-room/fact-sheets/detail/physical-activity"
            target="_blank"
            rel="noreferrer"
          >
            WHO 신체 활동 권고 보기 <ArrowRight size={16} />
          </a>
        </div>
      </section>
    </section>
  );
}

function WellnessCard({
  card,
  index,
}: {
  card: (typeof wellnessCards)[number];
  index: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const detail = wellnessDetails[card.title];
  const detailId = `wellness-detail-${index}`;
  return (
    <article
      className={`wellness-card tone-${card.tone}${expanded ? " is-expanded" : ""}`}
    >
      <h3>{card.title}</h3>
      <p>{card.text}</p>
      {expanded && (
        <div id={detailId} className="wellness-detail-region">
          <WellnessDetailPanel detail={detail} />
        </div>
      )}
      <button
        className="wellness-expand"
        aria-expanded={expanded}
        aria-controls={detailId}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? "간단히 보기" : "상세 가이드"}
        <ChevronRight size={14} className={expanded ? "rotate-icon" : ""} />
      </button>
      <a href={card.url} target="_blank" rel="noreferrer">
        {card.source} <ArrowRight size={14} />
      </a>
    </article>
  );
}
