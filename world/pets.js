// Сервер: настроение и воспитание питомцев, характер и дело каждого зверя.
module.exports = (Room, D) => {
  const { PT, LD, FOOD, r2, int, markProf } = D, R = Room.prototype, hyp = Math.hypot, rnd = Math.random, MIN = 60000, cl = v => Math.max(0, Math.min(100, v));
  const o = {}; for (const k of ['xMsg', 'handle', 'everySecond', 'faint', 'hurt', 'petBit', 'petMul']) o[k] = R[k];
  // d: f сытость, j ласка, r бодрость, c — четыре черты, v любимый край
  const md = (room, m) => m.md || (m.md = { f: 75, j: 70, r: 80, c: [0, 0, 0, 0], v: room.W.biomeAt(m.x, m.z), at: 0 });
  R.pSave = m => m.md ? [m.md.f, m.md.j, m.md.r].map(v => Math.round(v / 10) * 10).concat([m.md.c.slice(), m.md.v]) : 0;
  R.pLoad = function (m, a) { if (!Array.isArray(a) || !Array.isArray(a[3])) return; const n = (v, d) => Number.isFinite(+v) ? +v : d; m.md = { f: cl(n(a[0], 70)), j: cl(n(a[1], 70)), r: cl(n(a[2], 70)), c: [0, 1, 2, 3].map(i => Math.max(0, Math.min(30, n(a[3][i], 0)))), v: Math.max(0, Math.min(14, n(a[4], 0) | 0)), at: 0 }; };
  const send = (room, p, L) => { const l = L.map(m => { const d = md(room, m); return [m.id, Math.round(d.f), Math.round(d.j), Math.round(d.r), d.c, d.v, d.at]; }); room.sendTo(p, { t: 'x', k: 'pt', l }); };
  const key = L => L.map(m => m.id + ':' + PT.grade(m.md) + ':' + m.md.at + ':' + m.md.c.join()).join('|');
  const deed = (room, p, m, d) => { const now = Date.now(); if (now < (m.dT || 0) || p.game || p.sleep) return; m.dT = now + 100000; m.deed = [d, now + PT.DEED_MS + 1500]; room.sendTo(p, { t: 'x', k: 'pdeed', id: m.id, d }); };
  const ef = (m, i) => m.md && PT.chOf(m.md.c) === i ? PT.eff(m.md.c[i]) : 0;

  // ---------- бой ----------
  R.petMul = function (m) { return o.petMul.call(this, m) * (m.md ? PT.MUL[PT.grade(m.md)] : 1) * (1 + .25 * ef(m, 0)); };
  R.petBit = function (m, f, now) { const p = this.byId(m.owner); if (p) { md(this, m).r = cl(m.md.r - .4); deed(this, p, m, 'fight'); } return o.petBit.call(this, m, f, now); };
  const NOG = new Set(['fall', 'hunger', 'climate', 'lava', 'storm', 'meteor']);
  R.hurt = function (p, dmg, dx, dz, why, k) { if (p && p.pGuard && !p.game && !NOG.has(why)) dmg *= .88; return o.hurt.call(this, p, dmg, dx, dz, why, k); };
  // носильщик рядом сберегает половину припасов
  R.faint = function (p, why) {
    const m = p.prof && !p.game ? this.tPets(p).find(q => PT.JOB[q.kind] === 'cargo' && !q.ko && hyp(q.x - p.x, q.z - p.z) < 25 && PT.grade(md(this, q)) > 0) : null, t = Date.now(), r = o.faint.call(this, p, why); if (!m) return r;
    const b = (p.prof.bags || []).slice(-1)[0]; if (!b || b.t < t || b.saved) return r; b.saved = 1; let n = 0; for (const k in b.inv) { const v = Math.floor(b.inv[k] / 2); if (v > 0) { b.inv[k] -= v; p.inv[k] = (p.inv[k] | 0) + v; n += v; } }
    if (n) { markProf(); this.sendTo(p, { t: 'inv', inv: p.inv }); this.sendTo(p, { t: 'x', k: 'pbag', id: m.id }); } return r;
  };

  // ---------- забота ----------
  const CARE = { feed: 'f', feedgrass: 'f', phelp: 'f', pet: 'j', brush: 'j', mplay: 'p', fetch: 'p', mdance: 'p' };
  R.handle = function (ws, me, m, now) {
    const c = me && m && m.t === 'act' && Object.hasOwn(CARE, m.a) && CARE[m.a], q = c && this.mobs.get(m.id | 0); if (!q || q.owner !== me.id || q.kind > 23) return o.handle.call(this, ws, me, m, now);
    const n0 = c === 'f' ? Object.values(me.inv).reduce((a, b) => a + (b | 0), 0) : 0, r = o.handle.call(this, ws, me, m, now); if (!this.mobs.has(q.id) || hyp(q.x - me.x, q.z - me.z) > 5) return r; const d = md(this, q);
    if (c === 'f') { if (Object.values(me.inv).reduce((a, b) => a + (b | 0), 0) < n0) { d.f = cl(d.f + 35); d.j = cl(d.j + 3); } } else { const k = 'care' + c; if (now - (q[k] || 0) < 15000) return r; q[k] = now; d.j = cl(d.j + (c === 'p' ? 20 : 14)); if (c === 'p') d.r = cl(d.r - 5); }
    send(this, me, this.tPets(me)); return r;
  };

  // ---------- находки и шалости ----------
  const HERB = b => LD.SPEC[b] && LD.SPEC[b][0][0];
  R.pFind = function (p, m) {
    const b = this.W.biomeAt(m.x, m.z), J = PT.JOB[m.kind]; let k = null, n = 1;
    if (J === 'ore') k = this.landOre(m.x, m.z, 4) || 'coal'; else if (J === 'herb') { k = HERB(b); n = 2; } else if (J === 'fish') k = 'fish'; else if (J === 'egg') { k = rnd() < .6 ? 'egg' : 'seeds'; n = 2; } else if (J === 'far') k = HERB((b + 1 + (rnd() * 14 | 0)) % 15); else return;
    if (!k) return; if (rnd() < .3 * ef(m, 3)) n *= 3; if ((m.lvl || 1) >= 6) n++; this.curAct = ''; this.addItem(p, k, n); m.md.r = cl(m.md.r - 4); this.sendTo(p, { t: 'x', k: 'lbuy', r: k, n }); this.broadcast({ t: 'say', m: m.id, text: '♥' }); deed(this, p, m, 'find');
  };
  R.pPrank = function (p, m) { const L = Object.keys(FOOD).filter(k => (p.inv[k] | 0) >= 3); if (!L.length) return; const k = L[rnd() * L.length | 0]; this.curAct = ''; this.addItem(p, k, -1); m.md.f = cl(m.md.f + 20); this.broadcast({ t: 'say', m: m.id, text: '*хрум-хрум*' }); m.dT = 0; deed(this, p, m, 'prank'); };
  R.everySecond = function (t) {
    o.everySecond.call(this, t); const now = Date.now(); this.ptN = (this.ptN | 0) + 1; if (this.ptN % 5) return;
    for (const p of this.players.values()) {
      if (!p.prof || !p.petOk) continue; const L = this.tPets(p); p.pGuard = 0; if (!L.length) { if (p.ptK) { p.ptK = ''; this.sendTo(p, { t: 'x', k: 'pt', l: [] }); } continue; }
      for (const m of L) {
        const d = md(this, m), near = hyp(m.x - p.x, m.z - p.z) < 18, rest = m.stay || p.sleep || p.riding || p.seat || (p.trail && !p.trail.go); d.at = this.W.biomeAt(m.x, m.z) === d.v ? 1 : 0;
        if (!d.at) { d.f = cl(d.f - .1); d.j = cl(d.j - .08); } d.r = cl(d.r + (rest ? p.sleep ? 4 : .8 : d.at ? 0 : -.12)); // от сытости до голода — больше часа, в любимом краю ничего не убывает
        const g = PT.grade(d); if (m.ko || p.game || p.sleep) continue;
        if (near && g > 0 && !m.low && PT.JOB[m.kind] === 'guard') p.pGuard = 1;
        if (near && p.hp > 0 && p.hp < 100 && this.ptN % 10 === 0 && rnd() < .3 + .7 * ef(m, 2) && ef(m, 2) > 0) { p.hp = Math.min(100, p.hp + 1 + Math.round(ef(m, 2) * 2)); this.sendHp(p); this.broadcast({ t: 'fx', k: 'hearts', x: r2(m.x), y: r2(m.y + 1.2), z: r2(m.z) }); }
        if (!m.fT) m.fT = now + (2 + rnd() * 2) * MIN; if (now > m.fT) { m.fT = now + (5 + rnd() * 2.5) * MIN * [1, 1.4, 1, .8][g] / (1 + .5 * ef(m, 1)); if (g > 0 && near && !m.stay) this.pFind(p, m); }
        if (!m.pT) m.pT = now + (8 + rnd() * 8) * MIN; if (now > m.pT) { m.pT = now + (12 + rnd() * 10) * MIN; if (near && !m.stay) { if (g === 3 && rnd() < .6) { this.broadcast({ t: 'say', m: m.id, text: '♥' }); this.broadcast({ t: 'fx', k: 'hearts', x: r2(m.x), y: r2(m.y + 1.2), z: r2(m.z) }); m.dT = 0; deed(this, p, m, 'cuddle'); } else this.pPrank(p, m); } }
      }
      const k = key(L); if (k !== p.ptK || this.ptN % 30 === 0) { p.ptK = k; send(this, p, L); }
    }
  };

  // ---------- похвала и окно ----------
  R.xMsg = function (me, m, now, busy) {
    const a = m.a; if (typeof a !== 'string' || !/^p[pt]$|^ptdbg$/.test(a)) return o.xMsg.call(this, me, m, now, busy);
    if (a === 'pt') { if (now - (me.cd.pt || 0) < 400) return; me.cd.pt = now; return send(this, me, this.tPets(me)); }
    const q = this.mobs.get(m.id | 0);
    if (a === 'ptdbg') { if (process.env.DEBUG) for (const z of this.tPets(me)) { const d = md(this, z); if (m.d) Object.assign(d, m.d); if (m.find) this.pFind(me, z); if (m.prank) this.pPrank(me, z); if (m.r0) z.dT = 0; if (m.deed) { z.dT = 0; deed(this, me, z, m.deed); } send(this, me, this.tPets(me)); } return; }
    if (!q || q.owner !== me.id || now - (me.cd.pp || 0) < 500 || hyp(q.x - me.x, q.z - me.z) > 40) return; me.cd.pp = now; const v = m.v ? 1 : 0, d = md(this, q), D0 = q.deed && q.deed[1] > now ? q.deed[0] : null; q.deed = null;
    if (D0) { const was = PT.chOf(d.c), i = PT.DEED[D0][v ? 0 : 1]; d.c[i] = Math.min(30, d.c[i] + 1); for (let j = 0; j < 4; j++) if (j !== i && d.c[j] > 0 && rnd() < .3) d.c[j]--; d.j = cl(d.j + (v ? 8 : -5)); markProf(); const c = PT.chOf(d.c); if (c >= 0 && c !== was) this.sendTo(me, { t: 'x', k: 'pch', id: q.id, c }); }
    else if (now - (q.ppT || 0) > 60000) { q.ppT = now; d.j = cl(d.j + (v ? 4 : -6)); }
    this.sendTo(me, { t: 'x', k: 'pfb', id: q.id, v, n: D0 ? 1 : 0 }); send(this, me, this.tPets(me));
  };
};
