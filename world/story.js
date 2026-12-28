// Сюжет «Сердце миров»: путеводитель, осколки, испытания краёв, хранители и мешок с вещами на месте гибели.
// Прогресс (prof.story) и осколки у каждого игрока свои, испытание можно проходить вместе.
module.exports = (Room, D) => {
  const { BS, BIOMES, ACC, VEH, TOOLS, DUR, SKIN_PRICE, HOST, BIG, MAXHP, r2, wrap, int, readJSON, writeJSON, markProf, blockBox, mobBody, rng, ITEMS, ITEM_NAMES } = D;
  const R = Room.prototype, OWN = '~story', KIND = 40;
  HOST.add(KIND); BIG[KIND] = [1.2, 3.6]; MAXHP[KIND] = 900;
  const o = {}; for (const k of ['add', 'faint', 'handle', 'canEdit', 'saveData', 'everySecond', 'damageMob', 'xMsg', 'scar', 'hurt', 'tick', 'remove']) o[k] = R[k];
  const pick = l => l[Math.random() * l.length | 0], hyp = Math.hypot;

  // ---------- главы ----------
  // первая глава: чему учимся и сколько нужно (счётчики — те же, что у достижений)
  const st = (p, ...ks) => ks.reduce((s, k) => s + ((p.prof.st || {})[k] || 0), 0);
  const STEPS = [
    { n: 1, v: () => 0 }, // знакомство с Дядей Вайбом
    { n: 10, v: p => st(p, 'wood') },
    { n: 10, v: p => st(p, 'stone') },
    { n: 1, v: p => p.prof.tools.length },
    { n: 10, v: p => st(p, 'place') },
    { n: 1, v: p => st(p, 'cook') },
    { n: 2, v: p => st(p, 'kill') },
    { n: 100, v: p => st(p, 'drive', 'horse', 'fly', 'taxi') },
    { n: 1, v: () => 0 }, // вернуться к Дяде Вайбу
  ];
  // вторая глава: край, испытание, от какого расстояния искать место, какой ровный круг нужен
  const LANDS = {
    meadow: { b: 0, tr: 'clue', r: 420, flat: 9 }, autumn: { b: 1, tr: 'song', r: 480, flat: 10 }, snow: { b: 2, tr: 'climb', r: 880, flat: 11 },
    desert: { b: 3, tr: 'maze', r: 520, flat: 19 }, candy: { b: 4, tr: 'race', r: 1000, flat: 9 },
    // третья глава: дальние края
    sakura: { b: 9, tr: 'petals', r: 1250, flat: 10 }, jungle: { b: 5, tr: 'waves', r: 1250, flat: 10 }, volcano: { b: 6, tr: 'dodge', r: 1250, flat: 11 }, mushroom: { b: 7, tr: 'bounce', r: 1250, flat: 11 }, ice: { b: 8, tr: 'maze', r: 1250, flat: 18 },
    crystal: { b: 10, tr: 'lights', r: 1250, flat: 10 }, swamp: { b: 11, tr: 'wisp', r: 1250, flat: 9 }, canyon: { b: 12, tr: 'race', r: 1250, flat: 9 }, savanna: { b: 13, tr: 'quiz', r: 1250, flat: 9 }, lavender: { b: 14, tr: 'bees', r: 1250, flat: 9 },
  };
  // Алтарь стоит в середине каждого из трёх ближних островов земли: 'meadow', 'meadow~2', 'meadow~3'. Осколок у земли один: какой алтарь ни пройди, он засчитан
  const KEYS = Object.keys(LANDS), NEAR = KEYS.slice(0, 5), COPY = 3, land = id => String(id).split('~')[0], NUM = id => +(String(id).split('~')[1] || 1), SIDS = [1, 2, 3].slice(0, COPY).flatMap(n => KEYS.map(k => n > 1 ? k + '~' + n : k)), GUARD = {
    meadow: { v: 0, dm: .5, hp: .75, spd: 3.5, atk: ['charge', 'slam'], say: ['ГА-ГА-ГА!', 'Это МОЙ луг!', 'Щас ущипну!'], rage: 'Всё. Гусь в ярости.' },
    autumn: { v: 1, dm: .6, hp: .9, spd: 2, atk: ['volley', 'slam'], say: ['Тише, тише! Я дремлю', 'В моё время жёлуди были крупнее', 'Молодёжь…'], rage: 'Кто разбудил дедушку?!' },
    snow: { v: 2, dm: .7, hp: 1.1, spd: 2.7, atk: ['leap', 'volley'], say: ['Закройте дверь, дует!', 'БРРР-АААР!', 'Минус сорок — это тепло'], rage: 'Сейчас станет ХОЛОДНО!' },
    desert: { v: 3, dm: .7, hp: 1, spd: 2.5, atk: ['volley', 'slam'], say: ['Кто трогал мой рулон?!', 'Трёхслойное проклятие!', 'Я тут с прошлой эры'], rage: 'Размотали! Меня РАЗМОТАЛИ!' },
    candy: { v: 4, dm: .8, hp: 1.1, spd: 3, atk: ['charge', 'leap', 'volley'], say: ['Чистил зубы? ЗРЯ!', 'Сахар — это сила!', 'Хрум-хрум!'], rage: 'Без наркоза!' },
    sakura: { v: 9, dm: .9, hp: 1.3, spd: 3.6, atk: ['charge', 'leap', 'ring'], say: ['Мяу — это путь воина', 'Мой клинок острее когтей', 'Сначала чай, потом бой'], rage: 'Кто наступил на хвост?!' },
    jungle: { v: 5, dm: .9, hp: 1.3, spd: 3.3, atk: ['leap', 'volley', 'summon'], say: ['Где отчёт по бананам?', 'Совещание переносится на СЕЙЧАС', 'Это не укус, это обратная связь'], rage: 'Вы уволены! ВСЕ!' },
    volcano: { v: 6, dm: 1, hp: 1.4, spd: 2.4, atk: ['slam', 'volley', 'ring'], say: ['Вам с дымком?', 'Не подгорит. Шучу, подгорит', 'Угли в самый раз!'], rage: 'СОУС ОСТРЫЙ!' },
    mushroom: { v: 7, dm: .85, hp: 1.3, spd: 2.6, atk: ['leap', 'summon', 'ring'], say: ['Есть меня можно. Но один раз', 'Я не гриб, я стиль жизни', 'Вижу звуки, слышу цвета'], rage: 'Кто сказал «шампиньон»?!' },
    ice: { v: 8, dm: .9, hp: 1.3, spd: 3, atk: ['slam', 'volley', 'ring'], say: ['На колени! Хотя мне и так не видно', 'Рыбный налог уплачен?', 'Холодный приём — это к нам'], rage: 'Растаять можно, сдаться — нет!' },
    crystal: { v: 10, dm: 1, hp: 1.5, spd: 2.1, atk: ['slam', 'ring', 'volley'], say: ['Осторожно, хрупкое! Это я про вас', 'Я не толстый, я многогранный', 'Блестяще. То есть я'], rage: 'Разобью ваши сердца!' },
    swamp: { v: 11, dm: .9, hp: 1.4, spd: 3, atk: ['leap', 'slam', 'summon'], say: ['Ква. В смысле, здравствуйте', 'Поцелуй — и я принц. Проверять не будем', 'Тут не грязь, тут спа'], rage: 'КВААААА!' },
    canyon: { v: 12, dm: .95, hp: 1.35, spd: 2.8, atk: ['volley', 'charge', 'ring'], say: ['Этот каньон слишком мал для нас двоих', 'Обниматься не советую', 'Я тут закон. И немного растение'], rage: 'Полдень наступил!' },
    savanna: { v: 13, dm: 1, hp: 1.4, spd: 3.5, atk: ['charge', 'leap', 'slam'], say: ['Экзамен устный. Рычать можно', 'Грива — это восемь утра у парикмахера', 'Двойка вам по выживанию'], rage: 'Пересдача в аду!' },
    lavender: { v: 14, dm: .9, hp: 1.3, spd: 3.8, atk: ['charge', 'summon', 'ring'], say: ['Ж-ж-жалобы в письменном виде', 'Мёд — по накладной', 'Кто опылял без допуска?!'], rage: 'Налоговая прове-ж-ж-жка!' },
    final: { v: 19, dm: 1, hp: 4, spd: 2.6, atk: ['slam', 'volley', 'ring', 'leap', 'summon'], say: ['Ну вот, пришли. А я прилёг', 'Веселье вызывает морщины', 'Давайте просто посидим и помолчим'], rage: 'Хватит меня СМЕШИТЬ!' },
  };
  for (const id of SIDS) if (NUM(id) > 1) { LANDS[id] = LANDS[land(id)]; GUARD[id] = GUARD[land(id)]; }
  const prog = p => { let s = p.prof.story; if (!s || typeof s !== 'object') s = p.prof.story = { c: 1, i: 0, sh: {}, tr: {} }; if (!s.sh) s.sh = {}; if (!s.tr) s.tr = {};
    if (!s.v2) { const n = Object.keys(s.sh).length; s.v2 = 1; s.td = {}; s.g = s.c >= 4 ? { 1: 1, 2: 1, 3: 1 } : s.c === 3 ? n >= 10 ? { 1: 1, 2: 1 } : { 1: 1 } : {}; } return s; }; // кто играл до появления генералов, проходит дальше без них
  const cnt = s => Object.keys(s.sh).length;

  // ---------- места в мире ----------
  const fresh = { sites: {}, race: [] };
  R.sLoad = function () { if (!this.sF) { const f = readJSON(`story-${this.seed}.json`, null); this.sF = f && f.sites ? { ...fresh, ...f } : { sites: {}, race: [] }; } return this.sF; };
  // ворота гонки: восемь по кругу, на суше, не в городе и не в постройках игроков
  R.sGates = function (x, z, key = 'candy') {
    const far = land(key) === 'canyon', N = far ? 10 : 8, r0 = far ? 50 : 34, r1 = far ? 86 : 58, mid = far ? 66 : 44;
    const W = this.W, near = [...this.blocks.values()].filter(b => b.o !== OWN && hyp((b.x + .5) * BS - x, (b.z + .5) * BS - z) < r1 + 8), a0 = rng(this.seed + LANDS[key].b * 977 + 5)() * 6.283, out = [];
    for (let i = 0; i < N; i++) { const a = a0 + i / N * 6.283; let b = null, bv = 99;
      for (let r = r0; r <= r1; r += 3) { const gx = x + Math.cos(a) * r, gz = z + Math.sin(a) * r, h = W.height(gx, gz); if (h < .7 || W.townAt(gx, gz, 6) || near.some(q => hyp((q.x + .5) * BS - gx, (q.z + .5) * BS - gz) < 5)) continue; const v = Math.abs(r - mid) * .1 + Math.abs(h - W.height(x, z)); if (v < bv) { bv = v; b = [r2(gx), r2(gz)]; } }
      if (b) out.push(b); }
    return out;
  };
  // Острова каждой земли на карте: середина и клетки от неё к краям, ближние к площади острова первыми. Считается один раз, при поиске мест
  const REACH = 5200, CEL = 40;
  R.sPatches = function () {
    if (this.sPt) return this.sPt; const W = this.W, n = Math.ceil(REACH / CEL), N = 2 * n + 1, g = new Int8Array(N * N).fill(-1), out = this.sPt = Array.from({ length: BIOMES.length }, () => []), at = c => [((c / N | 0) - n) * CEL, (c % N - n) * CEL], side = c => [c - N, c + N, c - 1, c + 1];
    for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) { const x = (i - n) * CEL, z = (j - n) * CEL; if (hyp(x, z) < REACH) g[i * N + j] = W.biomeAt(x, z); }
    const seen = new Uint8Array(N * N), dep = new Int16Array(N * N).fill(-1);
    for (let q = 0; q < N * N; q++) { if (g[q] < 0 || seen[q]) continue;
      const b = g[q], l = [q]; seen[q] = 1; for (let h = 0; h < l.length; h++) for (const c of side(l[h])) if (g[c] === b && !seen[c]) { seen[c] = 1; l.push(c); }
      if (l.length < 60) continue; // меньше 0,1 км² — не земля, а пятно
      const w = l.filter(c => side(c).some(d => g[d] !== b)); for (const c of w) dep[c] = 1; for (let h = 0; h < w.length; h++) for (const d of side(w[h])) if (g[d] === b && dep[d] < 0) { dep[d] = dep[w[h]] + 1; w.push(d); }
      const P = l.map(at), mx = P.reduce((v, p) => v + p[0], 0) / P.length, mz = P.reduce((v, p) => v + p[1], 0) / P.length; // середина: далеко от всех краёв и близко к центру тяжести
      let c0 = P[0], bs = -1e9; l.forEach((c, i) => { const v = dep[c] * CEL - hyp(P[i][0] - mx, P[i][1] - mz) * .5; if (v > bs) { bs = v; c0 = P[i]; } });
      out[b].push({ c: c0, r: hyp(...c0), cells: P.map(p => [hyp(p[0] - c0[0], p[1] - c0[1]), ...p]).sort((u, v) => u[0] - v[0]) }); }
    for (const l of out) l.sort((a, b) => a.r - b.r); return out;
  };
  // Место для алтаря: ровная сухая поляна как можно ближе к середине острова своей земли; в каждом острове один алтарь
  R.sFind = function (id) {
    const key = land(id), L = LANDS[key], W = this.W, mine = [...this.blocks.values()].filter(b => b.o !== OWN), P = [[0, 0]], used = Object.values(this.S.sites).filter(q => q.key !== id), same = used.filter(q => land(q.key) === key);
    for (const q of [.5, 1]) for (let i = 0; i < 8; i++) P.push([Math.cos(i * .785) * L.flat * q, Math.sin(i * .785) * L.flat * q]);
    const at = (x, z, r) => {
      if (W.biomeW(x, z)[L.b] < .7) return null; let lo = 99, hi = -99; for (const [dx, dz] of P) { const h = W.height(x + dx, z + dz); if (h < lo) lo = h; if (h > hi) hi = h; } if (lo < .9 || hi > 24 || hi - lo > 4) return null;
      let dry = 0; for (let i = 0; i < 12; i++) if (W.height(x + Math.cos(i * .524) * 55, z + Math.sin(i * .524) * 55) > .5) dry++; if (dry < 7) return null; // вокруг должна быть земля: тут ещё искать жителя и его дела
      const s = (hi - lo) * 25 + r + (12 - dry) * 12; if ([[0, 0], [30, 0], [-30, 0], [0, 30], [0, -30]].some(([dx, dz]) => W.townAt(x + dx, z + dz, 12)) || this.protectedAt(x, z, 30)) return null;
      if (used.some(q => hyp(q.x - x, q.z - z) < 300) || mine.some(b => hyp((b.x + .5) * BS - x, (b.z + .5) * BS - z) < L.flat + 60)) return null;
      const cx = Math.floor(x / W.CH), cz = Math.floor(z / W.CH); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const c = W.chunk(cx + u, cz + v); if (c.mines.some(m => hyp(m.x - x, m.z - z) < L.flat + 10) || c.lava.some(m => hyp(m.x - x, m.z - z) < L.flat + m.r + 6)) return null; }
      if (W.lavaAt(x, z) || (L.tr === 'race' && this.sGates(x, z, key).length < (key === 'candy' ? 8 : 9))) return null; return s;
    };
    for (const q of this.sPatches()[L.b]) {
      if (same.some(s => q.cells.some(([, x, z]) => Math.abs(x - s.x) <= CEL && Math.abs(z - s.z) <= CEL))) continue;
      let best = null, bs = 1e9; for (const [d, X, Z] of q.cells) { if (best && d > bs) break; if (hyp(X, Z) < 320) continue;
        for (const [dx, dz] of [[0, 0], [16, 0], [-16, 0], [0, 16], [0, -16]]) { const s = at(X + dx, Z + dz, d); if (s !== null && s < bs) { bs = s; best = [r2(X + dx), r2(Z + dz)]; } } }
      if (best) return best;
    }
    return null;
  };
  // деревья, камни и кусты на месте построек убраны навсегда (в сохранение мира это не попадает)
  R.sClear = function (x, z, r) {
    const W = this.W, cx = Math.floor(x / W.CH), cz = Math.floor(z / W.CH), n = Math.ceil(r / W.CH);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const c = W.chunk(cx + i, cz + j);
      for (const t of [...c.trees, ...c.rocks, ...(c.bushes || [])]) if (hyp(t.x - x, t.z - z) < r + (t.s || 0) && !this.cleared.has(t.key)) { this.cleared.add(t.key); W.felled.add(t.key); this.S.clr.add(t.key); } }
  };
  const PAL = { // пол, кромка, столбик, украшение [блок, цвет]
    meadow: [[1, 0], [3, 0], [0, 0], [10, 2]], autumn: [[38, 0], [0, 0], [0, 0], [10, 2]], snow: [[39, 0], [11, 0], [11, 0], [10, 4]], desert: [[30, 0], [31, 0], [30, 0], [34, 0]], candy: [[10, 1], [10, 0], [10, 1], [10, 6]],
    sakura: [[38, 0], [10, 0], [38, 0], [10, 1]], jungle: [[1, 0], [2, 0], [0, 0], [10, 3]], volcano: [[2, 0], [3, 0], [2, 0], [34, 0]], mushroom: [[1, 0], [10, 0], [10, 5], [10, 0]], ice: [[39, 0], [11, 0], [11, 0], [11, 0]],
    crystal: [[39, 0], [4, 0], [39, 0], [5, 0]], swamp: [[38, 0], [0, 0], [0, 0], [35, 0]], canyon: [[29, 0], [31, 0], [31, 0], [30, 0]], savanna: [[35, 0], [30, 0], [0, 0], [35, 0]], lavender: [[1, 0], [10, 4], [38, 0], [10, 4]],
  };
  R.sBuild = function (id, x, z) {
    const key = land(id), W = this.W, L = LANDS[key], [fl, ed, col, dec] = PAL[key], ox = Math.floor(x / BS), oz = Math.floor(z / BS), B = new Map(), rnd = rng(this.seed + L.b * 977 + 5 + (NUM(id) - 1) * 131);
    const cx = g => (g + .5) * BS, H = (gx, gz) => W.height(cx(gx), cx(gz)), put = (gx, gy, gz, k, c = 0) => { B.set(this.bkey(gx, gy, gz), [gx, gy, gz, k, c]); };
    const base = (gx, gz, gy, k, c) => { for (let y = Math.floor((H(gx, gz) - .4) / BS); y < gy; y++) put(gx, y, gz, k, c); }; // опора до земли
    const top = (x0, x1, z0, z1) => { let m = -99; for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) m = Math.max(m, H(i, j)); return m; };
    const s = { key: id, land: key, x, z, L, stones: [], traps: [], gates: [], pads: [], R: L.flat + 7 };
    let ax = ox, az = oz; if (key === 'desert' || key === 'ice') { ax = ox + 6; az = oz + 17; } // у пирамиды алтарь снаружи, перед входом
    this.sClear(x, z, L.flat + 5); if (az !== oz) this.sClear(cx(ax), cx(az), 7);
    // алтарь: площадка 5×5, столбики с фонарями и тумба, над которой парит осколок
    const g = Math.floor((top(ax - 2, ax + 2, az - 2, az + 2) - .15) / BS);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const e = Math.abs(i) === 2 || Math.abs(j) === 2; put(ax + i, g, az + j, ...(e ? ed : fl)); if (e) base(ax + i, az + j, g, ...ed); }
    for (const [i, j] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { put(ax + i, g + 1, az + j, ...col); put(ax + i, g + 2, az + j, ...dec); put(ax + i, g + 3, az + j, 9); }
    for (const [i, j, c] of [[3, 0, 3], [-3, 0, 1], [0, 3, 2], [0, -3, 0]]) for (let y = g, q = 0; q < 4; q++, y--) { const gx = ax + Math.sign(i) * (3 + q), gz = az + Math.sign(j) * (3 + q), hh = H(i ? gx : ax, j ? gz : az); if ((y + 1) * BS <= hh + .1) break; put(i ? gx : ax, y, j ? gz : az, 26, c); base(i ? gx : ax, j ? gz : az, y, ...ed); }
    put(ax, g + 1, az, 39); s.ax = cx(ax); s.az = cx(az); s.ay = (g + 2) * BS;
    if (key === 'autumn') for (let i = 0; i < 5; i++) { // поющие пни вокруг алтаря
      const a = i / 5 * 6.283 - 1.57, gx = ox + Math.round(Math.cos(a) * 6.4), gz = oz + Math.round(Math.sin(a) * 6.4), y = Math.floor(H(gx, gz) / BS); base(gx, gz, y + 1, 0, 0); put(gx, y, gz, 0); s.stones.push([r2(cx(gx)), r2((y + 1) * BS), r2(cx(gz)), i]); }
    if (key === 'snow') { // ледяная лестница по спирали и колокол наверху
      const N = 17; let y = g + 1, lx = 0, lz = 0;
      for (let i = 0; i < N; i++) { const a = i * .345 + .4, gx = ox + Math.round(Math.cos(a) * 6.7), gz = oz + Math.round(Math.sin(a) * 6.7), big = i === 0 || i === 6 || i === 11;
        for (let u = 0; u <= (big ? 1 : 0); u++) for (let v = 0; v <= (big ? 1 : 0); v++) put(gx + u, y, gz + v, big ? 39 : 11); if (i % 4 === 2) put(gx, y - 1, gz, 5); lx = gx; lz = gz; y++; }
      const a = N * .345 + .55, gx = ox + Math.round(Math.cos(a) * 7.2), gz = oz + Math.round(Math.sin(a) * 7.2); for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) put(gx + u, y, gz + v, u || v ? 39 : 34);
      s.bell = [r2(cx(gx)), r2((y + 1) * BS), r2(cx(gz))]; }
    if (key === 'desert' || key === 'ice') this.sMaze(s, ox, oz, put, base, top, rnd, H);
    if (key === 'crystal') for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .52, gx = ox + Math.round(Math.cos(a) * 6.6), gz = oz + Math.round(Math.sin(a) * 6.6), y = Math.floor(H(gx, gz) / BS); base(gx, gz, y + 1, 39, 0); put(gx, y, gz, 39); s.stones.push([r2(cx(gx)), r2((y + 1) * BS), r2(cx(gz)), i]); }
    if (key === 'mushroom') for (let i = 0; i < 6; i++) { // батуты-шляпки
      const a = i / 6 * 6.283 + .52, gx = ox + Math.round(Math.cos(a) * 7.4), gz = oz + Math.round(Math.sin(a) * 7.4), y = Math.floor((top(gx, gx + 1, gz, gz + 1) - .1) / BS) + 1; for (const u of [0, 1]) for (const v of [0, 1]) { base(gx + u, gz + v, y, 10, 0); put(gx + u, y, gz + v, 8); } s.pads.push([r2((gx + 1) * BS), r2(y * BS + .45), r2((gz + 1) * BS)]); }
    if (key === 'candy' || key === 'canyon') { // круг из ворот; высоту и точное место подбираем по земле
      s.gates = this.sGates(x, z, key); for (const b of s.gates) this.sClear(b[0], b[1], 4.5);
      let l = 0, p = [s.ax, s.az]; for (const q of s.gates) { l += hyp(q[0] - p[0], q[1] - p[1]); p = q; } s.len = l; s.lim = Math.round(key === 'canyon' ? l / 5.4 + 8 : l / 4.6 + 10); }
    // ставим только то, что не заняли игроки
    s.B = [...B.values()]; for (const b of s.B) this.sPut(b); return s;
  };
  R.sPut = function (b) { const k = this.bkey(b[0], b[1], b[2]); if (this.blocks.has(k)) return false; this.setBlock(b[0], b[1], b[2], { k: b[3], c: b[4], o: OWN, paid: {}, txt: '', fr: [] }); return true; };
  // пирамида: лабиринт 7×7 ходов шириной в две клетки, в середине зал с сокровищем
  R.sMaze = function (s, ox, oz, put0, base0, top, rnd, H) {
    const ice = s.key === 'ice', put = (x, y, z, k, c) => put0(x, y, z, ice && k === 30 ? 11 : ice && k === 29 ? 39 : ice && k === 34 ? 5 : k, c), base = (x, z, y, k, c) => base0(x, z, y, ice ? 11 : k, c);
    const N = 7, T = N * 3 + 1, x0 = ox - 11, z0 = oz - 11, G = Math.floor((top(x0, x0 + T - 1, z0, z0 + T - 1) - .15) / BS), open = new Set(), id = (a, b) => a + ',' + b, room = (a, b) => a >= 2 && a <= 4 && b >= 2 && b <= 4;
    const link = (a, b, c, d) => { open.add([a, b, c, d].join()); open.add([c, d, a, b].join()); }, seen = new Set([id(3, 6)]), stack = [[3, 6]], D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (stack.length) { const [a, b] = stack[stack.length - 1], nx = D4.map(([i, j]) => [a + i, b + j]).filter(([c, d]) => c >= 0 && d >= 0 && c < N && d < N && !room(c, d) && !seen.has(id(c, d))); if (!nx.length) { stack.pop(); continue; } const [c, d] = nx[rnd() * nx.length | 0]; seen.add(id(c, d)); link(a, b, c, d); stack.push([c, d]); }
    for (let i = 0; i < 40 && open.size < 2 * 39 + 8; i++) { const a = rnd() * N | 0, b = rnd() * N | 0, [q, w] = D4[rnd() * 4 | 0], c = a + q, d = b + w; if (c >= 0 && d >= 0 && c < N && d < N && !room(a, b) && !room(c, d)) link(a, b, c, d); }
    for (let a = 2; a <= 4; a++) for (let b = 2; b <= 4; b++) for (const [i, j] of D4) if (room(a + i, b + j)) link(a, b, a + i, b + j);
    link(3, 1, 3, 2); // вход в зал — с дальней от двери стороны
    const wallAt = (i, j) => { // i, j — клетка сетки 22×22
      const mi = i % 3 === 0, mj = j % 3 === 0; if (!mi && !mj) return false; const a = i / 3 | 0, b = j / 3 | 0;
      if (i === 0 || j === 0 || i === T - 1 || j === T - 1) return !(j === T - 1 && !mi && a === 3);
      if (mi && mj) return !(room(a, b) && room(a - 1, b - 1)); return mi ? !open.has([a - 1, b, a, b].join()) : !open.has([a, b - 1, a, b].join());
    };
    for (let i = 0; i < T; i++) for (let j = 0; j < T; j++) {
      const gx = x0 + i, gz = z0 + j, e = i === 0 || j === 0 || i === T - 1 || j === T - 1, w = wallAt(i, j), hall = i > 6 && i < 15 && j > 6 && j < 15; put(gx, G, gz, hall ? 39 : 29); if (e) base(gx, gz, G, 30, 0);
      if (w) for (let y = 1; y <= 3; y++) put(gx, G + y, gz, 30); const d = Math.min(i, j, T - 1 - i, T - 1 - j);
      if (!hall) put(gx, G + 4, gz, 30); if (!ice) for (let l = 1; l <= 4; l++) if (d === l * 2 || d === l * 2 + 1 || (l === 4 && d > 8)) put(gx, G + 4 + l, gz, l === 4 ? 34 : 30);
    }
    for (let q = 0; q < 12; q++) { const y = G - q, gz = z0 + T + q; if ((y + 1) * BS <= Math.min(H(x0 + 10, gz), H(x0 + 11, gz)) + .1) break; for (const i of [10, 11]) { put(x0 + i, y, gz, 26, 2); base(x0 + i, gz, y, 30, 0); } }
    const c = g => (g + .5) * BS, fy = (G + 1) * BS; for (const i of [9, 12]) { put(x0 + i, G + 1, z0 + T, 34); put(x0 + i, G + 2, z0 + T, 9); base(x0 + i, z0 + T, G + 1, 30, 0); }
    for (const [i, j] of [[7, 7], [14, 7], [7, 14], [14, 14]]) { put(x0 + i, G + 1, z0 + j, 34); put(x0 + i, G + 2, z0 + j, 9); }
    const cells = [...seen].map(q => q.split(',').map(Number)).filter(([a, b]) => !(a === 3 && b >= 5) && !(a === 3 && b === 1)), mid = q => c(q * 3 + 1) + BS / 2;
    for (let i = 0; i < 9 && cells.length; i++) { const [a, b] = cells.splice(rnd() * cells.length | 0, 1)[0]; s.traps.push([r2(x0 * BS + mid(a)), r2(z0 * BS + mid(b)), i * 733 % 3400]); }
    for (let i = 0; i < 7 && cells.length; i++) { const [a, b] = cells.splice(rnd() * cells.length | 0, 1)[0]; put(x0 + a * 3 + 1, G + 1, z0 + b * 3 + 1, 24); put(x0 + a * 3 + 1, G + 2, z0 + b * 3 + 1, 9); }
    s.fy = fy; s.room = [r2((x0 + 11) * BS), r2((z0 + 11) * BS)]; s.R = 26;
  };
  R.sInit = function () {
    if (this.S) return; const F = this.sLoad(); this.S = { sites: {}, clr: new Set(), run: {}, n: 0, dirty: false };
    const t = Date.now(), dirty = this.blocksDirty; let save = false;
    if (F.v !== 3) { if ((F.race || []).length + (F.rally || []).length || !F.old) F.old = { ...(F.old ? { prev: F.old } : {}), race: F.race, rally: F.rally || [] }; F.sites = {}; F.race = []; F.rally = []; F.rc = {}; F.v = 3; save = true; } // мир стал шире: алтари переезжают, трассы новые, старые рекорды отложены в old
    for (const key of SIDS) { let p = F.sites[key]; if (p === 0) continue; if (!Array.isArray(p) || this.W.biomeW(p[0], p[1])[LANDS[key].b] < .5) { p = this.sFind(key); F.sites[key] = p || 0; save = true; if (!p) continue; } this.S.sites[key] = { key, x: p[0], z: p[1] }; this.S.sites[key] = this.sBuild(key, p[0], p[1]); } this.sPt = null;
    this.S.n = Object.values(this.S.sites).reduce((k, q) => k + q.B.length, 0); // в предел построек игроков не входит
    this.blocksDirty = dirty; if (save) this.sSave(); if (save) console.log(`Сюжет: места найдены за ${Date.now() - t} мс`, JSON.stringify(F.sites));
    this.sSky(); this.S.n += this.S.sky.B.length; this.blocksDirty = dirty;
    // Дядя Вайб сидит недалеко от костра
    const W = this.W, tr = this.xTree(); let best = [4.6, 0];
    out: for (const r of [4.4, 5, 5.6, 6.2]) for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283 + .9, x = Math.cos(a) * r, z = Math.sin(a) * r; if (W.inField(x, z, 1) || hyp(x - W.portal.x, z - W.portal.z) < 4 || hyp(x - tr[0], z - tr[1]) < 4 || W.obsNear(x, z).some(q => D.mobHits(x, W.ground(x, z), z, { r: .8, h: 1.6 }, q))) continue; best = [x, z]; break out; }
    this.S.npc = [r2(best[0]), r2(best[1])];
  };
  R.sAt = function (b) { return b === 'final' ? this.S.sky : this.S.sites[b]; };
  R.sSave = function () { writeJSON(`story-${this.seed}.json`, this.sF); };
  R.sSite = function (x, z, pad = 0) { for (const s of Object.values(this.S ? this.S.sites : {})) if (hyp(s.x - x, s.z - z) < s.R + pad || hyp(s.ax - x, s.az - z) < 8 + pad) return s; return null; };
  R.canEdit = function (p, x, z, door) { return this.sSite(x, z) || (this.S && p.y > this.S.sky.y - 14 && hyp(x - this.S.sky.x, z - this.S.sky.z) < 22) ? false : o.canEdit.call(this, p, x, z, door); };
  R.scar = function (i, j, l) { const G = this.W.DG; if (this.sSite(i * G, j * G, 5)) return; return o.scar.call(this, i, j, l); };
  R.saveData = function () {
    const d = o.saveData.call(this); if (!this.S) return d;
    d.blocks = d.blocks.filter(b => b[4] !== OWN); d.cleared = d.cleared.filter(k => !this.S.clr.has(k)); return d;
  };

  // ---------- что знает игрок ----------
  R.sState = function (p) {
    const s = prog(p), S = STEPS[s.i]; p.sPr = s.c === 1 && S ? Math.min(S.n, Math.floor(S.v(p))) : 0;
    this.sendTo(p, { t: 'x', k: 'st', c: s.c, i: s.i, v: p.sPr, n: S ? S.n : 0, sh: Object.keys(s.sh), tr: Object.keys(s.tr), in: s.in ? 1 : 0, hd: Object.keys(s.hd || {}), end: Object.keys(s.end || {}).map(Number), fr: s.fr ? 1 : 0, fin: s.fin ? 1 : 0, vis: (p.prof.vis || []).filter(k => k[0] === 'b').map(k => +k.slice(1)), steps: STEPS.map(q => q.n) });
  };
  R.sBags = function (p) { this.sendTo(p, { t: 'x', k: 'bags', l: (p.prof.bags || []).filter(b => b.w === this.seed).map(b => [b.x, b.y, b.z, b.t]) }); };
  const runPub = r => r ? { b: r.b, ph: r.ph, by: [...r.by], end: r.end ? r.end - Date.now() : 0, i: r.i | 0, n: r.n | 0, at: r.at || null, hint: r.hint || null, g: r.g || null, seq: r.seq ? r.seq.length : 0, pts: r.pts || null, lit: r.lit || null, q: r.q ? r.q[r.i] : null, car: r.car || null, hd: r.hd ? 1 : 0, sh: r.shield ? [r.fun | 0, r.need] : null } : null;
  R.sRun = function (b) { this.broadcast({ t: 'x', k: 'srun', b, r: runPub(this.S.run[b]) }); };
  R.add = function (ws, me) {
    this.sInit(); o.add.call(this, ws, me);
    const S = this.S; this.sendTo(me, { t: 'x', k: 'sw', now: Date.now(), npc: S.npc, sites: Object.values(S.sites).map(s => ({ key: s.key, b: s.L.b, tr: s.L.tr, x: s.x, z: s.z, ax: r2(s.ax), ay: r2(s.ay), az: r2(s.az), stones: s.stones, traps: s.traps, gates: s.gates, pads: s.pads, bell: s.bell || null, room: s.room || null, fy: s.fy || 0, lim: s.lim || 0 })), sky: { x: S.sky.x, y: S.sky.y, z: S.sky.z }, ev: this.sEvPub(), sea: this.sSeaPub(me), rec: Object.fromEntries(Object.entries(this.sF.rc || {}).map(([k, l]) => [k, l.slice(0, 5)])), runs: Object.keys(S.run).map(b => runPub(S.run[b])) });
    this.sState(me); this.sBags(me); this.sGift(me); if (prog(me).fin) this.sendTo(me, { t: 'x', k: 'sfin', car: (me.inv.carrot | 0) > 0 ? 1 : 0 });
  };

  // ---------- первая глава ----------
  R.sStep = function (p, quiet) {
    const s = prog(p); let n = 0;
    while (s.c === 1 && s.i > 0 && s.i < STEPS.length - 1 && STEPS[s.i].v(p) >= STEPS[s.i].n) { s.i++; n++; this.xGive(p, 2); }
    if (n) { markProf(); this.sState(p); this.sendTo(p, { t: 'x', k: 'sstep', i: s.i, n, many: n > 2 || quiet ? 1 : 0 }); }
    return n;
  };
  R.sTalk = function (p) {
    const s = prog(p); let k = 'chat'; if (s.fin) return this.sendTo(p, { t: 'x', k: 'sfin', car: (p.inv.carrot | 0) > 0 ? 1 : 0 });
    if (s.c === 1 && s.i === 0) { s.i = 1; k = 'hi'; markProf(); this.addXp(p, 15); }
    else if (s.c === 1 && s.i === STEPS.length - 1) {
      s.c = 2; s.i = 0; k = 'go'; markProf(); this.xGive(p, 10); this.addXp(p, 60); this.addItem(p, 'bread', 3); this.addItem(p, 'apple', 5);
      if (!p.prof.tools.includes('compass')) { p.prof.tools.push('compass'); this.sendTools(p); }
    }
    if (k === 'chat' && s.c >= 4) k = s.c === 4 ? 'sky' : 'after';
    this.sState(p); this.sendTo(p, { t: 'x', k: 'stalk', d: k }); if (s.c === 1) this.sStep(p, 1);
  };

  // ---------- испытания ----------
  const DIRS = ['север', 'северо-восток', 'восток', 'юго-восток', 'юг', 'юго-запад', 'запад', 'северо-запад'], dirOf = (dx, dz) => (Math.round(Math.atan2(dx, -dz) / .7854) + 8) % 8;
  const people = (room, r) => [...r.by].map(id => room.byId(id)).filter(Boolean);
  R.sNear = function (s, d) { return [...this.players.values()].filter(p => hyp(p.x - s.ax, p.z - s.az) < d || (s.room && hyp(p.x - s.room[0], p.z - s.room[1]) < 18)); };
  R.sSay = function (r, m) { for (const p of people(this, r)) this.sendTo(p, { t: 'x', ...m }); };
  R.sLeave = function (p, but) { for (const b in this.S.run) { const r = this.S.run[b]; if (b === but || !r.by.delete(p.id)) continue; if (!r.by.size) this.sEnd(b); else this.sRun(b); } };
  R.sGo = function (p, s, skip, hard) {
    const b = s.key, now = Date.now(), old = this.S.run[b];
    if (old) { if (old.by.has(p.id)) return this.toast(p, 'Испытание уже идёт — вперёд!'); this.sLeave(p, b); old.by.add(p.id); this.toast(p, 'Ты в команде! Испытание уже идёт'); this.sSay(old, { k: 'sjoin', n: p.name }); return this.sRun(b); }
    const st0 = prog(p); if (st0.c < 2) return this.toast(p, 'Алтарь молчит. Сначала пройди первую главу — поговори с Дядей Вайбом у костра');
    const min = NEAR.includes(land(b)) ? 2 : 3; if (st0.c < min) return this.toast(p, 'Этот алтарь проснётся, когда соберёшь пять осколков ближних краёв'); hard = !!hard && st0.c >= 5;
    const r = this.S.run[b] = { b, hd: hard, ph: s.L.tr, by: new Set([p.id, ...this.sNear(s, 13).filter(q => prog(q).c >= min).map(q => q.id)]), t: now, seen: now, end: now + 15 * 60e3, i: 0 };
    if (skip && (st0.tr[land(b)] || st0.sh[land(b)])) { for (const q of people(this, r)) this.sLeave(q, b); return this.sBoss(s, r); }
    if (r.ph === 'clue') { r.n = 4; this.sClue(s, r, s.ax, s.az); }
    if (r.ph === 'song') { r.n = 4; r.seq = Array.from({ length: 3 }, () => Math.random() * 5 | 0); r.pos = 0; r.show = now + 1500; }
    if (r.ph === 'race') { r.n = s.gates.length; r.go = now + 4000; r.end = r.go + s.lim * 1000; r.g = {}; for (const id of r.by) r.g[id] = 0; }
    if (r.ph === 'climb' || r.ph === 'maze') r.n = 1;
    for (const q of people(this, r)) this.sLeave(q, b);
    const T = (sec, wait = 0) => { r.go = wait ? now + wait : 0; r.end = now + wait + sec * 1000; };
    if (r.ph === 'petals') { r.n = 16; r.pts = this.sPts(s, r.n, 9, 34); T(65, 4000); }
    if (r.ph === 'bees') { r.n = 5; r.pts = this.sPts(s, r.n, 16, 32); r.car = {}; T(110, 4000); }
    if (r.ph === 'bounce') { r.pts = s.pads.flatMap(([x, y, z]) => [3.4, 5.6].map(h => [x, z, 0, r2(y + h)])); r.n = r.pts.length; T(100, 4000); }
    if (r.ph === 'dodge') { T(40, 4000); r.n = 40; r.bomb = r.go + 600; }
    if (r.ph === 'waves') { r.n = 3; r.next = now + 3000; }
    if (r.ph === 'lights') { r.n = 6; r.lit = [1, 1, 1, 1, 1, 1]; do { for (let i = 0; i < 6; i++) if (Math.random() < .5) this.sFlip(r, i); } while (r.lit.filter(Boolean).length > 3); }
    if (r.ph === 'wisp') { r.n = 6; r.at = [s.ax + 5, s.az + 5]; r.to = this.sHop(s, r.at); r.lost = 0; r.wt = now; }
    if (r.ph === 'quiz') { r.n = 5; const l = Array.from({ length: 12 }, (_, i) => i); r.q = []; while (r.q.length < 5) r.q.push(l.splice(Math.random() * l.length | 0, 1)[0]); }
    this.sRun(b); for (const q of people(this, r)) this.sendTo(q, { t: 'x', k: 'sgo', b, go: r.go ? r.go - now : 0 });
  };
  R.sFree = function (x, z, rad = .9) { const W = this.W; return W.height(x, z) > .7 && !W.townAt(x, z, 4) && !W.lavaAt(x, z) && !W.obsNear(x, z).some(q => D.mobHits(x, W.ground(x, z), z, { r: rad, h: 2 }, q)); };
  R.sPts = function (s, n, r0, r1) { // точки вокруг алтаря: на суше и не в дереве
    const l = []; for (let t = 0; t < 900 && l.length < n; t++) { const a = (l.length + Math.random() * .8) / n * 6.283, d = r0 + Math.random() * (r1 - r0) * Math.min(1, .3 + t / 300), x = r2(s.ax + Math.cos(a) * d), z = r2(s.az + Math.sin(a) * d); if (this.sFree(x, z) && !l.some(q => hyp(q[0] - x, q[1] - z) < 4)) l.push([x, z, 0]); }
    while (l.length < n) l.push([r2(s.ax + 6 + l.length % 3), r2(s.az + 6 - l.length % 4), 0]); return l;
  };
  R.sFlip = function (r, i) { for (const d of [5, 0, 1]) { const k = (i + d) % 6; r.lit[k] = r.lit[k] ? 0 : 1; } };
  R.sHop = function (s, from) { const W = this.W; let best = null; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, d = 20 + Math.random() * 12, x = from[0] + Math.cos(a) * d, z = from[1] + Math.sin(a) * d; if (hyp(x - s.ax, z - s.az) > 55 || !this.sFree(x, z)) continue; let ok = true; for (let q = .2; q < 1; q += .2) if (W.height(from[0] + (x - from[0]) * q, from[1] + (z - from[1]) * q) < .3) ok = false; if (ok) return [r2(x), r2(z)]; best = best || [r2(x), r2(z)]; } return best || [r2(s.ax + 12), r2(s.az + 12)]; };
  R.sClue = function (s, r, x0, z0) { // следующая улика: недалеко от прошлой, на суше и не в дереве
    const W = this.W; for (let i = 0; i < 80; i++) {
      const a = Math.random() * 6.283, d = 24 + Math.random() * 20, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d; if (hyp(x - s.x, z - s.z) > 75 && i < 60) continue; if (hyp(x - s.ax, z - s.az) < 10) continue;
      if (W.height(x, z) < .7 || W.townAt(x, z, 4) || W.obsNear(x, z).some(q => D.mobHits(x, W.ground(x, z), z, { r: .9, h: 2 }, q))) continue;
      r.at = [r2(x), r2(z)]; r.hint = [dirOf(x - x0, z - z0), Math.round(d / 5) * 5]; return;
    }
    r.at = [r2(s.ax + 14), r2(s.az)]; r.hint = [2, 15];
  };
  R.sWin = function (s, r) { // испытание пройдено — засчитано всей команде, просыпается хранитель
    for (const p of people(this, r)) { const q = prog(p); if (!q.tr[s.land]) { q.tr[s.land] = 1; this.addXp(p, 40); } markProf(); this.sState(p); }
    this.sSay(r, { k: 'swin', b: s.key }); this.sBoss(s, r);
  };
  R.sEnd = function (b, why) { const r = this.S.run[b]; if (!r) return; delete this.S.run[b]; if (r.mob && this.mobs.has(r.mob)) { const m = this.mobs.get(r.mob); this.mobs.delete(r.mob); this.broadcast({ t: 'mdie', id: r.mob, x: r2(m.x), z: r2(m.z), k: KIND }); } if (why) this.sSay(r, { k: 'slose', b, why }); this.sRun(b); };
  R.sBoss = function (s, r) {
    const G = GUARD[s.key], W = this.W; let x, z; if (s.room) [x, z] = s.room; else for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283; x = s.ax + Math.cos(a) * 9; z = s.az + Math.sin(a) * 9; if (W.height(x, z) > .5 && !W.obsNear(x, z).some(q => D.mobHits(x, W.ground(x, z), z, { r: 1.2, h: 3 }, q))) break; }
    r.ph = 'boss'; r.at = null; r.hint = null; r.seq = null; r.end = Date.now() + 10 * 60e3; const n = Math.max(1, this.sNear(s, 45).length), m = this.spawnMob(KIND, x, z);
    if (s.room) m.y = s.fy; Object.assign(m, { v: G.v, sKey: s.key, hp0: Math.round(900 * G.hp * (G.v >= 5 && G.v < 19 ? 1.5 : 1) * (r.hd ? 1.8 : 1) * (1 + .55 * (n - 1))), nextA: Date.now() + 3500, idle: 0, sx: x, sz: z }); m.hp = m.hp0; r.mob = m.id; r.n = n; this.sRun(s.key);
    this.sSay(r, { k: 'sboss', b: s.key, id: m.id }); setTimeout(() => this.broadcast({ t: 'say', m: m.id, text: G.say[1] }), 1500);
  };
  // хранитель: гоняется, а перед сильным ударом показывает, куда ударит, — можно отскочить
  R.stepGuard = function (m, dt, now, players) {
    if (m.min) return this.stepMin(m, dt, now, players);
    const G = GUARD[m.sKey], r = this.S && this.S.run[m.sKey], s = this.S && this.sAt(m.sKey); if (!G || !r || r.mob !== m.id || !s) { this.mobs.delete(m.id); return; }
    let t = null, td = 34; for (const p of players) { if (p.sleep || Math.abs(p.y - m.y) > 7) continue; const d = hyp(p.x - m.x, p.z - m.z); if (d < td && hyp(p.x - m.sx, p.z - m.sz) < 40) { td = d; t = p; } }
    m.st = 0; if (t) m.idle = now; else if (!m.idle) m.idle = now;
    const rage = m.rage ? 1.3 : 1, T = m.tele, dm = G.dm * (G.v >= 5 ? 1.2 : 1) * (r.hd ? 1.5 : 1); if (s.sky || r.b === 'final') { const ox = m.x - s.x, oz = m.z - s.z, od = hyp(ox, oz); if (od > 11.5) { m.x = s.x + ox / od * 11.4; m.z = s.z + oz / od * 11.4; } m.y = s.y; if (r.shield) { if (t) m.ry = Math.atan2(t.x - m.x, t.z - m.z); m.tele = null; return; } }
    if (T) {
      if (T.k === 'charge' && now >= T.at) { m.st = 2; this.moveMob(m, T.dx, T.dz, 13, dt); for (const p of players) if (!T.hit.has(p.id) && hyp(p.x - m.x, p.z - m.z) < 1.9 && Math.abs(p.y - m.y) < 2.4) { T.hit.add(p.id); this.hurt(p, Math.round(14 * dm), T.dx, T.dz, 'guard', 1.8); } if (now > T.at + 850) m.tele = null; return; }
      if (now < T.at) return; m.tele = null; this.broadcast({ t: 'matk', id: m.id });
      if (T.k === 'leap') { const q = this.W.mobTrace ? { x: T.x, z: T.z } : m; if (this.W.height(q.x, q.z) > .2) { m.x = q.x; m.z = q.z; m.y = this.W.support(m.x, m.z, m.y + 1.5); } }
      if (T.k === 'summon') { const n = Math.min(3, 2 + (m.rage ? 1 : 0)); for (let i = 0; i < n; i++) { const a = i / n * 6.283; this.sMin(m.x + Math.sin(a) * 3.2, m.z + Math.cos(a) * 3.2, false, m.sKey, m.y); } return; }
      if (T.k === 'volley' || T.k === 'ring') { if (!t) return; const a0 = Math.atan2(t.x - m.x, t.z - m.z); for (const d of T.k === 'ring' ? Array.from({ length: m.rage ? 14 : 10 }, (_, i) => i / (m.rage ? 14 : 10) * 6.283) : m.rage ? [-.5, -.25, 0, .25, .5] : [-.3, 0, .3]) { const a = a0 + d, f = Math.max(5, td), pr = { pid: this.projId++, o: 0, bone: 1, x: r2(m.x + Math.sin(a) * 1.6), y: r2(m.y + 2.2), z: r2(m.z + Math.cos(a) * 1.6), vx: r2(Math.sin(a) * 14), vy: r2(f * .32), vz: r2(Math.cos(a) * 14), t: 0, why: 'guard' }; this.proj.push(pr); this.broadcast({ ...pr, t: 'proj' }); } return; }
      this.broadcast({ t: 'x', k: 'shit', x: r2(T.x), y: r2(m.y), z: r2(T.z), r: T.r, v: G.v }); for (const p of players) { const dx = p.x - T.x, dz = p.z - T.z, d = hyp(dx, dz); if (d < T.r && p.y < m.y + 1.4 && !p.sleep) this.hurt(p, Math.round(18 * dm), dx / (d || 1), dz / (d || 1), 'guard', 1.6); } return;
    }
    if (!t) { const d = hyp(m.sx - m.x, m.sz - m.z); if (d > 2) { m.st = 1; m.to = { x: m.sx, z: m.sz }; this.moveMob(m, (m.sx - m.x) / d, (m.sz - m.z) / d, 2, dt); } return; }
    const dx = t.x - m.x, dz = t.z - m.z; m.ry = Math.atan2(dx, dz);
    if (now > m.nextA) {
      let k = pick(G.atk); if (k === 'slam' && td > 6) k = G.atk.find(q => q !== 'slam'); if ((k === 'charge' || k === 'leap') && td > 16) k = 'walk'; if (k === 'summon' && [...this.mobs.values()].filter(q => q.min && q.tag === m.sKey).length > 3) k = G.atk[0];
      if (k !== 'walk') {
        const w = (k === 'volley' || k === 'summon' ? 550 : k === 'ring' ? 800 : k === 'charge' ? 750 : 950) / (m.rage ? 1.15 : 1); m.nextA = now + (2600 + Math.random() * 900) / rage + w;
        m.tele = { k, at: now + w, x: k === 'leap' ? t.x : m.x, z: k === 'leap' ? t.z : m.z, r: k === 'leap' ? 3.1 : 4.2, dx: dx / (td || 1), dz: dz / (td || 1), hit: new Set() }; const T2 = m.tele;
        this.broadcast({ t: 'x', k: 'stele', id: m.id, a: k, x: r2(T2.x), y: r2(k === 'leap' ? t.y : m.y), z: r2(T2.z), r: T2.r, ms: w, ry: r2(m.ry) }); if (Math.random() < .3) this.broadcast({ t: 'say', m: m.id, text: pick(G.say) }); return;
      }
    }
    if (td > 1.9 || this.wWallC(m, t, now)) { m.st = 2; m.to = t; this.moveMob(m, dx / td, dz / td, G.spd * rage, dt); }
    else if (now > m.atk) { m.atk = now + 1700; this.fWind(m, t, Math.round(9 * dm), 2.8, 480, 'guard', 1); }
  };
  R.damageMob = function (m, dmg, by, dx, dz) {
    if (m.kind !== KIND) return o.damageMob.call(this, m, dmg, by, dx, dz);
    if (m.min) { if (!this.mobs.has(m.id)) return; if (by && by.buff && by.buff.strong > Date.now()) dmg *= 2; m.hp -= dmg; if (by) m.hitters.add(by.id); this.broadcast({ t: 'mhit', id: m.id, hp: Math.max(0, m.hp) / m.hp0 }); if (m.hp > 0) return; this.mobs.delete(m.id); this.broadcast({ t: 'mdie', id: m.id, x: r2(m.x), z: r2(m.z), k: KIND }); for (const id of m.hitters) { const p = this.byId(id); if (!p) continue; this.xTrack(p, 'kill'); this.addXp(p, m.big ? 30 : 6); if (m.big) { this.sScore(p, 2); const l = this.sLoot(p, 2); this.sendTo(p, { t: 'x', k: 'smini', l, v: m.v }); } } return; }
    if (this.S.run.final && m.sKey === 'final' && this.S.run.final.shield) { if (by && Date.now() - (by.cd.shl || 0) > 3000) { by.cd.shl = Date.now(); this.toast(by, 'Удары его не берут! Ему скучно — танцуй (O) или запусти салют (V)'); } return; }
    if (!this.mobs.has(m.id)) return; if (by && by.buff && by.buff.strong > Date.now()) dmg *= 2; m.hp -= dmg; if (by) m.hitters.add(by.id); const G = GUARD[m.sKey];
    this.broadcast({ t: 'mhit', id: m.id, hp: Math.max(0, m.hp) / m.hp0 });
    if (m.sKey === 'final' && m.hp > 0) { const r = this.S.run.final, st = m.hp < m.hp0 * .34 ? 2 : m.hp < m.hp0 * .67 ? 1 : 0; if (r && st > (r.i | 0)) { r.i = st; r.shield = 1; r.fun = 0; r.need = 4 + 2 * people(this, r).length; this.broadcast({ t: 'x', k: 'sshield', id: m.id }); this.broadcast({ t: 'say', m: m.id, text: st === 1 ? 'Скучно… Мне так скучно, что я неуязвим' : 'Зе-е-ева-а-ю… Вас это заразит' }); this.sRun('final'); } }
    if (m.hp > 0) { if (!m.epic && !m.rage && m.hp < m.hp0 * .45) { m.rage = 1; this.broadcast({ t: 'say', m: m.id, text: G.rage }); this.broadcast({ t: 'x', k: 'srage', id: m.id }); } return; }
    const r = this.S.run[m.sKey], s = this.sAt(m.sKey), win = new Set(m.hitters); this.mobs.delete(m.id); this.broadcast({ t: 'mdie', id: m.id, x: r2(m.x), z: r2(m.z), k: KIND });
    if (r) for (const p of people(this, r)) if (hyp(p.x - m.x, p.z - m.z) < 50) win.add(p.id);
    if (m.sKey === 'final') { if (r) this.sFinal(m, r); delete this.S.run.final; this.sRun('final'); return; }
    if (s.gen) return this.tGenWin(m, r || {}, win, s);
    const names = []; for (const id of win) { const p = this.byId(id); if (p && prog(p).c >= (NEAR.includes(land(m.sKey)) ? 2 : 3)) { names.push(p.name); this.sShard(p, s, r && r.hd); } }
    if (names.length) this.sys(`Хранитель края «${BIOMES[s.L.b].name}» повержен! Герои: ${names.join(', ')}`); delete this.S.run[m.sKey]; this.sRun(m.sKey);
  };
  // награда — чистый рандом
  R.sPrize = function (p) {
    const q = Math.random(), f = p.prof, own = (r, ic, n, note = '') => ({ r, ic, n, note });
    if (q < .06) { const k = pick([26, 28, 31, 25]); for (let i = 0; i < 24; i++) { const a = Math.random() * 6.283, x = p.x + Math.cos(a) * (4 + i * .3), z = p.z + Math.sin(a) * (4 + i * .3); if (this.W.height(x, z) < .6 || this.W.obsNear(x, z).some(b => D.mobHits(x, this.W.ground(x, z), z, mobBody(k), b))) continue; this.spawnVehicle(k, x, z, 0, { cown: p.uid, cname: p.name, fuel: VEH[k].fuel || 0 }); this.blocksDirty = true; return own(3, '🚗', VEH[k].n, 'Стоит рядом с тобой. Да, прямо так'); } }
    if (q < .2) { const l = SKIN_PRICE.map((v, i) => i).filter(i => i && !f.skins.includes(i) && SKIN_PRICE[i] < 160); if (l.length) { const s = pick(l); f.skins.push(s); markProf(); this.sendTo(p, { t: 'skins', own: f.skins, skin: p.skin }); return { ...own(3, '🧥', ''), skin: s }; } }
    if (q < .42) { const l = ACC.map((a, i) => i).filter(i => ACC[i] && ACC[i].p < 160 && !f.acc.includes(i)); if (l.length) { const a = pick(l); f.acc.push(a); markProf(); this.sendTo(p, { t: 'accs', own: f.acc }); return own(2, '🎩', ACC[a].n, 'Лежит в гардеробе (U)'); } }
    if (q < .62) { const l = Object.keys(TOOLS).filter(k => !f.tools.includes(k) && (TOOLS[k].lv || 1) < 8 && !['divem', 'dlamp', 'wings'].includes(k)); if (l.length) { const k = pick(l); f.tools.push(k); if (DUR[k]) f.dur[k] = DUR[k]; markProf(); this.sendTools(p); return own(2, '🛠', TOOLS[k].n, 'Лежит в кармане (I)'); } }
    if (q < .8) { const g = 12 + (Math.random() * 19 | 0); this.xGive(p, g); return own(1, '✦', g + ' ✦', 'Кристаллы лишними не бывают'); }
    if (q < .9) { this.addItem(p, 'stone', 64); return own(1, '🪨', 'Камень ×64', 'Просто камень. Много камня'); }
    if (q < .95) { this.addItem(p, 'carrot', 1); this.xGive(p, 40); return own(2, '🥕', 'Морковка ×1', 'Шутка! Ещё 40 ✦ сверху'); }
    this.addItem(p, 'gold', 6); this.addItem(p, 'diamond', 2); return own(2, '💎', 'Золото ×6 и алмазы ×2', 'Повезло так повезло');
  };
  R.sShard = function (p, s, hard) {
    const q = prog(p), b = s.land; this.xTrack(p, 'boss'); this.addXp(p, 60); this.sScore(p, hard ? 12 : q.sh[b] ? 4 : 10);
    if (hard) { q.hd = q.hd || {}; const f = q.hd[b] !== seaId(); q.hd[b] = seaId(); if (f) { const w = this.sPrize(p); markProf(); this.sState(p); this.xGive(p, 15); return this.sendTo(p, { t: 'x', k: 'shard', b: s.key, w }); } } if (q.sh[b]) { this.xGive(p, 2); return this.sendTo(p, { t: 'x', k: 'sagain', b: s.key }); }
    q.sh[b] = Date.now(); q.tr[b] = 1; const n = cnt(q), w = this.sPrize(p); if (q.c === 2 && NEAR.every(k => q.sh[k])) { q.c = 3; this.xGive(p, 50); } if (q.c === 3 && KEYS.every(k => q.sh[k])) { q.c = 4; this.xGive(p, 100); }
    markProf(); this.sState(p); this.sendTo(p, { t: 'x', k: 'sget', b: s.key, n, w });
  };

  // ---------- мешок с вещами ----------
  R.faint = function (p, why) {
    const x = p.x, z = p.z, y0 = p.y, game = this.hs.ph !== 'idle' && this.hs.ph !== 'lobby' && (this.hs.hide.has(p.id) || this.hs.seek.has(p.id)), W = this.W;
    o.faint.call(this, p, why); if (game) return;
    const inv = {}; for (const [k, v] of Object.entries(p.inv)) if (v > 0) { inv[k] = v; p.inv[k] = 0; } const f = p.prof, tools = f.tools.splice(0), dur = f.dur, tn = f.tn;
    if (!Object.keys(inv).length && !tools.length) return; f.dur = {}; f.tn = {};
    const y = y0 < -20 ? y0 : Math.max(W.support(x, z, y0 + .5), W.waterLevel(x, z) ?? -99), b = { w: this.seed, x: r2(x), y: r2(y), z: r2(z), t: Date.now(), inv, tools, dur, tn }, l = f.bags || (f.bags = []); l.push(b);
    while (l.length > 5) { const a = l.shift(); mergeBag(l[0], a); } // старый мешок не пропадает: его вещи переходят в следующий
    if (p.hand) { p.hand = ''; this.broadcast({ t: 'hand', id: p.id, k: '' }); } markProf(); this.sendTo(p, { t: 'inv', inv: p.inv }); this.sendTools(p); this.sBags(p); this.sendTo(p, { t: 'x', k: 'bagnew', x: b.x, z: b.z });
  };
  const mergeBag = (to, a) => { for (const [k, v] of Object.entries(a.inv)) to.inv[k] = (to.inv[k] | 0) + v; for (const k of a.tools) if (to.tools.includes(k)) to.tn[k] = (to.tn[k] | 0) + 1; else { to.tools.push(k); if (a.dur[k]) to.dur[k] = a.dur[k]; } for (const [k, v] of Object.entries(a.tn || {})) if (v > 0) to.tn[k] = (to.tn[k] | 0) + v; };
  R.sGrab = function (p) {
    const l = p.prof.bags; if (!l || !l.length || p.sleep) return;
    for (const b of l) if (b.w === this.seed && hyp(b.x - p.x, b.z - p.z) < 2.4 && Math.abs(b.y - p.y) < 5) {
      l.splice(l.indexOf(b), 1); mergeBag({ inv: p.inv, tools: p.prof.tools, dur: p.prof.dur, tn: p.prof.tn }, b); markProf(); this.sendTo(p, { t: 'inv', inv: p.inv }); this.sendTools(p); this.sBags(p); this.sendTo(p, { t: 'x', k: 'baggot', x: b.x, y: b.y, z: b.z, left: l.filter(q => q.w === this.seed).length }); return;
    }
  };

  // ---------- каждый тик и каждую секунду ----------
  R.hurt = function (p, dmg, dx, dz, why, k) { if (why === 'fall' && this.S && Object.values(this.S.sites).some(s => s.land === 'snow' && hyp(p.x - s.x, p.z - s.z) < 18)) { if (Date.now() - (p.cd.snowf || 0) > 8000) { p.cd.snowf = Date.now(); this.toast(p, 'Сугроб мягкий! Лезь ещё раз'); } return; } return o.hurt.call(this, p, dmg, dx, dz, why, k); };
  R.tick = function (dt) {
    o.tick.call(this, dt); if (!this.S || !this.players.size || this.tickN % 3) return; const now = Date.now();
    for (const p of this.players.values()) if (p.prof.bags && p.prof.bags.length) this.sGrab(p);
    for (const D0 of this.S.maze || (this.S.maze = Object.values(this.S.sites).filter(s => s.traps.length))) for (const p of this.players.values()) if (hyp(p.x - D0.x, p.z - D0.z) < 22 && Math.abs(p.y - D0.fy) < 1.6 && now - (p.cd.trap || 0) > 1100) for (const [x, z, ph] of D0.traps) if ((now + ph) % 3400 < 1300 && hyp(p.x - x, p.z - z) < 1.15) { p.cd.trap = now; this.hurt(p, 9, 0, 0, 'trap', .3); break; }
    for (const b in this.S.run) {
      const r = this.S.run[b], s = this.sAt(b), P = people(this, r); if (!P.length) { if (now - r.seen > 90e3) this.sEnd(b); continue; }
      if (P.some(p => hyp(p.x - s.ax, p.z - s.az) < 130)) r.seen = now; else if (now - r.seen > 120e3) { this.sEnd(b, 'away'); continue; }
      if (now > r.end) { if (r.ph === 'dodge') { this.sWin(s, r); continue; } this.sEnd(b, ['race', 'petals', 'bees', 'bounce'].includes(r.ph) ? 'time' : 'long'); continue; }
      if (r.ph === 'race' && now > r.go) for (const p of P) { const i = r.g[p.id] ?? (r.g[p.id] = 0), g = s.gates[i]; if (!g || hyp(p.x - g[0], p.z - g[1]) > 3.6) continue; r.g[p.id] = i + 1; this.sendTo(p, { t: 'x', k: 'sgate', i: i + 1, n: s.gates.length }); this.sRun(b); if (i + 1 >= s.gates.length) { this.sRace(p, (now - r.go) / 1000, b); this.sWin(s, r); break; } }
      this.sPhase(s, r, P, now);
      if (r.ph === 'climb') { if (P.some(p => hyp(p.x - s.bell[0], p.z - s.bell[2]) < 2.2 && p.y > s.bell[1] - .6)) this.sWin(s, r); }
      if (r.ph === 'maze') { if (P.some(p => hyp(p.x - s.room[0], p.z - s.room[1]) < 4.2 && Math.abs(p.y - s.fy) < 1.6)) this.sWin(s, r); }
      if (r.ph === 'song' && r.show && now > r.show) { r.show = 0; r.pos = 0; r.wait = now + r.seq.length * 620; this.sSay(r, { k: 'ssong', seq: r.seq, ms: 620 }); }
    }
  };
  // дальние испытания, несколько раз в секунду
  R.sPhase = function (s, r, P, now) {
    if (r.go && now < r.go) return; const b = s.key, near = (q, x, z, d) => hyp(q.x - x, q.z - z) < d, live = P.filter(p => !p.sleep);
    if (r.ph === 'petals' || r.ph === 'bounce') { let n = 0; for (const p of live) r.pts.forEach((q, i) => { if (!q[2] && near(p, q[0], q[1], 1.9) && (q[3] === undefined || Math.abs(p.y + .9 - q[3]) < 1.5)) { q[2] = 1; r.i++; n++; this.sSay(r, { k: 'spick', i, n: r.i, m: r.n, x: q[0], z: q[1], y: q[3] }); } }); if (r.i >= r.n) return this.sWin(s, r); if (n) this.sRun(b); }
    if (r.ph === 'bees') { let ch = 0; for (const p of live) { const c = r.car[p.id]; if (c === undefined) { const i = r.pts.findIndex(q => !q[2] && near(p, q[0], q[1], 2.3)); if (i >= 0) { r.pts[i][2] = 1; r.car[p.id] = i; ch = 1; this.sendTo(p, { t: 'x', k: 'sbee' }); } } else if (near(p, s.ax, s.az, 4.6)) { r.pts[c][2] = 2; delete r.car[p.id]; r.i++; ch = 1; this.sSay(r, { k: 'spick', i: c, n: r.i, m: r.n, x: s.ax, z: s.az }); } }
      for (const id of Object.keys(r.car)) if (!P.some(p => p.id === +id)) { r.pts[r.car[id]][2] = 0; delete r.car[id]; ch = 1; } if (r.i >= r.n) return this.sWin(s, r); if (ch) this.sRun(b); }
    if (r.ph === 'dodge') { if (!live.some(p => near(p, s.ax, s.az, 17))) { r.lost = r.lost || now; if (now - r.lost > 6000) return this.sEnd(b, 'away'); } else r.lost = 0;
      if (now > r.bomb) { const k = 1 - (r.end - now) / 40e3; r.bomb = now + 900 - k * 380; const L = live.filter(p => near(p, s.ax, s.az, 20)), spots = L.length ? [pick(L)].map(p => [p.x, p.z]) : []; for (let i = 0; i < 2; i++) { const a = Math.random() * 6.283, d = Math.random() * 15; spots.push([s.ax + Math.cos(a) * d, s.az + Math.sin(a) * d]); } for (const [x, z] of spots) this.sBomb(x, z, 1150, 2.6, 6, Math.round(11 * (r.hd ? 1.4 : 1))); } }
    if (r.ph === 'waves') { const left = [...this.mobs.values()].filter(m => m.min && m.tag === b).length; if (left !== r.left) { r.left = left; r.at = null; } if (left || now < r.next) return; if (r.i >= r.n) return this.sWin(s, r); r.i++; r.next = now + 2500; const n = Math.min(9, 2 + r.i + live.length); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random(), d = 13 + Math.random() * 4; this.sMin(s.ax + Math.cos(a) * d, s.az + Math.sin(a) * d, r.i === 3 && !i, b); } this.sSay(r, { k: 'swave', i: r.i, n: r.n }); this.sRun(b); }
    if (r.ph === 'wisp') { const dt = Math.min(.3, (now - r.wt) / 1000); r.wt = now; const dx = r.to[0] - r.at[0], dz = r.to[1] - r.at[1], d = hyp(dx, dz), ok = live.some(p => near(p, r.at[0], r.at[1], 9)); if (ok) { r.lost = 0; const v = Math.min(d, 5.4 * dt); if (d > .01) r.at = [r2(r.at[0] + dx / d * v), r2(r.at[1] + dz / d * v)]; if (d < .6) { r.i++; if (r.i >= r.n) return this.sWin(s, r); r.to = this.sHop(s, r.at); this.sSay(r, { k: 'swhop', i: r.i, n: r.n }); if (r.i % 2 === 0) for (let i = 0; i < 2; i++) this.sMin(r.at[0] + 6 - i * 12, r.at[1] + 5, false, b); this.sRun(b); } } else { r.lost += dt; if (r.lost > 15) return this.sEnd(b, 'lost'); } this.broadcast({ t: 'x', k: 'swisp', b, x: r.at[0], z: r.at[1], l: ok ? 0 : 1 }); }
    if (r.b === 'final') for (const p of live) if (near(p, s.x, s.z, 60) && p.y < s.y - 5) { this.sTp(p, s.x + Math.random() * 4 - 2, s.z + 7, s.y + .1); this.toast(p, 'Вайб подхватил тебя! Падать с неба — скучно'); this.hurt(p, 6, 0, 0, 'fall', 0); }
  };
  R.sBomb = function (x, z, ms, rad, v, dmg, y) { // круг на земле, потом удар
    const gy = y ?? this.W.ground(x, z); this.broadcast({ t: 'x', k: 'stele', id: 0, a: 'leap', x: r2(x), y: r2(gy), z: r2(z), r: rad, ms, ry: 0, bomb: 1 });
    setTimeout(() => { this.broadcast({ t: 'x', k: 'shit', x: r2(x), y: r2(gy), z: r2(z), r: rad, v }); for (const p of this.players.values()) { const dx = p.x - x, dz = p.z - z, d = hyp(dx, dz); if (d < rad && Math.abs(p.y - gy) < 2 && !p.sleep) this.hurt(p, dmg, dx / (d || 1), dz / (d || 1), 'guard', 1.2); } }, ms);
  };
  R.sTp = function (p, x, z, y) { this.unride(p); if (p.seat) this.unseat(p); p.x = x; p.z = z; p.y = y ?? this.W.ground(x, z); this.sendTo(p, { t: 'tp', x: r2(x), z: r2(z), y: y === undefined ? undefined : r2(y + .15) }); };

  // ---------- серые зеваки: мелкая свита Скукотеня ----------
  R.sMin = function (x, z, big, tag, y) {
    if ([...this.mobs.values()].filter(m => m.min).length > 22) return null; const m = this.spawnMob(KIND, x, z); if (y !== undefined) m.y = y;
    Object.assign(m, { v: big ? 21 : 20, min: 1, big: big ? 1 : 0, tag, hp0: big ? 320 : 55, until: Date.now() + 4 * 60e3, nextA: Date.now() + 3000, hx: x, hz: z }); m.hp = m.hp0; return m;
  };
  R.stepMin = function (m, dt, now, players) {
    if (now > m.until || (typeof m.tag === 'string' && !this.S.run[m.tag])) { this.mobs.delete(m.id); this.broadcast({ t: 'mdie', id: m.id, x: r2(m.x), z: r2(m.z), k: KIND }); return; }
    let t = null, td = 20; for (const p of players) { if (p.sleep || p.riding && p.y > m.y + 3 || Math.abs(p.y - m.y) > 5) continue; const d = hyp(p.x - m.x, p.z - m.z); if (d < td) { td = d; t = p; } }
    m.st = 0; if (m.tele) { if (now < m.tele.at) return; m.tele = null; return; } if (!t) return; const dx = t.x - m.x, dz = t.z - m.z; m.ry = Math.atan2(dx, dz);
    if (m.big && now > m.nextA && td < 5) { m.nextA = now + 4200; m.tele = { at: now + 950 }; this.sBomb(m.x, m.z, 950, 3.8, 20, 13, m.y); return; }
    if (td > (m.big ? 1.9 : 1.4) || this.wWallC(m, t, now)) { m.st = 2; m.to = t; this.moveMob(m, dx / td, dz / td, m.big ? 2.8 : 3.3, dt); } else if (now > m.atk) { m.atk = now + 1600; this.fWind(m, t, m.big ? 10 : 6, m.big ? 2.7 : 2.05, m.big ? 560 : 420, 'guard', .7); }
  };

  // ---------- встречи в дороге ----------
  R.sEvPub = function () { return [...(this.S.ev || new Map()).values()].map(e => ({ id: e.id, k: e.k, x: e.x, z: e.z, o: e.open ? 1 : 0, s: e.id * 7 % 5 })); };
  R.sEvs = function () { this.broadcast({ t: 'x', k: 'sev', l: this.sEvPub() }); };
  R.sRoad = function (now) {
    const S = this.S; S.ev = S.ev || new Map(); let ch = 0;
    for (const e of S.ev.values()) if (now > e.until) { S.ev.delete(e.id); ch = 1; }
    const run = new Set(Object.values(S.run).flatMap(r => [...r.by])), hs = this.hs.ph !== 'idle' && this.hs.ph !== 'lobby';
    for (const p of this.players.values()) {
      const l = p.sLast || [p.x, p.z], mv = hyp(p.x - l[0], p.z - l[1]); p.sLast = [p.x, p.z]; p.sWay = (p.sWay || 0) + (mv < 60 ? mv : 0);
      if (!p.sNext) { p.sNext = now + (160 + Math.random() * 100) * 1000; continue; }
      if (now < p.sNext || p.sWay < 200 || S.ev.size > 6 || prog(p).c < 2 || p.sleep || run.has(p.id) || p.y > this.W.height(p.x, p.z) + 6 || p.y < -2 || hs) continue;
      if (hyp(p.x, p.z) < 90 || this.sSite(p.x, p.z, 45)) continue; const k = this.sMeet(p, mv > .5 ? Math.atan2(p.x - l[0], p.z - l[1]) : p.ry); if (!k) { p.sNext = now + 8000; continue; } ch = 1;
      for (const q of this.players.values()) if (hyp(q.x - p.x, q.z - p.z) < 80) { q.sNext = now + (330 + Math.random() * 240) * 1000; q.sWay = 0; this.sendTo(q, { t: 'x', k: 'smeet', e: k }); }
    }
    if (ch) this.sEvs();
  };
  R.sMeet = function (p, dir, want) {
    const u = Math.random(), k = want || (u < .36 ? 'way' : u < .64 ? 'camp' : u < .88 ? 'ruin' : 'ambush'), mine = [...this.blocks.values()].filter(b => b.o !== OWN && hyp((b.x + .5) * BS - p.x, (b.z + .5) * BS - p.z) < 60);
    for (let i = 0; i < 40; i++) {
      const a = dir + (Math.random() - .5) * (.6 + i * .07), d = (k === 'ambush' ? 13 : 26) + Math.random() * 14, x = r2(p.x + Math.sin(a) * d), z = r2(p.z + Math.cos(a) * d);
      if (!this.sFree(x, z, k === 'ambush' ? 1.2 : 3) || this.W.height(x, z) > 16 || this.W.townAt(x, z, 14) || this.protectedAt(x, z, 8) || mine.some(b => hyp((b.x + .5) * BS - x, (b.z + .5) * BS - z) < 9)) continue;
      const hs = [[3, 0], [-3, 0], [0, 3], [0, -3]].map(([u, v]) => this.W.height(x + u, z + v)); if (Math.max(...hs) - Math.min(...hs) > 1.6 && i < 34) continue;
      if (k === 'ambush') { const hard = prog(p).c >= 5, big = hard || Math.random() < .35, id = -(this.sId = (this.sId | 0) + 1); for (let q = 0; q < (hard ? 4 : big ? 2 : 3); q++) this.sMin(x + q * 1.6, z + (q % 2), false, id); if (big) this.sMin(x - 2, z, true, id); return k; }
      const e = { id: (this.sId = (this.sId | 0) + 1), k, x, z, until: Date.now() + 7 * 60e3, got: new Set(), open: 0 }; this.S.ev.set(e.id, e);
      if (k === 'ruin') { this.sMin(x + 3, z + 2, true, e.id); this.sMin(x - 3, z + 2, false, e.id); this.sMin(x, z - 4, false, e.id); } return k;
    }
    return null;
  };
  R.sLoot = function (p, tier) { // случайная добыча
    const T = [['bread', 2, 4], ['apple', 3, 6], ['coal', 2, 5], ['iron', 2, 4], ['copper', 2, 5], ['rubber', 2, 4], ['honey', 1, 3], ['wool', 2, 5], ['carrot', 1, 2], ['oil', 1, 3]], H = [['gold', 1, 3], ['diamond', 1, 1], ['iron', 4, 7], ['fuel', 1, 2]], out = [], add = ([k, a, b]) => { if (!ITEMS.includes(k)) k = 'wood'; const n = a + (Math.random() * (b - a + 1) | 0); this.addItem(p, k, n); const h = out.find(q => q[0] === k); if (h) h[1] += n; else out.push([k, n]); };
    for (let i = 0; i < 1 + tier; i++) add(pick(T)); if (tier > 1) add(pick(H)); return out;
  };
  R.sEvent = function (p, e) {
    if (hyp(e.x - p.x, e.z - p.z) > 5) return; if (e.got.has(p.id)) return this.sendTo(p, { t: 'x', k: 'smet', e: e.k, no: 1, s: e.id * 7 % 5 });
    if (e.k === 'ruin' && [...this.mobs.values()].some(m => m.min && m.tag === e.id)) return this.toast(p, 'Сначала разберись со стражей руин');
    e.got.add(p.id); if (e.k !== 'way' && !e.open) { e.open = 1; e.until = Math.min(e.until, Date.now() + 90e3); this.sEvs(); }
    const l = this.sLoot(p, e.k === 'way' ? 0 : e.k === 'camp' ? 1 : 2); this.sScore(p, e.k === 'ruin' ? 3 : 1); this.addXp(p, e.k === 'ruin' ? 25 : 10); this.sendTo(p, { t: 'x', k: 'smet', e: e.k, l, s: e.id * 7 % 5 });
    if (e.k === 'camp' && Math.random() < .3) { this.toast(p, 'Лагерь оказался не таким уж заброшенным…'); for (let i = 0; i < 3; i++) this.sMin(e.x + 7 * Math.cos(i * 2.1), e.z + 7 * Math.sin(i * 2.1), false, -e.id); }
  };

  // ---------- сезоны: месяц — новая таблица ----------
  const seaId = () => new Date().toISOString().slice(0, 7);
  R.sSea = function () { const F = this.sF, id = seaId(); if (!F.sea) F.sea = { id, pts: {}, gift: {}, last: [] }; if (F.sea.id !== id) { const top = Object.entries(F.sea.pts).sort((a, b) => b[1][1] - a[1][1]).slice(0, 10), gift = F.sea.gift || {}; top.slice(0, 3).forEach(([u], i) => gift[u] = i + 1); F.sea = { id, pts: {}, gift, last: top.map(q => q[1]) }; this.sSave(); } return F.sea; };
  R.sSeaPub = function (p) { const q = this.sSea(), l = Object.entries(q.pts).sort((a, b) => b[1][1] - a[1][1]), i = l.findIndex(e => e[0] === p.uid); return { id: q.id, top: l.slice(0, 10).map(e => e[1]), me: i < 0 ? null : [i + 1, l[i][1][1]], last: q.last.slice(0, 3) }; };
  R.sScore = function (p, n) { const q = this.sSea(), e = q.pts[p.uid] || (q.pts[p.uid] = [p.name, 0]); e[0] = p.name; e[1] += n; this.sSaveT = 1; };
  R.sGift = function (p) { const g = this.sSea().gift, n = g && g[p.uid]; if (!n) return; delete g[p.uid]; this.sSave(); this.xGive(p, [0, 150, 90, 50][n]); this.sendTo(p, { t: 'x', k: 'sgift', n, g: [0, 150, 90, 50][n] }); };

  // ---------- небесный остров и финал ----------
  R.sSky = function () {
    let c = this.sF.sky; const W = this.W;
    if (!Array.isArray(c)) { let bs = 1e9; for (let r = 110; r < 260; r += 15) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283, x = Math.cos(a) * r, z = Math.sin(a) * r, h = W.height(x, z); if (h < .6 || W.townAt(x, z, 10) || Object.values(this.S.sites).some(s => hyp(s.x - x, s.z - z) < 60)) continue; const v = r + h * 8; if (v < bs) { bs = v; c = [r2(x), r2(z)]; } } c = c || [140, 0]; this.sF.sky = c; this.sSave(); }
    const gx = Math.floor(c[0] / BS), gz = Math.floor(c[1] / BS), G = 62, B = new Map(), put = (x, y, z, k, col = 0) => B.set(this.bkey(x, y, z), [x, y, z, k, col]);
    for (let i = -13; i <= 13; i++) for (let j = -13; j <= 13; j++) { const d = hyp(i, j) + Math.sin(i * 1.7) * .4 + Math.cos(j * 1.3) * .4; if (d > 13) continue; put(gx + i, G, gz + j, d < 3.2 ? 39 : d > 11.6 ? 11 : (i + j) % 2 ? 39 : 10, d < 3.2 || d > 11.6 ? 0 : 0); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + .39, x = gx + Math.round(Math.cos(a) * 11), z = gz + Math.round(Math.sin(a) * 11); for (let y = 1; y <= 2 + i % 2; y++) put(x, G + y, z, 39); put(x, G + 3 + i % 2, z, i % 2 ? 5 : 9); }
    const s = { key: 'final', x: r2((gx + .5) * BS), z: r2((gz + .5) * BS), y: (G + 1) * BS, fy: (G + 1) * BS, L: { b: -1, tr: 'boss' }, stones: [], traps: [], gates: [], pads: [], R: 18, B: [...B.values()] }; s.ax = s.x; s.az = s.z; s.ay = s.y; s.room = [s.x, s.z]; this.S.sky = s; for (const b of s.B) this.sPut(b);
  };
  R.sUp = function (p, hard) { // Дядя Вайб поднимает всю команду у костра
    const s = this.S.sky, q = prog(p); if (q.c < 4) return this.toast(p, 'Сердце миров ещё не собрано. Нужны все 15 осколков'); const now = Date.now();
    let r = this.S.run.final; const P = [...this.players.values()].filter(v => v === p || (hyp(v.x - p.x, v.z - p.z) < 9 && Math.abs(v.y - p.y) < 4 && !v.sleep && prog(v).c >= 2));
    if (!r) { r = this.S.run.final = { b: 'final', ph: 'boss', hd: !!hard && q.c >= 5, by: new Set(), t: now, seen: now, i: 0, n: 1 }; }
    P.forEach((v, i) => { this.sLeave(v, 'final'); r.by.add(v.id); this.sTp(v, s.x + (i - P.length / 2) * 1.2, s.z + 9, s.y); this.sendTo(v, { t: 'x', k: 'sup' }); }); r.end = now + 20 * 60e3;
    if (!r.mob) { r.mob = -1; setTimeout(() => { if (this.S.run.final === r) { this.sBoss(s, r); r.end = Date.now() + 20 * 60e3; } }, 7000); } this.sRun('final');
  };
  R.sCheer = function (p, n) { const r = this.S.run.final, m = r && this.mobs.get(r.mob); if (!m || !r.shield || !r.by.has(p.id) || hyp(p.x - m.x, p.z - m.z) > 22) return; r.fun += n; this.broadcast({ t: 'x', k: 'scheer', id: m.id, n: Math.min(r.fun, r.need), m: r.need }); if (r.fun >= r.need) { r.shield = 0; m.nextA = Date.now() + 1800; this.broadcast({ t: 'say', m: m.id, text: pick(['Кхм… это не улыбка. Это судорога', 'Прекратите! Мне почти… хорошо', 'Хе. То есть нет. Не хе']) }); } this.sRun('final'); };
  R.sFinal = function (m, r) {
    const P = people(this, r).filter(p => prog(p).c >= 4); for (const p of people(this, r)) { this.xTrack(p, 'boss'); this.addXp(p, 150); this.sScore(p, r.hd ? 40 : 25); }
    for (const p of P) { const q = prog(p); q.fin = r.hd ? 2 : 1; this.sendTo(p, { t: 'x', k: 'sfin', car: (p.inv.carrot | 0) > 0 ? 1 : 0 }); } markProf(); if (P.length) this.sys(`Скукотень повержен! Герои: ${P.map(p => p.name).join(', ')}`);
    for (const p of people(this, r)) if (!P.includes(p)) this.toast(p, 'Ты помог победить Скукотеня! Свою концовку выберешь, когда соберёшь 15 осколков');
  };
  R.sEnding = function (p, e) {
    const q = prog(p); if (!q.fin || !(e >= 1 && e <= 4)) return; if (e === 4) { if (!((p.inv.carrot | 0) > 0)) return this.toast(p, 'Для этой концовки нужна морковка'); this.addItem(p, 'carrot', -1); }
    const hard = q.fin === 2, any = q.end && Object.keys(q.end).length; q.fin = 0; q.c = 5; q.end = q.end || {}; const first = !q.end[e]; q.end[e] = Date.now(); q.fr = e === 2 || e === 4 ? 1 : 0; if (hard) { q.hd = q.hd || {}; q.hd.final = Date.now(); }
    const g = !any ? 300 : first ? 100 : 20; this.xGive(p, g); const w = first ? this.sPrize(p) : null; markProf(); this.sState(p); this.sendTo(p, { t: 'x', k: 'sended', e, g, w });
  };
  R.sRace = function (p, t, id) { const rally = land(id) === 'canyon', rc = this.sF.rc = this.sF.rc || {}, l = rc[id] = rc[id] || [], old = l.find(q => q[0] === p.name); t = Math.round(t * 10) / 10; if (old && old[1] <= t) return; if (old) l.splice(l.indexOf(old), 1); l.push([p.name, t]); l.sort((a, b) => a[1] - b[1]); l.length = Math.min(l.length, 20); this.sSave(); this.broadcast({ t: 'x', k: 'srec', l: l.slice(0, 5), y: id }); if (l[0][0] === p.name) { this.sScore(p, 2); this.sys(rally ? `${p.name} — новый рекорд Каньонного ралли: ${t} с!` : `${p.name} — новый рекорд Карамельной гонки: ${t} с!`); } };
  R.everySecond = function (now) {
    o.everySecond.call(this, now); if (!this.S) return; this.sRoad(now); if (this.sSaveT && this.tickN % 7 === 0) { this.sSaveT = 0; this.sSave(); }
    for (const p of this.players.values()) { const s = prog(p); if (s.c !== 1 || !s.i || s.i >= STEPS.length - 1) continue; if (!this.sStep(p) && Math.min(STEPS[s.i].n, Math.floor(STEPS[s.i].v(p))) !== p.sPr) this.sState(p); }
    if ((this.sFix = (this.sFix | 0) + 1) % 30 === 0) for (const s of [...Object.values(this.S.sites), this.S.sky]) if (this.sNear(s, 60).length) for (const b of s.B) if (this.sPut(b)) this.broadcast({ t: 'blk', b: this.bpub(this.blocks.get(this.bkey(b[0], b[1], b[2]))) });
  };
  R.handle = function (ws, me, m, now) {
    if (m.t === 'dig' && this.S && Number.isFinite(m.x) && Number.isFinite(m.z) && this.sSite(m.x, m.z, 2)) { if (now - (me.cd.sdig || 0) > 1500) { me.cd.sdig = now; this.toast(me, 'Древнее место — копать нельзя'); } return; }
    const f = me.danceT, fw = me.cd.firework, r = o.handle.call(this, ws, me, m, now); if (this.S && this.S.run.final) { if (m.t === 'emote' && now - (me.cd.chr || 0) > 900) { me.cd.chr = now; this.sCheer(me, 1); } else if (m.t === 'firework' && me.cd.firework !== fw) this.sCheer(me, 3); } return r;
  };
  R.remove = function (ws) { const me = this.players.get(ws); o.remove.call(this, ws); if (me && this.S) for (const b in this.S.run) this.S.run[b].by.delete(me.id); };
  R.xMsg = function (me, m, now, busy) {
    if (typeof m.a !== 'string' || !/^q[a-z]/.test(m.a)) return o.xMsg.call(this, me, m, now, busy);
    if (!this.S) return; const cool = (k, ms) => { if (now - (me.cd['q' + k] || 0) < ms) return false; me.cd['q' + k] = now; return true; }, s = typeof m.b === 'string' && Object.hasOwn(this.S.sites, m.b) ? this.S.sites[m.b] : null;
    if (m.a === 'qintro') { const q = prog(me); if (!q.in) { q.in = 1; markProf(); } return; }
    if (m.a === 'qstate') { if (cool('state', 500)) this.sState(me); return; }
    if (busy) return;
    if (m.a === 'qtalk') { const [x, z] = this.S.npc; if (hyp(x - me.x, z - me.z) < 4.5 && cool('talk', 500)) this.sTalk(me); return; }
    if (process.env.DEBUG && m.a === 'qdbg') { if (m.c) { const q = prog(me); Object.assign(q, { c: m.c, i: m.i | 0 }); if (m.sh) q.sh = m.sh; if (m.trs) q.tr = m.trs; this.sState(me); } if (m.hp) for (const q of this.mobs.values()) if (q.kind === KIND) this.damageMob(q, m.hp, me, 0, 1); if (m.faint) this.faint(me, 'fall'); if (m.shs) { const q = prog(me); q.sh = Object.fromEntries(KEYS.slice(0, m.shs).map(k => [k, 1])); q.tr = m.trs ? q.sh : {}; q.end = m.end || {}; q.fin = 0; q.hd = {}; this.sState(me); } if (m.meet) { const k = this.sMeet(me, me.ry, m.meet); this.sEvs(); this.sendTo(me, { t: 'x', k: 'smeet', e: k }); } if (m.end1) { const r = this.S.run[m.end1]; if (r) r.end = Date.now(); } if (m.seq && this.S.run.autumn) this.sendTo(me, { t: 'x', k: 'dbgseq', seq: this.S.run.autumn.seq }); return; }
    if (m.a === 'qup') { const [x, z] = this.S.npc; if (hyp(x - me.x, z - me.z) < 6 && cool('up', 1500)) this.sUp(me, m.hard); return; }
    if (m.a === 'qdown') { const k = this.S.sky; if (hyp(k.x - me.x, k.z - me.z) < 20 && Math.abs(me.y - k.y) < 8 && cool('up', 1500)) { const r = this.S.run.final; if (r) { r.by.delete(me.id); this.sRun('final'); } this.sTp(me, 3, 5); } return; }
    if (m.a === 'qend') { if (cool('end', 800)) this.sEnding(me, int(m.e, 1, 4)); return; }
    if (m.a === 'qsea') { if (cool('sea', 700)) this.sendTo(me, { t: 'x', k: 'ssea', ...this.sSeaPub(me) }); return; }
    if (m.a === 'qev') { const e = this.S.ev && this.S.ev.get(m.id); if (e && cool('ev', 500)) this.sEvent(me, e); return; }
    if (!s) return;
    if (m.a === 'qgo') { if (hyp(s.ax - me.x, s.az - me.z) < 5.5 && cool('go', 800)) this.sGo(me, s, m.skip, m.hard); return; }
    const r = this.S.run[s.key]; if (!r) return;
    if (m.a === 'qquit') { if (r.by.delete(me.id)) { this.toast(me, 'Ты выходишь из испытания'); if (!r.by.size) this.sEnd(s.key); else this.sRun(s.key); } return; }
    if (!r.by.has(me.id)) return;
    if (m.a === 'qfind' && r.ph === 'clue') { if (hyp(r.at[0] - me.x, r.at[1] - me.z) > 3.2 || !cool('find', 500)) return; r.i++; this.sSay(r, { k: 'sclue', i: r.i, x: r.at[0], z: r.at[1], n: me.name }); if (r.i >= r.n) return this.sWin(s, r); this.sClue(s, r, r.at[0], r.at[1]); return this.sRun(s.key); }
    if (m.a === 'qnote' && r.ph === 'lights') { const i = int(m.i, 0, 5), q = s.stones[i]; if (!q || hyp(q[0] - me.x, q[2] - me.z) > 3.4 || !cool('note', 250)) return; this.sFlip(r, i); this.broadcast({ t: 'x', k: 'slit', b: s.key, i, l: r.lit }); if (r.lit.every(Boolean)) return this.sWin(s, r); return; }
    if (m.a === 'qans' && r.ph === 'quiz') { if (hyp(s.ax - me.x, s.az - me.z) > 9 || !cool('ans', 600) || m.q !== r.q[r.i]) return; const ok = int(m.i, 0, 2) === 0; if (ok) r.i++; else r.i = Math.max(0, r.i - 1); this.sSay(r, { k: 'sans', ok: ok ? 1 : 0, i: r.i, n: r.n, p: me.name }); if (r.i >= r.n) return this.sWin(s, r); if (!ok) { const l = Array.from({ length: 12 }, (_, i) => i).filter(q => !r.q.includes(q)); r.q[r.i] = pick(l); } return this.sRun(s.key); }
    if (m.a === 'qnote' && r.ph === 'song') {
      const i = int(m.i, 0, 4), q = s.stones[i]; if (!q || hyp(q[0] - me.x, q[2] - me.z) > 3.4 || !cool('note', 180)) return; if (r.show || now < (r.wait || 0)) return this.toast(me, 'Тсс! Сначала послушай пни'); this.broadcast({ t: 'x', k: 'snote', i });
      if (r.seq[r.pos] !== i) { r.show = now + 1900; this.sSay(r, { k: 'sbad' }); return; }
      if (++r.pos < r.seq.length) return; r.i++; if (r.i >= r.n) return this.sWin(s, r); r.seq.push(Math.random() * 5 | 0); r.show = now + 1700; this.sSay(r, { k: 'sgood', i: r.i, n: r.n }); return this.sRun(s.key);
    }
  };
  return { KEYS, SIDS, land, NEAR, GUARD, LANDS, prog, cnt, people, seaId };
};
