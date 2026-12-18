import { TROPHIES } from '../data/trophies.js';

function normalize(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[’'`"“”.,!?…*:;()\-_/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const TROPHY_SIGNATURES = TROPHIES.map((t) => {
  const aliases = new Set([normalize(t.title), normalize(t.enTitle)]);

  // Add common alternate spellings/censored forms
  if (t.id === 't-rabeta-droga-e-grana') {
    aliases.add('t rabeta droga e grana');
    aliases.add('t ass drug money');
    aliases.add('ts ass drug money');
    aliases.add('tits ass drug money');
  }
  if (t.id === 'dwngrade') {
    aliases.add('dwnfall');
    aliases.add('dwngrade');
  }
  if (t.id === 'tanquinho-invejavel') {
    aliases.add('challenging tank');
    aliases.add('tank you very much');
  }

  return {
    trophy: t,
    aliases: [...aliases].filter((a) => a.length >= 3)
  };
});

/**
 * Matches an array of unlocked achievement/trophy names (PT-BR or EN) from Xbox/PSN APIs.
 */
export function matchUnlockedNames(unlockedNames = []) {
  const matched = new Map();

  for (const rawName of unlockedNames) {
    const norm = normalize(rawName);
    if (!norm) continue;

    for (const sig of TROPHY_SIGNATURES) {
      if (sig.aliases.includes(norm)) {
        matched.set(sig.trophy.id, sig.trophy);
        break;
      }
    }
  }

  return [...matched.values()];
}

/**
 * Matches unlocked trophies from pasted text (e.g., copied from Xbox.com, PSNProfiles,
 * TrueAchievements, TrueTrophies, or Exophase — works in Portuguese and English).
 * Ignores common "locked" lines when pasting full tables if possible.
 */
export function matchUnlockedFromText(rawText = '') {
  if (!rawText || !rawText.trim()) return [];

  const normFull = ` ${normalize(rawText)} `;
  const matched = new Map();

  for (const sig of TROPHY_SIGNATURES) {
    for (const alias of sig.aliases) {
      // Short words like "trust" or "strike" require whole-word boundaries
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`);
      if (regex.test(normFull)) {
        matched.set(sig.trophy.id, sig.trophy);
        break;
      }
    }
  }

  return [...matched.values()];
}
