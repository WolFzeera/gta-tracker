import { useState, useRef } from 'react';
import { X, Download, Upload, Trash2, Save } from 'lucide-react';

export function BackupModal({
  state,
  onClose,
  onSetProfileName,
  onExport,
  onImport,
  onReset
}) {
  const [nameInput, setNameInput] = useState(state.profileName);
  const [importError, setImportError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef(null);

  const handleSaveName = (e) => {
    e.preventDefault();
    onSetProfileName(nameInput);
    onClose();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = onImport(String(reader.result || ''));
      if (!res.ok) {
        setImportError(res.error);
      } else {
        setImportError('');
        onClose();
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="backupModalTitle" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 id="backupModalTitle" className="modal-title">
            Perfil & Backup Local
          </h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Fechar janela">
            <X size={17} />
          </button>
        </div>

        <div className="modal-body">
          <p className="subcheck-note" style={{ fontSize: '0.84rem', margin: 0 }}>
            Cada pessoa que acessa o <strong>GTA Tracker</strong> tem seu próprio checklist salvo
            automaticamente neste navegador. Exporte um arquivo JSON para levar seu progresso para outro
            PC ou celular.
          </p>

          <form onSubmit={handleSaveName} className="field-group">
            <label htmlFor="profileNameInput">Nome do perfil</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="profileNameInput"
                type="text"
                className="field-input"
                style={{ flex: 1 }}
                value={nameInput}
                maxLength={32}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder="Ex.: Save Principal, PS5..."
              />
              <button type="submit" className="icon-btn icon-btn--accent">
                <Save size={15} />
                <span>Salvar</span>
              </button>
            </div>
          </form>

          <div className="field-group">
            <label>Backup em arquivo (.json)</label>
            <div className="modal-actions">
              <button type="button" className="icon-btn icon-btn--accent" onClick={onExport}>
                <Download size={15} />
                <span>Exportar Backup</span>
              </button>

              <button type="button" className="icon-btn" onClick={() => fileRef.current?.click()}>
                <Upload size={15} />
                <span>Importar Backup</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
            </div>
            {importError && (
              <span style={{ color: '#ff8787', fontSize: '0.8rem', fontWeight: 600 }}>{importError}</span>
            )}
          </div>

          <div
            style={{
              marginTop: 8,
              paddingTop: 14,
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap'
            }}
          >
            <span className="subcheck-note">
              {confirmReset ? 'Tem certeza? Isso apaga todas as marcações.' : 'Começar um novo checklist do zero'}
            </span>
            {!confirmReset ? (
              <button
                type="button"
                className="icon-btn icon-btn--danger"
                onClick={() => setConfirmReset(true)}
              >
                <Trash2 size={15} />
                <span>Zerar Progresso</span>
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="icon-btn" onClick={() => setConfirmReset(false)}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="icon-btn icon-btn--danger"
                  onClick={() => {
                    onReset();
                    setConfirmReset(false);
                    onClose();
                  }}
                >
                  <Trash2 size={15} />
                  <span>Confirmar Reset</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
