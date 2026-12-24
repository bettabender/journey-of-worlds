// Быстрые игры на летающих островах, сундук за вход и события по расписанию.
// Подключается последним. Прогресс: prof.log — сундук, prof.gd — награды за день; рекорды мира — games-<seed>.json.
module.exports = (Room, D) => {
  const { BS, VEH, int, num, r2, readJSON, writeJSON, markProf, MINED } = D;
  const R = Room.prototype, OWN = '~story', hyp = Math.hypot, G0 = 66, F = (G0 + 1) * BS; // F — высота пола всех площадок
  const o = {}; for (const k of ['add', 'faint', 'hurt', 'savePos', 'remove', 'everySecond', 'tick', 'xMsg', 'canEdit', 'addItem', 'handle']) o[k] = R[k];
  const msk = () => new Date(Date.now() + 3 * 3600e3), today = () => msk().toISOString().slice(0, 10);
  const NAMES = { lava: 'Пол — это лава', run: 'Полоса препятствий', arena: 'Арена', race: 'Небесная гонка' }, KEYS = Object.keys(NAMES), LESS = { run: 1, race: 1 };
  const LAPS = 3, CELLS = 15, CHEAT = new Set(['parachute', 'hotair', 'pogo', 'kite', 'balloon', 'sled', 'skate', 'boat', 'umbrella']);
  const seedRnd = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  const mid = g => (g + .5) * BS;

  // ---------- площадки ----------
  R.gInit = function () {
    if (this.G) return; const f = readJSON(`games-${this.seed}.json`, null), dirty = this.blocksDirty; this.G = { a: {}, run: {}, rec: f && f.rec ? f.rec : {}, x2: 0, moon: 0, heads: 0 };
    const s = this.S.sky, a0 = Math.atan2(s.z, s.x); KEYS.forEach((k, i) => { const a = a0 + (i + 1) * 1.2566, x = Math.floor(Math.cos(a) * 190 / BS), z = Math.floor(Math.sin(a) * 190 / BS); this.G.a[k] = this[`gB_${k}`](x, z); });
    for (const k of KEYS) for (const b of this.G.a[k].B) this.sPut(b); this.S.n += KEYS.reduce((n, k) => n + this.G.a[k].B.length, 0); this.blocksDirty = dirty;
  };
  const site = (gx, gz, r, B, more) => ({ x: mid(gx), z: mid(gz), R: r, B: [...B.values()], ...more });
  const maker = () => { const B = new Map(); return [B, (x, y, z, k, c = 0) => B.set(x + ',' + y + ',' + z, [x, y, z, k, c])]; };
  R.gB_lava = function (gx, gz) {
    const [B, put] = maker(), h = CELLS >> 1; for (let i = -h; i <= h; i++) for (let j = -h; j <= h; j++) put(gx + i, G0, gz + j, 2);
    for (const [i, j] of [[-h - 1, -h - 1], [h + 1, -h - 1], [-h - 1, h + 1], [h + 1, h + 1]]) for (let y = 0; y < 4; y++) put(gx + i, G0 + y, gz + j, y === 3 ? 34 : 3);
    return site(gx, gz, 14, B, { g0: [gx - h, gz - h] });
  };
  R.gB_arena = function (gx, gz) {
    const [B, put] = maker(), n = 11; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const d = hyp(i, j); if (d > n + .3) continue; put(gx + i, G0, gz + j, d < 2.4 ? 39 : (i + j) % 2 ? 30 : 29); if (d > n - .8) { const w = Math.round(Math.atan2(j, i) * 8 / 3.1416) % 2; for (let y = 1; y <= (w ? 3 : 2); y++) put(gx + i, G0 + y, gz + j, y === 3 ? 9 : 31); } }
    return site(gx, gz, 16, B);
  };
  // полоса препятствий каждый день новая
  R.gB_run = function (gx, gz) { let s = null; for (let i = 0; i < 60; i++) { s = this.gCourse(gx, gz, i); if (s.cps.length === 5 && passable(s)) break; } return s; };
  // можно ли дойти от старта до финиша: зазоры и высота по силам обычному прыжку с разбега
  const passable = s => {
    const B = s.B, S = new Set([B.findIndex(b => b[0] === s.st[0] && b[2] === s.st[1])]), q = [...S]; while (q.length) { const a = B[q.pop()]; B.forEach((b, i) => { if (S.has(i)) return; const g = hyp(Math.max(0, Math.abs(a[0] - b[0]) - 1), Math.max(0, Math.abs(a[2] - b[2]) - 1)) * BS, dy = b[1] - a[1], lim = a[3] === 8 ? (dy <= 3 ? 4.5 : 0) : dy === 1 ? 4 : dy <= 0 && dy > -4 ? 5.3 : 0; if (lim && g <= lim) { S.add(i); q.push(i); } }); }
    const e = s.end; return S.has(B.findIndex(b => b[0] === e[0] && b[2] === e[1]));
  };
  R.gCourse = function (gx, gz, salt) {
    const [B, put] = maker(), day = today(), rnd = seedRnd(hash(day + salt) ^ this.seed), cps = [], used = []; let x = 0, z = 0, y = 0, a = rnd() * 6.283;
    const free = (X, Z, r) => !used.slice(0, -5).some(u => hyp(u[0] - X, u[1] - Z) < u[2] + r + 2.5), plat = (X, Z, r, k, c, rim) => { for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) put(gx + X + i, G0 + y, gz + Z + j, rim && Math.max(Math.abs(i), Math.abs(j)) === r ? rim : k, c); used.push([X, Z, r]); };
    plat(0, 0, 2, 39, 0, 5); cps.push([0, 0, 0]); let r0 = 2; const N = 27;
    for (let s = 1; s <= N; s++) {
      const cp = s % 7 === 0, end = s === N, T = cp || end ? 'cp' : ['jump', 'jump', 'beam', 'tiny', 'step', 'tramp'][rnd() * 6 | 0], r1 = end ? 2 : cp ? 1 : 0, tramp = T === 'tramp'; let ok = false;
      for (let q = 0; q < 40 && !ok; q++) {
        const b = a + (rnd() - .5) * (q < 14 ? 1.5 : 4), g = T === 'beam' ? 1.6 : 1.7 + rnd() * .9 + (s > 14 ? .4 : 0), L = r0 + g + r1 + .7, ux = Math.cos(b), uz = Math.sin(b), m = Math.max(Math.abs(ux), Math.abs(uz)), X = Math.round(x + ux / m * L), Z = Math.round(z + uz / m * L);
        if (hyp(X, Z) > 34 || !free(X, Z, r1 + 1)) continue; ok = true; a = Math.atan2(Z - z, X - x);
        if (tramp) { put(gx + X, G0 + y, gz + Z, 8); used.push([X, Z, 0]); r0 = 0; const V = Math.round(ux / m * 3), U = Math.round(uz / m * 3); y += 2; x = X + V; z = Z + U; plat(x, z, 1, 10, s & 7); r0 = 1; continue; }
        if (T === 'step') y += 1; else if (T === 'jump' && y > 1 && rnd() < .4) y -= 1; x = X; z = Z;
        if (T === 'beam') { const dx = Math.abs(ux) > Math.abs(uz) ? Math.sign(ux) : 0, dz = dx ? 0 : Math.sign(uz); for (let i = 0; i < 6; i++) { put(gx + X + dx * i, G0 + y, gz + Z + dz * i, 38); used.push([X + dx * i, Z + dz * i, 0]); } x = X + dx * 5; z = Z + dz * 5; r0 = 0; }
        else if (T === 'tiny') { put(gx + X, G0 + y, gz + Z, 11); used.push([X, Z, 0]); r0 = 0; }
        else { plat(X, Z, r1, end ? 34 : cp ? 5 : 10, cp || end ? 0 : s & 7, end ? 5 : 0); r0 = r1; if (cp || end) cps.push([X, Z, y]); }
      }
      if (!ok) { plat(x, z, 1, 5, 0); cps.push([x, z, y]); break; }
    }
    const E = cps[cps.length - 1]; return site(gx, gz, 58, B, { day, st: [gx, gz], end: [gx + E[0], gz + E[1]], cps: cps.map(c => [r2(mid(gx + c[0])), r2(F + c[2] * BS), r2(mid(gz + c[1]))]) });
  };
  R.gB_race = function (gx, gz) {
    const [B, put] = maker(), P = [], N = 420, at = t => { const w = 1 + .2 * Math.cos(3 * t); return [Math.cos(t) * 33 * w, Math.sin(t) * 24 * (1 + .14 * Math.sin(2 * t))]; };
    for (let i = 0; i < N; i++) P.push(at(i / N * 6.2832)); const near = new Map();
    P.forEach(([x, z], i) => { for (let u = -6; u <= 6; u++) for (let v = -6; v <= 6; v++) { const X = Math.round(x) + u, Z = Math.round(z) + v, d = hyp(X - x, Z - z), k = X + ',' + Z, q = near.get(k); if (!q || d < q[0]) near.set(k, [d, i, X, Z]); } });
    for (const [d, i, X, Z] of near.values()) { if (d <= 3.9) put(gx + X, G0, gz + Z, i < 4 || i > N - 4 ? ((X + Z) & 1 ? 39 : 38) : d < .55 && i % 14 < 7 ? 39 : 2); else if (d <= 4.9) { put(gx + X, G0, gz + Z, 10, (X + Z) & 1 ? 0 : 1); put(gx + X, G0 + 1, gz + Z, 10, (X + Z) & 1 ? 0 : 1); } }
    const cps = []; for (let i = 0; i < 8; i++) { const j = Math.round(i / 8 * N), [x, z] = P[j], [x1, z1] = P[(j + 4) % N]; cps.push([r2(mid(gx + x)), r2(mid(gz + z)), r2(Math.atan2(x1 - x, z1 - z))]); }
    return site(gx, gz, 62, B, { cps });
  };
  const inArea = (s, x, z, y, pad = 0) => y > F - 12 && hyp(s.x - x, s.z - z) < s.R + pad;
  R.canEdit = function (p, x, z, door) { if (this.G && p.y > F - 14) for (const k of KEYS) if (inArea(this.G.a[k], x, z, p.y, 4)) return false; return o.canEdit.call(this, p, x, z, door); };

  // ---------- ход игры ----------
  const alive = r => [...r.by.values()].filter(q => !q.out);
  R.gPub = function (r) { return { g: r.g, ph: r.ph, by: [...r.by].map(([id, q]) => [id, q.out ? 1 : 0, q.sc | 0, q.cp | 0]), left: Math.max(0, (r.ph === 'wait' ? r.t0 : r.end || 0) - Date.now()), i: r.i | 0, dbl: r.dbl ? 1 : 0 }; };
  R.gSend = function (r) { this.broadcast({ t: 'x', k: 'gr', r: this.gPub(r) }); };
  R.gTell = function (r, m) { for (const id of r.by.keys()) { const p = this.byId(id); if (p) this.sendTo(p, { t: 'x', ...m }); } };
  R.gList = function (p) {
    const G = this.G, L = {}; for (const k of KEYS) L[k] = (this.gRec(k) || []).slice(0, 5); const g = p.prof.gd && p.prof.gd.d === today() ? p.prof.gd.n : 0;
    this.sendTo(p, { t: 'x', k: 'gl', rec: L, best: p.prof.gb || {}, full: Math.max(0, 8 - g), now: Object.values(G.run).filter(Boolean).map(r => this.gPub(r)), sch: this.gNext(), log: this.gLog(p) });
  };
  R.gRec = function (k) { const q = this.G.rec; if (k === 'run') { const d = this.G.a.run.day; if (!q.run || q.run.d !== d) q.run = { d, l: [] }; return q.run.l; } return q[k] || (q[k] = []); };
  R.gJoin = function (p, g, dbl) {
    const s = this.G.a[g], now = Date.now(); let r = this.G.run[g]; if (!s || p.sleep || p.cuffedBy || p.captive || p.jailUntil > now) return this.toast(p, 'Сейчас нельзя');
    if (p.game) return this.toast(p, p.game === g ? 'Ты уже играешь' : 'Сначала выйди из этой игры');
    if (this.hs && this.hs.ph !== 'idle' && this.hs.ph !== 'lobby') return this.toast(p, 'Сначала закончи прятки'); if (p.y < -8) return this.toast(p, 'Сначала выберись из пещеры');
    if (r && r.ph !== 'wait' && g !== 'run') return this.toast(p, 'Игра уже идёт. Подожди чуть-чуть — скоро следующая');
    if (g === 'run' && s.day !== today() && !r) this.gRenew();
    if (!r) {
      const others = [...this.players.values()].filter(q => q !== p && !q.game && !q.sleep).length; r = this.G.run[g] = { g, ph: g === 'run' ? 'go' : 'wait', by: new Map(), t0: now + (others ? 14000 : 3500), i: 0, dbl: !!dbl, at: now };
      if (others) for (const q of this.players.values()) if (q !== p && !q.game) this.sendTo(q, { t: 'x', k: 'gi', g, n: p.name });
    }
    this.unride(p); if (p.seat) this.unseat(p); if (this.S) this.sLeave(p); o.savePos.call(this, p); p.gBack = [p.x, p.z, p.y]; p.game = g; p.gHp = p.hp;
    r.by.set(p.id, { t: now, cp: 0, lap: 0, sc: 0, u: p.uid }); this.gPlace(p, r); this.gList(p); this.gSend(r); this.gFix(this.G.a[g]);
  };
  R.gFix = function (s) { for (const b of s.B) if (this.sPut(b)) this.broadcast({ t: 'blk', b: this.bpub(this.blocks.get(this.bkey(b[0], b[1], b[2]))) }); };
  R.gRenew = function () { const old = this.G.a.run, dirty = this.blocksDirty; for (const b of old.B) { this.setBlock(b[0], b[1], b[2], null); this.broadcast({ t: 'blk', b: [b[0], b[1], b[2], -1] }); } this.S.n -= old.B.length; const n = this.gB_run(Math.floor(old.x / BS), Math.floor(old.z / BS)); this.G.a.run = n; this.gFix(n); this.S.n += n.B.length; this.blocksDirty = dirty; };
  R.gPlace = function (p, r) {
    const s = this.G.a[r.g], q = r.by.get(p.id), i = [...r.by.keys()].indexOf(p.id);
    if (r.g === 'run') { const c = s.cps[q.cp]; return this.sTp(p, c[0], c[2], c[1]); }
    if (r.g === 'race') return this.gCar(p, r, q, i); const a = i * 2.4, d = r.g === 'arena' ? 3 : 1.6 + (i % 5) * .9; this.sTp(p, s.x + Math.cos(a) * d, s.z + Math.sin(a) * d, F);
  };
  // машина напрокат: ставим на последнюю отметку и сажаем за руль
  R.gCar = function (p, r, q, i = 0) {
    const [x, z, a] = this.G.a.race.cps[q.cp % 8]; let m = q.car && this.mobs.get(q.car); const start = !q.cp && !q.lap, side = start ? (i % 3 - 1) * 2.3 : 0, back = start ? -2 - (i / 3 | 0) * 4 : 0;
    const X = x + Math.cos(a) * side + Math.sin(a) * back, Z = z - Math.sin(a) * side + Math.cos(a) * back; this.sTp(p, X, Z, F);
    if (!m) { m = this.spawnVehicle(28, X, Z, a, { v: i & 7 }); m.loan = p.id; q.car = m.id; m.cname = ''; } Object.assign(m, { x: X, z: Z, y: F, ry: a, fuel: VEH[28].fuel, tu: null }); p.ry = a; p.y = F + .3; this.ride(p, m); this.sendTo(p, { t: 'x', k: 'gc', a: r2(a), x: r2(X), z: r2(Z), y: r2(F) });
  };
  R.gOut = function (p, why, home) { // игрок выбыл или вышел
    const g = p.game, r = g && this.G.run[g], q = r && r.by.get(p.id); if (!r) { p.game = ''; return; }
    if (q.car) { this.unride(p); const m = this.mobs.get(q.car); if (m) { this.mobs.delete(m.id); this.broadcast({ t: 'mdie', id: m.id, x: r2(m.x), z: r2(m.z), k: m.kind }); } q.car = 0; }
    if (!q.out) { q.out = Date.now(); q.why = why; } if (home) { r.by.delete(p.id); this.gHome(p); } else this.sendTo(p, { t: 'x', k: 'go', g, why, sc: q.sc }); this.gSend(r);
  };
  R.gHome = function (p) { p.game = ''; p.hp = Math.max(p.hp, Math.min(100, p.gHp || 100)); this.sendHp(p); const b = p.gBack; p.gBack = null; if (b) this.sTp(p, b[0], b[1], b[2]); this.sendTo(p, { t: 'x', k: 'gx' }); };
  R.gPay = function (p, r, sc, place, n) {
    const f = p.prof, d = today(); if (!f.gd || f.gd.d !== d) f.gd = { d, n: 0 }; const full = f.gd.n < 8; f.gd.n++; const b = f.gb || (f.gb = {}), key = r.g === 'run' ? 'run' + d : r.g;
    const better = sc > 0 && (LESS[r.g] ? !b[key] || sc < b[key] : sc > (b[key] || 0)); if (better) b[key] = sc; for (const k of Object.keys(b)) if (k.startsWith('run2') && k !== 'run' + d) delete b[k];
    let g = !full ? 0 : r.g === 'lava' ? Math.min(6, sc / 3 | 0) : r.g === 'arena' ? Math.min(8, sc) : sc ? 4 : 1; if (n > 1 && place === 0 && sc) { g += 3; this.xTrack(p, 'win'); } if (full && better) g += 2; if (r.dbl) g *= 2;
    if (sc > 0) { const l = this.gRec(r.g), old = l.find(q => q[0] === p.name); if (!old || (LESS[r.g] ? sc < old[1] : sc > old[1])) { if (old) l.splice(l.indexOf(old), 1); l.push([p.name, sc]); l.sort((u, v) => LESS[r.g] ? u[1] - v[1] : v[1] - u[1]); const top = l[0][0] === p.name; l.length = Math.min(l.length, 10); this.gDirty = 1; if (top && l.length > 1) this.sys(`Новый рекорд в игре «${NAMES[r.g]}»! ${p.name}`); } }
    if (g) this.xGive(p, g); this.addXp(p, 12 + Math.min(20, g * 2)); if (full) this.sScore(p, 2); this.xTrack(p, 'game'); markProf(); return [g, better ? 1 : 0];
  };
  R.gStop = function (r) { // все закончили: места, награды, домой
    if (this.G.run[r.g] !== r) return; delete this.G.run[r.g]; const L = [...r.by].map(([id, q]) => [this.byId(id), q]).filter(q => q[0]), n = L.length;
    L.sort((a, b) => LESS[r.g] ? (a[1].sc || 1e9) - (b[1].sc || 1e9) : (b[1].sc - a[1].sc) || ((b[1].out || 1e15) - (a[1].out || 1e15))); const res = L.map(([p, q]) => [p.name, q.sc]);
    L.forEach(([p, q], i) => { if (q.car) this.gOut(p, 'end'); if (r.g !== 'run') { const [g, best] = this.gPay(p, r, q.sc, i, n); this.sendTo(p, { t: 'x', k: 'ge', g: r.g, res, place: i, gem: g, best }); } this.gHome(p); this.gList(p); });
    for (const m of [...this.mobs.values()]) if (m.gm === r.g) { this.mobs.delete(m.id); this.broadcast({ t: 'mdie', id: m.id, x: r2(m.x), z: r2(m.z), k: m.kind }); } this.broadcast({ t: 'x', k: 'gr', r: { g: r.g, ph: 'end', by: [], left: 0 } });
  };
  R.gSafe = function (r) { // безопасные плитки следующего раунда
    const n = Math.max(1, 5 - (r.i / 3 | 0)), w = r.i < 9 ? 3 : 2, S = new Set(); for (let q = 0; q < n; q++) { const x = Math.random() * (CELLS - w + 1) | 0, z = Math.random() * (CELLS - w + 1) | 0; for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) S.add((x + i) * CELLS + z + j); } return S;
  };
  R.gTick = function (r, now) {
    const s = this.G.a[r.g]; for (const id of [...r.by.keys()]) if (!this.byId(id)) r.by.delete(id); if (!r.by.size) return this.gStop(r);
    if (r.ph === 'wait') { if (now > r.t0) { r.ph = 'count'; r.end = now + 3000; for (const id of r.by.keys()) this.gPlace(this.byId(id), r); this.gSend(r); } return; }
    if (r.ph === 'count') { if (now > r.end) { r.ph = 'go'; r.n = r.by.size; r.t = now; r.end = now + (r.g === 'race' ? 300e3 : 900e3); r.next = now + 400; this.gSend(r); } return; }
    for (const [id, q] of r.by) {
      const p = this.byId(id); if (q.out) continue; if (CHEAT.has(p.hand)) { p.hand = ''; this.broadcast({ t: 'hand', id: p.id, k: '' }); if (now - (p.cd.gch || 0) > 4000) { p.cd.gch = now; this.toast(p, 'В игре так нельзя — только своими ногами'); } }
      const fall = p.y < (r.g === 'run' ? s.cps[q.cp][1] : F) - 6;
      if (r.g === 'run') { if (fall || hyp(p.x - s.x, p.z - s.z) > s.R + 20) { q.falls = (q.falls | 0) + 1; this.gPlace(p, r); continue; } const c = s.cps[q.cp + 1]; if (c && hyp(p.x - c[0], p.z - c[2]) < (q.cp + 2 === s.cps.length ? 3 : 2.3) && p.y > c[1] - .6 && p.y < c[1] + 2.5) { q.cp++; if (q.cp === 1 && !q.go) q.go = 1; const end = q.cp === s.cps.length - 1; this.sendTo(p, { t: 'x', k: 'gp', g: 'run', cp: q.cp, n: s.cps.length - 1 }); if (end) { q.sc = Math.round((now - q.t) / 100) / 10; if (q.sc < 12 && !process.env.DEBUG) { this.gOut(p, 'quit', 1); continue; } const l = this.gRec('run'), [g, best] = this.gPay(p, r, q.sc, 0, 1); this.sendTo(p, { t: 'x', k: 'ge', g: 'run', res: l.slice(0, 5), place: l.findIndex(v => v[0] === p.name), sc: q.sc, gem: g, best }); r.by.delete(id); this.gHome(p); this.gList(p); this.gSend(r); } } continue; }
      if (r.g === 'race') {
        const c = s.cps[(q.cp + 1) % 8]; if (fall || !p.riding || p.riding !== q.car) { if (now - (q.back || 0) > 1500) { q.back = now; this.gCar(p, r, q); } continue; }
        if (hyp(p.x - c[0], p.z - c[1]) < 7.5) { q.cp = (q.cp + 1) % 8; if (!q.cp) { q.lap++; if (q.lap >= LAPS) { q.sc = Math.round((now - r.t) / 100) / 10; this.gOut(p, 'fin'); this.sTp(p, s.cps[0][0], s.cps[0][1], F); r.end = Math.min(r.end, now + 40000); continue; } } this.sendTo(p, { t: 'x', k: 'gp', g: 'race', cp: q.cp, lap: q.lap }); } continue;
      }
      if (fall) this.gOut(p, 'fall');
    }
    if (r.g === 'lava') {
      if (r.hot && now > r.hot + 250 && now < r.hotE) for (const [id, q] of r.by) { if (q.out) continue; const p = this.byId(id), i = Math.floor(p.x / BS) - s.g0[0], j = Math.floor(p.z / BS) - s.g0[1], bad = p.y < F + .3 && !(i >= 0 && j >= 0 && i < CELLS && j < CELLS && [[0, 0], [.35, 0], [-.35, 0], [0, .35], [0, -.35]].some(([u, v]) => r.safe.has((Math.floor((p.x + u) / BS) - s.g0[0]) * CELLS + Math.floor((p.z + v) / BS) - s.g0[1]))); if (!bad) q.bad = 0; else if (!q.bad) q.bad = now; else if (now - q.bad > 180) { q.why = 'lava'; this.gOut(p, 'lava'); } }
      if (now > r.next) { if (r.hot) for (const q of alive(r)) q.sc = r.i; r.i++; r.safe = this.gSafe(r); const w = Math.max(1500, 4200 - r.i * 190); r.hot = now + w; r.hotE = r.hot + 1500; r.next = r.hotE + 500; this.gTell(r, { k: 'gf', i: r.i, s: [...r.safe], w, h: 1500 }); this.gSend(r); }
    }
    if (r.g === 'arena' && now > r.next) {
      r.next = now + 700; const left = [...this.mobs.values()].filter(m => m.gm === 'arena'); for (const m of left) if (!inArea(s, m.x, m.z, m.y, -1.5)) { m.x = s.x; m.z = s.z; m.y = F; }
      if (!left.length) { for (const [id, q] of r.by) if (!q.out) { q.sc = r.i; const p = this.byId(id); if (r.i) { p.hp = Math.min(100, p.hp + 25); this.sendHp(p); } } if (r.i >= 25) return this.gStop(r); r.i++; r.next = now + 2600; this.gTell(r, { k: 'gw', i: r.i }); this.gSend(r); setTimeout(() => { if (this.G.run.arena === r) this.gWave(s, r); }, 1600); }
    }
    const A = alive(r); if (!A.length || (r.g === 'lava' && r.n > 1 && A.length === 1 && r.i > 1) || now > r.end) { if (r.g === 'lava' && A.length === 1) A[0].sc = r.i; if (!r.stop) { r.stop = now + 1800; } else if (now > r.stop) this.gStop(r); }
  };
  R.gWave = function (s, r) { const n = Math.min(14, 2 + r.i + alive(r).length), big = r.i % 5 === 0; for (let i = 0; i < (big ? 1 + (r.i / 10 | 0) : n); i++) { const a = i / n * 6.283 + Math.random(), m = this.sMin(s.x + Math.cos(a) * 9.5, s.z + Math.sin(a) * 9.5, big, 1, F); if (m) { m.gm = 'arena'; m.until = Date.now() + 240e3; m.hp = m.hp0 = Math.round(m.hp0 * (.7 + r.i * .07)); } } };

  // ---------- сундук за вход ----------
  const DAYS = [['✦', 5], ['🍞', 4], ['⚙️', 1], ['✦', 12], ['🎁', 1], ['✦', 20], ['👑', 1]];
  R.gLog = function (p) { const l = p.prof.log || { d: '', n: 0 }; return { n: l.n % 7, can: l.d !== today() ? 1 : 0, all: l.n, days: DAYS }; };
  R.gOpen = function (p) {
    const l = p.prof.log || (p.prof.log = { d: '', n: 0 }); if (l.d === today()) return; const i = l.n % 7; l.d = today(); l.n++; markProf(); let w = null; this.curAct = '';
    if (i === 0) this.xGive(p, 5); if (i === 1) { this.addItem(p, 'bread', 4); this.addItem(p, 'apple', 6); } if (i === 2) { this.addItem(p, 'engine', 1); this.addItem(p, 'wheel', 2); this.addItem(p, 'fuel', 2); } if (i === 3) this.xGive(p, 12); if (i === 4) w = this.sPrize(p); if (i === 5) this.xGive(p, 20); if (i === 6) { this.xGive(p, 40); w = this.sPrize(p); }
    this.sendTo(p, { t: 'x', k: 'gb', i, w }); this.gList(p);
  };

  // ---------- событие каждый час ----------
  const SCH = ['gems', 'raid', 'race', 'boss', 'x2', 'lava', 'moon', 'boss', 'mini', 'arena', 'heads', 'raid'], LEN = { gems: 5, x2: 20, moon: 10, heads: 10 };
  const slot = (t = Date.now()) => Math.floor(t / 3600e3);
  R.gNext = function () { const t = Date.now(), n = slot(t), l = [1, 2, 3, 4].map(i => [SCH[(n + i) % SCH.length], (n + i) * 3600e3 - t]), G = this.G; return { l, on: ['gems', 'x2', 'moon', 'heads'].filter(k => G[k] > t).map(k => [k, G[k] - t]) }; };
  R.gEvent = function (k) {
    const now = Date.now(), G = this.G; if (LEN[k]) { G[k] = now + LEN[k] * 60e3; this.broadcast({ t: 'x', k: 'gs', s: this.gNext(), go: k }); return; }
    this.broadcast({ t: 'x', k: 'gs', s: this.gNext(), go: k }); if (k === 'mini') { if (!this.ev) this.startEvent(); return; } G.dbl = [k, now + 5 * 60e3];
    for (const p of this.players.values()) if (!p.game && !p.sleep) this.sendTo(p, { t: 'x', k: 'gi', g: k, n: '' });
  };
  // Кристальный дождь: раз в 4 секунды по кристаллу каждому, рядом лежит не больше 12, на весь мир — 60. Несобранные исчезают через минуту после конца.
  const RAIN = { every: 4, near: 12, R: 24, all: 60, rest: 60e3 };
  R.gemRain = function (now) {
    const G = this.G;
    if (G.gems > now) {
      G.rainOff = G.gems + RAIN.rest; if ((G.rainN = (G.rainN | 0) + 1) % RAIN.every) return;
      for (const p of this.players.values()) {
        if (p.game || p.sleep || p.y <= -5) continue; let all = 0, near = 0;
        for (const g of this.gems.values()) if (!g.h) { all++; if (Math.hypot(g.x - p.x, g.z - p.z) < RAIN.R) near++; }
        if (all >= RAIN.all) return; if (near >= RAIN.near) continue;
        const g = this.spawnGemNear(p.x, p.z, 5, 16); if (g) g.rain = 1;
      }
    } else if (G.rainOff && now > G.rainOff) {
      G.rainOff = 0; for (const g of [...this.gems.values()]) if (g.rain) { this.gems.delete(g.id); this.broadcast({ t: 'gem-', id: g.id, by: 0 }); }
    }
  };
  R.everySecond = function (now) {
    o.everySecond.call(this, now); const G = this.G; if (!G) return; const s = slot(now);
    if (this.gSlot === undefined) this.gSlot = s; if (this.players.size && s !== this.gSlot) { this.gSlot = s; this.gEvent(SCH[s % SCH.length]); } else this.gSlot = s;
    const w = slot(now + 300e3); if (w !== s && this.gWarn !== w && this.players.size) { this.gWarn = w; this.broadcast({ t: 'x', k: 'gs', s: this.gNext(), soon: SCH[w % SCH.length] }); }
    this.gemRain(now);
    if (this.gDirty && (this.gSaveN = (this.gSaveN | 0) + 1) % 10 === 0) { this.gDirty = 0; writeJSON(`games-${this.seed}.json`, { rec: G.rec }); }
    if (G.a.run.day !== today() && !G.run.run) this.gRenew();
  };
  R.tick = function (dt) { o.tick.call(this, dt); if (!this.G) return; const now = Date.now(); for (const k in this.G.run) { const r = this.G.run[k]; if (r) this.gTick(r, now); } };
  R.addItem = function (p, k, n) { if (n > 0 && this.G && this.G.x2 > Date.now() && MINED.has(this.curAct)) n *= 2; return o.addItem.call(this, p, k, n); };

  // ---------- обёртки ----------
  R.add = function (ws, me) { me.game = ''; this.sInit(); this.gInit(); o.add.call(this, ws, me); this.sendTo(me, { t: 'x', k: 'gg', F, a: Object.fromEntries(KEYS.map(k => { const s = this.G.a[k]; return [k, { x: r2(s.x), z: r2(s.z), R: s.R, g0: s.g0 || null, cps: s.cps || null }]; })), cells: CELLS, laps: LAPS }); this.gList(me); for (const k in this.G.run) this.sendTo(me, { t: 'x', k: 'gr', r: this.gPub(this.G.run[k]) }); };
  R.savePos = function (p) { if (p && p.game) return; return o.savePos.call(this, p); };
  R.remove = function (ws) { const p = this.players.get(ws), r = p && p.game && this.G.run[p.game]; if (r) { const q = r.by.get(p.id); if (q && q.car) { this.unride(p); this.mobs.delete(q.car); this.broadcast({ t: 'mdie', id: q.car, x: r2(p.x), z: r2(p.z), k: 28 }); } r.by.delete(p.id); if (p.gBack) [p.x, p.z, p.y] = p.gBack; } if (p) p.game = ''; return o.remove.call(this, ws); };
  R.faint = function (p, why) { if (p.game && this.G.run[p.game]) { p.hp = 100; this.sendHp(p); if (p.game === 'run' || p.game === 'race') return; const s = this.G.a[p.game]; this.gOut(p, 'ko'); this.sTp(p, s.x, s.z, F); return; } return o.faint.call(this, p, why); };
  R.hurt = function (p, dmg, dx, dz, why, k) { if (p.game) { const r = this.G.run[p.game], q = r && r.by.get(p.id); if (why === 'fall' || !q || q.out || p.game !== 'arena') return; } if (why === 'fall' && this.G && this.G.moon > Date.now()) return; return o.hurt.call(this, p, dmg, dx, dz, why, k); };
  R.xMsg = function (me, m, now, busy) {
    const a = m.a, cool = (k, ms) => { if (now - (me.cd['g' + k] || 0) < ms) return false; me.cd['g' + k] = now; return true; };
    if (a === 'games') { if (cool('l', 300)) this.gList(me); return; } if (a === 'gopen') { if (cool('o', 500)) this.gOpen(me); return; }
    if (a === 'gjoin') { if (typeof m.g === 'string' && Object.hasOwn(NAMES, m.g) && cool('j', 700)) this.gJoin(me, m.g, this.G.dbl && this.G.dbl[0] === m.g && this.G.dbl[1] > now); return; }
    if (a === 'gquit') { if (me.game && cool('q', 500)) this.gOut(me, 'quit', 1); return; }
    if (a === 'drift') { const c = me.riding && this.mobs.get(me.riding), v = int(m.v, 1, 400); if (c && VEH[c.kind] && v && cool('d', 900)) this.xTrack(me, 'drift', Math.min(v, 90)); return; }
    if (process.env.DEBUG && a === 'gdbg') { if (m.ev) this.gEvent(m.ev); if (m.day) { me.prof.log = { d: '', n: m.day - 1 }; this.gList(me); } if (m.to) { const r = this.G.run[me.game], q = r && r.by.get(me.id); if (q) { if (m.cp !== undefined) q.cp = m.cp; if (m.lap) q.lap = m.lap; if (m.i) r.i = m.i; } } return; }
    return o.xMsg.call(this, me, m, now, busy);
  };
};
