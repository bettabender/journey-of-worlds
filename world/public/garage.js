// Большой тюнинг машин. Данные (детали, цены, проверка набора) общие для сервера и браузера;
// Garage(env) — детали на модели, покраска с узорами и наклейками, окно гаража с живым просмотром.
(() => {
  // ---------- детали: [название, цена, для каких машин нет] ----------
  const I = (n, m = 0, x = 0) => ({ iron: n, ...(m ? { copper: m } : {}), ...(x ? { gold: x } : {}) });
  const O = {
    fb: ['Передний бампер', [['Заводской'], ['Спортивный', I(2)], ['Гоночный со сплиттером', I(3, 1)], ['Силовая дуга', I(5)], ['С клыками', I(3, 0, 1)], ['Хромированный', I(2, 2)]]],
    rb: ['Задний бампер', [['Заводской'], ['Спортивный', I(2)], ['Диффузор', I(3, 1)], ['Силовая балка', I(4)], ['Хромированный', I(2, 2)]]],
    sk: ['Юбки и пороги', [['Нет'], ['Узкие юбки', I(2)], ['Широкие юбки', I(3)], ['Трубы-подножки', I(3)], ['Светящиеся пороги', I(2, 2)]]],
    fe: ['Арки колёс', [['Заводские'], ['Накладки на болтах', I(3)], ['Широкие арки', I(4)], ['Брызговики', { rubber: 2 }]]],
    hd: ['Капот', [['Заводской'], ['Воздухозаборник', I(2)], ['Две ноздри', I(2)], ['Мотор наружу', I(5, 3)], ['Ребро по центру', I(2)], ['Жабры', I(2)]]],
    rf: ['Крыша', [['Заводская'], ['Без крыши', I(1)], ['Обтекаемая', I(4)], ['Стеклянная', { iron: 2, sand: 4 }], ['Мягкий тент', { wool: 3, iron: 1 }], ['С багажником', I(4)], ['С прожекторами', I(4, 3)], ['С воздухозаборником', I(4)]]],
    tp: ['Украшение сверху', [['Нет'], ['Антенна с шариком', I(1)], ['Шашечки такси', I(1, 1)], ['Мигалка', I(1, 2)], ['Кошачьи ушки', { wool: 2 }], ['Акулий плавник', I(2)], ['Пропеллер', { wood: 2, iron: 1 }], ['Резиновая утка', { rubber: 3 }], ['Корона', { gold: 3 }], ['Рога', { wood: 3 }], ['Флажок', { wool: 1, wood: 1 }], ['Ракета', I(3, 1)]]],
    s: ['Спойлер', [['Без спойлера'], ['Малый спойлер'], ['Гоночное антикрыло'], ['Утиный хвост'], ['Двойное крыло'], ['Лебединая шея'], ['Хвостовой плавник']]],
    ex: ['Выхлоп', [['Спрятан'], ['Одна труба', I(1)], ['Две трубы', I(2)], ['Четыре трубы', I(3)], ['Трубы вбок', I(3)], ['Трубы вверх', I(4)]]],
    hl: ['Фары', [['Заводские'], ['Двойные круглые', I(1, 2)], ['Злой взгляд', I(1, 2)], ['Сплошная полоса', I(1, 3)], ['Кольца', I(1, 2)], ['Квадратные', I(1, 1)]]],
    tl: ['Задние фонари', [['Заводские'], ['Сплошная полоса', I(1, 2)], ['Круглые', I(1, 1)], ['Из точек', I(1, 1)], ['Сердечки', I(1, 1)]]],
    ws: ['Диски', [['Заводские'], ['Пять спиц', I(3)], ['Звезда', I(3)], ['Тонкие спицы', I(3)], ['Сплошные', I(2)], ['Турбина', I(4)], ['Ретро-колпаки', I(2, 1)], ['Паутина', I(4)], ['Светящиеся', I(3, 3)]]],
    wz: ['Размер колёс', [['Заводской'], ['Меньше', I(1)], ['Больше', { rubber: 2, iron: 1 }], ['Огромные', { rubber: 4, iron: 2 }]]],
    tw: ['Полоса на шинах', [['Нет'], ['Белая', { rubber: 1 }], ['Красная', { rubber: 1 }], ['Жёлтая', { rubber: 1 }], ['В цвет дисков', { rubber: 1 }]]],
    cb: ['Развал колёс', [['Ровно'], ['Немного', I(1)], ['Сильно', I(1)]]],
    fi: ['Покрытие', [['Матовое'], ['Глянец', { sand: 1 }], ['Металлик', I(2)], ['Хром', I(3, 2)], ['Хамелеон', { gems: 2, sand: 2 }], ['Светится в темноте', { copper: 3, sand: 2 }]]],
    pt: ['Узор', [['Без узора'], ['Гоночные полосы'], ['Полоса вдоль борта'], ['Тёмный низ'], ['Наискосок'], ['Переход вдоль'], ['Переход вверх'], ['Пламя'], ['Шашечки'], ['Камуфляж'], ['Разряд молнии'], ['Горошек'], ['Карбон'], ['Звёздное небо'], ['Тигр'], ['Потёки краски'], ['Волны'], ['Чешуя']].map((a, i) => i ? [a[0], { copper: 1, sand: 1 }] : a)],
    dt: ['Металлические детали', [['Хром'], ['Чёрные', I(1)], ['Золотые', { gold: 2 }], ['Белые', I(1)], ['В цвет кузова', I(1)], ['Медные', { copper: 2 }]]],
    gl: ['Стёкла', [['Прозрачные'], ['Лёгкая тонировка', { sand: 1 }], ['Тёмная тонировка', { sand: 2 }], ['Синие', { sand: 2 }], ['Розовые', { sand: 2 }], ['Золотые', { sand: 2 }], ['Зелёные', { sand: 2 }]]],
    lc: ['Цвет света фар', [['Тёплый'], ['Белый', { copper: 1 }], ['Голубой', { copper: 1 }], ['Жёлтый', { copper: 1 }], ['Зелёный', { copper: 1 }], ['Розовый', { copper: 1 }], ['Фиолетовый', { copper: 1 }], ['Красный', { copper: 1 }]]],
    hn: ['Клаксон', [['Заводской'], ['Грузовой', { copper: 1 }], ['Звонок', { copper: 1 }], ['Утка', { rubber: 1 }], ['Мелодия', { copper: 2 }], ['Петух', { copper: 1 }], ['Сирена', { copper: 2 }]]],
    sm: ['Дым из-под колёс', [['Обычный'], ['Белый', { rubber: 1 }], ['Красный', { rubber: 1 }], ['Синий', { rubber: 1 }], ['Зелёный', { rubber: 1 }], ['Розовый', { rubber: 1 }], ['Фиолетовый', { rubber: 1 }], ['Радужный', { rubber: 2, gems: 1 }]]],
  };
  // чего у машины не бывает: у монстр-трака нет места для порогов, у открытых машин нечего снимать
  const NO = { 28: { rf: [1, 5], fe: [3] }, 29: { sk: [1, 2, 3, 4], rf: [1], fe: [1, 2] }, 30: { rf: [1] }, 31: { rf: [1] } };
  const NUM = { bw: ['Ширина кузова', -2, 4], nl: ['Длина носа', -2, 4], bl: ['Длина хвоста', -2, 4], rh: ['Высота крыши', -1, 4], wd: ['Клин', -2, 3], lf: ['Высота над землёй', -2, 4] };
  const COL = { c1: ['Цвет кузова', { copper: 1 }], c2: ['Второй цвет', { copper: 1 }], c3: ['Цвет узора', {}], cw: ['Диски', { copper: 1 }], cs: ['Сиденья', { wool: 1 }] };
  const STICK = ['Надпись', 'Звезда', 'Сердце', 'Разряд молнии', 'Огонь', 'Корона', 'Череп', 'Лапа', 'Гриб', 'Гусь', 'Кот', 'Ракета', 'Шестерня', 'Кристалл', 'Луна', 'Цветок', 'Улыбка', 'Стрела', 'Щит', 'Финишный флаг', 'Пасть акулы', 'Глаза', 'Крылья', 'Рыба', 'Номер в круге', 'Клевер', 'Снежинка', 'Мишень'];
  const SIDES = ['Оба борта', 'Левый борт', 'Правый борт', 'Капот и крыша', 'Спереди', 'Сзади'];
  const MAX_ST = 8, KIT = Object.keys(O).filter(k => k !== 's'), CARS = [26, 27, 28, 29, 30, 31], ST_COST = { wool: 1 }, NUM_COST = { iron: 2 };
  const int = (v, a, b, d = 0) => Number.isInteger(v) ? Math.max(a, Math.min(b, v)) : d;
  const can = (kind, k, i) => !(NO[kind] && NO[kind][k] && NO[kind][k].includes(i));
  // приводим набор к правилам: лишнее и заводское выбрасываем. text — проверка надписей на сервере
  function clean(l, kind, text = s => s) {
    const r = {}; if (!l || typeof l !== 'object') return r;
    for (const k of KIT) { const v = int(l[k], 0, O[k][1].length - 1); if (v && can(kind, k, v)) r[k] = v; }
    for (const k in NUM) { const v = int(l[k], NUM[k][1], NUM[k][2]); if (v) r[k] = v; }
    for (const k in COL) if (Number.isInteger(l[k]) && l[k] >= 0 && l[k] <= 0xffffff) r[k] = l[k];
    if (!r.pt) delete r.c3;
    if (Array.isArray(l.st)) { const st = []; for (const q of l.st.slice(0, MAX_ST)) { if (!Array.isArray(q)) continue; const id = int(q[0], 0, STICK.length - 1), n = [id, int(q[1], 0, 5), int(q[2], -100, 100), int(q[3], -100, 100), int(q[4], 1, 10, 4), int(q[5], 0, 23), int(q[6], 0, 0xffffff, 0xffffff)]; if (id === 0 || id === 24) { const t = text(String(q[7] ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, id ? 3 : 12)); if (!t) continue; n.push(t); } st.push(n); } if (st.length) r.st = st; }
    return r;
  }
  function cost(l) {
    const c = {}, add = q => { for (const k in q || {}) c[k] = (c[k] || 0) + q[k]; }; if (!l) return c;
    for (const k of KIT) if (l[k]) add(O[k][1][l[k]] && O[k][1][l[k]][1]); for (const k in NUM) if (l[k]) add(NUM_COST); for (const k in COL) if (l[k] !== undefined) add(COL[k][1]);
    for (let i = 0; i < (l.st || []).length; i++) add(ST_COST); return c;
  }
  // короткая метка набора: по ней браузер понимает, что машину перекрасили
  const mark = l => { const s = l && Object.keys(l).length ? JSON.stringify(l) : ''; if (!s) return 0; let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0 || 1; };
  const GRIP = [0, 1, 2, 1, 2, 2, 1];
  const D = { O, NO, NUM, COL, STICK, SIDES, KIT, CARS, MAX_ST, GRIP, can, clean, cost, mark };
  if (typeof module !== 'undefined' && module.exports) { module.exports = D; return; }

  // ================= браузер =================
  const LIGHT = [0xfff6c0, 0xffffff, 0x9fdcff, 0xffd23a, 0x7dff9a, 0xff8ad8, 0xb48aff, 0xff5a4a], SMOKE = [null, ['#ffffff', '#f0f4ff'], ['#ff4a4a', '#ff8a7a'], ['#3a8aff', '#8ac0ff'], ['#3ad86a', '#9af0b0'], ['#ff6ac8', '#ffb0e4'], ['#a05aff', '#d0a8ff'], ['#ff5a5a', '#ffd23a', '#5ad86a', '#4aa0ff', '#c06aff']];
  const PAL = [0xd8343a, 0xff5a3a, 0xff8a2a, 0xffb52a, 0xf2c230, 0xffe66a, 0xa8d83a, 0x3aa85a, 0x1f7a4a, 0x2ac0a0, 0x4ad8e8, 0x3a7ad8, 0x2446a8, 0x1a2450, 0x6a4ad8, 0xa04ad8, 0xff7ad0, 0xf0489a, 0x8a2a4a, 0x7a4a2a, 0xc8a070, 0xf4f4f4, 0x9aa2ae, 0x2a2a30];
  const GLASS = [[0x9fd8ff, .4], [0x5a7486, .55], [0x14181e, .82], [0x2a6aff, .6], [0xff6ac0, .55], [0xffb52a, .58], [0x2ad87a, .55]];
  const METAL = [0xb8bcc4, 0x1c1e24, 0xe8b83a, 0xf4f4f4, -1, 0xc8783a];
  // размеры машин: F/R бамперы [y, z, полуширина], S пороги [y, z0, z1, x], H капот [y, z, ширина, длина, наклон],
  // T крыша [y, z0, z1, полуширина, есть ли своя], E место спойлера [y, z, полуширина], X выхлоп [y, z, x], L фары, G фонари, P украшение без крыши, B границы кузова
  const K = {
    26: { F: [.475, 1.36, .76, .16], R: [.475, -1.36, .76, .16], S: [.42, -.48, .48, .77], H: [1.0, .9, 1.3, .62, .12], T: [1.87, -.58, .42, .64, 1], E: [1.02, -1.16, .7], X: [.31, -1.4, .5], A: .9, L: [.56, .767, 1.29, .13], G: [.54, .77, -1.28], P: [1.05, -1.0], B: [[-1.45, 1.45], [.3, 1.95], .95], rh: 1 },
    27: { F: [.61, 1.95, .92, .1], R: [.62, -3.04, .85, .12], S: [.55, -.86, .84, .9], H: [1.29, 1.44, 1.5, .7, 0], T: [2.3, -.5, 1.06, .88, 1], E: [2.31, -.42, .82], X: [.36, -2.98, .5], A: 1.02, L: [.66, 1.02, 1.98, .125], G: [.62, .8, -3.06], P: [2.24, -.45], B: [[-3.15, 2.05], [.4, 2.45], 1.06], rh: 1.6 },
    28: { F: [.22, 2.2, .82], R: [.24, -1.5, .54], S: [.33, -.54, .62, .72], H: [.565, .82, .7, .5, 0], T: [1.92, -.62, .34, .46, 0], E: [.6, -1.45, .74], X: [.39, -1.56, .19], A: 0, L: [.23, .43, 2.2, .085], G: [.42, .53, -1.42], P: [.8, -.75], B: [[-1.75, 2.35], [.1, 1.35], .88], rh: 1 },
    29: { F: [1.5, 1.58, .72], R: [1.5, -1.49, .72], S: [1.45, -.2, .2, .97], H: [2.13, 1.0, 1.7, .8, 0], T: [2.83, -.52, .42, .8, 2], E: [2.11, -1.2, .88], X: [1.25, -1.42, .5], A: 0, L: [.62, 1.95, 1.56, .13], G: [.7, 1.85, -1.46], P: [2.9, -.48], B: [[-1.6, 1.65], [1.35, 3.0], 1.26], rh: 2.3 },
    30: { F: [.47, 1.96, .72], R: [.62, -1.47, .72], S: [.38, -.52, .52, .8], H: [.915, 1.44, 1.3, .44, 0], T: [2.02, -.82, .5, .7, 0], E: [.97, -1.38, .7], X: [.24, -1.46, .5], A: .88, L: [.4, .665, 2.01, .11], G: [.55, .8, -1.46], P: [1.0, -1.38], B: [[-1.55, 2.1], [.25, 2.1], .92], rh: 1 },
    31: { F: [.47, 1.36, .76, .16], R: [.43, -1.84, .8], S: [.38, -.5, .5, .78], H: [.98, 1.08, 1.3, .42, 0], T: [2.02, -.9, .62, .72, 0], E: [1.42, -1.42, .74], X: [.26, -1.82, .5], A: .81, L: [.5, .68, 1.34, .13], G: [.6, .55, -1.78], P: [1.42, -1.42], B: [[-1.95, 1.45], [.3, 2.1], .92], rh: 1.2 },
  };

  // высота пояса борта: туда ложатся полосы, молнии и новые наклейки
  const BELT = { 26: .78, 27: .98, 28: .42, 29: 1.86, 30: .72, 31: .72 };

  function Garage(env) {
    const T = env.THREE, { tr, E: el } = env, PI = Math.PI, GA = { on: false, D }, sgn = v => v < 0 ? -1 : 1, hex = c => '#' + (c >>> 0).toString(16).padStart(6, '0'), lam = c => new T.MeshLambertMaterial({ color: c, flatShading: true });

    // ---------- форма кузова ----------
    // Середина машины не меняется: там сидят люди и стоит руль. Ползунки тянут борта, нос, хвост и крышу.
    GA.shape = (kind, l) => {
      if (!l || !Object.keys(NUM).some(k => k !== 'lf' && l[k])) return null; const q = K[kind], { bw = 0, nl = 0, bl = 0, rh = 0, wd = 0 } = l, zf = .62, zb = kind === 27 ? -1 : -.72;
      return p => {
        const { x, y, z } = p; let X = x, Y = y, Z = z;
        X += sgn(x) * Math.max(0, Math.abs(x) - .34) * bw * .075;
        if (z > zf) { Z += (z - zf) * nl * .085; Y -= (z - zf) * wd * .055; } if (z < zb) { Z += (z - zb) * bl * .085; Y += (zb - z) * wd * .04; }
        if (y > q.rh) Y += (y - q.rh) * rh * (kind === 27 || kind === 26 ? .13 : .1);
        return p.set(X, Y, Z);
      };
    };
    function bend(body, f) {
      const v = new T.Vector3(), done = new Set(); body.updateMatrixWorld(true); const inv = new T.Matrix4().copy(body.matrixWorld).invert(), m = new T.Matrix4(), back = new T.Matrix4();
      body.traverse(o => { if (!o.isMesh || !o.geometry?.attributes.position || done.has(o.geometry) || o.userData.stiff) return; for (let p = o.parent; p && p !== body; p = p.parent) if (p.userData.stiff) return; done.add(o.geometry);
        m.multiplyMatrices(inv, o.matrixWorld); back.copy(m).invert(); const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); f(v).applyMatrix4(back); P.setXYZ(i, v.x, v.y, v.z); } P.needsUpdate = true; if (o.geometry.attributes.normal && !o.geometry.index) o.geometry.computeVertexNormals(); o.geometry.computeBoundingSphere(); });
    }

    // ---------- покраска ----------
    // Кузов раскрашен как развёртка: борта, верх, перед и зад лежат на одной картинке.
    const REG = { L: [0, 0, 512, 192], R: [0, 192, 512, 192], T: [0, 384, 512, 192], F: [0, 576, 256, 192], B: [256, 576, 256, 192] };
    function uvs(geo, kind) { // грань берёт краску с той стороны, куда смотрит
      const [[z0, z1], [y0, y1], hw] = K[kind].B, P = geo.attributes.position, uv = new Float32Array(P.count * 2), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), cl = v => Math.max(.004, Math.min(.996, v));
      for (let i = 0; i < P.count; i += 3) {
        a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2); n.copy(b).sub(a).cross(c.clone().sub(a)); const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), s = ax >= ay && ax >= az ? n.x < 0 ? 'L' : 'R' : ay >= az ? 'T' : n.z > 0 ? 'F' : 'B', [rx, ry, rw, rh] = REG[s];
        [a, b, c].forEach((p, j) => { const u = s === 'L' || s === 'T' ? (p.z - z0) / (z1 - z0) : s === 'R' ? (z1 - p.z) / (z1 - z0) : s === 'F' ? (p.x + hw) / (2 * hw) : (hw - p.x) / (2 * hw), v = s === 'T' ? (hw - p.x) / (2 * hw) : (y1 - p.y) / (y1 - y0); uv[(i + j) * 2] = (rx + cl(u) * rw) / 512; uv[(i + j) * 2 + 1] = 1 - (ry + cl(v) * rh) / 768; });
      }
      geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
    }
    const css = (c, a = 1) => a === 1 ? hex(c) : `rgba(${c >> 16},${c >> 8 & 255},${c & 255},${a})`, dim = (c, k) => (Math.min(255, (c >> 16) * k) << 16) | (Math.min(255, (c >> 8 & 255) * k) << 8) | Math.min(255, (c & 255) * k);
    const rnd = s => () => { s = Math.imul(s ^ s >>> 15, 1 | s); s ^= s + Math.imul(s ^ s >>> 7, 61 | s); return ((s ^ s >>> 14) >>> 0) / 4294967296; };
    // узор рисуем в метрах: u вдоль картинки, v вниз от середины; d — куда на этой стороне смотрит нос
    function pattern(g, id, face, W, H, c1, c3, by) {
      const side = face === 'L' || face === 'R', d = face === 'R' ? -1 : 1, w = W / 2, h = H / 2, top = face === 'T', r = rnd(face.charCodeAt(0) * 77 + id * 131), box = (x, y, a, b) => g.fillRect(x, y, a, b), poly = P => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }, dot = (x, y, a) => { g.beginPath(); g.arc(x, y, a, 0, 7); g.fill(); };
      g.fillStyle = css(c3); g.strokeStyle = css(c3); g.lineCap = 'round';
      if (id === 1) { if (top) { box(-w, -.24, W, .15); box(-w, .09, W, .15); } else if (!side) { box(-.24, -h, .15, H); box(.09, -h, .15, H); } }
      if (id === 2 && side) { poly([[-w * d, by - .1], [w * .78 * d, by - .1], [w * .92 * d, by + .03], [-w * d, by + .03]]); poly([[-w * d, by + .07], [w * .55 * d, by + .07], [w * .6 * d, by + .12], [-w * d, by + .12]]); }
      if (id === 3 && !top) box(-w, by + .02, W, H * 2);
      if (id === 4) { if (side) poly([[w * .1 * d, -h], [w * 1.1 * d, -h], [w * 1.1 * d, h], [-w * .35 * d, h]]); else if (top) box(-w * .02, -h, w * 1.1, H); else if (face === 'F') box(-w, -h, W, H); }
      if (id === 5 || id === 6) { if (id === 5 && !side && !top) { if (face === 'F') box(-w, -h, W, H); } else if (id === 6 && top) box(-w, -h, W, H); else { const q = id === 5 ? g.createLinearGradient(-w * d, 0, w * d, 0) : g.createLinearGradient(0, h, 0, -h * .4); q.addColorStop(.12, css(c3, 0)); q.addColorStop(.92, css(c3, 1)); g.fillStyle = q; box(-w, -h, W, H); } }
      if (id === 7) { if (face === 'F') box(-w, -h, W, H); else if (side || top) for (const [m, k, col] of [[1, 1, c3], [.72, .55, dim(c3, 1.7) | 0x303000]]) { g.fillStyle = css(col); const n = top ? 7 : 5, y0 = top ? -h : by - .3, y1 = top ? h : by + .34, st = (y1 - y0) / n; g.beginPath(); g.moveTo(w * d, y0); for (let i = 0; i < n; i++) { const y = y0 + st * i, L = w * (.35 + (i % 2 ? .75 : .3) * m) * k; g.bezierCurveTo((w - L * .5) * d, y - st * .1, (w - L * .6) * d, y + st * .55, (w - L * 1.5) * d, y + st * .32); g.bezierCurveTo((w - L * .9) * d, y + st * .8, (w - L * .3) * d, y + st * .5, (w - L * .32) * d, y + st); } g.lineTo(w * d, y1); g.closePath(); g.fill(); } }
      if (id === 8) { const s = .2; for (let x = -Math.ceil(w / s); x < w / s; x++) for (let y = -Math.ceil(h / s); y < h / s; y++) if (x + y & 1) box(x * s, y * s, s + .004, s + .004); }
      if (id === 9) for (const c of [c3, dim(c3, .55), dim(c1, .62)]) { g.fillStyle = css(c); for (let i = 0; i < W * H * 4.5; i++) { const x = (r() - .5) * W, y = (r() - .5) * H, a = .1 + r() * .16; poly(Array.from({ length: 8 }, (_, j) => { const t = j * PI / 4, q = a * (.6 + r() * .9); return [x + Math.cos(t) * q * 1.5, y + Math.sin(t) * q]; })); } }
      if (id === 10) { const z = (y, k) => poly([[w * .95 * d, y - .16 * k], [w * .2 * d, y - .02 * k], [w * .3 * d, y + .1 * k], [-w * .35 * d, y + .02 * k], [-w * .25 * d, y + .13 * k], [-w * .98 * d, y + .2 * k], [-w * .1 * d, y + .32 * k], [-w * .18 * d, y + .2 * k], [w * .48 * d, y + .24 * k], [w * .38 * d, y + .12 * k]]); if (side) z(by - .12, 1.25); if (top) z(-.1, 1.3); if (face === 'F') box(-w, -h, W, H); }
      if (id === 11) { const s = .24; for (let x = -Math.ceil(w / s); x <= w / s; x++) for (let y = -Math.ceil(h / s); y <= h / s; y++) dot((x + (y & 1) * .5) * s, y * s, .066); }
      if (id === 12) { const s = .06; for (let x = -Math.ceil(w / s); x < w / s; x++) for (let y = -Math.ceil(h / s); y < h / s; y++) { g.fillStyle = css(x + y & 1 ? c3 : dim(c3, .68), .85); box(x * s, y * s, s * .94, s * .94); } }
      if (id === 13) { g.fillStyle = css(c3, .22); for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse((r() - .5) * W, (r() - .5) * H, .5 + r() * .5, .14 + r() * .2, r() * 3, 0, 7); g.fill(); } g.fillStyle = css(c3); for (let i = 0; i < W * H * 26; i++) dot((r() - .5) * W, (r() - .5) * H, .008 + r() * r() * .03); }
      if (id === 14) for (let i = 0, n = Math.round(W / .27); i < n; i++) { const x = -w + (i + .5) * W / n + (r() - .5) * .06, a = .045 + r() * .035, q = r() < .5 ? -1 : 1; if (top) { for (const s of [-1, 1]) poly([[x - a, s * h], [x + a, s * h], [x + .09 * q, s * h * .22]]); } else { poly([[x - a, -h], [x + a, -h], [x + .1 * q, H * .12]]); poly([[x + .13 - a, h], [x + .13 + a, h], [x + .1 - .08 * q, -H * .02]]); } }
      if (id === 15) { if (top) box(-w, -h, W, H); else { g.beginPath(); g.moveTo(-w, -h); g.lineTo(-w, by - .16); for (let x = -w; x < w;) { const a = .1 + r() * .12, q = by - .16, y = q + .04 + r() * .4; g.lineTo(x, q); g.bezierCurveTo(x + a * .2, q, x + a * .1, y, x + a * .5, y); g.bezierCurveTo(x + a * .9, y, x + a * .8, q, x + a, q); x += a + .05; } g.lineTo(w, -h); g.closePath(); g.fill(); } }
      if (id === 16) { g.lineWidth = .06; for (let y = -h; y < h + .2; y += .22) { g.beginPath(); for (let x = -w; x <= w + .05; x += .05) g.lineTo(x, y + Math.sin(x * 9 + y * 3) * .06); g.stroke(); } }
      if (id === 17) { const s = .2; g.lineWidth = .022; for (let y = -Math.ceil(h / s) * 2; y < h / s * 2; y++) for (let x = -Math.ceil(w / s) - 1; x <= w / s + 1; x++) { g.beginPath(); g.arc((x + (y & 1) * .5) * s, y * s * .5, s * .5, 0, PI); g.stroke(); } }
    }
    // наклейка в квадрате от −1 до 1
    function sticker(g, id, c, text) {
      const P = (...a) => { g.beginPath(); for (let i = 0; i < a.length; i += 2) i ? g.lineTo(a[i], a[i + 1]) : g.moveTo(a[0], a[1]); g.closePath(); g.fill(); }, O1 = (x, y, r, r2 = r, t = 0) => { g.beginPath(); g.ellipse(x, y, r, r2, t, 0, 7); g.fill(); }, F = q => { g.fillStyle = typeof q === 'number' ? hex(q) : q; }, dk = dim(c, .45), ink = (c >> 16) + (c >> 8 & 255) + (c & 255) > 380 ? 0x1a1a22 : 0xf8f8f8, ring = (n, a, b, t = 0) => P(...Array.from({ length: n * 2 }, (_, i) => { const q = t + i * PI / n, r = i & 1 ? b : a; return [Math.sin(q) * r, -Math.cos(q) * r]; }).flat());
      F(c); g.lineCap = g.lineJoin = 'round';
      if (id === 0) { g.font = '900 1.1px system-ui,"Segoe UI",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.lineWidth = .16; g.strokeStyle = hex(ink); g.strokeText(text, 0, .06); g.restore(); g.fillText(text, 0, .06); }
      if (id === 1) ring(5, 1, .42);
      if (id === 2) { g.beginPath(); g.moveTo(0, .9); g.bezierCurveTo(-1.5, -.1, -.8, -1.1, 0, -.4); g.bezierCurveTo(.8, -1.1, 1.5, -.1, 0, .9); g.fill(); }
      if (id === 3) P(.25, -1, -.6, .15, -.05, .15, -.3, 1, .65, -.25, .08, -.25);
      if (id === 4) for (const [k, q] of [[1, c], [.58, dim(c, 1.6) | 0x404000]]) { F(q); g.beginPath(); g.moveTo(0, .95); g.bezierCurveTo(-1.1 * k, .9, -.8 * k, .95 - 1.2 * k, -.35 * k, .95 - 1.5 * k); g.bezierCurveTo(-.3 * k, .95 - 1.1 * k, -.1 * k, .95 - 1.1 * k, .05 * k, .95 - 1.95 * k); g.bezierCurveTo(.5 * k, .95 - 1.4 * k, 1.1 * k, .85, 0, .95); g.fill(); }
      if (id === 5) { P(-.95, -.5, -.45, .05, 0, -.8, .45, .05, .95, -.5, .75, .6, -.75, .6); F(ink); for (const x of [-.4, 0, .4]) O1(x, .36, .1); }
      if (id === 6) { O1(0, -.2, .78, .7); g.fillRect(-.42, .3, .84, .5); F(ink); O1(-.32, -.12, .22, .24); O1(.32, -.12, .22, .24); P(0, .12, -.1, .3, .1, .3); for (const x of [-.2, 0, .2]) g.fillRect(x - .03, .5, .06, .3); }
      if (id === 7) { O1(0, .36, .56, .46); for (const [x, y, t] of [[-.72, -.12, -.4], [-.27, -.56, -.12], [.27, -.56, .12], [.72, -.12, .4]]) O1(x, y, .2, .28, t); }
      if (id === 8) { F(0xf6ead0); g.beginPath(); g.moveTo(-.28, 0); g.lineTo(-.36, .85); g.lineTo(.36, .85); g.lineTo(.28, 0); g.fill(); F(c); g.beginPath(); g.arc(0, .05, .92, PI, 0); g.closePath(); g.fill(); F(0xffffff); O1(-.45, -.28, .16); O1(.1, -.55, .19); O1(.52, -.18, .14); }
      if (id === 9) { O1(.1, .42, .72, .42); P(-.5, .4, -.52, -.55, -.2, -.6, -.1, .2); O1(-.36, -.6, .27, .24); P(.7, .3, 1, -.05, .85, .5); F(0xff9a2a); P(-.58, -.66, -1, -.5, -.56, -.44); F(0x16161c); O1(-.42, -.66, .06); F(dk); O1(.2, .38, .4, .2, .15); }
      if (id === 10) { P(-.8, -.95, -.72, .1, -.1, -.45); P(.8, -.95, .72, .1, .1, -.45); O1(0, .12, .82, .72); F(ink); O1(-.32, .02, .13, .18); O1(.32, .02, .13, .18); P(-.1, .3, .1, .3, 0, .42); g.lineWidth = .05; g.strokeStyle = hex(ink); g.beginPath(); for (const s of [-1, 1]) for (const y of [.3, .46]) { g.moveTo(s * .35, y); g.lineTo(s * 1, y + (y - .38)); } g.stroke(); }
      if (id === 11) { P(-.3, .5, -.7, .9, -.3, .1); P(.3, .5, .7, .9, .3, .1); g.beginPath(); g.moveTo(0, -1); g.bezierCurveTo(.55, -.5, .4, .3, .28, .62); g.lineTo(-.28, .62); g.bezierCurveTo(-.4, .3, -.55, -.5, 0, -1); g.fill(); F(ink); O1(0, -.25, .17); F(0xffa02a); P(-.18, .66, 0, 1.05, .18, .66); }
      if (id === 12) { ring(9, 1, .74); g.globalCompositeOperation = 'destination-out'; O1(0, 0, .34); g.globalCompositeOperation = 'source-over'; F(ink); O1(0, 0, .2); }
      if (id === 13) { P(-.6, -.65, .6, -.65, 1, -.15, 0, .95, -1, -.15); F(dim(c, 1.35) | 0x202020); P(-.35, -.15, .35, -.15, 0, .95); P(-.6, -.65, -.35, -.15, -1, -.15); P(.6, -.65, .35, -.15, 0, -.65); }
      if (id === 14) { g.beginPath(); g.arc(0, 0, .9, .9, 5.4); g.arc(.38, -.02, .72, 4.95, 1.25, true); g.closePath(); g.fill(); }
      if (id === 15) { for (let i = 0; i < 6; i++) { const t = i * PI / 3; O1(Math.cos(t) * .56, Math.sin(t) * .56, .36); } F(0xffd23a); O1(0, 0, .32); }
      if (id === 16) { O1(0, 0, .92); F(ink); O1(-.32, -.22, .11, .18); O1(.32, -.22, .11, .18); g.lineWidth = .11; g.strokeStyle = hex(ink); g.beginPath(); g.arc(0, .06, .5, .3, PI - .3); g.stroke(); }
      if (id === 17) P(-1, -.3, .1, -.3, .1, -.75, 1, 0, .1, .75, .1, .3, -1, .3, -.65, 0);
      if (id === 18) { g.beginPath(); g.moveTo(0, -.95); g.quadraticCurveTo(.5, -.65, .85, -.7); g.quadraticCurveTo(.9, .5, 0, 1); g.quadraticCurveTo(-.9, .5, -.85, -.7); g.quadraticCurveTo(-.5, -.65, 0, -.95); g.fill(); F(ink); P(-.13, -.5, .13, -.5, .13, .5, -.13, .5); P(-.5, -.2, .5, -.2, .5, .06, -.5, .06); }
      if (id === 19) { F(0xf8f8f8); g.fillRect(-.95, -.7, 1.9, 1.3); F(c); for (let x = 0; x < 6; x++) for (let y = 0; y < 4; y++) if (x + y & 1) g.fillRect(-.95 + x * 1.9 / 6, -.7 + y * 1.3 / 4, 1.9 / 6, 1.3 / 4); }
      if (id === 20) { F(c); P(-1, -.5, 1, -.25, .85, .75, -1, .55); F(0xffffff); for (let i = 0; i < 7; i++) { const x = -.98 + i * .27; P(x, -.5 + i * .034, x + .27, -.466 + i * .034, x + .13, -.05 + i * .03); P(x, .55 + i * .025, x + .27, .575 + i * .025, x + .13, .18 + i * .03); } }
      if (id === 21) for (const s of [-1, 1]) { F(0xffffff); O1(s * .48, 0, .44, .58); F(c); O1(s * .4, .12, .25, .32); F(0x101014); O1(s * .38, .14, .13, .18); F(0xffffff); O1(s * .32, .03, .07); }
      if (id === 22) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(s * .1, -.15 + i * .16); g.quadraticCurveTo(s * (.6 - i * .08), -.75 + i * .24, s * (1 - i * .16), -.62 + i * .28); g.quadraticCurveTo(s * (.7 - i * .1), .05 + i * .16, s * .1, .05 + i * .16); g.fill(); }
      if (id === 23) { O1(-.12, 0, .72, .42); P(.45, 0, 1, -.45, 1, .45); F(ink); O1(-.5, -.08, .09); g.lineWidth = .05; g.strokeStyle = hex(ink); g.beginPath(); g.arc(-.62, 0, .42, -.7, .7); g.stroke(); }
      if (id === 24) { F(0xf8f8f8); O1(0, 0, .98); F(c); O1(0, 0, .9); F(ink); g.font = `900 ${text.length > 2 ? .85 : 1.15}px system-ui,"Segoe UI",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, .07); }
      if (id === 25) { for (let i = 0; i < 4; i++) { const t = PI / 4 + i * PI / 2, x = Math.cos(t), y = Math.sin(t) - .12; O1(x * .5 - Math.sin(t) * .17, y * .5 + Math.cos(t) * .17, .3); O1(x * .5 + Math.sin(t) * .17, y * .5 - Math.cos(t) * .17, .3); } g.lineWidth = .1; g.strokeStyle = hex(c); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(.05, .6, .3, .95); g.stroke(); }
      if (id === 26) { g.lineWidth = .13; g.strokeStyle = hex(c); g.beginPath(); for (let i = 0; i < 6; i++) { const t = i * PI / 3, x = Math.sin(t), y = Math.cos(t); g.moveTo(0, 0); g.lineTo(x * .95, y * .95); for (const s of [-.5, .5]) { g.moveTo(x * .55, y * .55); g.lineTo(x * .55 + Math.sin(t + s * 1.6) * .3, y * .55 + Math.cos(t + s * 1.6) * .3); } } g.stroke(); }
      if (id === 27) for (const [r, q] of [[.95, c], [.7, 0xf8f8f8], [.46, c], [.2, 0xf8f8f8]]) { F(q); O1(0, 0, r); }
    }
    GA.sticker = sticker;
    const WIDE = new Set([0, 19, 20, 21, 22]);
    function livery(kind, l, c1, old) {
      const k = env.small ? .5 : 1, cv = old || document.createElement('canvas'), [[z0, z1], [y0, y1], hw] = K[kind].B; if (!old) { cv.width = 512 * k; cv.height = 768 * k; } const g = cv.getContext('2d');
      const c3 = l.c3 ?? (l.pt === 7 ? 0xff7a1a : l.pt === 9 ? 0x5a6a3a : c1 === 0xf4f4f4 ? 0x2a2a30 : 0xf4f4f4);
      for (const f in REG) {
        const [x, y, w, h] = REG[f], W = f === 'F' || f === 'B' ? hw * 2 : z1 - z0, H = f === 'T' ? hw * 2 : y1 - y0; g.save(); g.setTransform(k, 0, 0, k, 0, 0); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = hex(c1); g.fillRect(x, y, w, h); g.translate(x + w / 2, y + h / 2); g.scale(w / W, h / H);
        if (l.pt) { g.save(); pattern(g, l.pt, f, W, H, c1, c3, (y0 + y1) / 2 - BELT[kind]); g.restore(); }
        for (const [id, sd, a, b, sz, rot, c, text] of l.st || []) {
          if (!(sd === 0 ? f === 'L' || f === 'R' : f === ['', 'L', 'R', 'T', 'F', 'B'][sd])) continue; const s = .06 + sz * .05, back = f === 'R'; g.save();
          if (f === 'T') { g.translate(a / 100 * W / 2, -b / 100 * H / 2); g.rotate(PI / 2); } else g.translate((back ? -1 : 1) * a / 100 * W / 2, -b / 100 * H / 2);
          const turn = rot * PI / 12, flip = back && id !== 0 && id !== 24 && id !== 19; if (flip) g.scale(-1, 1); g.rotate(back && !flip ? -turn : turn); g.scale(s * (WIDE.has(id) ? 1.25 : 1), s * (WIDE.has(id) ? 1.25 : 1)); sticker(g, id, c, text); g.restore();
        }
        g.restore();
      }
      return cv;
    }
    // отражения для глянца, металлика и хрома: маленькое небо с землёй
    const skies = {};
    function sky(rain) {
      const key = rain ? 'r' : 's'; if (skies[key]) return skies[key]; const im = []; for (let i = 0; i < 6; i++) { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, rain ? 32 : 0, 32); if (rain) for (let j = 0; j < 7; j++) q.addColorStop(j / 6, `hsl(${(j * 60 + i * 50) % 360},90%,62%)`); else if (i === 2) { q.addColorStop(0, '#bfe4ff'); q.addColorStop(1, '#eaf7ff'); } else if (i === 3) { q.addColorStop(0, '#4a4438'); q.addColorStop(1, '#3a352c'); } else for (const [t, v] of [[0, '#a8d8ff'], [.42, '#f6fbff'], [.5, '#ffffff'], [.54, '#6a6456'], [1, '#3e392f']]) q.addColorStop(t, v); g.fillStyle = q; g.fillRect(0, 0, 32, 32); im.push(c); }
      const t = new T.CubeTexture(im); t.needsUpdate = true; return skies[key] = t;
    }
    const REFL = [0, .16, .34, .74, .42, .1];
    function coat(kind, l, c1) {
      const map = new T.CanvasTexture(livery(kind, l, c1)); map.anisotropy = env.small ? 1 : 4; const fi = l.fi | 0, m = new T.MeshLambertMaterial({ map, flatShading: true, vertexColors: true });
      if (fi) { m.envMap = sky(fi === 4); m.combine = T.MixOperation; m.reflectivity = REFL[fi]; m.userData.refl = REFL[fi]; } if (fi === 5) { m.emissive.set(0xffffff); m.emissiveMap = map; m.emissiveIntensity = .42; } return m;
    }

    // ---------- сборка: детали на модели ----------
    // t — материалы и помощники модели из makeVehicle; l — внешний вид; s — спойлер
    GA.mats = (kind, l, m) => { // до сборки: цвета материалов
      if (l.c1 !== undefined) m.col.color.set(l.c1); if (l.c2 !== undefined) m.white.color.set(l.c2); if (l.cs !== undefined) m.seat.color.set(l.cs);
      if (l.dt) m.metal.color.set(l.dt === 4 ? m.col.color.getHex() : METAL[l.dt]); if (l.gl) { m.glass.color.set(GLASS[l.gl][0]); m.glass.opacity = GLASS[l.gl][1]; }
      m.rim = lam(l.cw ?? (l.dt ? m.metal.color.getHex() : 0xe4e9ef));
    };
    GA.wheel = (wg, r, w, l, t, m, kind) => { // диск и рисунок шины; координата x — вдоль оси
      const put = (g, mt, x = 0, y = 0, z = 0) => env.part(wg, g, mt, x, y, z), bore = kind === 29 ? .5 : .62, R = r * bore, id = l.ws | 0, rim = m.rim, two = f => { for (const s of [-1, 1]) f(s * w * .5, s); }, bar = (a, x, len, wide, th, r0 = 0) => { const b = put(new T.BoxGeometry(th, len, wide), id === 8 ? m.glow : rim, x, Math.cos(a) * (r0 + len / 2), Math.sin(a) * (r0 + len / 2)); b.rotation.x = a; };
      const n = t === 1 ? 14 : 0; for (let i = 0; i < n; i++) { const a = i * PI * 2 / n; for (const s of [-1, 1]) put(new T.BoxGeometry(w * .46, r * .1, r * .17), m.rubber, s * w * .25, Math.cos(a + s * .11) * r * 1.0, Math.sin(a + s * .11) * r * 1.0).rotation.x = a + s * .11; }
      if (l.tw || t === 2) { const c = lam(l.tw ? [0, 0xf4f4f4, 0xe0303a, 0xffd23a, rim.color.getHex()][l.tw] : 0xffd23a); two(x => put(new T.TorusGeometry(r * .8, r * (l.tw ? .03 : .014), 4, 18).rotateY(PI / 2), c, x * 1.0)); }
      if (!id) return false;
      put(new T.CylinderGeometry(R, R, w * .9, 16).rotateZ(PI / 2), m.black); const lit = id === 8 ? m.glow : rim; two(x => put(new T.TorusGeometry(R, r * .05, 4, 18).rotateY(PI / 2), lit, x));
      two((x, s) => {
        if (id === 1) for (let i = 0; i < 5; i++) bar(i * PI * .4, x, R, r * .17, .03);
        if (id === 2) { const q = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, k = i & 1 ? R * .42 : R * .98; i ? q.lineTo(Math.sin(a) * k, Math.cos(a) * k) : q.moveTo(0, k); } put(new T.ExtrudeGeometry(q, { depth: .03, bevelEnabled: false }).rotateY(PI / 2), rim, x - .015); }
        if (id === 3) for (let i = 0; i < 12; i++) bar(i * PI / 6, x, R, r * .05, .03);
        if (id === 4) { put(new T.CylinderGeometry(R * .97, R * .97, .03, 18).rotateZ(PI / 2), rim, x); for (let i = 0; i < 6; i++) put(new T.CylinderGeometry(R * .09, R * .09, .035, 7).rotateZ(PI / 2), m.black, x, Math.cos(i * PI / 3) * R * .62, Math.sin(i * PI / 3) * R * .62); }
        if (id === 5) for (let i = 0; i < 9; i++) { const a = i * PI / 4.5, b = put(new T.BoxGeometry(.03, R * .8, r * .13), rim, x, Math.cos(a) * R * .55, Math.sin(a) * R * .55); b.rotation.x = a + .5; }
        if (id === 6) { put(new T.CylinderGeometry(R * .95, R * .95, .02, 18).rotateZ(PI / 2), m.white, x); put(new T.SphereGeometry(R * .62, 10, 6).scale(.28, 1, 1), rim, x); }
        if (id === 7) { for (let i = 0; i < 8; i++) { bar(i * PI / 4, x, R, r * .045, .025); } for (const k of [.4, .72]) put(new T.TorusGeometry(R * k, r * .022, 4, 8).rotateY(PI / 2), rim, x); }
        if (id === 8) for (let i = 0; i < 6; i++) { bar(i * PI / 3, x * .97, R, r * .1, .03); }
        put(new T.CylinderGeometry(r * .13, r * .13, .05, 8).rotateZ(PI / 2), id === 8 ? m.glow : m.col, x + s * .008);
      }); return true;
    };
    GA.wheelK = (kind, i) => kind === 27 ? [1, .92, 1.07, 1.14][i | 0] : [1, .92, 1.09, 1.18][i | 0]; // у грузовика две задние оси рядом: больше — колёса заденут друг друга
    GA.dress = (o, kind, l, s, m, hide) => {
      const q = K[kind], body = o.body, B = (mt, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const b = env.part(body, new T.BoxGeometry(w, h, d), mt, x, y, z); if (rx || ry || rz) b.rotation.set(rx, ry, rz); return b; }, C = (mt, r1, r2, h, x, y, z, ax = 'y', n = 10) => { const g = new T.CylinderGeometry(r1, r2, h, n); if (ax === 'x') g.rotateZ(PI / 2); if (ax === 'z') g.rotateX(PI / 2); return env.part(body, g, mt, x, y, z); }, both = f => { f(-1); f(1); }, { col, white, metal, dark, black, lampMat, tailMat, glow } = m;
      const { fb, rb, sk, fe, hd, rf, tp, ex, hl, tl } = l, wk = GA.wheelK(kind, l.wz), dr = o.wheels[0].r * (1 - 1 / wk), up = dr * (dr > 0 ? 1.6 : 1), big = Math.max(0, dr); // большие колёса поднимают кузов с запасом, чтобы не задевать крылья
      { const [y, z, w, cap = .34] = q.F; if (fb) hide('fb');
        if (fb === 1) { B(col, w * 2, .17, .22, 0, y, z - .02); B(black, w * 1.1, .09, .03, 0, y, z + .09); both(k => { B(dark, .3, .09, .03, k * w * .74, y, z + .09); B(col, .12, .15, cap, k * w * .97, y, z + .01 - cap / 2); }); }
        if (fb === 2) { B(col, w * 2.04, .15, .2, 0, y + .03, z - .02); B(black, w * 2.24, .035, .5, 0, y - .1, z + .04); both(k => { B(black, .035, .17, .4, k * w * 1.1, y - .03, z - .02); B(dark, .34, .1, .03, k * w * .6, y + .03, z + .09); B(metal, .02, .02, .2, k * w * .5, y - .04, z + .16, .7); }); }
        if (fb === 3) { B(dark, w * 2.06, .16, .16, 0, y, z + .02); const hoop = { 28: [.45, .37], 30: [.63, .46] }[kind], bw = hoop ? hoop[0] : Math.min(w * .56, q.L[0] - q.L[3] * 1.25 - .035); if (hoop) { C(metal, .035, .035, bw * 2 + .07, 0, y + hoop[1], z + .13, 'x'); both(k => C(metal, .035, .035, hoop[1], k * bw, y + hoop[1] / 2, z + .13)); } else for (const h of [.2, .38]) C(metal, .035, .035, bw * 2.12, 0, y + h, z + .13, 'x'); both(k => { if (!hoop) { C(metal, .035, .035, .42, k * bw, y + .2, z + .12); C(metal, .035, .035, .36, k * bw * .4, y + .2, z + .13); } C(metal, .075, .075, .05, k * w * .84, y, z + .11, 'z', 12); C(lampMat, .058, .058, .03, k * w * .84, y, z + .135, 'z', 12); }); } // дуга — между фарами, свои лампы — в балке
        if (fb === 4) { B(col, w * 2.02, .18, .2, 0, y, z - .02); B(black, w * 1.5, .12, .04, 0, y - .01, z + .075); for (let i = -3; i < 4; i++) { const c = env.part(body, new T.ConeGeometry(.055, .15, 4), white, i * w * .21, y + .02, z + .11); c.rotation.x = PI; } both(k => { const c = env.part(body, new T.ConeGeometry(.065, .2, 5), white, k * w * .9, y + .09, z + .1); c.rotation.x = .3; }); }
        if (fb === 5) { C(metal, .085, .085, w * 2.06, 0, y, z + .03, 'x', 12); both(k => { env.part(body, new T.SphereGeometry(.1, 9, 7), metal, k * w * 1.02, y, z + .02); B(metal, .09, .24, .09, k * w * .45, y + .02, z + .09); }); } }
      { const [y, z, w, cap = .34] = q.R; if (rb) hide('rb'); if (rb && o.prop) o.prop.position.z = -1.76;
        if (rb === 1) { B(col, w * 2, .18, .2, 0, y, z + .02); B(black, w * 1.2, .08, .03, 0, y - .03, z - .09); both(k => B(col, .12, .16, kind === 28 ? .1 : cap, k * w * .97, y, z - .01 + (kind === 28 ? .1 : cap) / 2)); }
        if (rb === 2) { B(col, w * 2.02, .13, .18, 0, y + .06, z + .02); B(black, w * 1.5, .05, .34, 0, y - .06, z - .02, .22); const n = ex > 0 && ex < 4 ? 1 : 2; for (let i = -n; i <= n; i++) B(black, .03, .15, .34, i * w * (n === 1 ? .26 : .32), y - .05, z - .05); } // трубам выхлопа между рёбрами нужно место
        if (rb === 3) { B(dark, w * 2.08, .15, .16, 0, y, z - .04); both(k => { C(metal, .035, .035, .3, k * w * .45, y + .16, z - .08); B(tailMat, .08, .05, .03, k * w * .88, y, z - .13); }); C(metal, .035, .035, w * .97, 0, y + .3, z - .08, 'x'); }
        if (rb === 4) { C(metal, .08, .08, w * 2.06, 0, y, z - .04, 'x', 12); both(k => env.part(body, new T.SphereGeometry(.095, 9, 7), metal, k * w * 1.02, y, z - .03)); } }
      { const [y, a0, b0, x] = q.S, a = a0 + big, b = b0 - big, len = b - a, z = (a + b) / 2; if (sk) { hide('sk'); both(k => {
        if (sk === 1) { B(col, .11, .15, len, k * (x + .035), y - .05, z); B(black, .15, .035, len * 1.01, k * (x + .04), y - .135, z); } if (sk === 2) { B(col, .16, .1, len, k * (x + .06), y - .03, z, 0, 0, -k * .3); B(black, .24, .03, len * 1.02, k * (x + .07), y - .11, z); both(e => B(black, .05, .13, .05, k * (x + .16), y - .06, z + e * len * .48)); }
        if (sk === 3) { C(metal, .045, .045, len, k * (x + .13), y - .06, z, 'z'); for (const e of [-.4, .4]) B(metal, .16, .04, .06, k * (x + .06), y - .06, z + e * len); } if (sk === 4) { B(dark, .1, .09, len, k * (x + .03), y - .04, z); B(glow, .02, .05, len * .94, k * (x + .085), y - .04, z); B(glow, .05, .015, len * .94, k * (x + .04), y - .09, z); } }); } }
      if (fe) for (const w of o.wheels) { const { x, z } = w.position, k = sgn(x), r = w.r, y = w.rest - up;
        if (fe === 3) { if (kind === 27 && z < 0 && z > -2) continue; B(black, .26 + r * .1, r * 1.05, .03, x, y - r * .1 + .02, z - r * 1.16, .06); continue; } const out = Math.max(q.A, Math.abs(x) + w.w / 2) + (fe === 2 ? .1 : .05), inn = Math.abs(x) - .06, wide = out - inn, n = 9, R = r * 1.17 + Math.max(0, -(l.lf || 0)) * .025, X = k * (out + inn) / 2; if (kind === 28) { B(black, .03, .34, .06, k * .553, y + R - .16, z); B(black, .3, .03, .06, k * .69, y + R, z); } for (let i = 0; i < n; i++) { const a = -PI * .44 + i * PI * .88 / (n - 1); B(fe === 2 ? col : black, wide, .05, R * .42, X, y + Math.cos(a) * R, z + Math.sin(a) * R, a); if (fe === 1 && i % 2) C(metal, .02, .02, .03, X + k * wide / 2, y + Math.cos(a) * R, z + Math.sin(a) * R, 'x', 6); } }
      if (hd) { hide('hd'); const [y, z, w, d, tilt] = q.H, H = (mt, a, h, c, x, dy, dz, rx = 0) => B(mt, a, h, c, x, y + dy - dz * tilt, z + dz, rx + tilt);
        if (hd === 1) { H(col, w * .34, .12, d * .62, 0, .05, -.02); H(black, w * .28, .08, .03, 0, .055, d * .3); } if (hd === 2) both(k => { H(col, w * .2, .08, d * .5, k * w * .24, .035, 0); H(black, w * .15, .05, .03, k * w * .24, .04, d * .255); });
        if (hd === 3) { H(dark, w * .36, .16, d * .56, 0, .07, -.04); H(metal, w * .26, .13, d * .44, 0, .2, -.04); H(metal, w * .2, .1, d * .3, 0, .31, -.03); H(black, w * .15, .07, .03, 0, .32, d * .13); both(k => { for (let i = 0; i < 3; i++) C(metal, .025, .03, .17, k * w * .22, y + .14 - (i - 1) * d * .15 * tilt, z + (i - 1) * d * .15 - .04).rotation.z = -k * .7; B(metal, .02, .1, d * .4, k * w * .14, y + .13, z - .04); }); }
        if (hd === 4) { H(col, w * .1, .07, d * .96, 0, .03, 0); H(metal, .03, .03, d * .9, 0, .075, 0); } if (hd === 5) both(k => { for (let i = 0; i < 4; i++) { H(black, w * .22, .02, d * .07, k * w * .26, .012, (i - 1.5) * d * .19); H(col, w * .22, .02, d * .05, k * w * .26, .03, (i - 1.5) * d * .19 - d * .05, -.5); } }); }
      // крыша: у открытых машин её собираем на стойках
      let top = q.T[4] ? q.T[0] : 0; { const [y0, a, b, w, own] = q.T, y = y0 - (rf === 3 || rf === 4 ? { 26: .115, 27: .085 }[kind] || 0 : 0), z = (a + b) / 2, d = b - a; // лёгкая крыша ложится прямо на стойки
        if (rf) { const panel = own !== 1; if (rf > 1) hide('rl'); if (rf === 1 || rf === 3 || rf === 4) hide('roof'); if (panel) { both(k => { if (!own) { const h = y - q.S[0] - .3, y0 = q.S[0] + .3 + h / 2, zz = kind === 28 ? .1 : .06; B(black, .05, h, .05, k * (w - .03), y0, a + zz); B(black, .05, h, .05, k * (w - .03), y0, b - zz, kind === 28 ? 0 : -.06); } }); }
          const P = (mt, h = .07) => { B(mt, w * 2.06, h, d * 1.05, 0, y + h / 2 - .02, z); };
          if (panel && (rf === 2 || rf > 4)) P(col); if (rf === 2) { B(col, w * 1.7, .08, d * .84, 0, y + .07, z); B(col, w * 1.2, .05, d * .6, 0, y + .125, z); top = y + .15; } else top = rf === 1 ? 0 : y + .06;
          if (rf === 3) { B(black, w * 2.06, .05, .07, 0, y - .02, b); B(black, w * 2.06, .05, .07, 0, y - .02, a); both(k => B(black, .06, .05, d, k * w, y - .02, z)); B(m.glass, w * 1.95, .035, d * .96, 0, y - .01, z); }
          if (rf === 4) { const cl = m.cloth; for (let i = 0; i < 5; i++) { const t = i / 4; B(cl, w * 2.04, .05, d / 4.4 + .03, 0, y + Math.sin(t * PI) * .07 - .03, a + d * t, (t - .5) * .5); } both(k => B(cl, .04, .2, d * .98, k * w * .99, y - .1, z)); if (own === 1 && kind === 26) { B(cl, w * 1.98, .86, .05, 0, y - .43, a - .16, .27); both(k => C(black, .025, .025, .86, k * w * .97, y - .43, a - .13).rotation.x = .27); } B(metal, w * 2.06, .03, .04, 0, y - .03, b + .06); top = y + .09; }
          if (rf === 5) { const a = q.T[1] + (kind === 27 && s ? .42 : 0), d = b - a, z = (a + b) / 2; both(k => { B(metal, .04, .04, d * .98, k * w * .86, y + .1, z); for (const e of [-.4, .4]) B(metal, .04, .1, .04, k * w * .86, y + .05, z + e * d); }); for (let i = 0; i < 4; i++) B(metal, w * 1.74, .025, .04, 0, y + .1, a + d * (.12 + i * .25)); B(m.wood, w * .8, .2, d * .5, -w * .3, y + .22, z - d * .14); B(m.cloth, w * .5, .16, d * .34, w * .44, y + .2, z - d * .1); C(black, .16, .16, .09, w * .35, y + .17, z + d * .26, 'y', 12); top = y + .33; }
          if (rf === 6) { B(black, w * 1.9, .05, .07, 0, y + .06, b - .06); for (let i = 0; i < 5; i++) { C(black, .1, .1, .08, (i - 2) * w * .4, y + .15, b - .06, 'z'); C(lampMat, .082, .082, .03, (i - 2) * w * .4, y + .15, b - .01, 'z'); } top = y + .06; }
          if (rf === 7) { B(col, w * .56, .15, d * .6, 0, y + .1, z); B(black, w * .46, .1, .03, 0, y + .1, z + d * .305); B(col, w * .4, .08, d * .3, 0, y + .07, z - d * .4); top = y + .18; } } }
      if (tp) { const [ty, tz] = top ? [top, tp === 1 || tp === 5 || tp === 10 ? q.T[1] + .16 : (q.T[1] + q.T[2]) / 2] : q.P, w = q.T[3], g = o.top = tp === 6 ? new T.Group() : null;
        if (tp === 1) { C(metal, .012, .016, .6, 0, ty + .3, tz, 'y', 5); env.part(body, new T.SphereGeometry(.09, 10, 8), m.red, 0, ty + .64, tz); }
        if (tp === 2) { B(m.yellow, .56, .2, .2, 0, ty + .11, tz); for (let i = 0; i < 7; i++) B(black, .075, .07, .205, -.24 + i * .08, ty + .055 + (i & 1) * .07, tz); }
        if (tp === 3) { B(metal, w * 1.1, .05, .2, 0, ty + .03, tz); o.siren = [0xff3030, 0x3a6aff].map((c, i) => { const mt = new T.MeshBasicMaterial({ color: c }); C(mt, .1, .11, .15, (i ? 1 : -1) * w * .33, ty + .13, tz); return [mt, c]; }); }
        if (tp === 4) both(k => { const a = env.part(body, new T.ConeGeometry(.17, .32, 4), col, k * w * .62, ty + .14, tz); a.rotation.set(0, PI / 4, -k * .16); const b = env.part(body, new T.ConeGeometry(.1, .2, 4), m.pink, k * w * .62, ty + .12, tz + .07); b.rotation.set(.12, PI / 4, -k * .16); });
        if (tp === 5) { const f = new T.Shape(); f.moveTo(-.3, 0); f.lineTo(.26, 0); f.quadraticCurveTo(-.04, .1, -.24, .46); f.quadraticCurveTo(-.2, .2, -.3, 0); env.part(body, new T.ExtrudeGeometry(f, { depth: .06, bevelEnabled: false }).rotateY(-PI / 2), col, .03, ty - .02, tz); }
        if (tp === 6) { C(metal, .025, .03, .2, 0, ty + .1, tz); g.position.set(0, ty + .22, tz); g.userData.stiff = 1; body.add(g); for (const [r, c] of [[0, m.red], [PI / 2, m.yellow]]) { const b = env.part(g, new T.BoxGeometry(.72, .025, .1), c, 0, 0, 0); b.rotation.y = r; } env.part(g, new T.SphereGeometry(.05, 8, 6), metal, 0, .02, 0); }
        if (tp === 7) { env.part(body, new T.SphereGeometry(.2, 10, 8).scale(1, .72, 1.2), m.yellow, 0, ty + .14, tz); env.part(body, new T.SphereGeometry(.135, 10, 8), m.yellow, 0, ty + .35, tz + .13); B(m.orange, .11, .04, .13, 0, ty + .33, tz + .29); both(k => B(black, .03, .04, .03, k * .07, ty + .39, tz + .235)); B(m.yellow, .12, .1, .1, 0, ty + .22, tz - .24, .6); }
        if (tp === 8) { C(m.gold, .24, .2, .12, 0, ty + .07, tz, 'y', 14); for (let i = 0; i < 7; i++) { const a = i * PI / 3.5; env.part(body, new T.ConeGeometry(.05, .17, 4), m.gold, Math.sin(a) * .21, ty + .2, tz + Math.cos(a) * .21); } env.part(body, new T.OctahedronGeometry(.06), m.red, 0, ty + .1, tz + .23); }
        if (tp === 9) both(k => { for (const [x, y, r, h] of [[.36, .12, 1.0, .34], [.52, .3, .25, .3]]) { const c = C(white, .035, .06, h, k * w * x * 1.5, ty + y, tz, 'y', 6); c.rotation.z = -k * r; } });
        if (tp === 10) { C(metal, .014, .014, .8, 0, ty + .4, tz, 'y', 5); B(m.red, .02, .22, .36, 0, ty + .68, tz - .19); B(white, .024, .07, .36, 0, ty + .68, tz - .19); }
        if (tp === 11) { C(white, .12, .12, .5, 0, ty + .2, tz, 'z'); const n = env.part(body, new T.ConeGeometry(.12, .24, 10).rotateX(PI / 2), m.red, 0, ty + .2, tz + .37); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; B(m.red, .02, .16, .16, Math.sin(a) * .16, ty + .2 + Math.cos(a) * .16, tz - .18, 0, 0, -a); } both(k => B(metal, .04, .1, .06, k * .06, ty + .05, tz)); } }
      if (s) { const [y0, z, w] = q.E, y = kind === 27 && rf === 1 ? 2.2 : y0, h = [0, .2, .46, .1, .4, .58, .4][s]; hide('sp');
        if (s === 1) { B(m.red, w * 1.9, .05, .28, 0, y + h, z, -.14); both(k => B(dark, .05, h, .14, k * w * .62, y + h / 2, z)); }
        if (s === 2) { B(black, w * 2.3, .055, .42, 0, y + h, z - .06, -.16); both(k => { B(dark, .06, h, .16, k * w * .6, y + h / 2, z); B(m.red, .045, .28, .48, k * w * 1.15, y + h, z - .06); }); }
        if (s === 3) { const W = kind === 28 ? .54 : w, f = new T.Shape(), Y = kind === 28 ? y + .07 : y - .02; if (kind === 27) hide('stack'); f.moveTo(.16, 0); f.lineTo(-.18, 0); f.lineTo(-.27, .17); f.lineTo(-.2, .18); f.closePath(); env.part(body, new T.ExtrudeGeometry(f, { depth: W * 2, bevelEnabled: false }).rotateY(-PI / 2), col, W, Y, z); B(black, W * 2.01, .02, .05, 0, Y + .182, z - .235); }
        if (s === 4) { for (const [dy, d] of [[.24, .3], [h + .1, .38]]) B(col, w * 2.1, .045, d, 0, y + dy, z - .05, -.12); both(k => { B(black, .04, .54, .46, k * w * 1.05, y + .32, z - .05); B(dark, .05, .3, .12, k * w * .5, y + .12, z); }); }
        if (s === 5) { B(black, w * 2.36, .05, .4, 0, y + h, z - .16, -.1); both(k => { B(metal, .04, h + .1, .1, k * w * .42, y + h / 2 + .06, z + .02, -.24); B(metal, .04, .06, .3, k * w * .42, y + h + .09, z - .08); B(col, .035, .22, .44, k * w * 1.18, y + h - .02, z - .16); }); }
        if (s === 6) { const f = new T.Shape(); f.moveTo(kind === 31 ? .28 : .55, 0); f.lineTo(-.3, 0); f.lineTo(-.36, h + .08); f.lineTo(-.12, h + .08); f.closePath(); env.part(body, new T.ExtrudeGeometry(f, { depth: .05, bevelEnabled: false }).rotateY(-PI / 2), col, .025, y - .02, z); B(white, .054, .06, .24, 0, y + h, z - .24); } }
      if (ex) { const [y, z0, x] = q.X, z = z0 - (rb ? [0, .08, .16, .12, .1][rb] : 0), R0 = kind === 29 ? 1.45 : kind === 27 ? 1.3 : 1, pipe = (px, py, pz, r0 = .06, len = rb ? .44 : .34) => { const r = r0 * R0; C(metal, r, r, len, px, py, pz + .06, 'z'); C(black, r * .76, r * .76, .02, px, py, pz - len / 2 + .052, 'z'); }; o.pipes = [];
        const add = (...a) => { pipe(...a); o.pipes.push([a[0], a[1], a[2] - .15]); }; if (ex === 1) add(x, y, z, .075); if (ex === 2) both(k => add(k * x, y, z, .068)); if (ex === 3) both(k => { add(k * x, y, z, .056); add(k * (x - .15 * R0), y, z, .056); });
        if (ex === 4) { const [sy0, a0, , sx0] = q.S, a = a0 + big, sx = sx0 + (sk ? [0, .09, .16, .15, .07][sk] : 0), sy = sy0 + (sk ? .06 : 0), L = kind === 29 ? .34 : .5; both(k => { for (const d of [0, .11]) { C(metal, .045, .045, L, k * (sx + .09), sy - .02 + d * .9, a + .03 + L / 2 + d, 'z'); C(black, .034, .034, .02, k * (sx + .09), sy - .02 + d * .9, a + .025 + d, 'z'); } o.pipes.push([k * (sx + .1), sy, a]); }); }
        if (ex === 5) { const [sy, , , sx] = q.S, z1 = kind === 27 ? -.4 : q.T[1] - .2, y0 = kind === 27 ? 1.02 : sy + .3, h = q.T[4] || rf > 1 ? Math.max(.9, q.T[0] + .22 - y0) : kind === 31 ? 1.1 : .9; hide('stack'); both(k => { const X = k * (kind === 28 ? .58 : kind === 27 ? 1 : kind === 31 ? .84 : sx - .02); if (kind === 27) for (const e of [.12, .6]) B(metal, .2, .05, .06, k * .92, y0 + e, z1); C(metal, .055, .055, h, X, y0 + h / 2, z1); C(black, .075, .075, h * .42, X, y0 + h * .42, z1); const t = C(metal, .058, .058, .16, X, y0 + h + .04, z1 - .04); t.rotation.x = -.7; o.pipes.push([X, y0 + h + .1, z1 - .08]); }); } }
      if (hl) { const [x, y, z, r] = q.L; hide('hl'); both(k => {
        if (hl === 1) for (const [dx, a] of [[.1, 1], [-.16, .72]]) { C(metal, r * a, r * a, .1, k * (x + dx * r * 6.5), y, z - .01, 'z', 14); C(lampMat, r * a * .8, r * a * .8, .04, k * (x + dx * r * 6.5), y, z + .05, 'z', 14); }
        if (hl === 2) { B(black, r * 3.1, r * 1.35, .08, k * x, y, z, 0, 0, k * .28); B(lampMat, r * 2.6, r * .62, .05, k * x, y - .01, z + .035, 0, 0, k * .28); }
        if (hl === 4) { C(black, r * 1.05, r * 1.05, .08, k * x, y, z, 'z', 16); env.part(body, new T.TorusGeometry(r * .82, r * .17, 6, 18), lampMat, k * x, y, z + .045); C(lampMat, r * .32, r * .32, .04, k * x, y, z + .04, 'z', 10); }
        if (hl === 5) { B(metal, r * 2.3, r * 1.75, .08, k * x, y, z); for (const e of [-.52, .52]) B(lampMat, r * .95, r * 1.35, .05, k * x + e * r, y, z + .035); } });
        if (hl === 3) { B(black, x * 2 + r * 2.4, r * .95, .07, 0, y, z); B(lampMat, x * 2 + r * 2.1, r * .36, .05, 0, y, z + .035); } }
      if (tl) { const [x, y, z] = q.G; hide('tl');
        if (tl === 1) { B(black, x * 2 + .3, .12, .05, 0, y, z); B(tailMat, x * 2 + .26, .055, .05, 0, y, z - .015); } if (tl === 2) both(k => { for (const d of [0, .19]) { C(metal, .085, .085, .05, k * (x + .06 - d), y, z, 'z', 12); C(tailMat, .066, .066, .04, k * (x + .06 - d), y, z - .02, 'z', 12); } });
        if (tl === 3) both(k => { B(black, .32, .13, .04, k * x, y, z); for (let i = 0; i < 6; i++) B(tailMat, .05, .036, .04, k * x + (i % 3 - 1) * .085, y + (i < 3 ? .03 : -.03), z - .01); });
        if (tl === 4) both(k => { const f = new T.Shape(); f.moveTo(0, -.1); f.bezierCurveTo(-.17, .02, -.09, .13, 0, .05); f.bezierCurveTo(.09, .13, .17, .02, 0, -.1); env.part(body, new T.ExtrudeGeometry(f, { depth: .04, bevelEnabled: false }), tailMat, k * x, y, z - .03); }); }
      o.roofY = q.T[0] - .06; o.look = l; if (l.lc) o.lc = LIGHT[l.lc]; o.lift = (l.lf || 0) * (kind === 28 ? .028 : .04) + up;
      // куда вешать номера
      o.plate = [kind === 28 && s === 3 ? -.24 : rb === 3 || rb === 4 ? -.13 : rb ? -.1 : 0, fb === 3 ? .17 : fb === 5 ? .13 : fb ? .1 : 0];
    };
    GA.coat = coat; GA.uvs = uvs;
    GA.bend = (o, kind, l) => { const f = GA.shape(kind, l); if (!f) return; const v = new T.Vector3(); bend(o.body, f); for (const w of o.wheels) { f(v.set(w.position.x, 0, w.position.z)); w.position.x = v.x; w.position.z = v.z; } o.bendF = f; };
    GA.frame3 = (o, dt, now, nt) => { // то, что шевелится
      if (o.coat) { const r = o.coat.userData.refl; if (r) o.coat.reflectivity = r * (1 - .72 * nt); if (o.look.fi === 5) o.coat.emissiveIntensity = .12 + .5 * nt; }
      if (o.top) o.top.rotation.y += dt * (2 + Math.abs(o.prevV || 0) * 1.6); if (o.siren) { const on = o.st & 1, k = Math.floor(now / 160) & 1; o.siren.forEach(([mt, c], i) => mt.color.set(on && k === i ? c : dim(c, on ? .25 : .55))); }
    };
    GA.smoke = i => SMOKE[i | 0];

    // ---------- окно ----------
    const TABS = [['Обвес', ['fb', 'rb', 'sk', 'fe', 'hd', 'rf', 's', 'ex', 'tp']], ['Форма', []], ['Краска', []], ['Наклейки', []], ['Свет', ['hl', 'lc', 'tl', 'gl']], ['Колёса', ['ws', 'wz', 'tw', 'cb']], ['Прочее', ['dt', 'hn', 'sm']], ['Мотор', []]];
    const G = { tab: 0, l: null, t: null, id: 0, sel: -1, yaw: .7, pitch: .22, zoom: 1, un: [], re: [] }; let V = null, soon = 0;
    const h = (t, c, s) => el(t, c || '', s ?? ''), btn = (s, f, c = '') => { const b = h('button', c, s); b.type = 'button'; b.onclick = f; return b; }, svg = (d, t, f, c = '') => { const b = btn('', f, 'ico ' + c); b.innerHTML = '<svg viewBox="0 0 24 24">' + d + '</svg>'; b.title = tr(t); b.setAttribute('aria-label', tr(t)); return b; };
    const X = '<path d="M5 5l14 14M19 5L5 19"/>', UN = '<path d="M9 7L4 12l5 5M4 12h10a6 6 0 0 1 0 8"/>', RE = '<path d="M15 7l5 5-5 5M20 12H10a6 6 0 0 0 0 8"/>', DI = '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9h.01M15 15h.01M15 9h.01M9 15h.01"/>', LF = '<path d="M15 5l-7 7 7 7"/>', RT = '<path d="M9 5l7 7-7 7"/>', PL = '<path d="M12 5v14M5 12h14"/>', MI = '<path d="M5 12h14"/>', LA = '<path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0l-1 2H9z"/>';
    function scene() {
      if (V) return V; const sc = new T.Scene(), sun = new T.DirectionalLight(0xfff0db, .85), rim = new T.DirectionalLight(0x8dbaff, .5), root = new T.Group(); sun.position.set(-4, 8, 6); rim.position.set(4, 3, -6);
      const disc = new T.Mesh(new T.CircleGeometry(3.1, 48), new T.MeshLambertMaterial({ color: 0x35606c })); disc.rotation.x = -PI / 2; disc.position.y = -.01; const ring = new T.Mesh(new T.RingGeometry(3.1, 3.2, 56), new T.MeshBasicMaterial({ color: 0x5fb6bd })); ring.rotation.x = -PI / 2;
      sc.add(sun, rim, new T.HemisphereLight(0xfffaff, 0xc8c4e0, .7), root, disc, ring); return V = { sc, root, cam: new T.PerspectiveCamera(30, 1, .1, 100), sun };
    }
    const car = () => env.mobs.get(G.id), full = () => ({ e: G.t.e, t: G.t.t, s: G.t.s, n: G.t.n, k: clean(G.l, G.kind) }), state = () => JSON.stringify([G.l, G.t]);
    const sum = (a, b) => { const d = { ...env.tuneCost(a) }; for (const [k, n] of Object.entries(env.tuneCost(b))) d[k] = (d[k] || 0) - n; for (const k in d) if (!d[k]) delete d[k]; return d; };
    function kill() { if (!G.o) return; env.dispose(G.o); G.o.g.removeFromParent(); G.o = null; }
    function build() {
      const v = scene(), st = G.o ? G.o.st : 1; kill(); const c = car(); if (!c) return; const o = G.o = env.make(G.kind, c.v, clean(G.l, G.kind), [100, 0, G.t.t, G.t.s, G.t.n, c.vi?.u?.[5] || '']); o.st = st; v.root.add(o.g); o.g.traverse(q => { if (q.isMesh) q.castShadow = q.receiveShadow = false; }); lamps();
    }
    const lamps = () => { const o = G.o; if (!o) return; const on = o.st & 1; o.lampMat.color.setHex(on ? o.lc || 0xfff6c0 : 0xc2b994); o.tailMat.color.setHex(on ? 0xff3a2a : 0x831616); if (o.disco) o.disco.forEach((m, i) => m.color.setHSL(i / 3, 1, .55)); if (o.cargoG) o.cargoG.visible = false; if (o.cabinet) o.cabinet.visible = false; if (o.flame) o.flame.visible = false; };
    const later = () => { cancelAnimationFrame(soon); soon = requestAnimationFrame(build); };
    function save() { const s = state(); if (G.un.at(-1) !== s) { G.un.push(s); if (G.un.length > 60) G.un.shift(); G.re = []; } foot(); }
    function step(a, b) { if (a === G.un ? a.length < 2 : !a.length) return; if (a === G.un) { b.push(a.pop()); [G.l, G.t] = JSON.parse(a.at(-1)); } else { const s = a.pop(); b.push(s); [G.l, G.t] = JSON.parse(s); } G.sel = Math.min(G.sel, (G.l.st || []).length - 1); build(); panel(); foot(); }
    const set = (k, v, quiet) => { if (k === 's' || k === 'e' || k === 't' || k === 'n') G.t[k] = v; else if (v === undefined || v === 0 && !(k in COL)) delete G.l[k]; else G.l[k] = v; later(); if (!quiet) { save(); panel(); } };
    // только картинка: перекрашиваем тот же холст, модель не собираем заново
    const repaint = () => { const o = G.o; if (!o || !o.coat) return later(); const l = clean(G.l, G.kind); livery(G.kind, l, l.c1 ?? env.vcol(car()?.v | 0), o.coat.map.image); o.coat.map.needsUpdate = true; };
    function foot() {
      const c = car(); if (!G.info || !c) return; const vi = c.vi || {}, mine = !!vi.o && vi.o === env.me().name, d = sum(full(), G.was), near = env.bench(c), pay = Object.fromEntries(Object.entries(d).filter(([, n]) => n > 0)), back = Object.fromEntries(Object.entries(d).filter(([, n]) => n < 0).map(([k, n]) => [k, -n])), same = JSON.stringify([full().k, G.t]) === JSON.stringify([G.was.k, { e: G.was.e, t: G.was.t, s: G.was.s, n: G.was.n }]);
      const poor = Object.entries(pay).some(([k, n]) => env.have(k) < n); G.info.replaceChildren(); const line = (t, q, cl) => { if (Object.keys(q).length) G.info.append(h('span', cl, tr(t) + ' ' + env.cost(q))); }; line('Нужно:', pay, poor ? 'gaNo' : ''); line('Вернётся:', back, 'gaBack');
      if (same) G.info.append(h('span', '', 'Выбирай детали: примерка бесплатная')); if (!mine) G.info.append(h('span', 'gaNo', 'Тюнинг делает только хозяин машины')); else if (!near) G.info.append(h('span', 'gaNo', 'Чтобы поставить детали, подгони машину к верстаку'));
      G.ok.disabled = same || !mine || !near || poor || G.busy; G.bU.disabled = G.un.length < 2; G.bR.disabled = !G.re.length;
    }
    function apply() { G.busy = true; foot(); env.xnet('tune', { id: G.id, w: 'k', v: clean(G.l, G.kind), p: [G.t.e, G.t.t, G.t.s, G.t.n] }); setTimeout(() => { G.busy = false; if (GA.on) foot(); }, 1500); }
    function rowOf(k) { const [n, L] = O[k], box = h('div', 'gaRow'), cur = k === 's' ? G.t.s : G.l[k] | 0; box.append(h('h3', '', n)); const g = h('div', 'gaOpts'); L.forEach(([t, c], i) => { if (!can(G.kind, k, i)) return; const b = btn('', () => { set(k, i); if (k === 'hn') env.horn(i, G.kind); look(k); }); b.setAttribute('aria-pressed', i === cur); const q = k === 's' ? env.TUNE.s[i] : c; b.append(h('b', '', t), h('small', '', q && Object.keys(q).length ? env.cost(q) : '—')); if (k === 'lc') b.style.boxShadow = 'inset 0 -4px ' + hex(LIGHT[i]); if (k === 'sm' && SMOKE[i]) b.style.boxShadow = 'inset 0 -4px ' + SMOKE[i][0]; if (k === 'gl') b.style.boxShadow = 'inset 0 -4px ' + hex(GLASS[i][0]); g.append(b); }); box.append(g); return box; }
    // машина поворачивается той стороной, которую меняешь
    const LOOK = { fb: .55, hl: .35, hd: .6, rb: 2.6, tl: 2.75, ex: 2.6, s: 2.4, sk: 1.35, fe: 1.2, ws: 1.35, tw: 1.35, cb: .2, rf: .8, tp: .8 }; const look = k => { if (LOOK[k] !== undefined) G.to = LOOK[k]; };
    function colors(cur, fn, none) { // палитра и свой цвет
      const g = h('div', 'stPal'); PAL.forEach(c => { const b = btn('', () => fn(c)); b.style.background = hex(c); b.setAttribute('aria-label', hex(c)); b.setAttribute('aria-pressed', c === cur); g.append(b); }); const own = h('label', 'stOwn'), i = h('input'); i.type = 'color'; i.value = hex(cur ?? 0xffffff); i.setAttribute('aria-label', tr('Свой цвет')); i.oninput = () => fn(parseInt(i.value.slice(1), 16), true); i.onchange = () => fn(parseInt(i.value.slice(1), 16)); own.append(i, h('span', '', 'Свой цвет')); if (none) own.append(btn('Заводской цвет', () => fn(undefined), 'gaFab')); g.append(own); return g;
    }
    function slide(name, v, a, b, fn, show = q => (q > 0 ? '+' : '') + q) { const w = h('label', 'gaSlide'), i = h('input'), o = h('output', '', show(v)); i.type = 'range'; i.min = a; i.max = b; i.step = 1; i.value = v; i.oninput = () => { o.textContent = show(+i.value); fn(+i.value, true); }; i.onchange = () => fn(+i.value, false); i.onkeydown = e => e.stopPropagation(); w.append(h('span', '', name), i, o); return w; }
    const pic = (id, c = 0xffffff, text) => { const cv = h('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'); g.translate(32, 32); g.scale(id === 0 ? 20 : 26, id === 0 ? 20 : 26); sticker(g, id, c, text || (id ? '7' : 'Abc')); return cv; };
    function panel() {
      const B = G.body, y = B.scrollTop, same = B.dataset.tab === String(G.tab); B.dataset.tab = G.tab; B.replaceChildren(); [...G.tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', i === G.tab)); const [name, keys] = TABS[G.tab];
      for (const k of keys) if (O[k][1].filter((q, i) => can(G.kind, k, i)).length > 1) B.append(rowOf(k));
      if (name === 'Форма') { B.append(h('p', 'xhint', 'Тяни ползунки: кузов меняется сразу. Каждая правка формы —') ); B.lastChild.append(' ' + env.cost(NUM_COST)); for (const k in NUM) B.append(slide(NUM[k][0], G.l[k] | 0, NUM[k][1], NUM[k][2], (v, q) => { set(k, v, true); if (!q) { save(); } })); B.append(btn('Вернуть заводскую форму', () => { for (const k in NUM) delete G.l[k]; later(); save(); panel(); }, 'ghost')); }
      if (name === 'Краска') { const pick = k => (c, live) => { if (c === undefined) delete G.l[k]; else G.l[k] = c; if ((k === 'c3' || k === 'c1' && live) && G.o?.coat) repaint(); else later(); if (!live) { save(); panel(); } };
        for (const k of ['c1', 'c2']) B.append(h('h3', '', COL[k][0]), colors(G.l[k], pick(k), true)); B.append(rowOf('fi'), rowOf('pt')); if (G.l.pt) B.append(h('h3', '', COL.c3[0]), colors(G.l.c3, pick('c3'), true)); B.append(h('h3', '', COL.cs[0]), colors(G.l.cs, pick('cs'), true)); }
      if (name === 'Колёса') { B.append(h('h3', '', COL.cw[0]), colors(G.l.cw, (c, live) => { if (c === undefined) delete G.l.cw; else G.l.cw = c; later(); if (!live) { save(); panel(); } }, true)); const q = h('div', 'gaRow'), g = h('div', 'gaOpts'); q.append(h('h3', '', 'Шины')); env.TYRES.forEach((n, i) => { const b = btn('', () => set('t', i)); b.setAttribute('aria-pressed', i === G.t.t); const c = env.TUNE.t[i]; b.append(h('b', '', n), h('small', '', Object.keys(c).length ? env.cost(c) : '—')); g.append(b); }); q.append(g, h('p', 'xhint', ['Ровный ход по любой земле', 'Не вязнут на траве и песке', 'Цепкие: быстрее на дороге и лучше держат поворот'][G.t.t])); B.prepend(q); }
      if (name === 'Свет') { const q = h('div', 'gaRow'), g = h('div', 'gaDots'); q.append(h('h3', '', 'Неон под днищем')); env.NEON.forEach((c, i) => { const b = btn(i ? '' : '×', () => set('n', i)); if (i) b.style.background = hex(c); b.setAttribute('aria-label', i ? tr('Цвет') + ' ' + i : tr('Снять неон')); b.setAttribute('aria-pressed', i === G.t.n); g.append(b); }); q.append(g); B.append(q); }
      if (name === 'Наклейки') stickers(B); if (name === 'Мотор') motor(B); B.scrollTop = same ? y : 0;
    }
    const belt = () => { const [, [a, b]] = K[G.kind].B; return Math.round((BELT[G.kind] - (a + b) / 2) / (b - a) * 200); };
    function stickers(B) {
      const L = G.l.st || (G.l.st = []), cur = L[G.sel]; if (L.length) { const g = h('div', 'gaStick'); L.forEach((q, i) => { const b = btn('', () => { G.sel = i; turnTo(q[1]); panel(); }); b.append(pic(q[0], q[6], q[7])); b.setAttribute('aria-label', tr(STICK[q[0]])); b.setAttribute('aria-pressed', i === G.sel); g.append(b); }); B.append(h('h3', '', tr('На машине') + ' · ' + L.length + ' / ' + MAX_ST), g); }
      if (cur) {
        const live = (i, v, q) => { cur[i] = v; repaint(); if (!q) save(); }, sd = h('div', 'gaOpts'); SIDES.forEach((n, i) => { const b = btn(n, () => { cur[1] = i; turnTo(i); repaint(); save(); panel(); }); b.setAttribute('aria-pressed', i === cur[1]); sd.append(b); }); B.append(h('h3', '', cur[0] ? STICK[cur[0]] : 'Надпись'));
        if (cur[0] === 0 || cur[0] === 24) { const i = h('input', 'field'); i.id = 'gaText'; i.maxLength = cur[0] ? 3 : 12; i.value = cur[7] || ''; i.placeholder = tr(cur[0] ? 'Номер' : 'Текст'); i.setAttribute('aria-label', i.placeholder); i.oninput = () => { cur[7] = i.value; repaint(); }; i.onchange = () => save(); i.onkeydown = e => e.stopPropagation(); B.append(i); }
        B.append(sd, h('p', 'xhint', 'Двигай наклейку ползунками. Поворачивай машину мышью или пальцем'), slide('Вперёд и назад', cur[2], -100, 100, (v, q) => live(2, v, q)), slide('Выше и ниже', cur[3], -100, 100, (v, q) => live(3, v, q)), slide('Размер', cur[4], 1, 10, (v, q) => live(4, v, q), v => v), slide('Поворот', cur[5], 0, 23, (v, q) => live(5, v, q), v => v * 15 + '°'), colors(cur[6], (c, q) => { if (c !== undefined) { live(6, c, q); if (!q) panel(); } }));
        const r = h('div', 'stRow'); r.append(btn('Копия', () => { if (L.length >= MAX_ST) return env.toast('Больше наклеек не поместится'); L.push([...cur]); G.sel = L.length - 1; cur[2] = Math.max(-100, cur[2] - 15); repaint(); save(); panel(); }, 'ghost'), btn('Убрать', () => { L.splice(G.sel, 1); G.sel = L.length - 1; repaint(); save(); panel(); }, 'ghost')); B.append(r);
      }
      B.append(h('h3', '', 'Добавить наклейку')); const g = h('div', 'gaStick'); STICK.forEach((n, i) => { const b = btn('', () => { if (L.length >= MAX_ST) return env.toast('Больше наклеек не поместится'); L.push([i, 0, -35, belt(), 4, 0, [0xffffff, 0xffd23a, 0xff5d8f, 0xffe66a, 0xff7a2a][i] ?? 0xffffff, ...(i === 0 ? ['WORLDS'] : i === 24 ? ['7'] : [])]); G.sel = L.length - 1; turnTo(0); G.o?.coat ? repaint() : later(); save(); panel(); }); b.append(pic(i, 0xf0f8ff)); b.title = tr(n); b.setAttribute('aria-label', tr(n)); g.append(b); }); B.append(g, h('p', 'xhint', tr('Одна наклейка') + ' — ' + env.cost(ST_COST)));
    }
    const turnTo = s => { G.to = [PI / 2, -PI / 2, PI / 2, .3, 0, PI][s]; if (s === 1) G.to = -PI / 2; if (s === 3) G.pitch = .85; else if (G.pitch > .6) G.pitch = .2; };
    function motor(B) {
      const c = car(), u = c.vi?.u || [100, 0, 0, 0, 0, '']; B.append(h('h3', '', tr('Мотор') + ' +' + G.t.e * 10 + '%'), h('p', 'xhint', G.t.e < 3 ? 'Быстрее разгон и выше скорость' : 'Мощнее уже некуда')); const g = h('div', 'gaOpts'); env.TUNE.e.forEach((q, i) => { const b = btn('', () => { if (i >= G.was.e) set('e', i); }); b.disabled = i < G.was.e; b.setAttribute('aria-pressed', i === G.t.e); b.append(h('b', '', i ? '+' + i * 10 + '%' : tr('Заводской')), h('small', '', Object.keys(q).length ? env.cost(q) : '—')); g.append(b); }); B.append(g);
      B.append(h('h3', '', 'Номер')); const f = h('div', 'xform'), i = h('input', 'field'); i.id = 'gaPlate'; i.maxLength = 8; i.value = u[5]; i.placeholder = tr('Номер, до 8 знаков'); i.setAttribute('aria-label', i.placeholder); i.onkeydown = e => e.stopPropagation(); f.append(i, btn('Повесить номер', () => env.xnet('tune', { id: G.id, w: 'pl', v: i.value }), 'primary')); B.append(f);
    }
    function random() { const r = n => Math.floor(Math.random() * n), l = {}; for (const k of KIT) if (!['hn', 'sm', 'cb', 'wz'].includes(k) && Math.random() < .62) { const v = r(O[k][1].length); if (v && can(G.kind, k, v)) l[k] = v; } l.c1 = PAL[r(PAL.length)]; l.c2 = PAL[r(PAL.length)]; if (l.pt) do l.c3 = PAL[r(PAL.length)]; while (l.c3 === l.c1); l.cw = PAL[r(PAL.length)]; for (const k in NUM) if (Math.random() < .3) l[k] = NUM[k][1] + r(NUM[k][2] - NUM[k][1] + 1); for (let i = r(3); i--;) (l.st ||= []).push([1 + r(23), r(3), r(120) - 60, r(60) - 40, 3 + r(4), 0, PAL[r(PAL.length)]]); if (!l.st) l.st = []; G.l = l; G.t.s = r(7); G.sel = -1; build(); save(); panel(); }
    function pointers(e) {
      const P = new Map(); let pinch = 0; e.oncontextmenu = q => q.preventDefault(); e.onpointerdown = q => { e.setPointerCapture(q.pointerId); P.set(q.pointerId, [q.clientX, q.clientY]); G.to = undefined; pinch = 0; };
      e.onpointermove = q => { const a = P.get(q.pointerId); if (!a) return; if (P.size === 1) { G.yaw += (q.clientX - a[0]) * .009; G.pitch = Math.max(.02, Math.min(1.3, G.pitch + (q.clientY - a[1]) * .006)); } P.set(q.pointerId, [q.clientX, q.clientY]); if (P.size === 2) { const [m, n] = [...P.values()], d = Math.hypot(m[0] - n[0], m[1] - n[1]); if (pinch) zoom(d / Math.max(20, pinch)); pinch = d; } };
      e.onpointerup = e.onpointercancel = q => { P.delete(q.pointerId); pinch = 0; }; e.onwheel = q => { q.preventDefault(); zoom(q.deltaY < 0 ? 1.1 : 1 / 1.1); };
    }
    const zoom = k => { G.zoom = Math.max(.7, Math.min(3, G.zoom * k)); };
    GA.open = o => {
      const u = o.vi?.u || [100, 0, 0, 0, 0, '', 0]; env.close(); const l = env.lookOf(o) || {}; Object.assign(G, { id: o.id, kind: o.kind, l: JSON.parse(JSON.stringify(l)), t: { e: u[1], t: u[2], s: u[3], n: u[4] }, tab: 0, sel: -1, un: [], re: [], yaw: .7, pitch: .22, zoom: 1, to: undefined, busy: false }); G.l.st ||= []; G.was = { e: u[1], t: u[2], s: u[3], n: u[4], k: clean(l, o.kind) };
      const R = env.root(), stage = h('div', 'stStage'), bar = h('div', 'stBar'), side = h('div', 'stSide'), acts = h('div', 'stActs'), view = h('div', 'stView'); G.stage = stage; G.bU = svg(UN, 'Отменить', () => step(G.un, G.re)); G.bR = svg(RE, 'Вернуть', () => step(G.re, G.un)); const dice = svg(DI, 'Случайно', random); dice.append(h('span', '', 'Случайно'));
      const zero = btn('Как с завода', () => { G.l = { st: [] }; G.t.s = 0; G.t.n = 0; G.sel = -1; build(); save(); panel(); }, 'ico'); bar.append(h('b', '', tr('Гараж') + ' · ' + tr(env.VEH[o.kind].n)), h('span', 'gap'), dice, zero, G.bU, G.bR, svg(X, 'Закрыть', GA.shut));
      view.append(svg(LF, 'Повернуть влево', () => { G.to = undefined; G.yaw -= PI / 4; }), svg(RT, 'Повернуть вправо', () => { G.to = undefined; G.yaw += PI / 4; }), svg(PL, 'Ближе', () => zoom(1.25)), svg(MI, 'Дальше', () => zoom(1 / 1.25)), svg(LA, 'Включить свет', () => { if (G.o) { G.o.st ^= 1; lamps(); } })); stage.append(view); pointers(stage); view.onpointerdown = e => e.stopPropagation();
      G.tabs = h('div', 'stTabs'); TABS.forEach(([n], i) => G.tabs.append(btn(n, () => { G.tab = i; panel(); }))); G.body = h('div', 'stBody'); G.info = h('div', 'gaInfo'); G.ok = btn('Поставить детали', apply, 'primary'); acts.append(G.info, G.ok); side.append(G.tabs, G.body, acts); R.replaceChildren(bar, stage, side); R.hidden = false; GA.on = true; document.body.classList.add('studio', 'garage'); if (document.pointerLockElement) document.exitPointerLock();
      G.watch ||= new MutationObserver(() => { if (GA.on && env.root().hidden) GA.shut(); }); G.watch.disconnect(); G.watch.observe(R, { attributes: true, attributeFilter: ['hidden'] }); save(); build(); panel(); foot();
    };
    GA.shut = () => { if (!GA.on) return; GA.on = false; kill(); document.body.classList.remove('studio', 'garage'); const R = env.root(); R.replaceChildren(); R.hidden = true; G.stage = null; };
    // машина изменилась на сервере: то, что стоит на ней, теперь и есть точка отсчёта
    GA.sync = o => { if (!GA.on || o.id !== G.id) return; const u = o.vi?.u || [100, 0, 0, 0, 0, '', 0], l = env.lookOf(o); if (u[6] && !l) return; G.was = { e: u[1], t: u[2], s: u[3], n: u[4], k: clean(l || {}, o.kind) }; G.t.e = Math.max(G.t.e, u[1]); G.busy = false; foot(); };
    GA.frame = (dt, now) => {
      const v = scene(), o = G.o, R = env.renderer, W = innerWidth, H = innerHeight; if (!car()) { env.toast('Машина уехала'); return GA.shut(); } if (!o || !G.stage) return; if (G.to !== undefined) { const d = Math.atan2(Math.sin(G.to - G.yaw), Math.cos(G.to - G.yaw)); G.yaw += d * Math.min(1, dt * 6); if (Math.abs(d) < .01) G.to = undefined; }
      GA.frame3(o, dt, now, 0); if (o.top) o.top.rotation.y += dt * 2; v.root.rotation.y = 0; const q = G.stage.getBoundingClientRect(), [[z0, z1], [y0, y1]] = K[G.kind].B, L = z1 - z0, size = Math.max(L * 1.12, 3.1), c = v.cam, asp = q.width / Math.max(1, q.height), f = c.fov * PI / 360, d = Math.max(size / 2 / Math.tan(f) / asp, (y1 + 1) / 2 / Math.tan(f)) / G.zoom + 1.2; const cy = y1 * .46, cz = (z0 + z1) / 2;
      c.setViewOffset(q.width, q.height, -q.left, -q.top, W, H); c.aspect = asp; c.position.set(Math.sin(G.yaw) * Math.cos(G.pitch) * d, cy + Math.sin(G.pitch) * d, cz + Math.cos(G.yaw) * Math.cos(G.pitch) * d); c.lookAt(0, cy, cz); c.updateProjectionMatrix(); v.sun.position.set(c.position.x - 3, 8, c.position.z + 2);
      const old = R.getClearColor(new T.Color()), al = R.getClearAlpha(); R.setRenderTarget(null); R.setClearColor(0x173743, 1); try { R.render(v.sc, c); } finally { R.setClearColor(old, al); }
    };
    GA.G = G; return GA;
  }
  window.GARAGE_D = D; window.Garage = Garage;
})();
