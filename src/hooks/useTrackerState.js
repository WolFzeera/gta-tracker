import { useState, useEffect, useCallback } from 'react';
import { TROPHIES } from '../data/trophies';
import { ALL_CHECKLIST_100_ITEMS } from '../data/checklist100';

const STORAGE_KEY = 'gta_tracker_vi_v1';

export const STORY_TROPHY_IDS = TROPHIES.filter((t) => t.tags.includes('História')).map((t) => t.id);

// Shared counters that represent the exact same stat between a trophy and Checklist 100%
const SHARED_COUNTER_LINKS = [
  { trophyId: 'sempre-no-corre', c100Id: 'c100-corridas', trophyTarget: 20, max: 40 },
  { trophyId: 'autos-achados', c100Id: 'c100-veiculos', trophyTarget: 100, max: 277 },
  { trophyId: 'lavou-ta-novo', c100Id: 'c100-notas', trophyTarget: 250000, max: 250000 }
];

// One-way / derived links from Checklist 100% numeric counters to trophies
const C100_TO_TROPHY_THRESHOLDS = [
  { c100Id: 'c100-acrobacias', trophyId: 'manobras-e-cranios-rachados', threshold: 250 },
  { c100Id: 'c100-estandes', trophyId: 'o-atirador', threshold: 42 },
  { c100Id: 'c100-drones', trophyId: 'top-fun', threshold: 42 },
  { c100Id: 'c100-corridas', trophyId: 'sempre-no-corre', threshold: 20 },
  { c100Id: 'c100-cartas', trophyId: 'nao-toca-no-meu-baralho', threshold: 3 },
  { c100Id: 'c100-waink', trophyId: 'so-no-waink', threshold: 100 },
  { c100Id: 'c100-desafios', trophyId: 'so-mais-uma-coisa', threshold: 50 },
  { c100Id: 'c100-veiculos', trophyId: 'autos-achados', threshold: 100 },
  { c100Id: 'c100-gangues', trophyId: 'fazendo-a-limpa', threshold: 39 },
  { c100Id: 'c100-notas', trophyId: 'lavou-ta-novo', threshold: 250000 },
  { c100Id: 'c100-meditacoes', trophyId: 'pensamentos-positivos', threshold: 18 },
  { c100Id: 'c100-bancos', trophyId: 'sacou-vazou', threshold: 22 },
  { c100Id: 'c100-bancos', trophyId: 'jogada-ensaiada-classica', threshold: 22 },
  { c100Id: 'c100-cacadas', trophyId: 'presa-facil', threshold: 15 },
  { c100Id: 'c100-videogames', trophyId: 'meia-lua-e-soco', threshold: 4 }
];

const DEFAULT_STATE = {
  profileName: 'Meu Progresso',
  completedTrophies: {},
  subChecks: {},
  subCounters: {},
  mapFound: {},
  updatedAt: null
};

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw);
    return {
      profileName:
        typeof parsed.profileName === 'string' && parsed.profileName.trim()
          ? parsed.profileName
          : DEFAULT_STATE.profileName,
      completedTrophies:
        parsed.completedTrophies && typeof parsed.completedTrophies === 'object'
          ? parsed.completedTrophies
          : {},
      subChecks:
        parsed.subChecks && typeof parsed.subChecks === 'object' ? parsed.subChecks : {},
      subCounters:
        parsed.subCounters && typeof parsed.subCounters === 'object' ? parsed.subCounters : {},
      mapFound:
        parsed.mapFound && typeof parsed.mapFound === 'object' ? parsed.mapFound : {},
      updatedAt: parsed.updatedAt || null
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function formatValue(val, currency = false) {
  if (currency) {
    return `$${Number(val || 0).toLocaleString('pt-BR')}`;
  }
  return Number(val || 0).toLocaleString('pt-BR');
}

export function getChecklist100Summary(state) {
  let completed = 0;
  const total = ALL_CHECKLIST_100_ITEMS.length;

  for (const item of ALL_CHECKLIST_100_ITEMS) {
    if (item.type === 'check') {
      if (state.subChecks[item.id]) completed += 1;
    } else {
      const val = Number(state.subCounters[item.id] || 0);
      if (val >= item.target) completed += 1;
    }
  }

  return {
    completed,
    total,
    percent: total > 0 ? Math.round((completed / total) * 100) : 0
  };
}

export function getTrackerProgress(trophy, state) {
  if (trophy.grade === 'platinum') {
    const others = TROPHIES.filter((t) => t.grade !== 'platinum');
    const done = others.filter((t) => state.completedTrophies[t.id]).length;
    const target = others.length;
    return {
      current: done,
      target,
      percent: Math.min(100, Math.round((done / target) * 100)),
      isTargetMet: done >= target,
      text: `${done}/${target} troféus`
    };
  }

  const tr = trophy.tracker;
  if (!tr) return null;

  if (tr.type === 'completion100') {
    const c100 = getChecklist100Summary(state);
    return {
      current: c100.completed,
      target: c100.total,
      percent: c100.percent,
      isTargetMet: c100.completed >= c100.total,
      text: `${c100.completed}/${c100.total} metas dos 100%`
    };
  }

  if (tr.type === 'checklist') {
    const done = tr.items.filter((it) => state.subChecks[it.id]).length;
    const target = tr.target;
    return {
      current: done,
      target,
      totalItems: tr.items.length,
      percent: Math.min(100, Math.round((done / target) * 100)),
      isTargetMet: done >= target,
      text: `${done}/${target}${tr.items.length > target ? ` (${tr.items.length} disp.)` : ''}`
    };
  }

  if (tr.type === 'counter') {
    const val = Number(state.subCounters[trophy.id] || 0);
    const target = tr.target;
    return {
      current: val,
      target,
      percent: Math.min(100, Math.round((val / target) * 100)),
      isTargetMet: val >= target,
      text: `${formatValue(val, tr.currency)} / ${formatValue(target, tr.currency)}`
    };
  }

  if (tr.type === 'counters') {
    const sum = tr.items.reduce((acc, it) => acc + Number(state.subCounters[it.id] || 0), 0);
    const target = tr.target;
    return {
      current: sum,
      target,
      percent: Math.min(100, Math.round((sum / target) * 100)),
      isTargetMet: sum >= target,
      text: `${sum}/${target}`
    };
  }

  if (tr.type === 'groups') {
    const allItems = tr.groups.flatMap((g) => g.items);
    const checkedItems = allItems.filter((it) => state.subChecks[it.id]).length;

    if (tr.mode === 'sum-counters') {
      const target = tr.target;
      return {
        current: checkedItems,
        target,
        totalSubItems: allItems.length,
        checkedSubItems: checkedItems,
        percent: Math.min(100, Math.round((checkedItems / target) * 100)),
        isTargetMet: checkedItems >= target,
        text: `${checkedItems}/${target}`
      };
    }

    const completedGroups = tr.groups.filter((g) => {
      if (tr.mode === 'any-in-group') {
        return g.items.some((it) => state.subChecks[it.id]);
      }
      return g.items.length > 0 && g.items.every((it) => state.subChecks[it.id]);
    }).length;

    const target = tr.target;
    return {
      current: completedGroups,
      target,
      totalGroups: tr.groups.length,
      totalSubItems: allItems.length,
      checkedSubItems: checkedItems,
      percent: Math.min(100, Math.round((completedGroups / target) * 100)),
      isTargetMet: completedGroups >= target,
      text:
        tr.mode === 'any-in-group'
          ? `${completedGroups}/${target} grupos · ${checkedItems}/${allItems.length} itens`
          : `${completedGroups}/${target} linhas · ${checkedItems}/${allItems.length} missões`
    };
  }

  return null;
}

function findTrophyBySubItemId(itemId) {
  return TROPHIES.find((t) => {
    const tr = t.tracker;
    if (!tr) return false;
    if (tr.type === 'checklist' || tr.type === 'counters') {
      return tr.items.some((it) => it.id === itemId);
    }
    if (tr.type === 'groups') {
      return tr.groups.some((g) => g.items.some((it) => it.id === itemId));
    }
    return false;
  });
}

function syncPlatinum(completedMap) {
  const platinum = TROPHIES.find((t) => t.grade === 'platinum');
  if (!platinum) return false;
  const wasPlat = Boolean(completedMap[platinum.id]);
  const allOthersDone = TROPHIES.filter((t) => t.grade !== 'platinum').every(
    (t) => completedMap[t.id]
  );
  if (allOthersDone) {
    completedMap[platinum.id] = true;
  } else {
    delete completedMap[platinum.id];
  }
  return !wasPlat && allOthersDone;
}

function syncLongaEstrada(nextState, newlyUnlocked) {
  const summary = getChecklist100Summary(nextState);
  const id = 'longa-estrada';
  const wasDone = Boolean(nextState.completedTrophies[id]);
  if (summary.completed >= summary.total) {
    nextState.completedTrophies[id] = true;
    if (!wasDone) {
      const tr = TROPHIES.find((t) => t.id === id);
      if (tr) newlyUnlocked.push(tr);
    }
  } else if (wasDone) {
    delete nextState.completedTrophies[id];
  }
}

function syncSubTrackerToChecklist100(trophy, nextState) {
  if (!trophy?.tracker) return;
  const progress = getTrackerProgress(trophy, nextState);
  if (!progress) return;

  if (trophy.id === 'manobras-e-cranios-rachados') {
    nextState.subCounters['c100-acrobacias'] = progress.current;
  } else if (trophy.id === 'o-atirador') {
    nextState.subCounters['c100-estandes'] = progress.current;
  } else if (trophy.id === 'top-fun') {
    nextState.subCounters['c100-drones'] = progress.checkedSubItems || 0;
  } else if (trophy.id === 'nao-toca-no-meu-baralho') {
    nextState.subCounters['c100-cartas'] = progress.current;
  } else if (trophy.id === 'so-no-waink') {
    nextState.subCounters['c100-waink'] = progress.current;
  } else if (trophy.id === 'so-mais-uma-coisa') {
    nextState.subCounters['c100-desafios'] = progress.current;
  } else if (trophy.id === 'fazendo-a-limpa') {
    nextState.subCounters['c100-gangues'] = Math.min(40, progress.checkedSubItems || 0);
  } else if (trophy.id === 'meia-lua-e-soco') {
    nextState.subCounters['c100-videogames'] = progress.current;
  } else if (trophy.id === 'pensamentos-positivos') {
    // Locais 1 e 10 contam 1 cada; locais 2..9 contam 2 cada (Jason + Lucia) = 18 total
    let medCount = 0;
    for (const it of trophy.tracker.items) {
      if (nextState.subChecks[it.id]) {
        medCount += it.id === 'med-1' || it.id === 'med-10' ? 1 : 2;
      }
    }
    nextState.subCounters['c100-meditacoes'] = medCount;
  }
}

export function useTrackerState() {
  const [state, setState] = useState(loadInitialState);
  const [toast, setToast] = useState(null);
  const [justUnlockedId, setJustUnlockedId] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota issues
    }
  }, [state]);

  const showToast = useCallback((title, message) => {
    setToast({ title, message, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  const triggerUnlockFeedback = useCallback(
    (unlockedList, gotPlatinum) => {
      if (gotPlatinum) {
        setJustUnlockedId('vice-city-cobra-caro');
        setTimeout(() => setJustUnlockedId(null), 1000);
        showToast('Platina Conquistada!', 'Vice City cobra caro! — 55/55 troféus');
        return;
      }
      if (!unlockedList || unlockedList.length === 0) return;

      const first = unlockedList[0];
      setJustUnlockedId(first.id);
      setTimeout(() => setJustUnlockedId(null), 950);

      if (unlockedList.length === 1) {
        showToast(
          first.grade === 'platinum' ? 'Platina Conquistada!' : 'Conquista Desbloqueada',
          first.title
        );
      } else {
        showToast(
          `${unlockedList.length} Conquistas Marcadas`,
          `${first.title} e mais ${unlockedList.length - 1}`
        );
      }
    },
    [showToast]
  );

  const toggleTrophy = useCallback(
    (trophy) => {
      let unlockedList = [];
      let gotPlatinum = false;

      setState((prev) => {
        const nextCompleted = { ...prev.completedTrophies };
        const nextSubChecks = { ...prev.subChecks };
        const nextSubCounters = { ...prev.subCounters };
        const willBeDone = !nextCompleted[trophy.id];

        if (willBeDone) {
          nextCompleted[trophy.id] = true;
          unlockedList = [trophy];
        } else {
          delete nextCompleted[trophy.id];
        }

        // Story trophy <-> Checklist 100% "Terminar a história principal"
        if (trophy.id === 'tem-que-saber-a-hora-de-sair') {
          if (willBeDone) {
            nextSubChecks['c100-historia'] = true;
            for (const sid of STORY_TROPHY_IDS) {
              if (!nextCompleted[sid]) {
                nextCompleted[sid] = true;
                const st = TROPHIES.find((t) => t.id === sid);
                if (st && st.id !== trophy.id) unlockedList.push(st);
              }
            }
          } else {
            delete nextSubChecks['c100-historia'];
          }
        } else if (STORY_TROPHY_IDS.includes(trophy.id)) {
          const allStoryDone = STORY_TROPHY_IDS.every((sid) => nextCompleted[sid]);
          if (allStoryDone) {
            nextSubChecks['c100-historia'] = true;
          } else {
            delete nextSubChecks['c100-historia'];
          }
        }

        // Sync direct trophy check with shared numeric counters & Checklist 100%
        if (willBeDone) {
          const shared = SHARED_COUNTER_LINKS.find((l) => l.trophyId === trophy.id);
          if (shared) {
            const current = Math.max(
              Number(nextSubCounters[shared.trophyId] || 0),
              Number(nextSubCounters[shared.c100Id] || 0)
            );
            const bumped = Math.max(current, shared.trophyTarget);
            nextSubCounters[shared.trophyId] = bumped;
            nextSubCounters[shared.c100Id] = bumped;
          }

          // Bump corresponding C100 threshold if still below
          for (const link of C100_TO_TROPHY_THRESHOLDS) {
            if (link.trophyId === trophy.id && link.c100Id !== 'c100-bancos') {
              const cur = Number(nextSubCounters[link.c100Id] || 0);
              if (cur < link.threshold) {
                nextSubCounters[link.c100Id] = link.threshold;
              }
            }
          }

          if (trophy.tracker?.type === 'counter') {
            const cur = Number(nextSubCounters[trophy.id] || 0);
            if (cur < trophy.tracker.target) {
              nextSubCounters[trophy.id] = trophy.tracker.target;
            }
          }
        }

        const nextState = {
          ...prev,
          completedTrophies: nextCompleted,
          subChecks: nextSubChecks,
          subCounters: nextSubCounters,
          updatedAt: new Date().toISOString()
        };

        if (trophy.id !== 'longa-estrada') {
          syncLongaEstrada(nextState, unlockedList);
        }

        if (trophy.id !== 'vice-city-cobra-caro') {
          gotPlatinum = syncPlatinum(nextState.completedTrophies);
        }

        return nextState;
      });

      setTimeout(() => triggerUnlockFeedback(unlockedList, gotPlatinum), 0);
    },
    [triggerUnlockFeedback]
  );

  const toggleSubCheck = useCallback(
    (itemId, forceValue) => {
      const unlockedList = [];
      let gotPlatinum = false;

      setState((prev) => {
        const nextSubChecks = { ...prev.subChecks };
        const nextCompleted = { ...prev.completedTrophies };
        const nextSubCounters = { ...prev.subCounters };
        const nextVal = typeof forceValue === 'boolean' ? forceValue : !nextSubChecks[itemId];

        if (nextVal) {
          nextSubChecks[itemId] = true;
        } else {
          delete nextSubChecks[itemId];
        }

        const nextState = {
          ...prev,
          completedTrophies: nextCompleted,
          subChecks: nextSubChecks,
          subCounters: nextSubCounters,
          updatedAt: new Date().toISOString()
        };

        // Special Case: Checklist 100% "Terminar a história principal" -> ALL 12 story trophies!
        if (itemId === 'c100-historia') {
          for (const sid of STORY_TROPHY_IDS) {
            if (nextVal) {
              if (!nextCompleted[sid]) {
                nextCompleted[sid] = true;
                const tr = TROPHIES.find((t) => t.id === sid);
                if (tr) unlockedList.push(tr);
              }
            } else {
              delete nextCompleted[sid];
            }
          }
        } else {
          // Check if item belongs to a trophy sub-tracker
          const owner = findTrophyBySubItemId(itemId);
          if (owner) {
            syncSubTrackerToChecklist100(owner, nextState);
            const prog = getTrackerProgress(owner, nextState);
            if (prog) {
              const wasDone = Boolean(nextCompleted[owner.id]);
              if (prog.isTargetMet) {
                nextCompleted[owner.id] = true;
                if (!wasDone) unlockedList.push(owner);
              } else if (wasDone) {
                delete nextCompleted[owner.id];
              }
            }
          }
        }

        syncLongaEstrada(nextState, unlockedList);
        gotPlatinum = syncPlatinum(nextState.completedTrophies);

        return nextState;
      });

      setTimeout(() => triggerUnlockFeedback(unlockedList, gotPlatinum), 0);
    },
    [triggerUnlockFeedback]
  );

  const toggleSubGroup = useCallback(
    (itemIds, markDone) => {
      const unlockedList = [];
      let gotPlatinum = false;

      setState((prev) => {
        const nextSubChecks = { ...prev.subChecks };
        const nextCompleted = { ...prev.completedTrophies };
        const nextSubCounters = { ...prev.subCounters };

        for (const id of itemIds) {
          if (markDone) {
            nextSubChecks[id] = true;
          } else {
            delete nextSubChecks[id];
          }
        }

        const nextState = {
          ...prev,
          completedTrophies: nextCompleted,
          subChecks: nextSubChecks,
          subCounters: nextSubCounters,
          updatedAt: new Date().toISOString()
        };

        const owner = itemIds.length > 0 ? findTrophyBySubItemId(itemIds[0]) : null;
        if (owner) {
          syncSubTrackerToChecklist100(owner, nextState);
          const prog = getTrackerProgress(owner, nextState);
          if (prog) {
            const wasDone = Boolean(nextCompleted[owner.id]);
            if (prog.isTargetMet) {
              nextCompleted[owner.id] = true;
              if (!wasDone) unlockedList.push(owner);
            } else if (wasDone) {
              delete nextCompleted[owner.id];
            }
          }
        }

        syncLongaEstrada(nextState, unlockedList);
        gotPlatinum = syncPlatinum(nextState.completedTrophies);

        return nextState;
      });

      setTimeout(() => triggerUnlockFeedback(unlockedList, gotPlatinum), 0);
    },
    [triggerUnlockFeedback]
  );

  const setSubCounter = useCallback(
    (counterId, value, max) => {
      const clean = Math.max(
        0,
        Math.min(typeof max === 'number' ? max : 9999999, Math.floor(Number(value) || 0))
      );

      const unlockedList = [];
      let gotPlatinum = false;

      setState((prev) => {
        const nextSubCounters = { ...prev.subCounters, [counterId]: clean };
        const nextCompleted = { ...prev.completedTrophies };
        const nextSubChecks = { ...prev.subChecks };

        // Mirror shared counters (e.g. sempre-no-corre <-> c100-corridas)
        for (const link of SHARED_COUNTER_LINKS) {
          if (counterId === link.trophyId) {
            nextSubCounters[link.c100Id] = Math.min(link.max, clean);
          } else if (counterId === link.c100Id) {
            nextSubCounters[link.trophyId] = Math.min(link.max, clean);
          }
        }

        const nextState = {
          ...prev,
          completedTrophies: nextCompleted,
          subChecks: nextSubChecks,
          subCounters: nextSubCounters,
          updatedAt: new Date().toISOString()
        };

        // 1. Direct single-counter trophy
        const directTrophy = TROPHIES.find(
          (t) => t.id === counterId && t.tracker?.type === 'counter'
        );
        if (directTrophy) {
          const wasDone = Boolean(nextCompleted[directTrophy.id]);
          if (clean >= directTrophy.tracker.target) {
            nextCompleted[directTrophy.id] = true;
            if (!wasDone) unlockedList.push(directTrophy);
          } else if (wasDone) {
            delete nextCompleted[directTrophy.id];
          }
        }

        // 2. Multi-counter trophy (e.g. acrobacias, WAiNK, desafios)
        const multiOwner = findTrophyBySubItemId(counterId);
        if (multiOwner) {
          syncSubTrackerToChecklist100(multiOwner, nextState);
          const prog = getTrackerProgress(multiOwner, nextState);
          if (prog) {
            const wasDone = Boolean(nextCompleted[multiOwner.id]);
            if (prog.isTargetMet) {
              nextCompleted[multiOwner.id] = true;
              if (!wasDone) unlockedList.push(multiOwner);
            } else if (wasDone) {
              delete nextCompleted[multiOwner.id];
            }
          }
        }

        // 3. Checklist 100% counter -> auto-complete linked trophies
        const c100Links = C100_TO_TROPHY_THRESHOLDS.filter((l) => l.c100Id === counterId);
        for (const link of c100Links) {
          const targetTrophy = TROPHIES.find((t) => t.id === link.trophyId);
          if (!targetTrophy) continue;
          const wasDone = Boolean(nextCompleted[targetTrophy.id]);
          if (clean >= link.threshold) {
            nextCompleted[targetTrophy.id] = true;
            if (!wasDone) unlockedList.push(targetTrophy);
          } else if (wasDone) {
            delete nextCompleted[targetTrophy.id];
          }
        }

        syncLongaEstrada(nextState, unlockedList);
        gotPlatinum = syncPlatinum(nextState.completedTrophies);

        return nextState;
      });

      setTimeout(() => triggerUnlockFeedback(unlockedList, gotPlatinum), 0);
    },
    [triggerUnlockFeedback]
  );

  const toggleMapFound = useCallback((locationId) => {
    setState((prev) => {
      const nextMap = { ...prev.mapFound };
      if (nextMap[locationId]) {
        delete nextMap[locationId];
      } else {
        nextMap[locationId] = true;
      }
      return {
        ...prev,
        mapFound: nextMap,
        updatedAt: new Date().toISOString()
      };
    });
  }, []);

  const setProfileName = useCallback((name) => {
    setState((prev) => ({
      ...prev,
      profileName: name.trim() || 'Meu Progresso',
      updatedAt: new Date().toISOString()
    }));
  }, []);

  const exportBackup = useCallback(() => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `gta-tracker-vi-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Backup Exportado', 'Arquivo JSON salvo no seu dispositivo.');
  }, [state, showToast]);

  const importBackup = useCallback(
    (jsonText) => {
      try {
        const parsed = JSON.parse(jsonText);
        if (!parsed || typeof parsed !== 'object') {
          throw new Error('Formato inválido');
        }
        setState({
          profileName:
            typeof parsed.profileName === 'string' ? parsed.profileName : 'Meu Progresso',
          completedTrophies:
            parsed.completedTrophies && typeof parsed.completedTrophies === 'object'
              ? parsed.completedTrophies
              : {},
          subChecks:
            parsed.subChecks && typeof parsed.subChecks === 'object' ? parsed.subChecks : {},
          subCounters:
            parsed.subCounters && typeof parsed.subCounters === 'object' ? parsed.subCounters : {},
          mapFound:
            parsed.mapFound && typeof parsed.mapFound === 'object' ? parsed.mapFound : {},
          updatedAt: new Date().toISOString()
        });
        showToast('Backup Importado', 'Seu checklist foi restaurado com sucesso.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Arquivo JSON inválido ou incompatível.' };
      }
    },
    [showToast]
  );

  const applyImportedTrophies = useCallback(
    (trophyIds, mode = 'merge', importedLabel = '') => {
      if (!Array.isArray(trophyIds)) return;

      setState((prev) => {
        const nextCompleted = mode === 'replace' ? {} : { ...prev.completedTrophies };
        const nextSubChecks = { ...prev.subChecks };
        const nextSubCounters = { ...prev.subCounters };

        for (const id of trophyIds) {
          const trophy = TROPHIES.find((t) => t.id === id);
          if (!trophy) continue;
          nextCompleted[trophy.id] = true;

          // Sync linked Checklist 100% thresholds when imported
          const shared = SHARED_COUNTER_LINKS.find((l) => l.trophyId === trophy.id);
          if (shared) {
            const bumped = Math.max(
              Number(nextSubCounters[shared.trophyId] || 0),
              Number(nextSubCounters[shared.c100Id] || 0),
              shared.trophyTarget
            );
            nextSubCounters[shared.trophyId] = bumped;
            nextSubCounters[shared.c100Id] = bumped;
          }

          for (const link of C100_TO_TROPHY_THRESHOLDS) {
            if (link.trophyId === trophy.id && link.c100Id !== 'c100-bancos') {
              const cur = Number(nextSubCounters[link.c100Id] || 0);
              if (cur < link.threshold) nextSubCounters[link.c100Id] = link.threshold;
            }
          }
        }

        // Sync story completion check if all 12 story trophies or final mission are unlocked
        if (
          nextCompleted['tem-que-saber-a-hora-de-sair'] ||
          STORY_TROPHY_IDS.every((sid) => nextCompleted[sid])
        ) {
          nextSubChecks['c100-historia'] = true;
          for (const sid of STORY_TROPHY_IDS) nextCompleted[sid] = true;
        } else if (mode === 'replace') {
          delete nextSubChecks['c100-historia'];
        }

        const nextState = {
          ...prev,
          profileName: importedLabel ? importedLabel : prev.profileName,
          completedTrophies: nextCompleted,
          subChecks: nextSubChecks,
          subCounters: nextSubCounters,
          updatedAt: new Date().toISOString()
        };

        syncLongaEstrada(nextState, []);
        syncPlatinum(nextState.completedTrophies);

        return nextState;
      });

      showToast(
        'Progresso Importado',
        `${trophyIds.length} conquistas sincronizadas${importedLabel ? ` (${importedLabel})` : ''}.`
      );
    },
    [showToast]
  );

  const resetAll = useCallback(() => {
    setState({ ...DEFAULT_STATE, updatedAt: new Date().toISOString() });
    showToast('Progresso Zerado', 'Todas as marcações foram limpas.');
  }, [showToast]);

  return {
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
  };
}
