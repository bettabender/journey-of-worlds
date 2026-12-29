// Генератор бесконечного мира: один и тот же код на сервере и в браузере.
// По сиду строит рельеф во все стороны, биомы, моря и горы, а лес и камни — кусками (чанками) по требованию.
(function (root) {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const LD = typeof module !== 'undefined' && module.exports ? require('./lands.js') : root.LANDS_D; // ресурсы краёв
  const GD = typeof module !== 'undefined' && module.exports ? require('./garage.js') : root.GARAGE_D; // детали тюнинга
  const sm = t => t * t * (3 - 2 * t);

  function rng(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // биомы: центр в пространстве «температура × влажность», рельеф и растительность (палитры — в клиенте)
  // виды деревьев: 0 круглое, 1 ель, 2 цветущее, 3 кактус, 4 пальма, 5 леденец, 6 осеннее
  const BIOMES = [
    { key: 'meadow', name: 'Луга', t: .52, w: .5, hills: 1, dry: 0, forest: .52, trees: [0, 0, 2, 15, 16] },
    { key: 'autumn', name: 'Осенний лес', t: .43, w: .6, hills: 1.1, dry: -.01, forest: .44, trees: [6, 6, 6, 0, 15] },
    { key: 'snow', name: 'Снежные горы', t: .31, w: .47, hills: 1.6, dry: .03, forest: .5, trees: [1] },
    { key: 'desert', name: 'Пустыня', t: .69, w: .37, hills: .7, dry: .06, forest: .66, trees: [3, 3, 4] },
    { key: 'candy', name: 'Конфетный край', t: .62, w: .66, hills: .9, dry: 0, forest: .47, trees: [5, 5, 2] },
    // дальние края (от 300 м от центра): рельеф не меняют, только облик, лес и погоду
    { key: 'jungle', name: 'Джунгли', exotic: 1, forest: .3, trees: [8, 8, 4, 0] },
    { key: 'volcano', name: 'Вулканы', exotic: 1, forest: .7, trees: [10] },
    { key: 'mushroom', name: 'Грибной лес', exotic: 1, forest: .4, trees: [7, 7, 7, 2] },
    { key: 'ice', name: 'Ледяной край', exotic: 1, forest: .58, trees: [9, 9, 1] },
    { key: 'sakura', name: 'Сакуровая роща', exotic: 2, forest: .42, trees: [11, 11, 11, 2] },
    { key: 'crystal', name: 'Кристальная долина', exotic: 2, forest: .6, trees: [12, 12, 9] },
    { key: 'swamp', name: 'Болото', exotic: 2, forest: .45, trees: [13, 13, 0] },
    { key: 'canyon', name: 'Красный каньон', exotic: 2, forest: .72, trees: [3, 10, 3] },
    { key: 'savanna', name: 'Саванна', exotic: 2, forest: .66, trees: [14, 14, 4] },
    { key: 'lavender', name: 'Лавандовые поля', exotic: 2, forest: .62, trees: [0, 2, 11] },
  ];
  const NBASE = 5;
  const ADJ = ['Тихая', 'Сонная', 'Звёздная', 'Медовая', 'Ветреная', 'Лунная', 'Солнечная', 'Хрустальная', 'Дальняя', 'Туманная', 'Весёлая', 'Шёпотная'];
  const NOUN = ['долина', 'гавань', 'поляна', 'бухта', 'роща', 'гряда', 'лагуна', 'опушка', 'вершина', 'заводь'];
  function worldName(seed) {
    const r = rng(seed ^ 0x5bd1e995); r();
    return ADJ[Math.floor(r() * ADJ.length)] + ' ' + NOUN[Math.floor(r() * NOUN.length)];
  }

  // столкновение круга радиуса r (на высоте y) с препятствиями: кругами {x,z,r,top} и прямоугольниками {b:1,x0,x1,z0,z1,top}
  function collide(x, z, r, y, list, step = 0) {
    let hit = false, nx = 0, nz = 0, climb = false;
    for (const o of list) {
      if (y + (o.blk ? step : 0) > o.top || (o.bot !== undefined && y + 1.5 < o.bot)) continue;
      if (o.b) {
        const cx = clamp(x, o.x0, o.x1), cz = clamp(z, o.z0, o.z1);
        let dx = x - cx, dz = z - cz; const d = Math.hypot(dx, dz);
        if (d >= r) continue;
        if (d < 1e-6) {
          const l = x - o.x0, rr = o.x1 - x, t = z - o.z0, bb = o.z1 - z, m = Math.min(l, rr, t, bb);
          if (m === l) { dx = -1; dz = 0; x = o.x0 - r; } else if (m === rr) { dx = 1; dz = 0; x = o.x1 + r; }
          else if (m === t) { dx = 0; dz = -1; z = o.z0 - r; } else { dx = 0; dz = 1; z = o.z1 + r; }
          nx = dx; nz = dz; hit = true; continue;
        }
        x = cx + dx / d * r; z = cz + dz / d * r; nx = dx / d; nz = dz / d; hit = true;
      } else {
        const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), m = o.r + r;
        if (d >= m || d < 1e-6) continue;
        x = o.x + dx / d * m; z = o.z + dz / d * m; nx = dx / d; nz = dz / d; hit = true; if (!o.blk) climb = true; // деревья и скалы — круглые
      }
    }
    return { x, z, nx, nz, hit, climb };
  }

  // Радиус корпуса и высота от лап. Призрак движется отдельно.
  const bodies = [[.76,1.7],[.81,1.78],[.46,1.05],[.4,1.8],[.59,1.22],[.31,.8],
    [.57,1.1],[.76,2.1],[.4,1.6],[.4,1.8],[1.38,3.8],[.41,1.83],[.47,.85],[.31,.7],
    [.69,2.15],[.86,1.85],[.38,1.1],[.26,.45],[.8,2.68],[.42,1.1],[.35,.76],[.36,.74],[.49,1.02],[.26,.55],
    [.95,1.2],[.45,1.2],[1.05,1.45],[1.3,2.3],[1,1],[1.45,2.5],[1.1,1.5],[1.1,1.5], // 24–31 — транспорт
    [1.3,3.6],[2.6,4],[2.3,5], // 32 — снежный великан, 33 — кракен, 34 — пираты
    [1,1.2],[2.1,4],[1.6,2],[1,3],[1.1,1.5],[1,3.2],[1.7,1.2]]; // 41 — плот; // 40 — хранитель края; 35–39 — лодка, корабль, самолёт, шар, сани
  function mobBody(kind, baby, mounted = false) {
    const [r, h] = bodies[kind] || [.65, 1.5], scale = baby ? .55 : 1;
    return { r: r * scale, h: mounted ? Math.max(h, seatHeight(kind) + 1.5) : h * scale };
  }
  const seatHeight = k => ({ 1: 1.25, 6: .85, 7: 1.5, 14: 1.3, 15: 1.45, 18: 1.95, 24: .75, 25: .8, 26: .45, 27: 1.15, 28: .25, 29: 1.75, 30: .6, 31: .6, 35: .3, 36: 1.35, 37: .75, 38: .35, 39: .6, 41: .4 }[k] || 1.1);
  // Транспорт (виды мобов 24–31): скорость, бак, места для пассажиров, кузов, особенности
  const VEH = {
    24: { n: 'Тележка', cost: { wheel: 2, wood: 6 }, spd: 6.5, fuel: 0, seats: 3, cargo: 150, desc: 'Без мотора. Возит троих и полный кузов добра' },
    25: { n: 'Велосипед', cost: { wheel: 2, iron: 2 }, spd: 11, fuel: 0, seats: 0, cargo: 0, desc: 'Без бензина. Звонок — H' },
    26: { n: 'Машина «Жук»', cost: { wheel: 4, engine: 1, iron: 4, sand: 2 }, spd: 17, fuel: 100, seats: 1, cargo: 60, desc: 'Фары — L, клаксон — H' },
    27: { n: 'Грузовик', cost: { wheel: 6, engine: 2, iron: 8, wood: 4 }, spd: 13, fuel: 140, seats: 4, cargo: 600, desc: 'Четверо в кузове и гора ресурсов' },
    28: { n: 'Гоночный болид', cost: { wheel: 4, engine: 2, iron: 3, gold: 3 }, spd: 23, fuel: 80, seats: 0, cargo: 0, desc: 'Shift — нитро! Вне дороги вязнет' },
    29: { n: 'Монстр-трак', cost: { wheel: 4, engine: 2, iron: 6, rubber: 6 }, spd: 14, fuel: 120, seats: 1, cargo: 100, step: 2.4, climb: 1, desc: 'Огромные колёса, пробел — прыжок, едет по камням и склонам' },
    30: { n: 'Амфибия', cost: { wheel: 4, engine: 1, iron: 4, wood: 6 }, spd: 12, fuel: 100, seats: 2, cargo: 120, water: 1, desc: 'Едет по суше и плывёт по воде' },
    31: { n: 'Диско-кар', cost: { wheel: 4, engine: 1, iron: 4, gems: 5 }, spd: 12, fuel: 100, seats: 3, cargo: 0, desc: 'Цветомузыка — L, клаксон играет мелодию, пассажиры танцуют' },
  };
  // boat — нужная глубина под днищем; air — летает; hp — ломается и чинится без мотора
  Object.assign(VEH, {
    35: { n: 'Лодка', cost: { wood: 10 }, spd: 8.5, fuel: 0, seats: 2, cargo: 100, water: 1, boat: .45, hp: 1, desc: 'Собирай у воды. На островах спрятаны клады' },
    41: { n: 'Плот', cost: { wood: 14 }, spd: 6.5, fuel: 0, seats: 5, cargo: 300, water: 1, boat: .3, hp: 1, desc: 'Простой и вместительный: шестеро и гора груза. Проходит по мелководью' },
    36: { n: 'Парусный корабль', cost: { wood: 30, wool: 8, iron: 8 }, spd: 10.5, fuel: 0, seats: 5, cargo: 500, water: 1, boat: 1, hp: 1, desc: 'Пушка — F (стреляет туда, куда смотришь). Берегись пиратов и кракена' },
    37: { n: 'Самолёт', cost: { wheel: 3, engine: 2, iron: 8, wood: 8, wool: 4 }, spd: 27, fuel: 160, seats: 1, cargo: 60, air: 1, hp: 1, desc: 'Разгонись (W) и жми пробел — вверх, Shift — вниз. Садится и на воду' },
    38: { n: 'Воздушный шар', cost: { wool: 14, wood: 6, coal: 6 }, spd: 6.5, fuel: 100, seats: 3, cargo: 60, air: 1, hp: 1, desc: 'Пробел — вверх, Shift — вниз. Летит тихо и высоко' },
    39: { n: 'Сани Деда Мороза', cost: { wood: 10, wool: 4, gold: 4, gems: 10 }, spd: 18, fuel: 0, seats: 2, cargo: 150, air: 1, ny: 1, hp: 1, desc: 'Летят на волшебстве, без бензина! Пробел — вверх, Shift — вниз' },
  });
  for (const k of [26, 27, 28, 29, 30, 31]) VEH[k].tune = 1;
  // тюнинг: цена полного набора деталей машины t = { e мотор, t шины, s спойлер, n неон }
  const TUNE = { e: [{}, { iron: 4, copper: 3 }, { iron: 10, copper: 7, coal: 6 }, { iron: 16, copper: 10, coal: 12, gold: 6 }], t: [{}, { rubber: 6, iron: 2 }, { rubber: 6, copper: 4 }], s: [{}, { iron: 3 }, { iron: 3, gold: 3 }, { iron: 3 }, { iron: 5, gold: 2 }, { iron: 4, gold: 4 }, { iron: 3, copper: 1 }], n: { copper: 3, sand: 3 } };
  const tuneCost = t => { const c = {}; for (const p of [TUNE.e[t.e | 0], TUNE.t[t.t | 0], TUNE.s[t.s | 0], t.n ? TUNE.n : {}, t.k ? GD.cost(t.k) : {}]) for (const [k, n] of Object.entries(p)) c[k] = (c[k] || 0) + n; return c; };
  const PARTS = { wheel: { n: 'Колесо', cost: { rubber: 2, iron: 1 } }, engine: { n: 'Мотор', cost: { iron: 3, copper: 2, coal: 2 } }, fuel: { n: 'Канистра бензина', cost: { oil: 2 } } };
  function mobHits(x, y, z, body, o) {
    if (o.top <= y + (FLAT.has(o.k) ? .22 : .012) || o.bot >= y + body.h) return false;
    const dx = x - (o.b ? clamp(x, o.x0, o.x1) : o.x), dz = z - (o.b ? clamp(z, o.z0, o.z1) : o.z);
    const r = body.r + (o.b ? 0 : o.r);
    return dx * dx + dz * dz < r * r;
  }

  function makeWorld(seed, wide) {
    const WATER = 0, CH = 32;
    const hash = (x, y) => {
      let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 982451653)) | 0;
      h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    };
    const noise = (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi);
      const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    };
    const fbm = (x, y) => { let s = 0, a = .5, f = 1; for (let i = 0; i < 4; i++) { s += noise(x * f, y * f) * a; f *= 2; a *= .5; } return s / .9375; };

    const r0 = rng(seed);
    const F = { x: 0, z: (r0() < .5 ? -1 : 1) * 22, hl: 13, hw: 8, goalW: 3, gh: 2.5, gd: 1.8 };
    const portal = { x: 0, z: -Math.sign(F.z) * 5.4 };
    const inField = (x, z, pad = 0) => Math.abs(x - F.x) < F.hl + pad && Math.abs(z - F.z) < F.hw + pad;

    const G0 = .6, YARD = { x0: -31, x1: -17.5, z0: -4.5, z1: 4.5 }; // ровная площадка у начала мира: здесь был участок, земля и деревья вокруг остались прежними
    const inZone = (x, z, Z, pad = 0) => x > Z.x0 - pad && x < Z.x1 + pad && z > Z.z0 - pad && z < Z.z1 + pad;

    // постоянные препятствия у точки появления
    const fixed = [
      { x: 0, z: 0, r: .9, top: G0 + 1.2 },
      { x: portal.x - 1.45, z: portal.z, r: .32, top: 9 }, { x: portal.x + 1.45, z: portal.z, r: .32, top: 9 },
    ];
    // ворота: штанги (о них бьётся и мяч) и сетка (мяч сервер обсчитывает отдельно, в 3D)
    for (const side of [-1, 1]) {
      const gx = F.x + side * F.hl, bx = gx + side * F.gd;
      for (const s of [-1, 1]) fixed.push({ x: gx, z: F.z + s * F.goalW, r: .14, top: G0 + F.gh + .15, post: 1 });
      fixed.push({ b: 1, x0: Math.min(bx, bx + side * .15), x1: Math.max(bx, bx + side * .15), z0: F.z - F.goalW, z1: F.z + F.goalW, top: G0 + F.gh, net: 1 });
      for (const s of [-1, 1]) fixed.push({ b: 1, x0: Math.min(gx, bx), x1: Math.max(gx, bx), z0: F.z + s * F.goalW - .06, z1: F.z + s * F.goalW + .06, top: G0 + F.gh, net: 1 });
    }

    // биомы плавно перетекают друг в друга
    const fbm2 = (x, y) => (noise(x, y) * .5 + noise(x * 2, y * 2) * .25) / .75; // гладкий шум: крупные пятна без крошек
    const NB = BIOMES.length, EXC = [.3, .43, .57, .7], EXB = [1, 3, 5, 7, 9, 11].map(v => v / 12);
    // Рельеф держится на прежней карте: облик края поменялся, а земля под постройками — нет.
    function landW(x, z) {
      const t = fbm(x * .0032 + 100, z * .0032 - 40), w = fbm(x * .0032 - 60, z * .0032 + 90), d = [0, 0, 0, 0, 0]; let dm = 9, s = 0;
      for (let i = 0; i < NBASE; i++) { d[i] = (t - BIOMES[i].t) ** 2 + (w - BIOMES[i].w) ** 2; if (d[i] < dm) dm = d[i]; }
      for (let i = 0; i < NBASE; i++) s += d[i] = Math.exp(-(d[i] - dm) / .004);
      for (let i = 0; i < NBASE; i++) d[i] /= s;
      return d;
    }
    const LF = .0028, LE = .0021, LQ = .0015, LT = .52; // размер краёв: сами края, дальние земли, их виды и порог
    // Мир растянут: края в LK раз шире, а начало пути приходится на середину большого луга. Рельеф, города и дома от этого не меняются.
    const LK = wide === false ? 1 : 3.5; let LX = 0, LZ = 0;
    if (LK > 1) { // середина луга на прежней карте: чем больше чистого луга вокруг, тем лучше
      const RING = [[0, 0]]; for (let i = 0; i < 8; i++) { const a = i * .785; RING.push([Math.cos(a) * 45, Math.sin(a) * 45], [Math.cos(a) * 90, Math.sin(a) * 90]); }
      let bs = -9; for (let i = -15; i <= 15; i++) for (let j = -15; j <= 15; j++) { let s = -Math.hypot(i, j) * .004; for (const [a, b] of RING) s += nearW(i * 40 + a, j * 40 + b)[0] / 17; if (s > bs) { bs = s; LX = i * 40; LZ = j * 40; } }
    }
    function nearW(x, z) { // пять ближних краёв
      const t = fbm2(x * LF + 100, z * LF - 40), w = fbm2(x * LF - 60, z * LF + 90);
      const d = []; for (let i = 0; i < NBASE; i++) d.push((t - BIOMES[i].t) ** 2 + (w - BIOMES[i].w) ** 2);
      const dm = Math.min(...d), bw = d.map(v => Math.exp(-(v - dm) / .004)), s = bw.reduce((a, b) => a + b, 0);
      for (let i = 0; i < NBASE; i++) bw[i] /= s; return bw;
    }
    function biomeW(x, z) {
      const far = sm(clamp((Math.hypot(x, z) / LK - 300) / 120, 0, 1)); x = LX + x / LK; z = LZ + z / LK; const bw = nearW(x, z);
      let e = 0; if (far > 0) e = far * sm(clamp((fbm2(x * LE + 300, z * LE - 200) - LT) / .06, 0, 1));
      let e2 = 0; if (far > 0 && e < 1) e2 = far * (1 - e) * sm(clamp((fbm2(x * LE - 900, z * LE + 400) - LT - .01) / .06, 0, 1));
      const out = bw.map(v => v * (1 - e - e2)), qa = [0, 0, 0, 0], qb = [0, 0, 0, 0, 0, 0];
      if (e > 0) {
        const q = fbm2(x * LQ - 500, z * LQ + 700), qd = EXC.map(c => Math.exp(-((q - c) ** 2) / .0025)), qs = qd.reduce((a, b) => a + b, 0);
        qd.forEach((v, i) => qa[i] = v / qs * e);
      }
      if (e2 > 0) {
        const q = 1 / (1 + Math.exp(-(fbm2(x * LQ + 210, z * LQ - 830) - .5) / .09)), qd = EXB.map(c => Math.exp(-((q - c) ** 2) / .003)), qs = qd.reduce((a, b) => a + b, 0);
        qd.forEach((v, i) => qb[i] = v / qs * e2);
      }
      out.push(...qa, ...qb); return out;
    }
    function biomeAt(x, z) { const w = biomeW(x, z); let bi = 0; for (let i = 1; i < NB; i++) if (w[i] > w[bi]) bi = i; return bi; }

    // раскопки лопатой: сдвиги высоты в узлах сетки DG×DG (совпадает с сеткой рельефа)
    const DG = 2, digs = new Map();
    const digNode = (x, z) => [Math.round(x / DG), Math.round(z / DG)];
    function digAt(x, z) {
      if (!digs.size) return 0;
      const fx = x / DG, fz = z / DG, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
      const g = (a, b) => digs.get(a + ',' + b) || 0;
      return g(i, j) * (1 - u) * (1 - v) + g(i + 1, j) * u * (1 - v) + g(i, j + 1) * (1 - u) * v + g(i + 1, j + 1) * u * v;
    }
    // земля выравнивается под постройками (level.js): сдвиг в тех же узлах, но отдельно от раскопок — ямы и слои земли от него не зависят
    const levs = new Map();
    function levAt(x, z) {
      if (!levs.size) return 0;
      const fx = x / DG, fz = z / DG, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, g = (a, b) => levs.get(a + ',' + b) || 0;
      return g(i, j) * (1 - u) * (1 - v) + g(i + 1, j) * u * (1 - v) + g(i, j + 1) * (1 - u) * v + g(i + 1, j + 1) * u * v;
    }
    const wild = (x, z, bw) => baseHeight(x, z, bw) + digAt(x, z); // без выравнивания: по этой высоте растёт лес, и его состав не зависит от построек
    function height(x, z, bw) { return wild(x, z, bw) + levAt(x, z); }
    // Деревья, камни, кусты и жилы вокруг сдвинутых узлов встают на новую землю. Возвращает куски, где что-то сдвинулось
    function setLevs(list) {
      const touch = new Set(), out = new Set();
      for (const [i, j, v] of list) { const k = i + ',' + j; if (v) levs.set(k, v); else levs.delete(k); for (const a of [-1, 0]) for (const b of [-1, 0]) touch.add(Math.floor((i + a) * DG / CH) + ',' + Math.floor((j + b) * DG / CH)); }
      digRevision++;
      for (const key of touch) { const c = cache.get(key); if (!c) continue;
        const fit = q => { const n = levAt(q.x, q.z), d = n - (q.lev || 0); if (Math.abs(d) < .001) return 0; q.lev = n; q.y += d; out.add(key); return d; };
        const by = new Map(); for (const q of [...c.trees, ...c.rocks]) { const d = fit(q); if (d) by.set(q.key, d); }
        for (const q of c.bushes) fit(q); for (const q of c.made() || []) fit(q);
        if (by.size) for (const o of c.obs) { const d = o.tr && by.get(o.tr); if (d) { o.top += d; if (o.gy !== undefined) o.gy += d; } }
      }
      return out;
    }
    // Диагональ совпадает с двумя треугольниками ячейки в buildChunk.
    function meshHeight(x, z) {
      const i = Math.floor(x / DG), j = Math.floor(z / DG), u = x / DG - i, v = z / DG - j;
      const h = (a, b) => height((i + a) * DG, (j + b) * DG);
      return u + v <= 1 ? h(0, 0) * (1 - u - v) + h(1, 0) * u + h(0, 1) * v
        : h(1, 1) * (u + v - 1) + h(1, 0) * (1 - v) + h(0, 1) * (1 - u);
    }
    function fireBase(gx, gy, gz, below) {
      const x = (gx + .5) * BS, z = (gz + .5) * BS, y = gy * BS;
      if (below && !below.open) {
        const boxes = [].concat(blockBox(gx, gy - 1, gz, below.k, below.c));
        const top = Math.max(...boxes.map(b => b.top));
        if (top >= meshHeight(x, z) - .025) return { y: top, dx: 0, dz: 0, supported: true };
      }
      const c = meshHeight(x, z), r = .43;
      const dx = (meshHeight(x + r, z) - meshHeight(x - r, z)) / (2 * r);
      const dz = (meshHeight(x, z + r) - meshHeight(x, z - r)) / (2 * r);
      // На перегибе опираемся на верхние точки. Наклон задаётся плоскостью поленьев.
      let base = c;
      for (const i of [-r, 0, r]) for (const j of [-r, 0, r])
        base = Math.max(base, meshHeight(x + i, z + j) - dx * i - dz * j);
      return { y: base, dx, dz, supported: false, valid: Math.abs(y - c) <= BS * 1.5 && Math.hypot(dx, dz) <= 1.05 && base - c < .28 };
    }
    let digRevision = 0;
    function fitBed(b) {
      if (b.bedRev === digRevision) return b.bedY;
      const a = (b.c | 0) * Math.PI / 2, dx = Math.round(Math.sin(a)), dz = Math.round(Math.cos(a));
      const direction = b.k === 36 ? .5 : -.5;
      const x = (b.x + .5 + direction * dx) * BS, z = (b.z + .5 + direction * dz) * BS;
      let y = b.y * BS;
      for (const u of [-.53, 0, .53]) for (const v of [-1.12, -.56, 0, .56, 1.12])
        y = Math.max(y, meshHeight(x + v*dx + u*dz, z + v*dz - u*dx) - .035);
      b.bedRev = digRevision; b.bedY = y;
      if (b.obs) { b.obs.bot = y; b.obs.top = y + .6; }
      return y;
    }
    function fitFire(b, below) {
      if (b.fitRev === digRevision && b.support === below && b.supportOpen === !!below?.open) return b.fit;
      b.fitRev = digRevision; b.support = below; b.supportOpen = !!below?.open;
      const f = b.fit = fireBase(b.x, b.y, b.z, below);
      if (!f.supported && !f.valid && Math.abs(f.y - b.y * BS) > 2 * BS) {
        f.y = b.y * BS; f.dx = f.dz = 0;
      }
      if (b.obs) { b.obs.bot = f.y; b.obs.top = f.y + .5; }
      return f;
    }
    // трещины земли в краю вулканов: узкие извилистые разломы, в них течёт лава
    function crackAt(x, z, bw, d) {
      if ((d ?? Math.hypot(x, z)) < 90) return 0;
      const n = fbm(x * .021 + 33, z * .021 - 17), c = 1 - Math.abs(n - .5) / .0065; if (c <= 0) return 0;
      const vol = (bw || biomeW(x, z))[6] || 0; if (vol < .4) return 0;
      const seg = fbm(x * .03 + 7, z * .03 + 3); if (seg < .44) return 0; // разлом прерывается — отдельные трещины
      return sm(clamp(c * 1.6, 0, 1)) * 2.6 * sm(clamp((vol - .4) / .25, 0, 1));
    }
    function baseHeight(x, z, bw) {
      let hills = 0, dry = 0;
      const bb = landW(x, z);
      for (let i = 0; i < NBASE; i++) { hills += bb[i] * BIOMES[i].hills; dry += bb[i] * BIOMES[i].dry; }
      let h = (fbm(x * .006 + 11, z * .006 + 7) - .47 + dry) * 26;          // материки и моря
      h += Math.max(0, fbm(x * .018 + 3, z * .018 - 5) - .52) * 40 * hills; // горы
      h += (fbm(x * .07, z * .07) - .5) * 1.8 * hills;                     // мелкий рельеф
      if (h < -2.5) { // острова в открытом море
        const isl = Math.max(0, fbm(x * .022 + 77, z * .022 - 31) - .64) * 95, deep = sm(clamp((-h - 2.5) / 3, 0, 1));
        if (isl > 0) h += Math.min(isl, -h + 2.2 + isl * .15) * deep;
      }
      const d = Math.hypot(x, z);
      const near = 1 - sm(clamp((d - 35) / 45, 0, 1));                      // суша вокруг точки появления
      if (near > 0) h = h * (1 - near) + Math.max(.45, .6 + (h - .6) * .25) * near;
      const flat = (k) => { h = G0 + (h - G0) * k; };
      flat(sm(clamp((d - 7) / 7, 0, 1)));                                   // площадь с костром
      flat(sm(clamp(Math.max(Math.abs(x - F.x) - F.hl - 3, Math.abs(z - F.z) - F.hw - 2) / 7, 0, 1))); // поле
      flat(sm(clamp(Math.max(x - YARD.x1 - 1, YARD.x0 - 2 - x, Math.abs(z) - 6) / 6, 0, 1))); // площадка
      if (h < -.15) h -= 2.8 * sm(clamp((-h - .15) / 1.3, 0, 1));            // берег круче, вода глубже: корабль встаёт у самого берега
      return h - crackAt(x, z, bw, d);
    }
    let flood = 0; // наводнение поднимает воду
    // вода — там, где природный рельеф ниже уровня воды; выкопанная на суше яма остаётся сухой
    const ground = (x, z) => {
      const h = houseAt(x, z), b = baseHeight(x, z), p = pondAt(x, z);
      const g = p ? p.w - p.d : (digs.size && digAt(x, z) !== 0 || levs.size && levAt(x, z) !== 0 ? meshHeight(x, z) : b);
      return Math.max(g, b < flood - .35 ? flood - .55 : -99, p && p.d > .9 ? p.w - .55 : -99, h ? h.fy : -99);
    };
    const wet = (x, z, d = .35) => baseHeight(x, z) < flood - d || (pondAt(x, z)?.d || 0) > d;
    // рыбачить можно в море, в затопленных местах и в залитых водой ямах
    const fishable = (x, z) => baseHeight(x, z) < -.15 || wet(x, z, .1) || (digs.size && digAt(x, z) !== 0 && height(x, z) < flood - .2);

    // деревья и камни генерируются кусками по CH×CH и запоминаются

    // ===== города и деревни: дома стоят на рельефе, высоту земли не меняют =====
    const REG = 320, tcache = new Map(); let noHouse = new Set();
    const VNAME = [['Берёзовка', 'Birchwood'], ['Сосновка', 'Pinewood'], ['Медовка', 'Honeyfield'], ['Малиновка', 'Raspberry Hill'], ['Ясновка', 'Brightwater'], ['Клёновка', 'Maplewood'], ['Дубовка', 'Oakvale'], ['Лисовка', 'Foxden'], ['Рыбачье', 'Fishhaven'], ['Тихоречье', 'Quietbrook'], ['Ромашкино', 'Daisyfield'], ['Ветрово', 'Windmere'], ['Каменка', 'Stonebrook'], ['Подсолнухово', 'Sunflower Vale'], ['Звёздное', 'Starfall'], ['Лунное', 'Moonglade']];
    const TNAME = [['Солнцеград', 'Sunhold'], ['Ясногорск', 'Brightmount'], ['Звездоград', 'Starhaven'], ['Белокаменск', 'Whitestone'], ['Радужный', 'Rainbow City'], ['Новоград', 'Newbridge'], ['Златогорск', 'Goldcrest'], ['Лазурный', 'Port Azure']];
    function houseBoxes(h) {
      const T = .3, top = h.fy + (h.H || 3), bot = h.lo - 2, out = [], g = .8, B = (x0, x1, z0, z1) => out.push({ b: 1, x0, x1, z0, z1, top, bot, house: 1 });
      const mx = (h.x0 + h.x1) / 2, mz = (h.z0 + h.z1) / 2;
      if (h.side === 1) { B(h.x0, h.x0 + T, h.z0, mz - g); B(h.x0, h.x0 + T, mz + g, h.z1); } else B(h.x0, h.x0 + T, h.z0, h.z1);
      if (h.side === 0) { B(h.x1 - T, h.x1, h.z0, mz - g); B(h.x1 - T, h.x1, mz + g, h.z1); } else B(h.x1 - T, h.x1, h.z0, h.z1);
      if (h.side === 3) { B(h.x0, mx - g, h.z0, h.z0 + T); B(mx + g, h.x1, h.z0, h.z0 + T); } else B(h.x0, h.x1, h.z0, h.z0 + T);
      if (h.side === 2) { B(h.x0, mx - g, h.z1 - T, h.z1); B(mx + g, h.x1, h.z1 - T, h.z1); } else B(h.x0, h.x1, h.z1 - T, h.z1);
      return out;
    }
    function houseRoof(h, bi) {
      const w = h.x1 - h.x0, d = h.z1 - h.z0, alongX = w >= d;
      const flat = [3, 12, 13].includes(bi), angle = [5, 11].includes(bi) ? .78 : .6;
      const eave = h.fy + h.H, half = Math.min(w, d) / 2;
      return { flat, alongX, angle, half, eave, ridge: eave + half * Math.tan(angle) + .08 };
    }
    function roofHeight(h, x, z) {
      const r = h.roof, over = r.flat ? .15 : .3;
      if (x < h.x0 - over || x > h.x1 + over || z < h.z0 - over || z > h.z1 + over) return null;
      if (r.flat) {
        const parapet = x <= h.x0 + .3 || x >= h.x1 - .3 || z <= h.z0 + .3 || z >= h.z1 - .3;
        return r.eave + (parapet ? .725 : .3);
      }
      const run = Math.abs(r.alongX ? z - h.z : x - h.x);
      return r.ridge - run * Math.tan(r.angle) + .08 / Math.cos(r.angle);
    }
    function houseAtRoof(x, z) {
      const t = townOf(x, z); if (!t) return null;
      for (const h of t.houses) if (x >= h.x0 - .3 && x <= h.x1 + .3 && z >= h.z0 - .3 && z <= h.z1 + .3 && !noHouse.has(h.id) && roofHeight(h, x, z) !== null) return h;
      return null;
    }
    function houseLevel(h, y) { return h.fl === 2 && y >= h.upper - .15 ? 1 : 0; }
    function houseInterior(h, x, y, z) {
      return !!h && x > h.x0 + .29 && x < h.x1 - .29 && z > h.z0 + .29 && z < h.z1 - .29 &&
        y >= h.fy - .18 && y < h.fy + h.H - .3;
    }
    function houseFixtures(h) {
      const vert = h.side < 2;
      const inward = h.side % 2 === 0 ? 1 : -1;
      const x = h.x - (vert ? inward * (h.x1 - h.x0) / 2 : 0);
      const z = h.z - (!vert ? inward * (h.z1 - h.z0) / 2 : 0);
      return {
        stairs: { x: x + (vert ? inward * 1.15 : 0), z: z + (vert ? 0 : inward * 1.15) },
        ladder: { x, z, dx: vert ? inward : 0, dz: vert ? 0 : inward }
      };
    }
    const doorOf = h => { const mx = (h.x0 + h.x1) / 2, mz = (h.z0 + h.z1) / 2; return h.side === 0 ? [h.x1 + .8, mz] : h.side === 1 ? [h.x0 - .8, mz] : h.side === 2 ? [mx, h.z1 + .8] : [mx, h.z0 - .8]; };
    function town(rx, rz) {
      const key = rx + ',' + rz; if (tcache.has(key)) return tcache.get(key);
      let t = null;
      const r = rng((Math.imul(rx, 2246822519) ^ Math.imul(rz, 3266489917) ^ Math.imul(seed, 668265263) ^ 0x7a3) | 0);
      const p = r(), cx = rx * REG + 70 + r() * (REG - 140), cz = rz * REG + 70 + r() * (REG - 140), nr = r();
      if (p < .5 && Math.hypot(cx, cz) > 170) {
        const big = p < .14, bw = biomeW(cx, cz), h = baseHeight(cx, cz, bw);
        let bi = 0; for (let j = 1; j < NB; j++) if (bw[j] > bw[bi]) bi = j;
        let mn = 1e9, mx = -1e9; for (let a = 0; a < 6.28; a += .8) for (const d of [0, 4, 8]) { const y = baseHeight(cx + Math.cos(a) * d, cz + Math.sin(a) * d); mn = Math.min(mn, y); mx = Math.max(mx, y); }
        if (h > 1 && h < 16 && bw[6] < .4 && mn > .7 && mx - mn < 2.2) {
          const nm = (big ? TNAME : VNAME)[Math.floor(nr * (big ? TNAME : VNAME).length)];
          t = { id: key, x: cx, z: cz, y: h, big: big ? 1 : 0, bi, R: big ? 64 : 40, name: nm[0], en: nm[1], houses: [] };
          const n = big ? 28 : 12;
          for (let i = 0; i < n * 5 && t.houses.length < n; i++) {
            const ring = big ? i % 3 : i & 1, a = r() * 6.283, d = (big ? [18, 31, 44][ring] : [15, 25][ring]) + r() * 6;
            const w = 5 + Math.floor(r() * (big ? 5 : 3)), dd = 5 + Math.floor(r() * (big ? 3 : 2)), k = Math.floor(r() * 4), ch = r(), fl = r() < (big ? .55 : .25) ? 2 : 1;
            const hx = cx + Math.cos(a) * d, hz = cz + Math.sin(a) * d, vx = cx - hx, vz = cz - hz;
            const side = Math.abs(vx) > Math.abs(vz) ? (vx > 0 ? 0 : 1) : (vz > 0 ? 2 : 3);
            const x0 = hx - w / 2, x1 = hx + w / 2, z0 = hz - dd / 2, z1 = hz + dd / 2;
            if (t.houses.some(o => x0 < o.x1 + 3 && x1 > o.x0 - 3 && z0 < o.z1 + 3 && z1 > o.z0 - 3)) continue;
            let lo = 1e9, hi = -1e9; for (const fx of [0, .5, 1]) for (const fz of [0, .5, 1]) { const y = baseHeight(x0 + (x1 - x0) * fx, z0 + (z1 - z0) * fz); lo = Math.min(lo, y); hi = Math.max(hi, y); }
            if (lo < .7 || hi - lo > 1.1) continue;
            const hs = { id: key + ':' + i, x0, x1, z0, z1, x: hx, z: hz, fy: hi + .08, lo, side, k, ch, fl, H: fl === 2 ? 5.6 : 3, shop: t.houses.length === 0 ? 1 : 0 };
            hs.boxes = houseBoxes(hs);
            hs.door = doorOf(hs);
            hs.roof = houseRoof(hs, bi);
            if (!hs.roof.flat) { // треугольные стены-фронтоны под крышей тоже твёрдые
              const r = hs.roof, T = .3, G = (x0, x1, z0, z1) => hs.boxes.push({ b: 1, x0, x1, z0, z1, top: r.ridge, bot: r.eave - .05, house: 1, gable: 1 });
              if (r.alongX) { G(x0, x0 + T, z0, z1); G(x1 - T, x1, z0, z1); } else { G(x0, x1, z0, z0 + T); G(x0, x1, z1 - T, z1); }
            }
            hs.upper = hs.fy + 3.03;
            hs.fixtures = houseFixtures(hs);
            t.houses.push(hs);
          }
          if (t.houses.length < 3) t = null;
          else {
            let dl = null, dv = -1; Object.defineProperty(t, 'deco', { get() { if (dv !== nhRev) { dv = nhRev; dl = townDeco(t); } return dl; } }); // считается, когда город рядом
          }
        }
      }
      tcache.set(key, t); return t;
    }
    let tlX = NaN, tlZ = NaN, tl = null; // спрашивают почти всегда про один и тот же район
    const townOf = (x, z) => { const a = Math.floor(x / REG), b = Math.floor(z / REG); if (a !== tlX || b !== tlZ) { tl = town(a, b); tlX = a; tlZ = b; } return tl; };
    const townAt = (x, z, pad = 0) => { const t = townOf(x, z); return t && Math.hypot(t.x - x, t.z - z) < t.R + pad ? t : null; };
    const houseRaw = (x, z) => { const t = townOf(x, z); if (!t) return null; for (const h of t.houses) if (x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1) return h; return null; };
    const houseAt = (x, z) => { const h = houseRaw(x, z); return h && !noHouse.has(h.id) ? h : null; };
    // ---------- улицы: сеть дорог между домами, у каждой двери — своя дорожка к ближайшей улице ----------
    // Считается один раз, когда город понадобился. list: { p: точки, w: ширина, t: 0 улица · 1 дорожка к двери, id: дом }, spots: площади, gates: въезды
    let nhRev = 0;
    function townNet(t) {
      if (t.net) return t.net; const big = t.big, G = 1.5, Rn = t.R + 7, n = Math.ceil(Rn * 2 / G), ox = t.x - Rn, oz = t.z - Rn, N = n * n, r = rng((Math.imul(Math.round(t.x), 73856093) ^ Math.imul(Math.round(t.z), 19349663) ^ seed) | 0);
      const cost = new Float32Array(N), road = new Uint8Array(N), K = (x, z) => { const i = Math.floor((x - ox) / G), j = Math.floor((z - oz) / G); return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i; }, at = k => [ox + (k % n + .5) * G, oz + (Math.floor(k / n) + .5) * G], P0 = big ? 10 : 7.5;
      const m = Math.ceil(n / 4) + 2, hs = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) hs[j * m + i] = baseHeight(ox + i * 4 * G, oz + j * 4 * G);
      for (let k = 0; k < N; k++) { const [x, z] = at(k), u = k % n / 4, v = Math.floor(k / n) / 4, i = u | 0, j = v | 0, a = u - i, b = v - j, h = (hs[j * m + i] * (1 - a) + hs[j * m + i + 1] * a) * (1 - b) + (hs[j * m + m + i] * (1 - a) + hs[j * m + m + i + 1] * a) * b, d = Math.hypot(x - t.x, z - t.z); cost[k] = h < .8 || d > Rn ? 1e6 : 1 + fbm(x * .11 + 40, z * .11 - 17) * (big ? 1.2 : 2.6) + (d < 3.4 ? 1e6 : 0); }
      for (const h of t.houses) for (let x = h.x0 - 2.6; x < h.x1 + 2.6 + G; x += G / 2) for (let z = h.z0 - 2.6; z < h.z1 + 2.6 + G; z += G / 2) { const k = K(x, z); if (k < 0) continue; const [cx, cz] = at(k), e = Math.max(h.x0 - cx, cx - h.x1, h.z0 - cz, cz - h.z1); if (e < .7) cost[k] = Math.max(cost[k], 5e4); else if (e < 1.7) cost[k] = Math.max(cost[k], 5); }
      // поиск самого дешёвого пути; to — номер клетки или -1: до ближайшей готовой улицы
      const D = new Float32Array(N), from = new Int32Array(N), HK = new Int32Array(N * 9), HV = new Float32Array(N * 9);
      const find = (a, to) => {
        if (a < 0) return null; D.fill(1e9); let hn = 0; const push = (k, v) => { let i = hn++; while (i) { const p = (i - 1) >> 1; if (HV[p] <= v) break; HK[i] = HK[p]; HV[i] = HV[p]; i = p; } HK[i] = k; HV[i] = v; };
        const tx = to < 0 ? 0 : to % n, tz = to < 0 ? 0 : Math.floor(to / n), est = k => to < 0 ? 0 : Math.hypot(k % n - tx, Math.floor(k / n) - tz) * .45; D[a] = 0; from[a] = -1; push(a, est(a));
        while (hn) {
          const k = HK[0], v = HV[0], lk = HK[--hn], lv = HV[hn]; { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= hn) break; if (c + 1 < hn && HV[c + 1] < HV[c]) c++; if (HV[c] >= lv) break; HK[i] = HK[c]; HV[i] = HV[c]; i = c; } HK[i] = lk; HV[i] = lv; }
          if (v > D[k] + est(k) + .001) continue; if (to < 0 ? road[k] : k === to) { const l = []; for (let q = k; q >= 0; q = from[q]) l.push(q); return l.reverse(); }
          const i = k % n, j = (k / n) | 0; for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const x = i + dx, z = j + dz; if (x < 0 || z < 0 || x >= n || z >= n) continue; const q = z * n + x, c = D[k] + (road[q] ? .45 : cost[q]) * (dx && dz ? 1.414 : 1); if (c < D[q]) { D[q] = c; from[q] = k; push(q, c + est(q)); } }
        }
        return null;
      };
      const smooth = l => { let p = l.filter((q, i) => i === 0 || i === l.length - 1 || i % 3 === 0); for (let s = 0; s < 3; s++) { const o = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const [ax, az] = p[i], [bx, bz] = p[i + 1]; o.push([ax * .75 + bx * .25, az * .75 + bz * .25], [ax * .25 + bx * .75, az * .25 + bz * .75]); } o.push(p[p.length - 1]); p = o; } return p.map(q => [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100]); };
      const list = [], spots = [], gates = [], bad = l => l.some(k => cost[k] > 1e4);
      const lay = (l, w, first, last) => { const p = l.map(at); if (first) p[0] = first; if (last) p[p.length - 1] = last; const s = smooth(p); list.push({ p: s, w, t: 0 }); for (const k of l) road[k] = 1; return s; };
      for (let k = 0; k < N; k++) { const [x, z] = at(k); if (Math.hypot(x - t.x, z - t.z) < P0 - 1) road[k] = 1; }
      const best = (a, R0, R1, sp = .3) => { let bk = -1, bv = 1e9; for (let i = 0; i < 14; i++) { const q = a + (r() - .5) * sp * 2, d = R0 + r() * (R1 - R0), k = K(t.x + Math.cos(q) * d, t.z + Math.sin(q) * d); if (k >= 0 && cost[k] < bv) { bv = cost[k]; bk = k; } } return bv < 1e4 ? bk : -1; };
      const W0 = big ? 3.6 : 2.8, a0 = r() * 6.283, ng = big ? 4 : 2 + (r() < .5 ? 1 : 0);
      for (let i = 0; i < ng; i++) { // улицы от площади к въездам
        const a = a0 + i / ng * 6.283 + (r() - .5) * .5, k = best(a, t.R - 1, t.R + 3, .35); if (k < 0) continue; const e = at(k), ea = Math.atan2(e[1] - t.z, e[0] - t.x), l = find(k, K(t.x + Math.cos(ea) * (P0 - 1.6), t.z + Math.sin(ea) * (P0 - 1.6))); if (!l || bad(l)) continue; const q = [t.x + (at(l[l.length - 1])[0] - t.x) * .8, t.z + (at(l[l.length - 1])[1] - t.z) * .8], s = lay(l, W0, null, Math.hypot(at(l[l.length - 1])[0] - t.x, at(l[l.length - 1])[1] - t.z) < P0 + 1 ? q : null);
        gates.push({ x: e[0], z: e[1], a: Math.atan2(s[4][0] - s[0][0], s[4][1] - s[0][1]), w: W0 });
      }
      const loop = (R0, R1, nn, w, arc = 1) => { const c = []; for (let i = 0; i < nn; i++) { const k = best(a0 + .4 + i / nn * 6.283 * arc, R0, R1, .22); if (k >= 0) c.push(k); } const e = arc === 1 ? c.length : c.length - 1; for (let i = 0; i < e; i++) { const l = find(c[i], c[(i + 1) % c.length]); if (!l || bad(l)) continue; const nw = l.map((k, q) => !road[k] || q && !road[l[q - 1]] || q < l.length - 1 && !road[l[q + 1]]); for (let q = 0; q < l.length;) { if (!nw[q]) { q++; continue; } let z = q; while (z < l.length && nw[z]) z++; if (z - q > 1) { lay(l.slice(q, z), w); list[list.length - 1].cut = 1; } q = Math.max(z, q + 1); } } return c; };
      const ringK = big ? loop(24, 29, 9, 3) : loop(18, 23, 6, 2.2, .7); if (big) loop(39, 44, 8, 2.4, .45 + r() * .25);
      for (const k of ringK) { const [x, z] = at(k), f = Math.min(...t.houses.map(h => Math.max(h.x0 - x, x - h.x1, h.z0 - z, z - h.z1))); if (big && f > 2.6 && Math.hypot(x - t.x, z - t.z) > 18) spots.push({ x, z, f }); } // маленькая площадь с памятником
      spots.sort((a, b) => b.f - a.f); spots.length = Math.min(spots.length, 1); for (const s of spots) { s.r = Math.min(5, s.f + .9); }
      for (const h of t.houses.slice().sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z))) { // дорожки к дверям
        const s = h.side, o = [s === 0 ? 1 : s === 1 ? -1 : 0, s === 2 ? 1 : s === 3 ? -1 : 0], d = h.door, f = [d[0] + o[0] * 1.3, d[1] + o[1] * 1.3], st = [d[0] - o[0] * .75, d[1] - o[1] * .75], l = find(K(f[0], f[1]), -1); let p;
        if (l) { p = l.map(at); const e = p[p.length - 1]; p[0] = f; p = smooth(p); p.unshift(d); void e; } else p = [d, f]; p.unshift(st); list.push({ p, w: big ? 1.5 : 1.3, t: 1, id: h.id, end: l ? l[l.length - 1] : -1 });
      }
      for (let pass = 0; pass < 3; pass++) for (let i = list.length - 1; i >= 0; i--) { // тупики, где нет ни домов, ни перекрёстков, убираем
        const l = list[i]; if (!l.cut) continue; const joined = q => Math.hypot(q[0] - t.x, q[1] - t.z) < P0 + 1 || spots.some(s => Math.hypot(q[0] - s.x, q[1] - s.z) < s.r) || list.some(o => o !== l && o.p.some((e, j) => Math.hypot(e[0] - q[0], e[1] - q[1]) < (o.t && j < 3 ? 0 : 1.9)));
        while (l.p.length > 2 && !joined(l.p[0])) l.p.shift(); while (l.p.length > 2 && !joined(l.p[l.p.length - 1])) l.p.pop(); if (l.p.length < 4) list.splice(i, 1);
      }
      return t.net = { list, spots, gates, P0, Rn };
    }
    // растр дорог: быстрый ответ «есть ли здесь дорога»
    function townRaster(t) {
      if (t.ras && t.ras.rev === nhRev) return t.ras; const net = townNet(t), q = .5, n = Math.ceil(net.Rn * 2 / q), a = new Uint8Array(n * n), ox = t.x - net.Rn, oz = t.z - net.Rn, disc = (x, z, R) => { const i0 = Math.max(0, Math.floor((x - R - ox) / q)), i1 = Math.min(n - 1, Math.ceil((x + R - ox) / q)), j0 = Math.max(0, Math.floor((z - R - oz) / q)), j1 = Math.min(n - 1, Math.ceil((z + R - oz) / q)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot(ox + (i + .5) * q - x, oz + (j + .5) * q - z) < R) a[j * n + i] = 1; };
      disc(t.x, t.z, net.P0); for (const s of net.spots) disc(s.x, s.z, s.r);
      for (const l of net.list) { if (l.id && noHouse.has(l.id)) continue; for (let i = 1; i < l.p.length; i++) { const [ax, az] = l.p[i - 1], [bx, bz] = l.p[i], m = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / .6)); for (let k = 0; k <= m; k++) disc(ax + (bx - ax) * k / m, az + (bz - az) * k / m, l.w / 2); } }
      return t.ras = { rev: nhRev, a, n, ox, oz, q };
    }
    function onPath(x, z) {
      const t = townAt(x, z, 7); if (!t) return 0; const g = townRaster(t), i = Math.floor((x - g.ox) / g.q), j = Math.floor((z - g.oz) / g.q);
      return i >= 0 && j >= 0 && i < g.n && j < g.n && g.a[j * g.n + i] ? t.big ? 2 : 1 : 0;
    }
    const roadIn = (t, x, z, s) => { const g = townRaster(t), i0 = Math.floor((x - .9 - g.ox) / g.q), i1 = Math.floor((x + s + .9 - g.ox) / g.q), j0 = Math.floor((z - .9 - g.oz) / g.q), j1 = Math.floor((z + s + .9 - g.oz) / g.q); for (let j = Math.max(0, j0); j <= j1 && j < g.n; j++) for (let i = Math.max(0, i0); i <= i1 && i < g.n; i++) if (g.a[j * g.n + i]) return true; return false; }; // задета ли клетка земли дорогой
    // украшения стоят вдоль улиц, а не посреди них
    function townDeco(t) {
      const big = t.big, cx = t.x, cz = t.z, h = t.y, r = rng((Math.imul(Math.round(cx), 83492791) ^ Math.imul(Math.round(cz), 29791) ^ seed) | 0), net = townNet(t), deco = [], yy = (x, z) => baseHeight(x, z);
      const ob = { flowers: .01, ttree: .35, lamp: .15, cart: .9 }, free = (x, z, m = 1.5, gap = 2.2) => { for (const [u, v] of [[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7]]) if (onPath(x + u, z + v)) return false; return !t.houses.some(o => x > o.x0 - m && x < o.x1 + m && z > o.z0 - m && z < o.z1 + m) && !deco.some(o => Math.hypot(o.x - x, o.z - z) < gap) && yy(x, z) > .7; };
      const put = (k, x, z, ry = r() * 6.28) => { const y = yy(x, z); deco.push({ k, x, z, y, c: Math.floor(r() * 6), ry, obs: { x, z, r: ob[k] ?? .5, top: k === 'flowers' ? y : k === 'lamp' || k === 'ttree' ? 99 : k === 'bench' ? y + .5 : y + 1.1 } }); };
      deco.push({ k: big ? 'fountain' : 'well', x: cx, z: cz, y: h, obs: { x: cx, z: cz, r: big ? 2.3 : 1.25, top: h + 1 } });
      for (const s of net.spots) deco.push({ k: 'statue', x: s.x, z: s.z, y: yy(s.x, s.z), c: Math.floor(r() * 3), ry: Math.atan2(cx - s.x, cz - s.z), obs: { x: s.x, z: s.z, r: 1.05, top: yy(s.x, s.z) + 1.4 } });
      for (const g of net.gates) { const u = Math.cos(g.a), v = -Math.sin(g.a), w = g.w / 2 + 1.1, x = g.x + Math.sin(g.a) * 2, z = g.z + Math.cos(g.a) * 2, y = yy(x, z); if (t.houses.some(o => x > o.x0 - 4 && x < o.x1 + 4 && z > o.z0 - 4 && z < o.z1 + 4)) continue; deco.push({ k: 'gate', x, z, y, w, ry: g.a, t, ys: [yy(x - u * w, z - v * w), yy(x + u * w, z + v * w)], obs: [-1, 1].map(s => ({ x: x + u * w * s, z: z + v * w * s, r: .32, top: y + 4.6 })) }); }
      for (let i = 0; i < (big ? 8 : 4); i++) { const a = i / (big ? 8 : 4) * 6.283 + .4, d = big ? 8.5 : 6.5; put('lamp', cx + Math.cos(a) * d, cz + Math.sin(a) * d); }
      for (let i = 0; i < (big ? 5 : 1); i++) for (let k = 0; k < 6; k++) { const a = i * 1.257 + .8 + r() * .9, d = net.P0 + 1.9, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, y = yy(x, z); if (!free(x, z, 2.5, 3.4)) continue; deco.push({ k: 'stall', x, z, y, c: i, obs: { b: 1, x0: x - 1.1, x1: x + 1.1, z0: z - .5, z1: z + .5, top: y + 1, bot: y - 2 } }); break; }
      let nl = 0; for (const l of net.list) { // вдоль улиц: фонари, деревья, скамейки, клумбы; у дверей — цветы
        if (l.t) { if (noHouse.has(l.id) || r() < .35) continue; const [ax, az] = l.p[1], [bx, bz] = l.p[2], q = Math.hypot(bx - ax, bz - az) || 1; for (const s of r() < .5 ? [1, -1] : [1]) { const x = ax - (bz - az) / q * 1.75 * s, z = az + (bx - ax) / q * 1.75 * s; if (free(x, z, .75, 1.6)) put('flowers', x, z); } continue; }
        let run = 3 + r() * 4, sd = r() < .5 ? 1 : -1; for (let i = 1; i < l.p.length; i++) { const [ax, az] = l.p[i - 1], [bx, bz] = l.p[i], q = Math.hypot(bx - ax, bz - az); run -= q; if (run > 0 || !q) continue; const kk = r(), k = kk < (big ? .42 : .3) && nl < (big ? 16 : 6) ? 'lamp' : kk < .62 ? 'ttree' : kk < .76 ? 'bench' : kk < .92 ? 'flowers' : 'barrel', o = l.w / 2 + (k === 'ttree' ? 1.5 : 1.15), x = bx - (bz - az) / q * o * sd, z = bz + (bx - ax) / q * o * sd; run = big ? 4.6 : 5.6; sd = -sd; if (!free(x, z, k === 'ttree' ? 2 : 1.2, 2.6)) { run = 1.6; continue; } if (k === 'lamp') nl++; put(k, x, z, Math.atan2(bx - x, bz - z)); }
      }
      for (let i = 0; i < (big ? 14 : 12); i++) { const a = r() * 6.283, d = 9 + r() * (t.R - 11), x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, kk = r(); if (free(x, z, 1.6)) put(kk < .3 ? 'flowers' : kk < .5 ? 'ttree' : kk < .68 ? 'barrel' : kk < .86 ? 'hay' : 'cart', x, z); }
      // кузница: в каждом городе и деревне, сбоку от площади
      { const q = rng((Math.imul(Math.round(cx), 15485863) ^ Math.imul(Math.round(cz), 32452843) ^ seed) | 0); for (let i = 0; i < 60; i++) { const a = q() * 6.283, d = net.P0 + 2.2 + i * .18, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!free(x, z, 1.7, 2.6)) continue; const y = yy(x, z), c = Math.abs(cx - x) > Math.abs(cz - z); deco.push({ k: 'forge', x, z, y, ry: c ? (cx > x ? -1 : 1) * Math.PI / 2 : cz > z ? Math.PI : 0, obs: { b: 1, x0: x - (c ? .7 : .85), x1: x + (c ? .7 : .85), z0: z - (c ? .85 : .7), z1: z + (c ? .85 : .7), top: y + 1, bot: y - 2 } }); break; } }
      // ткацкий станок: тоже в каждом городе, по другую сторону площади
      { const q = rng((Math.imul(Math.round(cx), 49979687) ^ Math.imul(Math.round(cz), 67867967) ^ seed) | 0), f = deco[deco.length - 1], a0 = f && f.k === 'forge' ? Math.atan2(f.z - cz, f.x - cx) + Math.PI : q() * 6.283; for (let i = 0; i < 90; i++) { const a = a0 + (q() - .5) * Math.min(6.283, .5 + i * .12), d = net.P0 + 2.2 + i * .13, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; if (!free(x, z, 1.7, 2.6) || f && Math.hypot(f.x - x, f.z - z) < 4) continue; const y = yy(x, z), c = Math.abs(cx - x) > Math.abs(cz - z); deco.push({ k: 'loom', x, z, y, ry: c ? (cx > x ? -1 : 1) * Math.PI / 2 : cz > z ? Math.PI : 0, obs: { b: 1, x0: x - (c ? .55 : .8), x1: x + (c ? .55 : .8), z0: z - (c ? .8 : .55), z1: z + (c ? .8 : .55), top: y + 1, bot: y - 2 } }); break; } }
      return deco;
    }
    function townsNear(x, z, R) { const out = []; for (let i = Math.floor((x - R) / REG); i <= Math.floor((x + R) / REG); i++) for (let j = Math.floor((z - R) / REG); j <= Math.floor((z + R) / REG); j++) { const t = town(i, j); if (t) out.push(t); } return out; }
    const blocked = (x, z) => !!townAt(x, z, 6) || Math.hypot(x, z) < 15 || inField(x, z, 4) || inZone(x, z, YARD, 3) || Math.hypot(x - portal.x, z - portal.z) < 4;
    const treeObs = (k, x, z, s, y) => {
      // толщина ствола и высота, до которой можно влезть, — по моделям из trees.js (вид 0…16)
      const r = k === 5 ? .22 : [.3, .28, .31, .36, .26, 0, .3, .36, .36, .42, .32, .31, .42, .39, .29, .24, .33][k] * s + .1;
      return { x, z, r, top: y + [6, 6.8, 6.9, 3.9, 5.2, 5.2, 6, 4.3, 8.8, 4, 4.6, 5.5, 4.2, 5.6, 5.2, 7, 5][k] * s };
    };
    const felled = new Set(); // срубленные деревья 'cx,cz,i' — без ствола-препятствия, на месте пень
    const cache = new Map();
    function chunk(cx, cz) {
      const key = cx + ',' + cz; let c = cache.get(key); if (c) return c;
      const r = rng((Math.imul(cx, 73856093) ^ Math.imul(cz, 19349663) ^ Math.imul(seed, 83492791)) | 0);
      const trees = [], rocks = [], obs = [], x0 = cx * CH, z0 = cz * CH;
      for (let i = 0; i < 30; i++) {
        const x = x0 + r() * CH, z = z0 + r() * CH, kr = r(), sr = r();
        if (blocked(x, z)) continue;
        const bw = biomeW(x, z), h = wild(x, z, bw);
        if (h < .4) continue;
        let bi = 0; for (let j = 1; j < NB; j++) if (bw[j] > bw[bi]) bi = j;
        const b = BIOMES[bi];
        if (fbm(x * .05 + 40, z * .05 - 9) < b.forest) continue;
        if (trees.some(t => Math.hypot(t.x - x, t.z - z) < 2.8)) continue;
        const k = bi === 0 && h > 6 ? 1 : b.trees[Math.floor(kr * b.trees.length)], s = .8 + sr * .7;
        const lev = levAt(x, z), t = { i: trees.length, x, z, y: h + lev, k, b: bi, s, lev };
        t.key = cx + ',' + cz + ',' + t.i; const ob = treeObs(k, x, z, s, h + lev); ob.tr = t.key; trees.push(t); obs.push(ob);
      }
      for (let i = 0; i < 7; i++) {
        const x = x0 + r() * CH, z = z0 + r() * CH, sr = r(), ry = r() * 6, pr = r();
        if (blocked(x, z)) continue;
        const h = wild(x, z), lev = levAt(x, z), y = h + lev;
        if (h < .2 || !(h > 4 || pr < .3)) continue;
        if (trees.some(t => Math.hypot(t.x - x, t.z - z) < 3) || rocks.some(t => Math.hypot(t.x - x, t.z - z) < 3)) continue;
        const s = .6 + sr * 1.3;
        const rk = 'r:' + cx + ',' + cz + ',' + rocks.length; rocks.push({ i: rocks.length, key: rk, x, z, y, s, ry, b: biomeAt(x, z), lev });
        obs.push({ x, z, r: s * .85, top: y + s * .9, tr: rk, rock: s, gy: y });
      }
      // озёра лавы в краю вулканов и входы в шахты в горах
      const lava = [], mines = [];
      { const x = x0 + 4 + r() * (CH - 8), z = z0 + 4 + r() * (CH - 8), rr = r(), lr = r();
        if (!blocked(x, z)) {
          const bw = biomeW(x, z), h = wild(x, z, bw);
          if (false) { const R = 2.5 + lr * 3; let top = h; for (let a = 0; a < 6.28; a += .8) top = Math.max(top, height(x + Math.cos(a) * R, z + Math.sin(a) * R)); lava.push({ x, z, r: R, y: top + .06 }); }
          else if (h > 7 && rr < .2) { mines.push({ id: cx + ':' + cz, x, z, y: h, ice: bw[8] > .5 || bw[2] > .5 ? 1 : 0 }); obs.push({ x, z: z - 2.3, r: 2.7, top: h + 4.6 }, { x: x - 2.6, z: z - .7, r: 1.45, top: h + 3 }, { x: x + 2.6, z: z - .7, r: 1.45, top: h + 3 }, { x, z: z - 1.55, r: 1.15, top: h + 3 }, { x: x - 1.35, z: z + .25, r: .24, top: h + 3 }, { x: x + 1.35, z: z + .25, r: .24, top: h + 3 }, { x: x + 2.35, z: z + 1.9, r: .75, top: h + 1.1 }); }
        } }
      const houses = [], deco = [];
      { const t = townOf(x0 + CH / 2, z0 + CH / 2), inC = (x, z) => Math.floor(x / CH) === cx && Math.floor(z / CH) === cz;
        if (t) { for (const h of t.houses) if (!noHouse.has(h.id) && inC(h.x, h.z)) {
            houses.push(h);
            obs.push(...h.boxes);
            const vert = h.side < 2;
            const x = h.side === 0 ? h.x1 - .15 : h.side === 1 ? h.x0 + .15 : h.x;
            const z = h.side === 2 ? h.z1 - .15 : h.side === 3 ? h.z0 + .15 : h.z;
            const dx = vert ? .15 : .8, dz = vert ? .8 : .15;
            obs.push({ b: 1, house: 1, x0: x - dx, x1: x + dx, z0: z - dz, z1: z + dz,
              bot: h.fy + 2.2, top: h.roof.eave });
          }
          for (const d of t.deco) if (inC(d.x, d.z)) { deco.push(d); obs.push(...[].concat(d.obs)); } if (inC(t.x, t.z)) deco.push({ k: 'sign', x: t.x, z: t.z, y: t.y, t }); } }
      const bushes = [];
      { const rb = rng((Math.imul(cx, 2654435761) ^ Math.imul(cz, 40503) ^ Math.imul(seed, 9301) ^ 0x5bd1) | 0);
        for (let i = 0; i < 9; i++) { const x = x0 + rb() * CH, z = z0 + rb() * CH, kr = rb(), s = .7 + rb() * .6;
          if (blocked(x, z)) continue; const bw = biomeW(x, z), h = wild(x, z, bw); if (h < .5 || h > 15) continue;
          let bi = 0; for (let j = 1; j < NB; j++) if (bw[j] > bw[bi]) bi = j;
          if ([3, 6, 12, 14].includes(bi) || trees.some(t => Math.hypot(t.x - x, t.z - z) < 1.8) || rocks.some(t => Math.hypot(t.x - x, t.z - z) < 2)) continue;
          const k = [2, 8].includes(bi) ? 0 : kr < .4 ? 0 : kr < .65 ? 1 : kr < .85 ? ([0, 9, 4].includes(bi) ? 2 : 1) : ([5, 4, 9, 13].includes(bi) ? 3 : 2);
          bushes.push({ i: bushes.length, key: 'bu:' + cx + ',' + cz + ',' + bushes.length, x, z, y: h + levAt(x, z), k, s, b: bi, lev: levAt(x, z) }); } }
      let grass;
      function meadow() {
        if (grass) return grass;
        grass = [];
        const rg = rng(Math.imul(cx, 179424673) ^ Math.imul(cz, 961748927) ^ seed ^ 0x37ad9);
        for (let i = 0; i < 36; i++) {
          const x = x0 + rg() * CH, z = z0 + rg() * CH, roll = rg(), s = .82 + rg() * .28;
          if (inField(x, z, 1) || Math.hypot(x, z) < 6.5 ||
              houseAtRoof(x, z) || onPath(x, z)) continue;
          const bi = biomeAt(x, z);
          if ([2, 6, 8].includes(bi) || ([3, 12, 13].includes(bi) && roll < .62)) continue;
          if (bushes.some(b => Math.hypot(x - b.x, z - b.z) < 1.1) ||
              trees.some(t => Math.hypot(x - t.x, z - t.z) < 1.1) ||
              rocks.some(r => Math.hypot(x - r.x, z - r.z) < r.s)) continue;
          grass.push({ i, key: cx + ',' + cz + ',' + i, x, z, s, bi, roll });
        }
        return grass;
      }
      let nodes; // месторождения: свой генератор случайных чисел, прежний мир от них не меняется
      const veins = () => nodes || (nodes = LD.nodesOf(cx, cz, CH, rng((Math.imul(cx, 73244475) ^ Math.imul(cz, 295559667) ^ Math.imul(seed, 6151) ^ 0x2f1b) | 0), (x, z) => { const bw = biomeW(x, z); let b = 0; for (let j = 1; j < NB; j++) if (bw[j] > bw[b]) b = j; return bw[b] > .55 ? b : -1; },
        (x, z) => { if (blocked(x, z)) return false; const h = wild(x, z); return h > .7 && h < 26 && !trees.some(t => Math.hypot(t.x - x, t.z - z) < 1.5) && !rocks.some(q => Math.hypot(q.x - x, q.z - z) < q.s + 1) && !bushes.some(q => Math.hypot(q.x - x, q.z - z) < 1.4) && !obs.some(o => o.b ? x > o.x0 - 1 && x < o.x1 + 1 && z > o.z0 - 1 && z < o.z1 + 1 : Math.hypot(o.x - x, o.z - z) < (o.r || 0) + .8); }, height), nodes.forEach(n => { n.lev = levAt(n.x, n.z); }), nodes);
      c = { trees, rocks, obs, lava, mines, houses, deco, bushes, made: () => nodes, get nodes() { return veins(); }, get grass() { return meadow(); } };
      cache.set(key, c); if (cache.size > 800) cache.delete(cache.keys().next().value);
      return c;
    }
    // жидкости в узлах сетки DG×DG: k 0 — вода, 1 — лава; w — уровень поверхности
    const fluids = new Map();
    const fluidNode = (x, z) => { const k = Math.round(x / DG) + ',' + Math.round(z / DG); return fluids.get(k) || null; };
    // d > 0 внутри лужи. На сухом берегу продолжаем уровень до пересечения
    // с землёй, на открытом склоне сводим толщину слоя к нулю.
    function pondVertex(i, j) {
      const x = i * DG, z = j * DG, g = height(x, z), f = fluids.get(i + ',' + j);
      if (f?.k === 0 && f.w > g + .005) return { x, z, g, d: f.w - g };
      let w = -Infinity;
      for (const [a, b] of [[1,0],[-1,0],[0,1],[0,-1],[1,-1],[-1,1]]) {
        const n = fluids.get((i + a) + ',' + (j + b));
        if (n?.k === 0) w = Math.max(w, n.w);
      }
      return { x, z, g, d: Number.isFinite(w) ? Math.min(-.025, w - g) : -.025 };
    }
    function pondAt(x, z) {
      if (!fluids.size) return null;
      const i = Math.floor(x / DG), j = Math.floor(z / DG), u = x / DG - i, v = z / DG - j, hi = u + v > 1;
      const a = i + +hi, b = j + +hi;
      if (fluids.get(a + ',' + b)?.k !== 0 && fluids.get((i + 1) + ',' + j)?.k !== 0 && fluids.get(i + ',' + (j + 1))?.k !== 0) return null;
      const A = pondVertex(a, b), B = pondVertex(i + 1, j), C = pondVertex(i, j + 1);
      const mix = k => A[k] * Math.abs(1 - u - v) + B[k] * (hi ? 1 - v : u) + C[k] * (hi ? 1 - u : v);
      const d = mix('d'); if (d <= 0) return null;
      return { d, w: mix('g') + d };
    }
    const crackLava = (x, z) => { const bw = biomeW(x, z), c = crackAt(x, z, bw); if (c < .9) return null; const b = baseHeight(x, z, bw); return b + c < 1 ? null : b + c - .75; }; // только на суше // уровень лавы в трещине
    const lavaAt = (x, z) => {
      const f = fluidNode(x, z); if (f && f.k === 1 && f.w > height(x, z) + .05) return { x, z, r: 1, y: f.w };
      const l = crackLava(x, z); if (l !== null && l > height(x, z) + .05) return { x, z, r: 1, y: l };
      return null;
    };
    // уровень воды над точкой (море, наводнение или лужа/пруд в яме), иначе null
    // настоящая глубина: ground в море не опускается ниже дна для пешехода
    const waterDepth = (x, z) => { const l = waterLevel(x, z); if (l === null) return -1; const p = pondAt(x, z); return p ? p.d : l - height(x, z); };
    const waterLevel = (x, z) => {
      if (baseHeight(x, z) < flood - .35) return flood;
      const p = pondAt(x, z); if (p && p.d > .35) return p.w;
      return null;
    };
    const mineById = id => { const [cx, cz] = String(id).split(':').map(Number); return Number.isInteger(cx) && Number.isInteger(cz) ? chunk(cx, cz).mines[0] || null : null; };
    // пещера под входом: зал на глубине CAVE_Y с рудой и кристаллами
    const CAVE_Y = -40;
    function cave(m) {
      const r = rng((Math.imul(Math.round(m.x * 10), 2654435761) ^ Math.round(m.z * 10) ^ seed) | 0), nodes = [], pillars = [], R = 15;
      for (let i = 0; i < 5; i++) { const a = r() * 6.28, d = 5 + r() * 7; pillars.push({ x: m.x + Math.cos(a) * d, z: m.z + Math.sin(a) * d, r: .7 + r() * .8, top: CAVE_Y + 9 }); }
      for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = 4 + r() * 10, k = r() < .55 ? 0 : r() < .7 ? 1 : 2, x = m.x + Math.cos(a) * d, z = m.z + Math.sin(a) * d; if (pillars.some(p => Math.hypot(p.x - x, p.z - z) < p.r + .8)) continue; nodes.push({ i, x, z, k }); }
      return { x: m.x, z: m.z, y: CAVE_Y, R, nodes, pillars, ice: m.ice };
    }
    let extra = null; // постройки игроков подключает сервер/клиент
    let xisl = null; // небесные острова
    let memo = null; // на время одного обхода зверей список препятствий куска собирается один раз
    function obsNear(x, z, ext = extra) { // ext: клиент для своего шага подаёт короткий список блоков
      const cx = Math.floor(x / CH), cz = Math.floor(z / CH), mk = memo ? cx * 1e6 + cz : 0; if (memo) { const q = memo.get(mk); if (q) return q; }
      const out = fixed.slice();
      if (ext) { const e = ext(x, z); for (let k = 0; k < e.length; k++) out.push(e[k]); }
      if (xisl) { const e = xisl(x, z); for (let k = 0; k < e.length; k++) out.push(e[k]); }
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const o = chunk(cx + i, cz + j).obs; for (let k = 0; k < o.length; k++) if (!(o[k].tr && felled.has(o[k].tr))) out.push(o[k]); }
      if (memo) memo.set(mk, out); return out;
    }
    // Один список на весь короткий отрезок. При ударе остаёмся с ближней стороны.
    // step: верховое животное шагает на блоки не выше step (пол дома из блоков, ступеньки)
    // hop: животное само запрыгивает на блок (1 — питомцы и верховые, 2 — дикие: только на пол или ступени, не на узкую стенку загона, и не прыгают с высоты)
    const NOHOP = new Set([6, 14, 21, 23, 47, 48, 49, 50, 56]), STEPS = new Set([13, 18, 22, 24, 25, 26, 27, 40, 41, 95, 96, 97, 98]);
    function hopOn(o, x, y, z, step, hop, obstacles) {
      if (!o.blk || o.top - y > step || o.bot > y + .7 || NOHOP.has(o.k)) return false;
      if (hop !== 2 || o.top - y <= .15 || STEPS.has(o.k)) return true;
      const cx = (Math.floor((o.x0 + o.x1) / 2 / BS) + .5) * BS, cz = (Math.floor((o.z0 + o.z1) / 2 / BS) + .5) * BS, ax = Math.abs(cx - x) > Math.abs(cz - z);
      const bx = cx + (ax ? Math.sign(cx - x) * BS : 0), bz = cz + (ax ? 0 : Math.sign(cz - z) * BS);
      if (ground(bx, bz) > o.top - .15) return true;
      return obstacles.some(q => q.blk && bx > q.x0 && bx < q.x1 && bz > q.z0 && bz < q.z1 && q.top > o.top - .3 && q.top < o.top + 1.3 && !NOHOP.has(q.k));
    }
    // Камень как купол: на него въезжают большие колёса (vehicle.climb). Высота его поверхности над точкой
    const CLEAR = .85; // просвет под рамой монстр-трака: мелкий камень проходит между колёс
    const rockY = (o, x, z) => { const u = Math.hypot(x - o.x, z - o.z) / o.rock; return u >= .98 ? -Infinity : o.gy + (.22 + .7 * Math.sqrt(1 - u * u)) * o.rock; };
    const rocksNear = (x, z, r) => obsNear(x, z).filter(o => o.rock && Math.hypot(o.x - x, o.z - z) < o.rock + r);
    // опора под точкой: земля или верх блока не выше y + .6
    function support(x, z, y, obstacles) {
      let g = ground(x, z);
      for (const o of obstacles || obsNear(x, z)) if (o.blk && o.top > g && o.top <= y + .6 && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 || o.isle && o.top > g && o.top <= y + .6 && Math.hypot(o.x - x, o.z - z) < o.r) g = o.top;
      return g;
    }
    function mobTrace(from, tx, tz, body, all, ty, forbidden, step, vehicle, hop) {
      const dx = tx - from.x, dz = tz - from.z, flying = ty !== undefined;
      // у большой постройки препятствий тысячи, а задеть можно только те, что рядом с отрезком: остальные отбрасываем сразу
      const R = body.r + .02, ax = Math.min(from.x, tx) - R, bx = Math.max(from.x, tx) + R, az = Math.min(from.z, tz) - R, bz = Math.max(from.z, tz) + R, climb = vehicle && vehicle.climb, obstacles = [];
      for (let i = 0; i < all.length; i++) {
        const o = all[i];
        if (o.b ? o.x1 < ax || o.x0 > bx || o.z1 < az || o.z0 > bz : !o.blk && !(climb && o.rock) && (o.x + o.r < ax || o.x - o.r > bx || o.z + o.r < az || o.z - o.r > bz)) continue;
        obstacles.push(o);
      }
      const n = Math.max(1, Math.ceil(Math.hypot(dx, dz, flying ? ty - from.y : 0) / .16));
      let x = from.x, y = from.y, z = from.z;
      for (let i = 1; i <= n; i++) {
        const a = i / n, nx = from.x + dx * a, nz = from.z + dz * a;
        let ny = flying ? from.y + (ty - from.y) * a : ground(nx, nz);
        if (step && !flying) for (const o of obstacles) {
          if (!o.blk || o.top <= ny || o.top - y > step || o.bot > y + step) continue;
          const ex = nx - clamp(nx, o.x0, o.x1), ez = nz - clamp(nz, o.z0, o.z1), rr = body.r * (vehicle ? 1 : .7);
          if (hop) { // держимся на блоке, пока тело не сойдёт с него целиком
            const on = o.top <= y + .05, r = on ? body.r + .01 : rr;
            if (ex * ex + ez * ez < r * r && (on || hopOn(o, x, y, z, step, hop, all))) ny = o.top;
          } else if (ex * ex + ez * ez < rr * rr) ny = o.top;
        }
        if (vehicle && vehicle.climb) for (const o of obstacles) if (o.rock) ny = Math.max(ny, rockY(o, nx, nz) - CLEAR);
        if (hop === 2 && y - ny > 1.6 && y > ground(x, z) + .3) return { x, y, z, hit: true };
        if (vehicle) {
          // Проверяем глубину относительно опоры, чтобы не блокировать мосты.
          const level = waterLevel(nx, nz);
          if (level !== null && vehicle.water) ny = Math.max(ny, level - .25);
          if (vehicle.boat && waterDepth(nx, nz) < vehicle.boat) { if (waterDepth(x, z) >= vehicle.boat) return { x, y, z, hit: true }; } // лодка не выезжает на берег
          if ((level !== null && !vehicle.water && ny < level - .32 && ny < y - .004) || ny - y > step + .01)
            return { x, y, z, hit: true };
        }
        if (forbidden && forbidden(nx, nz)) return { x, y, z, hit: true };
        // низкая ступенька (плита, дорога) не упирается краем — на неё заезжают
        for (const o of obstacles) if (!(o.rock && vehicle && vehicle.climb) && !(step && !flying && (hop ? hopOn(o, x, y, z, step, hop, all) : o.blk && o.top - y <= Math.min(step, .65) && o.bot <= y + .4)) && mobHits(nx, ny, nz, body, o)) return { x, y, z, hit: true };
        x = nx; y = ny; z = nz;
      }
      return { x, y, z, hit: false };
    }
    function facilityAt(x, y, z) {
      const t = townOf(x, z);
      if (!t || houseAt(x, z)) return null;
      return t.deco.find(d => {
        if (Math.abs(d.y - y) > 1.5) return false;
        const radius = d.k === 'stall' ? 2.4 : d.k === 'well' ? 2.6 : d.k === 'fountain' ? 3.65 : d.k === 'forge' || d.k === 'loom' ? 2.7 : 0;
        return radius && Math.hypot(x - d.x, z - d.z) <= radius;
      }) || null;
    }
    function grassHeight(g, obstacles) {
      const { x, z } = g, y = meshHeight(x, z);
      if (y < .45 || y > 14 || flood > y + .04 || (pondAt(x, z)?.d || 0) > .04 || lavaAt(x, z)) return null;
      if ((obstacles ?? extra?.(x, z))?.some(o => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && o.bot <= y + .6 && o.top > y)) return null;
      return y;
    }
    function digBlockReason(x, z) {
      if (Math.hypot(x, z) < 17 || inField(x, z, 5) || inZone(x, z, YARD, 5) ||
          Math.hypot(x - portal.x, z - portal.z) < 6 || houseAtRoof(x, z)) return 'protected';
      if (obsNear(x, z).some(o => !o.b && !o.blk && Math.hypot(o.x - x, o.z - z) < o.r + 1.4)) return 'roots';
      return '';
    }
    const biome = BIOMES[biomeAt(0, 0)];
    return { support, hopOn, setIsles: f => { xisl = f; }, setMemo: v => { memo = v ? new Map() : null; }, rockY, rocksNear, fishable, townAt, townOf, townsNear, houseAt, houseRaw, houseAtRoof, roofHeight, houseLevel, houseInterior, facilityAt, grassHeight, digNode, digBlockReason, onPath, townNet, roadIn, setNoHouse: s => { noHouse = s; nhRev++; cache.clear(); }, noHouse: () => noHouse, REG, setFlood: v => { flood = v; }, water: () => flood, wet, baseHeight, digAt, felled, fluids, fluidNode, pondVertex, pondAt, crackLava, crackAt, waterLevel, waterDepth, isFelled: (cx, cz, i) => felled.has(cx + ',' + cz + ',' + i), lavaAt, mineById, cave, CAVE_Y, NBASE, setExtra: f => { extra = f; }, DG, digs, levs, levAt, wild, setLevs, meshHeight, fireBase, fitFire, fitBed, setDig: (i, j, v) => { digRevision++; if (v) digs.set(i + ',' + j, v); else digs.delete(i + ',' + j); }, seed, name: worldName(seed), biome, F, portal, inZone, fixed, CH, WATER, G0, height, ground, biomeW, biomeAt, chunk, obsNear, mobTrace, collide, inField, fbm, rng, BIOMES };
  }
  // строительство: кубики BS×BS×BS на сетке
  const BS = 1.25;
  const BLOCKS = [
    { name: 'Брёвна', cost: { wood: 2 } }, { name: 'Доски', cost: { wood: 1 } }, { name: 'Камень', cost: { stone: 2 } },
    { name: 'Кирпич', cost: { stone: 3 } }, { name: 'Стекло', cost: { sand: 2 } }, { name: 'Светокристалл', cost: { gems: 1 } },
    { name: 'Костёр', cost: { wood: 4 } }, { name: 'Земля', cost: { dirt: 1 } }, { name: 'Батут', cost: { wood: 2, stone: 1 } },
    { name: 'Фонарь', cost: { wood: 1, stone: 1 } }, { name: 'Шерсть', cost: { wool: 1 } }, { name: 'Лёд', cost: { stone: 1 } },
    { name: 'Дверь', cost: { wood: 3 } }, { name: 'Ступенька', cost: { stone: 1 } }, { name: 'Забор', cost: { wood: 1 } }, { name: 'Стул', cost: { wood: 2 } },
    { name: 'Кровать', cost: { wood: 3, wool: 2 } }, { name: 'Табличка', cost: { wood: 1 } }, { name: 'Танцпол', cost: { stone: 1, gems: 1 } },
    { name: 'Замок участка', cost: { stone: 3, gems: 2 } },
    { name: 'Горшок с цветком', cost: { dirt: 1, stone: 1 } }, { name: 'Аквариум', cost: { stone: 2, fish: 1 } }, { name: 'Ковёр', cost: { wool: 2 } }, { name: 'Книжная полка', cost: { wood: 3 } },
    { name: 'Полублок камня', cost: { stone: 1 } }, { name: 'Полублок досок', cost: { wood: 1 } }, { name: 'Каменная лестница', cost: { stone: 2 } }, { name: 'Деревянная лестница', cost: { wood: 2 } },
    { name: 'Стол', cost: { wood: 3 } }, { name: 'Песок', cost: { sand: 1 } }, { name: 'Песчаник', cost: { sand: 2 } }, { name: 'Глиняный кирпич', cost: { clay: 2 } }, { name: 'Черепица', cost: { clay: 1, stone: 1 } },
    { name: 'Железный блок', cost: { iron: 2 } }, { name: 'Золотой блок', cost: { gold: 2 } }, { name: 'Сено', cost: { wheat: 3 } }, { name: 'Изножье кровати', cost: {}, hidden: 1 },
    { name: 'Окно', cost: { wood: 1, sand: 1 } }, { name: 'Тёмные доски', cost: { wood: 1, coal: 1 } }, { name: 'Мраморная плитка', cost: { stone: 2, sand: 1 } },
    // машиностроение: дороги, мастерская и мебель (40–53)
    { name: 'Асфальт', cost: { stone: 1, coal: 1 } }, { name: 'Дорожная разметка', cost: { stone: 1, coal: 1 } }, { name: 'Светофор', cost: { iron: 2, copper: 1 } },
    { name: 'Бензоколонка', cost: { iron: 3, copper: 2 } }, { name: 'Верстак', cost: { wood: 4, iron: 1 } }, { name: 'Диван', cost: { wood: 3, wool: 3 } },
    { name: 'Кресло', cost: { wood: 2, wool: 2 } }, { name: 'Шкаф', cost: { wood: 4 } }, { name: 'Холодильник', cost: { iron: 3, copper: 1 } },
    { name: 'Плита', cost: { iron: 2, coal: 1 } }, { name: 'Телевизор', cost: { iron: 1, copper: 2, sand: 1 } }, { name: 'Тумбочка', cost: { wood: 2 } },
    { name: 'Бочка', cost: { wood: 3, iron: 1 } }, { name: 'Дорожный конус', cost: { rubber: 1 } },
    // Новый год, торговля и кланы (54–60)
    { name: 'Новогодняя ёлка', cost: { wood: 4, gems: 1 } }, { name: 'Гирлянда', cost: { copper: 1, sand: 1 } }, { name: 'Снеговик', cost: { snow: 6, carrot: 1 } }, { name: 'Подарок', cost: { wool: 1, gems: 2 } },
    { name: 'Прилавок магазина', cost: { wood: 5, wool: 1 } }, { name: 'Флаг клана', cost: { wood: 3, wool: 2 } }, { name: 'Сундук клана', cost: { wood: 5, iron: 2 } },
    // электричество (61–71)
    { name: 'Провод', cost: { copper: 1 } }, { name: 'Рычаг', cost: { wood: 1, stone: 1 } }, { name: 'Кнопка', cost: { stone: 1, copper: 1 } }, { name: 'Датчик движения', cost: { copper: 2, iron: 1 } },
    { name: 'Электролампа', cost: { copper: 1, sand: 1 } }, { name: 'Автодверь', cost: { iron: 3, copper: 1 } }, { name: 'Площадка лифта', cost: { iron: 3, copper: 2 } }, { name: 'Ловушка с шипами', cost: { iron: 3, copper: 1 } },
    { name: 'Музыкальный блок', cost: { wood: 2, copper: 1 } }, { name: 'Перевёртыш сигнала', cost: { copper: 2, stone: 1 } }, { name: 'Датчик ночи', cost: { copper: 1, sand: 2 } },
    // электричество: датчики, ток, логика и приборы (72–94)
    { name: 'Нажимная плита', cost: { stone: 2, copper: 1 }, tip: 'Сигнал идёт, пока на плите кто-то стоит: игрок, зверь или машина' },
    { name: 'Лазерный луч', cost: { copper: 3, sand: 2 }, tip: 'Вешается на стену, пол или потолок. Сигнал, когда кто-то пересёк луч' },
    { name: 'Таймер', cost: { copper: 2, iron: 1 }, tip: 'Сам мигает сигналом. E — сменить скорость' },
    { name: 'Датчик дождя', cost: { copper: 1, sand: 1, iron: 1 }, tip: 'Сигнал, пока идёт дождь, снег или гроза' },
    { name: 'Солнечная панель', cost: { sand: 3, copper: 2, iron: 1 }, tip: 'Днём даёт сильный ток бесплатно' },
    { name: 'Генератор', cost: { iron: 4, copper: 3 }, tip: 'Даёт сильный ток. E — загрузить дрова, уголь, нефть или бензин' },
    { name: 'Защёлка', cost: { copper: 2, stone: 1 }, tip: 'Нажал кнопку — включилось, нажал ещё раз — выключилось. Вход сзади, выход по стрелке' },
    { name: 'Задержка', cost: { copper: 2, stone: 1 }, tip: 'Пропускает сигнал с опозданием. E — сменить время' },
    { name: 'Элемент И', cost: { copper: 2, stone: 1 }, tip: 'Включается, когда есть сигнал и слева, и справа. Выход по стрелке' },
    { name: 'Аккумулятор', cost: { copper: 3, iron: 2, coal: 1 }, tip: 'Копит сильный ток и отдаёт его, когда генератор встал или село солнце' },
    { name: 'Блок с проводкой', cost: { stone: 2, copper: 1 }, tip: 'Стена, которая проводит сигнал насквозь' },
    { name: 'Светильник', cost: { copper: 1, sand: 1 }, tip: 'Плоская лампа на стену или потолок. E — сменить цвет' },
    { name: 'Вентилятор', cost: { iron: 2, copper: 1 }, tip: 'Дует от стены или с пола: сносит и поднимает игроков' },
    { name: 'Сирена', cost: { iron: 1, copper: 2 }, tip: 'Воет и мигает, пока есть сигнал. Вешается на стену' },
    { name: 'Счётчик', cost: { copper: 2, sand: 1 }, tip: 'Считает сигналы и показывает число. E — сбросить' },
    { name: 'Раздатчик', cost: { wood: 2, iron: 2, copper: 1 }, tip: 'По сигналу выбрасывает предмет, а стрелами и снежками стреляет. E — загрузить' },
    { name: 'Электробур', cost: { iron: 6, copper: 4, gold: 1 }, tip: 'Стоит на земле и сам копает камень, уголь и руду. Нужен сильный ток' },
    { name: 'Поливалка', cost: { iron: 2, copper: 2 }, tip: 'По сигналу поливает: грядки и деревья рядом растут быстрее' },
    { name: 'Катушка Теслы', cost: { copper: 6, iron: 3, gold: 1 }, tip: 'Бьёт молнией чудищ рядом. Нужен сильный ток' },
    { name: 'Зарядка для машин', cost: { iron: 4, copper: 4 }, tip: 'Заправляет машины рядом без бензина. Нужен сильный ток' },
    { name: 'Телепорт', cost: { gems: 6, copper: 6, gold: 2 }, tip: 'Переносит на другой твой телепорт того же цвета. Нужен сильный ток' },
    { name: 'Салютная установка', cost: { iron: 2, copper: 1, coal: 1 }, tip: 'По сигналу запускает салют. E — загрузить уголь' },
    { name: 'Электропечь', cost: { iron: 3, copper: 3, stone: 2 }, tip: 'Сама жарит мясо и рыбу без костра. Нужен сильный ток' },
    // угловые лестницы (95–98): наружный угол — ступени с двух сторон, внутренний — для поворота в комнате или яме
    { name: 'Угловая каменная лестница', cost: { stone: 2 }, tip: 'Наружный угол: ступени с двух сторон. Сама поворачивается к соседним лестницам' },
    { name: 'Угловая деревянная лестница', cost: { wood: 2 }, tip: 'Наружный угол: ступени с двух сторон. Сама поворачивается к соседним лестницам' },
    { name: 'Каменная лестница: внутренний угол', cost: { stone: 2 }, tip: 'Внутренний угол: соединяет две лестницы, которые сходятся. Сама поворачивается к соседним лестницам' },
    { name: 'Деревянная лестница: внутренний угол', cost: { wood: 2 }, tip: 'Внутренний угол: соединяет две лестницы, которые сходятся. Сама поворачивается к соседним лестницам' },
    // город и веселье (99–103)
    { name: 'Ратуша', cost: { wood: 20, stone: 20, wool: 2 }, tip: 'Сердце твоего города. Поставь рядом кровати, и придут жители. E — управлять' },
    { name: 'Резиновая утка', cost: { rubber: 2 }, tip: 'Крякает. Больше ничего. Но как крякает!' },
    { name: 'Золотой трон', cost: { gold: 3, stone: 2 }, tip: 'Туалет для королей. Смывает с ветерком' },
    { name: 'Говорящий кактус', cost: { wool: 2, copper: 1, dirt: 1 }, tip: 'Повторяет всё, что рядом пишут в чат' },
    { name: 'Подушка-пукалка', cost: { rubber: 1, wool: 1 }, tip: 'Наступи. Или подложи другу' },
    ...LD.BLK, // кузница и блоки из материалов краёв (104–121), ткацкий станок (122)
  ];
  for (const [k, t] of Object.entries({61: 'Соедини источник сигнала с прибором. Кладётся на пол, стены и потолок', 62: 'Включает и выключает ток. Вешается и на стену', 63: 'Короткий сигнал. На стене работает и сквозь неё: дверь рядом откроется', 64: 'Сигнал, когда рядом игрок. Вешается и на стену', 65: 'Светит, пока есть сигнал. E — сменить цвет', 66: 'Открывается по сигналу', 67: 'Поставь две площадки одна над другой', 68: 'Шипы бьют всех, кто стоит сверху', 69: 'Играет ноту по сигналу. E — сменить ноту', 70: 'Сигнал есть на входе — нет на выходе, и наоборот', 71: 'Сигнал ночью', 55: 'Вешается на стену, на которую смотришь. В углу можно повесить на обе стены. С проводом мигает по сигналу'})) BLOCKS[k].tip = t;
  // Электричество. ATT — вешается на стены и потолок: c = 0 на полу, 1–4 на стене, 5 на потолке. PAS — обычные блоки, которые слушаются провода.
  const EL = { ALL: new Set(), ATT: new Set([61, 62, 63, 64, 71, 73, 75, 83, 84, 85, 86]), SRC: new Set([62, 63, 64, 71, 72, 73, 74, 75, 76, 77]), GATE: new Set([70, 78, 79, 80, 81]), COND: new Set([61, 82]),
    OUT: new Set([65, 66, 67, 68, 69, 83, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94]), HV: new Set([88, 90, 91, 92, 94]), POW: new Set([76, 77]), PAS: new Set([8, 9, 12, 18, 42, 50, 54, 55]), TIMES: [.5, 1, 2, 4],
    FUEL: { wood: 20, peat: 45, coal: 60, oil: 180, fuel: 240 },
    // куда прижат прибор: единичный шаг к стене, полу или потолку
    dir: (k, c) => !EL.ATT.has(k) || !c ? [0, -1, 0] : c === 5 ? [0, 1, 0] : [Math.round(Math.sin((c - 1) * Math.PI / 2)), 0, Math.round(Math.cos((c - 1) * Math.PI / 2))],
    // стороны, на которых висит гирлянда: старые хранят одну сторону, новые — набор (16 + биты)
    sides: c => c & 16 ? [0, 1, 2, 3].filter(i => c >> i & 1) : [c & 3] };
  for (let k = 61; k <= 94; k++) EL.ALL.add(k);
  const FLAT = new Set([18, 22, 55, 59, 61, 67, 68, 70, 72, 78, 79, 80, 92, 103]); // на такое наступают, не спотыкаясь
  const BTOP = { 6: .5, 8: .45, 12: 2 * 1.25, 13: .625, 15: .55, 16: .6, 18: .15, 19: .9, 20: .7, 22: .08, 24: .625, 25: .625, 28: .95, 36: .6, 40: .2, 41: .2, 44: .95, 45: .55, 46: .55, 49: .95, 50: .9, 51: .7, 53: .7, 54: 2.1, 55: .01, 56: 1.7, 57: .75, 58: .95, 59: .12, 60: .9, 61: .05, 62: .5, 63: .6, 64: .5, 66: 2 * 1.25, 67: .12, 68: .1, 70: .2, 71: .35, 72: .1, 73: .3, 74: .4, 75: .4, 76: .3, 77: 1.05, 78: .2, 79: .2, 80: .2, 81: .9, 83: .2, 84: .3, 85: .5, 86: .3, 89: .45, 90: 2.2, 91: 1.9, 92: .12, 93: .6, 94: 1.1, 99: 1.1, 100: .9, 101: .75, 102: 1.5, 103: .1 };
  const STAIRS = new Set([26, 27, 95, 96, 97, 98]);
  const blockBox = (gx, gy, gz, k, c = 0) => {
    if (k === 55 || (c && EL.ATT.has(k))) return null; // висит на стене — не мешает ходить
    const box = { b: 1, x0: gx * BS, x1: (gx + 1) * BS, z0: gz * BS, z1: (gz + 1) * BS, bot: gy * BS, top: gy * BS + (BTOP[k] ?? BS), blk: 1, fire: k === 6 || k === 49 ? 1 : 0, k };
    if (!STAIRS.has(k)) return box;
    // лестница: нижняя ступень на всю клетку и верхняя — на дальней половине (по направлению взгляда при установке)
    box.top = gy * BS + BS / 2; const a = (c | 0) * Math.PI / 2, fx = Math.round(Math.sin(a)), fz = Math.round(Math.cos(a)), up = { ...box, top: gy * BS + BS }, H = BS / 2;
    const half = (b, x, z) => { if (x > 0) b.x0 += H; else if (x < 0) b.x1 -= H; else if (z > 0) b.z0 += H; else b.z1 -= H; return b; };
    if (k > 94) { // угол: четверть «вперёд и влево», у внутреннего — вся дальняя половина и ещё ближняя четверть слева
      if (k < 97) return [box, half(half(up, fx, fz), fz, -fx)];
      return [box, half({ ...up }, fx, fz), half(half({ ...up }, -fx, -fz), fz, -fx)];
    }
    half(up, fx, fz);
    return [box, up];
  };
  const worldInfo = seed => ({ name: worldName(seed), biome: makeWorld(seed).biome });

  const ACC = [null,
    { n: 'Очки', p: 10, lv: 1, slot: 'face' },
    { n: 'Рюкзак', p: 15, lv: 2, slot: 'back' },
    { n: 'Крылья', p: 40, lv: 5, slot: 'back' },
    { n: 'Плащ', p: 20, lv: 3, slot: 'back' },
    { n: 'Наушники', p: 12, lv: 2, slot: 'head' },
    { n: 'Шарф', p: 12, lv: 1, slot: 'neck' },
    { n: 'Бабочка', p: 8, lv: 1, slot: 'neck' },
    { n: 'Маска героя', p: 18, lv: 2, slot: 'face' },
    { n: 'Ожерелье', p: 25, lv: 3, slot: 'neck' },
    { n: 'Куртка', p: 30, lv: 3, slot: 'body' },
    { n: 'Юбка-пачка', p: 20, lv: 2, slot: 'waist' },
    { n: 'Доспехи', p: 60, lv: 5, slot: 'body' },
    { n: 'Шуба', p: 45, lv: 4, slot: 'body+neck+waist' },
    { n: 'Галстук', p: 10, lv: 1, slot: 'neck' },
    { n: 'Лисий хвост', p: 35, lv: 4, slot: 'back' },
    { n: 'Очки пилота', p: 14, lv: 1, slot: 'face' },
    { n: 'Звёздный нимб', p: 32, lv: 2, slot: 'head' },
    { n: 'Лунный кулон', p: 12, lv: 1, slot: 'neck' },
    { n: 'Ранец пилота', p: 36, lv: 3, slot: 'back' },
    { n: 'Морской жилет', p: 20, lv: 2, slot: 'body' },
    { n: 'Пояс следопыта', p: 9, lv: 1, slot: 'waist' },
    { n: 'Бант в горошек', p: 8, lv: 1, slot: 'head' },
    { n: 'Крылья стрекозы', p: 48, lv: 4, slot: 'back' },
    { n: 'Шарф в полоску', p: 15, lv: 1, slot: 'neck' },
    { n: 'Сумка на пояс', p: 18, lv: 2, slot: 'waist' },
    { n: 'Колпак Деда Мороза', p: 14, lv: 1, slot: 'head' },
    { n: 'Оленьи рога', p: 12, lv: 1, slot: 'head' },
    { n: 'Борода Деда Мороза', p: 10, lv: 1, slot: 'face' },
  ];
  // Номера старых покупок неизменны. Объёмная одежда занимает несколько мест.
  function outfit(list, owned) {
    const result = [];
    for (const id of list) {
      if (!Number.isInteger(id) || !ACC[id] || (owned && !owned.includes(id))) continue;
      const slots = ACC[id].slot.split('+');
      for (let j = result.length - 1; j >= 0; j--)
        if (ACC[result[j]].slot.split('+').some(slot => slots.includes(slot))) result.splice(j, 1);
      result.push(id);
    }
    return result;
  }
  const extraSkins = [
    { n: 'Аксолотль', p: 24 },
    { n: 'Енот', p: 26 },
    { n: 'Капибара', p: 32 },
    { n: 'Коала', p: 26 },
    { n: 'Красная панда', p: 48 },
    { n: 'Медуза', p: 58 },
    { n: 'Дух леса', p: 74 },
    { n: 'Звёздный странник', p: 95 },
  ];
  const instruments = {
    harp: { n: 'Лира', lv: 1, cost: { wood: 3, wool: 1 } },
    chimes: { n: 'Бубенцы', lv: 2, cost: { wood: 1, iron: 2 } },
    pipes: { n: 'Флейта Пана', lv: 1, cost: { wood: 2, grass: 3 } },
    xylo: { n: 'Ксилофон', lv: 3, cost: { wood: 4, iron: 1, wool: 1 } },
  };
  const songs = ['guitar','drum','flute', ...Object.keys(instruments)];

  // Цены: одежда и скины ×1.6, предметы — ×1.4 ресурсов (округляем вверх). Игра чуть дольше, но не душно.
  const priceUp = p => p ? Math.round(p * 1.6) : 0;
  const costUp = c => Object.fromEntries(Object.entries(c).map(([r, v]) => [r, Math.ceil(v * 1.4)]));
  for (const a of ACC) if (a) a.p = priceUp(a.p);
  for (const s of extraSkins) s.p = priceUp(s.p);
  // Большая коллекция: цены уже окончательные. Новое — только в конец, номера хранятся в покупках игроков
  const wearLv = p => p < 30 ? 1 : p < 70 ? 2 : p < 160 ? 3 : p < 400 ? 5 : p < 1000 ? 7 : p < 2500 ? 9 : 12;
  for (const [n, p, slot] of [
    ['Кепка', 12, 'head'], ['Вязаная шапка', 15, 'head'], ['Соломенная шляпа', 18, 'head'], ['Ковбойская шляпа', 45, 'head'], ['Цилиндр', 60, 'head'], ['Берет', 22, 'head'], ['Кошачьи ушки', 28, 'head'], ['Венок из цветов', 35, 'head'], ['Кепка с пропеллером', 55, 'head'], ['Шлем викинга', 90, 'head'], ['Поварской колпак', 25, 'head'], ['Рога демона', 140, 'head'], ['Диадема', 260, 'head'], ['Императорская корона', 2500, 'head'],
    ['Монокль', 30, 'face'], ['Тёмные очки', 20, 'face'], ['Усы', 10, 'face'], ['Клоунский нос', 8, 'face'], ['Противогаз', 75, 'face'], ['Кибервизор', 380, 'face'], ['Карнавальная маска', 700, 'face'],
    ['Медаль', 30, 'neck'], ['Цветочная гирлянда', 22, 'neck'], ['Бандана', 14, 'neck'], ['Золотая цепь', 320, 'neck'], ['Рубиновое колье', 900, 'neck'],
    ['Футболка', 15, 'body'], ['Тельняшка', 25, 'body'], ['Худи', 60, 'body'], ['Комбинезон', 70, 'body+legs'], ['Свитер с оленем', 55, 'body'], ['Кимоно', 160, 'body+waist'], ['Смокинг', 240, 'body'], ['Спортивный костюм', 90, 'body+legs'], ['Косуха', 190, 'body'], ['Мантия звездочёта', 650, 'body+waist'], ['Неоновый костюм', 1200, 'body+legs'], ['Золотые доспехи', 2200, 'body+legs+waist'], ['Алмазные доспехи', 4500, 'body+legs+waist'],
    ['Килт', 40, 'waist'], ['Пояс чемпиона', 420, 'waist'], ['Пояс мастера', 35, 'waist'],
    ['Джинсы', 20, 'legs'], ['Шорты', 12, 'legs'], ['Полосатые штаны', 28, 'legs'], ['Золотые поножи', 600, 'legs'],
    ['Кеды', 12, 'feet'], ['Резиновые сапоги', 18, 'feet'], ['Ковбойские сапоги', 50, 'feet'], ['Тапочки-зайчики', 45, 'feet'], ['Неоновые кроссовки', 300, 'feet'], ['Крылатые сандалии', 850, 'feet'],
    ['Варежки', 12, 'hands'], ['Боксёрские перчатки', 48, 'hands'], ['Белые перчатки', 20, 'hands'], ['Перчатки силы', 1500, 'hands'],
    ['Воздушный шарик', 20, 'back'], ['Гитара за спиной', 65, 'back'], ['Черепаший панцирь', 55, 'back'], ['Две катаны', 130, 'back'], ['Крылья бабочки', 180, 'back'], ['Крылья летучей мыши', 280, 'back'], ['Королевская мантия', 750, 'back'], ['Ангельские крылья', 1600, 'back'], ['Огненные крылья', 3500, 'back'], ['Крылья дракона', 2800, 'back'], ['Кольцо галактики', 6000, 'back'],
  ]) ACC.push({ n, p, lv: wearLv(p), slot });
  for (const [n, p] of [['Поросёнок', 15], ['Коровка', 20], ['Арбузик', 25], ['Мышонок', 20], ['Ёжик', 35], ['Картошка', 10], ['Клубничка', 30], ['Божья коровка', 45], ['Тостер', 60], ['Мумия', 70], ['Львёнок', 80], ['Черепашка', 90], ['Осьминог', 110], ['Клоун', 75], ['Викинг', 160], ['Самурай', 260], ['Джинн', 300], ['Фараон', 380], ['Киберпанк', 550], ['Лавовый голем', 750], ['Ледяная королева', 900], ['Ангел', 1300], ['Тёмный властелин', 1600], ['Стальной дракон', 2200], ['Феникс', 3000], ['Галактика', 4500], ['Повелитель миров', 7500], ['Искательница', 130], ['Скейтер', 55], ['Паладин', 480], ['Шеф-повар', 85], ['Водолаз', 210], ['Панк', 95], ['Лесная лучница', 340], ['Механик', 120], ['Грибной шаман', 420], ['Пугало', 40], ['Волк-воин', 650], ['Хрустальный страж', 1800]]) extraSkins.push({ n, p });
  for (const v of Object.values(instruments)) if (v.cost) v.cost = costUp(v.cost);
  // достижения: сколько нужно для одной, двух и трёх звёзд
  const ACH = { wood: [100, 1000, 5000], stone: [100, 1000, 5000], kill: [20, 200, 1000], boss: [1, 5, 25], fish: [20, 150, 600], gem: [50, 400, 2000], harvest: [30, 300, 1500], place: [200, 2000, 10000],
    drive: [2000, 20000, 100000], quest: [5, 40, 200], cook: [10, 80, 400], pet: [20, 150, 600], sale: [5, 50, 300], day: [3, 20, 100], gift: [3, 20, 80], sea: [1, 5, 20], fly: [1000, 10000, 50000],
    walk: [3000, 30000, 150000], swim: [200, 2000, 10000], horse: [1000, 10000, 50000], taxi: [1000, 10000, 50000], chute: [1, 10, 50], sky: [30, 55, 80], world: [4, 12, 30],
    chest: [5, 50, 300], spot: [1, 8, 30], haul: [5, 50, 300], ngift: [10, 100, 500], brew: [3, 30, 150], isle: [1, 10, 50], tmap: [1, 10, 40], night: [3, 25, 100], faint: [3, 25, 100], win: [1, 10, 50], goal: [3, 30, 150],
    bug: [3, 30, 150], plant: [5, 50, 300], tame: [1, 5, 20], breed: [2, 20, 100], build: [1, 5, 20], tune: [3, 15, 60], repair: [3, 25, 100], el: [10, 100, 500],
    buy: [5, 50, 300], emote: [10, 100, 500], time: [60, 600, 3000], level: [5, 15, 30], star: [15, 50, 100] };
  const api = { LD, GD, WORLD_R: 5e4, ACH, VEH, PARTS, TUNE, tuneCost, priceUp, costUp, ACC, outfit, extraSkins, instruments, songs, makeWorld, mobBody, mobHits, seatHeight, worldInfo, rng, BIOMES, collide, BS, BLOCKS, EL, STAIRS, blockBox };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.IslandWorld = api;
})(this);
