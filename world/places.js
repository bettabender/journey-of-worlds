// Сервер: большие пещеры, древние города, затонувшие корабли и небесные острова.
// Место — отдельный подземный мир под входом (BASE = -70); острова стоят прямо в небе над столбом ветра.
module.exports = (Room, D) => {
  const { PL, LD, BS, ITEMS, collide, rng, r2, int, lvlOf, markProf } = D, R = Room.prototype, hyp = Math.hypot, rnd = Math.random, B0 = PL.BASE, KIND = 40;
  const o = {}; for (const k of ['add', 'remove', 'everySecond', 'tick', 'handle', 'xMsg', 'faint', 'hurt', 'climAt', 'climPts', 'stepGuard', 'fShove', 'damageMob', 'airFloor']) o[k] = R[k];
  const NONE = [], NIGH = 800, CHEST_MS = 20 * 3600e3, CLOSE_MS = 10 * 60e3, OK = k => ITEMS.includes(k);
  const book = p => { const f = p.prof; if (!f.pl || typeof f.pl !== 'object' || !f.pl.v) f.pl = { v: {}, c: {} }; return f.pl; }, trim = q => { const k = Object.keys(q); if (k.length > 400) for (const v of k.sort((a, b) => q[a] - q[b]).slice(0, 80)) delete q[v]; };

  // ---------- расстановка: не под чужой стройкой и не у мест истории ----------
  R.plW = function () {
    if (this.plw) return this.plw; const veto = q => { if (this.blockObs(q.x, q.z).some(b => hyp((b.x0 + b.x1) / 2 - q.x, (b.z0 + b.z1) / 2 - q.z) < 13)) return true; const S = this.S; if (!S) return false; for (const k in S.sites || {}) { const s = S.sites[k]; if (hyp(s.x - q.x, s.z - q.z) < 60) return true; } return !!(S.sky && hyp(S.sky.x - q.x, S.sky.z - q.z) < 110); };
    this.plw = PL.world(this.W, rng, LD, veto); this.plR = new Map(); this.plG = new Map(); this.plH = new Map(); this.plSky = []; this.W.setIsles((x, z) => this.plIsles(x, z, 20)); return this.plw;
  };
  // острова рядом с точкой: список по квадратам, чтобы сотни островов не тормозили столкновения
  R.plIsles = function (x, z, r) { const S = this.plSky; if (!S || !S.length) return NONE; if (this.plSkyN !== S.length) { this.plSkyN = S.length; this.plSq = new Map(); } const a = Math.floor(x / 128), b = Math.floor(z / 128), k = a * 1e6 + b; let l = this.plSq.get(k); if (!l) { l = S.filter(q => Math.abs(q.x - (a + .5) * 128) < 220 && Math.abs(q.z - (b + .5) * 128) < 220); if (this.plSq.size > 5000) this.plSq.clear(); this.plSq.set(k, l); } return l.length ? PL.isles(l, x, z, rng, LD, r) : NONE; };
  R.plL = function (p) { return PL.layout(p, rng, LD); };
  R.plNear = function (p) { // не больше одной новой клетки за раз, чтобы мир не замирал
    const w = this.plW(), ci = Math.floor(p.x / PL.CELL), cj = Math.floor(p.z / PL.CELL), l = []; let fresh = 1;
    for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const a = ci + i, b = cj + j; if (!w.has(a, b)) { if (!fresh) continue; fresh = 0; const q = w.cell(a, b); if (q && q.k === 'sky') this.plSky.push(q); } const q = w.cell(a, b); if (q && hyp(q.x - p.x, q.z - p.z) < NIGH) l.push(q); }
    return l;
  };
  R.plSend = function (p, force) { const l = this.plNear(p), v = book(p).v, key = l.map(q => q.id + (v[q.id] ? '+' : '')).join(); if (key === p.plK && !force) return; p.plK = key; this.sendTo(p, { t: 'x', k: 'pls', l: l.map(q => [q.id, q.k, q.x, q.z, q.y, q.b, q.s, q.Y || 0, v[q.id] ? 1 : 0]) }); };
  R.plIn = function (id) { return [...this.players.values()].filter(p => p.pl === id); };
  R.plTell = function (id, m) { for (const p of this.plIn(id)) this.sendTo(p, { t: 'x', ...m }); };
  R.airFloor = function (x, z, y) { let g = o.airFloor.call(this, x, z, y); if (this.plSky && y > 40) for (const s of this.plIsles(x, z, 0)) if (s.top > g && s.top <= y + .6) g = s.top; return g; };

  // ---------- жизнь места, пока в нём кто-то есть ----------
  R.plMob = function (q, v, x, y, z, home) { const F = PL.FOE[v], m = this.spawnMob(KIND, x, z); Object.assign(m, { v, y, min: 1, plc: q.id, hp: F[0], hp0: F[0], big: v >= 46 ? 1 : 0, rad: v >= 46 ? 1 : 0, hx: x, hz: z, hy: y, until: Infinity, nextA: Date.now() + 2500, home }); return m; };
  R.plOpen = function (q) {
    let r = this.plR.get(q.id); if (r) { r.seen = Date.now(); return r; } const L = this.plL(q), Y = (x, z) => B0 + PL.floor(L, x, z); r = { q, mobs: [], sl: 0, op: false, boss: 0, dead: 0, seen: Date.now(), dart: [] }; this.plR.set(q.id, r);
    if (q.k === 'sky') { for (const [v, x, z, y] of L.mobs) r.mobs.push(this.plMob(q, v, q.x + x, q.Y + y + .3, q.z + z).id); r.dead = 1; return r; }
    for (const [v, x, z] of L.mobs) r.mobs.push(this.plMob(q, v, q.x + x, Y(x, z) + (v === 43 || v === 44 ? 4 : 0), q.z + z).id);
    const [v, x, z] = L.boss, b = this.plMob(q, v, q.x + x, Y(x, z) + (v === 48 ? 3 : 0), q.z + z); r.boss = b.id; r.mobs.push(b.id); return r;
  };
  R.plClose = function (r) { for (const id of r.mobs) if (this.mobs.delete(id)) this.broadcast({ t: 'mdie', id, x: 0, z: 0, k: KIND }); this.plR.delete(r.q.id); };
  R.plFirst = function (p, q) { const b = book(p); if (b.v[q.id]) return; b.v[q.id] = Date.now(); trim(b.v); markProf(); this.xTrack(p, 'spot'); this.skGrow(p, 2, 12); const g = this.gain(p, 'chest', 3) || 0; this.addXp(p, 40); this.sendTo(p, { t: 'x', k: 'plnew', p: q.k, xp: 40, g }); this.plSend(p, 1); };
  R.plEnter = function (p, q) {
    const r = this.plOpen(q), n = this.plIn(q.id).length, b = r.boss && this.mobs.get(r.boss), now = Date.now(); if (b && n && !b.hitters.size && b.hp === b.hp0 && !r.up) { r.up = 1; b.hp0 = Math.round(b.hp0 * 1.4); b.hp = b.hp0; }
    p.pl = q.id; p.plT = now; p.x = q.x; p.z = q.z; p.y = B0 + 1; p.air = 50; const g = []; for (const [k, t] of this.plG) if (k.startsWith(q.id + '/') && t > now) g.push([+k.slice(q.id.length + 1), Math.round((t - now) / 1000)]); const c = (book(p).c[q.id] || 0) + CHEST_MS - now;
    this.sendTo(p, { t: 'x', k: 'plin', id: q.id, p: { id: q.id, k: q.k, x: q.x, z: q.z, y: q.y, b: q.b, s: q.s }, sl: r.sl, op: r.op ? 1 : 0, bs: r.dead ? 0 : 1, ch: c > 0 ? Math.round(c / 1000) : 0, g }); this.plFirst(p, q);
  };
  R.plKick = function (p) { const q = p.pl && this.plw.byId(p.pl); p.pl = ''; p.air = 0; return q; };

  // ---------- враги мест ----------
  R.stepGuard = function (m, dt, now, players) { if (!m.plc) return o.stepGuard.call(this, m, dt, now, players); if ((m.stun || m.wu) && this.fBusy(m, now)) return; this.plStep(m, dt, now); };
  R.plGo = function (m, L, q, ux, uz, s) { // шаг внутри плана места, мимо колонн
    const k = m.slow > Date.now() ? .35 : 1; let x = m.x - q.x + ux * s * k, z = m.z - q.z + uz * s * k; const pad = m.big ? 1.6 : .7, fly = m.v === 40 || m.v === 43 || m.v === 45;
    if (L.isles) { const h = L.isles.find(i => hyp(i.x + q.x - m.hx, i.z + q.z - m.hz) < 1) || L.isles[0], d = hyp(x - h.x, z - h.z); if (d > h.r - .6) { x = h.x + (x - h.x) / d * (h.r - .6); z = h.z + (z - h.z) / d * (h.r - .6); } m.x = q.x + x; m.z = q.z + z; return; }
    if (!fly) { const c = collide(x, z, pad * .8, 0, L.solid.filter(s => !s.door || !(this.plR.get(q.id) || {}).op).map(s => ({ ...s, top: 99 }))); x = c.x; z = c.z; } const c = PL.clamp(L, x, z, pad); if (c) { x = c[0]; z = c[1]; } m.x = q.x + x; m.z = q.z + z; if (m.v !== 43 && m.v !== 44 && m.v !== 48 && m.v !== 40) m.y = B0 + PL.floor(L, x, z);
  };
  R.plStep = function (m, dt, now) {
    const q = this.plw.byId(m.plc); if (!q || !this.plR.has(q.id)) { this.mobs.delete(m.id); return; } const L = this.plL(q), F = PL.FOE[m.v], sky = q.k === 'sky', sea = q.k === 'sea'; let t = null, td = m.big ? 19 : sky ? 9 : 14; m.st = 0; m.to = null;
    for (const p of this.players.values()) { if (p.sleep || p.game || (sky ? Math.abs(p.y - m.y) > 3.5 : p.pl !== q.id)) continue; const d = hyp(p.x - m.x, p.z - m.z); if (d < td && (sky || PL.clear(L, m.x - q.x, m.z - q.z, p.x - q.x, p.z - q.z))) { td = d; t = p; } }
    const rise = y => { m.y += Math.max(-3 * dt, Math.min(3 * dt, y - m.y)); }, water = m.v === 43 || m.v === 44 || m.v === 48;
    if (m.tele) { if (now < m.tele) return; m.tele = 0; }
    if (!t) { const dx = m.hx - m.x, dz = m.hz - m.z, d = hyp(dx, dz); if (m.v === 40) rise(m.hy + 2.6 + Math.sin(now / 700 + m.id) * .4); if (water) rise(m.hy + Math.sin(now / 1500 + m.id) * 1.2);
      if (m.v === 44 || m.v === 48) { const a = now / 2600 + m.id, gx = m.hx + Math.cos(a) * 6 - m.x, gz = m.hz + Math.sin(a) * 6 - m.z, e = hyp(gx, gz) || 1; m.ry = Math.atan2(gx, gz); m.st = 1; this.plGo(m, L, q, gx / e, gz / e, Math.min(e, F[1] * .55 * dt)); } else if (d > 1.5) { m.ry = Math.atan2(dx, dz); m.st = 1; this.plGo(m, L, q, dx / d, dz / d, F[1] * .6 * dt); if (m.hp < m.hp0) m.hp = Math.min(m.hp0, m.hp + m.hp0 * .03 * dt); } return; }
    const dx = t.x - m.x, dz = t.z - m.z, d = hyp(dx, dz) || .01, ux = dx / d, uz = dz / d; m.ry = Math.atan2(dx, dz);
    if (m.v === 40) { const dive = now > m.nextA; rise(t.y + (dive ? .5 : 2.2)); const w = now / 500 + m.id, r0 = dive ? 0 : 2.8, ex = t.x + Math.cos(w) * r0 - m.x, ez = t.z + Math.sin(w) * r0 - m.z, e = hyp(ex, ez) || 1; m.st = 2; this.plGo(m, L, q, ex / e, ez / e, Math.min(e, F[1] * dt)); if (dive && d < 1.1 && Math.abs(m.y - t.y) < 1.4) { m.nextA = now + 2600 + rnd() * 1000; this.broadcast({ t: 'matk', id: m.id }); this.hurt(t, F[2], ux, uz, 'guard', .3); } return; }
    if (m.v === 43) { rise(t.y + .4); m.st = 1; this.plGo(m, L, q, ux, uz, F[1] * dt); if (d < 1.2 && Math.abs(m.y - t.y) < 1.6 && now > m.atk) { m.atk = now + 2200; this.broadcast({ t: 'matk', id: m.id }); this.hurt(t, F[2], ux, uz, 'guard', .5); } return; }
    if (m.v === 45) { m.st = 2; if (d > 1.1) this.plGo(m, L, q, ux, uz, F[1] * dt); else if (now > m.atk && Math.abs(t.y - m.y) < 1) { m.atk = now + 2400; this.broadcast({ t: 'matk', id: m.id }); this.hurt(t, F[2], ux, uz, 'guard', .6); } return; }
    if (water) rise(t.y + .2);
    if (m.big && now > m.nextA) { m.nextA = now + (m.hp < m.hp0 * .5 ? 3600 : 5200); if (!sea) { const n = m.hp < m.hp0 * .5 ? 3 : 1; m.tele = now + 900; this.broadcast({ t: 'x', k: 'wu', id: m.id, ms: 900 }); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, e = i ? 3 : 0, x = t.x + Math.cos(a) * e, z = t.z + Math.sin(a) * e; this.sBomb(x, z, 950 + i * 220, 2.6, 10, 14, B0 + PL.floor(L, x - q.x, z - q.z)); } return; } m.rush = now + 1300; }
    const reach = m.big ? 2.5 : 1.5, s = F[1] * (m.rush > now ? 1.8 : 1); if (d > reach) { m.st = 2; m.to = t; this.plGo(m, L, q, ux, uz, Math.min(d - reach * .6, s * dt)); } else if (now > m.atk && Math.abs(t.y - m.y) < 2.4) { m.atk = now + 1700; this.fWind(m, t, F[2], reach + .75, m.big ? 640 : 460, 'guard', m.big ? 1.3 : .8); }
  };
  R.fShove = function (m, dx, dz, k) { if (!m.plc) return o.fShove.call(this, m, dx, dz, k); if (m.big) return; const q = this.plw.byId(m.plc); if (q) this.plGo(m, this.plL(q), q, dx, dz, k); };
  R.damageMob = function (m, dmg, by, dx, dz) {
    const r = m.plc && this.plR.get(m.plc), was = this.mobs.has(m.id), H = r && m.id === r.boss ? new Set(m.hitters) : null; o.damageMob.call(this, m, dmg, by, dx, dz);
    if (r && was && !this.mobs.has(m.id) && m.id === r.boss) { r.dead = 1; this.plTell(m.plc, { k: 'plboss' }); if (by) H.add(by.id); for (const id of H) { const p = this.byId(id); if (p) this.xTrack(p, 'boss'); } }
  };

  // ---------- ловушки, воздух, выход ----------
  R.tick = function (dt) {
    o.tick.call(this, dt); if (!this.plR || !this.plR.size) return; const now = Date.now();
    for (const p of this.players.values()) { if (!p.pl) continue; const r = this.plR.get(p.pl); if (!r || r.q.k !== 'city' || p.y > -40) continue; const L = this.plL(r.q), x = p.x - r.q.x, z = p.z - r.q.z;
      if (p.y < B0 + 1.1 && now - (p.cd.trap || 0) > 1100) for (const [a, b, ph] of L.traps) if ((now + ph) % PL.TRAP < PL.TRAP_ON && Math.abs(a - x) < .95 && Math.abs(b - z) < .95) { p.cd.trap = now; this.hurt(p, 9, 0, 0, 'trap', .4); break; }
      if (p.y < B0 + .5) L.darts.forEach(([a, b], i) => { if (now < (r.dart[i] || 0) || hyp(a - x, b - z) > .9) return; r.dart[i] = now + 3200; this.plTell(p.pl, { k: 'pldart', i, ms: 520 }); setTimeout(() => { for (const v of this.plIn(r.q.id)) if (hyp(v.x - r.q.x - a, v.z - r.q.z - b) < 1.25 && !v.sleep) this.hurt(v, 11, 0, 0, 'trap', .6); }, 520); }); }
  };
  R.everySecond = function (t) {
    o.everySecond.call(this, t); const now = Date.now(); this.plN = (this.plN | 0) + 1; this.plW();
    for (const p of this.players.values()) {
      if (!p.prof || !Number.isFinite(p.x)) continue;
      if (p.pl) { const r = this.plR.get(p.pl); if (r) r.seen = now; if (!r || p.y > -40 && now - p.plT > 2500) { this.plKick(p); continue; }
        if (r.q.k === 'sea' && !p.sleep) { const L = this.plL(r.q), x = p.x - r.q.x, z = p.z - r.q.z, mask = this.hasTool(p, 'divem'), max = mask ? 150 : 50; if (L.vents.some(v => hyp(v[0] - x, v[1] - z) < 2.6) || hyp(x, z) < 3) p.air = Math.min(max, p.air + max * .3); else if (p.armSet !== 11) p.air = Math.max(0, p.air - 1); const v = Math.round(p.air); if (v !== p.airS || this.plN % 5 === 0) { p.airS = v; this.sendTo(p, { t: 'x', k: 'plair', v, x: max }); } if (!v) this.hurt(p, 6, 0, 0, 'drown', 0); } }
      else { if ((this.plN + p.id) % 2 === 0) this.plSend(p);
        if (p.y > 40) for (const q of this.plSky) if (hyp(q.x - p.x, q.z - p.z) < 110 && p.y > q.Y - 3) { this.plOpen(q); const i = this.plL(q).isles[0]; if (hyp(q.x + i.x - p.x, q.z + i.z - p.z) < i.r && !p.riding) this.plFirst(p, q); } }
    }
    for (const r of this.plR.values()) if (now - r.seen > (r.q.k === 'sky' ? 60e3 : CLOSE_MS)) this.plClose(r);
    if (this.plN % 300 === 0) for (const [k, v] of this.plG) if (v < now) this.plG.delete(k);
  };
  R.climAt = function (p) { if (p.pl) { const q = this.plw && this.plw.byId(p.pl); if (q && q.k === 'sea') return null; } else if (p.y > 40 && this.plSky && this.plSky.some(q => hyp(q.x - p.x, q.z - p.z) < 110)) return null; return o.climAt.call(this, p); };
  R.climPts = function (p, h) { return h === 3 && p.hand === 'dlamp' ? 99 : o.climPts.call(this, p, h); };
  R.hurt = function (p, dmg, dx, dz, why, k) { if (p && p.pl && /^(storm|tornado|meteor|lava|ghost|bull|zombie|bear|skeleton|cannon)$/.test(why)) return; if (p && p.pl && p.hand === 'dlamp' && why === 'guard') dmg *= .85; return o.hurt.call(this, p, dmg, dx, dz, why, k); };
  // вещи остаются у входа: возвращаться в глубину за ними не нужно
  R.faint = function (p, why) { const q = p.pl && this.plKick(p); if (q) { p.x = q.x + 2.2; p.z = q.z + 3; p.y = Math.max(this.W.ground(p.x, p.z), q.k === 'sea' ? -.4 : -99); } const n = p.prof && (p.prof.bags || []).length, r = o.faint.call(this, p, why); if (q && (p.prof.bags || []).length > n) this.sendTo(p, { t: 'x', k: 'pltxt', s: 'Вещи лежат у входа. Спускаться за ними не нужно' }); return r; };
  R.remove = function (ws, ...a) { const p = this.players.get(ws); if (p) p.pl = ''; return o.remove.call(this, ws, ...a); };
  R.handle = function (ws, me, m, now) {
    if (me && m && this.plw && (m.t === 'dig' || m.t === 'place')) { let x = +m.x, z = +m.z; if (m.t === 'place') { x = (x + .5) * BS; z = (z + .5) * BS; } if (Number.isFinite(x) && Number.isFinite(z)) for (const q of this.plNear2(me)) if (hyp(q.x - x, q.z - z) < 8) { if (now - (me.cd.sdig || 0) > 1500) { me.cd.sdig = now; this.toast(me, 'Здесь вход в древнее место. Строй и копай чуть дальше'); } return; } }
    return o.handle.call(this, ws, me, m, now);
  };
  R.plNear2 = function (p) { const w = this.plw, a = Math.floor(p.x / PL.CELL), b = Math.floor(p.z / PL.CELL), q = w.has(a, b) && w.cell(a, b); return q ? [q] : []; };

  // ---------- добыча, печати, сундук ----------
  const LOOT = (room, p, q) => { const L = [[PL.KIND[q.k].relic, 3 + (rnd() * 3 | 0)]], g = LD.SPEC[q.b][1][0], ore = room.landOre(q.x, q.z, 9) || 'iron'; L.push([g, 2 + (rnd() * 2 | 0)], [ore, 5 + (rnd() * 4 | 0)]); const b = (q.b + 1 + (rnd() * 14 | 0)) % 15; L.push([LD.SPEC[b][0][0], 4]); if (rnd() < .45) L.push(['book', 1]); if (rnd() < .5) L.push([['bronze', 'cloth', 'leath', 'rubber'][rnd() * 4 | 0], 3]); return L; };
  R.xMsg = function (me, m, now, busy) {
    const a = m.a; if (typeof a !== 'string' || !/^pl(in|out|n|s|c|dbg)$/.test(a)) return o.xMsg.call(this, me, m, now, busy); const w = this.plW(), cool = (k, ms) => { if (now - (me.cd['pl' + k] || 0) < ms) return false; me.cd['pl' + k] = now; return true; }, say = (t, n) => this.sendTo(me, { t: 'x', k: 'pltxt', s: t, n });
    if (a === 'pldbg') { if (!process.env.DEBUG) return; if (m.go) { const l = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const q = w.cell(i, j); if (q) { l.push(q); if (q.k === 'sky' && !this.plSky.includes(q)) this.plSky.push(q); } } const q = l.filter(v => v.k === m.go).sort((u, v) => hyp(u.x, u.z) - hyp(v.x, v.z))[m.n | 0]; if (q) { this.sTp(me, q.x + 2, q.z + 2, q.k === 'sea' ? 0 : undefined); me.plK = ''; } return this.sendTo(me, { t: 'x', k: 'pltxt', s: l.reduce((s, v) => { s[v.k] = (s[v.k] | 0) + 1; return s; }, {}) && JSON.stringify(l.map(v => [v.k, v.x, v.z])).slice(0, 900) }); } const r = this.plR.get(me.pl); if (m.boss && r) { const b = this.mobs.get(r.boss); if (b) this.damageMob(b, 1e5, me, 0, 0); } if (m.air !== undefined) me.air = m.air; if (m.kill && r) for (const id of r.mobs) { const b = this.mobs.get(id); if (b && id !== r.boss) this.damageMob(b, 1e5, me, 0, 0); } if (m.ch) book(me).c = {}; return; }
    if (a === 'plout') { this.plKick(me); return; } if (busy || me.sleep || me.riding || me.game) return;
    const q = w.byId(m.id === undefined ? me.pl : m.id); if (!q) return;
    if (a === 'plin') { if (q.k === 'sky' || me.pl || me.seat || me.cuffedBy || me.captive || hyp(q.x - me.x, q.z - me.z) > 6 || Math.abs(me.y - q.y) > 7 || !cool('in', 1500)) return; return this.plEnter(me, q); }
    const L = this.plL(q), sky = q.k === 'sky'; if (!sky && me.pl !== q.id) return; const r = this.plOpen(q), Y = (x, z, y) => sky ? q.Y + y : B0 + PL.floor(L, x, z), far = (x, z, y, R0) => hyp(q.x + x - me.x, q.z + z - me.z) > R0 || Math.abs(me.y - Y(x, z, y)) > 3.4;

    if (a === 'pls') { const i = int(m.i, 0, L.seals.length - 1); if (i === null || r.sl >> i & 1 || far(L.seals[i][0], L.seals[i][1], 0, 3.4)) return; r.sl |= 1 << i; const n = [0, 1, 2].filter(v => r.sl >> v & 1).length; r.op = n >= PL.SEAL_N; return this.plTell(q.id, { k: 'plseal', m: r.sl, n, op: r.op ? 1 : 0 }); }
    if (a === 'plc') { if (far(L.chest[0], L.chest[1], L.chest[2], 3.4) || !cool('c', 700)) return; if (!r.dead) return say('Сундук заперт. Сначала победи стража'); const b = book(me), left = (b.c[q.id] || 0) + CHEST_MS - now; if (left > 0) return say('Ты уже открывал этот сундук. Он наполнится через (ч):', Math.ceil(left / 3600e3)); b.c[q.id] = now; trim(b.c); markProf(); const l = LOOT(this, me, q).filter(([k]) => OK(k)); this.curAct = ''; for (const [k, n] of l) this.addItem(me, k, n); const g = this.gain(me, 'chest', 5) || 0; if (g) l.push(['gems', g]); this.xTrack(me, 'chest'); this.skGrow(me, 2, 15); this.addXp(me, 45); return this.sendTo(me, { t: 'x', k: 'plchest', l, s: CHEST_MS / 1000 }); }
    if (a === 'pln') {
      const i = int(m.i, 0, L.nodes.length - 1), n = i === null ? null : L.nodes[i], key = q.id + '/' + i; if (!n || far(n.x, n.z, n.y, 3.2) || (this.plG.get(key) || 0) > now) return; const T = PL.tier(n, LD), P = this.hasTool(me, me.hand) && LD.PICK[me.hand], anim = e => this.broadcast({ t: 'anim', id: me.id, e });
      if (T && (!P || P[0] < T)) { if (cool('w', 900)) this.sendTo(me, { t: 'x', k: 'lweak', r: n.k, v: T }); return; } if (!cool('n', T ? 500 : 450)) return; anim(T ? 61 : 66);
      if (T) { this.wear(me, me.hand); const u = this.plH.get(key), h = (u && now - u[1] < 60000 ? u[0] : PL.hits(n, LD)) - P[4] - (me.role === 10 ? 1 : 0) - (this.sk(me, 3) ? 2 : 0); if (h > 0) { this.plH.set(key, [h, now]); if (this.plH.size > 2000) this.plH.clear(); return this.plAll(q, { k: 'plhit', id: q.id, i }); } this.plH.delete(key); }
      const relic = n.k === PL.KIND[q.k].relic, s = n.k === 'fish' ? 60 : relic ? 2700 : 1200, l = n.k === 'urn' ? [[['copper', 'gold', 'coal', 'arrow', 'bread', 'iron'][rnd() * 6 | 0], 1 + (rnd() * 3 | 0)]] : [[n.k, (relic ? 1 : 2) + (T && !relic && rnd() < .5 ? 1 : 0) + this.skMore(me, T ? 0 : 3)]];
      this.plG.set(key, now + s * 1000); this.skGrow(me, T ? 0 : 3, T ? 4 : 2); this.curAct = ''; for (const [k, c] of l) this.addItem(me, k, c); this.addXp(me, relic ? 5 : 2); return this.plAll(q, { k: 'plgot', id: q.id, i, s, by: me.id, l });
    }
  };
  R.plAll = function (q, m) { if (q.k !== 'sky') return this.plTell(q.id, m); for (const p of this.players.values()) if (hyp(p.x - q.x, p.z - q.z) < 160) this.sendTo(p, { t: 'x', ...m }); };
};
