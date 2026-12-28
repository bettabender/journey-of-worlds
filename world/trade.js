// Сервер: кузов, ящики между городами, поломки в пути и обмен из рук в руки.
module.exports = (Room, D) => {
  const { TD, LD, VEH, isVeh, ITEMS, int, markProf } = D, R = Room.prototype, hyp = Math.hypot, HOUR = 3600e3;
  const o = {}; for (const k of ['xMsg', 'everySecond', 'remove', 'faint', 'xTuLoad', 'vinfo']) o[k] = R[k];
  R.xTuLoad = function (kind, t) { const q = o.xTuLoad.call(this, kind, t); if (q) { if (TD.BREAK[t.bk]) q.bk = +t.bk; if (t.km > 0) q.km = Math.min(1e7, +t.km); } return q; };
  R.vinfo = function (m, p) { const v = o.vinfo.call(this, m, p); if (m.tu && m.tu.bk) v.bk = m.tu.bk; const c = TD.crates(m.cargo); if (c.length) v.cr = c.flatMap(q => Array(Math.min(12, q.n)).fill(q.b)).slice(0, 12); return v; };

  // ---------- поломки: редко, не раньше трёх километров после ремонта, и никогда не намертво ----------
  R.trDrive = function (car, p, d) {
    const V = VEH[car.kind]; if (!(V.fuel || V.hp) || d > 20) return; const t = this.xTu(car); if (t.bk) return; t.km = (t.km || 0) + d; if (t.km < 3000) return;
    const k = (t.hp < 35 ? 2.5 : 1) * (V.cargo && this.cargoN(car) > V.cargo * .6 ? 1.4 : 1) * this.skFix(p); if (Math.random() > d / 13000 * k) return; this.trBreak(car, p);
  };
  R.trBreak = function (car, p) { const t = this.xTu(car); t.bk = TD.breakOf(VEH[car.kind]); t.km = 0; this.blocksDirty = true; if (p) this.sendTo(p, { t: 'x', k: 'trbk', b: t.bk }); this.broadcast({ t: 'fx', k: 'clang', x: car.x, y: car.y + 1, z: car.z }); };

  // ---------- кузов и ящики ----------
  R.trCar = function (p, id, r = 8) { const c = this.mobs.get(id); return c && isVeh(c.kind) && VEH[c.kind].cargo && hyp(c.x - p.x, c.z - p.z) < r && Math.abs(c.y - p.y) < 8 && !(c.lock && c.cown !== p.uid) ? c : null; };
  R.trView = function (p, c, open) { this.sendTo(p, { t: 'x', k: 'trv', id: c.id, cap: VEH[c.kind].cargo, c: c.cargo, open: open ? 1 : 0 }); };
  R.trTown = function (p) { const f = this.W.facilityAt(p.x, p.y, p.z); return f && f.k === 'stall' ? this.W.townAt(p.x, p.z) : null; };
  R.trYard = function (p, t, open) {
    let c = null, bd = TD.NEAR; for (const m of this.mobs.values()) if (isVeh(m.kind) && VEH[m.kind].cargo >= TD.UNIT && this.trCar(p, m.id, TD.NEAR)) { const d = hyp(m.x - p.x, m.z - p.z) - (TD.crates(m.cargo).length ? 12 : 0) - (m.cown === p.uid ? 6 : 0); if (d < bd) { bd = d; c = m; } }
    this.sendTo(p, { t: 'x', k: 'try', open: open ? 1 : 0, x: t.x, z: t.z, b: t.bi, g: LD.SPEC[t.bi][0][0], ...(c ? { id: c.id, kind: c.kind, cap: VEH[c.kind].cargo, used: this.cargoN(c), l: TD.crates(c.cargo).map(q => [q.b, q.n, q.x, q.z, Math.round(hyp(q.x - t.x, q.z - t.z))]) } : {}) });
  };

  // ---------- обмен ----------
  R.trPub = function (d) { for (const p of [d.a, d.b]) { const q = p === d.a ? d.b : d.a; this.sendTo(p, { t: 'x', k: 'trd', n: q.name, my: d.i.get(p), his: d.i.get(q), r: d.r.has(p) ? 1 : 0, hr: d.r.has(q) ? 1 : 0, v: d.v }); } };
  R.trEnd = function (d, ok) { for (const p of [d.a, d.b]) { p.deal = null; this.sendTo(p, { t: 'x', k: 'trend', ok: ok ? 1 : 0 }); } };
  const has = (p, k) => k === 'gems' ? p.gems | 0 : p.inv[k] | 0, fine = p => !p.sleep && !p.game && !p.cuffedBy && !p.captive && !(p.jailUntil > Date.now());
  R.trSwap = function (d) {
    for (const p of [d.a, d.b]) for (const [k, n] of Object.entries(d.i.get(p))) if (!(n > 0) || has(p, k) < n) return this.trEnd(d, 0);
    // напрямую, без опыта за находку: иначе одну и ту же вещь можно было бы гонять туда-сюда ради уровня
    for (const [p, q] of [[d.a, d.b], [d.b, d.a]]) for (const [k, n] of Object.entries(d.i.get(p))) if (k === 'gems') { p.gems -= n; q.gems += n; } else { p.inv[k] -= n; q.inv[k] = (q.inv[k] | 0) + n; }
    for (const p of [d.a, d.b]) { p.prof.gems = p.gems; this.sendTo(p, { t: 'inv', inv: p.inv }); this.broadcast({ t: 'gems', id: p.id, n: p.gems }); } this.broadcast({ t: 'pair', a: d.a.id, b: d.b.id, k: 'give' }); markProf(); this.trEnd(d, 1);
  };
  R.remove = function (ws, ...a) { const p = this.players.get(ws); if (p && p.deal) this.trEnd(p.deal, 0); return o.remove.call(this, ws, ...a); };
  R.faint = function (p, ...a) { if (p && p.deal) this.trEnd(p.deal, 0); return o.faint.call(this, p, ...a); };
  R.everySecond = function (t) { o.everySecond.call(this, t); for (const p of this.players.values()) if (p.deal && p.deal.a === p) { const d = p.deal; if (hyp(d.a.x - d.b.x, d.a.z - d.b.z) > 9 || Math.abs(d.a.y - d.b.y) > 5 || !fine(d.a) || !fine(d.b)) this.trEnd(d, 0); } };

  R.xMsg = function (me, m, now, busy) {
    const a = m.a; if (typeof a !== 'string' || !/^tr([vmxybsfoaircx]|dbg)$/.test(a)) return o.xMsg.call(this, me, m, now, busy);
    const cool = (k, ms) => { if (now - (me.cd['tr' + k] || 0) < ms) return false; me.cd['tr' + k] = now; return true; }, say = t => { this.toast(me, t); };
    if (a === 'trdbg') { if (!process.env.DEBUG) return; const c = this.mobs.get(m.id); if (c && m.bk) this.trBreak(c, me); if (c && m.crate) c.cargo[TD.key(...m.crate)] = TD.UNIT; if (m.veh) { const v = this.spawnVehicle(m.veh, me.x + 5, me.z + 2, 0, { cown: me.uid, cname: me.name }); this.sendTo(me, { t: 'x', k: 'trv', id: v.id, cap: VEH[v.kind].cargo, c: v.cargo, open: 0 }); } if (m.km && c) this.xTu(c).km = m.km; return; }
    const d = me.deal;
    if (a === 'trc') { if (d) this.trEnd(d, 0); return; }
    if (busy || !fine(me)) return;
    if (a === 'trf') { // починить поломку: помочь может любой, кто рядом
      const c = this.mobs.get(m.id), t = c && isVeh(c.kind) && c.tu, q = t && TD.BREAK[t.bk]; if (!q || hyp(c.x - me.x, c.z - me.z) > 7 || !cool('f', 500) || !this.xPay(me, q[1])) return; t.bk = 0; t.km = 0; this.xFix(c); this.xTrack(me, 'repair'); this.broadcast({ t: 'anim', id: me.id, e: 68 }); return say('Починено! Можно ехать дальше');
    }
    if (a === 'trv' || a === 'trm' || a === 'trx') {
      const c = this.trCar(me, m.id); if (!c) return say('Машина далеко или заперта хозяином'); if (a === 'trv') return this.trView(me, c, 1); if (!cool('m', 120)) return;
      if (a === 'trx') { if (typeof m.k === 'string' && TD.parse(m.k) && Object.hasOwn(c.cargo, m.k)) { if ((c.cargo[m.k] -= TD.UNIT) <= 0) delete c.cargo[m.k]; this.blocksDirty = true; } return this.trView(me, c); }
      const r = m.r, n = int(m.n, -1e6, 1e6); if (typeof r !== 'string' || !TD.HAUL.includes(r) || !ITEMS.includes(r) || !n) return; const v = n > 0 ? Math.min(n, me.inv[r] | 0, VEH[c.kind].cargo - this.cargoN(c)) : -Math.min(-n, c.cargo[r] | 0); if (!v) { if (n > 0 && (me.inv[r] | 0)) say('Кузов полон'); return this.trView(me, c); }
      c.cargo[r] = (c.cargo[r] | 0) + v; if (c.cargo[r] <= 0) delete c.cargo[r]; me.inv[r] = (me.inv[r] | 0) - v; markProf(); this.sendTo(me, { t: 'inv', inv: me.inv }); this.blocksDirty = true; if (cool('an', 700)) this.broadcast({ t: 'anim', id: me.id, e: 79 }); return this.trView(me, c);
    }
    if (a === 'try' || a === 'trb' || a === 'trs') {
      const t = this.trTown(me); if (!t) return; if (a === 'try') return this.trYard(me, t, 1); const c = this.trCar(me, m.id, TD.NEAR); if (!c || !cool('y', 250)) return this.trYard(me, t);
      if (a === 'trb') { const n = Math.min(int(m.n, 1, 20) || 1, Math.floor((VEH[c.kind].cargo - this.cargoN(c)) / TD.UNIT)); if (n > 0) { const k = TD.key(t.bi, t.x, t.z); c.cargo[k] = (c.cargo[k] | 0) + n * TD.UNIT; this.blocksDirty = true; this.broadcast({ t: 'anim', id: me.id, e: 79 }); } return this.trYard(me, t); }
      const h = Math.floor(now / HOUR), H = Array.isArray(me.prof.crg) && me.prof.crg[0] === h ? me.prof.crg : (me.prof.crg = [h, 0]); let g = 0, r = 0, xp = 0, n = 0;
      for (const q of TD.crates(c.cargo)) { const p = TD.pay(hyp(q.x - t.x, q.z - t.z)); if (!p[2]) continue; const k = Math.min(q.n, TD.HOUR_MAX - H[1]); if (k <= 0) break; H[1] += k; n += k; g += p[0] * k; r += p[1] * k; xp += p[2] * k; if ((c.cargo[q.k] -= k * TD.UNIT) <= 0) delete c.cargo[q.k]; }
      if (!n) { say('Город принял весь груз на этот час. Приходи позже'); return this.trYard(me, t); }
      const s = LD.SPEC[t.bi][0][0], got = this.gain(me, 'cargo', g) || 0; this.curAct = ''; this.addItem(me, s, r); this.addXp(me, xp); this.xTrack(me, 'haul', n); this.skGrow(me, 2, 3 * n); this.skGrow(me, 4, 2 * n); markProf(); this.blocksDirty = true; this.sendTo(me, { t: 'x', k: 'trsold', g: got, r: s, c: r, n }); return this.trYard(me, t);
    }
    if (a === 'tro') { const q = this.byId(int(m.id, 1, 1e9)); if (!q || q === me || hyp(q.x - me.x, q.z - me.z) > 7 || !cool('o', 3000)) return; if (me.deal || q.deal || !fine(q)) return say('Игрок сейчас занят'); if (me.trQ && me.trQ[0] === q.id && now - me.trQ[1] < 20000) return this.trStart(q, me); q.trQ = [me.id, now]; this.sendTo(q, { t: 'x', k: 'trask', id: me.id, n: me.name }); return say('Предложение отправлено. Ждём ответа'); }
    if (a === 'tra') { const q = me.trQ && me.trQ[0] === m.id && now - me.trQ[1] < 21000 && this.byId(m.id); me.trQ = null; if (!q || q.deal || me.deal || !fine(q) || hyp(q.x - me.x, q.z - me.z) > 9) return say('Предложение уже не действует'); return this.trStart(q, me); }
    if (!d) return;
    if (a === 'tri') { const r = m.r, n = int(m.n, 0, 1e6); if (typeof r !== 'string' || n === null || r !== 'gems' && !ITEMS.includes(r)) return; const I = d.i.get(me), v = Math.min(n, has(me, r)); if (v > 0) { if (!Object.hasOwn(I, r) && Object.keys(I).length >= 12) return say('Не больше 12 видов вещей за раз'); I[r] = v; } else delete I[r]; d.r.clear(); d.v++; return this.trPub(d); }
    if (a === 'trr') { if (m.v !== d.v) return this.trPub(d); if (!m.on) { d.r.delete(me); return this.trPub(d); } if (!Object.keys(d.i.get(d.a)).length && !Object.keys(d.i.get(d.b)).length) return say('Сначала положи вещи'); d.r.add(me); return d.r.size === 2 ? this.trSwap(d) : this.trPub(d); }
  };
  R.trStart = function (p, q) { const d = { a: p, b: q, i: new Map([[p, {}], [q, {}]]), r: new Set(), v: 1 }; p.deal = q.deal = d; p.trQ = q.trQ = null; this.trPub(d); };
};
