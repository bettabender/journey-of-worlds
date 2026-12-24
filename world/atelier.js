// Мастерская обликов: игроки шьют скины и одежду, продают их друг другу и получают долю.
// Рецепты и цены проверяет public/looks.js, он общий с браузером. Работа № 101 ходит по сети с номером −101.
const L = require('./public/looks.js');
module.exports = (Room, D) => {
  const { ACC, SKIN_PRICE, accounts, profiles, outfit, lvlOf, rooms, int, clean, hasBad, readJSON, writeJSON, markProf } = D, R = Room.prototype;
  const o = {}; for (const k of ['handle', 'add']) o[k] = R[k];
  const saved = readJSON('looks.json', {}), db = { seq: saved.seq || 100, items: saved.items || {}, demo: saved.demo || {} }, mods = new Set((readJSON('mods.json', []) || []).map(s => String(s).toLowerCase()));
  const items = new Map(); let dirty = false;
  // Готовые образцы лежат в looks.js, в базе — только их счётчики
  L.DEMO.forEach((d, i) => { const n = i + 1, s = db.demo[n] || (db.demo[n] = { s: 0, l: [] }); items.set(n, { id: n, n: d.n, r: d.r, p: d.p, on: 1, a: '', by: '', t: 0, get s() { return s.s; }, set s(v) { s.s = v; }, l: s.l, rep: [], e: 0 }); });
  for (const w of Object.values(db.items)) { const r = L.fix(w.r); if (r) { w.r = r; items.set(w.id, w); } }
  const reg = w => { if (w.r.k === 'skin') ACC[-w.id] = undefined; else ACC[-w.id] = { n: w.n, p: w.p, lv: 1, slot: L.slot(w.r) }; };
  for (const w of items.values()) reg(w);
  const plain = r => { const { p, pl, g, ...q } = r; return q; }, recipe = w => w.bad ? plain(w.r) : w.r;
  // что видят все: рецепт, имя, автор
  const def = w => ({ id: -w.id, n: w.bad ? 'Без названия' : w.n, by: w.by, p: w.p, r: recipe(w) });
  const defs = ids => ids.filter(i => i < 0).map(i => items.get(-i)).filter(Boolean).map(def);
  const card = (w, me) => ({ ...def(w), on: w.on && !w.bad ? 1 : 0, s: w.s | 0, l: w.l.length, my: w.a === me.acc ? 1 : 0, lk: w.l.includes(me.uid) ? 1 : 0, t: w.t, ...(w.a === me.acc ? { e: w.e | 0, bad: w.bad ? 1 : 0 } : {}), ...(mods.has(me.acc) ? { rep: w.rep.length, bad: w.bad ? 1 : 0 } : {}) });
  const pubUD = p => defs([p.skin | 0, ...(p.prof?.worn || [])]);
  const owned = (me, id) => (items.get(-id).r.k === 'skin' ? me.prof.skins : me.prof.acc).includes(id);
  const online = acc => { for (const r of rooms().values()) for (const p of r.players.values()) if (p.acc === acc) return [r, p]; return null; };
  // Доля автора идёт без опыта: иначе уровни можно было бы набивать покупками между своими
  const money = (room, p, n) => { p.gems = Math.max(0, p.gems + n); p.prof.gems = p.gems; markProf(); room.broadcast({ t: 'gems', id: p.id, n: p.gems }); room.broadcast({ t: 'lb', lb: room.leaderboard() }); };
  function pay(w) {
    const g = L.share(w.p); w.s = (w.s | 0) + 1; w.e = (w.e | 0) + g; dirty = true; if (!w.a) return;
    const on = online(w.a); if (on) { money(on[0], on[1], g); on[0].sendTo(on[1], { t: 'ug', a: 'sold', n: w.n, g }); return; }
    const prof = profiles[accounts[w.a]?.token]; if (!prof) return; prof.gems = (prof.gems | 0) + g; const q = prof.ugIn || (prof.ugIn = { n: 0, g: 0 }); q.n++; q.g += g; markProf();
  }
  const wear = (room, me, id) => {
    const w = items.get(-id), prof = me.prof;
    if (w.r.k === 'skin') { prof.skin = me.skin = id; room.sendTo(me, { t: 'skins', own: prof.skins, skin: id }); room.broadcast({ t: 'skin', id: me.id, s: id, ud: [def(w)] }); }
    else { prof.worn = prof.worn.includes(id) ? prof.worn.filter(k => k !== id) : outfit([...prof.worn, id], prof.acc); prof.accOn = prof.worn.at(-1) || 0; room.sendTo(me, { t: 'accs', own: prof.acc }); room.broadcast({ t: 'acc', id: me.id, a: prof.accOn, worn: prof.worn, ud: pubUD(me) }); }
    markProf();
  };
  R.add = function (ws, me) {
    // работа могла исчезнуть, пока игрока не было
    const f = me.prof; f.skins = f.skins.filter(i => i >= 0 || items.has(-i)); f.acc = f.acc.filter(i => i >= 0 || items.has(-i)); if (f.skin < 0 && !f.skins.includes(f.skin)) f.skin = 0;
    o.add.call(this, ws, me);
    if (f.ugIn) { const q = f.ugIn; delete f.ugIn; markProf(); setTimeout(() => this.sendTo(me, { t: 'ug', a: 'sold', c: q.n, g: q.g }), 4000); }
  };
  R.handle = function (ws, me, m, now) {
    if (m.t === 'ug') return this.ugMsg(me, m, now);
    if (m.t === 'sx') { const v = m.v === 'f' ? 'f' : m.v === 'm' ? 'm' : null; if (!v || now - (me.cd.sx || 0) < 400) return; me.cd.sx = now; me.prof.sx = v; markProf(); this.broadcast({ t: 'sx', id: me.id, v }); return; }
    if ((m.t === 'buyacc' && m.a < 0) || (m.t === 'buy' && m.s < 0)) return this.ugMsg(me, { a: 'buy', id: m.t === 'buy' ? m.s : m.a }, now);
    return o.handle.call(this, ws, me, m, now);
  };
  const DAYMS = 864e5, PG = 24, find = m => { const i = int(m.id, -1e9, -1); return i === null ? null : items.get(-i) || null; };
  const name = v => { const n = clean(v, 24).replace(/\s+/g, ' '); return n.length < 2 || !/[\p{L}\p{N}]/u.test(n) || /[<>]/.test(n) || hasBad(n) ? null : n; };
  R.ugMsg = function (me, m, now) {
    const cool = (k, t) => { if (now - (me.cd[k] || 0) < t) return false; me.cd[k] = now; return true; }, no = t => this.sendTo(me, { t: 'ug', a: 'no', x: t }), prof = me.prof, mod = mods.has(me.acc);
    const mine = () => [...items.values()].filter(w => w.a === me.acc);
    if (m.a === 'list') {
      if (!cool('ugl', 250)) return; const q = clean(m.q, 24).toLowerCase(), k = Object.hasOwn(L.KIND, m.k) ? m.k : '', sort = m.s, pg = int(m.pg, 0, 999) || 0;
      let l = [...items.values()].filter(w => (m.my ? w.a === me.acc : m.rep && mod ? w.rep.length || w.bad : w.on && !w.bad) && (!k || w.r.k === k) && (!q || w.n.toLowerCase().includes(q) || w.by.toLowerCase().includes(q) || m.dn && Array.isArray(m.dn) && m.dn.includes(w.id)));
      const hot = w => (w.s | 0) * 3 + w.l.length * 2 + (w.a ? 0 : -1) + Math.max(0, 6 - (now - w.t) / DAYMS);
      l.sort(m.rep ? (a, b) => b.rep.length - a.rep.length : sort === 'new' || m.my ? (a, b) => b.t - a.t || a.id - b.id : sort === 'low' ? (a, b) => a.p - b.p || a.id - b.id : sort === 'like' ? (a, b) => b.l.length - a.l.length || b.t - a.t : (a, b) => hot(b) - hot(a) || a.id - b.id);
      return this.sendTo(me, { t: 'ug', a: 'list', my: m.my ? 1 : 0, rq: int(m.rq, 0, 1e9) || 0, pg, n: l.length, pp: PG, mod: mod ? 1 : 0, free: prof.ug1 ? 0 : 1, l: l.slice(pg * PG, pg * PG + PG).map(w => card(w, me)) });
    }
    // определения всего купленного: гардероб спрашивает их, когда открывается
    if (m.a === 'own') { if (!cool('ugo', 800)) return; const l = defs([...prof.skins, ...prof.acc]); for (let i = 0; i < l.length || !i; i += 20) this.sendTo(me, { t: 'ug', a: 'own', ud: l.slice(i, i + 20) }); return; }
    if (m.a === 'sew') {
      if (!cool('ugs', 1200)) return; const r = L.fix(m.r); if (!r) return no('Не получилось сшить: проверь работу');
      const n = name(m.n); if (!n) return no('Придумай другое название: от 2 до 24 знаков');
      const old = m.id ? find(m) : null; if (m.id && (!old || old.a !== me.acc || old.s || old.bad || old.r.k !== r.k)) return no('Эту работу уже купили — сохрани как новую');
      const c = old ? Math.max(0, L.cost(r) - L.cost(old.r)) : prof.ug1 ? L.cost(r) : 0;
      const day = prof.ugD && now - prof.ugD[0] < DAYMS ? prof.ugD : [now, 0];
      if (!old && mine().length >= L.MAX) return no(`Мастерская полна: больше ${L.MAX} работ нельзя. Удали лишнюю`);
      if (!old && day[1] >= L.DAY) return no('На сегодня хватит: новые работы можно шить завтра');
      if (me.gems < c) return no(`Не хватает кристаллов: нужно ${c}`);
      if (c) money(this, me, -c); if (!old) { prof.ug1 = 1; day[1]++; prof.ugD = day; }
      const w = old || { id: ++db.seq, a: me.acc, by: me.name, p: Math.max(L.cost(r), 20), on: 0, t: now, s: 0, e: 0, l: [], rep: [] }; w.n = n; w.r = r; if (w.p < L.cost(r)) w.p = L.cost(r);
      items.set(w.id, w); db.items[w.id] = w; reg(w); dirty = true;
      const id = -w.id, own = r.k === 'skin' ? prof.skins : prof.acc; if (!own.includes(id)) own.push(id); markProf();
      const price = int(m.p, 1, L.PMAX); if (price !== null) this.ugSell(me, w, price, no);
      this.sendTo(me, r.k === 'skin' ? { t: 'skins', own } : { t: 'accs', own }); this.sendTo(me, { t: 'ug', a: 'made', w: card(w, me), ud: [def(w)] });
      // правка надетой вещи видна всем сразу
      if (r.k === 'skin' ? me.skin === id : prof.worn.includes(id)) { if (r.k === 'skin') this.broadcast({ t: 'skin', id: me.id, s: id, ud: [def(w)] }); else { prof.worn = outfit(prof.worn, prof.acc); this.broadcast({ t: 'acc', id: me.id, a: prof.accOn, worn: prof.worn, ud: pubUD(me) }); } } else if (m.w) wear(this, me, id);
      return;
    }
    const w = find(m); if (!w) return no('Этой работы больше нет'); const id = -w.id, upd = () => this.sendTo(me, { t: 'ug', a: 'upd', w: card(w, me) });
    if (m.a === 'sell') { if (w.a !== me.acc || !cool('uge', 300)) return; const p = m.p === 0 ? 0 : int(m.p, 1, L.PMAX); if (p === null) return no(`Цена: ${L.cost(w.r)}–${L.PMAX} ✦`); if (!p) { w.on = 0; dirty = true; } else if (!this.ugSell(me, w, p, no)) return; return upd(); }
    if (m.a === 'buy') {
      if (!cool('buy', 250)) return; if (owned(me, id)) return wear(this, me, id);
      if (!w.on || w.bad) return no('Автор снял эту работу с продажи'); if (me.gems < w.p) return no(`Не хватает кристаллов: нужно ${w.p}`);
      if (int(m.p, 1, L.PMAX) !== null && m.p < w.p) { upd(); return no(`Цена изменилась: теперь ${w.p} ✦`); }
      money(this, me, -w.p); (w.r.k === 'skin' ? prof.skins : prof.acc).push(id); markProf(); pay(w); wear(this, me, id); this.sendTo(me, { t: 'ug', a: 'bought', w: card(w, me), ud: [def(w)] }); return;
    }
    if (m.a === 'like') { if (w.a === me.acc || !cool('ugk', 250)) return; const i = w.l.indexOf(me.uid); if (i < 0) w.l.push(me.uid); else w.l.splice(i, 1); dirty = true; return upd(); }
    if (m.a === 'rep') {
      if (!w.a || w.a === me.acc || !cool('ugr', 3000)) return; if (lvlOf(prof.xp) < L.LV) return no(`Жаловаться можно с уровня ${L.LV}`);
      if (!w.rep.includes(me.uid)) { w.rep.push(me.uid); if (w.rep.length >= 5 && !w.ok) this.ugHide(w, 1); dirty = true; } return this.sendTo(me, { t: 'ug', a: 'ok', x: 'Жалоба принята. Спасибо!' });
    }
    if (m.a === 'mod') { if (!mod || !w.a || !cool('ugm', 300)) return; if (!m.v) { w.rep = []; w.ok = 1; } this.ugHide(w, m.v ? 1 : 0); return upd(); }
    if (m.a === 'del') {
      if (w.a !== me.acc || !cool('uge', 300)) return; if (w.s) return no('Эту работу уже купили. Её можно только снять с продажи');
      if (r2(me, id)) wear(this, me, w.r.k === 'skin' ? 0 : id); const own = w.r.k === 'skin' ? 'skins' : 'acc'; prof[own] = prof[own].filter(i => i !== id); items.delete(w.id); delete db.items[w.id]; dirty = true; markProf();
      this.sendTo(me, own === 'skins' ? { t: 'skins', own: prof.skins } : { t: 'accs', own: prof.acc }); return this.sendTo(me, { t: 'ug', a: 'gone', id });
    }
  };
  // надета ли работа; скин снимаем вручную: у него нет «снять»
  const r2 = (me, id) => { if (me.skin === id) { me.prof.skin = me.skin = 0; me.room.sendTo(me, { t: 'skins', own: me.prof.skins, skin: 0 }); me.room.broadcast({ t: 'skin', id: me.id, s: 0 }); return false; } return me.prof.worn.includes(id); };
  R.ugSell = function (me, w, p, no) {
    if (w.bad) { no('Работа скрыта по жалобам'); return false; } if (lvlOf(me.prof.xp) < L.LV) { no(`Продавать можно с уровня ${L.LV}`); return false; }
    const lo = L.cost(w.r); if (p < lo) { no(`Цена: ${lo}–${L.PMAX} ✦`); return false; } w.p = p; if (ACC[-w.id]) ACC[-w.id].p = p; if (!w.on) w.t = Date.now(); w.on = 1; dirty = true; return true;
  };
  R.ugHide = function (w, v) { w.bad = v; if (v) w.on = 0; dirty = true; for (const r of rooms().values()) for (const p of r.players.values()) { if (p.skin === -w.id) r.broadcast({ t: 'skin', id: p.id, s: p.skin, ud: [def(w)] }); if (p.prof.worn.includes(-w.id)) r.broadcast({ t: 'acc', id: p.id, a: p.prof.accOn, worn: p.prof.worn, ud: [def(w)] }); } };
  const save = () => { if (dirty) { dirty = false; writeJSON('looks.json', db); } }; setInterval(save, 10000).unref();
  return { ud: pubUD, flush: () => { if (dirty) { dirty = false; require('fs').writeFileSync(D.dataPath('looks.json'), JSON.stringify(db)); } } };
};
