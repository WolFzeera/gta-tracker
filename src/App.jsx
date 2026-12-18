import { useState, useMemo, lazy, Suspense } from 'react';
import {
  Trophy,
  ListChecks,
  Map,
  MapPinned,
  Search,
  X,
  UserCheck,
  Gamepad2,
  ChevronsUpDown,
  CheckCircle2
} from 'lucide-react';
import { TROPHIES } from './data/trophies';
import { useTrackerState, getChecklist100Summary } from './hooks/useTrackerState';
import { BrandLogo } from './components/BrandLogo';
import { HeroBanner } from './components/HeroBanner';
import { TrophyCard } from './components/TrophyCard';
import { Checklist100View } from './components/Checklist100View';
import { RoadmapView } from './components/RoadmapView';
import { BackupModal } from './components/BackupModal';
import { ImportProfileModal } from './components/ImportProfileModal';

const InteractiveMapView = lazy(() =>
  import('./components/InteractiveMapView').then((m) => ({ default: m.InteractiveMapView }))
);

const CATEGORY_FILTERS = [
  { id: 'all', label: 'Todas' },
  { id: 'has-tracker', label: 'Com Checklist Interno' },
  { id: 'História', label: 'História' },
  { id: 'Missão Secundária', label: 'Missões Secundárias' },
  { id: 'Mundo Aberto', label: 'Mundo Aberto' },
  { id: 'Coletável', label: 'Coletáveis' },
  { id: 'Grind', label: 'Grind' },
  { id: 'Diversos', label: 'Diversos' }
];

function getSearchableSubText(trophy) {
  const tr = trophy.tracker;
  if (!tr) return '';
  if (tr.type === 'checklist' || tr.type === 'counters') {
    return tr.items.map((it) => `${it.label} ${it.note || ''}`).join(' ');
  }
  if (tr.type === 'groups') {
    return tr.groups
      .map((g) => `${g.title} ${g.note || ''} ${g.items.map((it) => it.label).join(' ')}`)
      .join(' ');
  }
  return tr.label || '';
}

export default function App() {
  const {
    state,
    toast,
    justUnlockedId,
    toggleTrophy,
    toggleSubCheck,
    toggleSubGroup,
    setSubCounter,
    toggleMapFound,
    setProfileName,
    applyImportedTrophies,
    exportBackup,
    importBackup,
    resetAll
  } = useTrackerState();

  const [activeTab, setActiveTab] = useState('trophies');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [stepFilter, setStepFilter] = useState('all');
  const [hideDone, setHideDone] = useState(false);
  const [expandedIds, setExpandedIds] = useState({ 'estranhos-e-doidos': false });
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const completedCount = useMemo(
    () => TROPHIES.filter((t) => state.completedTrophies[t.id]).length,
    [state.completedTrophies]
  );

  const c100Summary = useMemo(() => getChecklist100Summary(state), [state]);
  const longaEstradaTrophy = useMemo(
    () => TROPHIES.find((t) => t.id === 'longa-estrada') || TROPHIES[0],
    []
  );

  const filteredTrophies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TROPHIES.filter((t) => {
      if (hideDone && state.completedTrophies[t.id]) return false;
      if (gradeFilter !== 'all' && t.grade !== gradeFilter) return false;
      if (stepFilter !== 'all' && String(t.roadmapStep) !== stepFilter) return false;

      if (category === 'has-tracker') {
        if (!t.tracker) return false;
      } else if (category !== 'all') {
        if (!t.tags.includes(category)) return false;
      }

      if (q) {
        const hay = `${t.title} ${t.description} ${t.tags.join(' ')} ${getSearchableSubText(t)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [search, category, gradeFilter, stepFilter, hideDone, state.completedTrophies]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleToggleAllVisible = () => {
    const allOpen =
      filteredTrophies.length > 0 && filteredTrophies.every((t) => Boolean(expandedIds[t.id]));
    if (allOpen) {
      setExpandedIds({});
    } else {
      const next = {};
      for (const t of filteredTrophies) next[t.id] = true;
      setExpandedIds(next);
    }
  };

  const handleJumpToTrophy = (trophyId) => {
    setActiveTab('trophies');
    setSearch('');
    setCategory('all');
    setGradeFilter('all');
    setStepFilter('all');
    setHideDone(false);
    setExpandedIds((prev) => ({ ...prev, [trophyId]: true }));

    requestAnimationFrame(() => {
      setTimeout(() => {
        const el = document.getElementById(`trophy-${trophyId}`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 60);
    });
  };

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setGradeFilter('all');
    setStepFilter('all');
    setHideDone(false);
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    category !== 'all' ||
    gradeFilter !== 'all' ||
    stepFilter !== 'all' ||
    hideDone;

  return (
    <div className="app-shell">
      <div className="vice-backdrop" aria-hidden="true">
        <div className="vice-orb vice-orb--pink" />
        <div className="vice-orb vice-orb--sunset" />
        <div className="vice-orb vice-orb--cyan" />
      </div>
      <div className="vice-grid-floor" aria-hidden="true" />

      <header className="site-header">
        <div className="container site-header__inner">
          <BrandLogo onClick={() => setActiveTab('trophies')} />

          <nav className="nav-tabs" aria-label="Navegação principal">
            <button
              type="button"
              className={`nav-tab ${activeTab === 'trophies' ? 'nav-tab--active' : ''}`}
              onClick={() => setActiveTab('trophies')}
            >
              <Trophy size={16} />
              <span>Conquistas</span>
              <span className="nav-tab__badge">
                {completedCount}/{TROPHIES.length}
              </span>
            </button>

            <button
              type="button"
              className={`nav-tab ${activeTab === 'checklist100' ? 'nav-tab--active' : ''}`}
              onClick={() => setActiveTab('checklist100')}
            >
              <ListChecks size={16} />
              <span>Checklist 100%</span>
              <span className="nav-tab__badge">{c100Summary.percent}%</span>
            </button>

            <button
              type="button"
              className={`nav-tab ${activeTab === 'roadmap' ? 'nav-tab--active' : ''}`}
              onClick={() => setActiveTab('roadmap')}
            >
              <Map size={16} />
              <span>Roadmap & Dicas</span>
            </button>

            <button
              type="button"
              className={`nav-tab ${activeTab === 'map' ? 'nav-tab--active' : ''}`}
              onClick={() => setActiveTab('map')}
            >
              <MapPinned size={16} />
              <span>Mapa Interativo</span>
            </button>
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn icon-btn--pink"
              onClick={() => setShowImportModal(true)}
            >
              <Gamepad2 size={16} />
              <span className="btn-label">Importar Xbox/PSN</span>
            </button>
            <button
              type="button"
              className="icon-btn icon-btn--accent"
              onClick={() => setShowBackupModal(true)}
            >
              <UserCheck size={16} />
              <span className="btn-label">Perfil & Backup</span>
            </button>
          </div>
        </div>
      </header>

      <main className="container" style={{ paddingBottom: activeTab === 'map' ? 24 : 56 }}>
        {activeTab !== 'map' && (
          <HeroBanner state={state} onOpenProfile={() => setShowBackupModal(true)} />
        )}

        {activeTab === 'trophies' && (
          <section aria-label="Lista de conquistas de GTA VI">
            <div className="toolbar">
              <div className="toolbar__row">
                <div className="search-box">
                  <Search size={17} className="search-box__icon" />
                  <input
                    type="search"
                    className="search-box__input"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar conquista, missão, personagem (ex.: Estranhos, Yago, Kingpin, Drone)..."
                    aria-label="Buscar conquistas e missões"
                  />
                  {search && (
                    <button
                      type="button"
                      className="search-box__clear"
                      onClick={() => setSearch('')}
                      aria-label="Limpar busca"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                <select
                  className="select-control"
                  value={gradeFilter}
                  onChange={(e) => setGradeFilter(e.target.value)}
                  aria-label="Filtrar por tipo de troféu"
                >
                  <option value="all">Todos os graus</option>
                  <option value="platinum">Platina</option>
                  <option value="gold">Ouro</option>
                  <option value="silver">Prata</option>
                  <option value="bronze">Bronze</option>
                </select>

                <select
                  className="select-control"
                  value={stepFilter}
                  onChange={(e) => setStepFilter(e.target.value)}
                  aria-label="Filtrar por etapa do roadmap"
                >
                  <option value="all">Todas as etapas</option>
                  <option value="1">1º Passo — História</option>
                  <option value="2">2º Passo — 100% & Desafios</option>
                  <option value="3">3º Passo — Estranhos & Limpeza</option>
                </select>
              </div>

              <div className="filter-pills" role="group" aria-label="Filtrar por categoria">
                {CATEGORY_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`filter-pill ${category === f.id ? 'filter-pill--active' : ''}`}
                    onClick={() => setCategory(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="toolbar__meta">
                <span>
                  Exibindo <strong style={{ color: '#fff' }}>{filteredTrophies.length}</strong> de{' '}
                  {TROPHIES.length} conquistas
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <label className="toggle-inline">
                    <input
                      type="checkbox"
                      checked={hideDone}
                      onChange={(e) => setHideDone(e.target.checked)}
                    />
                    <span>Ocultar concluídas</span>
                  </label>

                  {hasActiveFilters && (
                    <button type="button" className="icon-btn" onClick={resetFilters}>
                      <X size={14} />
                      <span>Limpar filtros</span>
                    </button>
                  )}

                  <button type="button" className="icon-btn" onClick={handleToggleAllVisible}>
                    <ChevronsUpDown size={14} />
                    <span>
                      {filteredTrophies.length > 0 && filteredTrophies.every((t) => expandedIds[t.id])
                        ? 'Recolher tudo'
                        : 'Expandir tudo'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {filteredTrophies.length === 0 ? (
              <div className="empty-state">
                <p style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: 700, color: '#fff' }}>
                  Nenhuma conquista encontrada com esses filtros.
                </p>
                <button type="button" className="icon-btn icon-btn--accent" onClick={resetFilters}>
                  Mostrar todas as conquistas
                </button>
              </div>
            ) : (
              <div className="trophy-grid">
                {filteredTrophies.map((trophy) => (
                  <TrophyCard
                    key={trophy.id}
                    trophy={trophy}
                    state={state}
                    isCompleted={Boolean(state.completedTrophies[trophy.id])}
                    isExpanded={Boolean(expandedIds[trophy.id])}
                    justUnlocked={justUnlockedId === trophy.id}
                    onToggleExpand={toggleExpand}
                    onToggleTrophy={toggleTrophy}
                    onToggleSubCheck={toggleSubCheck}
                    onToggleSubGroup={toggleSubGroup}
                    onSetSubCounter={setSubCounter}
                    onJumpTo100={() => setActiveTab('checklist100')}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'checklist100' && (
          <Checklist100View
            state={state}
            longaEstradaTrophy={longaEstradaTrophy}
            onToggleTrophy={toggleTrophy}
            onToggleSubCheck={toggleSubCheck}
            onSetSubCounter={setSubCounter}
          />
        )}

        {activeTab === 'roadmap' && (
          <RoadmapView state={state} onJumpToTrophy={handleJumpToTrophy} />
        )}

        {activeTab === 'map' && (
          <Suspense
            fallback={
              <div className="empty-state" style={{ marginTop: 20 }}>
                Carregando Mapa Interativo de Leonida...
              </div>
            }
          >
            <InteractiveMapView state={state} onToggleMapFound={toggleMapFound} />
          </Suspense>
        )}
      </main>

      <footer className="site-footer">
        <div className="container site-footer__inner">
          <div>
            <strong style={{ color: '#fff' }}>GTA Tracker</strong> — Checklist interativo de conquistas e
            100% de Grand Theft Auto VI.
          </div>
          <div>
            Dados de referência:{' '}
            <a
              href="https://platinas.com.br/guias-de-trofeus/grand-theft-auto-vi"
              target="_blank"
              rel="noopener noreferrer"
            >
              Guias de Platinas
            </a>{' '}
            • Progresso salvo localmente no navegador.
          </div>
        </div>
      </footer>

      {showBackupModal && (
        <BackupModal
          state={state}
          onClose={() => setShowBackupModal(false)}
          onSetProfileName={setProfileName}
          onExport={exportBackup}
          onImport={importBackup}
          onReset={resetAll}
        />
      )}

      {showImportModal && (
        <ImportProfileModal
          onClose={() => setShowImportModal(false)}
          onApplyImport={applyImportedTrophies}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite" key={toast.id}>
          <div className="toast__icon">
            <CheckCircle2 size={20} strokeWidth={2.6} />
          </div>
          <div>
            <div className="toast__title">{toast.title}</div>
            <div className="toast__msg">{toast.message}</div>
          </div>
        </div>
      )}
    </div>
  );
}
