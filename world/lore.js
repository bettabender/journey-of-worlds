// Сервер: лаборатория, книги рецептов, улучшение вещей, теплица и находки ночи и погоды.
module.exports = (Room, D) => {
  const { LO, LD, DUR, WEAPON, TOOLS, BS, int, clean, hasBad, markProf } = D, R = Room.prototype, hyp = Math.hypot, rnd = Math.random;
  const o = {}; for (const k of ['add', 'xMsg', 'everySecond', 'wear', 'skMore', 'fStrike', 'hurt', 'climAt']) o[k] = R[k];
  const has = (q, k) => Object.hasOwn(q, k), book = p => { const l = p.prof.lore && typeof p.prof.lore === 'object' ? p.prof.lore : (p.prof.lore = { r: [], b: 0 }); if (!Array.isArray(l.r)) l.r = []; return l; }, ups = p => p.prof.up && typeof p.prof.up === 'object' ? p.prof.up : (p.prof.up = {});
  const knows = (p, k) => LO.FIRST.includes(k) || book(p).r.includes(k), on = (p, k) => !!(p.elx && p.elx[k] > Date.now());
  R.loSend = function (p) { this.sendTo(p, { t: 'x', k: 'lore', r: book(p).r, up: ups(p) }); };
  // улучшения вещи в руке; у почти сломанной они спят до починки
  R.loUp = (p, k) => { const u = p && p.prof.up && has(p.prof.up, k) ? p.prof.up[k] : null; return u && (p.prof.dur[k] ?? 9) > 1 ? u : null; };
  R.loPick = function (p) { const u = this.loUp(p, p.hand); return u ? (u.l | 0) * .5 + (u.r === 'rdig' ? 2 : 0) : 0; };
  R.loLearn = function (p, k) { book(p).r.push(k); markProf(); this.loSend(p); this.sendTo(p, { t: 'x', k: 'lolrn', r: k }); this.addXp(p, 25); };

  R.wear = function (p, k = p.hand, n = 1) {
    const u = p.prof.up && has(p.prof.up, k) ? p.prof.up[k] : null; if (!u || !DUR[k] || !this.hasTool(p, k)) return o.wear.call(this, p, k, n);
    const d = p.prof.dur[k] ?? DUR[k]; if (d <= 1) return; if (u.r === 'rfirm' && rnd() < .45 || rnd() < (u.l | 0) * LO.FIRM) return;
    if (d - n <= 1) { p.prof.dur[k] = 1; markProf(); this.sendTools(p); return this.toast(p, 'Улучшенная вещь почти сломана. Почини её в кузнице'); } return o.wear.call(this, p, k, n);
  };
  R.skMore = function (p, b) { let n = o.skMore.call(this, p, b); if (on(p, 'elluck') && rnd() < .5) n++; const u = this.loUp(p, p.hand); if (u && u.r === 'rluck' && rnd() < .25) n++; return n; };
  R.fStrike = function (me, m, dmg, ...a) {
    const k = me.hand, h = k && WEAPON[k] && this.hasTool(me, k), u = h && this.loUp(me, k); if (u) { dmg = Math.round(dmg * (1 + (u.l | 0) * LO.DMG + (u.r === 'rsharp' ? .12 : 0))); if (u.r === 'rlife' && me.hp > 0 && me.hp < 100 && Date.now() > (me.lifeT || 0)) { me.lifeT = Date.now() + 700; me.hp = Math.min(100, me.hp + 2); this.sendHp(me); } } else if (h && ups(me)[k] && (me.prof.dur[k] ?? 9) <= 1) dmg = Math.round(dmg * .6);
    return o.fStrike.call(this, me, m, dmg, ...a);
  };
  R.hurt = function (p, dmg, dx, dz, why, ...a) { if (p && on(p, 'elarm') && !['hunger', 'climate', 'lava'].includes(why)) dmg = Math.ceil(dmg * .6); return o.hurt.call(this, p, dmg, dx, dz, why, ...a); };
  R.climAt = function (p) { return on(p, 'elwarm') ? null : o.climAt.call(this, p); };

  // ---------- находки ночи и погоды: появляются рядом с игроками и исчезают вместе с условиями ----------
  const cond = (r, x, z) => { const w = r.wAt(x, z), ph = r.dayPh(); return LO.giftFor(r.night(), w.lvl, w.b, ph > .08 && ph < .5); };
  R.loDrop = function (k, x, z) { const id = this.loN = (this.loN | 0) + 1; this.loG.set(id, { id, k, x, z, t: Date.now() + 6 * 60e3 }); this.broadcast({ t: 'x', k: 'logn', g: [id, k, x, z] }); };
  R.loGifts = function (now) {
    for (const q of this.loG.values()) if (now > q.t || !q.dbg && cond(this, q.x, q.z) !== q.k && rnd() < .25) { this.loG.delete(q.id); this.broadcast({ t: 'x', k: 'logx', id: q.id }); }
    if (this.loG.size > 150) return;
    for (const p of this.players.values()) { if (p.y < -20 || p.y > 40 || p.game || p.sleep || rnd() > .3) continue; let n = 0; for (const q of this.loG.values()) if (hyp(q.x - p.x, q.z - p.z) < 80) n++; if (n >= 3) continue;
      const a = rnd() * 6.283, d = 14 + rnd() * 34, x = Math.round((p.x + Math.cos(a) * d) * 10) / 10, z = Math.round((p.z + Math.sin(a) * d) * 10) / 10, k = cond(this, x, z); if (!k || !this.okSpot(x, z, 0) || this.W.townAt(x, z, 4) || this.W.houseAt(x, z) || this.blockObs(x, z).some(q => x > q.x0 - .5 && x < q.x1 + .5 && z > q.z0 - .5 && z < q.z1 + .5)) continue; this.loDrop(k, x, z); }
  };
  R.add = function (ws, me) { o.add.call(this, ws, me); if (!this.loG) this.loG = new Map(); this.loSend(me); this.sendTo(me, { t: 'x', k: 'logf', g: [...this.loG.values()].map(q => [q.id, q.k, q.x, q.z]) }); };
  R.everySecond = function (t) {
    o.everySecond.call(this, t); const now = Date.now(); if (!this.loG) this.loG = new Map(); if (now > (this.loT || 0)) { this.loT = now + 4000; this.loGifts(now); }
    for (const p of this.players.values()) if (p.pl && p.air > 0 && on(p, 'eldeep')) p.air = Math.max(p.air, 50);
  };

  // ---------- теплица ----------
  const beds = b => { const s = b.s && Array.isArray(b.s.g) ? b.s : (b.s = { g: [] }); s.g = s.g.filter(q => Array.isArray(q) && LO.PLANTS.includes(q[0]) && q[1] > 0).slice(0, LO.BEDS); return s.g; };
  R.loBed = function (p, b, open) { const now = Date.now(); this.sendTo(p, { t: 'x', k: 'lobed', open: open ? 1 : 0, g: beds(b).map(q => [q[0], Math.max(0, q[1] - now)]) }); };
  const nearLab = (r, p) => r.blockObs(p.x, p.z).some(q => q.k === LO.LAB && hyp((q.x0 + q.x1) / 2 - p.x, (q.z0 + q.z1) / 2 - p.z) < 4 && Math.abs(q.bot - p.y) < 3);

  R.xMsg = function (me, m, now, busy) {
    const a = m.a; if (typeof a !== 'string' || !/^lo([burjgcphdets]|dbg)$/.test(a)) return o.xMsg.call(this, me, m, now, busy);
    const cool = (k, ms) => { if (now - (me.cd['lo' + k] || 0) < ms) return false; me.cd['lo' + k] = now; return true; }, say = t => { this.toast(me, t); }, anim = e => this.broadcast({ t: 'anim', id: me.id, e });
    if (a === 'lodbg') { if (!process.env.DEBUG) return; if (m.g) { this.loDrop(m.g, me.x + 1.5, me.z + 1); [...this.loG.values()].pop().dbg = 1; } if (m.all) { book(me).r = [...LO.HID]; this.loSend(me); } if (m.none) { me.prof.lore = null; me.prof.up = {}; this.loSend(me); } if (m.ripe) for (const b of this.blocks.values()) if (b.k === LO.GREEN) for (const q of beds(b)) q[1] = now; if (m.dur) { me.prof.dur[me.hand] = m.dur; this.sendTools(me); } return; }
    if (busy || me.sleep) return;
    if (a === 'log') { const q = this.loG.get(m.id); if (!q || me.riding || hyp(q.x - me.x, q.z - me.z) > 3.2 || !cool('g', 300)) return; this.loG.delete(q.id); const n = 1 + this.skMore(me, 3); this.broadcast({ t: 'x', k: 'logx', id: q.id, by: me.id, n }); this.addItem(me, q.k, n); this.addXp(me, 5); this.skGrow(me, 3, 3); this.xTrack(me, 'ngift'); return; }
    if (a === 'lod') { if (!((me.inv.book | 0) > 0) || !cool('d', 800)) return; this.addItem(me, 'book', -1); const L = LO.HID.filter(k => !knows(me, k)); anim(72); if (L.length) return this.loLearn(me, L[rnd() * L.length | 0]); this.addXp(me, 60); return say('Все рецепты уже известны. Зато ты стал умнее: +60 опыта'); }
    if (a === 'loe') { const k = m.r, q = typeof k === 'string' && has(LO.POT, k) && LO.POT[k]; if (!q || !((me.inv[k] | 0) > 0) || !cool('e', 900)) return; if (k === 'elheal' && me.hp >= 100) return say('Ты и так здоров'); this.addItem(me, k, -1); anim(73); if (k === 'elheal') { me.hp = Math.min(100, me.hp + 60); this.sendHp(me); } else if (k === 'elfast' || k === 'elmight') { const b = k === 'elfast' ? 'speed' : 'strong'; me.buff = me.buff || {}; me.buff[b] = Math.max(me.buff[b] || 0, now + q[2] * 1000); this.sendTo(me, { t: 'buff', k: b, s: q[2] }); } else (me.elx = me.elx || {})[k] = now + q[2] * 1000; this.sendTo(me, { t: 'x', k: 'lodrk', r: k }); return; }
    if (a === 'lot') { const t = this.W.townAt(me.x, me.z); if (!t || !cool('t', 700) || ![...this.mobs.values()].some(q => q.kind === 11 && hyp(q.x - me.x, q.z - me.z) < 6)) return; const r = LO.townRecipe(t); if (knows(me, r)) return say('Этот рецепт ты уже знаешь'); const c = { [LD.SPEC[t.bi][0][0]]: LO.ASK }; if (this.lack(me, c)) return; this.pay(me, c); return this.loLearn(me, r); }
    if (a === 'los') { const f = this.W.facilityAt(me.x, me.y, me.z); if (!f || f.k !== 'stall' || !cool('s', 700)) return; const b = book(me); if (now - (b.b || 0) < 20 * 3600e3 && b.b <= now) return say('Книга продаётся раз в день. Приходи завтра'); if (me.gems < LO.BOOK_COST) return say(`Нужно ${LO.BOOK_COST} ✦`); b.b = now; markProf(); this.setGems(me, me.gems - LO.BOOK_COST); this.addItem(me, 'book', 1); this.sendTo(me, { t: 'x', k: 'lomade', r: 'book', n: 1 }); return; }
    if (a === 'loc' || a === 'lop' || a === 'loh') {
      const x = int(m.x, -40000, 40000), y = int(m.y, -10, 100), z = int(m.z, -40000, 40000), b = x !== null && y !== null && z !== null && this.blocks.get(this.bkey(x, y, z)); if (!b || b.k !== LO.GREEN || hyp((x + .5) * BS - me.x, (z + .5) * BS - me.z) > 5) return;
      if (a === 'loc') return this.loBed(me, b, 1); if (b.o !== me.uid && !this.canEdit(me, (x + .5) * BS, (z + .5) * BS)) return say('Это чужая теплица'); if (!cool('p', 250)) return; const G = beds(b);
      if (a === 'lop') { if (typeof m.r !== 'string' || !LO.PLANTS.includes(m.r) || G.length >= LO.BEDS || !((me.inv[m.r] | 0) > 0)) return; this.addItem(me, m.r, -1); G.push([m.r, now + LO.GROW_MS * (this.sk(me, 13) ? .7 : 1)]); anim(66); this.xTrack(me, 'plant'); this.skGrow(me, 3, 2); }
      else { let n = 0; for (const q of [...G]) if (q[1] <= now) { G.splice(G.indexOf(q), 1); this.addItem(me, q[0], 3 + this.skMore(me, 3)); n++; } if (!n) return; anim(66); this.skGrow(me, 3, 3 * n); this.addXp(me, 3 * n); }
      this.blocksDirty = true; return this.loBed(me, b);
    }
    if (!nearLab(this, me)) return say('Подойди к лаборатории');
    if (a === 'lob') { const k = m.r, q = typeof k === 'string' && (has(LO.POT, k) ? LO.POT[k] : has(LO.RUNE, k) && LO.RUNE[k]); if (!q || !cool('b', 350)) return; if (!knows(me, k)) return say('Этот рецепт ещё не найден'); if (this.lack(me, q[1])) return; this.pay(me, q[1]); const n = has(LO.POT, k) ? 2 : 1; this.addItem(me, k, n); anim(68); this.skGrow(me, 4, 3); this.xTrack(me, 'brew'); this.sendTo(me, { t: 'x', k: 'lomade', r: k, n }); return; }
    const t = m.w; if (typeof t !== 'string' || !has(TOOLS, t) || !DUR[t] || !this.hasTool(me, t) || !cool('u', 350)) return; const U = ups(me), u = has(U, t) ? U[t] : { l: 0, r: '', n: '' }, done = () => { U[t] = u; markProf(); this.loSend(me); this.sendTo(me, { t: 'x', k: 'loupd', w: t }); anim(68); };
    if (a === 'lou') { const c = LO.STEP[u.l | 0]; if (!c || this.lack(me, c)) return; this.pay(me, c); u.l = (u.l | 0) + 1; this.skGrow(me, 4, 8); this.addXp(me, 15 * u.l); return done(); }
    if (a === 'lor') { const r = m.r; if (typeof r !== 'string' || !has(LO.RUNE, r) || !((me.inv[r] | 0) > 0) || u.r === r || !LO.fits(r, t, !!WEAPON[t])) return; this.addItem(me, r, -1); u.r = r; return done(); }
    if (a === 'loj') { const n = clean(m.n, LO.NAME); if (n && hasBad(n)) return say('Такое имя не подойдёт'); u.n = n; if (!n && !u.l && !u.r) { delete U[t]; markProf(); return this.loSend(me); } return done(); }
  };
};
