import { useState, useEffect, useMemo } from 'react';
import {
  X,
  Search,
  Check,
  Loader2,
  ExternalLink,
  KeyRound,
  ClipboardPaste,
  AlertCircle,
  Sparkles,
  Gamepad2
} from 'lucide-react';
import { matchUnlockedNames, matchUnlockedFromText } from '../utils/trophyMatcher';

export function ImportProfileModal({ onClose, onApplyImport }) {
  const [platform, setPlatform] = useState('xbox');
  const [modeTab, setModeTab] = useState('direct');
  const [username, setUsername] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [npsso, setNpsso] = useState('');
  const [showCreds, setShowCreds] = useState(false);

  const [serverStatus, setServerStatus] = useState({
    checked: false,
    xboxConfigured: false,
    psnConfigured: false
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [profileInfo, setProfileInfo] = useState(null);
  const [matchedTrophies, setMatchedTrophies] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [importStrategy, setImportStrategy] = useState('merge');

  const [pastedText, setPastedText] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetch('/api/import-status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setServerStatus({
            checked: true,
            xboxConfigured: Boolean(data.xboxConfigured),
            psnConfigured: Boolean(data.psnConfigured)
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setServerStatus({ checked: true, xboxConfigured: false, psnConfigured: false });
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const pastedMatches = useMemo(() => matchUnlockedFromText(pastedText), [pastedText]);

  const handleDirectSearch = async (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setError(
        platform === 'xbox' ? 'Digite sua Gamertag do Xbox.' : 'Digite seu PSN ID da PlayStation.'
      );
      return;
    }

    setLoading(true);
    setError('');
    setInfoMsg('');
    setProfileInfo(null);
    setMatchedTrophies([]);
    setSelectedIds(new Set());

    try {
      const res = await fetch('/api/import-profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          username: username.trim(),
          apiKey: platform === 'xbox' ? apiKey.trim() : undefined,
          npsso: platform === 'psn' ? npsso.trim() : undefined
        })
      });

      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.code === 'MISSING_XBOX_KEY' || data.code === 'MISSING_PSN_NPSSO') {
          setShowCreds(true);
        }
        setError(data.error || 'Não foi possível buscar os dados deste perfil.');
        return;
      }

      setProfileInfo({
        displayName: data.displayName || username.trim(),
        avatar: data.avatar,
        platform: data.platform,
        gameFound: data.gameFound
      });

      if (!data.gameFound) {
        setInfoMsg(
          data.message ||
            'Perfil localizado, mas GTA VI não apareceu nos jogos públicos desta conta.'
        );
        return;
      }

      const matched = matchUnlockedNames(data.unlockedNames || []);
      setMatchedTrophies(matched);
      setSelectedIds(new Set(matched.map((t) => t.id)));

      if (matched.length === 0) {
        setInfoMsg(
          'GTA VI foi encontrado no perfil, mas ainda não há conquistas desbloqueadas visíveis.'
        );
      }
    } catch {
      setError(
        'Servidor de busca indisponível neste ambiente. Use a aba "Importar do Perfil Público" para importar sem precisar de chave ou servidor.'
      );
    } finally {
      setLoading(false);
    }
  };

  const activeList = modeTab === 'direct' ? matchedTrophies : pastedMatches;
  const effectiveSelectedIds =
    modeTab === 'direct' ? selectedIds : new Set(pastedMatches.map((t) => t.id));

  const totalSelectedGs = activeList
    .filter((t) => effectiveSelectedIds.has(t.id))
    .reduce((sum, t) => sum + (t.gamerscore || 0), 0);

  const handleToggleMatched = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleConfirmImport = () => {
    const ids = [...effectiveSelectedIds];
    if (ids.length === 0) return;
    const label =
      profileInfo?.displayName ||
      (username.trim()
        ? `${platform === 'xbox' ? 'Xbox' : 'PSN'}: ${username.trim()}`
        : '');
    onApplyImport(ids, importStrategy, label);
    onClose();
  };

  const cleanUser = encodeURIComponent(username.trim());
  const publicLinks =
    platform === 'xbox'
      ? [
          {
            label: 'Abrir na Xbox.com',
            url: username.trim()
              ? `https://www.xbox.com/pt-BR/play/user/${cleanUser}`
              : 'https://www.xbox.com/pt-BR/play'
          },
          {
            label: 'TrueAchievements',
            url: username.trim()
              ? `https://www.trueachievements.com/gamer/${cleanUser}`
              : 'https://www.trueachievements.com/game/Grand-Theft-Auto-VI/achievements'
          },
          {
            label: 'Exophase Xbox',
            url: username.trim()
              ? `https://www.exophase.com/xbox/user/${cleanUser}/`
              : 'https://www.exophase.com/'
          }
        ]
      : [
          {
            label: 'PSNProfiles',
            url: username.trim()
              ? `https://psnprofiles.com/${cleanUser}`
              : 'https://psnprofiles.com/'
          },
          {
            label: 'TrueTrophies',
            url: username.trim()
              ? `https://www.truetrophies.com/gamer/${cleanUser}`
              : 'https://www.truetrophies.com/'
          },
          {
            label: 'Exophase PSN',
            url: username.trim()
              ? `https://www.exophase.com/psn/user/${cleanUser}/`
              : 'https://www.exophase.com/'
          }
        ];

  const isServerConfigured =
    platform === 'xbox' ? serverStatus.xboxConfigured : serverStatus.psnConfigured;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="importProfileTitle"
      onClick={onClose}
    >
      <div className="modal-card modal-card--wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Gamepad2 size={24} color="#00e5ff" />
            <h2 id="importProfileTitle" className="modal-title">
              Importar Xbox / PSN
            </h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar janela">
            <X size={17} />
          </button>
        </div>

        <div className="modal-body">
          <div className="platform-switch" role="group" aria-label="Escolher plataforma">
            <button
              type="button"
              className={`platform-btn platform-btn--xbox ${platform === 'xbox' ? 'platform-btn--active' : ''}`}
              onClick={() => {
                setPlatform('xbox');
                setError('');
                setInfoMsg('');
              }}
            >
              <span className="gs-badge__g" aria-hidden="true">G</span>
              <span>Xbox Series X|S (Gamertag)</span>
            </button>

            <button
              type="button"
              className={`platform-btn platform-btn--psn ${platform === 'psn' ? 'platform-btn--active' : ''}`}
              onClick={() => {
                setPlatform('psn');
                setError('');
                setInfoMsg('');
              }}
            >
              <span className="psn-dot" aria-hidden="true">PS</span>
              <span>PlayStation 5 (PSN ID)</span>
            </button>
          </div>

          <div className="details-tabs" style={{ marginBottom: 4 }}>
            <button
              type="button"
              className={`details-tab ${modeTab === 'direct' ? 'details-tab--active' : ''}`}
              onClick={() => setModeTab('direct')}
            >
              <Search size={14} />
              <span>Busca Direta ({platform === 'xbox' ? 'Gamertag' : 'PSN ID'})</span>
            </button>
            <button
              type="button"
              className={`details-tab ${modeTab === 'paste' ? 'details-tab--active' : ''}`}
              onClick={() => setModeTab('paste')}
            >
              <ClipboardPaste size={14} />
              <span>Colar do Perfil Público (Sem chave)</span>
            </button>
          </div>

          {modeTab === 'direct' && (
            <form onSubmit={handleDirectSearch} className="import-form">
              <div className="field-group">
                <label htmlFor="gamerUsernameInput">
                  {platform === 'xbox' ? 'Gamertag do Xbox' : 'Online ID da PlayStation (PSN ID)'}
                </label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <input
                    id="gamerUsernameInput"
                    type="text"
                    className="field-input"
                    style={{ flex: '1 1 220px' }}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={platform === 'xbox' ? 'Ex.: MinhaGamertag' : 'Ex.: MeuPSN_ID'}
                  />
                  <button
                    type="submit"
                    className="icon-btn icon-btn--accent"
                    disabled={loading}
                  >
                    {loading ? <Loader2 size={15} className="spin-icon" /> : <Search size={15} />}
                    <span>{loading ? 'Buscando...' : 'Buscar GTA VI'}</span>
                  </button>
                </div>
                <span className="subcheck-note">
                  O perfil e o histórico de jogos/troféus precisam estar definidos como{' '}
                  <strong style={{ color: '#fff' }}>Público</strong> na sua conta.
                </span>
              </div>

              {!isServerConfigured && (
                <div className="cred-box">
                  <button
                    type="button"
                    className="cred-box__toggle"
                    onClick={() => setShowCreds((s) => !s)}
                  >
                    <KeyRound size={14} />
                    <span>
                      {platform === 'xbox'
                        ? 'Chave gratuita OpenXBL (xbl.io) para consulta direta'
                        : 'Token NPSSO da PlayStation para consulta direta'}
                    </span>
                  </button>

                  {showCreds && (
                    <div className="cred-box__body">
                      {platform === 'xbox' ? (
                        <>
                          <p className="subcheck-note" style={{ margin: 0 }}>
                            A Xbox Live exige uma chave gratuita da{' '}
                            <a href="https://xbl.io/" target="_blank" rel="noopener noreferrer">
                              OpenXBL (xbl.io)
                            </a>{' '}
                            (150 buscas/hora grátis). Cole abaixo ou defina{' '}
                            <code>OPENXBL_API_KEY</code> no <code>.env</code> do servidor.
                          </p>
                          <input
                            type="password"
                            className="field-input"
                            value={apiKey}
                            onChange={(e) => setApiKey(e.target.value)}
                            placeholder="Cole sua chave OpenXBL (X-Authorization)"
                          />
                        </>
                      ) : (
                        <>
                          <p className="subcheck-note" style={{ margin: 0 }}>
                            A PSN exige um token <strong>NPSSO</strong> (faça login em{' '}
                            <a
                              href="https://www.playstation.com/"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              playstation.com
                            </a>{' '}
                            e abra{' '}
                            <a
                              href="https://ca.account.sony.com/api/v1/ssocookie"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              ca.account.sony.com/api/v1/ssocookie
                            </a>
                            ). Cole abaixo ou salve em <code>PSN_NPSSO</code> no <code>.env</code>.
                          </p>
                          <input
                            type="password"
                            className="field-input"
                            value={npsso}
                            onChange={(e) => setNpsso(e.target.value)}
                            placeholder="Cole o token NPSSO de 64 caracteres"
                          />
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {error && (
                <div className="import-alert import-alert--error">
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <div>{error}</div>
                    <button
                      type="button"
                      className="link-inline-btn"
                      onClick={() => setModeTab('paste')}
                    >
                      Prefere importar sem chave? Usar Colar do Perfil Público →
                    </button>
                  </div>
                </div>
              )}

              {infoMsg && (
                <div className="import-alert import-alert--info">
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{infoMsg}</span>
                </div>
              )}

              {profileInfo && (
                <div className="import-profile-pill">
                  {profileInfo.avatar && (
                    <img src={profileInfo.avatar} alt={profileInfo.displayName} />
                  )}
                  <div>
                    <strong>{profileInfo.displayName}</strong>
                    <small>
                      {profileInfo.platform === 'xbox' ? 'Xbox Live' : 'PlayStation Network'} ·{' '}
                      {matchedTrophies.length} conquistas de GTA VI detectadas
                    </small>
                  </div>
                </div>
              )}
            </form>
          )}

          {modeTab === 'paste' && (
            <div className="import-form">
              <div className="field-group">
                <label htmlFor="quickIdInput">
                  Seu {platform === 'xbox' ? 'Gamertag Xbox' : 'PSN ID'} (para abrir seu perfil público)
                </label>
                <input
                  id="quickIdInput"
                  type="text"
                  className="field-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={platform === 'xbox' ? 'Ex.: MinhaGamertag' : 'Ex.: MeuPSN_ID'}
                />
                <div className="video-links" style={{ marginTop: 4 }}>
                  {publicLinks.map((lnk) => (
                    <a
                      key={lnk.label}
                      href={lnk.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="video-chip"
                    >
                      <ExternalLink size={13} />
                      <span>{lnk.label}</span>
                    </a>
                  ))}
                </div>
              </div>

              <div className="field-group">
                <label htmlFor="pasteTrophiesInput">
                  Cole aqui as conquistas já desbloqueadas de GTA VI (Português ou Inglês)
                </label>
                <textarea
                  id="pasteTrophiesInput"
                  className="field-input field-textarea"
                  rows={5}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Abra a lista de conquistas ganhas de GTA VI no seu perfil Xbox, PSNProfiles, TrueAchievements ou Exophase, selecione e cole aqui (Ctrl+C → Ctrl+V). O GTA Tracker reconhece automaticamente em PT-BR e Inglês."
                />
              </div>
            </div>
          )}

          {activeList.length > 0 && (
            <div className="import-preview">
              <div className="import-preview__head">
                <strong>
                  {effectiveSelectedIds.size} conquistas prontas para importar
                </strong>
                <span className="gs-badge">
                  <span className="gs-badge__g" aria-hidden="true">G</span>
                  <span>{totalSelectedGs} G</span>
                </span>
              </div>

              <div className="import-preview__list">
                {activeList.map((t) => {
                  const checked = effectiveSelectedIds.has(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`import-preview__item ${checked ? 'import-preview__item--on' : ''}`}
                      onClick={() => modeTab === 'direct' && handleToggleMatched(t.id)}
                    >
                      <span className="subcheck-box" aria-hidden="true">
                        <Check size={12} strokeWidth={3.2} />
                      </span>
                      <span style={{ flex: 1, textAlign: 'left' }}>{t.title}</span>
                      {t.gamerscore > 0 && (
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: '#8cfab3' }}>
                          {t.gamerscore}G
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="import-strategy-row">
                <label className="toggle-inline" style={{ fontSize: '0.82rem' }}>
                  <input
                    type="radio"
                    name="importStrategy"
                    checked={importStrategy === 'merge'}
                    onChange={() => setImportStrategy('merge')}
                  />
                  <span>Mesclar com meu checklist atual</span>
                </label>
                <label className="toggle-inline" style={{ fontSize: '0.82rem' }}>
                  <input
                    type="radio"
                    name="importStrategy"
                    checked={importStrategy === 'replace'}
                    onChange={() => setImportStrategy('replace')}
                  />
                  <span>Substituir conquistas marcadas</span>
                </label>
              </div>

              <button
                type="button"
                className="map-found-btn map-found-btn--done"
                onClick={handleConfirmImport}
                disabled={effectiveSelectedIds.size === 0}
              >
                <Sparkles size={16} />
                <span>Importar {effectiveSelectedIds.size} conquistas agora</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
