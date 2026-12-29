// Поломки и тюнинг машин, электричество.
module.exports = (Room, D) => {
  const { GD, EL, COOKED, ITEMS, BLOCKS, VEH, TUNE, tuneCost, BS, ITEM_NAMES, HOST, isVeh, int, clean, hasBad, censor, r2, blockBox } = D, R = Room.prototype;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), NM = k => k === 'gems' ? 'кристаллы' : ITEM_NAMES[k] || k;

  // ---------- состояние машины ----------
  // внешний вид машины: k — набор деталей, mk — его метка, по которой браузер узнаёт, что вид сменился
  const xLook = k => Object.keys(k).length ? { k, mk: GD.mark(k) } : {};
  R.xTuLoad = (kind, t) => t && typeof t === 'object' ? { hp: cl(Number.isFinite(+t.hp) ? +t.hp : 100, 0, 100), e: cl(t.e | 0, 0, 3), t: cl(t.t | 0, 0, 2), s: cl(t.s | 0, 0, 6), n: cl(t.n | 0, 0, 7), pl: typeof t.pl === 'string' ? t.pl.slice(0, 8) : '', ...xLook(GD.clean(t.k, kind)) } : null;
  R.xTu = m => m.tu || (m.tu = { hp: 100, e: 0, t: 0, s: 0, n: 0, pl: '' });
  // Хозяин видит на карте весь свой транспорт, где бы тот ни стоял. Шлём только ему и только когда что-то сдвинулось.
  const sec0 = R.everySecond, rem0 = R.remove;
  R.everySecond = function (...a) {
    sec0.apply(this, a); const own = new Map(); for (const p of this.players.values()) if (p.uid) own.set(p.uid, []);
    for (const m of this.mobs.values()) if (m.cown && !m.loan && isVeh(m.kind)) own.get(m.cown)?.push([m.id, m.kind, Math.round(m.x), Math.round(m.z), m.tu?.pl || '']);
    for (const p of this.players.values()) { const l = own.get(p.uid) || [], k = JSON.stringify(l); if ((p.vehK || '[]') !== k) { p.vehK = k; this.sendTo(p, { t: 'x', k: 'cars', l }); } }
  };
  R.remove = function (ws, ...a) { const p = this.players.get(ws); if (p) p.vehK = ''; return rem0.call(this, ws, ...a); };
  R.xBench = function (x, z, r = 7) { for (const b of this.xbn || []) if (Math.hypot((b.x + .5) * BS - x, (b.z + .5) * BS - z) < r) return b; return null; };
  R.xPay = function (me, cost) { // отрицательное количество — возврат
    for (const [k, n] of Object.entries(cost)) if (n > 0 && (k === 'gems' ? me.gems : me.inv[k] | 0) < n) { this.toast(me, `Не хватает: ${NM(k)} (нужно ${n})`); return false; }
    this.curAct = ''; for (const [k, n] of Object.entries(cost)) if (n) k === 'gems' ? this.setGems(me, me.gems - n) : this.addItem(me, k, -n); return true;
  };
  R.xCrash = function (car, dmg, me) {
    const t = this.xTu(car), was = t.hp; if (dmg <= 0 || !was) return; t.hp = Math.max(0, r2(was - dmg)); this.blocksDirty = true;
    if (me) { if (!t.hp) this.toast(me, 'Машина сломалась и еле едет! Подойди к ней → E → «Починка и тюнинг»'); else if (was >= 35 && t.hp < 35) this.toast(me, 'Из машины идёт дым — пора чинить'); }
  };
  const o = { setBlock: R.setBlock, tick: R.tick, bpub: R.bpub };
  R.xMsg2 = function (me, m, now, busy, cool, toast) {
    const a = m.a;
    if (a === 'crash') {
      const car = this.mobs.get(me.riding), V = car && VEH[car.kind]; if (!V || !(V.fuel || V.hp) || !cool('crash', 600)) return true;
      this.xCrash(car, cl(((+m.v || 0) - 7) * 1.7, 0, 30) * (car.kind === 29 ? .5 : 1), me); return true;
    }
    if (a === 'vlook') { const car = this.mobs.get(m.id); if (car && car.tu && car.tu.k) this.sendTo(me, { t: 'x', k: 'vlook', m: car.tu.mk, l: car.tu.k }); return true; }
    if (a === 'tune') {
      const car = this.mobs.get(m.id), V = car && isVeh(car.kind) && VEH[car.kind]; if (busy || !V || !(V.fuel || V.hp) || Math.hypot(car.x - me.x, car.z - me.z) > 7 || !cool('tune', 250)) return true;
      const t = this.xTu(car), w = m.w, mine = car.cown === me.uid;
      if (w === 'patch') { if (t.hp >= 50) return toast('Дальше чинить только у верстака'), true; if (this.xPay(me, { iron: 2 })) { t.hp = Math.min(50, t.hp + 30); toast('Подлатали на месте — ехать можно'); this.xFix(car); } return true; }
      if (!this.xBench(car.x, car.z, V.boat ? 34 : V.air ? 15 : 7)) return toast('Подгони машину к верстаку'), true;
      if (w === 'fix') { const n = Math.ceil((100 - t.hp) / 20); if (!n) return toast('Машина целая'), true; if (this.xPay(me, { iron: n })) { t.hp = 100; toast('Машина как новая!'); this.xFix(car); } return true; }
      if (!mine) return toast('Тюнинг делает только хозяин машины'), true; if (!V.tune) return true;
      if (w === 'pl') { const s = censor(clean(m.v, 8)); if (hasBad(clean(m.v, 8))) return toast('Такой номер нельзя'), true; t.pl = s; this.blocksDirty = true; return true; }
      if (w === 'k') { // всё сразу из окна гаража
        const text = s => { const q = clean(s, 12); return hasBad(q) ? '' : censor(q); }, raw = m.v && typeof m.v === 'object' ? m.v : {}, k = GD.clean(raw, car.kind, text), P = Array.isArray(m.p) ? m.p : [], pick = (q, i, b) => { const v = int(P[i], 0, b); return v === null ? t[q] : v; };
        if (Array.isArray(raw.st) && raw.st.slice(0, GD.MAX_ST).some(q => Array.isArray(q) && typeof q[7] === 'string' && hasBad(clean(q[7], 12)))) return toast('Такую надпись нельзя'), true;
        const next = { ...t, e: Math.max(t.e, pick('e', 0, 3)), t: pick('t', 1, 2), s: pick('s', 2, 6), n: pick('n', 3, 7) }; delete next.k; delete next.mk; Object.assign(next, xLook(k));
        const d = {}, was = tuneCost(t); for (const [r, n] of Object.entries(tuneCost(next))) d[r] = n; for (const [r, n] of Object.entries(was)) d[r] = (d[r] || 0) - n; if (!this.xPay(me, d)) return true;
        delete t.k; delete t.mk; Object.assign(t, next); this.xFix(car); toast('Готово! Машина преобразилась'); return true;
      }
      const max = { e: 3, t: 2, s: 6, n: 7 }[w], v = int(m.v, 0, 7); if (!max || v === null || v > max || v === t[w] || (w === 'e' && v !== t.e + 1)) return true;
      const next = { ...t, [w]: v }, d = {}, was = tuneCost(t); for (const [k, n] of Object.entries(tuneCost(next))) d[k] = n; for (const [k, n] of Object.entries(was)) d[k] = (d[k] || 0) - n;
      if (!this.xPay(me, d)) return true; t[w] = v; this.xFix(car); toast({ e: 'Мотор стал мощнее!', t: 'Шины поставлены', s: v ? 'Спойлер поставлен' : 'Спойлер снят', n: v ? 'Неон светится!' : 'Неон снят' }[w]); return true;
    }
    if (a === 'el') {
      const x = int(m.x, -40000, 40000), y = int(m.y, -10, 100), z = int(m.z, -40000, 40000), b = busy || x === null || y === null || z === null ? null : this.blocks.get(this.bkey(x, y, z));
      if (!b || !EL.ALL.has(b.k) || Math.hypot((x + .5) * BS - me.x, (z + .5) * BS - me.z) > 5 || Math.abs(y * BS - me.y) > 4 || !cool('el', 200)) return true;
      const wx = (x + .5) * BS, wz = (z + .5) * BS;
      if (b.k === 62 || b.k === 63) { if (!this.canEdit(me, wx, wz, true)) return toast('Хозяин участка не разрешил тебе это трогать'), true; b.open = b.k === 63 || !b.open; if (b.k === 63) b.until = now + 1500; else this.blocksDirty = true; this.elOut = this.elOut || []; this.elOut.push(b); }
      if (b.k === 67) this.xLift(me, b, m.d === -1 ? -1 : 1);
      if (EL.OWN.has(b.k) && !this.canEdit(me, wx, wz)) return toast('Это чужой участок'), true;
      if (EL.OWN.has(b.k)) this.elUse(me, b, m, toast);
      if (b.k === 65 || b.k === 69) { if (!this.canEdit(me, wx, wz)) return toast('Это чужой участок'), true; if (b.k === 65) b.c = ((b.c | 0) + 1) & 7; else b.s = { n: ((b.s?.n | 0) + (m.d === -1 ? 14 : 1)) % 15 }; this.blocksDirty = true; this.broadcast({ t: 'blk', b: this.bpub(b) }); }
      return true;
    }
    return this.xMsg3 ? this.xMsg3(me, m, now, busy, cool, toast) : false;
  };
  R.xFix = function (car) { this.blocksDirty = true; this.broadcast({ t: 'fx', k: 'clang', x: r2(car.x), y: r2(car.y + 1), z: r2(car.z) }); };

  // ---------- электричество ----------
  // Источники (SRC) дают сигнал, провод и блок с проводкой (COND) его несут, логика (GATE) меняет, приборы (OUT) и обычные блоки (PAS) слушаются.
  // «Сильный ток» (pow) идёт только от панели, генератора и аккумулятора: без него бур, печь, катушка, зарядка и телепорт (HV) не работают.
  EL.OWN = new Set([74, 77, 79, 83, 86, 87, 88, 92, 93, 94]);
  const { SRC, OUT, GATE, COND, PAS, HV, POW, TIMES } = EL, isEl = k => EL.ALL.has(k);
  const N6 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]], N14 = [...N6]; for (const dy of [-1, 1]) for (const [x, , z] of N6.slice(0, 4)) N14.push([x, dy, z]);
  const NH = [[1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1]], COOK = { ...COOKED, fish: 'grilled' }, LOAD_MAX = 40;
  const dir = b => { const a = (b.c | 0) * Math.PI / 2; return [Math.round(Math.sin(a)), Math.round(Math.cos(a))]; }, wall = b => EL.ATT.has(b.k) && b.c >= 1 && b.c <= 4;
  R.setBlock = function (x, y, z, b) {
    const old = this.blocks.get(this.bkey(x, y, z)), el = this.xel || (this.xel = new Set()), bn = this.xbn || (this.xbn = new Set());
    if (b && b.k === 63) b.open = false;
    o.setBlock.call(this, x, y, z, b);
    if (old) { bn.delete(old); if (el.delete(old) || PAS.has(old.k)) this.elD = true; if (this.elPas) this.elPas.delete(old); }
    if (b) { if (b.k === 44) bn.add(b); if (isEl(b.k)) { el.add(b); this.elD = true; } else if (PAS.has(b.k)) this.elD = true; }
    this.elLas = true; // луч мог упереться в новый блок
  };
  const total = s => s && s.it && typeof s.it === 'object' ? Object.values(s.it).reduce((a, v) => a + v, 0) : 0;
  // что видно снаружи: число, цвет, содержимое
  R.elText = b => { const s = b.s || {}; switch (b.k) {
    case 69: return String(s.n | 0); case 74: case 79: return String(s.p ?? 1); case 83: case 92: case 86: return String(s.n | 0);
    case 77: return (s.off ? 0 : 1) + ',' + Math.ceil(s.f || 0); case 81: return String(Math.round(s.q || 0)); case 93: return String(s.n | 0);
    case 87: case 88: return JSON.stringify(s.it || {}); case 94: return JSON.stringify([s.it || {}, s.out || {}]); } return null; };
  R.bpub = function (b) { const v = o.bpub.call(this, b), t = this.elText(b); if (t !== null) v[6] = t; if (b.pw !== undefined) v[7] = b.pw; return v; };
  R.elSay = function (b) { this.broadcast({ t: 'x', k: 'elt', x: b.x, y: b.y, z: b.z, s: this.elText(b) }); };
  R.elMay = function (me, k, x, y, z) {
    if (k === 88) { if (this.W.height((x + .5) * BS, (z + .5) * BS) < y * BS - .75) return 'Бур ставят прямо на землю'; if ([...this.xel || []].filter(b => b.k === 88 && b.o === me.uid).length >= 4) return 'У тебя уже 4 бура — это максимум'; }
    if (k === 92 && [...this.xel || []].filter(b => b.k === 92 && b.o === me.uid).length >= 8) return 'У тебя уже 8 телепортов — это максимум';
    return '';
  };
  // разобрали прибор — содержимое возвращается
  R.elDump = function (me, b) { const s = b.s; if (!s || !EL.OWN.has(b.k)) return; for (const g of [s.it, s.out]) if (g) for (const [k, n] of Object.entries(g)) if (n > 0 && ITEMS.includes(k)) this.addItem(me, k, n | 0); if (b.k === 93 && s.n > 0) this.addItem(me, 'coal', s.n | 0); b.s = null; };
  R.elUse = function (me, b, m, toast) {
    const s = b.s || (b.s = {}), it = typeof m.it === 'string' && ITEMS.includes(m.it) ? m.it : '', take = g => { let n = 0; for (const [k, v] of Object.entries(g || {})) if (v > 0) { this.addItem(me, k, v); n += v; } return n; };
    this.curAct = ''; const put = (g, k, n) => { n = Math.min(n, me.inv[k] | 0); if (n < 1) return 0; this.addItem(me, k, -n); g[k] = (g[k] | 0) + n; return n; };
    if (b.k === 74 || b.k === 79) s.p = ((s.p ?? 1) + 1) % TIMES.length;
    else if (b.k === 83 || b.k === 92) s.n = ((s.n | 0) + (m.d === -1 ? 7 : 1)) & 7;
    else if (b.k === 86) s.n = 0;
    else if (b.k === 77) { if (!it) s.off = s.off ? 0 : 1; else { const T = EL.FUEL[it]; if (!T) return; if ((s.f || 0) > 1200) return toast('Бак генератора полный'); if ((me.inv[it] | 0) < 1) return toast(`Не хватает: ${NM(it)} (нужно 1)`); this.addItem(me, it, -1); s.f = (s.f || 0) + T; s.off = 0; } }
    else if (b.k === 93) { if ((s.n | 0) >= 20) return toast('Установка заряжена полностью'); const n = Math.min(5, 20 - (s.n | 0), me.inv.coal | 0); if (!n) return toast('Не хватает: уголь (нужно 1)'); this.addItem(me, 'coal', -n); s.n = (s.n | 0) + n; }
    else if (b.k === 87) { s.it = s.it || {}; if (!it) { if (!take(s.it)) return toast('Внутри пусто'); s.it = {}; } else { if (total(s) >= LOAD_MAX) return toast('Больше не влезет'); if (!s.it[it] && Object.keys(s.it).length >= 6) return toast('Больше не влезет'); put(s.it, it, Math.min(10, LOAD_MAX - total(s))); } }
    else if (b.k === 88) { if (!take(s.it)) return toast('Бур ещё ничего не накопал'); s.it = {}; }
    else if (b.k === 94) { s.it = s.it || {}; s.out = s.out || {}; if (it) { if (!COOK[it]) return; if (total(s) >= 20) return toast('Больше не влезет'); put(s.it, it, Math.min(5, 20 - total(s))); } else if (take(s.out)) s.out = {}; else if (take(s.it)) s.it = {}; else return toast('Внутри пусто'); }
    this.blocksDirty = true; this.elSay(b);
  };
  // Схема делится на группы: в каждой свои отрезки провода и устройства рядом с ними.
  R.elBuild = function () {
    this.elD = false; this.elLas = true; const cell = (x, y, z) => this.blocks.get(this.bkey(x, y, z)), at = (b, d) => { const q = cell(b.x + d[0], b.y + d[1], b.z + d[2]); return q && isEl(q.k) ? q : null; };
    // обычный блок рядом; дверь занимает две клетки
    const pasAt = (x, y, z) => { let q = cell(x, y, z); if (!q) { q = cell(x, y - 1, z); return q && (q.k === 12 || q.k === 66) ? q : null; } return PAS.has(q.k) || isEl(q.k) ? q : null; };
    const link = new Map(), thru = new Map(), join = (a, b) => { link.get(a).add(b); link.get(b).add(a); };
    for (const b of this.xel) { link.set(b, new Set()); b.net = null; b.nets = []; b.src = []; b.inps = null; }
    for (const b of this.xel) {
      for (const d of N14) { const q = at(b, d); if (q) join(b, q); }
      if (wall(b)) for (const d of NH) { const q = at(b, d); if (q && wall(q)) join(b, q); } // провод огибает угол дома
      if (SRC.has(b.k) && EL.ATT.has(b.k) && b.c) { // кнопка на стене действует и сквозь эту стену
        const w = EL.dir(b.k, b.c), T = []; for (const d of N6) { const q = pasAt(b.x + w[0] + d[0], b.y + w[1] + d[1], b.z + w[2] + d[2]); if (q && q !== b) { T.push(q); if (isEl(q.k)) join(b, q); } } thru.set(b, T); }
    }
    const seen = new Set(), groups = [], pas = new Set(), out = (q, n) => { if (PAS.has(q.k) && !pas.has(q)) { pas.add(q); q.nets = []; q.src = []; } return n; };
    for (const b0 of this.xel) {
      if (seen.has(b0)) continue; const g = { all: [], nets: [], x: 0, z: 0, r: 0, pas: [] }, st = [b0]; seen.add(b0);
      while (st.length) { const b = st.pop(); g.all.push(b); for (const q of link.get(b)) if (!seen.has(q)) { seen.add(q); st.push(q); } }
      for (const b of g.all) { g.x += b.x / g.all.length; g.z += b.z / g.all.length; }
      for (const b of g.all) { g.r = Math.max(g.r, Math.hypot(b.x - g.x, b.z - g.z)); if (!COND.has(b.k) || b.net) continue; const n = { on: false, pow: false, src: [] }, s = [b]; b.net = n; g.nets.push(n);
        while (s.length) { const w = s.pop(); for (const q of link.get(w)) { if (COND.has(q.k)) { if (!q.net) { q.net = n; s.push(q); } } else if (SRC.has(q.k)) { if (!n.src.includes(q)) n.src.push(q); } else if (OUT.has(q.k) && !q.nets.includes(n)) q.nets.push(n); }
          for (const d of N6) { const q = pasAt(w.x + d[0], w.y + d[1], w.z + d[2]); if (q && PAS.has(q.k)) { out(q); if (!q.nets.includes(n)) q.nets.push(n); } } } }
      for (const b of g.all) {
        if (SRC.has(b.k)) for (const q of [...N6.map(d => pasAt(b.x + d[0], b.y + d[1], b.z + d[2])), ...thru.get(b) || []]) if (q && (OUT.has(q.k) || PAS.has(q.k))) { out(q); if (!q.src.includes(b)) q.src.push(b); }
        if (GATE.has(b.k)) { const [fx, fz] = dir(b), near = (x, z) => { for (const y of [0, 1, -1]) { const q = at(b, [x, y, z]); if (q && (COND.has(q.k) || SRC.has(q.k) || GATE.has(q.k))) return q; } return null; };
          b.inps = b.k === 80 ? [near(fz, -fx), near(-fz, fx)] : [near(-fx, -fz)];
          let q = null; for (const y of [0, 1, -1]) { q = at(b, [fx, y, fz]); if (q) break; } if (!q) q = pasAt(b.x + fx, b.y, b.z + fz);
          if (q) { if (COND.has(q.k)) { if (q.net) q.net.src.push(b); else (g.late = g.late || []).push([q, b]); } else if (OUT.has(q.k) || PAS.has(q.k)) { out(q); q.src.push(b); } } }
      }
      for (const [q, b] of g.late || []) if (q.net) q.net.src.push(b);
      g.x = (g.x + .5) * BS; g.z = (g.z + .5) * BS; g.r = g.r * BS + 60; groups.push(g);
    }
    const off = []; for (const b of this.elPas || []) if (!pas.has(b) && b.pw !== undefined) { delete b.pw; off.push(b); }
    this.elPas = pas; for (const b of pas) { const x = (b.x + .5) * BS, z = (b.z + .5) * BS, g = groups.find(g => Math.hypot(g.x - x, g.z - z) < g.r - 50) || groups[0]; if (g) g.pas.push(b); }
    this.elG = groups; return off;
  };
  // длина луча: до первой стены, не дальше десяти клеток
  R.elBeam = function (b) { const [x, y, z] = EL.dir(b.k, b.c).map(v => -v); let n = 0; for (; n < 10; n++) { const q = this.blocks.get(this.bkey(b.x + x * (n + 1), b.y + y * (n + 1), b.z + z * (n + 1))); if (q && q.obs && !EL.ATT.has(q.k)) break; if (this.W.ground((b.x + x * (n + 1) + .5) * BS, (b.z + z * (n + 1) + .5) * BS) > (b.y + y * (n + 1) + .7) * BS) break; } return n; };
  R.elCross = function (b, p, r, h) {
    const [dx, dy, dz] = EL.dir(b.k, b.c).map(v => -v), cx = (b.x + .5) * BS, cy = (b.y + .5) * BS, cz = (b.z + .5) * BS, L = ((b.len | 0) + .5) * BS;
    if (dy) return Math.hypot(p.x - cx, p.z - cz) < r && (dy > 0 ? p.y < cy + L && p.y + h > cy - .6 : p.y + h > cy - L && p.y < cy + .6);
    const a = (p.x - cx) * dx + (p.z - cz) * dz, s = Math.abs((p.x - cx) * dz) + Math.abs((p.z - cz) * dx); return a > -.7 && a < L && s < r && p.y < cy && p.y + h > cy;
  };
  R.elDoor = function (b, on) {
    if (!!b.open === !!on) return; const L = [b], a = (b.c | 0) * Math.PI / 2, ux = Math.round(Math.cos(a)), uz = Math.round(-Math.sin(a));
    for (const s of [-1, 1]) { const q = this.blocks.get(this.bkey(b.x + ux * s, b.y, b.z + uz * s)); if (q && q.k === 12 && (q.c | 0) === (b.c | 0)) L.push(q); }
    if (!on && this.occupied(L.map(q => blockBox(q.x, q.y, q.z, 12)))) return false;
    for (const q of L) if (!!q.open !== !!on) { q.open = !!on; q.obs = on ? null : blockBox(q.x, q.y, q.z, 12, q.c); this.broadcast({ t: 'blk', b: this.bpub(q) }); } this.blocksDirty = true;
  };
  R.elStep = function (now) {
    if (!this.xel || !this.xel.size && !(this.elPas && this.elPas.size)) return; const ch = new Set(this.elOut || []); this.elOut = [];
    if (this.elD) for (const b of this.elBuild()) ch.add(b);
    const P = [...this.players.values()]; if (!P.length) return;
    if (this.elLas) { this.elLas = false; for (const b of this.xel) if (b.k === 73) b.len = this.elBeam(b); }
    const dt = Math.min(1, (now - (this.elT0 || now)) / 1000); this.elT0 = now; const say = Math.floor(now / 5000) !== this.elS5; this.elS5 = Math.floor(now / 5000);
    const night = this.night(), set = (b, v) => { if (!!b.open === !!v) return false; b.open = !!v; ch.add(b); return true; };
    const val = i => !!i && (COND.has(i.k) ? !!i.net && i.net.on : !!i.open), str = i => !!i && (COND.has(i.k) ? !!i.net && i.net.pow : !!i.open && (POW.has(i.k) || !!i.pow));
    for (const g of this.elG) {
      if (!P.some(p => Math.hypot(p.x - g.x, p.z - g.z) < g.r)) continue;
      const gates = [], M = g.all.some(b => b.k === 72 || b.k === 73) ? [...this.mobs.values()].filter(q => Math.hypot(q.x - g.x, q.z - g.z) < g.r) : [];
      for (const b of g.all) {
        const x = (b.x + .5) * BS, y = b.y * BS, z = (b.z + .5) * BS, s = b.s || (EL.OWN.has(b.k) || b.k === 81 ? b.s = {} : null);
        switch (b.k) {
          case 63: if (b.open && now > (b.until || 0)) set(b, false); break;
          case 64: if (P.some(p => Math.hypot(p.x - x, p.z - z) < 3.4 && Math.abs(p.y - y) < 3)) b.until = now + 900; set(b, now < (b.until || 0)); break;
          case 71: set(b, night); break;
          case 72: if (P.some(p => this.elOn(b, p)) || M.some(q => this.elOn(b, q))) b.until = now + 350; set(b, now < (b.until || 0)); break;
          case 73: if (P.some(p => !p.seat && this.elCross(b, p, .5, 1.7)) || M.some(q => { const B = this.bodyOf(q); return this.elCross(b, q, B.r + .1, B.h); })) b.until = now + 400; set(b, now < (b.until || 0)); break;
          case 74: { const T = TIMES[s.p ?? 1] * 1000; set(b, now % (2 * T) < T); break; }
          case 75: set(b, this.wAt(x, z).lvl >= 1); break;
          case 76: set(b, !night); break;
          case 77: { const run = !s.off && s.f > 0; if (run) { s.f = Math.max(0, s.f - dt); if (say) { this.blocksDirty = true; this.elSay(b); } if (!s.f) this.elSay(b); } set(b, run); break; }
          case 70: gates.push([b, !val(b.inps[0]), str(b.inps[0])]); break;
          case 78: { const v = val(b.inps[0]), was = b.pin; b.pin = v; gates.push([b, v && was === false ? !b.open : !!b.open, true]); break; }
          case 79: { const v = val(b.inps[0]), T = TIMES[s.p ?? 1] * 1000; b.q = b.q || []; if (v !== b.pin) { b.pin = v; b.q.push([now + T, v]); if (b.q.length > 40) b.q.shift(); } let r = !!b.open; while (b.q.length && b.q[0][0] <= now) r = b.q.shift()[1]; gates.push([b, r, str(b.inps[0]) || b.pow]); break; }
          case 80: gates.push([b, val(b.inps[0]) && val(b.inps[1]), str(b.inps[0]) || str(b.inps[1])]); break;
          case 81: { const i = b.inps[0], v = val(i) && str(i), q0 = s.q || 0; s.q = v ? Math.min(100, q0 + dt * 100 / 60) : Math.max(0, q0 - dt * 100 / 120); if (Math.round(q0 / 10) !== Math.round(s.q / 10)) { this.elSay(b); this.blocksDirty = true; } gates.push([b, v || s.q > 0, true]); break; } // минута зарядки — две минуты работы
        }
      }
      for (const [b, v, p] of gates) { b.pow = p; set(b, v); }
      for (const n of g.nets) { n.on = n.src.some(s => s.open); n.pow = n.src.some(str); }
      const signal = b => b.nets.some(n => n.on) || b.src.some(s => s.open), strong = b => b.nets.some(n => n.on && n.pow) || b.src.some(str);
      for (const b of g.pas) { const on = signal(b), v = on ? 3 : 2; if (b.pw === v) continue; if (b.k === 12 && !(b.pw === undefined && !on) && this.elDoor(b, on) === false) continue; b.pw = v; ch.add(b); }
      for (const b of g.all) {
        if (COND.has(b.k)) { if (b.k === 82) b.open = !!(b.net && b.net.on); else set(b, b.net && b.net.on); continue; }
        if (!OUT.has(b.k)) continue; const on = HV.has(b.k) ? strong(b) : signal(b);
        if (b.k === 66) { if (!on && b.open && this.occupied([blockBox(b.x, b.y, b.z, 66)])) continue; if (set(b, on)) b.obs = b.open ? null : blockBox(b.x, b.y, b.z, 66, b.c); continue; }
        const up = set(b, on) && on;
        if (up && b.k === 67) for (const p of P) if (!p.riding && !p.seat && this.elOn(b, p)) this.xLift(p, b, 0);
        if (up && b.k === 86) { b.s = b.s || {}; b.s.n = ((b.s.n | 0) + 1) % 1000; this.blocksDirty = true; this.elSay(b); }
        if (up && b.k === 87) this.elFire(b, now);
        if (up && b.k === 93) { const s = b.s || (b.s = {}); if (s.n > 0 && now > (b.hitT || 0)) { b.hitT = now + 700; s.n--; this.blocksDirty = true; this.elSay(b); this.broadcast({ t: 'fw', x: (b.x + .5) * BS, y: b.y * BS + 1, z: (b.z + .5) * BS, c: Math.floor(Math.random() * 5) }); } }
        if (on) this.elWork(b, now, dt, P);
      }
    }
    if (ch.size) this.broadcast({ t: 'x', k: 'el', l: [...ch].map(b => [b.x, b.y, b.z, PAS.has(b.k) ? b.pw || 4 : b.open ? 1 : 0]) });
  };
  // раздатчик: стрелы и снежки летят, остальное падает перед ним
  R.elFire = function (b, now) {
    const s = b.s || (b.s = {}), L = Object.keys(s.it || {}).filter(k => s.it[k] > 0); if (!L.length || now < (b.hitT || 0)) return; b.hitT = now + 350;
    const k = L[b.turn = ((b.turn | 0) + 1) % L.length], [fx, fz] = dir(b), x = (b.x + .5 + fx * .85) * BS, z = (b.z + .5 + fz * .85) * BS, y = (b.y + .55) * BS;
    if (k === 'arrow' || k === 'snow') {
      const sp = k === 'arrow' ? 26 : 17, pr = { pid: this.projId++, o: 0, x, y, z, vx: fx * sp, vy: 1.5, vz: fz * sp, t: 0, ...(k === 'arrow' ? { k, dmg: 18 } : {}) }; this.proj.push(pr);
      this.broadcast({ t: 'proj', pid: pr.pid, o: 0, ...(pr.k ? { k } : {}), x, y, z, vx: pr.vx, vy: pr.vy, vz: pr.vz });
    } else { if (this.drops.size > 500) return; const d = { id: this.dropId++, x: r2(x), y: r2(Math.max(b.y * BS + .1, this.W.ground(x, z), (this.W.waterLevel(x, z) ?? -99) - .4)), z: r2(z), t: now, o: b.o, k, n: 1 }; this.drops.set(d.id, d); this.broadcast({ t: 'drop', d }); }
    if (!--s.it[k]) delete s.it[k]; this.blocksDirty = true; this.elSay(b);
  };
  R.elWork = function (b, now, dt, P) {
    const x = (b.x + .5) * BS, y = b.y * BS, z = (b.z + .5) * BS, s = b.s || (b.s = {});
    if (b.k === 68 && now > (b.hitT || 0)) { b.hitT = now + 700; for (const p of P) if (!p.riding && !p.seat && this.elOn(b, p) && !this.safe(p.x, p.z)) this.hurt(p, 9, 0, 0, 'trap', .2); for (const q of [...this.mobs.values()]) if (HOST.has(q.kind) && this.elOn(b, q)) this.damageMob(q, 14, null, 0, 0); }
    if (b.k === 88) { s.it = s.it || {}; if (total(s) >= LOAD_MAX) return; s.t = (s.t || 0) + dt; if (s.t < 15) return; s.t = 0; const k = Math.random() < .5 && this.landOre(x, z, 3) || 'stone'; /* бур достаёт руду своего края */ s.it[k] = (s.it[k] | 0) + 1; this.blocksDirty = true; this.elSay(b); }
    if (b.k === 94) { const k = Object.keys(s.it || {}).find(q => s.it[q] > 0 && COOK[q]); if (!k) return; s.t = (s.t || 0) + dt; if (s.t < 5) return; s.t = 0; s.out = s.out || {}; if (!--s.it[k]) delete s.it[k]; s.out[COOK[k]] = (s.out[COOK[k]] | 0) + 1; this.blocksDirty = true; this.elSay(b); }
    if (b.k === 89) for (const c of this.crops.values()) if (c.g < 1 && Math.hypot(c.x - x, c.z - z) < 5.5) { const st = Math.floor(c.g * 3); c.g = Math.min(1, c.g + dt * 1.5 / (c.k === 3 ? 360 : 120)); if (Math.floor(c.g * 3) !== st || c.g >= 1) { this.blocksDirty = true; this.ptObs = null; this.broadcast({ t: 'crop', c: this.cpub(c) }); } }
    if (b.k === 90 && now > (b.hitT || 0)) { let best = null, bd = 8; for (const q of this.mobs.values()) if (HOST.has(q.kind)) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd && Math.abs(q.y - y) < 6) { bd = d; best = q; } } if (best) { b.hitT = now + 1200; this.broadcast({ t: 'x', k: 'zap', a: [r2(x), r2(y + 2), r2(z)], b: [r2(best.x), r2(best.y + .9), r2(best.z)] }); this.damageMob(best, 18, null, (best.x - x) / (bd || 1), (best.z - z) / (bd || 1)); } }
    if (b.k === 91) for (const q of this.mobs.values()) if (isVeh(q.kind) && VEH[q.kind].fuel && q.fuel < VEH[q.kind].fuel && Math.hypot(q.x - x, q.z - z) < 5 && Math.abs(q.y - y) < 3) { q.fuel = Math.min(VEH[q.kind].fuel, q.fuel + dt * 2.5); this.blocksDirty = true; }
    if (b.k === 92) for (const p of P) {
      if (!this.elOn(b, p) || p.riding || p.seat || p.sleep || this.hs.ph !== 'idle' || now < (p.tpT || 0)) continue;
      const L = [...this.xel].filter(q => q.k === 92 && q.o === b.o && (q.s?.n | 0) === (s.n | 0)).sort((a, c) => a.x - c.x || a.z - c.z || a.y - c.y); if (L.length < 2) { p.tpT = now + 4000; this.toast(p, 'Поставь второй телепорт того же цвета'); continue; }
      const t = L[(L.indexOf(b) + 1) % L.length], tx = (t.x + .5) * BS, tz = (t.z + .5) * BS, ty = Math.max(t.y * BS, this.W.ground(tx, tz)) + .15;
      p.tpT = now + 4000; for (const [ax, ay, az] of [[x, y, z], [tx, ty, tz]]) this.broadcast({ t: 'x', k: 'tport', x: r2(ax), y: r2(ay), z: r2(az) });
      Object.assign(p, { x: tx, y: ty, z: tz, mv: 0, vx: 0, vz: 0, lastMove: now }); this.sendTo(p, { t: 'tp', x: tx, y: ty, z: tz });
    }
  };
  R.elOn = (b, p) => Math.abs(p.x - (b.x + .5) * BS) < BS * .62 && Math.abs(p.z - (b.z + .5) * BS) < BS * .62 && p.y - b.y * BS > -.3 && p.y - b.y * BS < 1.45;
  // лифт: соседняя площадка в той же клетке выше или ниже. d = 0 — от сигнала: вверх, а с верхней площадки — в самый низ
  R.xLift = function (p, b, d) {
    const L = [...this.xel].filter(q => q.k === 67 && q.x === b.x && q.z === b.z && q !== b).sort((a, c) => a.y - c.y), up = L.find(q => q.y > b.y), dn = L.filter(q => q.y < b.y).pop();
    const t = d > 0 ? up : d < 0 ? dn : up || L[0]; if (!t) return d === 0 ? 0 : this.toast(p, d > 0 ? 'Выше площадки нет. Поставь вторую площадку лифта ровно над этой' : 'Ниже площадки нет');
    this.sendTo(p, { t: 'x', k: 'lift', x: b.x, y: b.y, z: b.z, to: t.y });
  };
  R.tick = function (dt) { o.tick.call(this, dt); if (this.tickN % EL_N === 0) try { this.elStep(Date.now()); } catch (e) { this.elD = true; if (Date.now() - (this.elErrT || 0) > 60000) { this.elErrT = Date.now(); console.error('elStep error:', e); } } }; // сбой в приборе не должен ронять весь мир
  const EL_N = D.EL_N;
};
