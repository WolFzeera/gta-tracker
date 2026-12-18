import { useState } from 'react';
import { Check, Minus, Plus, Sparkles } from 'lucide-react';
import { CHECKLIST_100_GROUPS } from '../data/checklist100';
import { formatValue, getChecklist100Summary } from '../hooks/useTrackerState';

export function Checklist100View({
  state,
  longaEstradaTrophy,
  onToggleTrophy,
  onToggleSubCheck,
  onSetSubCounter
}) {
  const [filterMode, setFilterMode] = useState('all');
  const summary = getChecklist100Summary(state);
  const isTrophyDone = Boolean(state.completedTrophies[longaEstradaTrophy.id]);

  return (
    <div className="section-stack">
      <div className="panel-card">
        <div className="panel-card__head">
          <div>
            <h2 className="panel-card__title">Checklist dos 100% — Longa Estrada</h2>
            <p className="panel-card__subtitle">
              A lista oficial só aparece no menu do jogo após a história, mas tudo já conta desde o Capítulo 1. Marcar metas aqui atualiza automaticamente as conquistas correspondentes.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              className={`subtracker__counter-pill ${
                summary.completed === summary.total ? 'subtracker__counter-pill--done' : ''
              }`}
            >
              {summary.completed}/{summary.total} metas ({summary.percent}%)
            </span>
            {summary.completed === summary.total && !isTrophyDone && (
              <button
                type="button"
                className="icon-btn icon-btn--accent"
                onClick={() => onToggleTrophy(longaEstradaTrophy)}
              >
                <Sparkles size={15} />
                <span>Concluir Troféu "Longa estrada"</span>
              </button>
            )}
          </div>
        </div>

        <div className="progress-track" style={{ height: 11, marginBottom: 16 }}>
          <div
            className={`progress-fill ${summary.completed === summary.total ? 'progress-fill--complete' : ''}`}
            style={{ width: `${summary.percent}%` }}
          />
        </div>

        <div className="filter-pills">
          {[
            { id: 'all', label: 'Todos os requisitos' },
            { id: 'pending', label: 'Apenas pendentes' },
            { id: 'done', label: 'Apenas concluídos' }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-pill ${filterMode === f.id ? 'filter-pill--active' : ''}`}
              onClick={() => setFilterMode(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {CHECKLIST_100_GROUPS.map((group) => {
        const visibleItems = group.items.filter((item) => {
          const isDone =
            item.type === 'check'
              ? Boolean(state.subChecks[item.id])
              : Number(state.subCounters[item.id] || 0) >= item.target;
          if (filterMode === 'pending') return !isDone;
          if (filterMode === 'done') return isDone;
          return true;
        });

        const groupDoneCount = group.items.filter((item) =>
          item.type === 'check'
            ? Boolean(state.subChecks[item.id])
            : Number(state.subCounters[item.id] || 0) >= item.target
        ).length;

        if (visibleItems.length === 0) return null;

        return (
          <section key={group.id} className="panel-card">
            <div className="panel-card__head">
              <div>
                <h3 className="panel-card__title" style={{ fontSize: '1.55rem' }}>
                  {group.title}
                </h3>
                <p className="panel-card__subtitle">{group.subtitle}</p>
              </div>
              <span className="subtracker__counter-pill">
                {groupDoneCount}/{group.items.length}
              </span>
            </div>

            <div className="c100-list">
              {visibleItems.map((item) => {
                if (item.type === 'check') {
                  const checked = Boolean(state.subChecks[item.id]);
                  return (
                    <div key={item.id} className={`c100-item ${checked ? 'c100-item--done' : ''}`}>
                      <div>
                        <div className="subcheck-label" style={{ fontSize: '0.94rem', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <span>{item.label}</span>
                          {item.id === 'c100-historia' && (
                            <span className="tag-chip tag-chip--story">Marca os 12 troféus da história</span>
                          )}
                        </div>
                        {item.note && <div className="subcheck-note">{item.note}</div>}
                      </div>
                      <button
                        type="button"
                        className={`check-btn ${checked ? 'check-btn--checked' : ''}`}
                        onClick={() => onToggleSubCheck(item.id)}
                        aria-pressed={checked}
                        aria-label={item.label}
                      >
                        <Check size={17} strokeWidth={3.2} />
                      </button>
                    </div>
                  );
                }

                const val = Number(state.subCounters[item.id] || 0);
                const done = val >= item.target;
                const pct = Math.min(100, Math.round((val / item.target) * 100));

                return (
                  <div key={item.id} className={`c100-item ${done ? 'c100-item--done' : ''}`}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                        <span className="subcheck-label" style={{ fontSize: '0.94rem' }}>
                          {item.label}
                        </span>
                        <span className="counter-card__val" style={{ color: done ? 'var(--vice-mint)' : 'var(--vice-gold)' }}>
                          {formatValue(val, item.currency)} / {formatValue(item.target, item.currency)}
                          {item.max > item.target ? ` (total: ${formatValue(item.max, item.currency)})` : ''}
                        </span>
                      </div>
                      {item.note && (
                        <div className="subcheck-note" style={{ marginTop: 2 }}>
                          {item.note}
                        </div>
                      )}
                      <div className="progress-track" style={{ height: 6, marginTop: 8 }}>
                        <div
                          className={`progress-fill ${done ? 'progress-fill--complete' : ''}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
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
                        style={{ width: item.currency ? 105 : 78 }}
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
                        onClick={() => onSetSubCounter(item.id, done ? 0 : item.target, item.max)}
                      >
                        {done ? 'Zerar' : 'Meta'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
