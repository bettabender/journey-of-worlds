// Сервер: доспехи (шитьё, ковка, износ, бонусы комплектов), ткань и кожа, погода краёв.
module.exports = (Room, D) => {
  const { LD, AR, BS, BLOCKS, VEH, r2, int, lvlOf, markProf } = D, R = Room.prototype, hyp = Math.hypot, { S, N, COST } = AR;
  const o = {}; for (const k of ['add', 'xMsg', 'faint', 'everySecond', 'damageMob', 'handle']) o[k] = R[k];
  const LIT = new Set(BLOCKS.map((b, k) => /ламп|фонар|свет|гирлянд|факел|костёр|кузница/i.test(b.name) ? k : -1).filter(k => k >= 0)), OPEN = new Set([24, 25, 35, 36, 38, 39, 41]); // открытый транспорт от погоды не спасает
  const A = p => { const f = p.prof; let a = f.arm; if (!a || typeof a !== 'object' || !a.own) a = f.arm = { own: {}, on: [], hide: 0 }; return a; };
  const shown = p => { const a = p.prof && p.prof.arm; return a && a.on.length && !a.hide ? a.on : 0; }; R.armShown = shown;
  const calc = p => { const a = A(p); p.armSet = AR.setOf(a.on, a.own); p.armDef = AR.defAll(a.on, a.own); p.armPts = [0, 1, 2, 3].map(h => AR.ptsAll(a.on, a.own, h)); };
  R.armSend = function (p, q) { const a = A(p); calc(p); this.sendTo(p, { t: 'x', k: 'arm', own: a.own, on: a.on, hide: a.hide, q }); };
  const show = (room, p) => room.broadcast({ t: 'x', k: 'armw', id: p.id, a: shown(p) });
  R.nearLoom = function (p) { return this.blockObs(p.x, p.z).some(q => q.k === LD.LOOM && hyp((q.x0 + q.x1) / 2 - p.x, (q.z0 + q.z1) / 2 - p.z) < 4 && Math.abs(q.bot - p.y) < 3) || this.W.facilityAt(p.x, p.y, p.z)?.k === 'loom'; };
  R.add = function (ws, me) { const a = A(me); for (const n of Object.keys(a.own)) if (!(+n >= 0 && +n < N)) delete a.own[n]; a.on = a.on.filter(n => a.own[n] !== undefined); calc(me); o.add.call(this, ws, me); this.armSend(me, 1); };

  // ---------- урон и износ ----------
  const wearOne = (room, p, n, v) => { const a = A(p), was = a.own[n]; if (!(was > 0)) return; if (room.sk(p, 19) && Math.random() < .3) return; a.own[n] = Math.max(0, was - v); markProf(); p.armDirty = 1; if (!a.own[n]) { calc(p); room.sendTo(p, { t: 'x', k: 'abrk', n }); show(room, p); } };
  const RAWD = new Set(['hunger', 'climate', 'lava', 'storm']);
  R.armCut = function (p, dmg, why, dx, dz) {
    if (!p.prof || p.game) return dmg; const s = p.armSet; if (why === 'lava' && s === 6) return 0; if (RAWD.has(why)) return dmg;
    if (why === 'fall') { if (s === 2) dmg *= .2; else if (s === 5) dmg *= .5; }
    if (why === 'bees' && s === 14) return 0;
    const a = A(p), l = AR.live(a.on, a.own).filter(n => n % 6 < 5); if (l.length && dmg >= 1) wearOne(this, p, l[Math.random() * l.length | 0], Math.max(1, Math.round(dmg / 8)));
    if ((s === 6 || s === 8) && why !== 'fall' && why !== 'trap') { let b = null, bd = 4.2; for (const m of this.mobs.values()) if (!m.owner && (D.HOST.has(m.kind) || m.sKey || m.hunt) && m.hp > 0) { const d = hyp(m.x - p.x, m.z - p.z) - (m.rad || 0); if (d < bd && (!dx && !dz || -((m.x - p.x) * dx + (m.z - p.z) * dz) > 0)) { bd = d; b = m; } } if (b) { if (s === 8 && this.fIce) this.fIce(b, 1600); else if (s === 6) { this.broadcast({ t: 'fx', k: 'burn', id: b.id, x: r2(b.x), y: r2(b.y + 1.5), z: r2(b.z) }); setTimeout(() => { if (this.mobs.has(b.id) && this.players.has(p.ws)) this.damageMob(b, 6, p, b.x - p.x, b.z - p.z); }, 60); } } }
    return dmg * (1 - (why === 'fall' ? .5 : 1) * Math.min(.75, p.armDef || 0));
  };
  R.damageMob = function (m, dmg, by, dx, dz) { if (by && by.prof) { const s = by.armSet, far = this.armFar; if (s === 13 && !far) dmg = Math.round(dmg * 1.25); else if (s === 12 && far) dmg = Math.round(dmg * 1.3); else if (s === 15) dmg = Math.round(dmg * 1.2); } return o.damageMob.call(this, m, dmg, by, dx, dz); };
  if (R.fShots) { const f = R.fShots; R.fShots = function (dt) { this.armFar = 1; try { return f.call(this, dt); } finally { this.armFar = 0; } }; }
  R.faint = function (p, why) { const game = p.game; p.clim = null; if (p.prof && !game) { const a = A(p); for (const n of a.on) wearOne(this, p, n, Math.ceil(AR.durOf(n) * .12)); } o.faint.call(this, p, why); if (p.prof && !game) { this.armSend(p, 1); this.sendTo(p, { t: 'x', k: 'clim', h: 0, v: 0, n: 0, p: 0 }); } };

  // ---------- погода ----------
  const roof = (room, p) => { const W = room.W; return W.houseInterior(W.houseAt(p.x, p.z), p.x, p.y, p.z) || W.inZone(p.x, p.z, { x0: -31, x1: -21, z0: -4, z1: 4 }) || room.blockObs(p.x, p.z).some(q => p.x > q.x0 - .3 && p.x < q.x1 + .3 && p.z > q.z0 - .3 && p.z < q.z1 + .3 && q.bot > p.y + 1.2 && q.bot < p.y + 10); };
  // [погода, сколько нужно] или null, если здесь спокойно
  R.climAt = function (p) {
    if (p.game || p.sleep || p.captive || p.cuffedBy || p.jailUntil > Date.now() || p.y > 55) return null; if (this.hs && this.hs.ph !== 'idle' && (this.hs.hide.has(p.id) || this.hs.seek.has(p.id))) return null;
    if (p.y < -20) return AR.CAVE; const W = this.W, q = AR.CLIM[W.biomeAt(p.x, p.z)], c = q && q[this.night() ? 1 : 0]; if (!c || this.safe(p.x, p.z) || W.townAt(p.x, p.z, 4) || hyp(p.x, p.z) < 220) return null; // у стартового костра погода не вредит
    const bd = p.prof.bed && p.prof.bed[this.seed]; if (bd && hyp((bd[0] + .5) * BS - p.x, (bd[2] + .5) * BS - p.z) < 45) return null; // и у своей кровати
    if (this.S) for (const k in this.S.sites) { const s = this.S.sites[k]; if (hyp(s.x - p.x, s.z - p.z) < 42) return null; }
    const v = (p.riding || p.seat) && this.mobs.get(p.riding || p.seat); if (v && VEH[v.kind] && !OPEN.has(v.kind)) return null;
    return roof(this, p) ? null : c;
  };
  R.climPts = function (p, h) {
    const now = Date.now(); let v = p.armPts ? p.armPts[h] : 0; if (p.warmed && p.warmed[h] > now) v += AR.FOOD_P; if (p.armSet === 15) return 99;
    if (h === 0) { if (p.hand === 'umbrella') v += 2; if (p.role === 15) v += 3; const w = this.W.waterLevel(p.x, p.z); if (w !== null && p.y < w - .2) return 99; }
    if (h === 1 && p.y > -20 && this.nearFire(p.x, p.z, 6)) return 99;
    if (h === 3 && (p.hand === 'torch' || p.hand === 'lamp' || p.buff && p.buff.glow > now || this.blockObs(p.x, p.z).some(q => (LIT.has(q.k) || q.fire) && hyp((q.x0 + q.x1) / 2 - p.x, (q.z0 + q.z1) / 2 - p.z) < 9 && Math.abs(q.bot - p.y) < 7) || p.y < -20 && p.role === 10)) return 99;
    return v;
  };
  R.climOk = function (p, h) { return this.climPts(p, h) >= 3; }; // от бури спасает и средняя защита
  R.climStep = function (p, now) {
    let c = this.climAt(p), q = p.clim || (p.clim = { h: 0, v: 0, sent: 0, t: [0, 0, 0, 0], low: 0 }); const h = c ? c[0] : q.h, n = c ? c[1] : 0, pts = c ? Math.min(n, this.climPts(p, h)) : 0, lack = n - pts; let say = 0;
    if (c && h !== q.h) { q.h = h; q.v = Math.min(q.v, 30); }
    if (lack > 0) { if (!q.v && now - q.t[h] > 240000) say = 1; if (say) q.t[h] = now; q.v = Math.min(100, q.v + 1.25 * lack / n); } else q.v = Math.max(0, q.v - 6);
    if (q.v >= 100 && lack > 0 && (q.acc = (q.acc || 0) + lack / n) >= 2) { q.acc = 0; if (now - q.low > 30000) { q.low = now; say = 2; } p.climHurt = 1; this.hurt(p, 1, 0, 0, 'climate', 0); if (p.clim !== q) return; }
    const s = Math.round(q.v) * 100 + n * 10 + pts; if (s !== q.sent || say) { q.sent = s; this.sendTo(p, { t: 'x', k: 'clim', h, v: Math.round(q.v), n, p: pts, say }); }
  };
  R.everySecond = function (t) {
    o.everySecond.call(this, t); const now = Date.now(); this.armN = (this.armN | 0) + 1;
    for (const p of this.players.values()) {
      this.climStep(p, now);
      if (p.armSet === 7 && p.hp > 0 && p.hp < 100 && this.armN % 3 === 0 && !p.game) { p.hp = Math.min(100, p.hp + 1); this.sendHp(p); }
      if (p.armSet === 4 && this.armN % 40 === 0 && p.food < 97 && !p.game) { p.food = Math.min(100, p.food + 3); this.sendHp(p); this.sendTo(p, { t: 'x', k: 'abite' }); }
      if (p.armDirty && this.armN % 5 === 0) { p.armDirty = 0; this.armSend(p, 1); }
    }
  };
  R.handle = function (ws, me, m, now) {
    if (me && m && m.t === 'eat' && Object.hasOwn(AR.FOOD, m.item)) { const n0 = me.inv[m.item] | 0, hp = me.hp, r = o.handle.call(this, ws, me, m, now); if ((me.inv[m.item] | 0) < n0) { const h = AR.FOOD[m.item]; (me.warmed = me.warmed || [0, 0, 0, 0])[h] = now + AR.FOOD_S * 1000; if (this.climAt(me)?.[0] === h || !(now - (me.cd.cfood || 0) < 600000)) { me.cd.cfood = now; this.sendTo(me, { t: 'x', k: 'cfood', h }); } if (me.armSet === 14 && me.hp > hp && me.hp < 100) { me.hp = Math.min(100, me.hp + (me.hp - hp) * 2); this.sendHp(me); } } return r; }
    return o.handle.call(this, ws, me, m, now);
  };

  // ---------- шитьё, ковка, переодевание ----------
  R.xMsg = function (me, m, now, busy) {
    const a = m.a; if (typeof a !== 'string' || !/^a[cehrw]$|^adbg$/.test(a)) return o.xMsg.call(this, me, m, now, busy);
    const cool = (k, ms) => { if (now - (me.cd['a' + k] || 0) < ms) return false; me.cd['a' + k] = now; return true; }, P = A(me), n = int(m.n, 0, N - 1), on = v => { P.on = [...P.on.filter(q => q % 6 !== v % 6), v]; };
    if (a === 'adbg') { if (process.env.DEBUG) { if (m.set !== undefined) { P.on = []; for (let k = 0; k < 6; k++) { P.own[m.set * 6 + k] = AR.durOf(m.set * 6 + k); if (!m.bag) on(m.set * 6 + k); } } if (m.off) { P.on = []; P.own = {}; } if (m.dur) for (const k in P.own) P.own[k] = m.dur; if (m.clim !== undefined) me.clim = { h: m.h | 0, v: m.clim, sent: 0, t: [0, 0, 0, 0], low: 0 }; if (m.xp) me.prof.xp = m.xp; if (m.hp) { me.hp = m.hp; this.sendHp(me); } if (m.why) this.toast(me, JSON.stringify([this.climAt(me), [0, 1, 2, 3].map(h => this.climPts(me, h)), r2(me.y), me.hand, me.role, me.game])); markProf(); this.armSend(me); show(this, me); } return; }
    if (a === 'ah') { if (cool('h', 400)) { P.hide = P.hide ? 0 : 1; markProf(); this.armSend(me, 1); show(this, me); } return; }
    if (a === 'aw') { const W = Object.hasOwn(LD.WEAVE, m.k) && LD.WEAVE[m.k], c = int(m.n, 1, 10) || 1; if (!W || busy || !cool('w', 350)) return; if (!this.nearLoom(me)) return this.sendTo(me, { t: 'x', k: 'anear', st: 0 }); const q = Object.fromEntries(Object.entries(W[0]).map(([k, v]) => [k, v * c])); if (this.lack(me, q)) return; this.pay(me, q); this.addItem(me, m.k, W[1] * c); this.broadcast({ t: 'anim', id: me.id, e: 69 }); this.sendTo(me, { t: 'x', k: 'lsm', r: m.k, n: W[1] * c }); return; }
    if (n === null) return;
    if (a === 'ae') { if (P.own[n] === undefined || !cool('e', 250)) return; if (P.on.includes(n)) P.on = P.on.filter(q => q !== n); else on(n); markProf(); this.armSend(me); show(this, me); return; }
    if (busy || me.sleep || me.riding) return; const s = S[n / 6 | 0], near = s.st ? this.nearForge(me) : this.nearLoom(me);
    if (a === 'ac') { if (P.own[n] !== undefined || !cool('c', 500)) return; if (lvlOf(me.prof.xp) < s.lv) return; if (!near) return this.sendTo(me, { t: 'x', k: 'anear', st: s.st }); if (this.lack(me, COST[n])) return; this.pay(me, COST[n]); P.own[n] = AR.durOf(n); on(n); markProf(); this.addXp(me, 10 + s.t * 10); this.broadcast({ t: 'anim', id: me.id, e: s.st ? 68 : 69 }); this.sendTo(me, { t: 'x', k: 'amk', n }); this.armSend(me); show(this, me); return; }
    if (a === 'ar') { const d = P.own[n]; if (d === undefined || !cool('r', 350)) return; if (d >= AR.durOf(n) * .98) return; if (!near) return this.sendTo(me, { t: 'x', k: 'anear', st: s.st }); const c = AR.fixCost(n, d, this.skFix(me)); if (this.lack(me, c)) return; this.pay(me, c); P.own[n] = AR.durOf(n); markProf(); this.broadcast({ t: 'anim', id: me.id, e: s.st ? 68 : 69 }); if (this.xTrack) this.xTrack(me, 'repair'); this.sendTo(me, { t: 'x', k: 'afix', n }); this.armSend(me); show(this, me); }
  };
};
