/**
 * Relais Cloudflare pour « Miskatonic's Archives ».
 *
 * Il garde la clé API Google côté serveur : elle n'apparaît plus ni dans le dépôt GitHub, ni dans la page.
 * Le site appelle ce relais, qui interroge Google Drive à sa place.
 *
 * Réglages à créer dans Cloudflare (Workers ▸ votre worker ▸ Settings ▸ Variables and Secrets) :
 *   DRIVE_API_KEY   (type « Secret »)  la clé API Google, restreinte à « Google Drive API »
 *   ROOT_ID         (type « Texte »)   identifiant du dossier Drive racine
 *   ALLOWED_ORIGIN  (type « Texte »)   adresse du site, sans « / » final : https://PSEUDO.github.io
 *
 * Routes :
 *   GET /list?parent=ID[&pageToken=…]   contenu d'un dossier (le dossier racine ou un de ses sous-dossiers)
 *   GET /media/ID                       début d'un fichier ou fichier entier, avec « Range » (étiquettes mp3, secours)
 */

const DRIVE = 'https://www.googleapis.com/drive/v3/files';
const ID_RE = /^[A-Za-z0-9_-]{1,100}$/;
const FOLDER_MIME = 'application/vnd.google-apps.folder';
const TTL = 3600; // secondes de mémoire pour « ce dossier / fichier appartient bien à l'archive »

function cors(env, extra = {}) {
  return {
    'access-control-allow-origin': env.ALLOWED_ORIGIN,
    'access-control-allow-headers': 'Range',
    'access-control-expose-headers': 'Content-Range, Content-Length, Accept-Ranges, Content-Type',
    vary: 'Origin',
    ...extra,
  };
}
const json = (env, status, body, extra) =>
  new Response(JSON.stringify(body), { status, headers: cors(env, { 'content-type': 'application/json', ...extra }) });

async function driveGet(env, id, fields) {
  const u = new URL(`${DRIVE}/${id}`);
  u.searchParams.set('fields', fields);
  u.searchParams.set('key', env.DRIVE_API_KEY);
  return fetch(u);
}

/** Vrai si l'élément est le dossier racine, ou est directement dans le dossier racine (albums), ou dans un album. */
async function belongsToArchive(env, id, ctx) {
  if (id === env.ROOT_ID) return true;
  const cache = caches.default;
  const ck = new Request(`https://cache.invalid/ok/${env.ROOT_ID}/${id}`);
  const hit = await cache.match(ck);
  if (hit) return (await hit.text()) === '1';

  let ok = false;
  let cur = id;
  for (let depth = 0; depth < 3 && !ok; depth++) {
    const r = await driveGet(env, cur, 'parents');
    if (!r.ok) break;
    const { parents = [] } = await r.json();
    if (parents.includes(env.ROOT_ID)) { ok = true; break; }
    if (!parents.length) break;
    cur = parents[0];
  }
  const save = cache.put(ck, new Response(ok ? '1' : '0', { headers: { 'cache-control': `max-age=${ok ? TTL : 60}` } }));
  if (ctx && ctx.waitUntil) ctx.waitUntil(save); else await save;
  return ok;
}

export default {
  async fetch(request, env, ctx) {
    if (!env.DRIVE_API_KEY || !env.ROOT_ID || !env.ALLOWED_ORIGIN) {
      return new Response('Relais mal configuré : DRIVE_API_KEY, ROOT_ID et ALLOWED_ORIGIN sont requis.', { status: 500 });
    }
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env, { 'access-control-max-age': '86400' }) });
    if (request.method !== 'GET') return json(env, 405, { error: { message: 'méthode non autorisée' } });

    // Un navigateur envoie « Origin » pour les appels du site : on refuse ceux qui viennent d'ailleurs.
    // (Les lecteurs audio/image n'envoient pas « Origin » : ils restent acceptés.)
    const origin = request.headers.get('Origin');
    if (origin && origin !== env.ALLOWED_ORIGIN) return json(env, 403, { error: { message: 'origine non autorisée' } });

    const url = new URL(request.url);

    // ── Liste d'un dossier ──
    if (url.pathname === '/list') {
      const parent = url.searchParams.get('parent') || '';
      if (!ID_RE.test(parent)) return json(env, 400, { error: { message: 'dossier invalide' } });
      if (!(await belongsToArchive(env, parent, ctx))) return json(env, 404, { error: { message: 'dossier hors archive' } });

      const u = new URL(DRIVE);
      u.searchParams.set('q', `'${parent}' in parents and trashed=false`);
      u.searchParams.set('fields', 'nextPageToken,files(id,name,mimeType,createdTime,modifiedTime)');
      u.searchParams.set('pageSize', '1000');
      u.searchParams.set('key', env.DRIVE_API_KEY);
      const pt = url.searchParams.get('pageToken');
      if (pt) u.searchParams.set('pageToken', pt);
      const r = await fetch(u);
      return new Response(r.body, { status: r.status, headers: cors(env, { 'content-type': 'application/json', 'cache-control': 'no-store' }) });
    }

    // ── Fichier (Range accepté) ──
    const m = /^\/media\/([^/]+)$/.exec(url.pathname);
    if (m) {
      const id = m[1];
      if (!ID_RE.test(id)) return json(env, 400, { error: { message: 'fichier invalide' } });
      if (!(await belongsToArchive(env, id, ctx))) return json(env, 404, { error: { message: 'fichier hors archive' } });

      const u = new URL(`${DRIVE}/${id}`);
      u.searchParams.set('alt', 'media');
      u.searchParams.set('key', env.DRIVE_API_KEY);
      const headers = {};
      const range = request.headers.get('Range');
      if (range) headers.Range = range;
      const r = await fetch(u, { headers });
      const h = cors(env);
      for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges']) {
        const v = r.headers.get(k);
        if (v) h[k] = v;
      }
      if (!h['accept-ranges']) h['accept-ranges'] = 'bytes';
      h['cache-control'] = 'private, max-age=3600';
      return new Response(r.body, { status: r.status, headers: h });
    }

    return json(env, 404, { error: { message: 'introuvable' } });
  },
};
