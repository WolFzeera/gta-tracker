import { useState } from 'react';
import {
  Check,
  ChevronDown,
  AlertTriangle,
  ListChecks,
  Minus,
  Plus,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { formatValue, getTrackerProgress } from '../hooks/useTrackerState';

export function TrophySubTracker({
  trophy,
  state,
  isCompleted,
  onToggleTrophy,
  onToggleSubCheck,
  onToggleSubGroup,
  onSetSubCounter,
  onJumpTo100
}) {
  const tracker = trophy.tracker;
  const [openGroups, setOpenGroups] = useState(() => {
    if (tracker?.type === 'groups' && tracker.groups.length <= 4) {
      return Object.fromEntries(tracker.groups.map((g) => [g.id, true]));
    }
    return {};
  });

  if (!tracker) return null;

  const progress = getTrackerProgress(trophy, state);

  const toggleGroupOpen = (groupId) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  if (tracker.type === 'completion100') {
    return (
      <div className="subtracker">
        <div className="subtracker__header">
          <h4 className="subtracker__title">
            <ListChecks size={17} color="#00e5ff" />
            {tracker.label}
          </h4>
          <span
            className={`subtracker__counter-pill ${
              progress?.isTargetMet ? 'subtracker__counter-pill--done' : ''
            }`}
          >
            {progress?.text} ({progress?.percent}%)
          </span>
        </div>

        <div className="progress-track">
          <div
            className={`progress-fill ${progress?.isTargetMet ? 'progress-fill--complete' : ''}`}
            style={{ width: `${progress?.percent || 0}%` }}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span className="subcheck-note">{tracker.hint}</span>
          <button type="button" className="icon-btn icon-btn--accent" onClick={onJumpTo100}>
            <span>Abrir Checklist Completo dos 100%</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="subtracker">
      <div className="subtracker__header">
        <div>
          <h4 className="subtracker__title">
            <ListChecks size={17} color="#00e5ff" />
            {tracker.label}
          </h4>
          {tracker.bonusLabel && (
            <span className="subtracker__bonus">
              {tracker.bonusTarget
                ? `${tracker.bonusLabel}: ${tracker.bonusTarget}`
                : tracker.bonusLabel}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            className={`subtracker__counter-pill ${
              progress?.isTargetMet ? 'subtracker__counter-pill--done' : ''
            }`}
          >
            {progress?.text}
          </span>
          {progress?.isTargetMet && !isCompleted && (
            <button
              type="button"
              className="icon-btn icon-btn--accent"
              onClick={() => onToggleTrophy(trophy)}
            >
              <Sparkles size={14} />
              <span>Marcar Troféu</span>
            </button>
          )}
        </div>
      </div>

      <div className="progress-track">
        <div
          className={`progress-fill ${progress?.isTargetMet ? 'progress-fill--complete' : ''}`}
          style={{ width: `${progress?.percent || 0}%` }}
        />
      </div>

      {tracker.type === 'checklist' && (
        <div className="subcheck-list">
          {tracker.items.map((item) => {
            const checked = Boolean(state.subChecks[item.id]);
            return (
              <button
                key={item.id}
                type="button"
                className={`subcheck-item ${checked ? 'subcheck-item--checked' : ''}`}
                onClick={() => onToggleSubCheck(item.id)}
              >
                <span className="subcheck-box" aria-hidden="true">
                  <Check size={13} strokeWidth={3.2} />
                </span>
                <span className="subcheck-text">
                  <span className="subcheck-label">{item.label}</span>
                  {item.note && <span className="subcheck-note">{item.note}</span>}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {tracker.type === 'groups' && (
        <div className="subgroup-list">
          {tracker.groups.map((group) => {
            const doneCount = group.items.filter((it) => state.subChecks[it.id]).length;
            const totalCount = group.items.length;
            const isGroupComplete =
              tracker.mode === 'any-in-group'
                ? doneCount > 0
                : doneCount === totalCount && totalCount > 0;
            const isAllChecked = doneCount === totalCount && totalCount > 0;
            const isPartial = doneCount > 0 && doneCount < totalCount;
            const isOpen = Boolean(openGroups[group.id]);

            return (
              <div
                key={group.id}
                className={`subgroup-card ${isGroupComplete ? 'subgroup-card--complete' : ''} ${
                  group.warning && !isGroupComplete ? 'subgroup-card--warn' : ''
                }`}
              >
                <div className="subgroup-head" onClick={() => toggleGroupOpen(group.id)}>
                  <div className="subgroup-head__left">
                    <button
                      type="button"
                      className={`subgroup-check-all ${
                        isAllChecked
                          ? 'subgroup-check-all--done'
                          : isPartial
                            ? 'subgroup-check-all--partial'
                            : ''
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleSubGroup(
                          group.items.map((it) => it.id),
                          !isAllChecked
                        );
                      }}
                      title={isAllChecked ? 'Desmarcar grupo inteiro' : 'Marcar grupo inteiro'}
                      aria-label={isAllChecked ? `Desmarcar ${group.title}` : `Marcar ${group.title}`}
                    >
                      {isAllChecked ? (
                        <Check size={14} strokeWidth={3.2} />
                      ) : isPartial ? (
                        <Minus size={14} strokeWidth={3.2} />
                      ) : null}
                    </button>

                    <div className="subgroup-info">
                      <div className="subgroup-title">
                        <span>{group.title}</span>
                        {group.warning && (
                          <span className="tag-chip tag-chip--warn">
                            <AlertTriangle size={11} style={{ marginRight: 4, verticalAlign: -1 }} />
                            Atenção
                          </span>
                        )}
                      </div>
                      {group.note && <div className="subgroup-note">{group.note}</div>}
                    </div>
                  </div>

                  <div className="subgroup-head__right">
                    <span className="subgroup-count">
                      {doneCount}/{totalCount}
                    </span>
                    <ChevronDown
                      size={17}
                      style={{
                        color: 'var(--text-muted)',
                        transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease'
                      }}
                    />
                  </div>
                </div>

                {isOpen && (
                  <div className="subgroup-body">
                    <div className="subcheck-list">
                      {group.items.map((item) => {
                        const checked = Boolean(state.subChecks[item.id]);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`subcheck-item ${checked ? 'subcheck-item--checked' : ''}`}
                            onClick={() => onToggleSubCheck(item.id)}
                          >
                            <span className="subcheck-box" aria-hidden="true">
                              <Check size={13} strokeWidth={3.2} />
                            </span>
                            <span className="subcheck-text">
                              <span className="subcheck-label">{item.label}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tracker.type === 'counters' && (
        <div className="counter-grid">
          {tracker.items.map((item) => {
            const val = Number(state.subCounters[item.id] || 0);
            const done = val >= item.max;
            return (
              <div key={item.id} className={`counter-card ${done ? 'counter-card--done' : ''}`}>
                <div className="counter-card__top">
                  <span className="counter-card__label">{item.label}</span>
                  <span className="counter-card__val">
                    {val}/{item.max}
                  </span>
                </div>
                <div className="counter-controls">
                  <button
                    type="button"
                    className="step-btn"
                    onClick={() => onSetSubCounter(item.id, val - (item.step || 1), item.max)}
                    aria-label={`Diminuir ${item.label}`}
                  >
                    <Minus size={14} />
                  </button>
                  <input
                    type="number"
                    className="counter-input"
                    min={0}
                    max={item.max}
                    value={val}
                    onChange={(e) => onSetSubCounter(item.id, e.target.value, item.max)}
                    aria-label={item.label}
                  />
                  <button
                    type="button"
                    className="step-btn"
                    onClick={() => onSetSubCounter(item.id, val + (item.step || 1), item.max)}
                    aria-label={`Aumentar ${item.label}`}
                  >
                    <Plus size={14} />
                  </button>
                  <button
                    type="button"
                    className="step-btn step-btn--max"
                    onClick={() => onSetSubCounter(item.id, done ? 0 : item.max, item.max)}
                  >
                    {done ? 'Zerar' : 'Máx'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tracker.type === 'counter' && (() => {
        const val = Number(state.subCounters[trophy.id] || 0);
        const step = tracker.step || 1;
        const done = val >= tracker.target;
        return (
          <div className={`counter-card ${done ? 'counter-card--done' : ''}`}>
            <div className="counter-card__top">
              <span className="counter-card__label">{tracker.label}</span>
              <span className="counter-card__val">
                {formatValue(val, tracker.currency)} / {formatValue(tracker.target, tracker.currency)}
              </span>
            </div>
            <div className="counter-controls" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className="step-btn"
                onClick={() => onSetSubCounter(trophy.id, val - step, tracker.max)}
              >
                -{formatValue(step, tracker.currency)}
              </button>
              <input
                type="number"
                className="counter-input"
                style={{ width: tracker.currency ? 115 : 88 }}
                min={0}
                max={tracker.max}
                value={val}
                onChange={(e) => onSetSubCounter(trophy.id, e.target.value, tracker.max)}
                aria-label={tracker.label}
              />
              <button
                type="button"
                className="step-btn"
                onClick={() => onSetSubCounter(trophy.id, val + step, tracker.max)}
              >
                +{formatValue(step, tracker.currency)}
              </button>
              <button
                type="button"
                className="step-btn step-btn--max"
                onClick={() => onSetSubCounter(trophy.id, done ? 0 : tracker.target, tracker.max)}
              >
                {done ? 'Zerar' : 'Completar Meta'}
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
