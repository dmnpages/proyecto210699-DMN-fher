/* Verificador «EN VIVO» de Dreamers Media Nicaragua (Cloudflare Worker, plan gratis).
   Cada 2 minutos mira quién está transmitiendo y guarda la lista; la página la lee en /.
   Las redes de cada creador salen solas de https://<tu sitio>/creadores/todos.js: no hay lista que mantener.

   Variables (Settings → Variables): TWITCH_ID y TWITCH_SECRET (secretos), SITE (opcional).
   KV: un namespace enlazado como ESTADO.  Cron: cada 2 minutos  (ver LEEME-envivo.md)

   Twitch usa su API oficial (fiable). YouTube, Kick y TikTok no tienen API pública sin llaves: se leen sus
   páginas públicas, lo cual es «mejor esfuerzo» y puede fallar si cambian su página o bloquean al verificador.
   Con ?diagnostico=1 ves qué plataformas respondieron bien en la última vuelta. */

const PLAN_GRATIS = 35;        // revisiones de YouTube/Kick/TikTok por vuelta (el plan gratis permite 50 conexiones externas)
const VIGENCIA = 14 * 60e3;    // un «en vivo» que no se vuelve a confirmar en 14 min se retira
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const CORS = { 'access-control-allow-origin': '*', 'content-type': 'application/json; charset=utf-8' };

const partes = (u) => { try { return new URL(u).pathname.split('/').filter(Boolean); } catch { return []; } };
const pedir = (u, o = {}) => fetch(u, { ...o, headers: { 'user-agent': UA, 'accept-language': 'es', ...(o.headers || {}) }, signal: AbortSignal.timeout(8000) });

async function leerCanales(env) {
  const txt = await (await pedir((env.SITE || 'https://dreamersmedianicaragua.com') + '/creadores/todos.js')).text();
  const lista = [];
  for (const m of txt.matchAll(/Dreamers\._actual="([^"]+)";\s*Dreamers\.talento\((\{[\s\S]*?\})\);/g)) {
    let d; try { d = JSON.parse(m[2]); } catch { continue; }
    for (const r of d.redes || []) {
      const plataforma = String(r.plataforma || '').toLowerCase();
      if (['twitch', 'youtube', 'kick', 'tiktok'].includes(plataforma) && r.enlace) lista.push({ carpeta: m[1], plataforma, enlace: r.enlace });
    }
  }
  return lista;
}

// ---------- Twitch (API oficial, todos los canales en una sola consulta)
async function twitch(canales, env, kv) {
  if (!env.TWITCH_ID || !env.TWITCH_SECRET) throw new Error('Faltan TWITCH_ID / TWITCH_SECRET');
  let token = await kv.get('twitch_token');
  if (!token) {
    const r = await (await fetch('https://id.twitch.tv/oauth2/token', { method: 'POST', body: new URLSearchParams({ client_id: env.TWITCH_ID, client_secret: env.TWITCH_SECRET, grant_type: 'client_credentials' }) })).json();
    if (!r.access_token) throw new Error('Twitch no dio token');
    token = r.access_token; await kv.put('twitch_token', token, { expirationTtl: Math.max(60, (r.expires_in || 3600) - 600) });
  }
  const porLogin = {};
  canales.forEach((c) => { const l = (partes(c.enlace)[0] || '').toLowerCase(); if (l) (porLogin[l] = porLogin[l] || []).push(c.carpeta); });
  const logins = Object.keys(porLogin).slice(0, 100);
  const q = logins.map((l) => 'user_login=' + encodeURIComponent(l)).join('&');
  const res = await fetch('https://api.twitch.tv/helix/streams?' + q, { headers: { 'client-id': env.TWITCH_ID, authorization: 'Bearer ' + token } });
  if (res.status === 401) { await kv.delete('twitch_token'); throw new Error('Token de Twitch vencido (se renueva en la próxima vuelta)'); }
  const out = [];
  for (const s of (await res.json()).data || []) if (s.type === 'live') (porLogin[s.user_login.toLowerCase()] || []).forEach((carpeta) => out.push({ carpeta, plataforma: 'twitch', url: 'https://www.twitch.tv/' + s.user_login }));
  return out;
}

// ---------- YouTube / Kick / TikTok (páginas públicas, mejor esfuerzo)
async function youtube(c) {
  const p = partes(c.enlace); if (!p.length) return null;
  const base = 'https://www.youtube.com/' + (p[0] === 'channel' || p[0] === 'c' || p[0] === 'user' ? p.slice(0, 2).join('/') : p[0]);
  const html = await (await pedir(base + '/live', { headers: { cookie: 'CONSENT=YES+1; SOCS=CAI' } })).text();
  const canon = html.match(/<link rel="canonical" href="(https:\/\/www\.youtube\.com\/watch\?v=[\w-]+)"/);
  return canon && /"isLive":true/.test(html) ? { url: canon[1] } : null;
}
async function kick(c) {
  const slug = partes(c.enlace)[0]; if (!slug) return null;
  const d = await (await pedir('https://kick.com/api/v2/channels/' + encodeURIComponent(slug))).json();
  return d && d.livestream ? { url: 'https://kick.com/' + slug } : null;
}
function buscarClave(o, clave, prof = 0) {
  if (!o || typeof o !== 'object' || prof > 12) return undefined;
  if (clave in o) return o[clave];
  for (const k of Object.keys(o)) { const r = buscarClave(o[k], clave, prof + 1); if (r !== undefined) return r; }
}
async function tiktok(c) {
  const usuario = (partes(c.enlace)[0] || '').replace(/^@/, ''); if (!usuario) return null;
  const html = await (await pedir('https://www.tiktok.com/@' + encodeURIComponent(usuario) + '/live')).text();
  const m = html.match(/<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('TikTok no entregó la página (posible bloqueo)');
  const sala = buscarClave(JSON.parse(m[1]), 'liveRoom');
  return sala && Number(sala.status) === 2 ? { url: 'https://www.tiktok.com/@' + usuario + '/live' } : null;
}
const REVISORES = { youtube, kick, tiktok };

async function vuelta(env) {
  const kv = env.ESTADO, ahora = Date.now();
  const previo = JSON.parse((await kv.get('estado')) || '{}');
  const canales = await leerCanales(env), resumen = {}, vivos = {};
  const cuenta = (p, k) => { (resumen[p] = resumen[p] || { revisados: 0, errores: 0, vivos: 0 }); resumen[p][k]++; };
  // lo que sigue vigente de vueltas anteriores (solo se reemplaza lo que se vuelva a revisar)
  for (const [c, v] of Object.entries(previo.vivos || {})) if (ahora - v.t < VIGENCIA) vivos[c] = v;

  // Twitch: todos juntos, cada vuelta
  const tw = canales.filter((c) => c.plataforma === 'twitch');
  if (tw.length) {
    for (const c of tw) if (vivos[c.carpeta]?.plataforma === 'twitch') delete vivos[c.carpeta];
    try { for (const v of await twitch(tw, env, kv)) { vivos[v.carpeta] = { plataforma: v.plataforma, url: v.url, t: ahora }; cuenta('twitch', 'vivos'); } cuenta('twitch', 'revisados'); }
    catch (e) { cuenta('twitch', 'errores'); resumen.twitch.error = String(e.message || e); }
  }

  // Resto: por tandas rotativas para no pasar el límite de conexiones
  const otros = canales.filter((c) => c.plataforma !== 'twitch');
  const inicio = (previo.cursor || 0) % Math.max(1, otros.length);
  const tanda = Array.from({ length: Math.min(PLAN_GRATIS, otros.length) }, (_, i) => otros[(inicio + i) % otros.length]);
  await Promise.all(tanda.map(async (c) => {
    cuenta(c.plataforma, 'revisados');
    try {
      const r = await REVISORES[c.plataforma](c);
      if (r) { vivos[c.carpeta] = { plataforma: c.plataforma, url: r.url, t: ahora }; cuenta(c.plataforma, 'vivos'); }
      else if (vivos[c.carpeta]?.plataforma === c.plataforma) delete vivos[c.carpeta];   // ya no está en vivo
    } catch (e) { cuenta(c.plataforma, 'errores'); resumen[c.plataforma].error = String(e.message || e); }
  }));

  await kv.put('estado', JSON.stringify({ actualizado: ahora, cursor: (inicio + PLAN_GRATIS) % Math.max(1, otros.length), vivos, resumen }));
}

export default {
  async scheduled(_ev, env, ctx) { ctx.waitUntil(vuelta(env)); },
  async fetch(req, env, ctx) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: { ...CORS, 'access-control-allow-methods': 'GET' } });
    const estado = JSON.parse((await env.ESTADO.get('estado')) || '{}');
    if (!estado.actualizado) ctx.waitUntil(vuelta(env));                    // primera vez: arranca sin esperar al cron
    if (new URL(req.url).searchParams.get('diagnostico')) return new Response(JSON.stringify({ actualizado: estado.actualizado, resumen: estado.resumen || {}, vivos: Object.keys(estado.vivos || {}) }, null, 1), { headers: CORS });
    const vivos = {};
    for (const [c, v] of Object.entries(estado.vivos || {})) if (Date.now() - v.t < VIGENCIA) vivos[c] = { plataforma: v.plataforma, url: v.url };
    return new Response(JSON.stringify({ actualizado: estado.actualizado || 0, vivos }), { headers: { ...CORS, 'cache-control': 'public, max-age=30' } });
  },
};
