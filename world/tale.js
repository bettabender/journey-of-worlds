// Жители краёв с цепочками дел, три генерала Скукотеня на парящих башнях и глава «Легенды» после финала.
// Прогресс личный (prof.story: tl — где остановился, td — кому помог, g — побеждённые генералы), дела можно делать вместе.
module.exports = (Room, D) => {
  const { BS, r2, int, rng, markProf, mobHits, S: { KEYS, SIDS, land, NEAR, GUARD, LANDS, prog, cnt, people, seaId } } = D, { TALES, GENS } = require('./public/tale.js');
  const R = Room.prototype, KIND = 40, OWN = '~story', hyp = Math.hypot, TAU = Math.PI * 2;
  const o = {}; for (const k of ['sInit', 'add', 'sState', 'sGo', 'sUp', 'sTalk', 'canEdit', 'tick', 'handle', 'xMsg', 'sAt', 'sFinal', 'everySecond', 'damageMob', 'sBoss', 'remove']) o[k] = R[k];
  for (const id of SIDS) TALES[id] = TALES[land(id)]; // жители у всех трёх алтарей земли одинаковые
  Object.assign(GUARD, {
    g1: { v: 16, dm: .75, hp: 1.35, spd: 3.1, atk: ['leap', 'ring', 'summon'], say: ['Триста сорок шесть…', 'Закрывай глазки', 'Бе-е-е-е-е'], rage: 'Сбили со счёта! ОПЯТЬ!' },
    g2: { v: 17, dm: .85, hp: 1.7, spd: 2.5, atk: ['volley', 'ring', 'slam'], say: ['Реклама! Не отходите', 'В предыдущих сериях вы проиграли', 'Пш-ш-ш-ш'], rage: 'ПРОФИЛАКТИЧЕСКИЕ РАБОТЫ!' },
    g3: { v: 18, dm: .76, hp: 2.1, spd: 3.3, atk: ['charge', 'leap', 'slam', 'summon'], say: ['Где отчёт за прошлую жизнь?', 'Будильник прозвенел. Пять раз', 'Впереди ещё вся неделя'], rage: 'СВЕРХУРОЧНЫЕ!' },
  });
  // дело хранится по земле (q.tl[земля]), а t.s помнит, у какого из трёх алтарей оно идёт
  const siteOf = (q, l) => q.tl[l].s || l, active = (q, b) => { const l = land(b), t = q.tl && q.tl[l]; return t && !q.td[l] && siteOf(q, l) === b ? t : null; }, mine = q => Object.keys(q.tl || {}).map(l => siteOf(q, l)), stepOf = (b, t) => t && t.i >= 1 && t.i <= 3 ? TALES[b].st[t.i - 1] : null;
  const okLand = (q, b) => q.c >= (NEAR.includes(land(b)) ? 2 : 3), open = (q, b) => !!(q.sh[land(b)] || q.tr[land(b)] || q.td[land(b)]);
  const genNeed = q => q.c === 3 && !q.g[1] ? 1 : q.c === 3 && cnt(q) >= 10 && !q.g[2] ? 2 : q.c === 4 && !q.g[3] ? 3 : 0; // какой генерал сейчас стоит на пути

  // ---------- места ----------
  R.sInit = function () {
    if (this.S) return; o.sInit.call(this); const S = this.S, dirty = this.blocksDirty; S.tow = {}; S.folk = {}; S.tp = {}; S.camp = {}; S.lit = {};
    const c = S.sky, off = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].find(i => [0, 1, 2].every(k => hyp(c.x + Math.cos(i * .1745 + k * 2.094) * 78, c.z + Math.sin(i * .1745 + k * 2.094) * 78) > 80)) || 0;
    for (let k = 0; k < 3; k++) { const s = this.tTower(k + 1, c.x + Math.cos(off * .1745 + k * 2.094) * 78, c.z + Math.sin(off * .1745 + k * 2.094) * 78, 58 + k * 4); S.tow[s.key] = s; S.n += s.B.length; }
    for (const b in S.sites) S.folk[b] = this.tSpot(S.sites[b]); this.blocksDirty = dirty;
  };
  R.tTower = function (n, x, z, G) { // круглая башня-остров: пол, кромка и столбы
    const gx = Math.floor(x / BS), gz = Math.floor(z / BS), B = new Map(), put = (a, y, c, k, col = 0) => B.set(this.bkey(a, y, c), [a, y, c, k, col]), [f1, f2, edge, col, top] = [[[10, 0], [11, 0], [10, 6], [10, 0], 9], [[39, 0], [4, 0], [10, 4], [39, 0], 5], [[38, 0], [30, 0], [31, 0], [38, 0], 34]][n - 1];
    for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) { const d = hyp(i, j); if (d > 12.3) continue; put(gx + i, G, gz + j, ...(d > 11.2 ? edge : n === 1 ? d % 4 < 2 ? f1 : f2 : n === 2 ? (i + 60) % 4 && (j + 60) % 4 ? f1 : f2 : (i + j + 60) % 2 ? f1 : f2)); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, u = gx + Math.round(Math.cos(a) * 11), v = gz + Math.round(Math.sin(a) * 11), h = 2 + (i * n) % 3; for (let y = 1; y <= h; y++) put(u, G + y, v, ...col); put(u, G + h + 1, v, top); }
    const s = { key: 'g' + n, gen: n, sky: 1, x: r2((gx + .5) * BS), z: r2((gz + .5) * BS), y: (G + 1) * BS, fy: (G + 1) * BS, L: { b: -1, tr: 'gen' }, stones: [], traps: [], gates: [], pads: [], R: 17, arena: 10.5, B: [...B.values()] };
    s.ax = s.x; s.az = s.z; s.ay = s.y; s.room = [s.x, s.z]; for (const b of s.B) this.sPut(b); return s;
  };
  R.sAt = function (b) { return this.S.tow && this.S.tow[b] || o.sAt.call(this, b); };
  R.tSpot = function (s) { // житель стоит у алтаря, но не на дороге
    const bad = [...s.stones.map(q => [q[0], q[2]]), ...s.pads.map(q => [q[0], q[2]]), ...s.gates, ...(s.room ? [s.room] : [])], W = this.W; let best = null;
    for (let r = 7; r < 26; r += 1.5) for (let i = 0; i < 24; i++) { const a = i / 24 * TAU + s.L.b, x = r2(s.ax + Math.cos(a) * r), z = r2(s.az + Math.sin(a) * r); if (s.room && hyp(x - s.room[0], z - s.room[1]) < 21) continue; if (!this.sFree(x, z, 1.1) || bad.some(q => hyp(q[0] - x, q[1] - z) < 3.4) || Math.abs(W.height(x, z) - s.ay) > 4) continue; if (s.B.some(b => hyp((b[0] + .5) * BS - x, (b[2] + .5) * BS - z) < 1.9)) continue; return [x, z]; }
    return best || [r2(s.ax + 7), r2(s.az)];
  };
  R.tPts = function (b, i) { // точки дела: одни и те же для всех
    const key = b + i; if (this.S.tp[key]) return this.S.tp[key]; const s = this.S.sites[b], T = TALES[b].st[i - 1], rnd = rng(this.seed + LANDS[b].b * 1301 + i * 97 + (+b.split('~')[1] || 0) * 7919), W = this.W, l = [], run = T.t === 'run', n = run ? 2 : T.n, camp = T.t === 'camp' || T.t === 'mini', N = camp ? 1 : n;
    const dry = (x, z) => { for (let q = .15; q < 1; q += .17) if (W.height(s.ax + (x - s.ax) * q, s.az + (z - s.az) * q) < .25) return false; return true; };
    for (let t = 0; t < 1400 && l.length < N; t++) {
      const far = run && l.length === 1, r0 = far ? 85 : camp ? 38 : run ? 16 : 24, r1 = far ? 125 : camp ? 60 : run ? 24 : 58, a = run || camp ? rnd() * TAU : (l.length + rnd() * .8) / N * TAU + i, d = r0 + rnd() * (r1 - r0), x = r2(s.ax + Math.cos(a) * d), z = r2(s.az + Math.sin(a) * d);
      if (!this.sFree(x, z, 1.3) || W.height(x, z) > 26 || t < 900 && !dry(x, z) || l.some(q => hyp(q[0] - x, q[1] - z) < 9) || this.protectedAt(x, z, 4) || s.room && hyp(x - s.room[0], z - s.room[1]) < 24) continue; l.push([x, z]);
    }
    while (l.length < N) l.push([r2(s.ax + 14 + l.length * 3), r2(s.az + 14 - l.length * 4)]); return this.S.tp[key] = l;
  };
  R.canEdit = function (p, x, z, door) { if (this.S && this.S.tow) for (const k in this.S.tow) { const s = this.S.tow[k]; if (p.y > s.y - 12 && hyp(s.x - x, s.z - z) < 21) return false; } return o.canEdit.call(this, p, x, z, door); };

  // ---------- что знает игрок ----------
  R.add = function (ws, me) { o.add.call(this, ws, me); const S = this.S; this.sendTo(me, { t: 'x', k: 'tfolk', folk: S.folk, tow: Object.values(S.tow).map(s => ({ n: s.gen, x: s.x, y: s.y, z: s.z })) }); this.tState(me); };
  R.sState = function (p) { o.sState.call(this, p); this.tState(p); };
  R.tState = function (p) {
    if (!this.S || !this.S.tow) return; const q = prog(p), l = []; for (const b of mine(q)) { const t = active(q, b); if (!t || !this.S.sites[b]) continue; const T = stepOf(b, t); l.push({ b, i: t.i, d: t.d || [], p: T ? this.tPts(b, t.i) : [], k: this.S.camp[b] && T && (T.t === 'camp' || T.t === 'mini') ? this.S.camp[b].kills : 0 }); }
    this.sendTo(p, { t: 'x', k: 'tl', l, td: Object.keys(q.td), g: q.g, need: genNeed(q), run: p.tRun ? { b: p.tRun.b, end: p.tRun.end - Date.now() } : null, lg: q.lg ? 1 : 0, leg: this.tLegend(q) });
  };
  const inLand = (room, p, b) => { const s = room.S.sites[b]; return s && hyp(s.ax - p.x, s.az - p.z) < 175; };
  // отметить точку: засчитано всем, кто рядом и делает то же дело
  R.tMark = function (b, i, j, x, z, far = 26) {
    const T = TALES[b].st[i - 1], N = T.t === 'camp' || T.t === 'mini' || T.t === 'run' ? 1 : T.n;
    for (const p of this.players.values()) { const q = prog(p), t = active(q, b); if (!t || t.i !== i || hyp(p.x - x, p.z - z) > far) continue; t.d = t.d || []; if (t.d.includes(j)) continue; t.d.push(j); this.addXp(p, 6); const full = t.d.length >= N; if (full) { t.i++; t.d = []; if (p.tRun && p.tRun.b === b) p.tRun = null; this.addXp(p, 20); this.sScore(p, 1); }
      markProf(); this.sendTo(p, { t: 'x', k: 'tok', b, i, n: full ? N : t.d.length, m: N, full: full ? 1 : 0, x: r2(x), z: r2(z) }); this.tState(p); }
  };

  // ---------- разговор с жителем ----------
  R.tTalk = function (p, b) {
    const q = prog(p), f = this.S.folk[b]; if (!f || hyp(f[0] - p.x, f[1] - p.z) > 5) return; if (!okLand(q, b)) return this.sendTo(p, { t: 'x', k: 'tsay', b, w: 'early' });
    const L = land(b); if (q.td[L] || q.sh[L]) return this.sendTo(p, { t: 'x', k: 'tsay', b, w: 'bye' }); q.tl = q.tl || {}; const t = q.tl[L];
    if (t && siteOf(q, L) !== b) { t.s = b; if (t.i <= 3) t.d = []; if (p.tRun && land(p.tRun.b) === L) p.tRun = null; markProf(); this.tState(p); } // пришёл к другому алтарю той же земли: дела продолжаются здесь
    if (!t) { q.tl[L] = { i: 1, d: [], s: b }; markProf(); this.sendTo(p, { t: 'x', k: 'tsay', b, w: 'hi' }); return this.tState(p); }
    if (t.i <= 3) return this.sendTo(p, { t: 'x', k: 'tsay', b, w: 'go', i: t.i });
    q.td[L] = 1; delete q.tl[L]; this.addXp(p, 40); this.sScore(p, 3); this.xGive(p, 3); const l = this.sLoot(p, 2); markProf(); this.sendTo(p, { t: 'x', k: 'tsay', b, w: 'end', l }); this.tState(p);
  };
  R.tAct = function (p, b, j) { // подошёл к точке и нажал E
    const q = prog(p), t = active(q, b), T = stepOf(b, t), now = Date.now(); if (!T) return; const P = this.tPts(b, t.i), at = P[j]; if (!at || hyp(at[0] - p.x, at[1] - p.z) > 3.6 || p.riding && T.t !== 'run') return;
    if (T.t === 'gather') return this.tMark(b, t.i, j, at[0], at[1]);
    if (T.t === 'run' && j === 0) { const d = hyp(P[1][0] - at[0], P[1][1] - at[1]), ms = Math.round(d / 3.9 + 10) * 1000; p.tRun = { b, i: t.i, end: now + ms }; this.sendTo(p, { t: 'x', k: 'trun', b, ms }); return this.tState(p); }
    if (T.t === 'light' && !(t.d || []).includes(j)) { const k = b + j; if (this.S.lit[k]) return; this.S.lit[k] = { b, i: t.i, j, x: at[0], z: at[1], t: 0, t0: now, last: now, tag: -(this.sId = (this.sId | 0) + 1), next: now + 900, left: NEAR.includes(land(b)) ? 2 : 3 }; this.tNear(at[0], at[1], 40, { k: 'tlit', b, j, x: at[0], z: at[1], u: 0 }); }
  };
  R.tNear = function (x, z, d, m) { for (const p of this.players.values()) if (hyp(p.x - x, p.z - z) < d) this.sendTo(p, { t: 'x', ...m }); };
  const HOLD = 9000;
  R.tTick = function (now) {
    const S = this.S, dt = Math.min(500, now - (this.tT || now)); this.tT = now;
    for (const p of this.players.values()) {
      if (p.tRun) { const u = p.tRun, P = this.tPts(u.b, u.i); if (now > u.end || p.hp <= 0) { p.tRun = null; this.sendTo(p, { t: 'x', k: 'tfail', b: u.b }); this.tState(p); } else if (hyp(P[1][0] - p.x, P[1][1] - p.z) < 4) { p.tRun = null; this.tMark(u.b, u.i, 1, P[1][0], P[1][1]); } }
      const q = prog(p); if (!q.tl || p.sleep) continue;
      for (const b of mine(q)) { const t = active(q, b), T = stepOf(b, t); if (!this.S.sites[b] || !T || T.t !== 'camp' && T.t !== 'mini' || S.camp[b]) continue; const [x, z] = this.tPts(b, t.i)[0]; if (hyp(p.x - x, p.z - z) < 30 && Math.abs(p.y - this.W.height(x, z)) < 25) this.tCamp(b, t.i, x, z, T); }
    }
    for (const b in S.camp) { const c = S.camp[b]; if (c.kills >= c.n) { delete S.camp[b]; this.tMark(b, c.i, 0, c.x, c.z, 60); } else if (![...this.mobs.values()].some(m => m.camp === c)) delete S.camp[b]; }
    for (const k in S.lit) { const l = S.lit[k], P = [...this.players.values()].filter(p => !p.sleep && hyp(p.x - l.x, p.z - l.z) < 7.5);
      if (P.length) { l.last = now; l.t += dt; } else if (now - l.last > 5000) { delete S.lit[k]; this.tNear(l.x, l.z, 60, { k: 'tlit', b: l.b, j: l.j, x: l.x, z: l.z, u: -1 }); continue; }
      if (l.left && now > l.next) { l.left--; l.next = now + 2300; const a = Math.random() * TAU; this.sMin(l.x + Math.cos(a) * 9, l.z + Math.sin(a) * 9, false, l.tag); }
      const u = Math.min(1, l.t / HOLD); if (now - (l.say || 0) > 450) { l.say = now; this.tNear(l.x, l.z, 40, { k: 'tlit', b: l.b, j: l.j, x: l.x, z: l.z, u: r2(u) }); }
      if (u >= 1) { delete S.lit[k]; this.tMark(l.b, l.i, l.j, l.x, l.z); } }
    for (const n of [1, 2, 3]) { const r = S.run['g' + n], s = S.tow['g' + n]; if (r) this.tGenTick(r, s, now); }
  };
  R.tCamp = function (b, i, x, z, T) { // лагерь зевак; у мини-босса — двое в свите
    const near = NEAR.includes(land(b)), live = [...this.players.values()].filter(p => hyp(p.x - x, p.z - z) < 50).length, tag = -(this.sId = (this.sId | 0) + 1), c = { b, i, x, z, kills: 0, n: 0 }, mini = T.t === 'mini', n = mini ? 2 : Math.min(10, T.n + live - 1);
    for (let k = 0; k < n; k++) { const a = k / n * TAU, m = this.sMin(x + Math.cos(a) * 4, z + Math.sin(a) * 4, false, tag); if (m) { m.camp = c; m.until += 3 * 60e3; c.n++; } }
    if (mini) { const m = this.sMin(x, z, true, tag); if (m) { m.camp = c; m.until += 5 * 60e3; m.hp = m.hp0 = Math.round((near ? 420 : 680) * (1 + .5 * (live - 1))); c.n++; this.tNear(x, z, 60, { k: 'tmini', id: m.id, b, i }); } }
    if (c.n) this.S.camp[b] = c;
  };
  R.damageMob = function (m, dmg, by, dx, dz) {
    if (m.camp && this.mobs.has(m.id)) { const c = m.camp; o.damageMob.call(this, m, dmg, by, dx, dz); if (!this.mobs.has(m.id) && !m.cnt) { m.cnt = 1; c.kills++; } return; }
    return o.damageMob.call(this, m, dmg, by, dx, dz);
  };

  // ---------- генералы ----------
  R.tLegend = q => 0; // заменяется ниже
  const heroes = q => Object.keys(q.hd || {}).filter(k => KEYS.includes(k)).length; R.tLegend = q => q.c >= 5 ? Math.min(5, heroes(q)) : 0;
  R.tTeam = function (p) { return [...this.players.values()].filter(v => v === p || (hyp(v.x - p.x, v.z - p.z) < 9 && Math.abs(v.y - p.y) < 4 && !v.sleep && prog(v).c >= 2)); };
  R.tGen = function (p, n, P, rush) { // поднять команду на башню
    const s = this.S.tow['g' + n], now = Date.now(); let r = this.S.run[s.key];
    if (!r) r = this.S.run[s.key] = { b: s.key, ph: 'gen', hd: false, by: new Set(), t: now, seen: now, i: 0, n: 2, end: now + 20 * 60e3, next: now + 9000, rush: rush ? 1 : 0 };
    P.forEach((v, i) => { this.sLeave(v, s.key); r.by.add(v.id); this.sTp(v, s.x + (i - P.length / 2) * 1.2, s.z + 9, s.y); this.sendTo(v, { t: 'x', k: 'tgen', n, rush: rush ? 1 : 0 }); }); this.sRun(s.key);
  };
  R.tGenTick = function (r, s, now) {
    const P = people(this, r); for (const p of P) if (hyp(p.x - s.x, p.z - s.z) < 60 && p.y < s.y - 5 && !p.sleep) { this.sTp(p, s.x + Math.random() * 4 - 2, s.z + 7, s.y + .1); this.toast(p, 'Вайб подхватил тебя! Падать с неба — скучно'); this.hurt(p, 6, 0, 0, 'fall', 0); }
    if (r.ph !== 'gen' || now < r.next) return; const left = [...this.mobs.values()].filter(m => m.min && m.tag === s.key).length; if (left || !P.some(p => p.y > s.y - 5)) return;
    if (r.i >= (r.rush ? 0 : r.n)) return this.sBoss(s, r); r.i++; r.next = now + 2500; const n = Math.min(8, 2 + r.i + P.length); for (let i = 0; i < n; i++) { const a = i / n * TAU; this.sMin(s.x + Math.cos(a) * 9, s.z + Math.sin(a) * 9, r.i === 2 && !i, s.key, s.y); } this.sSay(r, { k: 'swave', i: r.i, n: r.n }); this.sRun(s.key);
  };
  R.sBoss = function (s, r) {
    if (!s.gen) return o.sBoss.call(this, s, r); o.sBoss.call(this, s, r); const m = this.mobs.get(r.mob); if (!m) return; const n = Math.max(1, people(this, r).length); m.hp = m.hp0 = Math.round(900 * GUARD[s.key].hp * (r.rush ? .75 : 1) * (1 + .55 * (n - 1))); m.y = s.y; r.end = Date.now() + 15 * 60e3; this.broadcast({ t: 'mhit', id: m.id, hp: 1 });
  };
  R.tGenWin = function (m, r, win, s) { // вызывает story.js, когда генерал повержен
    delete this.S.run[s.key]; this.sRun(s.key); const n = s.gen, L = [...win].map(id => this.byId(id)).filter(p => p && Math.abs(p.y - s.y) < 12), G = GENS[n], names = [];
    for (const p of L) { const q = prog(p), first = q.g[n] !== 2; this.xTrack(p, 'boss'); this.addXp(p, first ? 90 : 40); this.sScore(p, first ? 15 : 5); names.push(p.name); if (r.rush) { p.hp = 100; this.sendHp(p); this.sendTo(p, { t: 'x', k: 'tgwin', n, rush: 1 }); continue; } if (q.c >= 3 || q.g[n]) q.g[n] = 2; const g = first ? [0, 40, 60, 80][n] : 5; this.xGive(p, g); const w = first ? this.sPrize(p) : null; markProf(); this.sState(p); this.sendTo(p, { t: 'x', k: 'tgwin', n, g, w }); }
    if (names.length) this.sys(`${G.who} повержен! Герои: ${names.join(', ')}`);
    if (r.rush && L.length) setTimeout(() => { const P = L.filter(p => this.byId(p.id)); if (P.length) n < 3 ? this.tGen(P[0], n + 1, P, 1) : this.tLast(P); }, 6500);
  };
  R.tLast = function (P) { // последняя дверь «Легенд»: Скукотень просыпается ещё раз
    const s = this.S.sky, now = Date.now(); let r = this.S.run.final; if (r) this.sEnd('final'); r = this.S.run.final = { b: 'final', ph: 'boss', hd: false, by: new Set(), t: now, seen: now, i: 0, n: 1, rush: 1, mob: -1, end: now + 20 * 60e3 };
    P.forEach((v, i) => { this.sLeave(v, 'final'); r.by.add(v.id); this.sTp(v, s.x + (i - P.length / 2) * 1.2, s.z + 9, s.y); this.sendTo(v, { t: 'x', k: 'tgen', n: 4, rush: 1 }); }); setTimeout(() => { if (this.S.run.final === r) { this.sBoss(s, r); r.end = Date.now() + 20 * 60e3; } }, 7000); this.sRun('final');
  };
  R.sFinal = function (m, r) {
    if (!r.rush) return o.sFinal.call(this, m, r); const P = people(this, r);
    for (const p of P) { const q = prog(p), first = !q.lg, fresh = q.lg !== seaId(); q.lg = seaId(); this.xTrack(p, 'boss'); this.addXp(p, 250); this.sScore(p, fresh ? 60 : 20); const g = first ? 200 : fresh ? 60 : 10; this.xGive(p, g); const w = fresh ? this.sPrize(p) : null; markProf(); this.sState(p); this.sendTo(p, { t: 'x', k: 'tleg', g, w, first: first ? 1 : 0 }); }
    if (P.length) this.sys(`Глава «Легенды» пройдена! Герои: ${P.map(p => p.name).join(', ')}`);
  };

  // ---------- двери: без жителя алтарь спит, без генерала дальше не пройти ----------
  R.sGo = function (p, s, skip, hard) {
    const q = prog(p), b = s.key; if (this.S.run[b] || open(q, b) || !okLand(q, b)) return o.sGo.call(this, p, s, skip, hard);
    const n = genNeed(q); if (n) return this.sendTo(p, { t: 'x', k: 'tneed', n }); return this.sendTo(p, { t: 'x', k: 'tneed', b });
  };
  R.sUp = function (p, hard) { const q = prog(p); if (q.c === 4 && !q.g[3]) return this.tGen(p, 3, this.tTeam(p)); return o.sUp.call(this, p, hard); };
  R.sTalk = function (p) { const q = prog(p), n = q.fin ? 0 : genNeed(q); if (n) { this.sState(p); return this.sendTo(p, { t: 'x', k: 'stalk', d: 'gen' + n }); } return o.sTalk.call(this, p); };
  R.tick = function (dt) { o.tick.call(this, dt); if (this.S && this.S.tow && this.players.size && this.tickN % 3 === 1) this.tTick(Date.now()); };
  R.everySecond = function (now) { o.everySecond.call(this, now); if (this.S && this.S.tow && (this.sFix | 0) % 30 === 7) for (const k in this.S.tow) { const s = this.S.tow[k]; if (this.sNear(s, 60).length) for (const b of s.B) if (this.sPut(b)) this.broadcast({ t: 'blk', b: this.bpub(this.blocks.get(this.bkey(b[0], b[1], b[2]))) }); } };
  R.handle = function (ws, me, m, now) {
    if (m.t === 'emote' && this.S && this.S.tow && now - (me.cd.tdance || 0) > 700) { const q = prog(me); if (q.tl) for (const b of mine(q)) { const t = active(q, b), T = stepOf(b, t); if (!this.S.sites[b] || !T || T.t !== 'dance') continue; this.tPts(b, t.i).forEach((c, j) => { if (!(t.d || []).includes(j) && hyp(c[0] - me.x, c[1] - me.z) < 4.2) { me.cd.tdance = now; this.tMark(b, t.i, j, c[0], c[1]); } }); } }
    return o.handle.call(this, ws, me, m, now);
  };
  R.xMsg = function (me, m, now, busy) {
    const a = m.a; if (typeof a !== 'string' || !/^t[tagq]$|^tadbg$|^qdown$/.test(a) || !this.S || !this.S.tow) return o.xMsg.call(this, me, m, now, busy); const cool = (k, ms) => { if (now - (me.cd['t' + k] || 0) < ms) return false; me.cd['t' + k] = now; return true; };
    if (a === 'qdown') { for (const k in this.S.tow) { const s = this.S.tow[k]; if (hyp(s.x - me.x, s.z - me.z) < 20 && Math.abs(me.y - s.y) < 8 && cool('dn', 1500)) { this.sLeave(me); this.sTp(me, 3, 5); return; } } return o.xMsg.call(this, me, m, now, busy); }
    if (process.env.DEBUG && a === 'tadbg') { const q = prog(me); if (m.set) Object.assign(q, m.set); if (m.reset) { q.tl = {}; q.td = {}; } if (m.done) this.players.forEach(p => { if (p === me) { const t = q.tl && q.tl[land(m.done)]; if (t) { t.i = m.i || 4; t.d = []; } } }); if (m.gen) this.tGen(me, m.gen, [me], m.rush); if (m.last) this.tLast([me]); if (m.boss) { const r = this.S.run['g' + m.boss]; for (const u of [...this.mobs.values()]) if (u.min) { this.mobs.delete(u.id); this.broadcast({ t: 'mdie', id: u.id, x: r2(u.x), z: r2(u.z), k: KIND }); } if (r) { r.i = 9; r.next = 0; } } this.sState(me); return; }
    if (busy) return; const b = typeof m.b === 'string' && Object.hasOwn(TALES, m.b) ? m.b : null;
    if (a === 'tt' && b && cool('t', 500)) return this.tTalk(me, b); if (a === 'ta' && b && cool('a', 350)) return this.tAct(me, b, int(m.i, 0, 9));
    if (a === 'tg') { const [x, z] = this.S.npc, q = prog(me), n = int(m.n, 1, 3); if (!n || hyp(x - me.x, z - me.z) > 6 || !cool('g', 1500)) return; if (m.rush) { if (this.tLegend(q) < 5) return this.toast(me, 'Сначала победи пятерых хранителей в усложнённом бою'); return this.tGen(me, 1, this.tTeam(me), 1); } if (genNeed(q) !== n && !q.g[n]) return; return this.tGen(me, n, this.tTeam(me)); }
  };
  return {};
};
