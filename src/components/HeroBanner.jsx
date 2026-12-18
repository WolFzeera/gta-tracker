import { Clock, ShieldCheck, WifiOff, Gauge, Compass } from 'lucide-react';
import { TROPHIES } from '../data/trophies';
import { GUIDE_META } from '../data/guideMeta';

const RING_RADIUS = 44;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function HeroBanner({ state, onOpenProfile }) {
  const total = TROPHIES.length;
  const completedCount = TROPHIES.filter((t) => state.completedTrophies[t.id]).length;
  const pct = Math.round((completedCount / total) * 100);
  const offset = RING_CIRCUMFERENCE * (1 - pct / 100);

  const totalGamerscore = TROPHIES.reduce((sum, t) => sum + (t.gamerscore || 0), 0);
  const earnedGamerscore = TROPHIES.reduce(
    (sum, t) => (state.completedTrophies[t.id] ? sum + (t.gamerscore || 0) : sum),
    0
  );

  const byGrade = (grade) => {
    const list = TROPHIES.filter((t) => t.grade === grade);
    const done = list.filter((t) => state.completedTrophies[t.id]).length;
    return { done, total: list.length };
  };

  const plat = byGrade('platinum');
  const gold = byGrade('gold');
  const silver = byGrade('silver');
  const bronze = byGrade('bronze');

  return (
    <section className="hero" aria-label="Resumo do progresso em Grand Theft Auto VI">
      <div className="hero__sun" aria-hidden="true" />
      <svg
        className="hero__palms"
        viewBox="0 0 320 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M242 240C244 190 250 144 265 96C240 100 212 112 192 128C210 102 232 86 258 82C228 74 198 76 172 86C198 66 232 62 262 72C242 52 218 40 192 38C222 32 250 42 272 64C268 38 260 18 248 4C270 16 284 38 286 64C298 46 310 34 320 28V74C306 76 294 82 284 92C300 94 312 102 320 112V132C306 118 292 110 278 108C268 152 262 196 262 240H242Z"
          fill="#ff2e93"
        />
        <path
          d="M150 240C152 204 160 172 174 140C156 144 136 154 122 166C134 146 150 134 170 130C148 124 126 126 108 134C128 118 152 116 174 122C160 106 142 98 124 96C146 92 168 100 184 116C182 96 176 82 168 72C184 82 194 98 196 118C208 104 222 96 238 94C224 106 212 118 202 132C218 134 232 142 244 154C228 148 212 146 196 148C184 178 176 208 174 240H150Z"
          fill="#00e5ff"
          opacity="0.7"
        />
      </svg>

      <div className="hero__content">
        <div>
          <button type="button" className="hero__eyebrow" onClick={onOpenProfile} title="Alterar nome do perfil ou fazer backup">
            <span className="hero__dot" />
            <span>{state.profileName}</span>
            <span>• Salvo no navegador</span>
          </button>

          <h1 className="hero__title">
            GRAND THEFT AUTO <span>VI</span>
          </h1>

          <p className="hero__desc">
            Acompanhe todas as 55 conquistas de Leonida com checklist individual de missões, linhas de
            Estranhos e Doidos, operações de gangue, coletáveis e o progresso completo dos 100%.
          </p>

          <div className="hero__chips">
            <span className="meta-chip">
              <Gauge size={15} />
              Dificuldade {GUIDE_META.difficulty}
            </span>
            <span className="meta-chip">
              <Clock size={15} />
              ~{GUIDE_META.estimatedHours}h estimadas
            </span>
            <span className="meta-chip">
              <ShieldCheck size={15} />
              {GUIDE_META.missableCount} perdíveis
            </span>
            <span className="meta-chip">
              <WifiOff size={15} />
              {GUIDE_META.onlineCount} online
            </span>
            <span className="meta-chip">
              <Compass size={15} />
              {GUIDE_META.playthroughs} jogada
            </span>
          </div>
        </div>

        <div className="hero-stats-card">
          <div className="hero-stats-top">
            <div className="ring-wrap">
              <svg className="ring-svg" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="viceRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffd166" />
                    <stop offset="50%" stopColor="#ff2e93" />
                    <stop offset="100%" stopColor="#00e5ff" />
                  </linearGradient>
                </defs>
                <circle className="ring-bg" cx="50" cy="50" r={RING_RADIUS} />
                <circle
                  className="ring-progress"
                  cx="50"
                  cy="50"
                  r={RING_RADIUS}
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={offset}
                />
              </svg>
              <div className="ring-center">
                <span className="ring-pct">{pct}%</span>
                <span className="ring-lbl">Platina</span>
              </div>
            </div>

            <div className="hero-stats-info">
              <div className="hero-stats-count">
                {completedCount} <small>/ {total} conquistas</small>
              </div>
              <div className="hero-stats-sub">
                {completedCount === total
                  ? 'Lenda absoluta de Leonida! Platina concluída.'
                  : `Faltam ${total - completedCount} conquistas para fechar Vice City.`}
              </div>
              <div className="hero-gs-pill" title="Pontuação total de Gamerscore no Xbox">
                <span className="gs-badge__g" aria-hidden="true">G</span>
                <strong>{earnedGamerscore.toLocaleString('pt-BR')}</strong>
                <span>/ {totalGamerscore.toLocaleString('pt-BR')} G Xbox</span>
              </div>
            </div>
          </div>

          <div className="hero-grade-grid">
            <div className="grade-pill grade-pill--platinum">
              <span className="grade-pill__val">
                {plat.done}/{plat.total}
              </span>
              <span className="grade-pill__name">Platina</span>
            </div>
            <div className="grade-pill grade-pill--gold">
              <span className="grade-pill__val">
                {gold.done}/{gold.total}
              </span>
              <span className="grade-pill__name">Ouro</span>
            </div>
            <div className="grade-pill grade-pill--silver">
              <span className="grade-pill__val">
                {silver.done}/{silver.total}
              </span>
              <span className="grade-pill__name">Prata</span>
            </div>
            <div className="grade-pill grade-pill--bronze">
              <span className="grade-pill__val">
                {bronze.done}/{bronze.total}
              </span>
              <span className="grade-pill__name">Bronze</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
