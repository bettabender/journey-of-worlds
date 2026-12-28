// Сервер: месторождения краёв, плавка, починка, привозной товар и руда при копании.
module.exports = (Room, D) => {
  const { LD, BS, TOOLS, DUR, ITEMS, ITEM_NAMES, rng, int, markProf } = D, R = Room.prototype, hyp = Math.hypot;
  const o = {}; for (const k of ['add', 'xMsg', 'sShard']) o[k] = R[k];
  const nm = k => (ITEM_NAMES[k] || k).toLowerCase(), HOUR = 3600000;
  // «Не хватает: смола (нужно 2, есть 0). Ищи: Осенний лес»
  R.lack = function (p, cost) {
    for (const [r, v] of Object.entries(cost)) if ((r === 'gems' ? p.gems : p.inv[r] | 0) < v) { const w = LD.where(r), S = LD.SMELT[r]; this.sendTo(p, { t: 'x', k: 'llack', r, v, h: r === 'gems' ? p.gems : p.inv[r] | 0, w: S || LD.WEAVE[r] ? 1 : w }); return true; }
    return false;
  };
  R.pay = function (p, cost) { for (const [r, v] of Object.entries(cost)) r === 'gems' ? this.setGems(p, p.gems - v) : this.addItem(p, r, -v); };
  R.nearForge = function (p) { return this.blockObs(p.x, p.z).some(q => q.k === LD.FORGE && hyp((q.x0 + q.x1) / 2 - p.x, (q.z0 + q.z1) / 2 - p.z) < 4 && Math.abs(q.bot - p.y) < 3) || this.W.facilityAt(p.x, p.y, p.z)?.k === 'forge'; };
  R.add = function (ws, me) { o.add.call(this, ws, me); const now = Date.now(); if (!this.nodeT) { this.nodeT = new Map(); this.nodeH = new Map(); } this.sendTo(me, { t: 'x', k: 'lnd', n: [...this.nodeT].filter(q => q[1] > now).map(([k, t]) => [k, Math.ceil((t - now) / 1000)]) }); };
  // добыча при копании: у каждого края своя руда
  R.digOre = function (me, tool, layer, deep, x, z, miner, fx) {
    const bi = this.W.biomeAt(x, z), tier = (LD.PICK[tool] || [0])[0], M = LD.ORE[bi] || {}, luck = (miner ? 1.6 : 1) * (me.armSet === 10 ? 1.5 : 1) * (this.sk(me, 1) ? 1.3 : 1), got = (k, t) => { this.skGrow(me, 0, 1.5); this.addItem(me, k, 1 + this.skMore(me, 0)); this.toast(me, t || `+1 ${nm(k)}`); };
    if (layer >= 1 && LD.OIL.has(bi) && Math.random() < .24) got('oil', '+1 нефть — чёрное золото!');
    if (layer < 2) { if (layer === 1) for (const k of ['coal', 'copper', 'tin']) if (M[k] && Math.random() < .07 * M[k]) got(k); return; }
    const rate = { copper: .17, coal: .2, tin: .15, iron: layer === 3 ? .26 : deep >= 8 ? .2 : .14, gold: layer === 3 ? .1 : deep >= 8 ? .07 : .035, diamond: layer === 3 ? .03 : 0, titan: layer === 3 ? .07 : 0 };
    for (const k in M) {
      if (Math.random() >= rate[k] * M[k] * luck) continue;
      if (tier < LD.ORE_T[k]) { if (Date.now() > (me.oreHint || 0)) { me.oreHint = Date.now() + 25000; this.sendTo(me, { t: 'x', k: 'lweak', r: k, v: LD.ORE_T[k] }); } continue; }
      got(k, k === 'diamond' ? 'АЛМАЗ! +1' : k === 'gold' ? 'Золото! +1' : ''); if (k === 'diamond' || k === 'gold') fx('ole'); if (k === 'diamond') this.sys(`${me.name} нашёл(ла) алмаз на глубине ${Math.round(deep)} м!`); break;
    }
  };
  // руда этого края одним кусочком: для валунов, пещер и бура. hi — высоко в горах
  R.landOre = function (x, z, tier) { const L = Object.entries(LD.ORE[this.W.biomeAt(x, z)] || {}).filter(([k]) => LD.ORE_T[k] <= tier && k !== 'diamond' && k !== 'titan'); if (!L.length) return null; let w = Math.random() * L.reduce((n, e) => n + e[1], 0); return (L.find(e => (w -= e[1]) <= 0) || L[0])[0]; };
  R.sShard = function (p, s, hard) { const k = LD.TROPHY[s.land]; o.sShard.call(this, p, s, hard); if (k) { const n = hard ? 2 : 1; this.addItem(p, k, n); this.sendTo(p, { t: 'x', k: 'ltro', r: k, n }); } };
  R.xMsg = function (me, m, now, busy) {
    const a = m.a; if (typeof a !== 'string' || !/^l[nsrtb]$|^lddbg$/.test(a)) return o.xMsg.call(this, me, m, now, busy);
    const cool = (k, ms) => { if (now - (me.cd['l' + k] || 0) < ms) return false; me.cd['l' + k] = now; return true; }, say = t => this.toast(me, t);
    if (a === 'lddbg') { if (process.env.DEBUG) for (const k of ITEMS) if (!m.k || m.k === k) this.addItem(me, k, m.n || 40); return; }
    if (busy || me.sleep || me.riding) return;
    if (a === 'ln') { // собрать растение или отколоть руду
      const cx = int(m.cx, -9999, 9999), cz = int(m.cz, -9999, 9999); if (cx === null || cz === null || hyp((cx + .5) * 32 - me.x, (cz + .5) * 32 - me.z) > 60) return;
      const n = this.W.chunk(cx, cz).nodes[m.i | 0]; if (!n || hyp(n.x - me.x, n.z - me.z) > 3 || Math.abs(me.y - this.W.height(n.x, n.z)) > 3 || (this.nodeT.get(n.key) || 0) > now) return;
      const T = LD.nodeTier(n), P = this.hasTool(me, me.hand) && LD.PICK[me.hand], anim = e => this.broadcast({ t: 'anim', id: me.id, e });
      if (T && !P) return this.sendTo(me, { t: 'x', k: 'lweak', r: n.k, v: T }); if (T && P[0] < T) { if (cool('w', 900)) this.sendTo(me, { t: 'x', k: 'lweak', r: n.k, v: T }); return; }
      if (!cool('n', T ? 520 : 450)) return; anim(T ? 61 : 66);
      if (T) { this.wear(me, me.hand); const q = this.nodeH.get(n.key), h = (q && now - q[1] < 60000 ? q[0] : LD.nodeHp(n)) - P[4] - (me.role === 10 ? 1 : 0) - (this.sk(me, 3) ? 2 : 0) - this.loPick(me); if (h > 0) { this.nodeH.set(n.key, [h, now]); if (this.nodeH.size > 2000) this.nodeH.clear(); return this.broadcast({ t: 'x', k: 'lhit', n: n.key }); } this.nodeH.delete(n.key); }
      const s = LD.nodeBack(n), c = (n.kind === 0 ? 2 : n.kind === 1 ? 1 : 2) + (Math.random() < .4 ? 1 : 0) + (T && me.role === 10 ? 1 : 0) + (me.armSet === 0 && Math.random() < .5 ? 1 : 0) + this.skMore(me, T ? 0 : 3); this.skGrow(me, T ? 0 : 3, T ? 4 : 1.5); this.nodeT.set(n.key, now + s * 1000);
      if (this.nodeT.size > 3000) for (const [k, t] of this.nodeT) if (t < now) this.nodeT.delete(k);
      this.broadcast({ t: 'x', k: 'lgot', n: n.key, s, by: me.id, r: n.k, c }); this.addItem(me, n.k, c); this.addXp(me, [0, 4, 1][n.kind]); return;
    }
    if (a === 'lb') { // привозной товар с прилавка
      const f = this.W.facilityAt(me.x, me.y, me.z), t = f && f.k === 'stall' && this.W.townAt(me.x, me.z); if (!t || !cool('b', 350)) return; const h = Math.floor(now / HOUR), q = [h, h - 1].flatMap(v => LD.imports(t.id, v, rng)).find(v => v[0] === m.k); if (!q) return say('Этот товар уже раскупили. Загляни ещё раз');
      const b = me.prof.imp && me.prof.imp[0] === h ? me.prof.imp : (me.prof.imp = [h, 0]); if (b[1] >= 12) return say('Торговец распродал тебе всё, что мог. Приходи через час'); if (me.gems < q[2]) return say(`Нужно ${q[2]} ✦`);
      b[1]++; this.setGems(me, me.gems - q[2]); this.addItem(me, q[0], q[1]); markProf(); this.sendTo(me, { t: 'x', k: 'lbuy', r: q[0], n: q[1] }); return;
    }
    if (!this.nearForge(me)) return say('Подойди к кузнице');
    if (a === 'ls') { const S = Object.hasOwn(LD.SMELT, m.k) && LD.SMELT[m.k], n = int(m.n, 1, 10) || 1; if (!S || !cool('s', 350)) return; const c = Object.fromEntries(Object.entries(S[0]).map(([k, v]) => [k, v * n])); if (this.lack(me, c)) return; this.pay(me, c); let g = S[1] * n; if (this.sk(me, 18)) for (let i = 0; i < n; i++) if (Math.random() < .25) g++; this.skGrow(me, 4, 1.5 * n); this.addItem(me, m.k, g); this.broadcast({ t: 'anim', id: me.id, e: 68 }); this.sendTo(me, { t: 'x', k: 'lsm', r: m.k, n: g }); return; }
    if (a === 'lr') { const k = m.k, T = typeof k === 'string' && Object.hasOwn(TOOLS, k) && TOOLS[k]; if (!T || !DUR[k] || !this.hasTool(me, k) || !cool('r', 350)) return; const d = me.prof.dur[k] ?? DUR[k], f = 1 - d / DUR[k]; if (f < .02) return say('Вещь целая, чинить нечего'); const c = LD.repairCost(T.cost, f * this.skFix(me)); if (this.lack(me, c)) return; this.pay(me, c); me.prof.dur[k] = DUR[k]; markProf(); this.sendTools(me); this.broadcast({ t: 'anim', id: me.id, e: 68 }); if (this.xTrack) this.xTrack(me, 'repair'); this.sendTo(me, { t: 'x', k: 'lfix', r: k }); }
  };
};
