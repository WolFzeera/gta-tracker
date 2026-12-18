import { useState } from 'react';
import { Check, ChevronDown, Compass, Lightbulb, HelpCircle, PlayCircle } from 'lucide-react';
import { GUIDE_META } from '../data/guideMeta';
import { TROPHIES } from '../data/trophies';

export function RoadmapView({ state, onJumpToTrophy }) {
  const [openFaq, setOpenFaq] = useState(GUIDE_META.faq[0]?.id || null);

  return (
    <div className="section-stack">
      <section className="panel-card">
        <div className="panel-card__head">
          <div>
            <h2 className="panel-card__title">Roadmap da Platina</h2>
            <p className="panel-card__subtitle">
              Roteiro em 3 etapas para conquistar os 55 troféus em uma única jogada sem perder nada.
            </p>
          </div>
          <span className="meta-chip">
            <Compass size={15} />
            ~{GUIDE_META.estimatedHours} horas no total
          </span>
        </div>

        <div className="section-stack">
          {GUIDE_META.roadmap.map((step) => {
            const stepTrophies = step.trophyIds
              .map((id) => TROPHIES.find((t) => t.id === id))
              .filter(Boolean);
            const doneCount = stepTrophies.filter((t) => state.completedTrophies[t.id]).length;
            const pct = stepTrophies.length > 0 ? Math.round((doneCount / stepTrophies.length) * 100) : 0;

            return (
              <div key={step.step} className="roadmap-step-card">
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <span className="roadmap-step-badge">ETAPA {step.step} DE 3</span>
                  <span
                    className={`subtracker__counter-pill ${
                      doneCount === stepTrophies.length ? 'subtracker__counter-pill--done' : ''
                    }`}
                  >
                    {doneCount}/{stepTrophies.length} conquistas ({pct}%)
                  </span>
                </div>

                <h3 style={{ margin: '4px 0 12px', fontSize: '1.18rem', fontWeight: 800, color: '#fff' }}>
                  {step.title}
                </h3>

                <div className="progress-track" style={{ height: 7, marginBottom: 16 }}>
                  <div
                    className={`progress-fill ${doneCount === stepTrophies.length ? 'progress-fill--complete' : ''}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="guide-prose" dangerouslySetInnerHTML={{ __html: step.contentHtml }} />

                {step.videos && step.videos.length > 0 && (
                  <div className="video-links">
                    {step.videos.map((url, idx) => (
                      <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="video-chip">
                        <PlayCircle size={15} />
                        <span>Vídeo da etapa {step.videos.length > 1 ? `#${idx + 1}` : ''}</span>
                      </a>
                    ))}
                  </div>
                )}

                <div className="roadmap-trophies-mini">
                  {stepTrophies.map((trophy) => {
                    const done = Boolean(state.completedTrophies[trophy.id]);
                    return (
                      <button
                        key={trophy.id}
                        type="button"
                        className={`roadmap-trophy-pill ${done ? 'roadmap-trophy-pill--done' : ''}`}
                        onClick={() => onJumpToTrophy(trophy.id)}
                        title="Abrir detalhes desta conquista"
                      >
                        {done && <Check size={13} strokeWidth={3} />}
                        <span>{trophy.title}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="panel-card">
        <div className="panel-card__head">
          <div>
            <h2 className="panel-card__title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <Lightbulb size={24} color="#ffd166" />
              Dicas e Estratégias Essenciais
            </h2>
            <p className="panel-card__subtitle">
              Hábitos desde o Capítulo 1 que poupam dezenas de horas na reta final dos 100%.
            </p>
          </div>
        </div>
        <div className="guide-prose" dangerouslySetInnerHTML={{ __html: GUIDE_META.generalTips }} />
      </section>

      <section className="panel-card">
        <div className="panel-card__head">
          <div>
            <h2 className="panel-card__title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <HelpCircle size={24} color="#00e5ff" />
              Perguntas Frequentes
            </h2>
          </div>
        </div>
        <div className="faq-list">
          {GUIDE_META.faq.map((item) => {
            const isOpen = openFaq === item.id;
            return (
              <div key={item.id} className="faq-item">
                <button
                  type="button"
                  className="faq-question"
                  onClick={() => setOpenFaq(isOpen ? null : item.id)}
                  aria-expanded={isOpen}
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    size={18}
                    style={{
                      color: 'var(--vice-cyan)',
                      transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transition: 'transform 0.2s ease',
                      flexShrink: 0
                    }}
                  />
                </button>
                {isOpen && (
                  <div className="faq-answer guide-prose" dangerouslySetInnerHTML={{ __html: item.answerHtml }} />
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
