import { Check, ChevronDown, ListChecks, BookOpen, PlayCircle } from 'lucide-react';
import { getTrackerProgress } from '../hooks/useTrackerState';
import { TrophySubTracker } from './TrophySubTracker';

const GRADE_LABEL = {
  platinum: 'Platina',
  gold: 'Ouro',
  silver: 'Prata',
  bronze: 'Bronze'
};

export function TrophyCard({
  trophy,
  state,
  isCompleted,
  isExpanded,
  justUnlocked,
  onToggleExpand,
  onToggleTrophy,
  onToggleSubCheck,
  onToggleSubGroup,
  onSetSubCounter,
  onJumpTo100
}) {
  const progress = getTrackerProgress(trophy, state);

  return (
    <article
      id={`trophy-${trophy.id}`}
      className={`trophy-card trophy-card--${trophy.grade} ${isCompleted ? 'trophy-card--done' : ''} ${
        justUnlocked ? 'trophy-card--just-unlocked' : ''
      }`}
    >
      <div className="trophy-card__main">
        <button
          type="button"
          className={`check-btn ${isCompleted ? 'check-btn--checked' : ''}`}
          onClick={() => onToggleTrophy(trophy)}
          aria-pressed={isCompleted}
          aria-label={isCompleted ? `Desmarcar conquista ${trophy.title}` : `Marcar conquista ${trophy.title}`}
          title={isCompleted ? 'Marcar como pendente' : 'Marcar como concluída'}
        >
          <Check size={18} strokeWidth={3.2} />
        </button>

        <div className="trophy-icon-wrap">
          <img
            src={`${import.meta.env.BASE_URL}${trophy.icon.replace(/^\//, '')}`}
            alt={trophy.title}
            loading="lazy"
            width="66"
            height="66"
          />
        </div>

        <div className="trophy-body">
          <div className="trophy-header-line">
            <h3 className="trophy-title">{trophy.title}</h3>
            <span className={`grade-badge grade-badge--${trophy.grade}`}>
              {GRADE_LABEL[trophy.grade]}
            </span>
            {trophy.gamerscore > 0 ? (
              <span className="gs-badge" title={`Conquista Xbox: ${trophy.gamerscore} pontos de Gamerscore`}>
                <span className="gs-badge__g" aria-hidden="true">G</span>
                <span>{trophy.gamerscore}</span>
              </span>
            ) : (
              <span className="gs-badge gs-badge--total" title="No Xbox, corresponde a completar os 1.000 G do jogo">
                <span className="gs-badge__g" aria-hidden="true">G</span>
                <span>1.000 Total</span>
              </span>
            )}
          </div>

          <p className="trophy-desc">{trophy.description}</p>

          <div className="trophy-tags">
            <span className="tag-chip tag-chip--step">{trophy.roadmapStep}º Passo</span>
            {trophy.tags.map((tag) => (
              <span
                key={tag}
                className={`tag-chip ${tag === 'História' || tag === 'Imperdível' ? 'tag-chip--story' : ''}`}
              >
                {tag}
              </span>
            ))}
            {trophy.tracker && (
              <span className="tag-chip tag-chip--tracker">
                <ListChecks size={11} style={{ marginRight: 4, verticalAlign: -1 }} />
                Checklist interno
              </span>
            )}
          </div>

          {progress && (
            <div className="mini-progress">
              <div className="progress-track">
                <div
                  className={`progress-fill ${progress.isTargetMet ? 'progress-fill--complete' : ''}`}
                  style={{ width: `${progress.percent}%` }}
                />
              </div>
              <span className="mini-progress__text">{progress.text}</span>
            </div>
          )}
        </div>

        <div className="trophy-card__actions">
          <button
            type="button"
            className={`expand-btn ${isExpanded ? 'expand-btn--open' : ''}`}
            onClick={() => onToggleExpand(trophy.id)}
            aria-expanded={isExpanded}
          >
            <span>{trophy.tracker ? (isExpanded ? 'Recolher' : 'Checklist & Guia') : isExpanded ? 'Recolher' : 'Ver Guia'}</span>
            <ChevronDown size={16} />
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="trophy-details">
          {trophy.tracker && (
            <TrophySubTracker
              trophy={trophy}
              state={state}
              isCompleted={isCompleted}
              onToggleTrophy={onToggleTrophy}
              onToggleSubCheck={onToggleSubCheck}
              onToggleSubGroup={onToggleSubGroup}
              onSetSubCounter={onSetSubCounter}
              onJumpTo100={onJumpTo100}
            />
          )}

          <div>
            <h4
              style={{
                margin: '0 0 12px',
                fontSize: '0.92rem',
                fontWeight: 800,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <BookOpen size={16} color="#ff2e93" />
              Requisitos e Dicas
            </h4>
            <div
              className="guide-prose"
              dangerouslySetInnerHTML={{ __html: trophy.tipsHtml }}
            />

            {trophy.videos && trophy.videos.length > 0 && (
              <div className="video-links">
                {trophy.videos.map((url, idx) => (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="video-chip"
                  >
                    <PlayCircle size={15} />
                    <span>
                      {trophy.videos.length === 1 ? 'Assistir vídeo guia' : `Vídeo guia #${idx + 1}`}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
