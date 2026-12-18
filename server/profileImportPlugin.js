import { loadEnv } from 'vite';

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 100_000) {
        reject(new Error('Requisição muito grande.'));
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('JSON inválido.'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function isGta6Title(name = '') {
  const n = String(name).toLowerCase();
  return (
    n.includes('grand theft auto vi') ||
    n.includes('grand theft auto 6') ||
    /\bgta\s*(vi|6)\b/.test(n)
  );
}

async function fetchXboxProfile(gamertag, apiKey) {
  if (!apiKey) {
    return {
      status: 400,
      payload: {
        ok: false,
        code: 'MISSING_XBOX_KEY',
        error:
          'Informe uma chave gratuita da OpenXBL (xbl.io) ou configure OPENXBL_API_KEY no arquivo .env para buscar direto pela Gamertag.'
      }
    };
  }

  const headers = {
    'X-Authorization': apiKey.trim(),
    Accept: 'application/json',
    'Accept-Language': 'pt-BR,en-US;q=0.9'
  };

  // 1. Resolve Gamertag -> XUID
  const searchRes = await fetch(
    `https://xbl.io/api/v2/search/${encodeURIComponent(gamertag.trim())}`,
    { headers }
  );

  if (searchRes.status === 401 || searchRes.status === 403) {
    return {
      status: 401,
      payload: {
        ok: false,
        error: 'Chave OpenXBL inválida ou expirada. Gere uma nova chave gratuita em xbl.io.'
      }
    };
  }

  if (!searchRes.ok) {
    return {
      status: searchRes.status,
      payload: {
        ok: false,
        error: `Não foi possível consultar a Gamertag na Xbox Live (HTTP ${searchRes.status}).`
      }
    };
  }

  const searchData = await searchRes.json();
  const people = searchData?.people || [];
  const exact =
    people.find(
      (p) =>
        String(p.gamertag || '').toLowerCase() === gamertag.trim().toLowerCase() ||
        String(p.modernGamertag || '').toLowerCase() === gamertag.trim().toLowerCase()
    ) || people[0];

  if (!exact?.xuid) {
    return {
      status: 404,
      payload: {
        ok: false,
        error: `Gamertag "${gamertag}" não encontrada na Xbox Live.`
      }
    };
  }

  const xuid = exact.xuid;
  const displayName = exact.gamertag || exact.modernGamertag || gamertag;
  const avatar = exact.displayPicRaw || null;

  // 2. Fetch player's game titles to locate GTA VI
  const titlesRes = await fetch(`https://xbl.io/api/v2/achievements/player/${xuid}`, { headers });
  if (!titlesRes.ok) {
    return {
      status: titlesRes.status,
      payload: {
        ok: false,
        error:
          'Não foi possível ler a lista de jogos deste perfil. Verifique se o histórico de jogos e conquistas está público no Xbox.'
      }
    };
  }

  const titlesData = await titlesRes.json();
  const titles = titlesData?.titles || [];
  const gta6 = titles.find((t) => isGta6Title(t.name));

  if (!gta6?.titleId) {
    return {
      status: 200,
      payload: {
        ok: true,
        platform: 'xbox',
        displayName,
        avatar,
        gameFound: false,
        unlockedNames: [],
        message:
          'Perfil encontrado, mas Grand Theft Auto VI não apareceu no histórico público de conquistas desta Gamertag.'
      }
    };
  }

  // 3. Fetch player's GTA VI achievements
  const achRes = await fetch(
    `https://xbl.io/api/v2/achievements/player/${xuid}/${gta6.titleId}`,
    { headers }
  );
  if (!achRes.ok) {
    return {
      status: achRes.status,
      payload: {
        ok: false,
        error: 'Não foi possível carregar as conquistas de GTA VI deste perfil.'
      }
    };
  }

  const achData = await achRes.json();
  const achievements = achData?.achievements || [];
  const unlockedNames = achievements
    .filter((a) => String(a.progressState || '').toLowerCase() === 'achieved')
    .map((a) => a.name)
    .filter(Boolean);

  return {
    status: 200,
    payload: {
      ok: true,
      platform: 'xbox',
      displayName,
      avatar,
      gameFound: true,
      totalInGame: achievements.length,
      unlockedNames
    }
  };
}

async function fetchPsnProfile(psnId, npsso) {
  if (!npsso) {
    return {
      status: 400,
      payload: {
        ok: false,
        code: 'MISSING_PSN_NPSSO',
        error:
          'Informe seu token NPSSO da PlayStation ou configure PSN_NPSSO no arquivo .env para buscar direto pelo PSN ID.'
      }
    };
  }

  const psn = await import('psn-api');

  let authorization;
  try {
    const accessCode = await psn.exchangeNpssoForAccessCode(npsso.trim());
    authorization = await psn.exchangeAccessCodeForAuthTokens(accessCode);
  } catch {
    return {
      status: 401,
      payload: {
        ok: false,
        error:
          'Token NPSSO inválido ou expirado. Acesse playstation.com logado e copie o valor do cookie NPSSO atualizado.'
      }
    };
  }

  // 1. Resolve PSN ID -> accountId
  const searchRes = await psn.makeUniversalSearch(
    authorization,
    psnId.trim(),
    'SocialAllAccounts'
  );
  const candidates = searchRes?.domainResponses?.[0]?.results || [];
  const match =
    candidates.find(
      (c) =>
        String(c.socialMetadata?.onlineId || '').toLowerCase() === psnId.trim().toLowerCase()
    ) || candidates[0];

  const accountId = match?.socialMetadata?.accountId;
  if (!accountId) {
    return {
      status: 404,
      payload: {
        ok: false,
        error: `PSN ID "${psnId}" não encontrado na PlayStation Network.`
      }
    };
  }

  const displayName = match?.socialMetadata?.onlineId || psnId;
  const avatar = match?.socialMetadata?.avatarUrl || null;

  // 2. Fetch player's trophy titles
  let userTitles;
  try {
    userTitles = await psn.getUserTitles(authorization, accountId, { limit: 250 });
  } catch {
    return {
      status: 403,
      payload: {
        ok: false,
        error:
          'Os troféus deste perfil estão configurados como privados na PSN. Altere a privacidade de Histórico de Jogos/Troféus para Público.'
      }
    };
  }

  const gta6 = (userTitles?.trophyTitles || []).find((t) => isGta6Title(t.trophyTitleName));
  if (!gta6?.npCommunicationId) {
    return {
      status: 200,
      payload: {
        ok: true,
        platform: 'psn',
        displayName,
        avatar,
        gameFound: false,
        unlockedNames: [],
        message:
          'Perfil encontrado, mas Grand Theft Auto VI não apareceu na lista pública de troféus deste PSN ID.'
      }
    };
  }

  const npServiceName = gta6.trophyTitlePlatform?.includes('PS5') ? 'trophy2' : 'trophy';

  // 3. Fetch title trophy definitions + user earned status
  const [titleTrophiesRes, earnedRes] = await Promise.all([
    psn.getTitleTrophies(authorization, gta6.npCommunicationId, 'all', { npServiceName }),
    psn.getUserTrophiesEarnedForTitle(
      authorization,
      accountId,
      gta6.npCommunicationId,
      'all',
      { npServiceName }
    )
  ]);

  const nameById = new Map();
  for (const t of titleTrophiesRes?.trophies || []) {
    if (t.trophyName) {
      nameById.set(t.trophyId, t.trophyName);
    }
  }

  const unlockedNames = (earnedRes?.trophies || [])
    .filter((t) => t.earned)
    .map((t) => nameById.get(t.trophyId))
    .filter(Boolean);

  return {
    status: 200,
    payload: {
      ok: true,
      platform: 'psn',
      displayName,
      avatar,
      gameFound: true,
      totalInGame: (titleTrophiesRes?.trophies || []).length,
      unlockedNames
    }
  };
}

export function profileImportPlugin() {
  let env = {};

  function attachMiddleware(middlewares) {
    middlewares.use(async (req, res, next) => {
      if (!req.url) return next();

      if (req.url === '/api/import-status' && req.method === 'GET') {
        return sendJson(res, 200, {
          xboxConfigured: Boolean(env.OPENXBL_API_KEY || process.env.OPENXBL_API_KEY),
          psnConfigured: Boolean(env.PSN_NPSSO || process.env.PSN_NPSSO)
        });
      }

      if (req.url === '/api/import-profile' && req.method === 'POST') {
        try {
          const body = await readJsonBody(req);
          const platform = String(body.platform || '').toLowerCase();
          const username = String(body.username || '').trim();

          if (!username) {
            return sendJson(res, 400, {
              ok: false,
              error: 'Digite uma Gamertag do Xbox ou PSN ID.'
            });
          }

          if (platform === 'xbox') {
            const key = body.apiKey || env.OPENXBL_API_KEY || process.env.OPENXBL_API_KEY || '';
            const result = await fetchXboxProfile(username, key);
            return sendJson(res, result.status, result.payload);
          }

          if (platform === 'psn') {
            const token = body.npsso || env.PSN_NPSSO || process.env.PSN_NPSSO || '';
            const result = await fetchPsnProfile(username, token);
            return sendJson(res, result.status, result.payload);
          }

          return sendJson(res, 400, { ok: false, error: 'Plataforma inválida.' });
        } catch (err) {
          return sendJson(res, 500, {
            ok: false,
            error: err?.message || 'Erro interno ao consultar perfil.'
          });
        }
      }

      return next();
    });
  }

  return {
    name: 'gta-tracker-profile-import',
    configResolved(config) {
      env = loadEnv(config.mode, config.root, '');
    },
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    }
  };
}
