// Offline test for the Discover play counter + state (runs VoicesDO on node:sqlite). Run: npm test
import worker, { VoicesDO } from './src/index.js';
import { DatabaseSync } from 'node:sqlite';
import DGAMES from './src/discover-games.js';
const db = new DatabaseSync(':memory:');
const sql = { exec: (q, ...a) => { if (!a.length && q.trim().split(';').filter(x => x.trim()).length > 1) { db.exec(q); return []; } const st = db.prepare(q); return /^\s*SELECT/i.test(q) ? st.all(...a) : (st.run(...a), []); } };
const DO = new VoicesDO({ storage: { sql } });
const mk = n => { const m = new Map(); return { limit: async ({ key }) => { const c = (m.get(key) || 0) + 1; m.set(key, c); return { success: c <= n }; } }; };
const env = { RL_WRITE: mk(30), RL_READ: mk(240), SIGNING_KEY: 'k', RUNS: { get: async () => null, put: async () => {} }, VOICES: { idFromName: () => 1, get: () => ({ fetch: (u, i) => DO.fetch(new Request(u, i)) }) } };
const call = async (path, body, ip = '2.2.2.2', ct = 'application/json') => { const r = await worker.fetch(new Request('https://x' + path, { method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined, headers: { 'cf-connecting-ip': ip, 'content-type': ct, origin: 'https://yoloboydelis.github.io' } }), env); return Object.assign(await r.json(), { _s: r.status }); };
const slug = DGAMES[0].slug;
const a = await call('/v1/discover/play', { game: slug });
const b = await call('/v1/discover/play', { game: slug, secret: 'ignored', handle: 'x' }, '3.3.3.3', 'text/plain'); // sendBeacon sends text/plain
const bad = await call('/v1/discover/play', { game: 'no-such-game' });
const st = await call('/v1/discover/state'), pl = await call('/v1/discover/plays');
const stored = db.prepare('SELECT * FROM plays').all();
let rl = 0; for (let i = 0; i < 35; i++) if ((await call('/v1/discover/play', { game: slug }, '7.7.7.7'))._s === 429) rl++;
console.log('play ->', a.ok, b.ok, 'unknown ->', bad._s, '| state.plays', JSON.stringify(st.plays.games[slug]), 'since', st.plays.since, '| /plays', pl.games[slug].total, '| columns', Object.keys(stored[0]).join(','), '| rate-limited', rl, 'of 35');
const claimNeedsAcct = await call('/v1/discover/claim/start', { game: slug });
const pass = a.ok && b.ok && bad._s === 404 && st.plays.games[slug].d7 === 2 && pl.games[slug].total === 2 && Object.keys(stored[0]).join(',') === 'game,day,n' && rl === 5 && claimNeedsAcct._s === 400;
console.log(pass ? 'PASS discover plays' : 'FAIL discover plays'); if (!pass) process.exit(1);
