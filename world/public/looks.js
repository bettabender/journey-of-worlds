// Мастерская обликов: из чего собираются скины и одежда игроков. Общее для сервера и браузера.
// Работа хранится рецептом: номера деталей, цвета и рисунок по клеткам. Рецепт ложится на любое тело.
(function (root) {
  // детали скина: поле → [название, варианты]
  const PART = {
    b: ['Телосложение', ['Обычное', 'Стройное', 'Крепкое', 'Пухлое', 'Крупное', 'Робот', 'Шарик']],
    h: ['Форма головы', ['Обычная', 'Круглая', 'Широкая', 'Вытянутая', 'Кубик', 'Большая']],
    er: ['Уши', ['Без ушей', 'Как у людей', 'Кошачьи', 'Медвежьи', 'Заячьи', 'Лисьи', 'Эльфийские', 'Мышиные', 'Собачьи', 'Антенны']],
    ns: ['Нос', ['Без носа', 'Обычный', 'Кошачий', 'Медвежий', 'Пятачок', 'Клюв', 'Морковка']],
    ey: ['Глаза', ['Точки', 'С ресницами', 'Большие', 'Космические', 'Овалы', 'Светящиеся', 'Щёлочки', 'Сердитые', 'Со звёздочкой']],
    mo: ['Рот', ['Улыбка', 'Кошачий', 'Без рта']],
    fc: ['На лице', ['Ничего', 'Румянец', 'Веснушки', 'Борода', 'Усы', 'Очки', 'Тёмные очки', 'Повязка на глаз', 'Маска ниндзя', 'Шрам']],
    hr: ['Причёска', ['Без волос', 'Короткая', 'Растрёпанная', 'Каре', 'Длинная', 'Хвост', 'Два хвостика', 'Пучок', 'Ирокез', 'Кудри', 'Шипы']],
    hd: ['На голове', ['Ничего', 'Корона', 'Нимб', 'Рожки', 'Кепка', 'Цилиндр', 'Бантик', 'Венок', 'Наушники', 'Колпак мага', 'Оленьи рога']],
    tp: ['Верх', ['Мех или кожа', 'Футболка', 'Кофта', 'Худи', 'Куртка', 'Жилет', 'Мантия', 'Доспех', 'Комбинезон', 'Платье', 'Смокинг']],
    lg: ['Низ', ['Без штанов', 'Штаны', 'Шорты', 'С полосой', 'Доспех']],
    ft: ['Обувь', ['Босиком', 'Кеды', 'Сапоги', 'Ботинки', 'Лапы']],
    bk: ['За спиной', ['Ничего', 'Хвост кота', 'Хвост лисы', 'Хвост дракона', 'Плащ', 'Крылья ангела', 'Крылья дракона', 'Крылья бабочки', 'Рюкзак', 'Панцирь']],
  };
  // детали, за которые мастерская берёт больше
  const RARE = { hd: { 1: 15, 2: 20, 3: 10, 10: 10 }, bk: { 4: 10, 5: 40, 6: 40, 7: 30 }, tp: { 6: 10, 7: 20, 10: 10 }, lg: { 4: 10 }, ey: { 5: 10 } };
  const KIND = {
    skin: { n: 'Скин', cost: 30, c: ['Кожа или мех', 'Живот, уши, нос', 'Волосы', 'Глаза', 'Верх', 'Отделка', 'Низ', 'Обувь', 'На голове', 'За спиной'] },
    top: { n: 'Верх', cost: 15, slot: 'body', c: ['Ткань', 'Отделка', 'Детали'], m: ['Футболка', 'Майка', 'Кофта', 'Худи', 'Куртка', 'Жилет', 'Платье', 'Броня'], x: ['Карман', 'Пуговицы', 'Молния', 'Погоны', 'Шарф', 'Пояс'], rare: { 7: 25, 6: 5 } },
    legs: { n: 'Низ', cost: 12, slot: 'legs', c: ['Ткань', 'Отделка', 'Детали'], m: ['Брюки', 'Шорты', 'Широкие', 'Юбка', 'Поножи'], x: ['Полосы', 'Наколенники', 'Карманы', 'Отвороты'], rare: { 4: 20 } },
    feet: { n: 'Обувь', cost: 12, slot: 'feet', c: ['Верх', 'Подошва', 'Детали'], m: ['Кеды', 'Сапоги', 'Ботинки', 'Тапочки', 'Кроссовки'], x: ['Шнурки', 'Пряжка', 'Крылышки', 'Светящаяся подошва'], xr: { 2: 15, 3: 15 } },
    head: { n: 'Шапка', cost: 12, slot: 'head', c: ['Основа', 'Отделка', 'Детали'], m: ['Кепка', 'Вязаная шапка', 'Панама', 'Цилиндр', 'Корона', 'Ушки', 'Шлем', 'Шляпа мага'], x: ['Помпон', 'Перо', 'Звезда', 'Рожки', 'Цветок'], rare: { 4: 25, 6: 15 } },
    back: { n: 'За спину', cost: 15, slot: 'back', c: ['Основа', 'Отделка', 'Детали'], m: ['Плащ', 'Рюкзак', 'Крылья ангела', 'Крылья дракона', 'Крылья бабочки', 'Щит'], x: ['Меховой ворот', 'Кайма', 'Самоцвет'], rare: { 2: 40, 3: 40, 4: 30 } },
  };
  // где можно рисовать: [клеток вокруг, клеток в высоту]
  const GRID = { b: [40, 16], h: [48, 16], al: [14, 9], ar: [14, 9], ll: [16, 8], lr: [16, 8], s: [40, 9], c: [20, 18], d: [36, 8], k: [14, 14] };
  const surfs = r => {
    if (r.k === 'skin') return ['b', 'h', 'al', 'ar', ...(r.tp === 6 || r.tp === 9 ? ['s'] : []), 'll', 'lr', ...(r.bk === 4 ? ['c'] : r.bk === 8 ? ['k'] : [])];
    if (r.k === 'top') return ['b', ...(r.m === 1 || r.m === 5 ? [] : ['al', 'ar']), ...(r.m === 6 ? ['s'] : [])];
    if (r.k === 'legs') return r.m === 3 ? ['s'] : ['ll', 'lr'];
    if (r.k === 'head') return r.m === 4 || r.m === 5 ? [] : ['d'];
    if (r.k === 'back') return r.m === 0 ? ['c'] : r.m === 1 || r.m === 5 ? ['k'] : [];
    return [];
  };
  const CH = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdef', MAXPAL = CH.length;
  // рисунок ↔ строка: «A12.3» — двенадцать клеток цвета A и три пустых
  function pack(a) { let s = ''; for (let i = 0; i < a.length;) { let j = i; while (j < a.length && a[j] === a[i]) j++; s += (a[i] < 0 ? '.' : CH[a[i]]) + (j - i > 1 ? j - i : ''); i = j; } return /^\.\d*$/.test(s) ? '' : s; }
  function unpack(s, n) { const a = new Array(n).fill(-1); if (typeof s !== 'string') return a; let i = 0; for (const [, c, q] of s.matchAll(/([A-Za-f.])(\d{0,4})/g)) { const v = c === '.' ? -1 : CH.indexOf(c); let k = q ? +q : 1; while (k-- > 0 && i < n) a[i++] = v; if (i >= n) break; } return a; }
  const HEX = /^[0-9a-f]{6}$/, num = (v, n) => Number.isInteger(v) && v >= 0 && v < n ? v : 0;
  // привести чужой рецепт к правильному виду; null — это не рецепт
  function fix(r) {
    if (!r || typeof r !== 'object' || !Object.hasOwn(KIND, r.k)) return null;
    const K = KIND[r.k], o = { k: r.k };
    if (r.k === 'skin') for (const f in PART) o[f] = num(r[f], PART[f][1].length); else { o.m = num(r.m, K.m.length); o.x = num(r.x, 1 << K.x.length); }
    o.c = K.c.map((_, i) => Array.isArray(r.c) && HEX.test(r.c[i]) ? r.c[i] : 'cccccc');
    if (r.g) o.g = 1;
    const pl = (Array.isArray(r.pl) ? r.pl : []).slice(0, MAXPAL).map(c => HEX.test(c) ? c : 'cccccc'), p = {};
    const used = new Map(), src = r.p && typeof r.p === 'object' ? r.p : {};
    for (const s of surfs(o)) { const n = GRID[s][0] * GRID[s][1], a = unpack(src[s], n).map(v => { if (v < 0 || !pl[v]) return -1; if (!used.has(v)) used.set(v, used.size); return used.get(v); }), t = pack(a); if (t) p[s] = t; }
    if (used.size) { o.pl = [...used.keys()].map(v => pl[v]); o.p = p; } else delete o.g;
    return o;
  }
  const slot = r => r.k === 'top' && r.m === 6 ? 'body+waist' : KIND[r.k].slot || '';
  // сколько мастерская берёт за пошив
  function cost(r) {
    const K = KIND[r.k]; let c = K.cost;
    if (r.k === 'skin') { for (const f in RARE) c += RARE[f][r[f]] | 0; } else { c += (K.rare || {})[r.m] | 0; for (const i in K.xr || {}) if (r.x >> i & 1) c += K.xr[i]; }
    return c + (r.g ? 10 : 0);
  }
  const SHARE = .7, PMAX = 3000, share = p => Math.max(1, Math.floor(p * SHARE + 1e-9));
  // ---------- рисунки: штампы и узоры; одни и те же в редакторе и в готовых примерах ----------
  const STAMP = {
    heart: ['Сердце', '.##.##. ####### ####### .#####. ..###.. ...#...'], star: ['Звезда', '...#... ...#... ####### .#####. ..###.. .##.##. .#...#.'], bolt: ['Молния', '...##. ..##.. .##... .##### ...##. ..##.. .##... .#....'],
    skull: ['Череп', '.#####. ####### #..#..# #..#..# ####### .#####. .#.#.#.'], smile: ['Смайлик', '.######. ######## ##.##.## ######## #.####.# ##....## .######.'], paw: ['Лапка', '.#..#. ##..## ......  .####. ###### .####.'.replace('  ', ' ')],
    flower: ['Цветок', '..##... ..###.. ###.### ##...## ###.### ..###.. ...##..'], drop: ['Капля', '...#... ..###.. ..###.. .#####. .#####. .#####. ..###..'], crown: ['Корона', '#..#..# #.###.# ####### ####### #######'], moon: ['Месяц', '..###. .##... ##.... ##.... ##.... .##... ..###.'],
    cat: ['Кот', '#.....# ##...## ####### #.###.# ####### ###.### .#####.'], sword: ['Меч', '...#... ...#... ...#... ...#... .#####. ...#... ...#...'], note: ['Нота', '..####. ..#..#. ..#..#. ..#..#. .##.##. ###.### .#...#.'], gem: ['Кристалл', '.#####. ####### ####### .#####. ..###.. ...#...'],
  };
  const DIG = ['### #.# #.# #.# ###', '.#. ##. .#. .#. ###', '### ..# ### #.. ###', '### ..# ### ..# ###', '#.# #.# ### ..# ..#', '### #.. ### ..# ###', '### #.. ### #.# ###', '### ..# ..# .#. .#.', '### #.# ### #.# ###', '### #.# ### ..# ###'];
  DIG.forEach((d, i) => { STAMP['d' + i] = [String(i), d]; });
  const bits = id => STAMP[id][1].split(' ').map(s => [...s].map(c => c === '#'));
  // узор: (u, v, U, V) → красить ли клетку; 0…2 — номер цвета
  const h2 = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const blob = (u, v, U, k) => { const g = (x, y) => h2((x % k + k) % k, y + 7), x = u / U * k, y = v / 3.2, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
  const PATTERN = {
    hor: ['Полосы', (u, v) => v % 4 < 2], ver: ['Полосы вдоль', (u, v, U) => u % 4 < 2], check: ['Клетка', (u, v) => (u >> 1) + (v >> 1) & 1], plaid: ['Шотландка', (u, v) => v % 5 === 0 || u % 5 === 0], dots: ['Горошек', (u, v) => u % 4 === (v % 4 < 2 ? 0 : 2) && v % 2 === 0],
    camo: ['Камуфляж', (u, v, U) => blob(u, v, U, Math.max(3, U / 4 | 0)) > .54], spots: ['Пятна', (u, v, U) => blob(u + 3, v * 1.6, U, Math.max(3, U / 3 | 0)) > .68], zig: ['Зигзаг', (u, v) => (v + Math.abs(u % 8 - 4)) % 6 < 2], tiger: ['Тигр', (u, v, U) => { const c = Math.min(u, U - u) / U; return (v * 1.3 + Math.sin(u * .9) * 1.1) % 4 < 1.4 && c < .36; }], stars: ['Звёзды', (u, v) => h2(u, v) > .92], fade: ['Переход', (u, v, U, V) => h2(u + 9, v) < Math.pow(v / (V - 1), 1.3)],
  };
  const stampOn = (a, U, V, id, cu, cv, c) => { const B = bits(id), h = B.length, w = B[0].length; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (B[y][x]) { const v = cv - (h >> 1) + y, u = ((cu - (w >> 1) + x) % U + U) % U; if (v >= 0 && v < V) a[v * U + u] = c; } return a; };
  const fillOn = (a, U, V, id, c) => { const f = PATTERN[id][1]; for (let v = 0; v < V; v++) for (let u = 0; u < U; u++) if (f(u, v, U, V)) a[v * U + u] = c; return a; };
  // короткая запись рисунка для примеров: «что цвет [столбец строка]»; r0–r1 — ряды
  function draw(r, map) { const p = {}, pl = []; const ci = c => { let i = pl.indexOf(c); if (i < 0) i = pl.push(c) - 1; return i; };
    for (const [ks, L] of Object.entries(map)) for (const s of ks.split(',')) { const [U, V] = GRID[s], a = new Array(U * V).fill(-1); for (const [t, col, x, y] of L) { const c = ci(col); if (t === 'rows') { for (let v = x; v <= y; v++) for (let u = 0; u < U; u++) a[v * U + u] = c; } else if (PATTERN[t]) fillOn(a, U, V, t, c); else stampOn(a, U, V, t, x, y, c); } p[s] = pack(a); }
    return fix({ ...r, pl, p }); }
  const S0 = { k: 'skin', b: 0, h: 0, er: 0, ns: 0, ey: 0, mo: 0, fc: 0, hr: 0, hd: 0, tp: 0, lg: 0, ft: 0, bk: 0 }, C = s => s.split(' ');
  const DEMO = [
    { n: 'Уличный гонщик', p: 90, r: draw({ ...S0, er: 1, ns: 1, hr: 2, tp: 4, lg: 3, ft: 1, fc: 9, c: C('f2c39b e8b48c 3a2a24 2a1a10 d8343a f4f4f8 2c3046 23232e 23232e 23232e') }, { b: [['bolt', 'ffd23a', 20, 7], ['d7', 'ffffff', 4, 6], ['d7', 'ffffff', 0, 6]], 'al,ar': [['rows', 'ffffff', 3, 4]] }) },
    { n: 'Рыжий кот-рокер', p: 110, r: draw({ ...S0, b: 1, er: 2, ns: 2, mo: 1, ey: 2, fc: 6, tp: 5, lg: 1, ft: 3, bk: 1, c: C('f0964a fff0dc 7a3a1a 2a1a10 2a2636 e8e8f0 4a5a86 2a2636 d8343a f0964a') }, { h: [['tiger', 'c8662a']], b: [['skull', 'ff4d6d', 0, 7]] }) },
    { n: 'Звёздный волшебник', p: 150, r: draw({ ...S0, b: 1, h: 1, er: 6, ns: 1, ey: 8, hr: 4, hd: 9, tp: 6, ft: 3, bk: 4, g: 1, c: C('f6d0b0 e8b48c e8e4f8 3a2a6a 3a2a86 ffd23a 2a2050 2a2050 3a2a86 2a1f66') }, { b: [['stars', 'fff2a0']], s: [['stars', 'fff2a0'], ['moon', 'ffd23a', 20, 4]], c: [['moon', 'ffe27a', 10, 7], ['stars', '9ae8ff']] }) },
    { n: 'Неоновый робот', p: 160, r: draw({ ...S0, b: 5, h: 4, er: 9, ey: 5, mo: 2, tp: 0, ft: 2, g: 1, c: C('39405a 2af0ff 2a1a10 2af0ff 39405a 2af0ff 2a3048 1c2030 39405a 39405a') }, { b: [['smile', '1c2030', 20, 8]], 'al,ar': [['rows', 'ff2aa0', 6, 6]], 'll,lr': [['rows', 'ff2aa0', 5, 5]], h: [['rows', 'ff2aa0', 1, 1]] }) },
    { n: 'Клубничный зайка', p: 80, r: draw({ ...S0, h: 1, er: 4, ns: 2, ey: 1, mo: 1, fc: 1, tp: 9, ft: 4, bk: 0, hd: 6, c: C('fff2f4 ffc2d0 ffffff 5a2a3a ff5a7a ffffff ffc2d0 ff8fa8 ff5a7a ffffff') }, { b: [['dots', 'fff2a0']], s: [['dots', 'fff2a0']] }) },
    { n: 'Дракон-страж', p: 170, r: draw({ ...S0, b: 4, h: 3, er: 6, ns: 3, ey: 6, hd: 3, tp: 7, lg: 4, ft: 2, bk: 6, c: C('4aa86a d8e89a 2a4a3a ffd23a 8a96aa ffc93c 5a6478 4a5468 f4ead0 3a8a56') }, { h: [['spots', '2f8a50']], b: [['crown', 'ffc93c', 0, 6]] }) },
    { n: 'Футболка «Сердце»', p: 25, r: draw({ k: 'top', m: 0, x: 0, c: C('ffffff ff5d8f ff5d8f') }, { b: [['heart', 'ff3a6a', 20, 7]], 'al,ar': [['rows', 'ff8fb8', 5, 5]] }) },
    { n: 'Худи «Кот внутри»', p: 35, r: draw({ k: 'top', m: 3, x: 1, c: C('3a3450 ffd23a 2a2640') }, { b: [['cat', 'ffd23a', 20, 9], ['paw', 'ffd23a', 0, 7]] }) },
    { n: 'Форма № 10', p: 30, r: draw({ k: 'top', m: 0, x: 0, c: C('2f6fd8 ffffff ffd23a') }, { b: [['ver', '2358b4'], ['d1', 'ffffff', 38, 7], ['d0', 'ffffff', 2, 7], ['star', 'ffd23a', 15, 4]] }) },
    { n: 'Платье «Ночное небо»', p: 45, r: draw({ k: 'top', m: 6, x: 0, g: 1, c: C('2a2a6a 8a7aff ffe27a') }, { b: [['stars', 'fff2c0']], s: [['stars', 'fff2c0'], ['moon', 'ffe27a', 10, 4]] }) },
    { n: 'Камуфляжные брюки', p: 28, r: draw({ k: 'legs', m: 0, x: 4, c: C('6a7a4a 4a3a2a 55643a') }, { 'll,lr': [['camo', '3f4a2c'], ['spots', '8a8458']] }) },
    { n: 'Клетчатая юбка', p: 25, r: draw({ k: 'legs', m: 3, x: 0, c: C('b8323e 2a2636 ffffff') }, { s: [['plaid', '2a2636'], ['dots', 'ffd9a0']] }) },
    { n: 'Кроссовки «Комета»', p: 45, r: fix({ k: 'feet', m: 4, x: 9, c: C('2a2a44 2af0ff ff5d8f') }) },
    { n: 'Шапка «Улыбка»', p: 25, r: draw({ k: 'head', m: 1, x: 1, c: C('ffd23a f0a83a ffffff') }, { d: [['smile', '5a3a1a', 18, 4]] }) },
    { n: 'Панама «Тропики»', p: 28, r: draw({ k: 'head', m: 2, x: 16, c: C('4fc1a6 ffe9b0 ff8fb8') }, { d: [['zig', 'fff2a0']] }) },
    { n: 'Плащ героя', p: 40, r: draw({ k: 'back', m: 0, x: 4, c: C('d8343a ffd23a 5ad8ff') }, { c: [['bolt', 'ffd23a', 10, 8]] }) },
    { n: 'Рюкзак «Мишка»', p: 35, r: draw({ k: 'back', m: 1, x: 2, c: C('a8764a e8c48a 5a3a24') }, { k: [['cat', 'f4e0bc', 7, 8]] }) },
    { n: 'Крылья заката', p: 90, r: fix({ k: 'back', m: 4, x: 0, c: C('ff7a4a ffd23a ff5d8f') }) },
  ];
  const api = { STAMP, PATTERN, bits, stampOn, fillOn, DEMO, S0, PART, KIND, RARE, GRID, CH, MAXPAL, surfs, pack, unpack, fix, slot, cost, share, SHARE, PMAX, LV: 2, MAX: 40, DAY: 12 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Looks = api;
})(this);
