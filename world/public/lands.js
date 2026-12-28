// Ресурсы краёв, металлы, ступени инструментов и кузница. Данные общие для сервера, карты и браузера; Lands(env) — то, что видит игрок.
(function (root) {
  const LAND_N = ['Луга', 'Осенний лес', 'Снежные горы', 'Пустыня', 'Конфетный край', 'Джунгли', 'Вулканы', 'Грибной лес', 'Ледяной край', 'Сакуровая роща', 'Кристальная долина', 'Болото', 'Красный каньон', 'Саванна', 'Лавандовые поля'];
  const LAND_K = ['meadow', 'autumn', 'snow', 'desert', 'candy', 'jungle', 'volcano', 'mushroom', 'ice', 'sakura', 'crystal', 'swamp', 'canyon', 'savanna', 'lavender'];
  // у каждого края: частый ресурс (рукой), редкий (киркой нужной ступени) и трофей хранителя: [ключ, имя, значок, облик, цвет, второй цвет, ступень]
  const SPEC = [
    [['flax', 'Лён', '🌾', 'plant', 0x7aa8f0, 0x5a9a4a], ['amber', 'Янтарь', '🟠', 'gem', 0xffa628, 0xffd87a, 1], ['tmeadow', 'Золотое перо Гуся', '🪶']],
    [['resin', 'Смола', '🍯', 'drop', 0xd8781e, 0x7a4a2a], ['acorn', 'Железный жёлудь', '🌰', 'nut', 0x8a94a4, 0x6a4428, 1], ['tautumn', 'Поющая щепка', '🎵']],
    [['fmoss', 'Морозный мох', '❄️', 'plant', 0xbfeaff, 0x5aa8b8], ['rcryst', 'Горный хрусталь', '🔷', 'gem', 0xd8f4ff, 0xffffff, 2], ['tsnow', 'Коготь снежного вождя', '🐾']],
    [['cfib', 'Кактусовое волокно', '🧵', 'plant', 0xb8d84a, 0x4a9a3a], ['drose', 'Песчаная роза', '🏵️', 'rose', 0xe8b878, 0xc88a4a, 2], ['tdesert', 'Свиток мумии', '📜']],
    [['caramel', 'Карамель', '🍮', 'drop', 0xe8962a, 0xffd8a0], ['sugarc', 'Сахарный кристалл', '🧊', 'gem', 0xffc8e8, 0xffffff, 2], ['tcandy', 'Сладкий зуб', '🦷']],
    [['vine', 'Лиана', '🌿', 'plant', 0x4ac84a, 0x2a7a3a], ['jade', 'Нефрит', '🟢', 'gem', 0x2aa86a, 0x9af0b8, 3], ['tjungle', 'Галстук Гориллы', '👔']],
    [['sulfur', 'Сера', '🟡', 'lump', 0xffe23a, 0xc8a01a], ['obsid', 'Обсидиан', '⬛', 'gem', 0x2a1e3a, 0x8a5ac8, 4], ['tvolcano', 'Вечный уголёк', '🔥']],
    [['spore', 'Споры-светлячки', '✨', 'shroom', 0x7affc8, 0xe8f8d8], ['mycel', 'Грибной шёлк', '🕸️', 'cloth', 0xf0e4f8, 0xc88ae8, 3], ['tmushroom', 'Крапчатая шляпка', '🍄']],
    [['eice', 'Вечный лёд', '🧊', 'gem', 0x9ae0ff, 0xe8faff], ['titan', 'Титан', '🛡️', 'ore', 0xa8c8d8, 0xe8f8ff, 5], ['tice', 'Осколок ледяной короны', '👑']],
    [['petal', 'Лепестковый шёлк', '🌸', 'plant', 0xffa8d0, 0xb86a8a], ['moon', 'Лунный камень', '🌙', 'gem', 0xe8e4ff, 0xb8b0ff, 3], ['tsakura', 'Клинок-травинка', '🗡️']],
    [['quartz', 'Кварц', '🔹', 'gem', 0xf0e0ff, 0xc8a0ff], ['reson', 'Резонит', '💜', 'gem', 0xb04aff, 0xf0b8ff, 5], ['tcrystal', 'Сердце великана', '💠']],
    [['peat', 'Торф', '🟫', 'lump', 0x4a3424, 0x7a5a3a], ['pearl', 'Болотный жемчуг', '⚪', 'pearl', 0xe8f0d8, 0x7a8a5a, 3], ['tswamp', 'Корона жабы', '🐸']],
    [['ochre', 'Охра', '🟧', 'lump', 0xd8642a, 0xf09a5a], ['meteor', 'Метеорит', '☄️', 'ore', 0x5a4a5a, 0xff7a3a, 4], ['tcanyon', 'Звезда шерифа', '⭐']],
    [['sgrass', 'Канатная трава', '🌾', 'plant', 0xe8c04a, 0xa8882a], ['teye', 'Тигровый глаз', '🐯', 'gem', 0xc87a1e, 0xffd86a, 3], ['tsavanna', 'Прядь гривы', '🦁']],
    [['lavd', 'Лаванда', '💐', 'plant', 0xb07aff, 0x5a8a4a], ['ameth', 'Аметист', '🟣', 'gem', 0x8a3ad8, 0xe0b8ff, 3], ['tlavender', 'Жало королевы', '🐝']],
  ];
  const TROPHY_C = [0xffd23a, 0xa8703a, 0xbfe8ff, 0xe8d8a8, 0xffffff, 0xe83a3a, 0xff5a1e, 0xff5d6a, 0x7ad8ff, 0xd8f0a0, 0xc07aff, 0x8ac83a, 0xffd23a, 0xe89a3a, 0xffc93c];
  const RES = {}, TROPHY = {};
  SPEC.forEach((l, b) => l.forEach(([k, n, ic, sh, c, c2, t], i) => { RES[k] = i < 2 ? { n, ic, sh, c, c2, b, kind: i, t: i ? t : 0 } : { n, ic, sh: 'trophy', c: TROPHY_C[b], c2: 0x6a4a2a, b, kind: 2 }; if (i === 2) TROPHY[LAND_K[b]] = k; }));
  Object.assign(RES, {
    tin: { n: 'Олово', ic: '⚪', sh: 'ore', c: 0xd8dce0, c2: 0xffffff, kind: 3, t: 1 },
    bronze: { n: 'Бронза', ic: '🟤', sh: 'ingot', c: 0xc8843a, kind: 4 }, steel: { n: 'Сталь', ic: '⬜', sh: 'ingot', c: 0x7a8a9e, kind: 4 }, star: { n: 'Звёздный сплав', ic: '🌟', sh: 'ingot', c: 0x9a7aff, kind: 4, glow: 1 },
    geode: { n: 'Жеода', ic: '🔮', sh: 'gem', c: 0xb06aff, c2: 0xffb0f0, kind: 5, wh: 'Большая пещера' }, gear: { n: 'Древняя шестерня', ic: '⚙️', sh: 'cog', c: 0xd8a83a, c2: 0x8a6a2a, kind: 5, wh: 'Древний город' },
    coral: { n: 'Живой коралл', ic: '🪸', sh: 'coral', c: 0xff6a7a, c2: 0xffb04a, kind: 5, wh: 'Затонувший корабль' }, cloudt: { n: 'Облачная нить', ic: '☁️', sh: 'cloudt', c: 0xf4faff, c2: 0x9ad8ff, kind: 5, wh: 'Небесные острова' },
    moondew: { n: 'Лунная роса', ic: '🌛', sh: 'glowf', c: 0xbfd8ff, c2: 0x5a7ab8, kind: 6, wh: 'Ночью под ясным небом' }, raind: { n: 'Дождевая лилия', ic: '💧', sh: 'glowf', c: 0x4aa8ff, c2: 0x3a8a6a, kind: 6, wh: 'В дождь' }, frostf: { n: 'Вьюжный цветок', ic: '❄️', sh: 'glowf', c: 0xe8fcff, c2: 0x8ac8d8, kind: 6, wh: 'В метель на снегу и льдах' },
    thunds: { n: 'Громовой камень', ic: '⚡', sh: 'gem', c: 0xffe03a, c2: 0x8a6aff, kind: 6, wh: 'В сильную бурю' }, sunst: { n: 'Солнечный камень', ic: '☀️', sh: 'gem', c: 0xffb02a, c2: 0xfff0a0, kind: 6, wh: 'Ясным днём в жарких краях' },
    book: { n: 'Старая книга', ic: '📖', sh: 'book', c: 0x8a3a4a, c2: 0xf4e8c8, kind: 7, wh: 'Сундуки пещер, древних городов и кораблей' },
    elheal: { n: 'Зелье лечения', ic: '❤️', sh: 'potion', c: 0xff4a6a, kind: 7 }, elfast: { n: 'Зелье скорости', ic: '💨', sh: 'potion', c: 0x5ad8ff, kind: 7 }, elluck: { n: 'Зелье удачи', ic: '🍀', sh: 'potion', c: 0x5ae87a, kind: 7 }, elarm: { n: 'Зелье каменной кожи', ic: '🗿', sh: 'potion', c: 0xb0a898, kind: 7 }, elwarm: { n: 'Зелье любой погоды', ic: '🌈', sh: 'potion', c: 0xffa83a, kind: 7 }, eldeep: { n: 'Зелье глубины', ic: '🐳', sh: 'potion', c: 0x3a6aff, kind: 7 }, elmight: { n: 'Зелье силы', ic: '💪', sh: 'potion', c: 0xb04aff, kind: 7 },
    rfirm: { n: 'Руна прочности', ic: '🛡️', sh: 'rune', c: 0x7ad8a0, kind: 7 }, rsharp: { n: 'Руна остроты', ic: '🔺', sh: 'rune', c: 0xff5a4a, kind: 7 }, rlife: { n: 'Руна жизни', ic: '💗', sh: 'rune', c: 0xff8ac8, kind: 7 }, rdig: { n: 'Руна каменотёса', ic: '🪨', sh: 'rune', c: 0xffb84a, kind: 7 }, rluck: { n: 'Руна удачи', ic: '🎲', sh: 'rune', c: 0xc88aff, kind: 7 },
    cloth: { n: 'Ткань', ic: '🧶', sh: 'roll', c: 0xf0e8d8, c2: 0x7aa8f0, kind: 4 }, leath: { n: 'Кожа', ic: '🟫', sh: 'roll', c: 0xa8683a, c2: 0x6a3e20, kind: 4 },
  });
  // руда по краям: чем больше число, тем чаще. Нефть и каучук — отдельно
  const ORE = [{ copper: 1 }, { coal: 1, tin: .8 }, { iron: 1, coal: .3 }, { gold: .7, copper: .3 }, { copper: .5, tin: .5 }, { tin: .4, gold: .5 }, { coal: 1, diamond: .6 }, { copper: .8, coal: .4 }, { iron: .3, titan: 1 },
    { tin: .7, copper: .4 }, { diamond: 1, gold: .3 }, { coal: .7, iron: .3 }, { iron: 1, gold: .8 }, { iron: .7, tin: .6 }, { copper: .6, coal: .4 }];
  const OIL = new Set([3, 5, 11]), RUBBER = new Set([5, 11, 13]);
  const ORE_C = { copper: [0xd8783a, 0xffb07a], coal: [0x26222e, 0x5a5468], tin: [0xd8dce0, 0xffffff], iron: [0xc89a84, 0xf0d0c0], gold: [0xffb620, 0xffe88a], titan: [0xa8c8d8, 0xe8f8ff] };
  const ORE_T = { copper: 1, coal: 1, tin: 1, iron: 2, gold: 2, diamond: 3, titan: 5 }, OLD_N = { copper: 'Медь', coal: 'Уголь', iron: 'Железо', gold: 'Золото', diamond: 'Алмаз' };
  // ступень кирки, на сколько метров берёт, пауза между ударами, шаг вглубь, сила по породе
  const PICK = { pickaxe: [1, 12, 290, .5, 1], bpick: [2, 16, 265, .6, 1.5], ipick: [3, 22, 240, .7, 2], gpick: [4, 32, 200, .9, 3], spick: [5, 34, 185, 1, 3.5], tpick: [6, 36, 170, 1.1, 4.5], xpick: [7, 40, 150, 1.25, 6] };
  const PICK_N = ['', 'каменная', 'бронзовая', 'железная', 'золотая', 'стальная', 'титановая', 'звёздная'];
  const AXE = { axe: 3, braxe: 3, iaxe: 2, staxe: 2, taxe: 1, xaxe: 1 }; // за сколько ударов падает дерево
  // новые инструменты: имя, значок, описание, цена, уровень, прочность, оружие [урон, дальность, пауза, отброс], цвета
  const TOOL = {
    bpick: ['Бронзовая кирка', '⛏️', 'Берёт железо и золото. Копает до 16 м', { wood: 2, bronze: 2, resin: 1 }, 3, 110, null, 0xc8843a, 0xffc88a],
    spick: ['Стальная кирка', '⛏️', 'Берёт титан и резонит. Копает до 34 м', { steel: 3, obsid: 2, fmoss: 1 }, 8, 420, null, 0x6a7a92, 0xc8d8ea],
    tpick: ['Титановая кирка', '⛏️', 'Почти вечная. Копает до 36 м', { titan: 3, steel: 1, quartz: 2 }, 10, 700, null, 0xa8c8d8, 0xf0fcff],
    xpick: ['Звёздная кирка', '⛏️', 'Лучшая из кирок. Копает до 40 м', { star: 2, moon: 2, tvolcano: 1, tice: 1 }, 12, 1500, null, 0x7a5aff, 0xe8d8ff],
    braxe: ['Бронзовый топор', '🪓', 'Дерево падает с трёх ударов, служит дольше каменного', { wood: 2, bronze: 2, flax: 1 }, 3, 110, null, 0xc8843a, 0xffc88a],
    staxe: ['Стальной топор', '🪓', 'Дерево падает с двух ударов. Дров на 2 больше', { steel: 2, acorn: 2, vine: 1 }, 8, 420, null, 0x6a7a92, 0xc8d8ea],
    taxe: ['Титановый топор', '🪓', 'Дерево падает с одного удара', { titan: 2, mycel: 2 }, 10, 700, null, 0xa8c8d8, 0xf0fcff],
    xaxe: ['Звёздный топор', '🪓', 'Одно касание — и дрова. Их вдвое больше', { star: 2, sugarc: 2, tjungle: 1, tautumn: 1 }, 12, 1500, null, 0x7a5aff, 0xe8d8ff],
    brsword: ['Бронзовый меч', '🗡️', 'Урон 29', { wood: 2, bronze: 2, flax: 2 }, 3, 120, [24, 3, 420, 1.3], 0xc8843a],
    stsword: ['Стальной меч', '⚔️', 'Урон 49', { steel: 3, teye: 1, obsid: 1 }, 8, 380, [40, 3.2, 390, 1.5], 0x8a9ab2],
    tisword: ['Титановый меч', '⚔️', 'Урон 66. Лёгкий и быстрый', { titan: 3, ameth: 2, jade: 1 }, 10, 650, [54, 3.3, 350, 1.6], 0xc8e8f4],
    xsword: ['Звёздный меч', '🌟', 'Урон 83. Выкован из неба и трофеев', { star: 3, pearl: 2, tcanyon: 1, tsakura: 1, tcrystal: 1 }, 13, 1400, [68, 3.6, 340, 1.9], 0x9a7aff],
  };
  const EXTRA = { gpick: { drose: 1 }, gsword: { amber: 1 }, dsword: { rcryst: 2 } }; // чего ещё просят прежние вещи
  // это куют только в кузнице
  const METAL = new Set(['ipick', 'gpick', 'iaxe', 'ibucket', 'isword', 'gsword', 'dsword', 'hammer', 'dagg', 'baxe', 'fsword', ...Object.keys(TOOL)]);
  const SMELT = { bronze: [{ copper: 2, tin: 1, coal: 1 }, 2], steel: [{ iron: 2, coal: 2, sulfur: 1 }, 1], star: [{ titan: 2, steel: 1, meteor: 1, reson: 1 }, 1] };
  const WEAVE = { cloth: [{ flax: 2, wool: 1 }, 2], leath: [{ hide: 1, resin: 1 }, 2] }; // это делают на ткацком станке
  // новые блоки идут подряд, начиная с 104
  const FORGE = 104, LOOM = 122, BLK = [
    { name: 'Кузница', cost: { stone: 8, clay: 3, wood: 2 }, tip: 'Плавит руду, куёт металл и чинит вещи. E — открыть' },
    { name: 'Янтарная плитка', cost: { amber: 1, stone: 1 } }, { name: 'Смоляные доски', cost: { wood: 1, resin: 1 } }, { name: 'Хрустальный блок', cost: { rcryst: 1, stone: 1 } }, { name: 'Кактусовая плетёнка', cost: { cfib: 2 } },
    { name: 'Карамельный блок', cost: { caramel: 2 } }, { name: 'Нефритовая плитка', cost: { jade: 1, stone: 1 } }, { name: 'Обсидиановый блок', cost: { obsid: 1, stone: 1 } }, { name: 'Грибной светоблок', cost: { spore: 2, wood: 1 } },
    { name: 'Блок вечного льда', cost: { eice: 2 } }, { name: 'Сакуровые доски', cost: { petal: 1, wood: 1 } }, { name: 'Кварцевый блок', cost: { quartz: 1, stone: 1 } }, { name: 'Торфяной кирпич', cost: { peat: 2 } },
    { name: 'Охристый кирпич', cost: { ochre: 1, clay: 1 } }, { name: 'Плетень саванны', cost: { sgrass: 2 } }, { name: 'Лавандовая штукатурка', cost: { lavd: 1, stone: 1 } }, { name: 'Бронзовый блок', cost: { bronze: 1 } }, { name: 'Стальной блок', cost: { steel: 1 } },
    { name: 'Ткацкий станок', cost: { wood: 8, flax: 3, stone: 2 }, tip: 'Ткёт ткань, выделывает кожу и шьёт доспехи краёв. E — открыть' },
    { name: 'Теплица', cost: { wood: 6, sand: 8, copper: 2 }, tip: 'Растит растения чужих краёв, даже пока тебя нет в игре. E — открыть' },
    { name: 'Лаборатория', cost: { wood: 6, stone: 4, sand: 4, copper: 2 }, tip: 'Зелья, руны, улучшение вещей и книги рецептов. E — открыть' },
  ];
  // кузница из брусков: [ширина, высота, глубина, x, y, z, цвет, светится]
  const FORGE_PARTS = [[1.2, .5, .95, 0, .25, .1, 0x7a7684], [1.24, .1, 1, 0, .55, .1, 0x5a5664], [.62, .26, .5, -.22, .72, .12, 0x8a4a3a], [.46, .03, .36, -.22, .86, .12, 0xff8a2a, 1], [.2, .08, .2, -.28, .87, .06, 0xffd23a, 1], [.42, .5, .3, -.36, 1, .42, 0x6a6674], [.3, .16, .24, -.36, 1.17, .42, 0x4a4654],
    [.14, .22, .16, .36, .7, .05, 0x3a3e48], [.42, .13, .2, .36, .86, .05, 0x4a505c], [.14, .08, .12, .36, .86, -.1, 0x5a606c], [.4, .2, .03, -.2, .28, -.39, 0xff7a1e, 1], [.46, .05, .05, -.2, .41, -.4, 0x4a4654], [.05, .34, .05, .1, .74, -.28, 0x9a6a3a], [.18, .1, .1, .1, .93, -.28, 0x5a606c]];
  // ткацкий станок: рама, нити, готовое полотно и лавка
  const LOOM_PARTS = [[.1, 1.3, .1, -.52, .65, .2, 0x7a4a2a], [.1, 1.3, .1, .52, .65, .2, 0x7a4a2a], [.1, .8, .1, -.52, .4, -.3, 0x7a4a2a], [.1, .8, .1, .52, .4, -.3, 0x7a4a2a], [.1, .09, .62, -.52, .78, -.05, 0x8a5a34], [.1, .09, .62, .52, .78, -.05, 0x8a5a34], [1.2, .12, .12, 0, 1.27, .2, 0x9a6a3e], [1.1, .13, .13, 0, .78, -.3, 0x9a6a3e], [1.1, .08, .08, 0, .22, .2, 0x7a4a2a], [1.1, .08, .08, 0, .2, -.3, 0x7a4a2a],
    [.84, .03, .5, 0, .84, -.03, 0xf4ecd8], ...Array.from({ length: 9 }, (_, i) => [.02, .42, .02, -.36 + i * .09, 1.03, .2, i % 3 ? 0xf4ecd8 : 0x7aa8f0]), [.84, .035, .07, 0, .85, -.12, 0x5a8ae0], [.84, .035, .05, 0, .85, -.2, 0xe8703a], [.9, .1, .05, 0, .92, .1, 0xb8804a], [.84, .42, .03, 0, .56, -.38, 0xf4ecd8], [.84, .07, .035, 0, .62, -.385, 0x5a8ae0], [.84, .05, .035, 0, .5, -.385, 0xe8703a], [.18, .18, .18, .38, .1, .02, 0xe8703a], [.16, .16, .16, .2, .09, -.05, 0x5a8ae0]];
  const SCALE = c => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, Math.ceil(v * 1.4)]));
  const repairCost = (cost, frac) => { const c = {}; for (const [k, v] of Object.entries(cost)) if (k !== 'gems') { const n = Math.ceil(v * frac * .5 - .001); if (n > 0 && !(RES[k] && RES[k].kind === 2)) c[k] = n; } return c; };
  // где искать ресурс: «Осенний лес, Саванна»
  const where = k => { const R = RES[k], l = []; if (R && R.b !== undefined) l.push(LAND_N[R.b]); else if (R && R.wh) l.push(R.wh); else if (k === 'oil' || k === 'rubber') for (const b of k === 'oil' ? OIL : RUBBER) l.push(LAND_N[b]); else ORE.forEach((o, b) => { if (o[k]) l.push([o[k], LAND_N[b]]); }); return l.length && Array.isArray(l[0]) ? l.sort((a, b) => b[0] - a[0]).slice(0, 3).map(q => q[1]) : l; };
  // привозной товар на прилавке: четыре вещи из чужих краёв, новые каждый час
  const PRICE = k => { const R = RES[k]; return !R ? { copper: 3, coal: 2, iron: 5, gold: 10, rubber: 4, oil: 5 }[k] : R.kind === 0 ? 3 : R.kind === 3 ? 3 : 6 + R.t * 4; };
  const imports = (id, hour, rng) => { let s = hour * 7919 + 17; for (const c of String(id)) s = (Math.imul(s, 31) + c.charCodeAt(0)) | 0; const r = rng(s), L = ['copper', 'coal', 'iron', 'tin', 'gold', 'rubber', 'oil', ...Object.keys(RES).filter(k => RES[k].kind === 0 || RES[k].kind === 1 && RES[k].t < 4)], o = []; while (o.length < 4) { const k = L[Math.floor(r() * L.length)]; if (!o.some(q => q[0] === k)) o.push([k, RES[k] && RES[k].kind === 1 ? 1 : 2, PRICE(k)]); } return o; };
  // месторождения участка: частый ресурс, руда и редкость. ok(x, z) — можно ли здесь, land(x, z) — чей край (или -1)
  function nodesOf(cx, cz, CH, r, land, ok, height) {
    const out = [], add = (kind, tries, p) => { for (let i = 0; i < tries; i++) { const x = cx * CH + 1 + r() * (CH - 2), z = cz * CH + 1 + r() * (CH - 2), q = r(), q2 = r(), s = .85 + r() * .35, a = r() * 6.28; if (q > p || !ok(x, z) || out.some(o => Math.hypot(o.x - x, o.z - z) < 2.6)) continue; const b = land(x, z); if (b < 0) continue;
      let k; if (kind < 2) k = SPEC[b][kind][0]; else { const L = Object.entries(ORE[b]).filter(e => ORE_C[e[0]] && e[0] !== 'titan'); if (!L.length) continue; let w = q2 * L.reduce((n, e) => n + e[1], 0); k = L.find(e => (w -= e[1]) <= 0)?.[0] || L[0][0]; }
      out.push({ i: out.length, key: 'nd:' + cx + ',' + cz + ',' + out.length, x, z, y: height(x, z), k, kind, b, s, a }); } };
    add(0, 2, .46); add(2, 1, .42); add(1, 1, .2); return out;
  }
  const nodeTier = n => n.kind === 0 ? 0 : n.kind === 1 ? RES[n.k].t : ORE_T[n.k], nodeHp = n => n.kind === 0 ? 1 : n.kind === 1 ? 6 + RES[n.k].t * 2 : 6, nodeBack = n => [300, 900, 480][n.kind];
  const nameOf = k => RES[k] ? RES[k].n : OLD_N[k] || k;

  // ---------- то, что видит игрок ----------
  // цвета и рисунок новых блоков: [основа, вторая, рисунок]
  const BTEX = [['#7a7684'], ['#ffb23a', '#ffe08a', 'tile'], ['#a8602a', '#5a2e14', 'plank'], ['#cfeeff', '#ffffff', 'crys'], ['#b8c84a', '#6a8a2a', 'weave'], ['#e09030', '#ffd890', 'swirl'], ['#2fae72', '#9af0c0', 'tile'], ['#2a1e3a', '#7a4ac0', 'crys'], ['#d8f4e0', '#58e8b0', 'dots'],
    ['#8fd8fa', '#e8fbff', 'crys'], ['#f0a8c4', '#b05a80', 'plank'], ['#e8d8fa', '#ffffff', 'tile'], ['#4e3828', '#2e1e14', 'brick'], ['#d8693a', '#8a3a1a', 'brick'], ['#e0bc58', '#a07a28', 'weave'], ['#c0a0f0', '#e4d4ff', 'plaster'], ['#c8843a', '#ffd09a', 'metal'], ['#8494a8', '#d4e0ee', 'metal'], ['#8a5a34']];
  const BLOCK_COL = BTEX.map(t => t[0]), isBlock = k => k > FORGE && k < LOOM;
  function paint(k, g, r) {
    const [a, b, m] = BTEX[k - FORGE], S = 64, box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, sh = (n, lo) => { for (let i = 0; i < n; i++) box(r() < .5 ? `rgba(0,0,0,${lo})` : `rgba(255,255,255,${lo})`, r() * S | 0, r() * S | 0, 2, 2); };
    box(a, 0, 0, S, S); sh(70, .08);
    if (m === 'tile') for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = i * 32, y = j * 32; if (i ^ j) box('rgba(255,255,255,.14)', x, y, 32, 32); box(b, x + 2, y + 2, 28, 2); box(b, x + 2, y + 2, 2, 28); box('rgba(0,0,0,.25)', x, y + 30, 32, 2); box('rgba(0,0,0,.25)', x + 30, y, 2, 32); }
    if (m === 'plank') for (let y = 0; y < S; y += 16) { box(b, 0, y + 14, S, 2); const x = (y * 5 + 11) % 56; box(b, x, y, 2, 14); g.globalAlpha = .3; box(b, 0, y + 5, 40, 1); box(b, 22, y + 9, 42, 1); g.globalAlpha = 1; }
    if (m === 'brick') for (let y = 0; y < S; y += 16) { box(b, 0, y + 14, S, 2); for (let x = (y / 16 & 1) * 16; x < S; x += 32) box(b, x, y, 2, 14); box('rgba(255,255,255,.12)', 0, y, S, 2); }
    if (m === 'crys') for (let i = 0; i < 9; i++) { const x = r() * S, y = r() * S, q = 8 + r() * 12; g.globalAlpha = .35; g.fillStyle = b; g.beginPath(); g.moveTo(x, y - q); g.lineTo(x + q * .6, y); g.lineTo(x, y + q); g.fill(); g.globalAlpha = .2; g.beginPath(); g.moveTo(x, y - q); g.lineTo(x - q * .5, y); g.lineTo(x, y + q); g.fill(); g.globalAlpha = 1; }
    if (m === 'weave') for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = i * 8, y = j * 8; if (i + j & 1) { box(b, x, y + 1, 8, 1); box(b, x, y + 6, 8, 1); } else { box(b, x + 1, y, 1, 8); box(b, x + 6, y, 1, 8); } box('rgba(0,0,0,.12)', x + 7, y, 1, 8); }
    if (m === 'swirl') { g.strokeStyle = b; g.lineWidth = 4; for (const [x, y] of [[16, 16], [48, 48], [48, 16], [16, 48]]) { g.beginPath(); for (let t = 0; t < 9; t += .3) g.lineTo(x + Math.cos(t) * t * 1.35, y + Math.sin(t) * t * 1.35); g.stroke(); } }
    if (m === 'dots') for (const [x, y, q] of [[14, 14, 9], [46, 20, 7], [26, 42, 10], [54, 50, 6], [6, 54, 5], [32, 8, 4]]) { g.fillStyle = b; g.beginPath(); g.arc(x, y, q, 0, 6.3); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(x - q * .3, y - q * .3, q * .35, 0, 6.3); g.fill(); }
    if (m === 'plaster') for (let i = 0; i < 26; i++) { g.globalAlpha = .35; g.fillStyle = b; g.beginPath(); g.ellipse(r() * S, r() * S, 4 + r() * 8, 2 + r() * 3, r() * 3, 0, 6.3); g.fill(); g.globalAlpha = 1; }
    if (m === 'metal') { box(b, 0, 0, S, 3); box(b, 0, 0, 3, S); box('rgba(0,0,0,.35)', 0, 61, S, 3); box('rgba(0,0,0,.35)', 61, 0, 3, S); g.globalAlpha = .18; for (let y = 6; y < 60; y += 3) box(y & 1 ? b : '#000', 4, y, 56, 1); g.globalAlpha = 1; for (const x of [8, 53]) for (const y of [8, 53]) { box('rgba(0,0,0,.35)', x, y + 1, 4, 4); box(b, x, y, 3, 3); } }
  }
  function Lands(env) {
    const { THREE, scene, mats, tr, E, xRow, toast, sfx, burst, floatAt, banner, net, xnet } = env, geos = {}, C = new THREE.Color();
    // ---- облики: набор простых тел одного цвета, слитых в одну сетку. Второй цвет с «+» светится ----
    const BASE = { b: () => new THREE.BoxGeometry(1, 1, 1), s: () => new THREE.IcosahedronGeometry(.5, 1), c: () => new THREE.ConeGeometry(.5, 1, 6), o: () => new THREE.OctahedronGeometry(.5), y: () => new THREE.CylinderGeometry(.5, .5, 1, 8), d: () => new THREE.DodecahedronGeometry(.5), t: () => new THREE.TorusGeometry(.42, .08, 5, 14), h: () => new THREE.SphereGeometry(.5, 9, 5, 0, 6.3, 0, 1.6) };
    function make(fn) {
      const pos = [], col = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), U = new THREE.Euler(), v = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
      fn((t, c, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0, glow = 0) => { let g = BASE[t](); if (g.index) g = g.toNonIndexed(); M.compose(a.set(x, y, z), Q.setFromEuler(U.set(rx, ry, rz)), b.set(sx, sy, sz)); const p = g.attributes.position; C.set(c); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); const e = glow ? 2 : 0; col.push(C.r + e, C.g + e, C.b + e); } g.dispose(); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); g.keep = true; return g;
    }
    const ring = (n, f, o = 0) => { for (let i = 0; i < n; i++) f(i / n * 6.283 + o, i); }, cos = Math.cos, sin = Math.sin;
    const blade = (P, c, a, r, h, w, t = .3, y = 0) => P('c', c, cos(a) * r, y + h / 2, sin(a) * r, w, h, w, sin(a) * t, 0, -cos(a) * t); // стебель, наклонённый наружу
    const tipOf = (a, r, h, t) => [cos(a) * (r + sin(t) * h / 2), h / 2 + cos(t) * h / 2, sin(a) * (r + sin(t) * h / 2)];
    const FORM = {
      flax: (P, c, d) => ring(8, (a, i) => { const h = .75 + (i % 3) * .14; blade(P, d, a, .1, h, .06, .28); const q = tipOf(a, .1, h, .28); ring(5, u => P('o', c, q[0] + cos(u) * .07, q[1], q[2] + sin(u) * .07, .1, .05, .1)); P('o', 0xffe08a, q[0], q[1] + .02, q[2], .06); }),
      fmoss: (P, c, d) => { P('h', d, 0, 0, 0, 1, .36, 1); ring(6, (a, i) => P('h', i & 1 ? c : 0x8ad0e8, cos(a) * .38, .02, sin(a) * .38, .5, .4 + (i % 3) * .08, .5)); P('h', c, 0, .1, 0, .6, .62, .6); ring(7, (a, i) => P('o', 0xffffff, cos(a) * .3, .3 + (i % 3) * .04, sin(a) * .3, .08, .16, .08, 0, 0, 0, 1)); },
      cfib: (P, c, d) => { P('s', d, 0, .34, 0, .5, .72, .5); ring(9, (a, i) => blade(P, i & 1 ? c : 0xe0f08a, a, .2, .55 + (i % 3) * .1, .05, .7, .2)); P('o', 0xff6a9a, 0, .74, 0, .2, .16, .2); ring(5, a => P('o', 0xffa8c8, cos(a) * .1, .75, sin(a) * .1, .12, .08, .12)); },
      vine: (P, c, d) => { for (let i = 0; i < 4; i++) P('t', i & 1 ? c : d, (i - 1.5) * .1, .2 + i * .1, 0, .9 - i * .12, .9 - i * .12, 1.4, 1.35 + i * .1, i * .5, 0); ring(8, (a, i) => P('o', c, cos(a) * .42, .28 + (i % 3) * .14, sin(a) * .42, .24, .06, .15, .4, -a, .3)); ring(3, a => blade(P, d, a, .05, .8, .07, .35)); },
      petal: (P, c, d) => { ring(5, a => blade(P, 0x5a9a4a, a, .08, .5, .06, .4)); ring(5, (a, i) => { const h = .5, q = tipOf(a, .08, h, .4); ring(5, u => P('s', i & 1 ? c : 0xffd4e8, q[0] + cos(u) * .1, q[1] + .02, q[2] + sin(u) * .1, .17, .06, .17)); P('s', 0xffe08a, q[0], q[1] + .06, q[2], .08); }); P('s', c, 0, .62, 0, .3, .2, .3); P('s', d, 0, .7, 0, .12); },
      sgrass: (P, c, d) => { ring(12, (a, i) => blade(P, i % 3 ? c : d, a, .06 + (i % 3) * .06, .8 + (i % 4) * .13, .06, .18 + (i % 3) * .12)); P('t', 0x9a6a2a, 0, .3, 0, .5, .5, 1.2, 1.57); },
      lavd: (P, c, d) => ring(7, (a, i) => { const h = .52 + (i % 3) * .1, t = .28; blade(P, d, a, .1, h + .1, .05, t); const q = tipOf(a, .1, h, t); for (let j = 0; j < 4; j++) P('s', j & 1 ? c : 0xcaa4ff, q[0] + cos(a) * j * .025, q[1] + j * .085, q[2] + sin(a) * j * .025, .15 - j * .022, .11, .15 - j * .022); }),
      drop: (P, c, d, k) => { if (k === 'resin') { P('y', d, 0, .3, 0, .5, .6, .5); P('y', 0xd8a868, 0, .61, 0, .42, .03, .42); } else P('h', d, 0, 0, 0, 1, .3, 1); ring(4, (a, i) => { P('s', c, cos(a) * .27, .2 + (i % 2) * .16, sin(a) * .27, .3, .42 + (i % 2) * .1, .3); P('s', 0xffe8b0, cos(a) * .35, .32 + (i % 2) * .16, sin(a) * .35, .08, .12, .08); }); P('s', c, 0, k === 'resin' ? .66 : .38, 0, .42, k === 'resin' ? .2 : .5, .42); },
      gem: (P, c, d, k) => { const N = k === 'eice' || k === 'quartz' ? 6 : 5; if (RES[k].kind) P('d', 0x7a7484, 0, .08, 0, 1.05, .42, 1.05); ring(N, (a, i) => { const h = .55 + (i % 3) * .16; P('o', i & 1 ? c : d, cos(a) * .26, h * .42, sin(a) * .26, .26, h, .26, sin(a) * .45, a, -cos(a) * .45); }); P('o', c, 0, .5, 0, .36, 1.05, .36); P('o', d, .02, .62, .13, .12, .46, .1, 0, 0, 0, RES[k].kind); },
      nut: (P, c, d) => { P('d', 0x7a7484, 0, .1, 0, 1, .4, 1); for (const [x, z, s, r] of [[-.2, .08, 1, .3], [.24, -.08, .82, -.4], [.05, .3, .66, .1]]) { P('s', c, x, .42 * s, z, .36 * s, .5 * s, .36 * s, 0, 0, r); P('h', d, x - r * .1, .5 * s, z, .44 * s, .36 * s, .44 * s, 0, 0, r); P('y', d, x - r * .22, .74 * s, z, .06, .14, .06, 0, 0, r); } },
      rose: (P, c, d) => { P('h', d, 0, 0, 0, .9, .3, .9); for (let j = 0; j < 3; j++) ring(6 - j, (a, i) => P('s', (i + j) & 1 ? c : 0xffe0b0, cos(a) * (.36 - j * .12), .24 + j * .14, sin(a) * (.36 - j * .12), .42 - j * .06, .1, .32, sin(a) * -.8, -a, cos(a) * .8), j * .5); P('o', 0xfff0d0, 0, .66, 0, .14, .2, .14, 0, 0, 0, 1); },
      lump: (P, c, d) => { for (const [x, y, z, s, q] of [[0, .24, 0, .7, 0], [-.34, .15, .14, .42, 1], [.32, .16, .16, .46, 0], [.06, .14, -.34, .4, 1], [-.1, .56, -.04, .36, 1]]) P('d', q ? d : c, x, y, z, s, s * .85, s, x * 3, z * 4, s * 5); },
      shroom: (P, c, d) => { for (const [x, z, h, w] of [[0, 0, .7, .56], [.32, .14, .42, .36], [-.28, .2, .34, .32], [.02, -.32, .28, .28]]) { P('y', d, x, h / 2, z, .1, h, .1); P('h', c, x, h * .94, z, w, w * .9, w, 0, 0, 0, 1); P('s', 0xffffff, x + w * .2, h + w * .24, z + w * .2, .07); } },
      cloth: (P, c, d) => { P('y', 0xe8dcc8, 0, .26, 0, .3, .52, .3); P('h', d, 0, .5, 0, 1, .7, 1); ring(9, (a, i) => { P('y', c, cos(a) * .42, .3, sin(a) * .42, .025, .5, .025, sin(a) * .2, 0, -cos(a) * .2); if (i % 3 === 0) P('s', c, cos(a) * .3, .72, sin(a) * .3, .16, .08, .16); }); P('t', c, 0, .12, 0, 1.1, 1.1, .5, 1.57); },
      pearl: (P, c, d) => { P('h', d, 0, .16, 0, 1.05, .34, .85, 3.14); P('h', d, 0, .34, -.3, 1.05, .4, .85, -1.05); ring(5, (a, i) => P('b', 0xa8b87a, (i - 2) * .18, .46 + .04 * (2 - Math.abs(i - 2)), -.42, .03, .42, .03, -.5)); P('s', c, 0, .3, .04, .36, .36, .36, 0, 0, 0, 1); P('s', 0xffffff, .08, .4, .16, .08); },
      cog: (P, c, d) => { P('y', c, 0, .55, 0, .8, .16, .8, 1.57); P('y', d, 0, .55, 0, .34, .2, .34, 1.57); ring(8, a => P('b', c, cos(a) * .46, .55 + sin(a) * .46, 0, .2, .18, .16, 0, 0, a)); P('d', 0x7a6a56, 0, .06, 0, .7, .2, .5); },
      coral: (P, c, d) => { P('d', 0x7a8a8e, 0, .06, 0, .8, .3, .7); ring(5, (a, i) => { const h = .55 + (i % 3) * .16, x = cos(a) * .22, z = sin(a) * .22; P('y', i & 1 ? c : d, x, h / 2 + .1, z, .13, h, .13, sin(a) * .35, 0, -cos(a) * .35); P('s', i & 1 ? 0xffc0c8 : 0xffe0a0, x * 1.9, h + .12, z * 1.9, .2, .2, .2, 0, 0, 0, 1); }); },
      cloudt: (P, c, d) => { for (const [x, y, z, s] of [[0, .5, 0, .6], [-.34, .42, .06, .42], [.34, .44, -.04, .46], [.1, .72, .1, .36]]) P('s', c, x, y, z, s, s * .8, s); P('t', d, 0, .5, 0, .9, .9, .8, 1.2, 0, 0, 1); P('t', d, 0, .42, 0, .7, .7, .8, 1.9, .3, 0, 1); },
      ore: (P, c, d, k) => { P('d', 0x837c8c, 0, .3, 0, 1.15, .85, 1.05); P('d', 0x6f6878, .4, .14, .28, .5, .42, .5, 1); P('d', 0x918a9a, -.42, .12, -.2, .46, .36, .46, 2); ring(8, (a, i) => { const y = .2 + (i * 7 % 5) * .11, r = .56 - Math.abs(y - .3) * .45; P(k === 'coal' ? 'd' : 'o', i & 1 ? c : d, cos(a) * r, y, sin(a) * r, .24, .2, .24, a, i, 0, (k === 'meteor' || k === 'titan') && i & 1); }); P('o', c, .05, .72, .06, .26, .24, .26); },
      glowf: (P, c, d) => { ring(5, (a, i) => blade(P, d, a, .06, .42 + (i % 2) * .1, .09, .5)); for (const [x, z, h, s] of [[0, 0, .72, 1], [.2, .08, .5, .72], [-.16, .14, .44, .66]]) { P('y', d, x, h / 2, z, .04, h, .04); ring(5, u => P('o', c, x + cos(u) * .12 * s, h + .03, z + sin(u) * .12 * s, .17 * s, .09 * s, .17 * s, 0, 0, 0, 1)); P('s', 0xffffff, x, h + .07, z, .1 * s, .1 * s, .1 * s, 0, 0, 0, 1); } },
      potion: (P, c) => { P('s', c, 0, .38, 0, .72, .72, .72, 0, 0, 0, 1); P('y', 0xe8f8ff, 0, .82, 0, .22, .3, .22); P('t', 0xe8f8ff, 0, .96, 0, .34, .34, .8, 1.57); P('y', 0x9a6a3e, 0, 1.03, 0, .2, .16, .2); P('s', 0xffffff, .2, .52, .24, .12); P('b', 0xf4e8c8, 0, .36, .35, .3, .22, .03); },
      rune: (P, c, d, k) => { P('b', 0x6a6878, 0, .5, 0, .74, .92, .2); P('b', 0x827f92, 0, .5, .05, .62, .8, .16); const L = { rfirm: [[0, .5, .4, 0], [0, .7, .3, 1.57], [0, .34, .3, 1.57]], rsharp: [[-.09, .5, .42, -.4], [.09, .5, .42, .4]], rlife: [[-.1, .56, .3, .7], [.1, .56, .3, -.7], [0, .4, .26, 0]], rdig: [[0, .46, .5, 0], [0, .68, .36, 1.3]], rluck: [[0, .5, .44, .78], [0, .5, .44, -.78]] }[k] || []; for (const [x, y, h, r] of L) P('b', c, x, y, .14, .08, h, .04, 0, 0, r, 1); },
      book: (P, c, d) => { P('b', d, .02, .5, 0, .64, .84, .2); for (const s of [-1, 1]) P('b', c, 0, .5, s * .13, .72, .94, .06); P('b', c, -.35, .5, 0, .07, .94, .3); P('o', 0xffd23a, .02, .58, .17, .26, .34, .06, 0, 0, 0, 1); for (const y of [.12, .88]) P('b', 0xd8a83a, .02, y, .165, .6, .05, .02); },
      roll: (P, c, d) => { for (const [x, y, z, k] of [[-.24, .2, 0, 0], [.24, .2, 0, 1], [0, .54, 0, 0]]) { P('y', k ? d : c, x, y, z, .42, .9, .42, 1.57); P('y', k ? c : d, x, y, z, .2, .93, .2, 1.57); P('b', k ? c : d, x, y, .3, .44, .44, .05); } P('b', c, .1, .03, .3, .5, .04, .6); },
      ingot: (P, c, d, k) => { const g = !!RES[k].glow, L = new THREE.Color(c).lerp(new THREE.Color(0xffffff), .45).getHex(); for (const [x, y, z] of [[-.25, .1, 0], [.25, .1, 0], [0, .31, 0]]) { P('b', c, x, y, z, .44, .2, .9); P('b', L, x, y + .1, z, .32, .03, .76, 0, 0, 0, g); } },
    };
    const TRO = {
      tmeadow: (P, c) => { P('b', 0xfff0c0, 0, .5, 0, .04, 1.05, .04, 0, 0, .3); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) P('b', i & 1 ? c : 0xffe88a, s * .13 + .2 - i * .055, .22 + i * .12, 0, .28 - i * .02, .1, .03, 0, 0, .3 + s * .6); },
      tautumn: (P, c) => { P('b', c, 0, .45, 0, .3, .9, .14, 0, 0, .15); P('c', 0xd8a868, -.13, .98, 0, .28, .3, .14, 0, 0, .15); for (const y of [.3, .5, .7]) P('s', 0x3a2010, .06 - y * .12, y, .07, .1, .1, .06); P('s', 0xffe08a, .4, .8, 0, .14, .1, .1); P('b', 0xffe08a, .46, .96, 0, .03, .3, .03); },
      tsnow: (P, c) => { for (const x of [-.26, 0, .26]) { P('c', c, x, .5, Math.abs(x) * -.3, .2, .9, .2, .3, 0, -x * .6); P('s', 0xffffff, x * 1.1, .08, -.1, .3, .24, .34); } },
      tdesert: (P, c) => { P('b', c, 0, .5, 0, .6, .8, .05); for (const y of [.1, .9]) { P('y', 0xc89a5a, 0, y, 0, .16, .8, .16, 0, 0, 1.57); for (const s of [-1, 1]) P('s', 0x8a5a2a, s * .43, y, 0, .16); } for (let i = 0; i < 4; i++) P('b', 0x7a5a3a, (i & 1) * .06 - .03, .3 + i * .13, .035, .36, .04, .01); },
      tcandy: (P, c) => { P('d', c, 0, .62, 0, .7, .56, .5); for (const s of [-1, 1]) P('c', c, s * .18, .24, 0, .26, .55, .28, 3.14, 0, s * .15); P('d', 0xff8fc8, .1, .78, .16, .34, .28, .26); },
      tjungle: (P, c) => { P('d', c, 0, .92, 0, .3, .22, .16); P('b', c, 0, .5, 0, .3, .66, .06); P('c', c, 0, .1, 0, .42, .3, .08, 3.14, 0.785, 0); for (const y of [.3, .52, .74]) P('b', 0xffd23a, 0, y, .035, .3, .07, .01, 0, 0, .5); },
      tvolcano: (P, c) => { P('d', 0x3a2a2e, 0, .4, 0, .8, .7, .75); ring(6, (a, i) => P('o', c, cos(a) * .36, .3 + (i % 3) * .14, sin(a) * .34, .22, .2, .22, 0, 0, 0, 1)); for (const [x, h] of [[0, .5], [-.14, .34], [.15, .3]]) P('c', 0xffb03a, x, .7 + h / 2, 0, .2, h, .2, 0, 0, 0, 1); },
      tmushroom: (P, c) => { P('h', c, 0, .3, 0, 1.1, 1, 1.1); P('y', 0xffe8d0, 0, .26, 0, 1, .1, 1); ring(5, (a, i) => P('s', 0xffffff, cos(a) * .4, .5 + (i & 1) * .1, sin(a) * .4, .2, .16, .2)); P('s', 0xffffff, 0, .8, 0, .24, .1, .24); },
      tice: (P, c) => { P('t', c, 0, .2, 0, 1, 1, 1.4, 1.57); ring(4, (a, i) => P('o', i & 1 ? 0xe8fcff : c, cos(a) * .42, .5, sin(a) * .42, .22, .75 - (i % 3) * .1, .22, 0, 0, 0, i & 1)); },
      tsakura: (P, c) => { P('b', c, .08, .66, 0, .1, .85, .03, 0, 0, -.12); P('c', 0xf0ffd0, .145, 1.14, 0, .12, .2, .03, 0, 0, -.12); P('y', 0xe86a9a, 0, .22, 0, .26, .06, .26); P('y', 0x4a2a3a, -.02, .06, 0, .1, .3, .1); },
      tcrystal: (P, c) => { for (const s of [-1, 1]) P('d', c, s * .2, .64, 0, .52, .52, .4); P('c', c, 0, .3, 0, .82, .62, .4, 3.14); P('o', 0xffffff, 0, .52, .2, .24, .4, .14, 0, 0, 0, 1); },
      tswamp: (P, c) => { P('y', c, 0, .2, 0, .9, .26, .9); ring(6, (a, i) => { P('c', c, cos(a) * .38, .5, sin(a) * .38, .24, .5, .24); P('s', i & 1 ? 0xffd23a : 0xe8f0d8, cos(a) * .38, .77, sin(a) * .38, .12); }); },
      tcanyon: (P, c) => { P('y', c, 0, .5, 0, .5, .1, .5, 1.57); ring(5, a => { P('c', c, cos(a) * .36, .5 + sin(a) * .36, 0, .3, .42, .1, 0, 0, a - 1.57); P('s', 0xfff0a0, cos(a) * .56, .5 + sin(a) * .56, 0, .12); }, 1.57); P('y', 0xfff0a0, 0, .5, .05, .26, .04, .26, 1.57); },
      tsavanna: (P, c) => { ring(9, (a, i) => blade(P, i & 1 ? c : 0xb8661e, a, .07, .9 - (i % 3) * .1, .13, .3, .1)); P('y', 0xc8343a, 0, .22, 0, .34, .14, .34); },
      tlavender: (P, c) => { P('s', c, 0, .78, 0, .46, .4, .46); P('y', 0x3a2a1a, 0, .62, 0, .42, .08, .42); P('s', 0x3a2a1a, 0, .52, 0, .36, .2, .36); P('c', 0xf0e8d0, 0, .22, 0, .16, .5, .16, 3.14); P('s', 0xb8ff6a, 0, -.04, 0, .1, .14, .1, 0, 0, 0, 1); },
    };
    const geoOf = k => geos[k] || (geos[k] = make(P => { const R = RES[k]; if (R && R.kind === 2) return TRO[k](P, R.c, R.c2); if (R) { const f = R.sh === 'plant' ? FORM[k] : FORM[R.sh]; return f(P, R.c, R.c2, k); } const [a, b] = ORE_C[k]; FORM.ore(P, a, b, k); }));
    const model = k => new THREE.Mesh(geoOf(k), mats.glow);
    // ---- месторождения вокруг игрока ----
    const back = new Map(), meshes = {}, near = [], CAP = 40, dm = new THREE.Object3D(); let bx = 1e9, bz = 1e9, dirty = true, ver = -1, wait = 0, nextT = Infinity, sig = '', hill = 0;
    const blocked = (x, y, z) => { const X = Math.floor(x / env.BS), Y = Math.floor((y + .3) / env.BS), Z = Math.floor(z / env.BS); return env.blk(X, Y, Z) || env.blk(X, Y + 1, Z); };
    function build(p) {
      const W = env.W(), CH = W.CH, cx = Math.floor(p.x / CH), cz = Math.floor(p.z / CH), now = Date.now(), n = {}; bx = p.x; bz = p.z; ver = env.ver(); dirty = false; nextT = Infinity; near.length = 0; hill = now;
      if (!env.me().cave) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const q of W.chunk(cx + i, cz + j).nodes) {
        const t = back.get(q.key) || 0; if (t > now) { nextT = Math.min(nextT, t); continue; } const y = W.height(q.x, q.z); if (y < .3 || blocked(q.x, y, q.z)) continue;
        near.push({ n: q, cx: cx + i, cz: cz + j, y }); const m = meshes[q.k] || mesh(q.k), at = n[q.k] | 0; if (at >= CAP) continue; const s = q.s * (q.kind ? 1.12 : 1);
        dm.position.set(q.x, y - (q.kind ? .06 : .03), q.z); dm.rotation.set(0, q.a, 0); dm.scale.setScalar(s); dm.updateMatrix(); m.setMatrixAt(at, dm.matrix); n[q.k] = at + 1;
      }
      for (const k in meshes) { const m = meshes[k]; m.count = n[k] | 0; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; }
    }
    function mesh(k) { const m = meshes[k] = new THREE.InstancedMesh(geoOf(k), mats.glow, CAP); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.count = 0; scene.add(m); return m; }
    function step(dt) {
      if ((wait -= dt) > 0) return; wait = .4; const me = env.me(); if (!me || !env.W()) return; const p = me.g.position, now = Date.now();
      if (dirty || now > nextT || Math.hypot(p.x - bx, p.z - bz) > 9 || (ver !== env.ver() && now - hill > 1500)) build(p);
      if (env.open()) { const s = JSON.stringify([env.inv(), env.dur(), env.tools(), me.gems, nearForge()]); if (s !== sig) { sig = s; env.redraw(); } }
    }
    const nmOf = k => tr(nameOf(k));
    const landTxt = l => l.map(tr).join(', ');
    const toolN = t => tr(['', 'каменная кирка', 'бронзовая кирка', 'железная кирка', 'золотая кирка', 'стальная кирка', 'титановая кирка', 'звёздная кирка'][t] || '');
    const bestPick = () => env.tools().filter(k => PICK[k]).sort((a, b) => PICK[b][0] - PICK[a][0])[0];
    let loop = 0;
    const gone = q => !near.some(e => e.n.key === q.n.key);
    function dig(q) { // бьём, пока жила не кончится
      clearInterval(loop); const me = env.me(), x = me.g.position.x, z = me.g.position.z, h = me.hand; let c = 0; const T = nodeTier(q.n);
      const hit = () => { const m = env.me(), p = m && m.g.position; if (!m || m.hand !== h || m.sleep || c++ > 24 || gone(q) || Math.hypot(p.x - x, p.z - z) > .7) return clearInterval(loop); xnet('ln', { cx: q.cx, cz: q.cz, i: q.n.i }); env.emote(T ? 61 : 66); };
      hit(); if (T) loop = setInterval(hit, 620);
    }
    function take(q) {
      const T = nodeTier(q.n), me = env.me(); if (!T) return dig(q); const P = PICK[me.hand];
      if (P && P[0] >= T) return dig(q); const b = bestPick(); if (!b || PICK[b][0] < T) { weak(q.n.k, T); return; }
      net({ t: 'equip', k: b }); setTimeout(() => { if (env.me() && env.me().hand === b) dig(q); }, 380);
    }
    const weak = (k, t) => { toast(tr(nameOf(k)) + ': ' + tr('нужна') + ' ' + toolN(t) + ' ' + tr('или лучше')); sfx('no'); };
    // что из этого делают
    function uses(k) { const o = []; for (const r in SMELT) if (SMELT[r][0][k]) o.push(nmOf(r)); for (const r in WEAVE) if (WEAVE[r][0][k]) o.push(nmOf(r)); const arm = env.armUses(k), LO = root.LORE_D; o.push(...arm.slice(0, 2)); if (LO) { for (const q of [LO.POT, LO.RUNE]) for (const r in q) if (q[r][1][k]) o.push(nmOf(r)); if (LO.STEP.some(c => c[k])) o.push(tr('Улучшение вещей')); } for (const [t, c] of Object.entries(env.cost)) if (c[k]) o.push(tr(env.toolName(t))); env.blocks.forEach(b => { if (b.cost && b.cost[k]) o.push(tr(b.name)); }); return [...new Set([...o, ...arm])]; }
    const info = k => { const w = where(k), u = uses(k), R = RES[k]; toast(nmOf(k) + ' — ' + (R && R.kind === 2 ? tr('трофей хранителя') + ': ' + landTxt(w) : WEAVE[k] ? tr('делают на ткацком станке') : SMELT[k] ? tr('плавят в кузнице') : w.length ? tr('ищи тут') + ': ' + landTxt(w) : tr('добывают повсюду')) + (u.length ? '. ' + tr('Идёт на') + ': ' + u.slice(0, 5).join(', ') : '')); };
    const known = new Set(JSON.parse(localStorage.getItem('isle-lres') || '[]'));
    function found(k) { if (known.has(k) || !RES[k]) return; known.add(k); try { localStorage.setItem('isle-lres', JSON.stringify([...known])); } catch (e) {} const u = uses(k); banner(RES[k].ic + ' ' + nmOf(k), u.length ? tr('Новый ресурс! Идёт на') + ': ' + u.slice(0, 3).join(', ') : tr('Новый ресурс!')); }
    const at = key => near.find(e => e.n.key === key), hex = c => '#' + c.toString(16).padStart(6, '0'), colOf = k => (RES[k] ? [RES[k].c, RES[k].c2] : ORE_C[k]).map(hex);
    function msg(m) {
      if (m.k === 'lnd') { back.clear(); for (const [k, s] of m.n) back.set(k, Date.now() + s * 1000); dirty = true; return true; }
      if (m.k === 'lhit') { const q = at(m.n); if (q) { burst(q.n.x, q.y + .6, q.n.z, { kind: 'g', ch: '•', colors: colOf(q.n.k), n: 7, sp: 2.4, up: 2.6, g: 9, life: .6, size: .3 }); sfx('mine', { x: q.n.x, y: q.y, z: q.n.z }); } return true; }
      if (m.k === 'lgot') { const q = at(m.n), me = env.me(); back.set(m.n, Date.now() + m.s * 1000); if (q) { burst(q.n.x, q.y + .7, q.n.z, { kind: 'g', ch: q.n.kind ? '◆' : '•', colors: colOf(m.r), n: 14, sp: 3, up: 4, g: 9, life: .9, size: .4 }); sfx(q.n.kind ? 'ole' : 'pop', { x: q.n.x, y: q.y, z: q.n.z }); } dirty = true; wait = 0;
        if (me && m.by === me.id) { const p = me.g.position; floatAt(p.x, p.y + 2.1, p.z, '+' + m.c + ' ' + nmOf(m.r), colOf(m.r)[0]); found(m.r); } return true; }
      if (m.k === 'llack') { toast(tr('Не хватает') + ': ' + (m.r === 'gems' ? tr('кристаллы') : tr(env.itemName(m.r))) + ' — ' + tr('нужно') + ' ' + m.v + ', ' + tr('есть') + ' ' + m.h + (m.w === 1 ? '. ' + tr(WEAVE[m.r] ? 'Делают на ткацком станке' : 'Плавят в кузнице') : m.w && m.w.length ? '. ' + tr(RES[m.r] && RES[m.r].kind === 2 ? 'Даёт хранитель края' : 'Ищи тут') + ': ' + landTxt(m.w) : '')); return true; }
      if (m.k === 'lweak') { weak(m.r, m.v); return true; }
      if (m.k === 'lnof') { toast(tr('Металл куют в кузнице. Она есть в каждом городе, или поставь свою: B → «Машины и дороги»')); return true; }
      if (m.k === 'ltro') { setTimeout(() => toast(RES[m.r].ic + ' ' + nmOf(m.r) + (m.n > 1 ? ' ×' + m.n : '') + '. ' + tr('Трофей хранителя! Пригодится для звёздных вещей')), 6000); known.add(m.r); return true; }
      if (m.k === 'lbuy' || m.k === 'lsm') { const p = env.me().g.position; floatAt(p.x, p.y + 2.1, p.z, '+' + m.n + ' ' + tr(env.itemName(m.r)), '#ffd166'); sfx(m.k === 'lsm' ? 'craft' : 'coin'); found(m.r); return true; }
      if (m.k === 'lfix') { toast(tr(env.toolName(m.r)) + ': ' + tr('как новая')); sfx('craft'); return true; }
      return false;
    }
    const cands = (L, p) => { for (const q of near) { const d = Math.hypot(q.n.x - p.x, q.n.z - p.z); if (d < 2.5 && Math.abs(q.y - p.y) < 2) L.push({ k: 'node', o: { key: q.n.key, q }, d: d - 1.3 }); } };
    // клик киркой прямо по жиле
    const _v = new THREE.Vector3(), click = ray => { const p = env.me().g.position; for (const q of near) if (q.n.kind && Math.hypot(q.n.x - p.x, q.n.z - p.z) < 2.9 && Math.abs(q.y - p.y) < 2.2 && ray.distanceToPoint(_v.set(q.n.x, q.y + .4, q.n.z)) < .75) { take(q); return true; } return false; };
    const title = o => { const n = o.q.n, T = nodeTier(n); return nmOf(n.k) + (T ? ' (' + toolN(T) + ')' : ''); };
    // ---- прилавок с привозным товаром ----
    const stall = A => { const t = env.town(); if (!t) return []; return imports(t.id, Math.floor(env.now() / 3600000), env.rng).map(([k, n, c]) => A(tr('Привозное') + ': ' + tr(env.itemName(k)) + ' ×' + n + ' — ' + c + ' ✦', () => xnet('lb', { k }), env.itemIc(k))); };
    // ---- окно кузницы ----
    let tab = 'melt'; const TABS = [['melt', 'Плавка'], ['make', 'Ковка'], ['fix', 'Починка'], ['land', 'Где что найти'], ['arm', 'Доспехи']];
    const nearForge = () => { const p = env.me().g.position, f = env.W().facilityAt(p.x, p.y, p.z); return f && f.k === 'forge' || env.blockNear(FORGE, 4); };
    const have = r => r === 'gems' ? env.me().gems : env.inv()[r] | 0;
    const costEl = c => { const d = E('div', 'lcost'); for (const [r, v] of Object.entries(c)) { const s = E('button', have(r) >= v ? 'ok' : 'no', (r === 'gems' ? '✦' : env.itemIc(r)) + ' ' + have(r) + '/' + v, () => r === 'gems' ? 0 : info(r)); s.title = r === 'gems' ? '' : tr(env.itemName(r)); s.setAttribute('aria-label', (r === 'gems' ? tr('кристаллы') : tr(env.itemName(r))) + ' ' + have(r) + ' / ' + v); d.append(s); } return d; };
    const enough = c => Object.entries(c).every(([r, v]) => have(r) >= v);
    function draw(box) {
      const T = E('div', 'ltabs'), F = nearForge(), lvl = env.lvl(); for (const [k, n] of TABS) { const b = E('button', '', n, () => { if (k === 'arm') return env.armor(); tab = k; env.redraw(); }); b.setAttribute('aria-pressed', tab === k); T.append(b); } box.append(T);
      if (!F && tab !== 'land') box.append(E('p', 'xhint', 'Ты не у кузницы. Кузница есть в каждом городе, а свою можно поставить: B → «Машины и дороги»'));
      const pic = (r, key) => { env.icon(r.children[0], key); return r; }, row = (ic, n, d, c, btn, on, fn, key) => { const b = btn ? E('button', on && F ? 'primary' : 'ghost', btn, fn) : null; if (b && !F && btn !== 'Взять') b.disabled = true; const r = xRow(ic, n, d, b); if (c) r.children[1].append(costEl(c)); if (key) pic(r, key); box.append(r); return r; };
      if (tab === 'melt') for (const k in SMELT) { const [c, n] = SMELT[k], five = Object.fromEntries(Object.entries(c).map(([r, v]) => [r, v * 5])); const r = row(RES[k].ic, nmOf(k) + ' ×' + n, tr({ bronze: 'Первый сплав: бронзовая кирка берёт железо', steel: 'Крепче железа. Нужна сера с вулканов', star: 'Лучший металл мира. Собирается из четырёх краёв' }[k]) + ' · ' + tr('у тебя') + ' ' + have(k), c, 'Выплавить', enough(c), () => xnet('ls', { k, n: 1 }), 'res:' + k); if (F && enough(five)) r.append(E('button', 'ghost', '×5', () => xnet('ls', { k, n: 5 }))); }
      if (tab === 'make') for (const [h, l] of [['Кирки', Object.keys(PICK)], ['Топоры', ['axe', 'iaxe', 'braxe', 'staxe', 'taxe', 'xaxe'].sort((a, b) => env.tlv(a) - env.tlv(b))], ['Оружие', ['brsword', 'isword', 'dagg', 'baxe', 'hammer', 'gsword', 'fsword', 'stsword', 'dsword', 'tisword', 'xsword']]]) {
        box.append(E('h3', 'xgr', h)); for (const k of l) { const t = env.toolRow(k), own = env.tools().includes(k), lk = lvl < env.tlv(k) && !own, c = env.cost[k]; row(t[2], tr(t[1]) + (PICK[k] ? ' · ' + PICK[k][1] + ' ' + tr('м') : ''), lk ? '🔒 ' + tr('с уровня') + ' ' + env.tlv(k) : tr(t[3]), own ? null : c, own ? 'Взять' : lk ? '' : METAL.has(k) ? 'Выковать' : 'Сделать', own || enough(c), () => net(own ? { t: 'equip', k } : { t: 'craft', k }), 'tool:' + k).classList.toggle('done', own); } }
      if (tab === 'fix') { let n = 0; for (const k of env.tools()) { const mx = env.durMax[k], c = env.cost[k]; if (!mx || !c) continue; const d = env.dur()[k] ?? mx, f = 1 - d / mx; if (f < .02) continue; n++; const q = repairCost(c, f * env.fixMul()), t = env.toolRow(k); row(t[2], tr(t[1]), tr('Прочность') + ' ' + Math.round(d / mx * 100) + '%', q, 'Починить', enough(q), () => xnet('lr', { k }), 'tool:' + k); } if (!n) box.append(E('p', 'xhint', 'Все вещи целые. Чинить дешевле, чем делать заново: платишь половину материалов за изношенную часть')); }
      if (tab === 'land') { const p = env.me().g.position, here = env.W().biomeAt(p.x, p.z), ord = LAND_N.map((_, i) => i).sort((a, b) => (b === here) - (a === here));
        for (const b of ord) { const [a, r, t] = SPEC[b], ores = Object.keys(ORE[b]), L = [a[0], r[0], ...ores, ...(OIL.has(b) ? ['oil'] : []), ...(RUBBER.has(b) ? ['rubber'] : []), t[0]]; const q = xRow(a[2], tr(LAND_N[b]) + (b === here ? ' · ' + tr('ты здесь') : ''), tr('Редкость') + ': ' + nmOf(r[0]) + ' — ' + toolN(r[6]), null), d = E('div', 'lcost'); for (const k of L) d.append(E('button', have(k) ? 'ok' : '', env.itemIc(k) + ' ' + tr(env.itemName(k)) + (have(k) ? ' ' + have(k) : ''), () => info(k))); q.children[1].append(d); q.classList.toggle('done', b === here); pic(q, 'res:' + a[0]); box.append(q); } }
    }
    return { step, msg, cands, found, costEl, blockNear: env.blockNear, click, take: o => take(o.q), title, stall, draw, info, model, geoOf, near, set tab(v) { tab = v; }, reset() { dirty = true; back.clear(); near.length = 0; } };
  }
  const D = { BTEX, BLOCK_COL, isBlock, paint, LAND_N, LAND_K, SPEC, RES, TROPHY, ORE, OIL, RUBBER, ORE_C, ORE_T, PICK, PICK_N, AXE, TOOL, EXTRA, METAL, SMELT, WEAVE, FORGE, LOOM, BLK, FORGE_PARTS, LOOM_PARTS, SCALE, repairCost, where, imports, nodesOf, nodeTier, nodeHp, nodeBack, nameOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else { root.LANDS_D = D; root.Lands = Lands; }
})(typeof self === 'undefined' ? globalThis : self);
