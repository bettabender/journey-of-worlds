// Сервер: умения. Ветки растут от дел (счётчик xTrack), очки дают уровни, приёмы — рывок, удар по земле, зов.
module.exports = (Room, D) => {
  const { SK, LD, WEAPON, HOST, isVeh, r2, int, lvlOf, markProf } = D, R = Room.prototype, hyp = Math.hypot, rnd = Math.random;
  const o = {}; for (const k of ['add', 'xMsg', 'faint', 'everySecond', 'damageMob', 'hurt', 'handle', 'xTrack', 'addXp', 'cookLater', 'landFish', 'petHurt', 'climPts', 'wear']) o[k] = R[k];
  const S = p => { const f = p.prof; let s = f.sk; if (!s || !Array.isArray(s.x) || !Array.isArray(s.p)) s = f.sk = { x: SK.B.map(() => 0), p: [], old: 0 }; return s; };
  const calc = p => { const s = S(p); p.skl = s.x.map(SK.lv); p.skp = new Set(s.p); p.skR = p.skp.has(21) ? 13 : 9; p.skF = (1 - p.skl[4] * .01) * (p.skp.has(16) ? .7 : 1); p.skH = 1 / (1 - p.skl[2] * .015); };
  const left = p => SK.total(lvlOf(p.prof.xp), S(p).x) - SK.spent(S(p).p);
  R.sk = (p, i) => !!(p && p.skp && p.skp.has(i));
  R.skLv = (p, b) => p && p.skl ? p.skl[b] : 0;
  R.skMore = (p, b) => p && p.skl && rnd() < p.skl[b] * .015 ? 1 : 0; // лишний кусочек от уровня ветки
  R.skFix = p => p && p.skp && p.skp.has(17) ? .7 : 1;
  R.skSend = function (p) { p.skD = 0; const s = S(p); this.sendTo(p, { t: 'x', k: 'sk', x: s.x.map(v => Math.floor(v)), p: s.p, n: left(p) }); };
  R.add = function (ws, me) {
    const s = S(me); s.x = SK.B.map((_, i) => Number.isFinite(+s.x[i]) ? Math.max(0, +s.x[i]) : 0); s.p = [...new Set(s.p)].filter(i => Number.isInteger(i) && i >= 0 && i < SK.B.length * 4);
    if (!s.old) { s.old = 1; const st = me.prof.st || {}; for (const k in SK.GROW) for (const [b, v] of SK.GROW[k]) s.x[b] = Math.min(SK.at(8), s.x[b] + (+st[k] || 0) * v); markProf(); } // старые дела засчитываем, но не выше восьмого уровня
    calc(me); o.add.call(this, ws, me); this.skSend(me);
  };

  // ---------- рост ----------
  R.skGrow = function (p, b, n) {
    if (!p.prof || !p.skl || !(n > 0)) return; const now = Date.now(), q = p.skT || (p.skT = []), c = q[b] && now - q[b][0] < 60000 ? q[b] : (q[b] = [now, 0]); n = Math.min(n, 60 - c[1]); if (n <= 0) return; c[1] += n; // не больше 60 в минуту
    const s = S(p), was = p.skl[b], pt = Math.floor(was / 5); if (was >= SK.MAX) return; s.x[b] += n; p.skD = 1; markProf(); const l = SK.lv(s.x[b]);
    if (l > was) { calc(p); this.skSend(p); this.sendTo(p, { t: 'x', k: 'skup', b, l }); if (Math.floor(l / 5) > pt) this.sendTo(p, { t: 'x', k: 'skpt' }); }
  };
  R.xTrack = function (p, k, n) {
    const r = o.xTrack.apply(this, arguments), g = Object.hasOwn(SK.GROW, k) && SK.GROW[k]; if (!g || !p || !p.prof) return r; const c = n === undefined ? 1 : +n || 0;
    if (k === 'place') { const t = Date.now(), m = (p.skB = t, this.skMates(p)); if (m.length && t - (p.skM || 0) > 600000) { p.skM = t; this.sendTo(p, { t: 'x', k: 'skmate' }); } this.skGrow(p, 5, m.length ? 2 : 1); return r; }
    for (const [b, v] of g) this.skGrow(p, b, v * c); return r;
  };
  R.addXp = function (p, n) { const l = lvlOf(p.prof.xp); o.addXp.call(this, p, n); if (p.skl && lvlOf(p.prof.xp) > l) { this.skSend(p); this.sendTo(p, { t: 'x', k: 'skpt' }); } };

  // ---------- стройка ----------
  R.skMates = function (p) { const t = Date.now(), L = []; for (const q of this.players.values()) if (q !== p && t - (q.skB || 0) < 60000 && hyp(q.x - p.x, q.z - p.z) < 25) L.push(q); return L; };
  R.skFree = function (p) { if (!p.skl) return false; const L = [p, ...this.skMates(p)], any = i => L.some(q => this.sk(q, i)); return rnd() < Math.max(...L.map(q => q.skl ? q.skl[5] : 0)) * .005 + (any(20) ? .125 : 0) + (any(23) ? .2 : 0); };

  // ---------- бой, износ, погода ----------
  R.damageMob = function (m, dmg, by, dx, dz) { if (by && by.skl && dmg > 0) dmg = Math.floor(dmg * (1 + by.skl[1] * .01) * (this.sk(by, 6) && by.hp < 35 ? 1.3 : 1) + rnd()); return o.damageMob.call(this, m, dmg, by, dx, dz); };
  R.petMul = function (m) { const p = this.byId(m.owner); return !p || !p.skl ? 1 : (1 + p.skl[6] * .01) * (this.sk(p, 26) ? 1.3 : 1) * (m.fury > Date.now() ? 1.5 : 1); };
  const RAW = new Set(['hunger', 'climate', 'lava', 'storm', 'meteor']);
  R.hurt = function (p, dmg, dx, dz, why, k) { if (p && p.skp && !p.game) { if (why === 'fall') { if (this.sk(p, 22) && Date.now() - (p.skB || 0) < 10000) return; if (this.sk(p, 9)) dmg *= .5; } else if (this.sk(p, 4) && !RAW.has(why)) dmg *= .9; } return o.hurt.call(this, p, dmg, dx, dz, why, k); };
  R.faint = function (p, why) {
    const now = Date.now(); if (this.sk(p, 7) && !p.game && why !== 'hunger' && now - (S(p).w || 0) > 300000) { S(p).w = now; markProf(); p.hp = 30; this.sendHp(p); this.broadcast({ t: 'fx', k: 'hearts', x: r2(p.x), y: r2(p.y + 1.6), z: r2(p.z) }); this.sendTo(p, { t: 'x', k: 'skwind' }); return; }
    return o.faint.call(this, p, why);
  };
  R.petHurt = function (m, dmg, dx, dz) { return o.petHurt.call(this, m, this.sk(this.byId(m.owner), 25) ? dmg * .7 : dmg, dx, dz); };
  const DIG = /pick|axe|shovel/;
  R.wear = function (p, k = p.hand, n = 1) { if (this.sk(p, 19) && rnd() < .3 || this.sk(p, 0) && DIG.test(k) && k !== 'baxe' && rnd() < .5) return; return o.wear.call(this, p, k, n); };
  R.climPts = function (p, h) { return o.climPts.call(this, p, h) + (this.sk(p, 10) ? 1 : 0); };

  // ---------- еда и рыба ----------
  R.cookLater = function (me, s, label, give) { return o.cookLater.call(this, me, this.sk(me, 13) ? s * .5 : s, label, () => { give(); if (this.sk(me, 15) && rnd() < .3) { give(); this.toast(me, 'Двойная порция!'); } }); };
  R.landFish = function (p, now) {
    const f = p.fish, n = p.inv.fish | 0; o.landFish.call(this, p, now); if (!((p.inv.fish | 0) > n)) return;
    if (this.sk(p, 29) && rnd() < .34) { this.addItem(p, 'fish', 1); this.toast(p, 'На крючке ещё одна рыба!'); }
    if (this.sk(p, 30) && rnd() < .1) { const k = this.landOre(f.x, f.z, 9) || 'coal'; this.addItem(p, k, 1); this.sendTo(p, { t: 'x', k: 'lbuy', r: k, n: 1 }); }
  };
  R.handle = function (ws, me, m, now) {
    if (me && m && m.t === 'eat' && this.sk(me, 14)) { const f = me.food, h = me.hp, r = o.handle.call(this, ws, me, m, now); if (me.food > f || me.hp > h) { me.food = Math.min(100, me.food + Math.max(0, me.food - f) * .4); me.hp = Math.min(100, me.hp + Math.max(0, me.hp - h) * .4); this.sendHp(me); } return r; }
    return o.handle.call(this, ws, me, m, now);
  };
  R.everySecond = function (t) { o.everySecond.call(this, t); this.skN = (this.skN | 0) + 1; if (this.skN % 5 === 0) for (const p of this.players.values()) if (p.skD) this.skSend(p); };

  // ---------- окно и приёмы ----------
  R.xMsg = function (me, m, now, busy) {
    const a = m.a; if (typeof a !== 'string' || !/^sk[bdsc]?$|^skdbg$/.test(a)) return o.xMsg.call(this, me, m, now, busy);
    const cool = (k, ms) => { if (now - (me.cd['sk' + k] || 0) < ms) return false; me.cd['sk' + k] = now; return true; };
    if (a === 'skdbg') { if (process.env.DEBUG) { const s = S(me); if (m.x !== undefined) s.x = SK.B.map(() => +m.x); if (m.p) s.p = m.p; if (m.st) { s.old = 0; me.prof.st = m.st; } if (m.rst) { s.w = 0; for (const k in me.cd) if (k.startsWith('sk')) me.cd[k] = 0; } calc(me); this.skSend(me); } return; }
    if (a === 'sk') { if (cool('q', 400)) this.skSend(me); return; }
    if (a === 'skb') { const n = int(m.n, 0, SK.B.length * 4 - 1), s = S(me); if (n === null || s.p.includes(n) || !cool('b', 200) || me.skl[n >> 2] < SK.NEED[n % 4] || left(me) < SK.COST[n % 4]) return; s.p.push(n); calc(me); markProf(); this.skSend(me); return this.sendTo(me, { t: 'x', k: 'sknew', n }); }
    if (busy || me.sleep || me.riding || me.seat || me.role === 8) return;
    if (a === 'skd') { if (this.sk(me, 8) && cool('d', SK.DASH - 300)) this.broadcast({ t: 'x', k: 'skdash', id: me.id }); return; }
    if (a === 'sks') { // удар по земле: враги в 4,5 м
      if (!this.sk(me, 5) || !cool('s', SK.SLAM - 400)) return; const w = WEAPON[this.hasTool(me, me.hand) && WEAPON[me.hand] ? me.hand : ''], dmg = Math.round(w[0] * 1.4 + 10); this.broadcast({ t: 'x', k: 'skslam', id: me.id });
      for (const q of [...this.mobs.values()]) { if (q.owner || isVeh(q.kind) || !(HOST.has(q.kind) || q.sKey || q.hunt)) continue; const dx = q.x - me.x, dz = q.z - me.z, d = hyp(dx, dz) || 1; if (d - (q.rad || 0) > 4.5 || Math.abs(q.y - me.y) > 3) continue; this.damageMob(q, dmg, me, dx / d, dz / d); if (this.mobs.has(q.id) && q.hp > 0) this.fStun(q, 1100, now); } return;
    }
    if (a === 'skc') { if (!this.sk(me, 24)) return; const L = this.tPets(me).filter(q => !q.rider && !q.car); if (!L.length) return this.sendTo(me, { t: 'x', k: 'skcall', n: 0 }); if (!cool('c', SK.CALL - 500)) return;
      for (const q of L) { if (q.stay) { q.stay = null; this.sendTo(me, { t: 'pmode', id: q.id, s: 0, g: q.grd === 0 ? 0 : 1 }); } q.gtg = 0; q.fury = now + 15000; if (hyp(q.x - me.x, q.z - me.z) > 6) this.petTp(q, me); this.petHeal(q, .25); this.broadcast({ t: 'fx', k: 'hearts', x: r2(q.x), y: r2(q.y + 1.4), z: r2(q.z) }); } return this.sendTo(me, { t: 'x', k: 'skcall', n: L.length }); }
  };
};
