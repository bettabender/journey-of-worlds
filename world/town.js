// Свой город с жителями, обвалы без опоры, большая стройка, башни кланов, питомцы, которые растут, и шутки.
// Подключается последним, после foes.js.
module.exports = (Room, D) => {
  const { BS, int, r2, BLOCKS, ITEMS, ITEM_NAMES, readJSON, writeJSON, isVeh, markProf } = D, R = Room.prototype, hyp = Math.hypot, pick = a => a[Math.random() * a.length | 0];
  const HALL = 99, DUCK = 100, WC = 101, CACT = 102, CUSH = 103, OWN = '~story', KIND = 40, TR = 22, MIN = 6e4, HOUR = 36e5, DBG = !!process.env.DEBUG;
  const o = {}; for (const k of ['handle', 'tick', 'everySecond', 'add', 'remove', 'xMsg', 'xMayPlace', 'canEdit', 'bpub', 'saveData', 'villagerHome', 'wakeVillager', 'mobBitten', 'stepMin', 'damageMob', 'pushChat', 'populate']) o[k] = R[k];
  const cx = b => (b.x + .5) * BS, cz = b => (b.z + .5) * BS, NM = k => (ITEM_NAMES[k] || k);

  // ---------- обвалы: что осталось без опоры, падает ----------
  const SAFE_FALL = new Set([19, 57, 58, 59, 60, HALL]), CAP = 700;
  R.tGround = function (b) { if (b.o === OWN) return true; const x = cx(b), z = cz(b), y = b.y * BS, w = this.W.waterLevel(x, z); return y <= this.W.height(x, z) + .45 || (w !== null && y <= w + .5); };
  // связный кусок от блока; null — он держится (или слишком большой, чтобы трогать)
  R.tPiece = function (b0, skip) {
    const seen = new Set([skip, this.bkey(b0.x, b0.y, b0.z)]), out = [b0];
    for (let i = 0; i < out.length; i++) {
      const b = out[i]; if (this.tGround(b) || out.length > CAP) return null;
      for (const [x, y, z] of [[0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]]) { const k = this.bkey(b.x + x, b.y + y, b.z + z); if (seen.has(k)) continue; seen.add(k); const q = this.blocks.get(k); if (q) out.push(q); }
    }
    return out;
  };
  // что упадёт, если убрать b; старые постройки, которые и так висели в воздухе, не трогаем
  R.tLoose = function (b) {
    const me = this.bkey(b.x, b.y, b.z), all = [], got = new Set(); if (!this.tGround(b) && this.tPiece(b, '')) return [];
    for (const [x, y, z] of [[0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0]]) { const q = this.blocks.get(this.bkey(b.x + x, b.y + y, b.z + z)); if (!q || got.has(q)) continue; const P = this.tPiece(q, me); if (P) for (const p of P) { got.add(p); all.push(p); } }
    return all;
  };
  R.tFall = function (me, L) {
    const now = Date.now(), sum = {}, pub = []; let x = 0, z = 0;
    for (const b of L) { pub.push([b.x, b.y, b.z, b.k, b.c | 0]); x += cx(b); z += cz(b); this.elDump(me, b); for (const [r, v] of Object.entries(b.paid || {})) sum[r] = (sum[r] | 0) + v; }
    for (const b of L) this.setBlock(b.x, b.y, b.z, null);
    this.broadcast({ t: 'x', k: 'col', b: pub }); x /= L.length; z /= L.length;
    // материалы не пропадают: лежат кучками под обвалом
    if (sum.gems) { const q = L.find(b => b.paid && b.paid.gems), p = [...this.players.values()].find(v => v.uid === q.o) || me; this.setGems(p, p.gems + sum.gems); }
    let i = 0; for (const [k, n] of Object.entries(sum)) { if (k === 'gems' || !ITEMS.includes(k) || n < 1) continue; const a = i++ * 1.4, dx = r2(x + Math.cos(a) * 1.1), dz = r2(z + Math.sin(a) * 1.1), wl = this.W.waterLevel(dx, dz), d = { id: this.dropId++, x: dx, z: dz, y: r2(Math.max(this.W.ground(dx, dz), wl === null ? -99 : wl - .4)), t: now, o: me.uid, k, n }; this.drops.set(d.id, d); this.broadcast({ t: 'drop', d }); }
    const low = new Map(); for (const b of L) { const k = b.x + ',' + b.z; if (!low.has(k) || low.get(k) > b.y) low.set(k, b.y); }
    const under = m => { const y = low.get(Math.floor(m.x / BS) + ',' + Math.floor(m.z / BS)); return y !== undefined && m.y < y * BS; };
    setTimeout(() => { for (const p of this.players.values()) if (!p.game && !p.sleep && under(p)) this.hurt(p, 10, 0, 0, 'fall', 0); for (const m of [...this.mobs.values()]) if (D.HOST.has(m.kind) && under(m)) this.damageMob(m, 40, me, 0, 0); }, 450);
  };

  // ---------- свой город ----------
  const JOBS = { wood: 'лесоруб', stone: 'каменотёс', wheat: 'фермер', fish: 'рыбак', wool: 'ткач', coal: 'угольщик', iron: 'шахтёр', bread: 'пекарь', copper: 'медник', honey: 'пчеловод' }, JK = Object.keys(JOBS);
  const LV = [null,
    { cap: 2, bed: 1, light: 0, deco: 0, all: 0 },
    { cap: 4, bed: 3, light: 3, deco: 4, all: 60, cost: { wood: 40, stone: 30 } },
    { cap: 6, bed: 5, light: 6, deco: 10, all: 130, cost: { wood: 80, stone: 80, iron: 10 } },
    { cap: 8, bed: 7, light: 10, deco: 18, all: 260, cost: { wood: 120, stone: 150, iron: 25, copper: 15 } },
    { cap: 10, bed: 9, light: 16, deco: 28, all: 450, cost: { wood: 200, stone: 250, iron: 40, gold: 12 } }];
  const LIGHT = new Set([5, 6, 9, 54, 55, 65, 83]), DECO = new Set([15, 20, 21, 22, 23, 28, 45, 46, 47, 48, 49, 50, 51, 52, 56, DUCK, WC, CACT, CUSH]);
  const WANT = [['bread', 3, 6], ['fish', 4, 5], ['apple', 8, 4], ['wool', 5, 5], ['iron', 4, 6], ['coal', 8, 5], ['grilled', 3, 6], ['pumpkin', 3, 5], ['honey', 2, 6], ['carrot', 5, 4], ['berry', 8, 4], ['copper', 5, 5]];
  const TALK = { wood: 'Срубил три дерева. Они первые начали', stone: 'Камень твёрдый. Я проверял лбом', wheat: 'Пшеница растёт, а я нет', fish: 'Рыба была вот такая! Честно!', wool: 'Овца опять смеялась, пока я стриг', coal: 'Я не грязный, я загорелый', iron: 'Копал-копал и выкопал обед', bread: 'Хлеб удался! Почти не чёрный', copper: 'Блестит — значит, моё', honey: 'Пчёлы передают привет. Больно' };
  R.tHalls = function () { if (!this.halls) { this.halls = new Set(); for (const b of this.blocks.values()) if (b.k === HALL && b.o !== OWN) this.halls.add(b); } for (const b of this.halls) if (this.blocks.get(this.bkey(b.x, b.y, b.z)) !== b) this.halls.delete(b); return this.halls; };
  R.tMine = function (p) { for (const b of this.tHalls()) if (b.o === p.uid) return b; return null; };
  R.tNear = function (p, r = 6) { let g = null, gd = r; for (const b of this.tHalls()) { const d = hyp(cx(b) - p.x, cz(b) - p.z); if (d < gd && Math.abs(b.y * BS - p.y) < 6) { gd = d; g = b; } } return g; };
  R.tS = function (b) { const s = b.s || (b.s = {}); if (!s.r) Object.assign(s, { lv: 1, r: [], st: {}, t: Date.now(), g: 0, on: s.on || '' }); return s; };
  R.tStat = function (b) {
    const c = b.cnt; if (c && Date.now() - c.at < 5000) return c; const q = { at: Date.now(), bed: 0, light: 0, deco: 0, all: 0, beds: [] }, taken = new Set(); for (const p of this.players.values()) { const d = p.prof.bed && p.prof.bed[this.seed]; if (d) taken.add(this.bkey(d[0], d[1], d[2])); }
    const x0 = cx(b), z0 = cz(b); for (const v of this.blocks.values()) { if (v.o === OWN || hyp(cx(v) - x0, cz(v) - z0) > TR) continue; q.all++; if (LIGHT.has(v.k)) q.light++; else if (DECO.has(v.k)) q.deco++; else if (v.k === 16 && !taken.has(this.bkey(v.x, v.y, v.z))) { q.bed++; q.beds.push(v); } }
    return b.cnt = q;
  };
  R.tCap = s => 40 + 40 * s.lv;
  R.tWork = function (b) { // работа идёт и пока никого нет, но не больше 12 часов подряд
    const s = this.tS(b), now = Date.now(), per = 4 * MIN / (1 + .15 * (s.lv - 1)), dt = Math.min(12 * HOUR, now - s.t); let n = Math.floor(dt / per); if (n < 1) return; s.t = now - (dt - n * per); const cap = this.tCap(s); let sum = Object.values(s.st).reduce((a, v) => a + v, 0);
    if (s.r.length) { const fair = Math.ceil((cap - sum) / s.r.length); for (const [, j] of s.r) { const k = Math.min(j === 'iron' || j === 'copper' || j === 'honey' ? Math.ceil(n / 2) : n, fair, cap - sum); if (k > 0) { s.st[j] = (s.st[j] | 0) + k; sum += k; } } s.g = Math.min(s.lv * 4, (s.g || 0) + s.r.length * n * .012); } this.blocksDirty = true;
  };
  R.tCan = function (p, b) { if (b.o === p.uid) return true; const C = Room.clan, a = C && C.clanOf(p); if (a && a.mem[b.o]) return true; for (const q of this.blocks.values()) if (q.k === 19 && q.o === b.o && (q.fr || []).includes(p.uid)) return true; return false; };
  R.tPub = function (p, b) {
    if (!b) return null; const s = this.tS(b), c = this.tStat(b), n = LV[s.lv + 1]; this.tWork(b); if (!s.q) this.tWant(s);
    return { x: r2(cx(b)), z: r2(cz(b)), n: s.n || '', on: s.on, mine: b.o === p.uid ? 1 : 0, can: this.tCan(p, b) ? 1 : 0, near: hyp(cx(b) - p.x, cz(b) - p.z) < 9 ? 1 : 0, lv: s.lv, cap: LV[s.lv].cap, r: s.r, st: s.st, max: this.tCap(s), g: Math.floor(s.g || 0), have: [c.bed, c.light, c.deco, c.all], need: n ? [n.bed, n.light, n.deco, n.all] : null, cost: n ? n.cost : null, q: s.q.at > Date.now() ? { w: s.q.at - Date.now() } : s.q };
  };
  R.tWant = function (s) { const [k, n, g] = pick(WANT); s.q = { k, n: Math.round(n * (1 + .3 * (s.lv - 1))), g: g + s.lv, at: 0 }; };
  R.tTell = function (p) {
    const now = Date.now(), P = this.pj, C = Room.clan;
    this.sendTo(p, { t: 'x', k: 'tw', h: this.tPub(p, this.tNear(p, 9) || this.tMine(p)), p: this.tProj(p), l: this.tLand(), sc: C ? Object.entries(this.ld.sc).filter(([id]) => C.clans[id]).map(([id, v]) => [C.clans[id].n, C.clans[id].c, Math.floor(v)]).sort((a, b) => b[2] - a[2]).slice(0, 6) : [] });
  };
  R.tRes = function (b, now) { // жители: приходят, если есть свободная кровать, и живут рядом
    const s = this.tS(b), c = this.tStat(b), x0 = cx(b), z0 = cz(b); let near = 0; for (const p of this.players.values()) if (!p.game && hyp(p.x - x0, p.z - z0) < 75) near++;
    const live = new Map(); for (const m of this.mobs.values()) if (m.tw === b) live.set(m.ti, m);
    if (!near) { for (const m of live.values()) this.mobs.delete(m.id); return; }
    if (s.r.length < Math.min(LV[s.lv].cap, c.bed)) { if (!s.nx) s.nx = now + (s.r.length ? 90e3 : 20e3); else if (now > s.nx) { s.nx = 0; const used = s.r.map(q => q[0]), n = pick(D.VNAMES.filter(v => !used.includes(v))) || 'Вася', cnt = k => s.r.filter(q => q[1] === k).length, j = JK.slice(0, 3 + s.lv * 2).reduce((a, k) => cnt(k) < cnt(a) ? k : a, JK[0]); s.r.push([n, j]); this.blocksDirty = true; this.broadcast({ t: 'x', k: 'twn', n, j, x: r2(x0), z: r2(z0) }); } } else s.nx = 0;
    if (c.bed < s.r.length) { s.out = (s.out || 0) + 1; if (s.out > 60) { s.out = 0; const q = s.r.pop(); this.sys(`${q[0]} уезжает: в городе не хватает кроватей`); this.blocksDirty = true; } } else s.out = 0;
    s.r.forEach(([n, j], i) => {
      let m = live.get(i); live.delete(i); if (m && (m.name !== n || !this.mobs.has(m.id))) { this.mobs.delete(m.id); m = null; } if (m) { if (Math.random() < .012 && !m.sleep) this.broadcast({ t: 'say', m: m.id, text: TALK[j] }); return; } if (this.mobs.size > 130) return;
      for (let t = 0; t < 12; t++) { const a = Math.random() * 6.283, d = 2.5 + Math.random() * 8, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d; if (this.W.height(x, z) < .3 || !this.sFree(x, z, .5)) continue; const q = this.spawnMob(11, x, z); q.name = n; q.tw = b; q.ti = i; q.job = j; q.home = 'tw'; break; }
    }); for (const m of live.values()) this.mobs.delete(m.id);
  };
  R.villagerHome = function (m, now) {
    if (!m.tw) return o.villagerHome.call(this, m, now); const b = m.tw, X = cx(b), Z = cz(b);
    if (!this.night()) { if (m.sleep) this.wakeVillager(m); const d = hyp(X - m.x, Z - m.z); if (d > 15) m.back = 1; if (d < 6) m.back = 0; if (m.back) { m.st = 1; return [(X - m.x) / d, (Z - m.z) / d, 1.7]; } return null; }
    if (m.sleep) { if (!m.tb || this.blocks.get(this.bkey(m.tb.x, m.tb.y, m.tb.z)) !== m.tb) { this.wakeVillager(m); return null; } m.st = 7; return [0, 0, 0]; }
    const q = this.tStat(b).beds[m.ti]; if (!q) return null; if (!m.homeT) m.homeT = now; const [fx, fz] = this.bedFoot(q, q.x, q.z), bx = cx(q), bz = cz(q), ex = (fx + .5) * BS, ez = (fz + .5) * BS, d = hyp(bx - m.x, bz - m.z);
    if (d > 2 && now - m.homeT < 40000) { m.st = 1; return [(bx - m.x) / d, (bz - m.z) / d, 1.7]; }
    m.out = [m.x, m.z, m.y]; m.tb = q; const l = hyp(ex - bx, ez - bz) || 1, box = this.W.fitBed ? this.W.fitBed(q) : q.y * BS;
    m.x = bx + (ex - bx) * 1.02; m.z = bz + (ez - bz) * 1.02; m.y = (typeof box === 'number' ? box : q.y * BS) + .5; m.ry = Math.atan2((ex - bx) / l, (ez - bz) / l); m.sleep = true; m.st = 7; m.task = null; return [0, 0, 0];
  };
  R.wakeVillager = function (m) { if (!m.tw) return o.wakeVillager.call(this, m); m.sleep = false; m.st = 0; m.homeT = 0; if (m.out) { m.x = m.out[0]; m.z = m.out[1]; m.y = m.out[2]; m.out = null; } };
  R.mobBitten = function (v, z, now) { if (v.tw) { v.flee = { x: z.x, z: z.z, until: now + 5000 }; v.task = null; return; } return o.mobBitten.call(this, v, z, now); };

  // ---------- большая стройка для всех ----------
  const ball = (f, r, h, y0, m) => { for (let y = 0; y < h; y++) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const q = m(x, y, z); if (q) f(x, y0 + y, z, ...[].concat(q)); } };
  const PROJ = [
    { n: 'Маяк дружбы', need: { wood: 90, stone: 150, iron: 12, sand: 20 }, b(f) { ball(f, 4, 1, 0, (x, y, z) => hyp(x, z) < 4.4 && 2); ball(f, 3, 13, 1, (x, y, z) => { const d = hyp(x, z), R0 = 3.2 - y * .1; return d < R0 && d > R0 - 1.1 && !(z > 0 && !x && y < 2) && [10, (y / 3 | 0) % 2 ? 0 : 1]; }); ball(f, 3, 1, 14, (x, y, z) => hyp(x, z) < 3.4 && 38); ball(f, 2, 3, 15, (x, y, z) => { const c = Math.abs(x) + Math.abs(z); return Math.abs(x) === 2 && Math.abs(z) === 2 ? 0 : c < 2 ? 5 : 0; }); ball(f, 2, 1, 18, (x, y, z) => hyp(x, z) < 2.5 && [10, 0]); f(0, 19, 0, 34); } },
    { n: 'Большой гусь', need: { wool: 40, stone: 120, gold: 8, wood: 80 }, b(f) { const W = [10, 0]; ball(f, 4, 1, 0, () => 2); for (const x of [-1, 1]) for (let y = 1; y < 3; y++) f(x, y, 0, 34); ball(f, 4, 5, 3, (x, y, z) => { const q = (x / 2.7) ** 2 + ((y - 2) / 2.6) ** 2 + (z / 4.3) ** 2; return q < 1 && q > .35 && W; }); f(0, 6, -4, ...W); for (let y = 7; y < 12; y++) { f(0, y, 3, ...W); f(0, y, 2, ...W); } ball(f, 1, 3, 11, (x, y, z) => W.length && [10, 0]); for (let y = 11; y < 14; y++) for (let x = -1; x <= 1; x++) for (let z = 2; z < 5; z++) f(x, y, z, ...W); f(0, 12, 5, 34); f(0, 12, 6, 34); f(-1, 13, 5, 10, 7); f(1, 13, 5, 10, 7); ball(f, 1, 1, 14, (x, y, z) => 0); for (const [x, z] of [[-1, 2], [1, 2], [-1, 4], [1, 4], [0, 3]]) f(x, 14, z, 34); } },
    { n: 'Торт до небес', need: { wheat: 40, wool: 30, stone: 110, apple: 30, wood: 70 }, b(f) { for (const [y0, r, c] of [[0, 5, 5], [3, 4, 0], [6, 3, 2]]) ball(f, r, 3, y0, (x, y, z) => { const d = hyp(x, z); return d < r + .4 && (y === 2 ? d > r - 1.4 && [10, y0 ? c : 0] : d > r - 1.1 && [10, y ? c : 1]); }); ball(f, 5, 1, 2, (x, y, z) => hyp(x, z) < 5.4 && [10, 0]); ball(f, 4, 1, 5, (x, y, z) => hyp(x, z) < 4.4 && [10, 0]); ball(f, 3, 1, 8, (x, y, z) => hyp(x, z) < 3.4 && [10, 0]); for (const [x, z] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { f(x, 9, z, 10, 3); f(x, 10, z, 5); } } },
    { n: 'Ракета на Луну', need: { iron: 45, copper: 25, stone: 110, coal: 40 }, b(f) { ball(f, 4, 1, 0, (x, y, z) => Math.abs(x) + Math.abs(z) < 7 && 40); for (const [x, z] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) for (let y = 1; y < 5; y++) { f(x, y, z, 10, 1); if (y < 3) f(Math.sign(x) * 4, y, Math.sign(z) * 4, 10, 1); } ball(f, 2, 14, 2, (x, y, z) => { const d = hyp(x, z); return d < 2.5 && d > 1.2 && (z === 2 && !x && (y === 5 || y === 8) ? 4 : 33); }); ball(f, 2, 4, 16, (x, y, z) => hyp(x, z) < 2.6 - y * .75 && [10, 1]); f(0, 20, 0, 5); f(0, 1, 0, 5); } }];
  const plan = i => { const m = new Map(); PROJ[i % PROJ.length].b((x, y, z, k, c = 0) => { if (k || k === 0) m.set(x + ',' + y + ',' + z, [x, y, z, k, c]); }); return [...m.values()].sort((a, b) => a[1] - b[1] || hyp(a[0], a[2]) - hyp(b[0], b[2])); }, PLAN = PROJ.map((_, i) => plan(i));
  const need = P => { const k = 1 + .5 * Math.floor(P.i / PROJ.length); return Object.fromEntries(Object.entries(PROJ[P.i % PROJ.length].need).map(([r, v]) => [r, Math.round(v * k)])); };
  R.tInit = function () {
    if (this.ld) return; const f = readJSON(`land-${this.seed}.json`, null) || {}; this.ld = { p: f.p || null, done: f.done || [], tw: f.twv === 2 ? f.tw || null : null, twv: 2, sc: f.sc || {}, owe: f.owe || {} }; if (!f.tw || f.twv !== 2) this.ldD = 1; const L = this.ld, W = this.W, dirty = this.blocksDirty;
    const bl = [...this.blocks.values()].filter(b => b.o !== OWN).map(b => [cx(b), cz(b)]), flat = (x, z, r, dh) => { const h = W.height(x, z); if (h < 1 || h > 16) return false; for (let a = 0; a < 8; a++) for (const q of [r * .5, r]) { const v = W.height(x + Math.cos(a * .785) * q, z + Math.sin(a * .785) * q); if (Math.abs(v - h) > dh || v < .8) return false; } return !W.townAt(x, z, r + 8) && !this.sSite(x, z, r + 6) && !W.inField(x, z, r + 4) && hyp(x - W.portal.x, z - W.portal.z) > r + 8 && !W.lavaAt(x, z) && !bl.some(b => hyp(b[0] - x, b[1] - z) < r + 7); };
    this.tSpot = () => { for (let i = 0; i < 900; i++) { const a = i * 2.4 + this.seed % 7, d = 34 + i * .22, x = Math.cos(a) * d, z = Math.sin(a) * d; if (flat(x, z, 8, 1 + i * .003) && !L.done.some(q => hyp(q.x - x, q.z - z) < 24)) { const X = Math.floor(x / BS), Z = Math.floor(z / BS); let top = -99; for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) top = Math.max(top, W.height((X + u + .5) * BS, (Z + v + .5) * BS)); return { gx: X, gz: Z, gy: Math.floor(top / BS), x: r2((X + .5) * BS), z: r2((Z + .5) * BS) }; } } return null; };
    if (!L.p) { const s = this.tSpot(); L.p = s ? { i: 0, got: {}, by: {}, ...s } : null; }
    if (!L.tw) { L.tw = []; for (let n = 0; n < 5; n++) { const a0 = n * 1.2566 + (this.seed % 100) / 16; const old = (f.tw || [])[n] || {}; for (let i = 0; i < 400; i++) { const a = a0 + ((i % 9) - 4) * .11, d = 380 + n * 190 + i * .9, x = Math.cos(a) * d, z = Math.sin(a) * d; if (flat(x, z, 6, 1.6) && !(L.p && hyp(L.p.x - x, L.p.z - z) < 30) && !L.tw.some(q => hyp(q.x - x, q.z - z) < 60)) { L.tw.push({ x: r2(x), z: r2(z), y: r2(W.ground(x, z)), cl: old.cl || '', prot: old.prot || 0, pay: old.pay || 0, pr: 0 }); break; } } } }
    for (const q of L.done) this.tBuild(q, 1, true); if (L.p) this.tBuild(L.p, this.tFrac(L.p), true); for (const t of L.tw) { this.sClear(t.x, t.z, 5); t.y = r2(W.ground(t.x, t.z)); } this.blocksDirty = dirty;
  };
  R.tFrac = P => { const n = need(P); let a = 0, b = 0; for (const [k, v] of Object.entries(n)) { a += Math.min(v, P.got[k] | 0); b += v; } return a / b; };
  R.tBuild = function (P, f, quiet) { // ставим столько блоков, сколько уже собрали
    const L = PLAN[P.i % PROJ.length], n = Math.floor(L.length * f); if (quiet) this.sClear(P.x, P.z, 8); let put = 0;
    if (quiet) for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) for (let y = P.gy, q = 0; q < 5 && hyp(u, v) < 5.2; q++, y--) { if (this.sPut([P.gx + u, y, P.gz + v, 2, 0])) this.S.n++; if (y * BS < this.W.height((P.gx + u + .5) * BS, (P.gz + v + .5) * BS)) break; }
    for (let i = 0; i < n; i++) { const [x, y, z, k, c] = L[i], b = [P.gx + x, P.gy + 1 + y, P.gz + z, k, c]; if (this.sPut(b)) { this.S.n++; put++; if (!quiet) this.broadcast({ t: 'blk', b: this.bpub(this.blocks.get(this.bkey(b[0], b[1], b[2]))) }); } } return put;
  };
  R.tProj = function (p) { const P = this.ld && this.ld.p; if (!P) return null; const n = need(P); return { i: P.i % PROJ.length, x: P.x, z: P.z, need: n, got: P.got, f: r2(this.tFrac(P)), my: (P.by[p.uid] || [0, 0])[1], top: Object.values(P.by).sort((a, b) => b[1] - a[1]).slice(0, 5), near: hyp(p.x - P.x, p.z - P.z) < 16 ? 1 : 0, dn: this.ld.done.length }; };
  R.tGive = function (p) {
    const P = this.ld.p, dirty = this.blocksDirty; if (!P || hyp(p.x - P.x, p.z - P.z) > 16) return this.toast(p, 'Подойди к стройке'); const n = need(P), e = P.by[p.uid] || (P.by[p.uid] = [p.name, 0]); let sum = 0; const l = [];
    for (const [k, v] of Object.entries(n)) { const q = Math.min(25, v - (P.got[k] | 0), p.inv[k] | 0); if (q > 0) { this.addItem(p, k, -q); P.got[k] = (P.got[k] | 0) + q; sum += q; l.push(NM(k) + ' ×' + q); } } if (!sum) return this.toast(p, 'У тебя нет того, что нужно стройке');
    const g0 = Math.floor(e[1] / 12); e[0] = p.name; e[1] += sum; const g = Math.floor(e[1] / 12) - g0; this.curAct = ''; if (g) this.xGive(p, g); this.addXp(p, Math.min(20, sum)); this.toast(p, 'На стройку: ' + l.join(', ')); this.tBuild(P, this.tFrac(P)); this.ldD = 1;
    if (this.tFrac(P) >= 1) {
      const nm = PROJ[P.i % PROJ.length].n; this.sys(`Большая стройка закончена: ${nm}! Спасибо всем, кто помогал`); this.broadcast({ t: 'x', k: 'pjw', n: nm, x: P.x, z: P.z, y: r2((P.gy + 14) * BS) }); for (const [u, v] of Object.entries(P.by)) if (v[1] > 0) this.ld.owe[u] = (this.ld.owe[u] | 0) + (v[1] >= 40 ? 15 : 6);
      this.ld.done.push({ i: P.i % PROJ.length, x: P.x, z: P.z, gx: P.gx, gy: P.gy, gz: P.gz }); const s = this.ld.done.length < 8 ? this.tSpot() : null; this.ld.p = s ? { i: P.i + 1, got: {}, by: {}, ...s } : null; if (this.ld.p) this.tBuild(this.ld.p, 0, true), this.tSync(this.ld.p); for (const q of this.players.values()) this.tOwe(q); if (this.G) this.gEvent('x2');
    } this.blocksDirty = dirty; for (const q of this.players.values()) this.tTell(q);
  };
  R.tSync = function (P) { for (const b of this.blocks.values()) if (b.o === OWN && Math.abs(b.x - P.gx) < 6 && Math.abs(b.z - P.gz) < 6) this.broadcast({ t: 'blk', b: this.bpub(b) }); };
  R.tOwe = function (p) { const g = this.ld && this.ld.owe[p.uid]; if (!g) return; delete this.ld.owe[p.uid]; this.ldD = 1; this.curAct = ''; this.xGive(p, g); const l = this.sLoot(p, 3); this.toast(p, `Награда за большую стройку: +${g} ✦, ${l.map(([k, n]) => NM(k) + ' ×' + n).join(', ')}`); };
  R.canEdit = function (p, x, z, door) { const L = this.ld; if (L && p.y < 60) { if (L.p && hyp(x - L.p.x, z - L.p.z) < 9) return false; for (const q of L.done) if (hyp(x - q.x, z - q.z) < 9) return false; for (const t of L.tw) if (hyp(x - t.x, z - t.z) < 7) return false; } return o.canEdit.call(this, p, x, z, door); };

  // ---------- башни: за них спорят кланы ----------
  const TN = ['Северный ветер', 'Старый дуб', 'Медный звон', 'Тихий берег', 'Рыжий холм'];
  R.tLand = function () { const C = Room.clan, now = Date.now(); return this.ld ? this.ld.tw.map((t, i) => { const c = C && C.clans[t.cl]; return [t.x, t.z, t.y, i, c ? c.n : '', c ? c.c : 0, Math.max(0, Math.round((t.prot - now) / 1000)), Math.round(t.pr * 100), t.by && C && C.clans[t.by] ? C.clans[t.by].c : 0]; }) : []; };
  R.tTow = function (now) {
    const C = Room.clan, L = this.ld; if (!C || !L) return; let ch = 0;
    for (const [i, t] of L.tw.entries()) {
      if (t.cl && !C.clans[t.cl]) { t.cl = ''; ch = 1; this.ldD = 1; } const on = new Map(); for (const p of this.players.values()) { if (p.game || p.sleep || hyp(p.x - t.x, p.z - t.z) > 6.5 || Math.abs(p.y - t.y) > 6) continue; const id = C.clanId(p); if (!id) { if (now - (p.cd.twh || 0) > 40e3) { p.cd.twh = now; this.toast(p, 'Башню может занять только клан. Создай свой: Меню → Клан'); } continue; } if (!on.has(id)) on.set(id, []); on.get(id).push(p); }
      if (t.cl) { L.sc[t.cl] = (L.sc[t.cl] || 0) + 1 / 60; if (now > t.pay) { t.pay = now + HOUR; const c = C.clans[t.cl]; let left = C.cap - C.used(c); for (let q = 0; q < 2; q++) { const [k, n] = pick([['iron', 4], ['coal', 8], ['copper', 5], ['wood', 12], ['stone', 12], ['gold', 1], ['wool', 5]]); if (left >= n) { c.box[k] = (c.box[k] | 0) + n; left -= n; } } C.touch(); this.ldD = 1; } }
      const ids = [...on.keys()], att = ids.filter(k => k !== t.cl), was = t.pr;
      if (att.length === 1 && !on.has(t.cl) && now > t.prot) {
        if (t.by !== att[0]) { t.by = att[0]; t.pr = 0; if (t.cl) C.say(t.cl, `Нашу башню «${TN[i]}» захватывают!`); } t.pr += Math.min(3, on.get(att[0]).length) / (DBG && L.fast ? 3 : 24);
        if (t.pr >= 1) { const c = C.clans[t.by]; t.cl = t.by; t.by = ''; t.pr = 0; t.prot = now + 20 * MIN; t.pay = now + HOUR; this.ldD = 1; L.sc[t.cl] = (L.sc[t.cl] || 0) + 10; this.sys(`Клан «${c.n}» занимает башню «${TN[i]}»!`); this.broadcast({ t: 'x', k: 'twc', x: t.x, y: t.y, z: t.z, c: c.c }); const d = new Date(now + 3 * HOUR).toISOString().slice(0, 10); for (const p of on.get(t.cl)) { const q = p.prof.tw && p.prof.tw.d === d ? p.prof.tw : (p.prof.tw = { d, l: [] }); if (!q.l.includes(i)) { q.l.push(i); this.curAct = ''; this.xGive(p, 4); this.addXp(p, 30); markProf(); } } }
      } else if (!att.length || att.length === 1) t.pr = Math.max(0, t.pr - .05);
      if (t.pr !== was || (this.twL || (this.twL = []))[i] !== t.cl) { this.twL[i] = t.cl; ch = 1; }
    }
    if (ch) this.broadcast({ t: 'x', k: 'twl', l: this.tLand() });
  };

  // ---------- питомцы остаются с хозяином и растут ----------
  const plv = m => Math.min(10, 1 + Math.floor(Math.sqrt((m.px || 0) / 18))), GIFTS = [['seeds', 2], ['berry', 3], ['apple', 2], ['wood', 3], ['stone', 3], ['wool', 1], ['coal', 2], ['copper', 1], ['iron', 1], ['honey', 1], ['gold', 1], ['diamond', 1]];
  R.tPets = function (p) { return [...this.mobs.values()].filter(m => m.owner === p.id && m.kind < 24 && !isVeh(m.kind)); };
  R.tKeep = function (p) { if (!p.petOk) return; const l = this.tPets(p).slice(0, 8).map(m => [m.kind, m.v & 15, m.name, Math.round(m.px || 0), m.hp0 ? Math.max(.2, Math.round(m.hp / m.hp0 * 10) / 10) : 1, this.pSave(m)]), s = JSON.stringify(l); if (s !== p.petS) { p.petS = s; p.prof.pets = l; markProf(); } };
  R.tBring = function (p) { if (p.petOk || !this.players.has(p.ws)) return; p.petOk = 1; for (const [k, v, n, px, hk, pm] of (Array.isArray(p.prof.pets) ? p.prof.pets : [])) { if (!(k >= 0 && k < 24) || isVeh(k)) continue; const m = this.spawnMob(k, p.x + Math.random() * 2 - 1, p.z + Math.random() * 2 - 1); if (!m) continue; m.v = v; m.name = n; m.px = px; m.owner = p.id; this.pLoad(m, pm); m.lvl = plv(m); m.hpK = hk > 0 && hk <= 1 ? hk : 1; m.y = p.y; } };
  R.tGrow = function (m, n, p) { const was = m.lvl || plv(m); m.px = Math.min(2000, (m.px || 0) + n); m.lvl = plv(m); if (m.lvl > was) { this.broadcast({ t: 'x', k: 'pup', id: m.id, l: m.lvl }); this.toast(p, `${m.name} подрастает: уровень ${m.lvl}!`); this.addXp(p, 10); } };

  // ---------- шутки ----------
  const JOKE = ['food', 'dance', 'thief', 'quack'];
  R.tJoke = function (k = pick(JOKE)) {
    const P = [...this.players.values()].filter(p => !p.game && !p.sleep && p.y > -3), now = Date.now(); if (!P.length) return; this.broadcast({ t: 'x', k: 'jk', j: k, ms: k === 'dance' ? 20000 : k === 'quack' ? 45000 : 0 });
    if (k === 'food') for (const p of P) for (let i = 0; i < 9; i++) setTimeout(() => { if (this.drops.size > 450) return; const a = Math.random() * 6.283, d = 2 + Math.random() * 9, x = r2(p.x + Math.cos(a) * d), z = r2(p.z + Math.sin(a) * d), wl = this.W.waterLevel(x, z), q = { id: this.dropId++, x, z, y: r2(Math.max(this.W.support(x, z, p.y + 8), wl === null ? -99 : wl - .4)), t: Date.now(), o: '', k: pick(['apple', 'banana', 'cookie', 'cake', 'pancake', 'fish', 'candy', 'bread']), n: 1 }; this.drops.set(q.id, q); this.broadcast({ t: 'drop', d: q }); this.broadcast({ t: 'x', k: 'pl', x, y: q.y, z }); }, 700 + i * 900);
    if (k === 'dance') for (const m of this.mobs.values()) if (m.kind === 11 && Math.random() < .7) this.broadcast({ t: 'say', m: m.id, text: pick(['Опа! Опа!', 'Не могу остановиться!', 'Ноги сами пляшут!', 'Кто это включил?!']) });
    if (k === 'thief') { const p = pick(P); for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, x = p.x + Math.cos(a) * 11, z = p.z + Math.sin(a) * 11; if (!this.sFree(x, z, .8)) continue; const m = this.spawnMob(KIND, x, z); Object.assign(m, { v: 33, min: 1, thief: 1, tag: 1, hp: 130, hp0: 130, until: now + 80e3, nextA: 0 }); this.thief = m.id; this.sys('Гусь-воришка стащил мешок с кристаллами! Догоните его'); this.broadcast({ t: 'say', m: m.id, text: 'ГА! Теперь это моё!' }); break; } }
  };
  R.stepMin = function (m, dt, now, players) {
    if (!m.thief) return o.stepMin.call(this, m, dt, now, players); if (now > m.until) { this.sys('Гусь-воришка сбежал с мешком. Га-га-га!'); return this.fGone(m); }
    let t = null, td = 15; for (const p of players) { const d = hyp(p.x - m.x, p.z - m.z); if (d < td && !p.game) { td = d; t = p; } } m.st = 0; if (!t) return; if (now > (m.sayT || 0)) { m.sayT = now + 5000 + Math.random() * 4000; this.broadcast({ t: 'say', m: m.id, text: pick(['Га-га!', 'Не догонишь!', 'Моё!', 'Помогите, грабят! А, это же я', 'Га?']) }); }
    if (now > m.nextA || m.stuck > 6) { m.nextA = now + 900 + Math.random() * 700; m.wob = (Math.random() - .5) * (m.stuck > 6 ? 5 : 1.8); m.stuck = 0; } const a = Math.atan2(m.x - t.x, m.z - t.z) + (m.wob || 0), x = m.x, z = m.z, s = td < 5 ? 5.4 : 4; m.st = 2; m.ry = a; this.moveMob(m, Math.sin(a), Math.cos(a), s, dt); if (hyp(m.x - x, m.z - z) < s * dt * .3) m.stuck = (m.stuck | 0) + 1;
  };
  R.damageMob = function (m, dmg, by, dx, dz) {
    if (!m.thief) return o.damageMob.call(this, m, dmg, by, dx, dz); const had = this.mobs.has(m.id); o.damageMob.call(this, m, dmg, by, dx, dz); if (!had || this.mobs.has(m.id)) return;
    for (const id of m.hitters) { const p = this.byId(id); if (!p) continue; this.curAct = ''; this.xGive(p, 6); const l = this.sLoot(p, 1); this.toast(p, `Мешок отбит: +6 ✦, ${l.map(([k, n]) => NM(k) + ' ×' + n).join(', ')}`); }
  };
  R.pushChat = function (m) { o.pushChat.call(this, m); const p = m.id && this.byId(m.id); if (!p || !m.text) return; let n = 0; for (const b of this.blocks.values()) if (b.k === CACT && hyp(cx(b) - p.x, cz(b) - p.z) < 7 && n++ < 2) setTimeout(() => this.broadcast({ t: 'x', k: 'cac', x: r2(cx(b)), y: r2(b.y * BS), z: r2(cz(b)), s: m.text }), 1100 + n * 300); };

  // ---------- обёртки ----------
  R.handle = function (ws, me, m, now) {
    if (m && m.t === 'unplace') {
      const x = int(m.x, -40000, 40000), y = int(m.y, -10, 100), z = int(m.z, -40000, 40000), b = x === null || y === null || z === null ? null : this.blocks.get(this.bkey(x, y, z));
      if (b && b.o !== OWN && hyp(cx(b) - me.x, cz(b) - me.z) <= 9) {
        const say = t => { if (now - (me.cd.fl || 0) > 1200) { me.cd.fl = now; this.toast(me, t); } }, key = this.bkey(x, y, z), again = me.fl && me.fl[0] === key && now - me.fl[1] > 350 && now - me.fl[1] < 6000;
        if (b.k === HALL && b.o !== me.uid) return say('Ратушу может убрать только хозяин города');
        if (b.k === HALL && this.tS(b).r.length && !again) { if (!me.fl || me.fl[0] !== key || now - me.fl[1] > 6000) me.fl = [key, now]; return say('Здесь живёт целый город! Убери ратушу ещё раз, если уверен'); }
        const s = b.k === HALL ? this.tS(b) : null, foot = b.k === 16 || b.k === 36 || b.k === 12; let L = foot ? [] : this.tLoose(b);
        if (L.some(q => SAFE_FALL.has(q.k) || q.o !== me.uid && !this.canEdit(me, cx(q), cz(q)))) L = [];
        if (L.length > 14 && !again) { if (!me.fl || me.fl[0] !== key || now - me.fl[1] > 6000) me.fl = [key, now]; this.sendTo(me, { t: 'x', k: 'crk', x: r2(cx(b)), y: r2(y * BS), z: r2(cz(b)), n: L.length }); return say(`Осторожно: на этом держится блоков: ${L.length}. Сломай ещё раз, и всё рухнет`); }
        const r = o.handle.call(this, ws, me, m, now); if (this.blocks.get(key) === b) return r; if (s) { me.prof.twn = { [this.seed]: { n: s.n, lv: s.lv, r: s.r, st: s.st, t: s.t, g: s.g } }; markProf(); }
        if (L.length) this.tFall(me, L.filter(q => this.blocks.get(this.bkey(q.x, q.y, q.z)) === q)); return r;
      }
    }
    return o.handle.call(this, ws, me, m, now);
  };
  R.xMayPlace = function (me, m) {
    if (m.k === HALL) { const x = (m.x + .5) * BS, z = (m.z + .5) * BS; if (this.tMine(me)) { this.toast(me, 'Ратуша у тебя уже есть — город один'); return false; } for (const b of this.tHalls()) if (hyp(cx(b) - x, cz(b) - z) < TR * 2 + 4) { this.toast(me, 'Слишком близко к другому городу'); return false; } }
    return o.xMayPlace.call(this, me, m);
  };
  { const sb = R.setBlock; R.setBlock = function (x, y, z, b) { if (b && b.k === HALL && b.o !== OWN) { if (this.curAct === 'place' && this.curMe && !b.s) { const old = this.curMe.prof.twn && this.curMe.prof.twn[this.seed]; b.s = { on: this.curMe.name, ...(old ? { n: old.n, lv: old.lv, r: old.r, st: old.st, g: old.g, t: Date.now() } : {}) }; if (old) delete this.curMe.prof.twn; } this.tHalls().add(b); } return sb.call(this, x, y, z, b); }; }
  R.bpub = function (b) { const v = o.bpub.call(this, b); if (b.k === HALL && b.o !== OWN) { const s = this.tS(b); v[6] = JSON.stringify([s.n || '', s.lv, s.on || '']); } return v; };
  R.add = function (ws, me) { me.petOk = 0; this.sInit(); this.tInit(); o.add.call(this, ws, me); me.petT = Date.now() + 2500; this.sendTo(me, { t: 'x', k: 'twl', l: this.tLand() }); this.tTell(me); setTimeout(() => { if (this.players.has(ws)) this.tOwe(me); }, 4000); };
  R.remove = function (ws) { const me = this.players.get(ws); if (me) this.tKeep(me); return o.remove.call(this, ws); };
  R.tSave = function () { if (this.ldD && this.ld) { this.ldD = 0; writeJSON(`land-${this.seed}.json`, { ...this.ld, fast: undefined }); } };
  R.everySecond = function (now) {
    o.everySecond.call(this, now); if (!this.ld || !this.players.size) return; const n = this.twN = (this.twN | 0) + 1; this.tTow(now); if (n % 60 === 0 && this.ld.tw.some(t => t.cl)) this.ldD = 1; if (n % 20 === 0) this.tSave();
    if (n % 3 === 0) for (const b of this.tHalls()) this.tRes(b, now);
    for (const p of this.players.values()) {
      if (!p.petOk && p.petT && now > p.petT && !p.game && !p.sleep) this.tBring(p); if (!p.petOk) continue; if (n % 15 === 0) this.tKeep(p);
      if (n % 60 === 0) for (const m of this.tPets(p)) this.tGrow(m, 1, p);
      if (now > (p.petG || (p.petG = now + 5 * MIN)) && !p.game) { p.petG = now + (4 + Math.random() * 2) * MIN; const l = this.tPets(p).filter(m => (m.lvl || 1) >= 2 && !m.stay); if (l.length) { const m = pick(l), [k, q] = GIFTS[Math.min(GIFTS.length - 1, Math.random() * (3 + (m.lvl || 1)) | 0)], c = q + ((m.lvl || 1) > 6 ? 1 : 0); this.curAct = ''; this.addItem(p, k, c); this.broadcast({ t: 'say', m: m.id, text: '♥' }); this.toast(p, `${m.name} находит для тебя: ${NM(k)} ×${c}`); } }
    }
    if (!this.jokeT) this.jokeT = now + 6 * MIN; if (now > this.jokeT) { this.jokeT = now + (9 + Math.random() * 7) * MIN; if (!this.mega && !this.raid) this.tJoke(); }
  };
  R.xMsg = function (me, m, now, busy) {
    const a = m.a, cool = (k, t) => { if (now - (me.cd[k] || 0) < t) return false; me.cd[k] = now; return true; }, no = t => this.toast(me, t);
    if (a === 'tw') { if (cool('tw', 400)) this.tTell(me); return; }
    if (a === 'pjg') { if (cool('pjg', 400) && this.ld) this.tGive(me); return; }
    if (a === 'twg' || a === 'twu' || a === 'twq' || a === 'twr') {
      if (!cool('twa', 400)) return; const b = this.tNear(me, 9); if (!b) return no('Подойди к ратуше'); if (!this.tCan(me, b)) return no('Это чужой город. Попроси хозяина принять тебя в клан или в друзья участка'); const s = this.tS(b); this.tWork(b);
      if (a === 'twg') { const g = Math.floor(s.g || 0), l = Object.entries(s.st).filter(([k, n]) => n > 0 && ITEMS.includes(k)); if (!l.length && !g) return no('Склад пуст. Жители работают — загляни позже'); this.curAct = ''; for (const [k, n] of l) this.addItem(me, k, n); s.st = {}; if (g) { s.g -= g; this.xGive(me, g); } no('Со склада: ' + [...l.map(([k, n]) => NM(k) + ' ×' + n), ...(g ? ['✦ ' + g] : [])].join(', ')); }
      if (a === 'twu') { const n = LV[s.lv + 1], c = this.tStat(b); if (!n) return; if (c.bed < n.bed || c.light < n.light || c.deco < n.deco || c.all < n.all) return no('Город ещё не готов: посмотри, чего не хватает'); for (const [k, v] of Object.entries(n.cost)) if ((me.inv[k] | 0) < v) return no(`Не хватает: ${NM(k)} (нужно ${v})`); this.curAct = ''; for (const [k, v] of Object.entries(n.cost)) this.addItem(me, k, -v); s.lv++; this.xGive(me, s.lv * 8); this.addXp(me, s.lv * 40); this.sys(`Город ${s.n ? '«' + s.n + '» ' : ''}растёт: уровень ${s.lv}!`); this.broadcast({ t: 'blk', b: this.bpub(b) }); this.broadcast({ t: 'x', k: 'twv', x: r2(cx(b)), y: r2(b.y * BS), z: r2(cz(b)), l: s.lv }); }
      if (a === 'twq') { const q = s.q; if (!q || q.at > now) return; if ((me.inv[q.k] | 0) < q.n) return no(`Не хватает: ${NM(q.k)} (нужно ${q.n})`); this.curAct = ''; this.addItem(me, q.k, -q.n); this.xGive(me, q.g); this.addXp(me, 15); no(`Жители благодарят тебя: +${q.g} ✦`); this.tWant(s); s.q.at = now + 12 * MIN; }
      if (a === 'twr') { if (b.o !== me.uid) return no('Имя городу даёт хозяин'); const n = D.censor(D.clean(m.n, 18)); if (n.length < 2 || n.includes('*')) return no('Такое название нельзя'); s.n = n; this.broadcast({ t: 'blk', b: this.bpub(b) }); }
      this.blocksDirty = true; return this.tTell(me);
    }
    if (a === 'fun') { const x = int(m.x, -40000, 40000), y = int(m.y, -10, 100), z = int(m.z, -40000, 40000); if (x === null || y === null || z === null || !cool('fun', 350)) return; const b = this.blocks.get(this.bkey(x, y, z)); if (!b || b.k < DUCK || b.k > CUSH || hyp(cx(b) - me.x, cz(b) - me.z) > 6) return; this.broadcast({ t: 'x', k: 'fun', b: b.k, x: r2(cx(b)), y: r2(b.y * BS), z: r2(cz(b)), p: me.id }); return; }
    if (DBG && a === 'tdbg') { const b = this.tNear(me, 60); if (m.joke) this.tJoke(m.joke); if (m.res && b) { this.tS(b).nx = 1; } if (m.hours && b) this.tS(b).t -= m.hours * HOUR; if (m.fast) this.ld.fast = 1; if (m.unprot) for (const t of this.ld.tw) t.prot = 0; if (m.proj) for (const [k, v] of Object.entries(need(this.ld.p))) this.addItem(me, k, v); if (m.px) for (const q of this.tPets(me)) this.tGrow(q, m.px, me); if (m.gift) { me.petG = 1; } if (m.pet !== undefined) { const q = this.spawnMob(m.pet, me.x + 1, me.z + 1); q.owner = me.id; q.name = 'Тест'; } if (m.loose) { const l = [], t0 = Date.now(); let mx = 0; for (const q of this.blocks.values()) if (q.o !== OWN) { const t = performance.now(), n = this.tLoose(q).length; mx = Math.max(mx, performance.now() - t); l.push(n); } this.sendTo(me, { t: 'x', k: 'tdl', n: l.length, none: l.filter(v => !v).length, small: l.filter(v => v && v < 15).length, big: l.filter(v => v > 14).length, max: Math.max(0, ...l), ms: Date.now() - t0, worst: r2(mx) }); } if (m.info) this.sendTo(me, { t: 'x', k: 'tdi', l: this.ld, m: [...this.mobs.values()].filter(q => q.tw || q.owner === me.id).map(q => [q.id, q.name, r2(q.x), r2(q.y), r2(q.z), q.sleep ? 1 : 0, q.lvl | 0]) }); return; }
    const r = o.xMsg.call(this, me, m, now, busy); return r;
  };
  // ласка и еда — питомец растёт
  { const h = R.handle; R.handle = function (ws, me, m, now) { const P = m && m.t === 'act' && ['pet', 'brush', 'feed', 'fetch'].includes(m.a) && (m.m || m.id) ? this.mobs.get(m.m || m.id) : null, own = P && P.owner === me.id && !isVeh(P.kind) ? P : null, f0 = own && Object.values(me.inv).reduce((a, v) => a + (v | 0), 0), r = h.call(this, ws, me, m, now); if (own && now - (own.gT || 0) > 1500) { const ate = m.a === 'feed' && Object.values(me.inv).reduce((a, v) => a + (v | 0), 0) < f0; if (ate) { own.gT = now; this.tGrow(own, 8, me); } else if (m.a !== 'feed' && now - (own.gP || 0) > 20e3) { own.gT = own.gP = now; this.tGrow(own, 3, me); } } return r; }; }
};
