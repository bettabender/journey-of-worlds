// Journey of Worlds — сервер: бесконечные миры, мяч, зомби, коровы и быки, погода, стройка, еда, роли, скины
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');
const { LD, ACH, VEH, PARTS, TUNE, tuneCost, priceUp, costUp, ACC, outfit, extraSkins, instruments, songs, makeWorld, rng, mobBody, mobHits, seatHeight, collide, BS, BLOCKS, EL, STAIRS, blockBox, BIOMES } = require('./public/shared.js');

const PORT = process.env.PORT || 3000;
const TICK = 1 / 20;
const SUB = 4;
const MAX_WORLDS = 40;
const EMPTY_TTL = 5 * 60 * 1000;
const LIMIT = 5e4; // 50 км от центра: дальше картинке не хватает точности. То же число — WORLD_R в shared.js, в клетках стройки — 40000
const BALL_R = 0.6;
const SAFE = 26;              // у костра зомби не ходят
const validSeed = s => Number.isInteger(s) && s > 0 && s < 2147483647;

// ---------- хранилище (профили игроков и постройки) ----------
const DATA = path.join(__dirname, 'data');
fs.mkdirSync(DATA, { recursive: true });
const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); } catch { return d; } };
const writeJSON = (f, v) => { const p = path.join(DATA, f); fs.writeFile(p + '.tmp', JSON.stringify(v), e => { if (!e) fs.rename(p + '.tmp', p, () => {}); }); };
const MAIN_SEED = +process.env.WORLD_SEED || readJSON('main.json', {}).seed || 1 + Math.floor(Math.random() * 1e9);
writeJSON('main.json', { seed: MAIN_SEED });

const ITEMS = ['wood', 'stone', 'dirt', 'apple', 'candy', 'coconut', 'milk', 'fish', 'grilled', 'pie', 'carrot', 'wheat', 'pumpkin', 'egg', 'wool', 'seeds', 'bread', 'soup', 'cake', 'kebab', 'ppie', 'banana', 'honey', 'mushroom', 'berry', 'icecream', 'hcake', 'salad', 'msoup', 'butterfly', 'coal', 'iron', 'gold', 'clay', 'diamond', 'fossil', 'arrow', 'beef', 'pork', 'mutton', 'chicken', 'venison', 'rabbit', 'bearm', 'game', 'hide', 'steak', 'cpork', 'cmutton', 'cchicken', 'cvenison', 'crabbit', 'cbear', 'cgame', 'stew', 'skewer', 'snow', 'sapling', 'sand', 'blueberry', 'currant', 'jam', 'pancake', 'porridge', 'juice', 'bpie', 'cookie', 'smoothie', 'grass', 'rubber', 'copper', 'oil', 'wheel', 'engine', 'fuel'];
ITEMS.push(...Object.keys(LD.RES)); // ресурсы краёв, металлы и трофеи
const RECIPES = { icecream: [{ milk: 1, berry: 2 }, 'мороженое'], hcake: [{ honey: 1, wheat: 1, egg: 1 }, 'медовик'], salad: [{ banana: 1, apple: 1, berry: 1 }, 'фруктовый салат'], msoup: [{ mushroom: 2, milk: 1 }, 'грибной суп'], bread: [{ wheat: 2 }, 'хлеб'], soup: [{ carrot: 1, milk: 1 }, 'суп'], cake: [{ wheat: 1, milk: 1, egg: 1 }, 'торт'], kebab: [{ fish: 1, carrot: 1 }, 'шашлык'], ppie: [{ pumpkin: 1, egg: 1 }, 'тыквенный пирог'], stew: [{ beef: 1, carrot: 1, pumpkin: 1 }, 'рагу'], skewer: [{ mutton: 1, carrot: 1 }, 'шашлык из баранины'], jam: [{ berry: 2, honey: 1 }, 'варенье'], pancake: [{ wheat: 1, milk: 1, egg: 1 }, 'блины'], porridge: [{ wheat: 2, milk: 1 }, 'каша'], juice: [{ apple: 2 }, 'яблочный сок'], bpie: [{ blueberry: 2, wheat: 1, egg: 1 }, 'черничный пирог'], cookie: [{ wheat: 1, candy: 1 }, 'печенье'], smoothie: [{ banana: 1, currant: 2, milk: 1 }, 'смузи'] };
const BUFFS = { icecream: ['speed', 60], hcake: ['strong', 90], salad: ['jump', 60], msoup: ['glow', 120], soup: ['speed', 90], cake: ['jump', 90], ppie: ['glow', 180], kebab: ['strong', 60], stew: ['strong', 120], skewer: ['strong', 90], cbear: ['strong', 60], cvenison: ['speed', 60], bpie: ['glow', 150], pancake: ['jump', 90], juice: ['speed', 60], smoothie: ['speed', 120], porridge: ['strong', 60] };
const lvlOf = xp => 1 + Math.floor(Math.sqrt((xp | 0) / 25));
const DAY_LEN = 600;                 // сутки — 10 минут
const isNightPh = ph => ph > .58 && ph < .97;
// карманы: инструменты и штуки
const TOOLS = {
  ...instruments,
  shovel: { n: 'Лопата', cost: { wood: 2, stone: 1 } }, pickaxe: { n: 'Кирка', cost: { wood: 2, stone: 2 } }, axe: { n: 'Топор', cost: { wood: 2, stone: 1 } },
  rod: { n: 'Удочка', cost: { wood: 2 } }, lamp: { n: 'Фонарик', cost: { stone: 1, gems: 1 } }, umbrella: { n: 'Зонт', cost: { wood: 2 } },
  guitar: { n: 'Гитара', cost: { wood: 3 } }, skate: { n: 'Скейт', cost: { wood: 3 } }, balloon: { n: 'Шарик', cost: { candy: 1 } },
  hoe: { n: 'Мотыга', cost: { wood: 2, stone: 1 } }, boat: { n: 'Лодка', cost: { wood: 5 } }, sled: { n: 'Санки', cost: { wood: 3 } }, hotair: { n: 'Воздушный шар', cost: { wool: 4, wood: 2 } },
  net: { n: 'Сачок', cost: { wood: 2, wool: 1 } }, kite: { n: 'Воздушный змей', cost: { wood: 2, wool: 2 } }, drum: { n: 'Барабан', cost: { wood: 2, wool: 1 } },
  camera: { n: 'Фотоаппарат', cost: { stone: 1, gems: 2 } }, magnet: { n: 'Магнит', cost: { stone: 3, gems: 1 } }, pogo: { n: 'Пого-палка', cost: { wood: 2, stone: 1 } },
  // инструменты получше
  ipick: { n: 'Железная кирка', cost: { wood: 2, iron: 3 } }, gpick: { n: 'Золотая кирка', cost: { iron: 2, gold: 3, gems: 3 } }, iaxe: { n: 'Железный топор', cost: { wood: 2, iron: 2 } },
  bucket: { n: 'Ведро', cost: { wood: 3, stone: 1 } }, ibucket: { n: 'Железное ведро', cost: { iron: 3 } },
  // оружие: чем сильнее, тем сложнее сделать
  wsword: { n: 'Деревянный меч', cost: { wood: 4 } }, club: { n: 'Дубина', cost: { wood: 6 } }, sling: { n: 'Рогатка', cost: { wood: 2, wool: 1 } },
  ssword: { n: 'Каменный меч', cost: { wood: 2, stone: 4 } }, spear: { n: 'Копьё', cost: { wood: 3, stone: 2, wool: 1 } }, bow: { n: 'Лук', cost: { wood: 4, wool: 2 } },
  shield: { n: 'Щит', cost: { wood: 4, iron: 2 } }, isword: { n: 'Железный меч', cost: { wood: 2, iron: 4, coal: 1 } }, crossbow: { n: 'Арбалет', cost: { wood: 4, iron: 3, wool: 2, coal: 1 } },
  hammer: { n: 'Боевой молот', cost: { wood: 3, stone: 6, iron: 4 } }, gsword: { n: 'Золотой меч', cost: { iron: 2, gold: 4, gems: 4 } }, dsword: { n: 'Алмазный меч', cost: { diamond: 3, iron: 3, gold: 1 } }, knife: { n: 'Охотничий нож', cost: { wood: 1, iron: 1 } }, dagg: { n: 'Парные кинжалы', cost: { iron: 3, wood: 2 } }, baxe: { n: 'Двуручная секира', cost: { iron: 6, wood: 4 } }, fsword: { n: 'Огненный меч', cost: { iron: 4, coal: 5, gold: 2, gems: 3 } }, salmon: { n: 'Боевой лосось', cost: { fish: 5 } }, slipper: { n: 'Тапок-бумеранг', cost: { rubber: 2, wool: 2 } }, iwand: { n: 'Ледяной посох', cost: { wood: 3, iron: 2, gems: 5 } }, lwand: { n: 'Посох молний', cost: { copper: 6, iron: 3, gems: 8 } }, fwork: { n: 'Фейерверкомёт', cost: { iron: 4, copper: 3, coal: 4 } },
  torch: { n: 'Факел', cost: { wood: 1, coal: 1 } }, flute: { n: 'Дудочка', cost: { wood: 1 } }, compass: { n: 'Компас', cost: { iron: 1, stone: 1 } },
  binoc: { n: 'Бинокль', cost: { iron: 2, gems: 1 } }, parachute: { n: 'Парашют', cost: { wool: 4, wood: 1 } },
};
// с какого уровня можно сделать
const TLV = { skate: 2, boat: 2, sled: 2, net: 2, kite: 2, drum: 2, sling: 2, bucket: 2, knife: 2, compass: 2, lamp: 3, camera: 3, pogo: 3, club: 3, ssword: 3, spear: 3, binoc: 3,
  bow: 4, iaxe: 4, ipick: 4, shield: 4, magnet: 4, parachute: 4, hotair: 5, ibucket: 5, isword: 5, crossbow: 6, hammer: 6, gpick: 7, gsword: 7, dsword: 9, salmon: 2, slipper: 3, dagg: 4, baxe: 5, iwand: 5, fwork: 6, fsword: 7, lwand: 8 };
for (const [k, T] of Object.entries(LD.TOOL)) { TOOLS[k] = { n: T[0], cost: T[3] }; TLV[k] = T[4]; }
const PLD = require('./public/places.js'); for (const [k, T] of Object.entries(PLD.GEAR)) { TOOLS[k] = { n: T[0], cost: { ...T[3] } }; TLV[k] = T[4]; }
for (const [k, c] of Object.entries(LD.EXTRA)) Object.assign(TOOLS[k].cost, c);
for (const [k, v] of Object.entries(TLV)) if (TOOLS[k]) TOOLS[k].lv = v;
for (const [k, v] of Object.entries(TOOLS)) if (!instruments[k]) v.cost = costUp(v.cost);
// прочность: сколько раз можно использовать, потом ломается (если есть запасной — берётся он)
const DUR = { shovel: 60, pickaxe: 60, axe: 60, hoe: 50, rod: 40, ipick: 160, iaxe: 160, gpick: 300, bucket: 40, ibucket: 120, wsword: 40, club: 50, sling: 60, ssword: 80, spear: 80, bow: 80, shield: 60,
  isword: 160, crossbow: 140, hammer: 140, gsword: 220, dsword: 500, knife: 120, torch: 90, net: 50, dagg: 260, baxe: 140, fsword: 220, salmon: 70, slipper: 120, iwand: 160, lwand: 160, fwork: 110 };
// урон, дальность, перезарядка (мс), отброс; молот бьёт всех перед собой
const WEAPON = { '': [7, 2.8, 450, 1], knife: [12, 2.6, 300, .6], wsword: [16, 3, 420, 1.1], club: [20, 2.8, 620, 2.4], ssword: [21, 3, 430, 1.2], spear: [20, 4.2, 520, 1.2], isword: [28, 3.1, 400, 1.4], hammer: [42, 3.1, 950, 3.2], gsword: [35, 3.2, 320, 1.4], dsword: [50, 3.4, 380, 1.8], dagg: [14, 2.6, 190, .3], baxe: [38, 3.4, 820, 2], fsword: [33, 3.2, 380, 1.3], salmon: [12, 3, 420, 4] }; // кулак слабый, оружие решает
const RANGED = { bow: { ammo: 'arrow', sp: 30, dmg: 22, cd: 700 }, crossbow: { ammo: 'arrow', sp: 40, dmg: 34, cd: 1100 }, sling: { ammo: 'stone', sp: 22, dmg: 10, cd: 450 }, slipper: { k: 'slip', sp: 19, dmg: 17, cd: 1150 }, iwand: { k: 'ice', sp: 24, dmg: 15, cd: 850 }, lwand: { k: 'zap', sp: 46, dmg: 26, cd: 1300 }, fwork: { k: 'rocket', ammo: 'coal', sp: 24, dmg: 30, cd: 1250 } };
// мастерская: переработка ресурсов
// кристаллы: сила удара кирок и прочность (на земле и в пещере)
for (const [k, T] of Object.entries(LD.TOOL)) { DUR[k] = T[5]; if (T[6]) WEAPON[k] = T[6]; }
const isAxe = k => Object.hasOwn(LD.AXE, k), PICK_POW = Object.fromEntries(Object.entries(LD.PICK).map(([k, v]) => [k, v[4]])), GEM_HP = 10, VEIN_HP = 12;
const WORKS = { hide: [{ hide: 2 }, 'gems', 3, '3 кристалла'], arrow: [{ wood: 1, stone: 1 }, 'arrow', 4, 'стрелы ×4'], gold: [{ gold: 1 }, 'gems', 3, '3 кристалла'], diamond: [{ diamond: 1 }, 'gems', 15, '15 кристаллов'], fossil: [{ fossil: 1 }, 'gems', 4, '4 кристалла (музею)'], coal: [{ coal: 2, wood: 1 }, 'candy', 1, 'конфету (жжёный сахар)'] };
const PROPS = 8;
// существа: 0 корова, 1 бык, 2 телёнок, 3 зомби, 4 овца, 5 курица, 6 свинья, 7 лошадь, 8 призрак, 9 скелет, 10 великан, 11 житель
const HOST = new Set([3, 8, 9, 10, 32, 33, 34]), BOSS = new Set([10, 32, 33, 34]); // 32 — снежный великан, 33 — кракен, 34 — пиратский корабль
// снаряд попадает в крупного врага по его размеру: [радиус, высота]
const BIG = { 10: [1.3, 4.6], 32: [1.4, 4.6], 33: [3, 5], 34: [3.2, 6] };
// 12 лиса, 13 заяц, 14 олень, 15 медведь, 16 пингвин, 17 лягушка, 18 верблюд, 19 обезьяна, 20 утка, 21 кот
const VOICE = { 0: 'Муу!', 1: 'Мууу!', 2: 'Мее!', 4: 'Бее!', 5: 'Ко-ко!', 6: 'Хрю!', 7: 'Иго-го!', 12: 'Тяв!', 13: '*шмыг-шмыг*', 14: 'Фрр!', 15: 'Ррр…', 16: 'Квуак!', 17: 'Ква-ква!', 18: 'Пфф…', 19: 'У-у-а-а!', 20: 'Кря-кря!', 21: 'Мяу!', 22: 'Гав!' };
const voice = k => VOICE[k] || '♥';
const MAXHP = { 3: 85, 8: 50, 9: 65, 10: 1000, 32: 700 }; // мобы крепче: даже хороший меч — 2–3 удара
// охота: здоровье диких зверей и что с них добыть
const AHP = { 0: 30, 1: 45, 2: 14, 4: 24, 5: 8, 6: 26, 12: 16, 13: 8, 14: 30, 15: 90, 18: 40, 20: 8, 23: 3 };
const MEAT = { 0: ['beef', 2], 1: ['beef', 3], 2: ['beef', 1], 4: ['mutton', 2], 5: ['chicken', 1], 20: ['chicken', 1], 23: ['game', 1], 6: ['pork', 2], 14: ['venison', 3], 13: ['rabbit', 1], 15: ['bearm', 4], 18: ['beef', 3], 12: ['hide', 1] };
const HIDE = { 0: 1, 1: 1, 14: 1, 15: 2, 18: 1 };
const COOKED = { beef: 'steak', pork: 'cpork', mutton: 'cmutton', chicken: 'cchicken', venison: 'cvenison', rabbit: 'crabbit', bearm: 'cbear', game: 'cgame' };
const RAW = new Set(Object.keys(COOKED));
const PDMG = { 22: 14, 15: 24, 12: 9, 1: 20, 7: 10, 21: 7, 0: 8, 6: 8, 14: 12 }; // укус питомца-защитника
const ROT = new Set([12, 14, 15, 16, 17, 21, 23, 26, 27, 36, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 55, 56, 58, 59, 60, 66, 70, 74, 77, 78, 79, 80, 81, 87, 88, 91, 93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 104, 122, 123, 124]); // блоки, которые ставятся по направлению взгляда
const RIDE = new Set([0, 1, 6, 7, 14, 15, 18, 24, 25, 26, 27, 28, 29, 30, 31, 35, 36, 37, 38, 39, 41]);
const isVeh = k => !!VEH[k];
const TRD = require('./public/trade.js'), CARGO_RES = TRD.HAUL;
const VNAMES = ['Фрося', 'Гоша', 'Луша', 'Митя', 'Зина', 'Кузя', 'Тоня', 'Савва', 'Нюра', 'Федя'];
const PLOT = 9, PLOT_MIN = 4, PLOT_MAX = 24, PLOT_N = 10; // радиус участка по умолчанию, пределы, сколько замков на игрока
const plotS = b => (b.s || (b.s = { r: PLOT, b: 1, d: 0 })); // b — кто строит: 0 только я, 1 я и друзья, 2 все; d — двери: 0 как стройка, 1 открыты всем
// сколько кристаллов в час можно получить за обычные занятия: [предел, «за что», считать случаи]
const GCAP = { cargo: [12, 'за перевозку груза', 0], fish: [1, 'за рыбалку', 1], trade: [5, 'за торговлю', 0], quest: [12, 'за поручения жителей', 0], dig: [5, 'за раскопки', 0], ore: [10, 'в шахтах', 0], mob: [8, 'за врагов', 0], pet: [3, 'за уход за животными', 0], frog: [3, 'от лягушек', 0], job: [6, 'за работу', 0], cop: [10, 'за аресты', 0],
  toro: [6, 'за корриду и родео', 0], small: [4, 'за мелкие находки', 0], chest: [8, 'из сундуков', 0], cure: [6, 'за лечение зомби', 0], party: [4, 'за танцы и фото', 0], look: [10, 'за открытия', 0], craft: [21, 'в мастерской', 0], hide: [12, 'за прятки', 0], mini: [24, 'за мини-игры', 0] };
const QUESTS = [['milk', 3, 4], ['egg', 3, 4], ['wool', 3, 4], ['honey', 1, 3], ['carrot', 3, 4], ['wheat', 4, 4], ['bread', 1, 4], ['apple', 4, 3], ['pumpkin', 1, 4], ['stone', 6, 3], ['wood', 6, 3]];                    // во что превращаются в прятках
const DANCES = new Set([2, 32, 33, 41, 42, 43, 44, 45, 56]); // эмоции-танцы
const FOOD = { apple: 15, candy: 10, coconut: 20, milk: 20, fish: 8, grilled: 35, pie: 60, carrot: 10, pumpkin: 15, egg: 8, bread: 40, soup: 45, cake: 70, kebab: 50, ppie: 60, banana: 20, honey: 25, mushroom: 12, berry: 8, icecream: 40, hcake: 70, salad: 55, msoup: 50, beef: 5, pork: 5, mutton: 5, chicken: 4, venison: 6, rabbit: 4, bearm: 6, game: 3, steak: 45, cpork: 42, cmutton: 40, cchicken: 30, cvenison: 50, crabbit: 30, cbear: 60, cgame: 22, stew: 75, skewer: 55, blueberry: 8, currant: 8, jam: 40, pancake: 50, porridge: 45, juice: 30, bpie: 65, cookie: 25, smoothie: 50 };
const ITEM_NAMES = { rubber: 'резина', copper: 'медь', oil: 'нефть', wheel: 'колёса', engine: 'мотор', fuel: 'канистра бензина', grass: 'трава', sand: 'песок', blueberry: 'черника', currant: 'смородина', jam: 'варенье', pancake: 'блины', porridge: 'каша', juice: 'яблочный сок', bpie: 'черничный пирог', cookie: 'печенье', smoothie: 'смузи', beef: 'говядина', pork: 'свинина', mutton: 'баранина', chicken: 'курятина', venison: 'оленина', rabbit: 'крольчатина', bearm: 'медвежатина', game: 'дичь', hide: 'шкура', steak: 'стейк', cpork: 'жареная свинина', cmutton: 'жареная баранина', cchicken: 'жареная курица', cvenison: 'жаркое из оленины', crabbit: 'тушёный кролик', cbear: 'медвежий окорок', cgame: 'жареная дичь', stew: 'рагу', skewer: 'шашлык из баранины', snow: 'снежки', sapling: 'саженец', diamond: 'алмаз', fossil: 'окаменелость', arrow: 'стрелы', coal: 'уголь', iron: 'железо', gold: 'золото', clay: 'глина', carrot: 'морковь', wheat: 'пшеница', pumpkin: 'тыква', egg: 'яйцо', wool: 'шерсть', seeds: 'семена', bread: 'хлеб', soup: 'суп', cake: 'торт', kebab: 'шашлык', ppie: 'тыквенный пирог', dirt: 'земля', gems: 'кристаллы', wood: 'дерево', stone: 'камень', apple: 'яблоко', candy: 'конфета', coconut: 'кокос', milk: 'молоко', fish: 'рыба', grilled: 'жареная рыба', pie: 'пирог', banana: 'банан', honey: 'мёд', mushroom: 'гриб', berry: 'ягоды', icecream: 'мороженое', hcake: 'медовик', salad: 'салат', msoup: 'грибной суп', butterfly: 'бабочка' };
for (const [k, v] of Object.entries(LD.RES)) ITEM_NAMES[k] = v.n.toLowerCase();
const SKIN_PRICE = [0, 15, 20, 20, 70, 12, 25, 150, 220, 18, 90, 10, 22, 18, 50, 70, 100, 16, 80, 14, 20, 60, 45, 55, 90, 40, 35, 85, 180, 250, 65, 30, 160, 300, 45, 40, 60, 30].map(priceUp).concat(extraSkins.map(v => v.p));
const ROLE_NAMES = ['мирный житель', 'полицейский', 'вор', 'охотник на зомби', 'фермер', 'врач', 'строитель', 'повар', 'зомби', 'рыбак', 'шахтёр', 'музыкант', 'ковбой', 'садовник', 'почтальон', 'пожарный', 'пират', 'ветеринар', 'рыцарь', 'мэр', 'исследователь'];
const ROLE_LVL = [1, 2, 2, 3, 1, 3, 2, 1, 5, 1, 3, 2, 4, 2, 2, 4, 3, 3, 6, 8, 5];
const PREY = { 12: [5, 13, 20], 21: [20, 13], 22: [21, 12], 15: [19] };
const PETL = { 0: 'Хорошая коровка!', 2: 'Ой, малыш!', 4: 'Какая пушистая овечка!', 5: 'Цып-цып-цып!', 6: 'Хрюша моя!', 7: 'Красавец конь!', 12: 'Ой, лисичка!', 13: 'Зайка!', 14: 'Какие рога!', 16: 'Пингвинчик!', 17: 'Ква? Ква!', 18: 'Горбатый друг!', 19: 'Ах ты проказник!', 20: 'Утя-утя!', 21: 'Кис-кис-кис!', 22: 'Хороший пёс!' };
const TALK = [['Привет, соседка!', 'И тебе привет!'], ['Видел зомби ночью?', 'Да, страшно было!'], ['Хороший урожай в этом году', 'Пшеница — загляденье!'], ['Пойдём на рынок?', 'Давай после обеда'], ['Слышал про золотую жилу в горах?', 'Говорят, там полно кристаллов'], ['Какая погода!', 'Лишь бы не буря'], ['Мой пёс опять гонял кота', 'Зато кот гоняет уток!'], ['Стражник сегодня молодец', 'Да, всех зомби прогнал!']];
TALK.push(...[["Опять мои куры несутся квадратными яйцами", "Это потому что ты строишь из блоков"], ["Вчера поймал рыбу размером с лодку!", "А лодка какого размера была?", "С рыбу!"], ["Ты почему в шапке в такую жару?", "Это не шапка, это мой кот уснул"], ["Говорят, ночью скелеты играют в футбол", "Да, но у них вечно мяч без головы"], ["Я научил корову танцевать", "И как?", "Теперь она ходит только под музыку"], ["Где ты был всё утро?", "Искал очки", "Они же у тебя на лбу!"], ["Мэр опять обещал новую дорогу", "Он и прошлую обещал ещё в прошлом году"], ["Сосед построил дом из сена", "Смелый!", "Его уже коза наполовину съела"], ["Ты слышал, как поёт новый музыкант?", "Слышал. Коровы перестали давать молоко"], ["Я посадил тыкву, а выросла морковка", "Может, ты перепутал семена?", "Может, это морковка перепутала"], ["Что-то зомби сегодня вежливые", "Ага, один даже сказал «мозги, пожалуйста»"], ["Купил на рынке волшебные бобы", "И что они делают?", "Пока что только смотрят на меня"], ["Хочу стать пиратом", "А плавать умеешь?", "Нет, но громко кричать «Йо-хо-хо» умею"], ["Мой пёс сегодня принёс мне палку", "Молодец!", "Это была нога скелета"], ["Видел радугу после бури?", "Видел! Под ней кто-то кристаллы собирал"], ["Как думаешь, у пингвинов бывают выходные?", "Конечно. Они же всегда в костюмах — на работе"], ["Я вчера заблудился в собственном доме", "Как так?", "Построил второй этаж и забыл лестницу"], ["Пойдём рыбачить?", "Пойдём. Только червяков не бери — они болтливые"], ["У меня пропал пирог с подоконника", "Лиса заходила", "Лиса? С ложкой?"], ["Ты боишься темноты?", "Нет, я боюсь того, что в ней шуршит"], ["Почему у тебя лопата в руках?", "На всякий случай", "На какой?", "На копательный"], ["Говорят, в шахте живёт вагонетка-призрак", "Ерунда. Я в ней вчера уголь нашёл"], ["Мне снилось, что я зомби", "И как?", "Весь сон хотелось кашки"], ["Кузнец опять сделал меч", "Зачем нам столько мечей?", "Масло на хлеб мазать"], ["Знаешь, почему кот сидит на заборе?", "Почему?", "Потому что на крыше уже сидит другой кот"], ["Я придумал, как прогнать зомби", "Как?", "Петь им мои песни"], ["Опять кто-то выкопал яму у колодца", "Это я. Искал клад", "Нашёл?", "Нашёл ещё одну яму"], ["Как поживает твой огород?", "Отлично! Кролики тоже так считают"], ["Почему ты ходишь задом наперёд?", "Чтобы видеть, откуда я пришёл"], ["Сегодня на рынке продавали воздух", "И что, купил?", "Две банки. Свежий!"], ["У тебя курица на голове", "Знаю. Она так лучше видит"], ["Что будешь делать, если придёт буря?", "Спрячусь под кровать", "А если буря тоже спрячется под кровать?"]]);
// Жители говорят с игроком: шутки (вопрос и ответ через паузу), слухи, советы, жалобы
const VCHAT = [["Хочешь загадку? Что можно поймать, но нельзя бросить?", "Простуду! Так что надень шарф"], ["Знаешь, почему зомби медленные?", "Они читают инструкцию к ногам"], ["Что делает скелет, когда ему скучно?", "Перебирает косточки"], ["Почему корова смотрит в небо?", "Ждёт му-у-унопад"], ["Знаешь, какая рыба самая умная?", "Та, что не клюёт на твою удочку"], ["Как называют грустного снеговика?", "Таящий в себе"], ["Почему петух кричит утром?", "Вечером его никто не слушает"], ["Что сказал один кристалл другому?", "«Ты сегодня сияешь!»"], "Говорят, в горах есть пещера, где светятся камни", "Слышал? На болоте видели лягушку в короне", "Кто-то оставил в лесу сундук. Я бы проверил", "Старый рыбак говорит: у моста клюёт лучше всего", "Если увидишь радугу — беги под неё, там кристаллы", "Ночью держись ближе к костру. Зомби огня боятся", "Совет: прежде чем копать вниз, посмотри под ноги", "Ставь замок на дом, а то соседи придут за солью и унесут стены", "Кровать — лучший друг путешественника. Поспи, и появишься дома", "Покорми лошадь морковкой — и она станет твоим другом", "Не трогай пчёл. Даже если они очень вежливые", "Если заблудился — открой карту. Или спроси корову, она всё равно не знает", "Ох, спина болит. Вчера тыкву нёс, а она оказалась камнем", "Мой кот опять съел мою рыбу. И мою кашу. И мои тапки", "Я вчера три часа копал. Оказалось, копал не там", "Хочу на море, а у нас только лужа у колодца", "Курица соседа снова у меня во дворе. Видимо, переезжает", "Устал я. Пойду посижу. Постою. Нет, всё-таки посижу", "Если тебе грустно — погладь овечку. Работает лучше любого супа", "Ты знал, что лисы умеют улыбаться? Я тоже не знал, пока одна не украла мой пирог", "Привет, путник! Ты выглядишь как человек, который любит приключения", "О, новое лицо! Добро пожаловать. Только не наступай на мои грядки", "Ты случайно не видел мои очки? А, они на мне", "Если найдёшь мою шляпу — оставь себе, она всё равно была мала", "Говорят, где-то в мире есть портал в другие миры. А у меня даже калитки нет", "Ты такой сильный! Можешь открыть мне банку с вареньем?", "Я бы пошёл в приключение, но у меня тесто подходит", "Когда вырасту, стану мэром. А пока я просто вырасту"];
const VNIGHT = ["Тсс… Ты слышал? Это либо сова, либо зомби с насморком", "Почему не спишь? Ночью гулять опасно!", "Я не боюсь темноты. Я просто очень быстро хожу домой", "Скелеты опять гремят костями. Хоть бы колыбельную спели", "Держи факел повыше — так зомби видят, что ты не ужин", "Луна сегодня такая большая. Как блин!", "Ночью звёзды видно. А днём — только меня", "Если услышишь «мозгиии» — это не я, я сплю"];
const VGUARD = ["Стою на посту. Зомби не пройдут!", "Всё спокойно, гражданин. Проходи", "Я бы отдохнул, но кто тогда будет стоять с грозным лицом?", "Видишь этот меч? Я им сегодня морковку чистил", "Мой шлем помнит три бури и одного очень злого гуся", "Не беспокойся. Если зомби придут — я громко закричу", "Мэр сказал: охраняй деревню. Я и охраняю. Особенно пекарню"];
const VMUTTER = ["Так, где же я оставил ведро…", "Хлеб, яйца, молоко… что-то ещё забыл", "Ля-ля-ля, тру-ля-ля!", "Надо бы забор покрасить. Завтра. Или послезавтра", "Ох, какая хорошая погода", "Интересно, о чём думают коровы", "Раз-два, раз-два, зарядка!", "Кажется, опять пирог подгорел", "Кто-нибудь видел моего кота?", "Эх, сейчас бы блинчиков", "Буду самым лучшим садовником в мире!", "Апчхи! Кто-то меня вспоминает"];
const pick = a => a[Math.floor(Math.random() * a.length)];
const JOKES = ['Почему зомби не ходят в школу? Боятся мозгового штурма!', 'Что сказал кристалл камню? «Ты слишком серый!»', 'Корова в космосе — это му-у-унолёт!', 'Почему курица перешла дорогу? Чтобы попасть в эту игру!', 'Скелет не пошёл на праздник: у него не было ни одной души!', 'Пингвин говорит: «Мне не холодно, у меня смокинг!»', 'Что робот ест на завтрак? Микросхемную кашу!', 'Как зовут грустную тыкву? Тыква-печалька!'];
const LOVE = { 0: 'wheat', 1: 'wheat', 4: 'wheat', 7: 'carrot', 6: 'carrot', 5: 'seeds', 20: 'seeds', 21: 'fish', 22: 'fish', 13: 'carrot', 14: 'apple', 18: 'wheat', 16: 'fish' };

const profiles = readJSON('profiles.json', {}), accounts = readJSON('accounts.json', {});
let profDirty = false;
function loadProfile(token) {
  const ok = typeof token === 'string' && /^[a-z0-9]{16,40}$/i.test(token);
  let prof = ok ? profiles[token] : null;
  if (!prof) {
    prof = { gems: 0, skins: [0], skin: 0, inv: { wood: 12, stone: 12, apple: 3, seeds: 3 } };
    if (ok) { profiles[token] = prof; profDirty = true; }
  }
  for (const k of ITEMS) prof.inv[k] = prof.inv[k] | 0;
  if (!Array.isArray(prof.tools)) prof.tools = [];
  if (!prof.dur || typeof prof.dur !== 'object') prof.dur = {}; if (!prof.tn || typeof prof.tn !== 'object') prof.tn = {};
  if (!Array.isArray(prof.acc)) prof.acc = [];
  if (!Number.isFinite(prof.xp)) prof.xp = 0;
  prof.worn = outfit(Array.isArray(prof.worn) ? prof.worn : [prof.accOn], prof.acc);
  prof.accOn = prof.worn.at(-1) || 0;
  return prof;
}

// ---------- статика ----------
const FILES = {
  '/': 'public/index.html',
  '/index.html': 'public/index.html',
  '/game.js': 'public/game.js', '/ui.js': 'public/ui.js', '/ui.css': 'public/ui.css', '/sounds.js': 'public/sounds.js', '/sounds.bin': 'public/sounds.bin',
  '/shared.js': 'public/shared.js',
  '/map.js': 'public/map.js',
  '/trees.js': 'public/trees.js',
  '/moves.js': 'public/moves.js',
  '/heroes.js': 'public/heroes.js',
  '/looks.js': 'public/looks.js',
  '/craft.js': 'public/craft.js',
  '/rig.js': 'public/rig.js',
  '/epic.js': 'public/epic.js',
  '/tale.js': 'public/tale.js',
  '/lands.js': 'public/lands.js', '/armor.js': 'public/armor.js', '/skills.js': 'public/skills.js', '/pets.js': 'public/pets.js', '/places.js': 'public/places.js', '/trade.js': 'public/trade.js', '/lore.js': 'public/lore.js',
  '/studio.js': 'public/studio.js',
  '/i18n.js': 'public/i18n.js',
  '/icon.svg': 'public/icon.svg',
  '/logo.svg': 'public/logo.svg',
  '/three.min.js': 'node_modules/three/build/three.min.js',
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.css': 'text/css; charset=utf-8', '.bin': 'application/octet-stream' };
const carAudio = require('./car-audio'), site = require('./site');
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/car-sound/')) return carAudio.serve(req, res);
  if (req.url.split('?')[0] === '/online') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ n: onlineTotal(), worlds: rooms.size })); }
  if (site.serve(req, res)) return;
  const f = FILES[req.url.split('?')[0]];
  if (!f) { res.writeHead(404); return res.end('not found'); }
  fs.readFile(path.join(__dirname, f), (err, data) => {
    if (err) { res.writeHead(500); return res.end(); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)], 'Cache-Control': f.endsWith('.bin') ? 'public, max-age=2592000' : 'no-cache', ...(f.endsWith('.html') ? { Vary: 'Accept-Language' } : {}) });
    res.end(f.endsWith('.html') ? site.home(req, data.toString()) : data);
  });
});

// ---------- утилиты ----------
const num = (v, lo, hi) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : null);
const int = (v, lo, hi) => (Number.isInteger(v) && v >= lo && v <= hi ? v : null);
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
const LOOK = { a: 'а', e: 'е', o: 'о', p: 'р', c: 'с', x: 'х', y: 'у', k: 'к', m: 'м', t: 'т', b: 'б', h: 'н', '0': 'о', '3': 'з', '6': 'б', 'ё': 'е' };
const BAD = /^(за|по|на|вы|у|от|раз|об|до|при|с|из|в|о|про)?(х[уy][йяеюи]|п[иі]зд|[её]б[аеиоуыл]|[её]бн|бля|сук[аи]|муд[аи]|п[иі]д[оа]?р|залуп|дроч|шлюх)|f+u+c+k|sh[i1]t|b[i1]tch/i;
const norm = s => s.toLowerCase().replace(/[a-z0-9ё]/g, ch => LOOK[ch] || ch).replace(/[^а-яa-z]/g, '');
const hasBad = s => s.split(/\s+/).some(w => BAD.test(norm(w)) || BAD.test(w.toLowerCase()));
const censor = s => s.split(/(\s+)/).map(w => (hasBad(w) ? '*'.repeat(Math.min(w.length, 6)) : w)).join('');
const COLORS = ['#ff5d8f', '#ffd166', '#4fc1c6', '#8f7aa8', '#7bd389', '#ff9a5a', '#5b8def', '#ffffff'];
const FLOWER_COLORS = ['#ff5d8f', '#ffd166', '#ffffff', '#b57bff', '#ff9a5a', '#7af0ff'];
const send = (ws, msg) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(msg)); };
const pub = p => ({ sleep: !!p.sleep, id: p.id, name: p.name, color: p.color, hat: p.hat, skin: p.skin, x: p.x, y: p.y, z: p.z, ry: p.ry, role: p.role, wanted: p.wanted, gems: p.gems, cuffedBy: p.cuffedBy, jailed: p.jailUntil > Date.now() ? 1 : 0, riding: p.riding, hand: p.hand || '', acc: p.prof ? p.prof.accOn | 0 : 0, worn: p.prof?.worn || [], clan: p.clan || 0, lvl: p.prof ? lvlOf(p.prof.xp) : 1, ...(p.lh ? { lh: 1 } : {}), ...(p.prof?.sx ? { sx: p.prof.sx } : {}), ...(p.room && p.room.armShown(p) ? { arm: p.room.armShown(p) } : {}), ...lookDefs(p) });
// чужие облики не из набора: рецепт едет вместе с игроком
const lookDefs = p => { const ud = atelier.ud(p); return ud.length ? { ud } : {}; };
const r2 = v => Math.round(v * 100) / 100;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
let nextId = 1;
const STORM = ['', 'ветер', 'буря', 'сильная буря'];
const STORM_NAME = ['гроза', 'листопадная буря', 'снежная буря', 'песчаная буря', 'сахарная метель', 'тропический ливень', 'пепельная буря', 'споровый туман', 'ледяная вьюга', 'лепестковая буря', 'кристальная буря', 'болотный туман', 'пыльная буря', 'сухая гроза', 'ароматный ветер'];

// Катастрофы: счёт в секундах игры с людьми в мире
const QUAKE_T = () => 5400 + Math.random() * 5400, METEOR_T = () => 7200 + Math.random() * 7200; // 1,5–3 ч и 2–4 ч
const CALM = 45 * 60e3, SCAR_WAIT = 10 * 60e3; // покой после катастрофы; когда её ямы начинают затягиваться
// ---------- мир (комната) ----------
class Room {
  constructor(seed) {
    this.seed = seed;
    this.W = makeWorld(seed);
    { const sd = this.W.setDig; this.digT = new Map(); this.scars = new Map(); this.W.setDig = (i, j, v) => { sd(i, j, v); this.digT.set(i + ',' + j, Date.now()); this.scars.delete(i + ',' + j); }; this.W.setDigRaw = sd; this.erodeT = 0; } // когда копали — яма зарастает со временем
    this.players = new Map();
    this.ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, frozen: 0, kicker: '', lonely: 0 };
    this.score = [0, 0];
    this.chatLog = [];
    this.flowers = [];
    this.gems = new Map(); this.gemId = 1; this.gemTimer = 0;
    this.proj = []; this.projId = 1;
    this.shaken = new Map();
    this.uses = new Map();
    this.mobs = new Map(); this.mobId = 1; this.mobTimer = 0;
    this.weather = BIOMES.map(() => (Math.random() < .6 ? 0 : 1));
    this.weatherT = this.weather.map(() => 20 + Math.random() * 100);
    this.blocks = new Map(); this.bchunks = new Map(); this.blocksDirty = false;
    this.emptySince = Date.now();
    this.secT = 0; this.tickN = 0;
    const saved = readJSON(`world-${seed}.json`, { blocks: [] });
    for (const b of saved.blocks) this.setBlock(b[0], b[1], b[2], { k: b[3], o: b[4], paid: b[5] || {}, c: b[6] | 0, open: !!b[7], txt: b[8] || '', fr: b[9] || [], ...(b[10] ? { s: b[10] } : {}), ...(b[11] ? { frn: b[11] } : {}) });
    { const nh = new Set(); for (const b of this.blocks.values()) { const h = this.W.houseRaw((b.x + .5) * BS, (b.z + .5) * BS); if (h) nh.add(h.id); for (const t of this.W.townsNear((b.x + .5) * BS, (b.z + .5) * BS, 1)) for (const hh of t.houses) if ((b.x + .5) * BS > hh.x0 - 2 && (b.x + .5) * BS < hh.x1 + 2 && (b.z + .5) * BS > hh.z0 - 2 && (b.z + .5) * BS < hh.z1 + 2) nh.add(hh.id); } this.W.setNoHouse(nh); if (nh.size) console.log('Домов скрыто из-за построек игроков:', nh.size); }
    this.drops = new Map(); this.dropId = 1; this.bushT = new Map();
    this.grassT = new Map(Array.isArray(saved.grass) ? saved.grass.filter(e => Array.isArray(e) && typeof e[0] === 'string' && Number.isFinite(e[1]) && e[1] > Date.now()) : []);
    this.houseLights = new Map(Array.isArray(saved.houseLights) ? saved.houseLights.filter(e => Array.isArray(e) && typeof e[0] === 'string' && typeof e[1] === 'boolean') : []);
    // старые кровати: достраиваем изножье, если есть место
    for (const b of [...this.blocks.values()]) if (b.k === 16) { const [fx, fz] = this.bedFoot(b); if (!this.blocks.has(this.bkey(fx, b.y, fz))) this.setBlock(fx, b.y, fz, { k: 36, o: b.o, paid: {}, c: b.c | 0, txt: '', fr: [] }); }
    this.savedCars = Array.isArray(saved.cars) ? saved.cars : [];
    this.paths = new Set(saved.paths || []); this.vDark = new Set();
    this.cleared = new Set(saved.cleared || []); for (const k of this.cleared) this.W.felled.add(k);
    this.felled = new Map(); this.ores = new Map(); this.oreHp = new Map(); this.floodT = 5400 + Math.random() * 5400; this.fl = null;
    this.crops = new Map(); this.cropId = 1;
    for (const [x, z, k, g] of saved.crops || []) { const c = { id: this.cropId++, x, z, k, g }; this.crops.set(c.id, c); }
    this.meteorT = METEOR_T(); this.evT = 240; this.ev = null; this.blood = false;
    for (const [i, j, v] of saved.digs || []) this.W.setDig(i, j, v);
    for (const [i, j, v0, t] of saved.scars || []) this.scars.set(i + ',' + j, { v0, t });
    this.wasEmpty = true; this.healT = 0;
    this.flAct = new Set(); this.flT = 0; this.flSent = new Map(); this.flPending = new Set();
    for (const [i, j, k, w] of saved.fluids || []) { this.W.fluids.set(i + ',' + j, { k, w, t: Date.now() }); this.flAct.add(i + ',' + j); }
    for (const key of this.W.digs.keys()) this.flAct.add(key);
    this.dayT0 = Date.now() - Math.random() * .4 * DAY_LEN * 1000; this.wasNight = false;
    this.tors = []; this.torId = 1; this.quakeT = QUAKE_T();
    this.chests = new Map(); this.chestId = 1;
    this.hs = { ph: 'idle', q: new Set(), seek: new Set(), hide: new Map(), end: 0 };
    this.blocksDirty = false;
    this.W.setExtra((x, z) => this.blockObs(x, z));
    this.resetBall();
  }
  get info() { return { seed: this.seed, name: this.W.name, biome: this.W.biome.name, n: this.players.size }; }
  broadcast(msg, except) {
    const s = JSON.stringify(msg);
    for (const ws of this.players.keys()) if (ws !== except && ws.readyState === 1) ws.send(s);
  }
  sendTo(p, msg) { if (p && p.ws) send(p.ws, msg); }
  toast(p, text) { this.sendTo(p, { t: 'toast', text }); }
  sys(text) { this.pushChat({ t: 'chat', id: 0, name: '', text }); }
  pushChat(msg) { this.chatLog.push(msg); if (this.chatLog.length > 30) this.chatLog.shift(); this.broadcast(msg); }
  byId(id) { for (const p of this.players.values()) if (p.id === id) return p; return null; }
  nearest(me, maxD, filter) {
    let best = null, bd = maxD;
    for (const p of this.players.values()) {
      if (p === me || (filter && !filter(p))) continue;
      const d = Math.hypot(p.x - me.x, p.z - me.z);
      if (d < bd && Math.abs(p.y - me.y) < 2.5) { bd = d; best = p; }
    }
    return best;
  }
  leaderboard() { return [...this.players.values()].filter(p => p.gems > 0).sort((a, b) => b.gems - a.gems).slice(0, 5).map(p => [p.name, p.gems, p.color]); }
  addXp(p, n) {
    const before = lvlOf(p.prof.xp); p.prof.xp = (p.prof.xp | 0) + n; profDirty = true;
    const l = lvlOf(p.prof.xp);
    if (l > before) { this.broadcast({ t: 'lvl', id: p.id, l }); this.sys(`${p.name} — уровень ${l}! +${l} кристаллов`); p.gems += l; p.prof.gems = p.gems; this.broadcast({ t: 'gems', id: p.id, n: p.gems }); }
  }
  setGems(p, n) {
    if (n > p.gems && p.prof) this.addXp(p, (n - p.gems) * 2);
    p.gems = Math.max(0, n); p.prof.gems = p.gems; profDirty = true;
    this.broadcast({ t: 'gems', id: p.id, n: p.gems });
    this.broadcast({ t: 'lb', lb: this.leaderboard() });
  }
  // Кристаллы за мелкие дела: не больше предела в час на каждое. Счёт хранится в профиле — перезаход его не сбрасывает.
  // ev — предел в случаях, а не в кристаллах. Возвращает, сколько выдано (0 — на этот час всё).
  gainLeft(p, src) { const e = p.prof.gc && p.prof.gc[src]; return e && Date.now() - e[0] < 3600000 ? GCAP[src][0] - e[1] : GCAP[src][0]; }
  gain(p, src, n) {
    const now = Date.now(), [cap, name, ev] = GCAP[src], g = p.prof.gc && typeof p.prof.gc === 'object' ? p.prof.gc : (p.prof.gc = {}); let e = g[src];
    if (!Array.isArray(e) || now - e[0] >= 3600000 || e[0] > now) e = g[src] = [now, 0, 0];
    const k = ev ? (e[1] < cap ? n : 0) : Math.min(n, cap - e[1]);
    if (k <= 0) { if (!e[2]) { e[2] = 1; profDirty = true; this.toast(p, `Кристаллы ${name} на этот час закончились. Новые — через ${Math.max(1, Math.ceil((e[0] + 3600000 - now) / 60000))} мин`); } return 0; }
    e[1] += ev ? 1 : k; profDirty = true; this.setGems(p, p.gems + k); return k;
  }
  addItem(p, k, n) { if (n > 0 && k !== 'dirt') this.addXp(p, 1); p.inv[k] = Math.max(0, (p.inv[k] | 0) + n); profDirty = true; this.sendTo(p, { t: 'inv', inv: p.inv }); }
  sendHp(p) { this.sendTo(p, { t: 'hp', hp: Math.round(p.hp), food: Math.round(p.food) }); }
  safe(x, z) { return Math.hypot(x, z) < SAFE || this.W.inZone(x, z, this.W.station.zone, 4); }
  dayPh(now = Date.now()) { return ((now - this.dayT0) / 1000 % DAY_LEN) / DAY_LEN; }
  night() { return isNightPh(this.dayPh()); }
  protectedAt(x, z, pad = 0) { const W = this.W; return Math.hypot(x, z) < 15 + pad || W.inField(x, z, 3 + pad) || W.inZone(x, z, W.station.zone, 3 + pad) || Math.hypot(x - W.portal.x, z - W.portal.z) < 4 + pad; }
  hasTool(p, k) { return p.prof.tools.includes(k); }
  wAt(x, z) { const b = this.W.biomeAt(x, z); return { b, lvl: this.weather[b] }; }

  // hard: кристалл вырос из земли — его откалывают киркой (h — прочность); без hard лежит свободно
  spawnGemNear(cx, cz, minR, maxR, hard) {
    const W = this.W;
    for (let i = 0; i < 25; i++) {
      const a = Math.random() * Math.PI * 2, r = minR + Math.random() * (maxR - minR);
      const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (W.height(x, z) < 0.2 || W.inZone(x, z, W.station.zone, 1)) continue;
      if (collide(x, z, .6, 0, W.obsNear(x, z).map(o => ({ ...o, top: 99, bot: undefined }))).hit) continue;
      const g = { id: this.gemId++, x: +x.toFixed(2), z: +z.toFixed(2) };
      if (hard) g.h = GEM_HP;
      this.gems.set(g.id, g);
      if (this.gems.size > 80) { const old = this.gems.keys().next().value; this.gems.delete(old); this.broadcast({ t: 'gem-', id: old, by: 0 }); }
      this.broadcast({ t: 'gem+', g });
      return g;
    }
  }
  resetBall() { const F = this.W.F; Object.assign(this.ball, { x: F.x, z: F.z, y: this.W.ground(F.x, F.z) + 3, vx: 0, vy: 0, vz: 0, lonely: 0 }); }

  // ----- постройки -----
  bkey(x, y, z) { return x + ',' + y + ',' + z; }
  bck(gx, gz) { const CH = this.W.CH; return Math.floor((gx + .5) * BS / CH) + ',' + Math.floor((gz + .5) * BS / CH); }
  setBlock(gx, gy, gz, b) {
    const k = this.bkey(gx, gy, gz), ck = this.bck(gx, gz);
    let set = this.bchunks.get(ck); if (!set) this.bchunks.set(ck, set = new Map());
    if (b) { b.x = gx; b.y = gy; b.z = gz; b.obs = b.open && (b.k === 12 || b.k === 66) ? null : blockBox(gx, gy, gz, b.k, b.c); this.blocks.set(k, b); set.set(k, b); }
    else {
      this.blocks.delete(k); set.delete(k);
      for (const p of this.players.values()) if (p.sleep && (p.sleep.head === k || p.sleep.foot === k)) this.wakePlayer(p);
    }
    this.blocksDirty = true;
  }
  blockObs(x, z) {
    const CH = this.W.CH, cx = Math.floor(x / CH), cz = Math.floor(z / CH), out = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const s = this.bchunks.get((cx + i) + ',' + (cz + j)); if (s) for (const b of s.values()) if (b.obs) {
      if (b.k === 6) this.W.fitFire(b, this.blocks.get(this.bkey(b.x, b.y - 1, b.z)));
      if (b.k === 16 || b.k === 36) this.W.fitBed(b);
      if (Array.isArray(b.obs)) out.push(...b.obs); else out.push(b.obs); } }
    if (!this.ptObs) { this.ptObs = []; for (const c of this.crops.values()) if (c.k === 3 && c.g >= 2 / 3) { const y = this.W.height(c.x, c.z); this.ptObs.push({ x: c.x, z: c.z, r: c.g >= 1 ? .42 : .25, top: y + (c.g >= 1 ? 6 : 3) }); } }
    for (const o of this.ptObs) if (Math.abs(o.x - x) < CH && Math.abs(o.z - z) < CH) out.push(o);
    return out;
  }
  canEdit(p, x, z, door = false) {
    for (const b of this.blocks.values()) {
      if (b.k !== 19 || b.o === p.uid) continue; const s = plotS(b);
      if (Math.hypot((b.x + .5) * BS - x, (b.z + .5) * BS - z) >= s.r) continue;
      if (s.b === 2 || (door && s.d === 1) || (s.b === 1 && (b.fr || []).includes(p.uid))) continue;
      return false;
    }
    return true;
  }
  plotPub(b, me) { const s = plotS(b), own = b.o === me.uid; return { t: 'plot', x: b.x, y: b.y, z: b.z, n: b.txt || '', on: s.on || b.txt || '', r: s.r, b: s.b, d: s.d, mine: own ? 1 : 0, fr: own ? (b.fr || []).map(u => [u, (b.frn || {})[u] || 'игрок']) : [], min: PLOT_MIN, max: PLOT_MAX, cnt: [...this.blocks.values()].filter(q => q.k === 19 && q.o === me.uid).length, lim: PLOT_N }; }
  plotRoom(b, r) { for (const q of this.blocks.values()) if (q.k === 19 && q !== b && q.o !== b.o && Math.hypot((q.x - b.x) * BS, (q.z - b.z) * BS) < r + plotS(q).r) return false; return true; }
  bedFoot(b, gx = b.x, gz = b.z) { const a = (b.c | 0) * Math.PI / 2; return [gx - Math.round(Math.sin(a)), gz - Math.round(Math.cos(a))]; }
  sendTools(p) { this.sendTo(p, { t: 'tools', tools: p.prof.tools, dur: p.prof.dur, tn: p.prof.tn }); }
  // износ инструмента в руке
  wear(p, k = p.hand, n = 1) {
    if (!DUR[k] || !this.hasTool(p, k)) return;
    const d = p.prof.dur; d[k] = (d[k] ?? DUR[k]) - n; profDirty = true;
    if (d[k] > 0) { if (d[k] === 10 || d[k] === 3) this.toast(p, `${TOOLS[k].n} скоро сломается!`); if (d[k] % 5 === 0 || d[k] < 10) this.sendTools(p); return; }
    if ((p.prof.tn[k] | 0) > 0) { p.prof.tn[k]--; d[k] = DUR[k]; this.toast(p, `💥 ${TOOLS[k].n} сломался — берёшь запасной (осталось ${p.prof.tn[k]})`); }
    else { delete d[k]; p.prof.tools = p.prof.tools.filter(t => t !== k); this.toast(p, `💥 ${TOOLS[k].n} сломался! Сделай новый в кармане`); if (p.hand === k) { p.hand = ''; this.broadcast({ t: 'hand', id: p.id, k: '' }); } }
    this.broadcast({ t: 'fx', k: 'break', x: p.x, y: p.y + 1.2, z: p.z }); this.sendTools(p);
  }
  bpub(b) { return b.k === 19 ? [b.x, b.y, b.z, b.k, b.c | 0, 0, b.txt || '', plotS(b).r] : [b.x, b.y, b.z, b.k, b.c | 0, b.open ? 1 : 0, b.txt || '']; }
  nearFire(x, z, r = 3.5) {
    if (Math.hypot(x, z) < r + .5) return true;
    return this.blockObs(x, z).some(o => o.fire && Math.hypot((o.x0 + o.x1) / 2 - x, (o.z0 + o.z1) / 2 - z) < r);
  }
  sheltered(p) {
    if (p.y < -20) return true; // в пещере
    if (this.W.houseInterior(this.W.houseAt(p.x, p.z), p.x, p.y, p.z)) return true;
    if (p.hand === 'umbrella' || p.role === 12 && p.riding) return true;
    if (this.W.inZone(p.x, p.z, { x0: -31, x1: -21, z0: -4, z1: 4 })) return true;
    return this.blockObs(p.x, p.z).some(o => p.x > o.x0 - .3 && p.x < o.x1 + .3 && p.z > o.z0 - .3 && p.z < o.z1 + .3 && o.bot > p.y + 1.2 && o.bot < p.y + 10);
  }

  // ----- мобы: зомби (3), коровы (0), быки (1), телята (2) -----
  spawnMob(kind, x, z) {
    const m = { id: this.mobId++, kind, x, z, y: this.W.ground(x, z), ry: Math.random() * 6.28, st: 0, v: Math.floor(Math.random() * 4),
      hp: MAXHP[kind] || 40, dir: Math.random() * 6.28, owner: 0, name: kind === 11 ? VNAMES[Math.floor(Math.random() * VNAMES.length)] : '', q: 0, hitters: new Set(), turnT: 0, walk: 0, atk: 0, follow: 0, followUntil: 0, flee: null, angry: 0, angryAt: 0, nextCharge: 0, charge: null, rider: 0, milkT: 0, calm: 0 };
    this.mobs.set(m.id, m);
    return m;
  }
  okSpot(x, z, kind) {
    const W = this.W, h = W.height(x, z);
    if (HOST.has(kind) && !this.night()) return false;
    if (h < .6 || h > 13 || W.inField(x, z, 4) || W.inZone(x, z, W.station.zone, 4)) return false;
    if (HOST.has(kind) && Math.hypot(x, z) < SAFE + 12) return false;
    const bi = W.biomeAt(x, z);
    if (!HOST.has(kind) && kind !== 11 && kind !== 18 && kind !== 13 && bi === 3) return false;
    if (kind === 16 && bi !== 2 && bi !== 8) return false;
    if (kind === 18 && ![3, 12, 13].includes(bi)) return false;
    return !collide(x, z, 1, 0, W.obsNear(x, z).map(o => ({ ...o, top: 99, bot: undefined }))).hit;
  }
  populate(p) {
    if (this.mobs.size >= 90) return;
    let an = 0, zo = 0, bdn = 0;
    let vil = 0;
    for (const m of this.mobs.values()) if (Math.hypot(m.x - p.x, m.z - p.z) < 75) { if (HOST.has(m.kind)) zo++; else if (m.kind === 11) vil++; else if (m.kind === 23) bdn++; else if (!m.owner && !isVeh(m.kind)) an++; }
    const ring = (r0, r1) => { const a = Math.random() * 6.28, r = r0 + Math.random() * (r1 - r0); return [p.x + Math.cos(a) * r, p.z + Math.sin(a) * r]; };
    if (!this.night() && vil < 2 && Math.random() < .25) { const [x, z] = ring(22, 55); if (this.okSpot(x, z, 11) && !this.W.townAt(x, z, 20)) this.spawnMob(11, x, z); }
    const tw = this.W.townAt(p.x, p.z, 70);
    if (tw && this.mobs.size < 90) {
      let tv = 0, td = 0, tg = 0; for (const m of this.mobs.values()) if (m.home === tw.id) { if (m.kind === 11) { tv++; if (m.guard) tg++; } else td++; }
      const spot = pad => { const a = Math.random() * 6.28, d = 4 + Math.random() * (tw.R - pad); return [tw.x + Math.cos(a) * d, tw.z + Math.sin(a) * d]; };
      if (tv < (tw.big ? 8 : 4)) { const [x, z] = spot(8); if (!this.W.houseAt(x, z) && this.okSpot(x, z, 11)) { const v = this.spawnMob(11, x, z); v.home = tw.id; if (tg < (tw.big ? 2 : 1)) { v.guard = 1; v.name = 'Стражник ' + v.name; } } }
      if (td < (tw.big ? 6 : 3)) { const k = [22, 22, 21, 5, 5, 6][Math.floor(Math.random() * 6)], [x, z] = spot(10); if (!this.W.houseAt(x, z) && this.okSpot(x, z, k)) this.spawnMob(k, x, z).home = tw.id; }
    }
    if (bdn < 7 && this.mobs.size < 88) { // птицы: стайка садится на землю
      const [x, z] = ring(18, 55), W = this.W, h = W.height(x, z), bw = W.biomeW(x, z);
      if (h > .3 && h < 14 && !W.inField(x, z, 3) && !this.safe(x, z)) {
        const sea = [[12, 0], [-12, 0], [0, 12], [0, -12]].some(([a, b]) => W.height(x + a, z + b) < 0);
        const v = sea ? 3 : bw[2] > .4 || bw[8] > .4 || bw[3] > .4 || bw[6] > .3 ? 1 : Math.floor(Math.random() * 3), n = 2 + Math.floor(Math.random() * 3);
        for (let i = 0; i < n; i++) {
          const bx = x + (Math.random() - .5) * 5, bz = z + (Math.random() - .5) * 5;
          if (this.okSpot(bx, bz, 23)) this.spawnMob(23, bx, bz).v = v;
        }
      }
    }
    if (an < 8) for (let t = 0; t < 8; t++) {
      const [x, z] = ring(26, 66), bi = this.W.biomeAt(x, z);
      const POOL = { 2: [16, 16, 13, 15, 12, 0], 8: [16, 16, 16, 15, 13], 3: [18, 18, 18, 13], 5: [19, 19, 17, 20, 7, 21], 6: [12, 13], 7: [17, 17, 13, 21, 12], 1: [14, 14, 12, 15, 13, 0], 4: [13, 21, 4, 5, 6], 9: [13, 21, 14, 5], 10: [13, 12, 16], 11: [17, 17, 20, 20, 13], 12: [18, 18, 13], 13: [14, 7, 18, 12, 7], 14: [13, 21, 4, 5, 14] };
      const pool = POOL[bi], wild = pool && Math.random() < .75 ? pool[Math.floor(Math.random() * pool.length)] : -1;
      if (!this.okSpot(x, z, wild >= 0 ? wild : 0)) continue;
      const g = Math.random(), gk = wild >= 0 ? wild : g < .3 ? 0 : g < .4 ? 4 : g < .5 ? 5 : g < .58 ? 6 : g < .66 ? 7 : [12, 13, 14, 15, 20, 21, 17][Math.floor(Math.random() * 7)];
      const n = gk === 15 || gk === 12 ? 1 : 1 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const rr = Math.random(), k = gk ? gk : rr < .24 ? 1 : rr < .4 ? 2 : 0, xx = x + (Math.random() - .5) * 6, zz = z + (Math.random() - .5) * 6;
        if (this.okSpot(xx, zz, k)) this.spawnMob(k, xx, zz);
      }
      break;
    }
    if (this.night() && zo < Math.min(this.blood ? 26 : 12, (4 + this.wAt(p.x, p.z).lvl * 2) * (this.blood ? 2.5 : 1))) for (let t = 0; t < 8; t++) {
      const [x, z] = ring(32, 66), r = Math.random(), k = r < .6 ? 3 : r < .82 ? 9 : 8; if (!this.okSpot(x, z, k)) continue;
      this.spawnMob(k, x, z); break;
    }
  }
  bodyOf(m) { return mobBody(m.kind, m.baby > Date.now(), !!m.rider); }
  occupied(boxes) {
    for (const m of this.mobs.values()) {
      if (m.kind === 8 || m.car) continue;
      const body = this.bodyOf(m);
      if (boxes.some(o => mobHits(m.x, m.y, m.z, body, o))) return true;
    }
    return false;
  }
  moveTo(m, x, z, y, forbidden, step, free, hop) {
    const body = this.bodyOf(m); let obs = this.W.obsNear(m.x, m.z);
    if (free) obs = obs.filter(o => (o.rock && VEH[m.kind] && VEH[m.kind].climb) || !mobHits(m.x, m.y, m.z, body, o)); // машина застряла — выпускаем её из того, во что она уже влезла
    const q = this.W.mobTrace(m, x, z, body, obs, y, forbidden, step, free && VEH[m.kind], hop);
    m.x = q.x; m.z = q.z; m.y = q.y;
    return !q.hit;
  }
  moveMob(m, vx, vz, spd, dt) {
    const W = this.W, pet = !!m.owner, h0 = W.height(m.x, m.z);
    const obs = this.wNear(m.x, m.z), body = this.bodyOf(m);
    // питомцы идут туда же, куда хозяин (вода, склоны, участок полиции); дикие обходят крутые склоны и воду
    let dk = null; const bad = (nx, nz) => { let deck = false; const h1 = W.height(nx, nz); if (W.lavaAt(nx, nz)) return true; if (!pet && (h1 < .15 || h1 - h0 > .25)) for (const b of dk || (dk = obs.filter(b => b.blk && b.top > .15 && b.top <= m.y + 1.3 && b.top > m.y - 3 && b.x1 > m.x - 2.5 && b.x0 < m.x + 2.5 && b.z1 > m.z - 2.5 && b.z0 < m.z + 2.5))) if (b.top > h1 && nx > b.x0 - .2 && nx < b.x1 + .2 && nz > b.z0 - .2 && nz < b.z1 + .2) { deck = true; break; } return pet ? h1 - h0 > 1.4 * spd * dt + .7
      : (!deck && (h1 < .15 || h1 - h0 > .9 * spd * dt + .25)) || (m.kind === 3 && this.safe(nx, nz)) || (m.kind !== 3 && W.inZone(nx, nz, W.station.zone, 1)); };
    for (const a of m.st === 3 ? [0] : [0, .55, -.55, 1.1, -1.1, 1.6, -1.6]) {
      const c = Math.cos(a), sn = Math.sin(a), ax = vx * c - vz * sn, az = vx * sn + vz * c;
      const q = W.mobTrace(m, m.x + ax * spd * dt, m.z + az * spd * dt, body, obs, undefined, bad, 1.3, null, pet ? 1 : 2);
      if (q.hit && m.st !== 3) continue;
      m.x = q.x; m.z = q.z; m.y = q.y;
      if (q.hit) { if (m.charge) m.charge.t = 0; m.st = 0; }
      if (a && !pet) m.turnT = Math.min(m.turnT, .3);
      m.ry = wrap(m.ry + wrap(Math.atan2(ax, az) - m.ry) * Math.min(1, dt * 8));
      return;
    }
    m.st = m.turnT = 0;
    if (!pet) m.dir += Math.PI * (.5 + Math.random());
  }
  // Дальний возврат питомца только на свободное место.
  // Питомцы ездят с хозяином: он сел в транспорт — запрыгивают, вышел — выпрыгивают рядом.
  petRide(m, own, now) {
    const id = own && !m.rider && !m.stay ? own.riding || own.seat : 0, c = id ? this.mobs.get(id) : null, car = c && isVeh(c.kind) ? c : null;
    if (!car) {
      m.carT = 0; if (!m.car) return false;
      if (!m.outAt) m.outAt = now + 450; // ждём, пока хозяин отойдёт от борта
      if (now < m.outAt) return true;
      const was = this.mobs.get(m.car); m.car = m.outAt = 0; m.stk = null;
      if (own) this.petTp(m, own, was && { x: was.x, z: was.z, r: this.bodyOf(was).r + .5 }); else m.y = this.W.support(m.x, m.z, m.y);
      return false;
    }
    m.outAt = 0;
    if (m.car !== car.id) {
      if (!m.carT) m.carT = now;
      // добегает сам, а если не успел (уехали, вода, забор) — запрыгивает сразу
      if (!m.car && now - m.carT < 2500 && Math.hypot(car.x - m.x, car.z - m.z) > this.bodyOf(car).r + 2.6) return false;
      m.car = car.id; m.charge = m.flee = m.task = m.stk = null; m.gtg = m.angry = m.sleep = 0;
      this.broadcast({ t: 'say', m: m.id, text: voice(m.kind) });
    }
    m.x = car.x; m.z = car.z; m.y = car.y + seatHeight(car.kind); m.ry = car.ry; m.st = 0;
    return true;
  }
  petTp(m, own, av) {
    const W = this.W, body = this.bodyOf(m);
    // рядом с хозяином на его же полу и не за стеной: в доме, на этаже, на крыше
    if (!own.riding && !own.seat) for (let i = 0; i < 16; i++) {
      const a = (own.ry || 0) + Math.PI + (i % 2 ? 1 : -1) * Math.ceil((i % 8) / 2) * .8, d = i < 8 ? 1.9 : 1.1, x = own.x + Math.sin(a) * d, z = own.z + Math.cos(a) * d, obs = W.obsNear(own.x, own.z), y = W.support(x, z, own.y, obs);
      if (av && Math.hypot(x - av.x, z - av.z) < av.r) continue;
      if (Math.abs(y - own.y) > 1.4 || W.lavaAt(x, z) || obs.some(o => mobHits(x, y, z, body, o))) continue;
      const q = W.mobTrace({ x: own.x, y: W.support(own.x, own.z, own.y, obs), z: own.z }, x, z, { r: .15, h: .4 }, obs, undefined, null, 1.3, null, 1); if (q.hit) continue;
      m.x = x; m.z = z; m.y = y; this.broadcast({ t: 'fx', k: 'poof', x, y: y + .6, z }); return true;
    }
    for (let i = 0; i < 12; i++) {
      const a = (own.ry || 0) + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5, d = 2.2 + (i > 6 ? 1 : 0), x = own.x + Math.sin(a) * d, z = own.z + Math.cos(a) * d;
      if (Math.abs(W.height(x, z) - W.height(own.x, own.z)) > 1.5) continue;
      const y = W.ground(x, z);
      if (W.lavaAt(x, z) || W.obsNear(x, z).some(o => mobHits(x, y, z, body, o))) continue;
      m.x = x; m.z = z; m.y = W.ground(x, z); m.stk = null; this.broadcast({ t: 'fx', k: 'poof', x: m.x, y: m.y + .6, z: m.z }); return true;
    }
    return false;
  }
  anger(m, p) {
    const now = Date.now();
    m.angry = now + 12000; m.angryAt = p.id; m.nextCharge = now + 700; m.follow = 0;
    this.broadcast({ t: 'fx', k: 'snort', x: m.x, y: m.y + 1.4, z: m.z });
  }
  scare(m, from) { if (m.car) return; m.flee = { x: from.x, z: from.z, until: Date.now() + 3000 }; this.broadcast({ t: 'say', m: m.id, text: voice(m.kind) }); }
  damageMob(m, dmg, by, dx, dz) {
    if (isVeh(m.kind)) return; // машины не бьются
    if (m.kind === 11) { if (by) this.broadcast({ t: 'say', m: m.id, text: 'Эй! Не дерись!' }); return; }
    if (!HOST.has(m.kind)) {
      const now = Date.now();
      if (!by || m.owner || !AHP[m.kind] || m.home || m.baby > now || m.named) { if (by && !m.owner && m.kind !== 23) (m.kind === 1 ? this.anger(m, by) : this.scare(m, by)); return; }
      if (!m.hunt) { m.hunt = 1; m.hp = AHP[m.kind]; }
      m.hp -= dmg;
      const W = this.W, nx = m.x + dx * .6, nz = m.z + dz * .6;
      if (m.kind !== 23 && W.height(nx, nz) > .15 && !this.safe(nx, nz)) this.moveTo(m, nx, nz);
      this.broadcast({ t: 'mhit', id: m.id, hp: Math.max(0, m.hp) / AHP[m.kind] });
      if (m.hp > 0) {
        if (m.kind === 1) this.anger(m, by);
        else if (m.kind === 15) { m.rage = now + 15000; m.rageAt = by.id; this.broadcast({ t: 'say', m: m.id, text: 'РРРАА!' }); }
        else if (m.kind === 23) this.birdUp(m, by.x, by.z, now);
        else this.scare(m, by);
        return;
      }
      this.mobs.delete(m.id);
      this.broadcast({ t: 'mdie', id: m.id, x: r2(m.x), z: r2(m.z), k: m.kind, hunt: 1 });
      const [it, n0] = MEAT[m.kind] || ['beef', 1], n = n0 * (by.hand === 'knife' && this.hasTool(by, 'knife') ? 2 : 1);
      this.addItem(by, it, n); let got = `+${n} ${ITEM_NAMES[it]}`;
      const hd = HIDE[m.kind]; if (hd) { this.addItem(by, 'hide', hd); got += `, +${hd} шкура`; }
      this.addXp(by, m.kind === 15 ? 12 : 2); this.toast(by, `Добыча: ${got}` + (it !== 'hide' ? '. Пожарь на костре!' : ''));
      return;
    }
    if (by && by.buff && by.buff.strong > Date.now()) dmg *= 2;
    m.hp -= dmg; if (by) m.hitters.add(by.id);
    const W = this.W, nx = m.x + dx * .9, nz = m.z + dz * .9;
    if (W.height(nx, nz) > .15 && !this.safe(nx, nz)) this.moveTo(m, nx, nz);
    m.atk = Math.max(m.atk, Date.now() + 500);
    this.broadcast({ t: 'mhit', id: m.id, hp: Math.max(0, m.hp) / (MAXHP[m.kind] || 40) });
    if (m.hp <= 0) {
      this.mobs.delete(m.id);
      this.broadcast({ t: 'mdie', id: m.id, x: r2(m.x), z: r2(m.z), k: m.kind });
      if (HOST.has(m.kind) && by && Math.random() < .12) this.gain(by, 'mob', 1);
      if (BOSS.has(m.kind)) {
        for (let i = 0; i < 4; i++) this.spawnGemNear(m.x, m.z, 1, 4);
        const names = [];
        for (const id of m.hitters) { const p = this.byId(id); if (p) { this.setGems(p, p.gems + 10); this.addXp(p, 60); names.push(p.name); } }
        this.sys(`${{ 32: 'Снежный великан', 33: 'Кракен', 34: 'Пиратский корабль' }[m.kind] || 'Великан'} ${m.kind === 34 ? 'потоплен' : 'повержен'}! Герои: ${names.join(', ')} — каждому +10 кристаллов`);
      } else if (by) { if (Math.random() < (by.role === 3 ? .5 : .25)) this.gain(by, 'mob', 1); this.addXp(by, 4); }
    }
  }
  spawnVehicle(kind, x, z, ry = 0, o = {}) {
    const m = this.spawnMob(kind, x, z); const V = VEH[kind];
    Object.assign(m, { ry: +ry || 0, v: (o.v | 0) & 7, fuel: Number.isFinite(o.fuel) ? Math.min(V.fuel, Math.max(0, o.fuel)) : V.fuel, cown: o.cown || '', cname: o.cname || '', cargo: o.cargo && typeof o.cargo === 'object' ? o.cargo : {}, tu: this.xTuLoad(kind, o.tu), lock: !!o.lock, trunk: kind === 31 && !!o.trunk, lit: false, pass: [], name: '' });
    m.y = this.vehY(m, x, z, () => this.carGround(x, z));
    return m;
  }
  carGround(x, z) { let y = this.W.ground(x, z); for (const o of this.blockObs(x, z)) if (x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && o.top > y && o.top - y < 1.4) y = o.top; return y;
  }
  vehY(m, x, z, base) { const W = this.W, g = base ? base(W) : W.ground(x, z); if (VEH[m.kind].water) { const l = W.waterLevel(x, z); if (l !== null && l - .25 > g) return l - .25; } return g; }
  cargoN(m) { return Object.values(m.cargo || {}).reduce((a, b) => a + b, 0); }
  stepVehicle(m, dt, now) {
    if (!m.rider) m.nitro = m.air = 0;
    m.st = (m.lit ? 1 : 0) | (m.nitro > now ? 4 : 0) | (m.air | 0) << 4; // air — высота прыжка в дециметрах, чтобы его видели все
    // пассажиры едут вместе с машиной
    if (m.pass.length) m.pass = m.pass.filter(id => { const p = this.byId(id); if (!p || p.seat !== m.id) return false; p.x = m.x; p.z = m.z; p.y = m.y + seatHeight(m.kind); return true; });
  }
  fuelPercent(m) {
    const cap = VEH[m.kind].fuel;
    return !cap ? -1 : m.fuel > 0 ? Math.max(1, Math.round(100 * m.fuel / cap)) : 0;
  }
  canDJ(car, player) { // кто может менять музыку и громкость диско-кара
    return car?.kind === 31 && !!player && (car.rider === player.id || car.pass.includes(player.id) || (!!car.cown && car.cown === player.uid) || !!car.djAll);
  }
  canTrunk(car, player) {
    return car?.kind === 31 && !!player && (car.rider === player.id || (!!car.cown && car.cown === player.uid));
  }
  vinfo(m, player) {
    return { f: this.fuelPercent(m), o: m.cname, l: m.lock ? 1 : 0, c: this.cargoN(m), p: m.pass.length, ...(m.tu ? { u: [m.tu.hp, m.tu.e, m.tu.t, m.tu.s, m.tu.n, m.tu.pl] } : {}),
      ...(m.kind === 31 ? { trunk: m.trunk ? 1 : 0, canTrunk: this.canTrunk(m, player), mv: m.mvol ?? 100, dj: this.canDJ(m, player) ? 1 : 0, da: m.djAll ? 1 : 0 } : {}),
      ...(m.radioT ? { radio: Math.max(0, Date.now() - m.radioT) } : carAudio.info(m, player)) };
  }
  unseat(p) {
    if (!p || !p.seat) return; const m = this.mobs.get(p.seat);
    if (m) m.pass = m.pass.filter(id => id !== p.id);
    p.seat = 0; this.broadcast({ t: 'seat', pid: p.id, id: 0 });
  }
  ride(p, m) {
    m.rider = p.id; p.riding = m.id; m.charge = null; m.flee = null; m.follow = 0;
    if (m.kind === 1) { m.rodeo = 0; m.miss = 0; m.buckAt = Date.now() + 1300; m.buckDl = 0; }
    if (isVeh(m.kind)) { m.driveAt = Date.now(); m.driveBudget = 0; m.nitro = 0; }
    this.broadcast({ t: 'ride', a: m.id, id: p.id, pid: p.id, x: m.x, z: m.z, y: m.y, ry: m.ry });
  }
  unride(p) {
    if (p && p.seat) this.unseat(p);
    if (!p || !p.riding) return;
    const m = this.mobs.get(p.riding);
    if (m) { m.rider = 0; if (m.kind === 1 && m.rodeo) this.sys(`Родео: ${p.name} — ${m.rodeo} рывков на быке`); }
    this.broadcast({ t: 'ride', a: p.riding, id: 0, pid: p.id });
    p.riding = 0;
  }

  stepMobs(dt, now) {
    const players = [...this.players.values()], pmap = new Map(); this.petL = [...this.mobs.values()].filter(m => m.owner && m.kind < 24 && !isVeh(m.kind));
    for (const m of this.mobs.values()) if (m.owner && !m.rider && !m.stay) { let l = pmap.get(m.owner); if (!l) pmap.set(m.owner, l = []); l.push(m); }
    if (this.savedCars) { for (const c of this.savedCars) { try { const [k, x, z, ry, v, fuel, cown, cname, cargo, lock, trunk = 0, tu = null] = c; if (isVeh(k) && Number.isFinite(x) && Number.isFinite(z)) this.spawnVehicle(k, x, z, ry, { v, fuel, cown, cname, cargo, lock, trunk, tu }); } catch {} } this.savedCars = null; }
    for (const m of this.mobs.values()) {
      if (isVeh(m.kind)) { this.stepVehicle(m, dt, now); continue; }
      if (m.kind === 33 || m.kind === 34) { this.stepSea(m, dt, now, players); continue; }
      if (m.kind === 40) { this.stepGuard(m, dt, now, players); continue; }
      let nearD = 1e9; for (const p of players) nearD = Math.min(nearD, Math.hypot(p.x - m.x, p.z - m.z));
      const own = m.owner ? this.byId(m.owner) : null;
      if (m.owner && !own) { this.mobs.delete(m.id); continue; } // питомец уходит вместе с хозяином
      if (m.ko && !m.car && this.petDown(m, now)) continue;
      if ((own || m.car) && this.petRide(m, own, now)) continue;
      if ((m.stun || m.wu) && this.fBusy(m, now)) continue;
      if (own && !m.rider && !m.stay && Math.hypot(own.x - m.x, own.z - m.z) > 40 && now >= (m.recallAt || 0)) {
        m.recallAt = now + 2500; this.petTp(m, own);
      }
      if (nearD > 115 && !m.rider && !own && !m.named) { this.mobs.delete(m.id); continue; }
      if (m.kind === 23) { this.stepBird(m, dt, now, players); continue; }
      let vx = 0, vz = 0, spd = 0, tv = null; m.to = null;
      m.st = 0;
      if (!m.rider && !own && now > (m.aiT || 0)) { m.aiT = now + 600 + Math.random() * 900; if (!HOST.has(m.kind)) this.thinkMob(m, now); }
      if (HOST.has(m.kind)) {
        let tgt = null, td = BOSS.has(m.kind) ? 26 : m.kind === 9 ? 20 : 16;
        if (m.calm < now) for (const p of players) {
          if (p.role === 8 || p.jailUntil > now || this.safe(p.x, p.z) || this.hs.hide.has(p.id) || (m.calmAll || 0) > now) continue;
          const d = Math.hypot(p.x - m.x, p.z - m.z);
          if (d < td && Math.abs(p.y - m.y) < 3) { td = d; tgt = p; }
        }
        if (m.calm < now && m.kind !== 8) tgt = this.petAim(m, tgt, td, now);
        if (tgt && m.kind === 8) { // призрак: летит сквозь всё, пугает и исчезает
          const dx = tgt.x - m.x, dz = tgt.z - m.z, d = Math.hypot(dx, dz) || 1;
          m.x += dx / d * 3.4 * dt; m.z += dz / d * 3.4 * dt; m.y = this.W.ground(m.x, m.z) + .5; m.ry = Math.atan2(dx, dz); m.st = 2;
          if (d < 1.3 && now > m.atk) { m.atk = now + 2500; this.broadcast({ t: 'say', m: m.id, text: 'БУ!' }); this.hurt(tgt, 4, dx / d, dz / d, 'ghost', 1.6); const a = Math.random() * 6.28; m.x += Math.cos(a) * 12; m.z += Math.sin(a) * 12; }
          continue;
        }
        if (tgt && m.kind === 9) { // скелет: держит дистанцию и кидается костями
          const dx = tgt.x - m.x, dz = tgt.z - m.z, d = Math.hypot(dx, dz) || 1;
          m.ry = Math.atan2(dx, dz);
          if (d < 7) { vx = -dx / d; vz = -dz / d; spd = 2.4; m.st = 1; } else if (d > 13 || this.wWallC(m, tgt, now)) { vx = dx / d; vz = dz / d; spd = 2.6; m.st = 2; m.to = tgt; }
          if (d < 16 && now > m.atk && !m.wl) {
            m.atk = now + 2600; m.st = 3; this.broadcast({ t: 'matk', id: m.id });
            const t = d / 15, ax = dx + (tgt.vx || 0) * t, az = dz + (tgt.vz || 0) * t, l = Math.hypot(ax, az) || 1;
            const pr = { pid: this.projId++, o: 0, bone: 1, x: m.x + ax / l * .6, y: m.y + 1.5, z: m.z + az / l * .6, vx: ax / l * 15, vy: 2 + d * .45, vz: az / l * 15, t: 0 };
            this.proj.push(pr); this.broadcast({ t: 'proj', pid: pr.pid, o: 0, k: 'bone', x: pr.x, y: pr.y, z: pr.z, vx: pr.vx, vy: pr.vy, vz: pr.vz });
          }
          if (spd > 0) this.moveMob(m, vx, vz, spd, dt);
          continue;
        }
        if (tgt) {
          const dx = tgt.x - m.x, dz = tgt.z - m.z, d = Math.hypot(dx, dz) || 1, boss = BOSS.has(m.kind), reach = boss ? 2.6 : 1.4, wall = !boss && d < reach && this.wWallC(m, tgt, now); m.to = tgt;
          if (boss && d < reach && now > m.atk) { m.atk = now + 2000; this.fWind(m, tgt, 24, 3.3, 750, 'zombie', 2.2); }
          if (boss) { if (d > 2) { spd = 2.3; vx = dx / d; vz = dz / d; m.st = 2; } else m.ry = Math.atan2(dx, dz); }
          else if (d > 1.05 || wall) { spd = 2.7 + this.wAt(m.x, m.z).lvl * .35; vx = dx / d; vz = dz / d; m.st = 2; }
          else m.ry = Math.atan2(dx, dz);
          if (!boss && d < 1.4 && !wall && now > m.atk) { m.atk = now + 1350; this.fWind(m, tgt, 11, 1.95, 430, 'zombie', 1); }
        } else {
          let v = m.mt ? this.mobs.get(m.mt) : null;
          if ((m.kind === 3 || m.kind === 10) && m.calm < now && now > (m.aiT2 || 0)) { m.aiT2 = now + 800; v = this.nearMob(m, 13, o => (o.kind === 11 || o.kind === 22) && !this.safe(o.x, o.z) && !this.W.houseAt(o.x, o.z)); m.mt = v ? v.id : 0; }
          if (v) {
            const dx = v.x - m.x, dz = v.z - m.z, d = Math.hypot(dx, dz) || 1;
            m.to = v; if (d > 1.1) { spd = 2.4; vx = dx / d; vz = dz / d; m.st = 2; } else m.ry = Math.atan2(dx, dz);
            if (d < 1.5 && now > m.atk) { m.atk = now + 1500; m.st = 3; this.broadcast({ t: 'matk', id: m.id }); this.mobBitten(v, m, now); m.mt = 0; }
          } else [vx, vz, spd] = this.wander(m, dt, .9);
        }
      } else if (m.rider) {
        const r = this.byId(m.rider);
        if (!r) { m.rider = 0; continue; }
        m.st = r.mv ? 2 : 0;
        if (m.kind === 1) { // родео: бык брыкается, нужно вовремя жать пробел
          if (!m.buckDl && now > m.buckAt) { m.buckDl = now + (r.role === 12 ? 1300 : 800); this.sendTo(r, { t: 'buck' }); this.broadcast({ t: 'fx', k: 'buck', id: m.id, x: m.x, y: m.y, z: m.z }); }
          else if (m.buckDl && now > m.buckDl) {
            this.unride(r); const a = Math.random() * 6.28;
            this.hurt(r, 6, Math.cos(a), Math.sin(a), 'bull', 2.2);
            this.toast(r, 'Бык тебя сбросил!');
            m.buckDl = 0; this.anger(m, r);
          }
        }
        continue;
      } else if (m.charge) {
        const c = m.charge; c.t -= dt; vx = c.dx; vz = c.dz; spd = 11; m.st = 3;
        for (const p of players) {
          if (p.riding) continue;
          const d = Math.hypot(p.x - m.x, p.z - m.z);
          if (p.id === c.tgt) c.min = Math.min(c.min, d);
          if (d < 1.25 && Math.abs(p.y - m.y) < 1.6 && !c.hit.has(p.id)) { c.hit.add(p.id); this.hurt(p, 18, c.dx, c.dz, 'bull', 2.4); }
        }
        for (const z of this.mobs.values()) if (z.kind === 3 && Math.hypot(z.x - m.x, z.z - m.z) < 1.5) this.damageMob(z, 30, null, c.dx, c.dz);
        if (c.t <= 0) {
          const tp = this.byId(c.tgt);
          if (tp && !c.hit.has(tp.id) && c.min < 3.2) { this.gain(tp, 'toro', 1); this.broadcast({ t: 'fx', k: 'ole', x: tp.x, y: tp.y + 2.6, z: tp.z }); }
          m.charge = null; m.nextCharge = now + 1600;
        }
      } else if (m.flee && m.flee.until > now) {
        const dx = m.x - m.flee.x, dz = m.z - m.flee.z, d = Math.hypot(dx, dz) || 1;
        vx = dx / d; vz = dz / d; spd = m.kind === 2 ? 5 : 6; m.st = 2; m.to = { flee: 1, x: m.flee.x, z: m.flee.z };
      } else if (m.kind === 1 && m.angry > now && this.byId(m.angryAt)) {
        const p = this.byId(m.angryAt), dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1;
        m.ry = wrap(m.ry + wrap(Math.atan2(dx, dz) - m.ry) * Math.min(1, dt * 6)); m.st = 5;
        if (d < 18 && now > m.nextCharge) m.charge = { dx: dx / d, dz: dz / d, t: Math.min(2, d / 11 + .7), tgt: p.id, min: 99, hit: new Set() };
        else if (d >= 18) m.angry = 0;
      } else if (m.kind === 15 && m.rage > now && this.byId(m.rageAt)) { // раненый медведь даёт сдачи
        const p = this.byId(m.rageAt), dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1;
        if (d > 24 || p.hp <= 0) m.rage = 0;
        else if (d > 1.6 || this.wWallC(m, p, now)) { vx = dx / d; vz = dz / d; spd = 5.4; m.st = 2; m.to = p; }
        else { m.ry = Math.atan2(dx, dz); if (now > m.atk) { m.atk = now + 1500; this.fWind(m, p, 15, 2.3, 520, 'bear', 1.6); } }
      } else if (own) {
        // защита: питомец бросается на чудищ рядом с хозяином (или у места, где ему велели ждать)
        const gx = m.stay ? m.stay.x : own.x, gz = m.stay ? m.stay.z : own.z;
        if (m.grd !== 0 && !m.low && now > (m.gT || 0)) {
          m.gT = now + 400; let best = null, bd = m.stay ? 9 : 11;
          for (const o of this.mobs.values()) if (o.plc && Math.abs(o.y - m.y) > 5) continue; else if ((HOST.has(o.kind) && o.kind !== 8) || (o.kind === 15 && o.rage > now && o.rageAt === own.id) || (o.kind === 1 && o.angry > now && o.angryAt === own.id)) { const d = Math.hypot(o.x - gx, o.z - gz); if (d < bd) { bd = d; best = o; } }
          m.gtg = best ? best.id : 0;
        }
        const foe = m.gtg && m.grd !== 0 ? this.mobs.get(m.gtg) : null;
        if (foe) {
          const dx = foe.x - m.x, dz = foe.z - m.z, d = Math.hypot(dx, dz) || 1;
          m.to = foe; if (d > 1.3) { vx = dx / d; vz = dz / d; spd = 7; m.st = 2; } else { m.ry = Math.atan2(dx, dz); m.st = 3; }
          if (d < 1.7 && now > (m.bite || 0)) {
            m.bite = now + 900; this.broadcast({ t: 'matk', id: m.id });
            if (Math.random() < .35) this.broadcast({ t: 'say', m: m.id, text: m.kind === 22 ? 'Р-р-гав!' : m.kind === 21 ? 'Ш-ш-ш!' : voice(m.kind) });
            this.damageMob(foe, Math.round((PDMG[m.kind] || 6) * (1 + .07 * ((m.lvl || 1) - 1)) * this.petMul(m)), own, dx / d, dz / d); if (!this.mobs.has(foe.id)) m.gtg = 0; else this.petBit(m, foe, now);
          }
        } else if (m.stay) {
          const dx = m.stay.x - m.x, dz = m.stay.z - m.z, d = Math.hypot(dx, dz);
          m.to = m.stay; if (d > 1) { vx = dx / d; vz = dz / d; spd = Math.min(5, d * 2); m.st = 1; } else m.st = m.kind === 5 ? 4 : 0;
        } else {
        // у каждого питомца своё место сбоку по ходу хозяина. Хозяин встал — и они стоят: можно спокойно подойти к любому
        const pets = pmap.get(own.id) || [], slot = Math.max(0, pets.indexOf(m)), T = own.trail || (own.trail = { x: own.x, z: own.z, a: own.ry || 0, hx: own.x, hz: own.z, at: 0, go: 1 });
        if (T.n !== now) { T.n = now; const X = own.x - T.x, Z = own.z - T.z; if (Math.hypot(X, Z) > .35) { T.a = Math.atan2(X, Z); T.x = own.x; T.z = own.z; T.at = now; }
          if (Math.hypot(own.x - T.hx, own.z - T.hz) > 4.5) T.go = 1; if (T.go && now - T.at > 600) { T.go = 0; T.hx = own.x; T.hz = own.z; } }
        if (T.go && !(m.callT > now)) { m.hold = null; m.setT = now + 3500; }
        const ang = T.a + (slot % 2 ? -1 : 1) * (slot < 2 ? 2 : 2.7), rr = slot < 2 ? 2.7 : 3.6; let tx = own.x + Math.sin(ang) * rr, tz = own.z + Math.cos(ang) * rr;
        if (m.hold) { tx = m.hold.x; tz = m.hold.z; }
        let dx = tx - m.x, dz = tz - m.z;
        if (!m.hold) for (const q of pets) if (q !== m) { const ex = m.x - q.x, ez = m.z - q.z, e = Math.hypot(ex, ez); if (e < 1.8) { const k = (1.8 - e) * 1.5; dx += (e ? ex / e : Math.cos(m.id)) * k; dz += (e ? ez / e : Math.sin(m.id)) * k; } }
        const d = Math.hypot(dx, dz) || 1, call = m.callT > now;
        if (!T.go && !m.hold && (d < .8 || now > (m.setT || 0))) m.hold = { x: m.x, z: m.z };
        if (d > (m.hold ? call ? .4 : 1.1 : .6)) { vx = dx / d; vz = dz / d; spd = Math.min(call ? 8 : own.mv ? 9 : 6, Math.max(call ? 1.5 : 0, d * 1.8)); m.st = d > 4 ? 2 : 1; }
        else { m.st = m.kind === 5 ? 4 : 0; m.ry = wrap(m.ry + wrap(Math.atan2(own.x - m.x, own.z - m.z) - m.ry) * Math.min(1, dt * 4)); }
        if (m.sep) { m.hold = null; m.setT = now + 1200; if (spd < 3.5) { const ex = own.x - m.x, ez = own.z - m.z, e = Math.hypot(ex, ez) || 1; vx = ex / e; vz = ez / e; spd = 3.5; m.st = 2; } } // хозяин за стеной — идёт к нему в обход
        m.to = { x: own.x, z: own.z, y: own.y, slot: [tx, tz] };
        }
      } else if (m.task && m.task.until > now && (tv = this.doTask(m, dt, now))) { [vx, vz, spd] = tv; const T = m.task; if (T && spd) m.to = T.k === 'goto' ? { x: T.x, z: T.z, y: T.y ?? this.W.ground(T.x, T.z) } : T.tgt ? this.mobs.get(T.tgt) || this.byId(T.tgt) : null;
      } else if (m.kind === 11) { const hv = this.villagerHome(m, now); if (hv) { [vx, vz, spd] = hv; } else { [vx, vz, spd] = this.wander(m, dt, .8); if (!spd) m.st = 0; }
      } else if (m.followUntil > now && this.byId(m.follow)) {
        const p = this.byId(m.follow), dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1;
        if (d > 3 || this.wWallC(m, p, now)) { vx = dx / d; vz = dz / d; spd = Math.min(6, Math.max(2, d * 1.2)); m.st = d > 6 ? 2 : 1; m.to = p; }
      } else [vx, vz, spd] = this.wander(m, dt, m.kind === 2 ? 1.6 : 1.1);
      if (own && !m.stay && !m.gtg) { // питомец застрял за стеной или этажом ниже — догоняет хозяина
        if (now > (m.sepT || 0)) { m.sepT = now + 700; const o = this.W.obsNear(own.x, own.z).filter(q => q.b); m.sep = Math.abs(own.y - m.y) > 1.8 || Math.hypot(own.x - m.x, own.z - m.z) > (m.hold ? 9 : 6) || this.W.mobTrace({ x: m.x, y: m.y, z: m.z }, own.x, own.z, { r: .15, h: .4 }, o, undefined, null, 1.3, null, 1).hit; }
        if (!m.sep || !m.stk || Math.hypot(m.stk.x - m.x, m.stk.z - m.z) > 1.2) m.stk = { x: m.x, z: m.z, t: now };
        else if (now - m.stk.t > 3000) { m.stk = null; if (!own.riding && !own.seat && Math.abs(this.W.support(own.x, own.z, own.y) - own.y) < .5) this.petTp(m, own); }
      }
      if (!m.sleep && now > (m.supT || 0)) { m.supT = now + 500; const y = this.W.support(m.x, m.z, m.y); if (m.y - y > .05 && !this.W.obsNear(m.x, m.z).some(o => o.blk && Math.abs(o.top - m.y) < .05 && mobHits(m.x, m.y - .2, m.z, this.bodyOf(m), o))) m.y = y; } // блок под ногами убрали
      if (spd > 0) this.moveMob(m, vx, vz, spd, dt);
      const SND = { ...VOICE, 0: 'Муу…', 2: 'Мее…', 4: 'Бее…', 11: 'Хорошая погодка!' };
      if (Math.random() < dt * .02 && SND[m.kind] && m.kind !== 13) this.broadcast({ t: 'say', m: m.id, text: SND[m.kind] });
      if (Math.random() < dt * .015 && (m.kind === 3 || m.kind === 10)) this.broadcast({ t: 'say', m: m.id, text: Math.random() < .5 ? 'Ыыыы…' : 'Мозгииии…' });
    }
  }

  birdUp(m, fx, fz, now) { // взлёт: улетает прочь от угрозы
    let dx = m.x - fx, dz = m.z - fz; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const a = Math.atan2(dx, dz) + (Math.random() - .5) * 1.2, r = 25 + Math.random() * 25;
    if (!m.fly) this.broadcast({ t: 'fx', k: 'flap', x: r2(m.x), y: r2(m.y + .3), z: r2(m.z) });
    m.fly = { tx: m.x + Math.sin(a) * r, tz: m.z + Math.cos(a) * r, until: now + 5000 + Math.random() * 6000, alt: 6 + Math.random() * 6 };
  }
  stepBird(m, dt, now, players) {
    const W = this.W;
    if (!m.fly) { // на земле: клюёт, прыгает, озирается; людей боится
      for (const p of players) if (Math.hypot(p.x - m.x, p.z - m.z) < (p.mv ? 7 : 4) && Math.abs(p.y - m.y) < 4) { this.birdUp(m, p.x, p.z, now); break; }
      if (!m.fly && Math.random() < dt / 45) this.birdUp(m, m.x + Math.random() - .5, m.z + Math.random() - .5, now);
    }
    if (m.fly) {
      const f = m.fly; let dx = f.tx - m.x, dz = f.tz - m.z, d = Math.hypot(dx, dz);
      if (now > f.until && W.height(f.tx, f.tz) < .3) { const a = Math.random() * 6.28; f.tx = m.x + Math.cos(a) * 20; f.tz = m.z + Math.sin(a) * 20; f.until = now + 2500; dx = f.tx - m.x; dz = f.tz - m.z; d = Math.hypot(dx, dz); } // на воду не садится
      if (d > 1.2) {
        const sp = now > f.until && d < 6 ? 4 : 9;
        if (!this.moveTo(m, m.x + dx / d * sp * dt, m.z + dz / d * sp * dt, m.y)) {
          f.tx = m.x - dz / d * 6; f.tz = m.z + dx / d * 6; f.until = now + 1500;
        }
        m.ry = Math.atan2(dx, dz);
      } else if (now < f.until) { const a = Math.random() * 6.28; f.tx = m.x + Math.cos(a) * 16; f.tz = m.z + Math.sin(a) * 16; } // кружит
      const gh = W.ground(m.x, m.z), down = now > f.until && d < 9, ty = down ? gh : Math.max(gh, 0) + f.alt + Math.sin(now / 900 + m.id) * .8;
      if (!this.moveTo(m, m.x, m.z, m.y + (ty - m.y) * Math.min(1, dt * (down ? 1.8 : 2.2)))) {
        f.tx = m.x + Math.cos(m.ry) * 7; f.tz = m.z - Math.sin(m.ry) * 7; f.until = now + 1800;
        m.st = 2; return;
      }
      m.st = down ? 6 : 2;
      if (down && d < 1.3 && Math.abs(m.y - gh) < .2 && this.moveTo(m, m.x, m.z, gh)) { m.fly = null; m.st = 0; }
      return;
    }
    m.y = W.ground(m.x, m.z);
    if (now > (m.aiT || 0)) { m.aiT = now + 500 + Math.random() * 1500; const r = Math.random(); m.bst = r < .45 ? 4 : r < .75 ? 1 : 0; m.dir = Math.random() * 6.28; }
    m.st = m.bst || 0;
    if (m.st === 1) { const nx = m.x + Math.sin(m.dir) * 1.3 * dt, nz = m.z + Math.cos(m.dir) * 1.3 * dt; if (W.height(nx, nz) > .2 && this.moveTo(m, nx, nz)) m.ry = m.dir; else m.aiT = 0; }
  }
  // ----- звери, жители и зомби живут своей жизнью -----
  nearMob(m, R, f) { let best = null, bd = R; for (const o of this.mobs.values()) { if (o === m || o.car) continue; const d = Math.hypot(o.x - m.x, o.z - m.z); if (d < bd && f(o)) { bd = d; best = o; } } return best; }
  mobBitten(v, z, now) {
    const say = (mb, text) => this.broadcast({ t: 'say', m: mb.id, text });
    if (v.kind === 11 && !v.guard && Math.random() < .35) {
      this.mobs.delete(v.id); const n = this.spawnMob(3, v.x, v.z); n.wasV = v.name; n.name = 'Зомби-' + v.name; n.v = v.v;
      this.broadcast({ t: 'fx', k: 'zombify', x: r2(v.x), y: r2(v.y + 1.5), z: r2(v.z) }); say(n, 'Мозгииии…');
      return;
    }
    if (v.guard) { v.hpG = (v.hpG ?? 3) - 1; say(v, 'Ай! Не возьмёшь!'); if (v.hpG <= 0) { v.flee = { x: z.x, z: z.z, until: now + 6000 }; v.task = null; v.hpG = 3; } return; }
    say(v, v.kind === 22 ? 'Ауу-у!' : ['Ай! Помогите!', 'Спасите!', 'Зомби!!!'][Math.floor(Math.random() * 3)]);
    v.flee = { x: z.x, z: z.z, until: now + 5000 }; v.task = null;
  }
  birth(m, o, now) {
    if (this.mobs.size >= 96) return;
    const bk = m.kind === 0 || m.kind === 1 ? 2 : m.kind, x = (m.x + o.x) / 2, z = (m.z + o.z) / 2;
    const body = mobBody(bk, false), y = this.W.ground(x, z);
    if (this.W.obsNear(x, z).some(q => mobHits(x, y, z, body, q))) return;
    const b = this.spawnMob(bk, x, z); b.v = m.v; if (bk !== 2) b.baby = now + 600000;
    m.love = o.love = 0; m.loveCd = o.loveCd = now + 120000;
    this.broadcast({ t: 'fx', k: 'hearts', x: r2(x), y: r2(m.y + 1.5), z: r2(z) }); this.broadcast({ t: 'fx', k: 'baby', x: r2(x), y: r2(m.y + 1), z: r2(z) });
    if (VOICE[bk]) this.broadcast({ t: 'say', m: b.id, text: voice(bk) });
    const p = this.byId(m.lover) || this.byId(o.lover); if (p) { this.addXp(p, 6); this.toast(p, 'Родился малыш! +6 опыта'); this.xTrack(p, 'breed'); }
  }
  thinkMob(m, now) {
    if (m.sleep) return; // спящий житель ничего не затевает
    if (m.flee && m.flee.until > now) return;
    if (m.task && m.task.until > now) return;
    m.task = null;
    const W = this.W, R = Math.random(), k = m.kind, say = text => this.broadcast({ t: 'say', m: m.id, text });
    if (!m.guard) { const z = this.nearMob(m, k === 11 ? 9 : 7, o => o.kind === 3 || o.kind === 10 || o.kind === 9); if (z) { m.flee = { x: z.x, z: z.z, until: now + 3000 }; if (R < .3) say(k === 11 ? ['Зомби! Бежим!', 'Помогите!', 'Прячьтесь по домам!'][Math.floor(Math.random() * 3)] : voice(k)); return; } }
    if (m.guard) { const z = this.nearMob(m, 16, o => HOST.has(o.kind) && o.kind !== 8); if (z) { m.task = { k: 'attack', tgt: z.id, until: now + 10000 }; if (R < .5) say(['За деревню!', 'Стой, нежить!', 'Я защищу вас!'][Math.floor(Math.random() * 3)]); return; } }
    if (PREY[k] && (m.chaseCd || 0) < now && R < .35) { const o = this.nearMob(m, 14, q => PREY[k].includes(q.kind) && !q.owner && !q.rider); if (o) { m.task = { k: 'chase', tgt: o.id, until: now + 7000 }; return; } }
    if (m.love > now) { const sp = q => q === 1 ? 0 : q; const o = this.nearMob(m, 16, q => q.love > now && sp(q.kind) === sp(k)); if (o) { m.task = { k: 'mate', tgt: o.id, until: now + 8000 }; return; } }
    if (k === 2 || m.baby > now) { const o = this.nearMob(m, 25, q => (k === 2 ? q.kind === 0 : q.kind === k && !(q.baby > now))); if (o && Math.hypot(o.x - m.x, o.z - m.z) > 3) { m.task = { k: 'near', tgt: o.id, d: 2.5, until: now + 5000 }; return; } }
    if (m.home) { const t = W.townOf(m.x, m.z); if (!t || t.id !== m.home || Math.hypot(t.x - m.x, t.z - m.z) > t.R) { const [rx, rz] = m.home.split(',').map(Number), tt = W.townOf(rx * W.REG + 1, rz * W.REG + 1); if (tt) { m.task = { k: 'goto', x: tt.x + (Math.random() - .5) * 10, z: tt.z + (Math.random() - .5) * 10, until: now + 12000 }; return; } } }
    if (k === 11 && R > .2 && R < .225 && !m.guard && (m.mutT || 0) < now && [...this.players.values()].some(p => Math.hypot(p.x - m.x, p.z - m.z) < 14)) { m.mutT = now + 40000; say(pick(VMUTTER)); }
    if (k === 11 && R < .2) { const o = this.nearMob(m, 14, q => q.kind === 11 && !q.task && !(q.flee && q.flee.until > now)); if (o) { m.task = { k: 'talk', tgt: o.id, until: now + 9000 }; o.task = { k: 'wait', tgt: m.id, until: now + 9000 }; return; } }
    if (k === 11 && R > .8) { const o = this.nearMob(m, 12, q => !HOST.has(q.kind) && q.kind !== 11 && q.kind !== 15 && q.kind !== 1); if (o) { m.task = { k: 'pet', tgt: o.id, until: now + 8000 }; return; } }
    if (k === 22 && R < .25) { const o = this.nearMob(m, 15, q => q.kind === 11); if (o) { m.task = { k: 'near', tgt: o.id, d: 2, until: now + 8000 }; return; } }
    if ([0, 4, 6, 7, 14, 16, 18, 5, 20].includes(k) && R < .3) { const o = this.nearMob(m, 22, q => q.kind === k); if (o && Math.hypot(o.x - m.x, o.z - m.z) > 6) { m.task = { k: 'near', tgt: o.id, d: 4, until: now + 5000 }; return; } }
  }
  doTask(m, dt, now) {
    const t = m.task, say = text => this.broadcast({ t: 'say', m: m.id, text });
    if (t.k === 'goto') {
      const dx = t.x - m.x, dz = t.z - m.z, d = Math.hypot(dx, dz);
      if (d < 1.2) { const p = t.back ? this.byId(t.back) : null; m.task = p ? { k: 'bring', tgt: p.id, until: now + 15000 } : null; return [0, 0, 0]; }
      m.st = t.back ? 2 : 1; return [dx / d, dz / d, t.back ? 7 : 1.8];
    }
    if (t.k === 'bring') {
      const p = this.byId(t.tgt); if (!p) { m.task = null; return null; }
      const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz) || 1;
      if (d < 1.8) { m.task = null; say('Гав! *принёс палку*'); this.broadcast({ t: 'fx', k: 'hearts', x: r2(m.x), y: r2(m.y + 1.2), z: r2(m.z) }); this.addXp(p, 1); return [0, 0, 0]; }
      m.st = 2; return [dx / d, dz / d, 6.5];
    }
    const o = this.mobs.get(t.tgt); if (!o) { m.task = null; return null; }
    const dx = o.x - m.x, dz = o.z - m.z, d = Math.hypot(dx, dz) || 1, face = () => { m.ry = Math.atan2(dx, dz); };
    if (t.k === 'chase') {
      if (d > 22) { m.task = null; return null; }
      if (d < 1.2) {
        m.task = null; m.chaseCd = now + 25000; o.flee = { x: m.x, z: m.z, until: now + 5000 };
        this.broadcast({ t: 'say', m: o.id, text: (VOICE[o.kind] ? voice(o.kind) : 'Ой') + '!' }); say(m.kind === 22 ? 'Гав-гав!' : m.kind === 21 ? 'Мяу! Почти поймал…' : m.kind === 15 ? 'Ррр! Отдай банан!' : 'Эх, убежал!');
        this.broadcast({ t: 'fx', k: 'feathers', x: r2(o.x), y: r2(o.y + .8), z: r2(o.z) }); return [0, 0, 0];
      }
      if (d < 9 && !(o.flee && o.flee.until > now + 300)) { o.flee = { x: m.x, z: m.z, until: now + 1200 }; if (Math.random() < .15) this.broadcast({ t: 'say', m: o.id, text: o.kind === 21 ? 'Ш-ш-ш!' : o.kind === 19 ? 'У-у-а-а!' : VOICE[o.kind] ? voice(o.kind) : 'Ой!' }); }
      m.st = 2; return [dx / d, dz / d, { 12: 6.4, 21: 6.2, 22: 6.6, 15: 4.8 }[m.kind] || 6];
    }
    if (t.k === 'attack') {
      if (d > 24) { m.task = null; return null; }
      if (d < 1.7) {
        face();
        if (now > (m.atk || 0)) { m.atk = now + 1100; m.st = 3; this.broadcast({ t: 'matk', id: m.id }); this.damageMob(o, 18, null, dx / d, dz / d); if (!this.mobs.has(o.id)) { say('Готово! Здесь безопасно'); m.task = null; } }
        return [0, 0, 0];
      }
      m.st = 2; return [dx / d, dz / d, 4.2];
    }
    if (t.k === 'mate') { if (!(m.love > now) || !(o.love > now)) { m.task = null; return null; } if (d < 2) { this.birth(m, o, now); m.task = o.task = null; return [0, 0, 0]; } m.st = 1; return [dx / d, dz / d, 2.2]; }
    if (t.k === 'near') { if (d < (t.d || 2.5)) { m.task = null; return [0, 0, 0]; } m.st = d > 8 ? 2 : 1; return [dx / d, dz / d, d > 8 ? 4.5 : 2]; }
    if (t.k === 'wait') { face(); m.st = 0; return [0, 0, 0]; }
    if (t.k === 'talk') {
      if (d > 2.2) { m.st = 1; return [dx / d, dz / d, 1.8]; }
      face(); m.st = 0;
      if (!t.said) { const L = pick(TALK), len = 2600 * L.length; t.said = 1; t.until = now + len; m.task.until = now + len; o.task = { k: 'wait', tgt: m.id, until: now + len }; say(L[0]); L.slice(1).forEach((text, i) => setTimeout(() => { const who = i % 2 ? m : o; if (this.mobs.has(who.id)) this.broadcast({ t: 'say', m: who.id, text }); }, 2600 * (i + 1))); }
      return [0, 0, 0];
    }
    if (t.k === 'pet') {
      if (d > 1.8) { m.st = 1; return [dx / d, dz / d, 1.8]; }
      face(); m.task = null; say(PETL[o.kind] || 'Хороший зверь!'); this.broadcast({ t: 'fx', k: 'hearts', x: r2(o.x), y: r2(o.y + 1.4), z: r2(o.z) });
      if (VOICE[o.kind]) setTimeout(() => this.mobs.has(o.id) && this.broadcast({ t: 'say', m: o.id, text: voice(o.kind) }), 1200);
      o.task = { k: 'wait', tgt: m.id, until: now + 2500 };
      return [0, 0, 0];
    }
    m.task = null; return null;
  }
  lookAround(me, now) {
    const W = this.W, t = W.townAt(me.x, me.z);
    if (me.role === 19 && t && now - (me.cd.mayor || 0) > 90000) { me.cd.mayor = now; if (this.gain(me, 'job', 1)) this.toast(me, 'Мэр: жители платят налог — +1 кристалл'); }
    if (me.role === 20) {
      me.seen = me.seen || new Set(); const bi = W.biomeAt(me.x, me.z);
      for (const k of ['b' + bi, t ? 't' + t.id : null]) if (k && !me.seen.has(k)) { me.seen.add(k); if (me.seen.size > 1) { this.addXp(me, 3); if (this.gain(me, 'look', 2)) this.toast(me, k[0] === 't' ? 'Исследователь: новое поселение! +2 кристалла' : 'Исследователь: новый край — ' + W.BIOMES[bi].name + '! +2 кристалла'); } }
    }
    if (this.tagG && (now > this.tagG.until || !this.byId(this.tagG.it))) { const it = this.byId(this.tagG.it); this.sys(`Салки окончены! Водил(а) в конце: ${it ? it.name : '—'}`); this.tagG = null; this.broadcast({ t: 'tag', it: 0 }); }
  }
  // Ночью жители (кроме стражи) идут домой, ложатся спать и гасят свет; утром выходят.
  villagerHome(m, now) {
    const W = this.W;
    if (m.guard || !this.night()) { m.homeIn = 0; if (m.sleep) this.wakeVillager(m); return null; }
    if (m.sleep) { m.st = 7; return [0, 0, 0]; }
    const t = W.townOf(m.x, m.z); if (!t) return null;
    let h = m.bed && t.houses.find(q => q.id === m.bed);
    if (!h) { // свободный дом поближе: одна кровать — один житель
      const cnt = new Map(); for (const o of this.mobs.values()) if (o.kind === 11 && o.bed) cnt.set(o.bed, (cnt.get(o.bed) || 0) + 1);
      let best = null, bd = 1e9; for (const q of t.houses) { if (W.noHouse().has(q.id) || (cnt.get(q.id) || 0) >= 1) continue; /* одна кровать — один житель */ const d = Math.hypot(q.door[0] - m.x, q.door[1] - m.z); if (d < bd) { bd = d; best = q; } }
      if (!best) return null; h = best; m.bed = h.id; m.homeT = now;
    }
    const [ox, oz] = h.door, d = Math.hypot(ox - m.x, oz - m.z);
    const hx = (h.x0 + h.x1) / 2, hz = (h.z0 + h.z1) / 2, hd = Math.hypot(hx - m.x, hz - m.z);
    if (!m.homeIn && d <= 1.3) m.homeIn = now;
    if (!m.homeIn && now - (m.homeT || now) < 45000) { m.st = 1; m.to = { x: ox, z: oz, y: W.ground(ox, oz) }; return [(ox - m.x) / d, (oz - m.z) / d, 1.7]; }
    if (m.homeIn && hd > 1 && now - m.homeIn < 9000) { m.st = 1; m.to = { x: hx, z: hz, y: h.fy }; return [(hx - m.x) / hd, (hz - m.z) / hd, 1.7]; }
    // зашёл: ложится в свою кровать головой на подушку (кровать — как в buildHouse на клиенте)
    const cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2, vert = h.side < 2;
    const bx = cx + (vert ? 0 : -((h.x1 - h.x0) / 2 - .9)), bz = cz + (vert ? -((h.z1 - h.z0) / 2 - .9) : 0);
    m.x = bx + (vert ? .78 : 0); m.z = bz + (vert ? 0 : .78); m.y = (h.fl === 2 ? h.upper : h.fy) + .53; m.ry = vert ? Math.PI / 2 : 0;
    m.sleep = true; m.st = 7; m.task = null; m.homeIn = 0; m.wgo = null;
    const key = h.id + '/0';
    if (!this.houseLights.has(key)) { this.houseLights.set(key, false); this.vDark.add(key); this.broadcast({ t: 'houseLight', key, on: false }); }
    return [0, 0, 0];
  }
  wakeVillager(m) {
    m.sleep = false; m.st = 0;
    const t = this.W.townOf(m.x, m.z), h = t && t.houses.find(q => q.id === m.bed);
    if (h) { m.x = (h.x0 + h.x1) / 2; m.z = (h.z0 + h.z1) / 2; m.y = h.fy; m.wgo = { x: h.door[0], z: h.door[1], y: this.W.ground(h.door[0], h.door[1]), until: Date.now() + 12000 }; m.homeIn = 0; const key = h.id + '/0';
      if (this.vDark.has(key) && ![...this.mobs.values()].some(o => o !== m && o.sleep && o.bed === h.id)) { this.vDark.delete(key); this.houseLights.delete(key); this.broadcast({ t: 'houseLight', key, on: null }); } }
    m.homeT = 0;
  }
  wander(m, dt, sp) {
    m.turnT -= dt;
    if (m.turnT <= 0) { m.turnT = 2 + Math.random() * 5; m.walk = Math.random() < .55; m.dir = Math.random() * 6.28; }
    if (!m.walk) { m.st = m.kind === 3 ? 0 : 4; return [0, 0, 0]; }
    m.st = 1;
    return [Math.sin(m.dir), Math.cos(m.dir), sp];
  }

  // ----- здоровье -----
  hurt(p, dmg, dx, dz, why, knock = 1) {
    if (p.hand === 'shield' && why !== 'hunger' && why !== 'lava' && why !== 'climate') { this.wear(p, 'shield'); dmg = Math.ceil(dmg * .45); knock *= .4; if (Math.random() < .5) this.broadcast({ t: 'fx', k: 'clang', x: p.x, y: p.y + 1.2, z: p.z }); }
    if (!p || p.jailUntil > Date.now()) return;
    if (p.role === 18 && ['zombie', 'bite', 'bull', 'ghost', 'bone'].includes(why)) dmg *= .5;
    if (p.role === 15 && (why === 'storm' || why === 'meteor' || why === 'lava')) dmg *= .3;
    dmg = Math.round(this.armCut(p, dmg, why, dx, dz) * 10) / 10; if (!(dmg > 0)) return;
    p.hp -= dmg; p.hurtT = Date.now();
    this.broadcast({ t: 'hurt', id: p.id, dx: r2(dx), dz: r2(dz), k: knock });
    if (p.hp <= 0) this.faint(p, why); else this.sendHp(p);
  }
  // готовка занимает время (у повара — быстрее); продукты уже на огне
  cookLater(me, s, label, give) {
    if (me.role === 7) s *= .6;
    me.cookUntil = Date.now() + s * 1000;
    this.toast(me, `Готовится: ${label} — ${Math.round(s)} с…`);
    this.sendTo(me, { t: 'cookT', s, l: label });
    setTimeout(() => { me.cookUntil = 0; give(); this.broadcast({ t: 'fx', k: 'steam', x: r2(me.x), y: r2(me.y + 1.5), z: r2(me.z) }); }, s * 1000);
  }
  faint(p, why) {
    this.wakePlayer(p);
    const lose = Math.min(3, Math.floor(p.gems * .2));
    if (lose) { this.setGems(p, p.gems - lose); for (let i = 0; i < lose; i++) this.spawnGemNear(p.x, p.z, .5, 2); }
    this.unride(p);
    if (p.cuffedBy) this.uncuff(p, 'faint');
    if (p.captive) this.uncuff(this.byId(p.captive), 'faint');
    if (p.fish) { p.fish = null; this.broadcast({ t: 'fishing', id: p.id, on: 0 }); }
    let infected = false;
    if (p.role === 8) { p.role = 0; this.broadcast({ t: 'role', id: p.id, r: 0 }); }
    else if ((why === 'zombie' || why === 'bite') && Math.random() < .35 && !p.wanted && !p.cuffedBy) { p.role = 8; infected = true; this.broadcast({ t: 'role', id: p.id, r: 8 }); }
    p.hp = 100; p.food = Math.max(p.food, 50);
    const bd = p.prof.bed && p.prof.bed[this.seed], bb = bd && this.blocks.get(this.bkey(bd[0], bd[1], bd[2]));
    let home = false;
    if (bb && bb.k === 16) { // очнуться у своей кровати: ищем свободное место рядом
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0, 0]]) {
        const gx = bd[0] + dx, gz = bd[2] + dz;
        if ((dx || dz) && (this.blocks.get(this.bkey(gx, bd[1], gz)) || this.blocks.get(this.bkey(gx, bd[1] + 1, gz)))) continue;
        p.x = (gx + .5) * BS; p.z = (gz + .5) * BS; p.y = Math.max(this.W.ground(p.x, p.z), bd[1] * BS + (dx || dz ? 0 : BS)); home = true; break;
      }
    } else if (bd) { delete p.prof.bed[this.seed]; profDirty = true; this.sendTo(p, { t: 'bed', b: null }); this.toast(p, 'Твоей кровати больше нет — очнулся(лась) на площади'); }
    if (!home) { const a = Math.random() * 6.28; p.x = Math.cos(a) * 3.5; p.z = Math.sin(a) * 3.5; p.y = this.W.ground(p.x, p.z); }
    else this.toast(p, 'Ты очнулся(лась) у своей кровати');
    this.sendTo(p, { t: 'tp', x: p.x, z: p.z, y: home ? p.y + .2 : undefined });
    this.sendHp(p);
    this.broadcast({ t: 'faint', id: p.id, why, infected });
    const cause = { zombie: 'зомби', bite: 'укус зомби', bull: 'бык', hunger: 'голод', storm: 'буря', lava: 'лава', hit: 'охотник', tornado: 'торнадо', skeleton: 'скелет', snowball: 'снежный великан', cannon: 'пушечное ядро', kraken: 'кракен', crash: 'авария', trap: 'ловушка', guard: 'хранитель', fall: 'падение', ghost: 'призрак', meteor: 'метеорит', climate: 'непогода', drown: 'нехватка воздуха' }[why] || 'усталость';
    this.sys(`${p.name} теряет силы (${cause}) и приходит в себя у костра` + (infected ? '. Заражение — теперь это зомби!' : ''));
  }

  add(ws, me) {
    const W = this.W, a = Math.random() * Math.PI * 2;
    Object.assign(me, { x: Math.cos(a) * 3.2, z: Math.sin(a) * 3.2, room: this, ws, role: 0, wanted: 0, cuffedBy: 0, captive: 0, jailUntil: 0, vx: 0, vz: 0,
      lastMove: Date.now(), sleep: null, fish: null, struggle: 0, hp: 100, food: 90, foodAcc: 0, riding: 0, gems: me.prof.gems | 0, inv: me.prof.inv, skin: me.prof.skin | 0 });
    me.y = W.ground(me.x, me.z);
    { // вернуть туда, где игрок был в прошлый раз в этом мире
      const sp = me.prof.pos && me.prof.pos[this.seed];
      if (sp && Math.abs(sp.x) <= LIMIT && Math.abs(sp.z) <= LIMIT) {
        const gy = W.ground(sp.x, sp.z);
        me.x = sp.x; me.z = sp.z; me.y = sp.y > gy && sp.y < gy + 40 ? sp.y + .05 : gy; me.back = 1;
      }
    }
    if (![...this.gems.values()].some(g => Math.hypot(g.x - me.x, g.z - me.z) < 90)) this.spawnGemNear(me.x, me.z, 30, 70, 1);
    this.players.set(ws, me);
    send(ws, {
      t: 'welcome', id: me.id, seed: this.seed, me: pub(me), nh: [...W.noHouse()], tag: this.tagG ? [this.tagG.it, this.tagG.until] : 0,
      players: [...this.players.values()].filter(p => p !== me).map(pub),
      chat: this.chatLog, flowers: this.flowers, gems: [...this.gems.values()], score: this.score, lb: this.leaderboard(),
      flood: r2(W.water()), weather: this.weather, blocks: [...this.blocks.values()].map(b => this.bpub(b)), crops: [...this.crops.values()].map(c => this.cpub(c)), blood: this.blood, ev: this.evPub(),
      treasure: me.prof.treasure && me.prof.treasure.w === this.seed ? me.prof.treasure : null, acc: me.prof.acc, xp: me.prof.xp,
      grass: [...this.grassT].filter(([, until]) => until > Date.now()).map(([key, until]) => [key, until - Date.now()]),
      houseLights: [...this.houseLights],
      inv: me.inv, hp: me.hp, food: me.food, skins: me.prof.skins, uid: me.uid, tools: me.prof.tools, dur: me.prof.dur, tn: me.prof.tn, drops: [...this.drops.values()], bush: [...this.bushT].filter(([, t]) => t > Date.now()).map(([k, t]) => [k, t - Date.now()]), bk: me.prof.bk ?? -1, bed: (me.prof.bed || {})[this.seed] || null,
      paths: [...this.paths],
      digAge: [...this.digT].map(([k, t]) => [...k.split(',').map(Number), Math.round((Date.now() - t) / 1000)]),
      day: this.dayPh(), dayLen: DAY_LEN, digs: [...this.W.digs].map(([k, v]) => [...k.split(',').map(Number), v]), felled: [...this.felled.keys()], cleared: [...this.cleared], fluids: this.flPub(), hs: this.hsPub(), chests: [...this.chests.values()],
    });
    this.broadcast({ t: 'join', p: pub(me) }, ws);
    this.broadcast({ t: 'lb', lb: this.leaderboard() });
    this.sys(`${me.name} — теперь здесь`);
    if (me.back) { me.back = 0; setTimeout(() => this.toast(me, "Ты там же, где был в прошлый раз"), 1500); }
  }
  savePos(me) {
    if (!me || !me.prof || !isFinite(me.x) || !isFinite(me.z) || me.y < -20 || me.jailUntil > Date.now()) return; // в пещере и в камере не запоминаем
    const pos = me.prof.pos || (me.prof.pos = {}), old = pos[this.seed];
    if (old && Math.abs(old.x - me.x) < .3 && Math.abs(old.z - me.z) < .3) return;
    delete pos[this.seed]; pos[this.seed] = { x: r2(me.x), y: r2(me.y), z: r2(me.z) };
    const keys = Object.keys(pos); while (keys.length > 12) delete pos[keys.shift()];
    profDirty = true;
  }
  remove(ws) {
    const me = this.players.get(ws);
    if (!me) return;
    this.savePos(me);
    if (me.captive) this.uncuff(this.byId(me.captive), 'left');
    if (me.cuffedBy) this.uncuff(me, 'left');
    this.unride(me);
    this.players.delete(ws);
    this.hsLeave(me);
    if (!this.players.size) this.emptySince = Date.now();
    this.broadcast({ t: 'leave', id: me.id });
    this.broadcast({ t: 'lb', lb: this.leaderboard() });
    this.sys(`${me.name} покидает этот мир`);
  }

  // ----- полицейские и воры -----
  uncuff(p, why) {
    if (!p || !p.cuffedBy) return;
    const cop = this.byId(p.cuffedBy);
    if (cop) cop.captive = 0;
    p.cuffedBy = 0; p.struggle = 0;
    this.broadcast({ t: 'uncuff', id: p.id, why });
  }
  jail(p, cop) {
    const S = this.W.station, now = Date.now();
    const secs = 30 + p.wanted * 5;
    cop.captive = 0; p.cuffedBy = 0; p.struggle = 0;
    p.jailUntil = now + secs * 1000;
    p.x = (S.cell.x0 + S.cell.x1) / 2; p.z = S.cell.z0 + 0.6 + Math.random() * (S.cell.z1 - S.cell.z0 - 1.2); p.y = this.W.ground(p.x, p.z);
    this.gain(cop, 'cop', 2 + p.wanted);
    p.wanted = 0;
    this.broadcast({ t: 'wanted', id: p.id, w: 0 });
    this.sendTo(p, { t: 'tp', x: p.x, z: p.z });
    this.broadcast({ t: 'jail', id: p.id, by: cop.id, secs });
    this.sys(`Полиция: ${p.name} — в камере на ${secs} с. Задержание: ${cop.name}`);
  }
  unjail(p, why) {
    const S = this.W.station;
    p.jailUntil = 0;
    p.x = S.out.x; p.z = S.out.z + (Math.random() - .5) * 3; p.y = this.W.ground(p.x, p.z);
    this.sendTo(p, { t: 'tp', x: p.x, z: p.z });
    this.broadcast({ t: 'unjail', id: p.id, why });
  }

  bedState(p) {
    this.broadcast({ t: 'rest', id: p.id, on: !!p.sleep, x: p.x, y: p.y, z: p.z, ry: p.ry });
  }
  wakePlayer(p, stand = false) {
    if (!p.sleep) return;
    if (stand) {
      const dx = Math.cos(p.ry), dz = -Math.sin(p.ry), obs = this.W.obsNear(p.x, p.z);
      for (const side of [1, -1]) {
        const x = p.x + dx * BS * side, z = p.z + dz * BS * side;
        let y = this.W.ground(x, z);
        for (const o of obs) if (o.blk && x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && o.top <= p.y + .15) y = Math.max(y, o.top);
        if (Math.abs(y - p.y) > 1.5 || this.W.lavaAt(x, z) || collide(x, z, .38, y + .02, obs).hit) continue;
        if ([...this.players.values()].some(q => q !== p && Math.hypot(q.x - x, q.z - z) < .8 && Math.abs(q.y - y) < 1.7)) continue;
        Object.assign(p, { x, y, z }); break;
      }
    }
    p.sleep = null; p.lastMove = Date.now(); p.mv = p.vx = p.vz = 0;
    this.bedState(p);
  }
  handle(ws, me, m, now) {
    const W = this.W, ball = this.ball;
    const cool = (k, ms) => { if (now - (me.cd[k] || 0) < ms) return false; me.cd[k] = now; return true; };
    const locked = me.cuffedBy || me.jailUntil > now;
    if (me.sleep && m.t !== 'chat') {
      if (m.t === 'act' && m.a === 'wake' && cool('wake', 150)) this.wakePlayer(me, true);
      return;
    }
    switch (m.t) {
      case 'move': {
        if (me.cuffedBy) return;
        let x = num(m.x, -LIMIT, LIMIT), z = num(m.z, -LIMIT, LIMIT), y = num(m.y, -95, 120), ry = num(m.ry, -10, 10);
        if (x === null || z === null || y === null || ry === null) return;
        if (me.riding) {
          const mob = this.mobs.get(me.riding);
          if (mob && mob.rider === me.id) {
            const V = isVeh(mob.kind) && VEH[mob.kind], ox = mob.x, oz = mob.z;
            const request = Math.hypot(x - ox, z - oz);
            const boost = V && mob.kind === 28 && mob.fuel > 0 && !!m.n2;
            let limited = false;
            if (V) {
              // Запас на сетевой джиттер. Пустой бак нельзя обойти частыми малыми пакетами.
              const elapsed = Math.max(0, now - (mob.driveAt ?? now)) / 1000;
              const empty = V.fuel && mob.fuel <= 0 && !V.air;
              const cap = V.spd * (1 + .1 * (mob.tu ? mob.tu.e : 0)) * (empty ? .26 : 1.5 * (boost || mob.nitro > now ? 1.7 : mob.kind === 29 ? 1.2 : 1));
              mob.driveAt = now;
              mob.driveBudget = Math.min(cap * .45, (mob.driveBudget || 0) + cap * elapsed);
              if (request <= 16 && request > mob.driveBudget + .015) {
                const f = mob.driveBudget / request;
                x = ox + (x - ox) * f; z = oz + (z - oz) * f; limited = true;
              }
            }
            const reached = V && V.air ? this.xAirMove(mob, x, y - seatHeight(mob.kind), z, request, now) && !limited : request <= (V ? 16 : 12) &&
              this.moveTo(mob, x, z, undefined, V ? null : (x, z) => W.height(x, z) < .1, V ? V.step || 1.3 : 1.3, !!V, V ? 0 : 1) && !limited;
            if (V) {
              const d = Math.hypot(mob.x - ox, mob.z - oz);
              mob.driveBudget -= d;
              if (d > 0 || Math.abs(wrap(ry - mob.ry)) > .005) this.blocksDirty = true;
              if (d > 0) this.trDrive(mob, me, d);
              if (V.fuel && mob.fuel > 0 && d > 0) {
                const before = this.fuelPercent(mob);
                // За реально пройденное расстояние. 100 единиц на 20 км, нитро расходует в 2,5 раза больше.
                mob.fuel = Math.max(0, mob.fuel - d * (boost ? .0125 : .005) * (me.skF || 1));
                const f = this.fuelPercent(mob);
                if (f !== before) this.sendTo(me, { t: 'fuel', id: mob.id, f });
                if (!mob.fuel) this.toast(me, 'Бензин кончился! Заправь канистрой или на бензоколонке');
              }
              if (boost && mob.fuel > 0) mob.nitro = now + 400;
              if (!mob.fuel) mob.nitro = 0;
            }
            if (V) mob.air = int(m.j, 0, 60) || 0;
            mob.ry = wrap(ry); x = mob.x; z = mob.z; y = mob.y + seatHeight(mob.kind);
            if (!reached) this.sendTo(me, { t: 'ridePos', id: mob.id, x, y, z });
          }
        }
        if (me.seat) { const car = this.mobs.get(me.seat); if (!car) this.unseat(me); else if (Math.hypot(x - car.x, z - car.z) > 6) { x = car.x; z = car.z; y = car.y + seatHeight(car.kind); } }
        const dt = (now - me.lastMove) / 1000;
        if (dt > 0.02 && dt < 0.5) { me.vx = num((x - me.x) / dt, -20, 20); me.vz = num((z - me.z) / dt, -20, 20); }
        Object.assign(me, { x, y, z, ry: wrap(ry), mv: m.mv ? 1 : 0, lastMove: now });
        if (this.ev && this.ev.k === 'ctf') this.ctfMove(me);
        if (now - (me.cd.look || 0) > 2000) { me.cd.look = now; this.lookAround(me, now); }
        // Движение во сне отсечено до обработки координат.
        if (me.jailUntil > now) { const c = W.station.cell; me.x = Math.max(c.x0, Math.min(c.x1, me.x)); me.z = Math.max(c.z0, Math.min(c.z1, me.z)); }
        if (me.fish && Math.hypot(me.x - me.fish.sx, me.z - me.fish.sz) > 1) { me.fish = null; this.broadcast({ t: 'fishing', id: me.id, on: 0 }); }
        if (this.hs.ph !== 'idle' && this.hs.ph !== 'lobby' && (this.hs.hide.has(me.id) || this.hs.seek.has(me.id)) && Math.hypot(me.x, me.z) > 75) { me.x *= .9; me.z *= .9; this.sendTo(me, { t: 'tp', x: me.x, z: me.z }); this.toast(me, 'Прятки идут в радиусе 75 м от костра'); }
        break;
      }
      case 'chat': {
        const text = censor(clean(m.text, 120));
        if (!text || !cool('chat', 700)) return;
        this.pushChat({ t: 'chat', id: me.id, name: me.name, text });
        break;
      }
      case 'lh': me.lh = m.v ? 1 : 0; this.broadcast({ t: 'lh', id: me.id, v: me.lh }); break; // рука с предметом
      case 'emote':
        if ([1, 2, 3, 4, 21, 22, 23, 24, 25, 26].includes(m.e) || Number.isInteger(m.e) && m.e >= 28 && m.e <= 59) { if (!cool('emote', 300)) break; this.broadcast({ t: 'emote', id: me.id, e: m.e }); if (DANCES.has(m.e)) me.danceT = now; }
        break;
      case 'kick': {
        const dx = num(m.dx, -1, 1), dz = num(m.dz, -1, 1);
        if (dx === null || dz === null || ball.frozen > 0 || locked || !cool('kick', 250)) return;
        if (Math.hypot(ball.x - me.x, ball.z - me.z) > 2.4 || Math.abs(ball.y - me.y - .6) > 2) return;
        const l = Math.hypot(dx, dz) || 1;
        ball.vx = dx / l * 17 + me.vx * .3; ball.vz = dz / l * 17 + me.vz * .3; ball.vy = 6;
        ball.kicker = me.name;
        this.broadcast({ t: 'anim', id: me.id, e: 15 });
        break;
      }
      case 'hit': { // удар: зомби, игрок-зомби; зомби-игрок кусает
        const WP = WEAPON[this.hasTool(me, me.hand) && WEAPON[me.hand] ? me.hand : ''];
        if (locked || me.riding || now - (me.cd.hit || 0) < WP[2] - 80) return; // сеть доставляет удары неровно: чуть раньше срока — не потеря
        me.cd.hit = Math.max(now, (me.cd.hit || 0) + WP[2]);
        const C = this.fCombo(me, !!m.h, now, WP[2]); if (!C) return;
        if (num(m.ry, -10, 10) !== null) me.ry = wrap(m.ry);
        const fx = Math.sin(me.ry), fz = Math.cos(me.ry);
        const front = (x, z, maxD) => { const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); return d < maxD && (dx * fx + dz * fz) / (d || 1) > -.3 ? d : 0; };
        this.broadcast({ t: 'x', k: 'atk', id: me.id, n: C.n, h: me.hand && WEAPON[me.hand] ? me.hand : '' });
        if (this.tagG && this.tagG.it === me.id && now < this.tagG.until) { const b = this.nearest(me, 2.4, p => p.id !== this.tagG.prev || now - this.tagG.at > 4000); if (b) { this.tagG.prev = me.id; this.tagG.at = now; this.tagG.it = b.id; this.broadcast({ t: 'tag', it: b.id, until: this.tagG.until }); this.toast(b, 'Тебя осалили! Теперь водишь ты — F рядом с игроком'); this.addXp(me, 1); return; } }
        if (this.hs.ph === 'seek' && this.hs.seek.has(me.id)) {
          const b = this.nearest(me, 2.6, p => this.hs.hide.has(p.id));
          if (b) return this.hsFound(b, me);
        }
        if (this.hs.hide.has(me.id)) return;
        if (me.role === 8) {
          const b = this.nearest(me, 2.4, p => p.role !== 8 && !(p.jailUntil > now));
          if (b) { const dx = b.x - me.x, dz = b.z - me.z, d = Math.hypot(dx, dz) || 1; this.hurt(b, 12, dx / d, dz / d, 'bite', 1.2); }
          return;
        }
        let best = null, bp = null, bd = WP[1];
        // Кого бьём: сначала того, в кого целится игрок, потом врага перед собой и только потом зверя прямо по курсу. Питомцев, машины и жителей не задеваем
        const cosTo = q => { const x = q.x - me.x, z = q.z - me.z, d = Math.hypot(x, z); return d < .6 ? 1 : (x * fx + z * fz) / d; }, gap = q => Math.hypot(q.x - me.x, q.z - me.z) - (q.rad || 0);
        const bad = q => HOST.has(q.kind) || q.kind === 40 || q.thief || q.rage > now, can = q => !q.owner && !q.rider && !q.car && !isVeh(q.kind) && (q.kind !== 11 || q.thief) && Math.abs(q.y - me.y) < 2 + (q.rad || 0);
        const tg = m.tg ? this.mobs.get(m.tg | 0) : null; if (tg && can(tg) && gap(tg) < WP[1] + (bad(tg) ? 1.2 : .4) && cosTo(tg) > .1) { best = tg; bd = Math.max(.01, gap(tg)); }
        for (const foe of m.tg === -1 ? [true] : [true, false]) if (!best) for (const q of this.mobs.values()) if (can(q) && bad(q) === foe && gap(q) < bd && cosTo(q) > (foe ? 0 : .6)) { best = q; bd = Math.max(.01, gap(q)); }
        for (const p of this.players.values()) { if (p === me || p.role !== 8 || cosTo(p) < .2) continue; const d = front(p.x, p.z, bd); if (d) { bd = d; bp = p; best = null; } }
        const tx = bp ? bp.x : best ? best.x : 0, tz = bp ? bp.z : best ? best.z : 0, dx = tx - me.x, dz = tz - me.z, d = Math.hypot(dx, dz) || 1;
        const mul = me.role === 3 ? 1.6 : me.role === 18 ? 1.35 : 1, dmg = Math.round(WP[0] * mul);
        if (bp) this.hurt(bp, Math.round(dmg * .9 * C.mul), dx / d, dz / d, 'hit', 1.5 * WP[3] * C.kb);
        else if (best) { this.fStrike(me, best, dmg, C, dx / d * WP[3], dz / d * WP[3]); this.wpn(me, best, dmg, dx / d, dz / d); }
        if (bp || best) this.wear(me);
        if (C.wide) for (const mob of [...this.mobs.values()]) if (mob !== best && bad(mob) && can(mob) && cosTo(mob) > .1) { const dd = front(mob.x, mob.z, WP[1] + (mob.rad || 0)); if (dd) { const ex = (mob.x - me.x) / dd, ez = (mob.z - me.z) / dd; this.fStrike(me, mob, dmg, C, ex * WP[3], ez * WP[3], C.wide); } }
        if (me.hand === 'hammer') { // молот: ударная волна по всем рядом
          this.broadcast({ t: 'fx', k: 'dust', x: me.x + fx * 1.5, y: me.y + .2, z: me.z + fz * 1.5 });
          for (const mob of this.mobs.values()) if (mob !== best && (HOST.has(mob.kind) || mob.min)) { const dd = front(mob.x, mob.z, WP[1]); if (dd) { const ex = mob.x - me.x, ez = mob.z - me.z, el = Math.hypot(ex, ez) || 1; this.damageMob(mob, Math.round(dmg * .6), me, ex / el * 2, ez / el * 2); } }
        }
        break;
      }
      case 'pick': {
        const g = this.gems.get(m.id);
        if (!g || g.h || Math.hypot(g.x - me.x, g.z - me.z) > 2.2) return;
        this.gems.delete(g.id);
        this.broadcast({ t: 'gem-', id: g.id, by: me.id });
        this.setGems(me, me.gems + 1);
        break;
      }
      case 'plant': {
        if (locked || !cool('plant', 800) || W.height(me.x, me.z) < 0.1) return;
        const f = [+me.x.toFixed(2), +me.z.toFixed(2), FLOWER_COLORS[Math.floor(Math.random() * FLOWER_COLORS.length)]];
        this.flowers.push(f); if (this.flowers.length > 300) this.flowers.shift();
        this.broadcast({ t: 'flower', f });
        if (me.role === 13 && now - (me.cd.garden || 0) > 30000) { me.cd.garden = now; if (this.gain(me, 'job', 1)) this.toast(me, 'Садовник: +1 кристалл за цветок'); }
        break;
      }
      case 'five': {
        if (!cool('five', 1000)) return;
        const b = this.nearest(me, 2.6);
        this.broadcast({ t: 'five', a: me.id, b: b ? b.id : 0 });
        break;
      }
      case 'push': {
        if (locked || me.riding || !cool('push', 1200)) return;
        const b = this.nearest(me, 2.3, p => !p.cuffedBy && !(p.jailUntil > now) && !p.riding);
        if (b) { const dx = b.x - me.x, dz = b.z - me.z, l = Math.hypot(dx, dz) || 1; this.broadcast({ t: 'push', a: me.id, b: b.id, dx: dx / l, dz: dz / l }); return; }
        for (const mob of this.mobs.values()) if (mob.kind !== 3 && !mob.rider && Math.hypot(mob.x - me.x, mob.z - me.z) < 2.6) { this.broadcast({ t: 'anim', id: me.id, e: 6 }); this.damageMob(mob, 0, me, 0, 0); return; }
        break;
      }
      case 'gift': {
        if (!cool('gift', 800) || me.gems < 1) return;
        const b = this.nearest(me, 2.6);
        if (!b) return;
        this.setGems(me, me.gems - 1); this.setGems(b, b.gems + 1);
        this.broadcast({ t: 'gift', a: me.id, b: b.id });
        break;
      }
      case 'role': {
        const r = m.r;
        if (!Number.isInteger(r) || r < 0 || r >= ROLE_NAMES.length || r === me.role || locked || !cool('role', 4000)) return;
        if (me.wanted > 0) return this.toast(me, 'Пока тебя разыскивают, сменить роль нельзя');
        if (lvlOf(me.prof ? me.prof.xp : 0) < ROLE_LVL[r]) return this.toast(me, `Эта роль откроется на уровне ${ROLE_LVL[r]}`);
        if (me.captive) this.uncuff(this.byId(me.captive), 'role');
        me.role = r;
        this.broadcast({ t: 'role', id: me.id, r });
        this.sys(`${me.name}: роль — ${ROLE_NAMES[r]}`);
        break;
      }
      case 'steal': {
        if (me.role !== 2 || locked || !cool('steal', 3500)) return;
        const b = this.nearest(me, 2.3, p => p.role !== 2 && p.gems > 0 && !(p.jailUntil > now));
        if (!b) return;
        this.setGems(b, b.gems - 1); this.setGems(me, me.gems + 1);
        me.wanted = Math.min(5, me.wanted + 1); me.wantedT = now;
        this.broadcast({ t: 'wanted', id: me.id, w: me.wanted });
        this.broadcast({ t: 'steal', a: me.id, b: b.id });
        break;
      }
      case 'arrest': {
        if (me.role !== 1 || locked || me.captive || me.riding || !cool('arrest', 1500)) return;
        const b = this.nearest(me, 2.4, p => p.role === 2 && !p.cuffedBy && !(p.jailUntil > now));
        if (!b) return;
        this.unride(b);
        this.wakePlayer(b);
        b.cuffedBy = me.id; b.cuffT = now; b.struggle = 0; me.captive = b.id;
        if (b.fish) { b.fish = null; this.broadcast({ t: 'fishing', id: b.id, on: 0 }); }
        this.broadcast({ t: 'cuff', id: b.id, by: me.id });
        break;
      }
      case 'free': {
        if (me.role === 1 || locked || !cool('free', 1500)) return;
        const b = this.nearest(me, 2.4, p => p.cuffedBy);
        if (b) { this.uncuff(b, 'freed'); this.sys(`${me.name} освобождает: ${b.name}`); return; }
        if (me.x > -27.2 && me.x < -24 && Math.abs(me.z) < 3.6) {
          for (const p of this.players.values()) if (p.jailUntil > now) { this.unjail(p, 'freed'); this.sys(`${me.name} открывает камеру: ${p.name} на свободе`); return; }
        }
        break;
      }
      case 'struggle': {
        if (!me.cuffedBy || !cool('struggle', 70)) return;
        me.struggle += 7;
        if (me.struggle >= 100) { this.uncuff(me, 'escaped'); this.sys(`${me.name} вырывается из наручников!`); }
        else this.sendTo(me, { t: 'struggle', v: me.struggle });
        break;
      }
      case 'hold': { // родео
        const mob = this.mobs.get(me.riding);
        if (!mob || mob.kind !== 1 || !cool('hold', 60)) return;
        if (mob.buckDl && now <= mob.buckDl) {
          mob.buckDl = 0; mob.miss = 0; mob.rodeo++;
          mob.buckAt = now + Math.max(420, 1300 - mob.rodeo * 45) + Math.random() * 700;
          this.sendTo(me, { t: 'rodeo', n: mob.rodeo });
          if (mob.rodeo % 3 === 0) { if (this.gain(me, 'toro', 1)) this.toast(me, `Родео: ${mob.rodeo} рывков! +1 кристалл`); }
        } else if (++mob.miss >= 4) { mob.buckDl = now - 1; }
        break;
      }
      case 'throw': {
        const dx = num(m.dx, -1, 1), dy = num(m.dy, -1, 1), dz = num(m.dz, -1, 1);
        if (dx === null || dy === null || dz === null || locked || !cool('throw', 380)) return;
        if (!(me.inv.snow > 0)) return this.toast(me, 'Нет снежков. Их лепят в снежных горах и ледяном краю (E → «Слепить снежки»)');
        this.addItem(me, 'snow', -1);
        const l = Math.hypot(dx, dy, dz) || 1, sp = 19;
        const pr = { pid: this.projId++, o: me.id, x: me.x + dx / l * .6, y: me.y + 1.6, z: me.z + dz / l * .6, vx: dx / l * sp, vy: dy / l * sp + 3, vz: dz / l * sp, t: 0 };
        this.proj.push(pr);
        this.broadcast({ t: 'proj', pid: pr.pid, o: pr.o, x: pr.x, y: pr.y, z: pr.z, vx: pr.vx, vy: pr.vy, vz: pr.vz });
        break;
      }
      case 'shake': {
        const cx = num(m.cx, -9999, 9999), cz = num(m.cz, -9999, 9999);
        if (cx === null || cz === null || locked || !cool('shake', 600)) return;
        const t = W.chunk(cx, cz).trees[m.i | 0];
        if (!t || Math.hypot(t.x - me.x, t.z - me.z) > 3.4) return;
        const key = cx + ',' + cz + ',' + t.i;
        const fresh = now - (this.shaken.get(key) || 0) > 20000;
        this.shaken.set(key, now);
        if (this.shaken.size > 3000) this.shaken.delete(this.shaken.keys().next().value);
        this.broadcast({ t: 'shake', cx, cz, i: t.i, by: me.id });
        if (t.k === 3) { const dx = me.x - t.x, dz = me.z - t.z, d = Math.hypot(dx, dz) || 1; this.toast(me, 'Ай, колючки!'); this.hurt(me, 5, dx / d, dz / d, 'cactus', .8); return; }
        if (!fresh) return this.toast(me, 'С этого дерева уже всё упало. Попробуй другое');
        if (t.k !== 3 && Math.random() < .1) { this.addItem(me, 'sapling', 1); this.toast(me, 'Упал росток с корешком: +1 саженец'); }
        const fruit = t.k === 5 ? 'candy' : t.k === 4 ? 'coconut' : t.k === 8 ? 'banana' : t.k === 7 ? 'mushroom' : t.k === 1 || t.k === 11 ? 'berry' : t.k >= 9 && t.k !== 16 ? null : 'apple';
        if ((t.k === 0 || t.k === 2 || t.k === 6 || t.k === 8) && Math.random() < .14) {
          this.addItem(me, 'honey', 1); this.broadcast({ t: 'fx', k: 'bees', x: r2(t.x), y: r2(t.y + 2.5), z: r2(t.z) });
          if (Math.random() < .45) { const dx = me.x - t.x, dz = me.z - t.z, d = Math.hypot(dx, dz) || 1; this.hurt(me, 4, dx / d, dz / d, 'bees', .5); this.toast(me, 'Улей! +1 мёд… но пчёлы кусаются!'); } else this.toast(me, 'Улей! +1 мёд');
        }
        if (Math.random() < .3) { this.addItem(me, 'seeds', 1); this.toast(me, '+1 семена'); }
        const fn = me.role === 13 ? 2 : 1;
        if (fruit && Math.random() < .75) { this.addItem(me, fruit, fn); this.toast(me, `+${fn} ${ITEM_NAMES[fruit]}`); }
        if (Math.random() < .015 && this.gain(me, 'small', 1)) this.toast(me, 'С дерева упал кристалл! +1');
        break;
      }
      case 'fish': {
        if (me.fish) { // повторное нажатие: подсечь или смотать
          if (!cool('fishHook', 250)) return;
          if (me.fish.bite && now <= me.fish.biteEnd) return this.landFish(me, now);
          me.fish = null; this.broadcast({ t: 'fishing', id: me.id, on: 0 }); return this.toast(me, 'Рано! Дождись, пока поплавок нырнёт');
        }
        if (locked || me.riding || !cool('fish', 1000)) return;
        const fx = Math.sin(me.ry), fz = Math.cos(me.ry);
        for (const d of [1, 1.6, 2.6, 3.6, 4.6]) {
          const x = me.x + fx * d, z = me.z + fz * d;
          if (W.fishable(x, z)) {
            const fast = (me.hand === 'rod' ? .55 : 1) * (me.role === 9 ? .6 : 1) * (1 - this.skLv(me, 7) * .015);
            me.fish = { until: now + (2500 + Math.random() * 4500) * fast, x, z, sx: me.x, sz: me.z, good: me.hand === 'rod' || me.role === 9 };
            this.broadcast({ t: 'fishing', id: me.id, on: 1, x, z });
            return;
          }
        }
        this.toast(me, 'Встань лицом к воде, чтобы рыбачить');
        break;
      }
      case 'firework': {
        if (!cool('firework', 4000)) return;
        this.broadcast({ t: 'fw', x: me.x, y: me.y + 1, z: me.z, c: Math.floor(Math.random() * 5) });
        break;
      }
      case 'eat': {
        const it = m.item;
        if (!FOOD[it] || !(me.inv[it] > 0) || !cool('eat', 600)) return;
        this.addItem(me, it, -1);
        if (RAW.has(it) && Math.random() < .5) { me.food = Math.min(100, me.food + 2); me.hp = Math.max(5, me.hp - 8); this.sendHp(me); return this.toast(me, 'Сырое мясо! Живот болит… Пожарь его на костре'); }
        me.food = Math.min(100, me.food + FOOD[it]); me.hp = Math.min(100, me.hp + Math.round(FOOD[it] / 3));
        if (BUFFS[it]) { const [k, sec] = BUFFS[it]; me.buff = me.buff || {}; me.buff[k] = now + sec * 1000; this.sendTo(me, { t: 'buff', k, s: sec }); }
        this.sendHp(me);
        this.broadcast({ t: 'anim', id: me.id, e: it === 'milk' ? 73 : 72 });
        break;
      }
      case 'act': this.act(me, m, now, locked); break;
      case 'place': {
        const gx = int(m.x, -40000, 40000), gy = int(m.y, -10, 100), gz = int(m.z, -40000, 40000), k = int(m.k, 0, BLOCKS.length - 1);
        if (gx === null || gy === null || gz === null || k === null || locked || !cool('place', 110)) return;
        const cx = (gx + .5) * BS, cz = (gz + .5) * BS, cy = gy * BS;
        if (Math.hypot(cx - me.x, cz - me.z) > (me.skR || 9) || Math.abs(cy - me.y) > (me.skR || 9)) return;
        const old = this.blocks.get(this.bkey(gx, gy, gz)); if (old && !(k === 55 && old.k === 55)) return;
        if (!this.canEdit(me, cx, cz)) return this.toast(me, 'Это чужой участок с замком — строить нельзя');
        // приборы вешаются на стены, гирлянда — сразу на несколько стен одной клетки
        const ac = k === 55 ? (int(m.c, 17, 31) || int(m.c, 0, 3) || 0) : EL.ATT.has(k) ? int(m.c, 0, 5) || 0 : 0, thin = !blockBox(gx, gy, gz, k, ac);
        if (old) {
          const have = EL.sides(old.c | 0), add = EL.sides(ac).filter(i => !have.includes(i)); if (!add.length) return this.toast(me, 'На этой стене гирлянда уже висит');
          const cost = Object.fromEntries(Object.entries(BLOCKS[55].cost).map(([r, v]) => [r, v * add.length])); if (!this.xPay(me, cost)) return;
          old.c = 16 | [...have, ...add].reduce((s, i) => s | 1 << i, 0); old.paid = old.paid || {}; for (const [r, v] of Object.entries(cost)) old.paid[r] = (old.paid[r] | 0) + v;
          this.blocksDirty = true; this.broadcast({ t: 'blk', b: this.bpub(old) }); return;
        }
        { const no = this.elMay(me, k, gx, gy, gz); if (no) return this.toast(me, no); }
        if (k === 19) {
          const mine = [...this.blocks.values()].filter(b => b.k === 19 && b.o === me.uid).length;
          if (mine >= PLOT_N) return this.toast(me, `У тебя уже ${PLOT_N} участков — это максимум`);
          if ([...this.blocks.values()].some(b => b.k === 19 && b.o !== me.uid && Math.hypot((b.x + .5) * BS - cx, (b.z + .5) * BS - cz) < PLOT_MIN + plotS(b).r)) return this.toast(me, 'Слишком близко к чужому участку');
        }
        if (this.blocks.size - (this.S ? this.S.n : 0) >= 9000) return this.toast(me, 'В этом мире уже очень много построек');
        if (Math.hypot(cx, cz) < 7.5 || W.inField(cx, cz, 2.5) || W.inZone(cx, cz, W.station.zone, 2) || Math.hypot(cx - W.portal.x, cz - W.portal.z) < 3.5)
          return this.toast(me, 'Здесь строить нельзя: площадь, поле и участок общие');
        const th = W.height(cx, cz);
        if (cy < th - BS * 1.5 || cy > th + 45) return;
        const near = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].some(([a, b, c]) => this.blocks.has(this.bkey(gx + a, gy + b, gz + c)));
        const fire = k === 6 && W.fireBase(gx, gy, gz, this.blocks.get(this.bkey(gx, gy - 1, gz)));
        if (fire && !fire.supported && !fire.valid) return this.toast(me, 'Костру нужна более ровная опора');
        if (!fire && !near && cy > th + .4) return this.toast(me, 'Ставь блок на землю или рядом с другим блоком');
        if (BLOCKS[k].hidden) return;
        const box = [].concat(blockBox(gx, gy, gz, k) || blockBox(gx, gy, gz, 0))[0];
        if (k === 16) {
          const y = W.fitBed({ k, x: gx, y: gy, z: gz, c: int(m.c, 0, 3) || 0 });
          if (y - cy > BS * 1.5) return this.toast(me, 'Кровати нужна более ровная опора');
          box.bot = y; box.top = y + .6;
        }
        if (fire) { box.bot = fire.y; box.top = fire.y + .5; }
        let foot = null; // кровать занимает две клетки: изножье — ближе к игроку
        if (k === 16) { foot = this.bedFoot({ c: int(m.c, 0, 3) || 0 }, gx, gz); if (this.blocks.has(this.bkey(foot[0], gy, foot[1]))) return this.toast(me, 'Кровати нужно две свободные клетки'); }
        if (!thin) for (const p of this.players.values()) if (p.x > box.x0 - .4 && p.x < box.x1 + .4 && p.z > box.z0 - .4 && p.z < box.z1 + .4 && p.y < box.top - .05 && p.y + 1.7 > box.bot) return;
        const boxes = STAIRS.has(k) ? blockBox(gx, gy, gz, k, int(m.c, 0, 3) || 0) : [box];
        if (foot) boxes.push({ ...blockBox(foot[0], gy, foot[1], 36), bot: box.bot, top: box.top });
        if (!thin && this.occupied(boxes)) return this.toast(me, 'В проходе кто-то стоит');
        const cost = {};
        for (const [r, v] of Object.entries(BLOCKS[k].cost)) cost[r] = me.role === 6 ? Math.ceil(v / 2) : v;
        for (const [r, v] of Object.entries(cost)) if ((r === 'gems' ? me.gems : me.inv[r] | 0) < v)
          return this.toast(me, `Не хватает: ${r === 'gems' ? 'кристаллы' : ITEM_NAMES[r]} (нужно ${v}). Руби деревья и копай камни`);
        if (!cost.gems && k !== 19 && this.skFree(me)) for (const r in cost) delete cost[r]; // бережливый строитель: блок даром, но и при разборке ничего не вернёт
        for (const [r, v] of Object.entries(cost)) r === 'gems' ? this.setGems(me, me.gems - v) : this.addItem(me, r, -v);
        const b = { k, o: me.uid, paid: cost, c: k === 10 ? (int(m.c, 0, 7) || 0) : k === 55 || EL.ATT.has(k) ? ac : ROT.has(k) ? (int(m.c, 0, 3) || 0) : 0, txt: k === 19 ? me.name : '', fr: [] }; if (k === 19) { let r = PLOT; while (r > PLOT_MIN && !this.plotRoom({ ...b, x: gx, z: gz }, r)) r--; b.s = { r, b: 1, d: 0, on: me.name }; } this.setBlock(gx, gy, gz, b);
        if (foot) { const fb = { k: 36, o: me.uid, paid: {}, c: b.c, txt: '', fr: [] }; this.setBlock(foot[0], gy, foot[1], fb); this.broadcast({ t: 'blk', b: this.bpub(fb) }); }
        if (k === 19) this.toast(me, `Участок радиусом ${b.s.r} м твой! Настройки: подойди к замку → E → «Настройки участка»`);
        this.broadcast({ t: 'blk', b: this.bpub(b) }); if (cool('bldA', 400)) this.broadcast({ t: 'anim', id: me.id, e: 69 });
        break;
      }
      case 'unplace': {
        const gx = int(m.x, -40000, 40000), gy = int(m.y, -10, 100), gz = int(m.z, -40000, 40000);
        if (gx === null || gy === null || gz === null || !cool('place', 110)) return;
        const b = this.blocks.get(this.bkey(gx, gy, gz));
        if (!b || Math.hypot((gx + .5) * BS - me.x, (gz + .5) * BS - me.z) > (me.skR || 9)) return;
        if (Math.hypot((gx + .5) * BS, (gz + .5) * BS) < 7.5 && b.o !== me.uid) return;
        if (b.o !== me.uid && (b.k === 19 || !this.canEdit(me, (gx + .5) * BS, (gz + .5) * BS))) return this.toast(me, 'Это чужой участок с замком');
        this.setBlock(gx, gy, gz, null); this.elDump(me, b); if (cool('bldA', 400)) this.broadcast({ t: 'anim', id: me.id, e: 70 });
        { // вторая половина кровати
          let px = null, pz = null; if (b.k === 16) [px, pz] = this.bedFoot(b, gx, gz); else if (b.k === 36) { const a = (b.c | 0) * Math.PI / 2; px = gx + Math.round(Math.sin(a)); pz = gz + Math.round(Math.cos(a)); }
          const o = px === null ? null : this.blocks.get(this.bkey(px, gy, pz)); if (o && (o.k === 16 || o.k === 36) && o.k !== b.k) { this.setBlock(px, gy, pz, null); this.broadcast({ t: 'blk', b: [px, gy, pz, -1] }); for (const [r, v] of Object.entries(o.paid || {})) if (r !== 'gems') this.addItem(me, r, Math.floor(v * (o.o === me.uid ? 1 : .5))); }
        }
        const own = b.o === me.uid, mult = own || /pick/.test(me.hand) ? 1 : .5;
        for (const [r, v] of Object.entries(b.paid || {})) { const n = r === 'gems' ? (own ? v : 0) : Math.floor(v * mult); if (n) r === 'gems' ? this.setGems(me, me.gems + n) : this.addItem(me, r, n); }
        this.broadcast({ t: 'blk', b: [gx, gy, gz, -1] });
        break;
      }
      case 'dig': {
        const x = num(m.x, -LIMIT, LIMIT), z = num(m.z, -LIMIT, LIMIT), tool = me.hand, PV = LD.PICK[tool], PICK = Object.fromEntries(Object.entries(LD.PICK).map(([k, v]) => [k, v[1]]));
        if (x === null || z === null || locked) return;
        if (!(tool === 'shovel' || PICK[tool]) || !this.hasTool(me, tool)) return this.toast(me, 'Возьми в руки лопату или кирку (карман — I)');
        if (!cool('dig', tool === 'shovel' ? 220 : PV ? PV[2] : 290)) return;
        const [i, j] = W.digNode(x, z), nx = i * W.DG, nz = j * W.DG;
        if (Math.hypot(nx - me.x, nz - me.z) > 7) return;
        const reason = W.digBlockReason(nx, nz);
        if (reason === 'protected' || (tool === 'shovel' && W.houseAtRoof(me.x, me.z))) return this.toast(me, 'Здесь копать нельзя');
        if (reason === 'roots') return this.toast(me, 'Корни и камни мешают копать');
        const key = i + ',' + j, cur = W.digs.get(key) || 0, up = !!m.up && tool === 'shovel', fx = (k, y) => this.broadcast({ t: 'fx', k, x: nx, y: y ?? W.height(nx, nz) + 1, z: nz });
        let v = cur, layer = 0;
        if (up) { if (!(me.inv.dirt > 0)) return this.toast(me, 'Нет земли — сначала накопай'); if (cur >= 3) return; this.addItem(me, 'dirt', -1); v = Math.min(3, cur + .5); }
        else {
          const tr = me.prof.treasure;
          if (tr && tr.w === this.seed && Math.hypot(tr.x - nx, tr.z - nz) < 3) {
            const g = 10 + Math.floor(Math.random() * 7); me.prof.treasure = null; profDirty = true;
            this.setGems(me, me.gems + g); this.addItem(me, 'cake', 1); this.sendTo(me, { t: 'treasure', tr: null });
            fx('ole'); this.sys(`${me.name} выкапывает клад по карте: ${g} кристаллов!`);
          }
          // слои: земля (0–1.5) → глина (1.5–4) → камень (4–12) → глубинная порода (12+)
          const deep = -cur, maxD = tool === 'shovel' ? (me.role === 10 ? 6 : 4) : PICK[tool], h0 = W.height(nx, nz);
          if (deep >= maxD) return this.toast(me, tool === 'shovel' ? 'Дальше сплошной камень — лопата не берёт. Нужна кирка' : tool === 'xpick' ? 'Глубже — сплошная скала, не пробить' : `Порода слишком твёрдая — нужна ${LD.PICK_N[PV[0] + 1]} кирка`);
          if (h0 < -17) return this.toast(me, 'Ниже — твёрдая скала, дальше не прокопать');
          const step = tool === 'shovel' ? (deep < 1.5 ? .5 : .4) : deep < 4 ? Math.max(.35, PV[3] * .6) : PV[3];
          v = cur - step; layer = deep < 1.5 ? 0 : deep < 4 ? 1 : deep < 12 ? 2 : 3;
          const miner = me.role === 10, rr = Math.random(), bw = W.biomeW(nx, nz);
          this.wear(me, tool);
          this.digOre(me, tool, layer, deep, nx, nz, miner, fx);
          if (layer === 0) this.addItem(me, bw[3] > .5 || h0 < 2.3 ? 'sand' : 'dirt', 1);
          else if (layer === 1) { this.addItem(me, rr < .5 ? 'clay' : 'dirt', 1); if (Math.random() < .3) this.addItem(me, 'stone', 1); }
          else {
            this.addItem(me, 'stone', 1);
            if (deep >= 6 && Math.random() < .035) { this.addItem(me, 'fossil', 1); this.toast(me, 'Окаменелость! Древняя ракушка (+1)'); }
            if (deep >= 10 && Math.random() < .005) { const g = this.gain(me, 'dig', 2 + Math.floor(Math.random() * 3)); if (g) { this.toast(me, `Жеода! Внутри кристаллы: +${g}`); fx('ole'); } }
            if (deep >= 15 && Math.random() < .002) { const g = this.gain(me, 'dig', 5); this.addItem(me, 'gold', 2); this.sys(`${me.name} откапывает древний сундук: ${g ? g + ' кристаллов и ' : ''}золото!`); fx('ole'); }
          }
          const luck = Math.random() * (miner ? .6 : 1) / (cur < -4 ? 1.3 : 1) * (PV ? .7 + PV[0] * .28 : 1); // мощной киркой копаешь быстрее — но находок на удар меньше
          if (luck < .0015) { const g = this.gain(me, 'dig', 2 + Math.floor(Math.random() * 2)); if (g) { this.toast(me, `Клад! +${g} кристаллов`); fx('ole'); } }
          else if (luck < .005) { if (this.gain(me, 'dig', 1)) this.toast(me, 'В земле кристалл! +1'); }
          // подземные сюрпризы: родник и прорыв лавы
          const volc = (bw[6] || 0) > .3, dry = (bw[3] || 0) > .5 || volc;
          if (!dry && deep >= 2.5 && deep < 10 && Math.random() < .045) { W.setDig(i, j, Math.round(v * 100) / 100); this.addFluid(i, j, 0, 1.4); this.toast(me, 'Подземный родник! Яму заливает водой'); fx('steam'); }
          else if ((volc && deep >= 7 && Math.random() < .18) || (deep >= 16 && Math.random() < .06)) { W.setDig(i, j, Math.round(v * 100) / 100); this.addFluid(i, j, 1, 1.1); this.toast(me, 'Горячо! Снизу прорвалась лава — беги!'); fx('snort'); }
        }
        W.setDig(i, j, Math.round(v * 100) / 100); this.blocksDirty = true;
        this.broadcast({ t: 'dig', i, j, v: W.digs.get(key) || 0, l: layer, by: me.id, up: up ? 1 : 0 });
        if (!up) this.slide(i, j, me);
        this.flWake(i, j);
        this.broadcast({ t: 'anim', id: me.id, e: tool === 'shovel' ? 62 : 61 });
        break;
      }
      case 'shoot': {
        const R = RANGED[me.hand]; let dx = num(m.dx, -1, 1), dy = num(m.dy, -1, 1), dz = num(m.dz, -1, 1);
        if (!R || !this.hasTool(me, me.hand) || dx === null || dy === null || dz === null || locked || me.riding || !cool('shoot', R.cd)) return;
        if (R.ammo && !(me.inv[R.ammo] > 0)) return this.toast(me, R.ammo === 'arrow' ? 'Нет стрел — сделай в мастерской (дерево + камень)' : R.ammo === 'coal' ? 'Нет угля для ракет' : 'Нет камней для рогатки');
        if (R.ammo) this.addItem(me, R.ammo, -1); this.wear(me); if (R.k) return this.fShoot(me, R, dx, dy, dz);
        const A = this.fAim(me, dx, dy, dz, 30); if (A) { const T = A[3] / R.sp; dx = A[0] / A[3]; dz = A[2] / A[3]; dy = (A[1] - .1 + 7 * T * T - 1.5 * T) / T / R.sp; }
        const l = A ? 1 : Math.hypot(dx, dy, dz) || 1, k = R.ammo === 'arrow' ? 'arrow' : 'pebble';
        const pr = { pid: this.projId++, o: me.id, k, dmg: Math.round(R.dmg * (me.role === 3 ? 1.5 : 1)), x: me.x + dx / l * .7, y: me.y + 1.5, z: me.z + dz / l * .7, vx: dx / l * R.sp, vy: dy / l * R.sp + 1.5, vz: dz / l * R.sp, t: 0 };
        this.proj.push(pr);
        this.broadcast({ t: 'proj', pid: pr.pid, o: pr.o, k, x: pr.x, y: pr.y, z: pr.z, vx: pr.vx, vy: pr.vy, vz: pr.vz });
        this.broadcast({ t: 'anim', id: me.id, e: 7 });
        break;
      }
      case 'bucket': {
        const tool = me.hand, x = num(m.x, -LIMIT, LIMIT), z = num(m.z, -LIMIT, LIMIT);
        if ((tool !== 'bucket' && tool !== 'ibucket') || !this.hasTool(me, tool) || x === null || z === null || locked || !cool('bucket', 350)) return;
        const DG = W.DG;
        let i = Math.round(x / DG), j = Math.round(z / DG);
        if (Math.hypot(x - me.x, z - me.z) > 6.5) return this.toast(me, 'Слишком далеко');
        if ((me.prof.bk ?? -1) < 0 && W.pondAt(x, z)) {
          // На краю ближайший узел может быть сухим. Берём воду из того же треугольника.
          const u = Math.floor(x / DG), v = Math.floor(z / DG), hi = +(x / DG - u + z / DG - v > 1);
          let best = Infinity;
          for (const [a,b] of [[u + hi,v + hi],[u + 1,v],[u,v + 1]]) {
            const f = W.fluids.get(a + ',' + b), d = Math.hypot(a * DG - x, b * DG - z);
            if (f?.k === 0 && d < best && f.w - W.height(a * DG,b * DG) > .25 &&
                Math.hypot(a * DG - me.x,b * DG - me.z) <= 6.5) { best = d; i = a; j = b; }
          }
        }
        const nx = i * DG, nz = j * DG, key = i + ',' + j;
        if (Math.hypot(nx - me.x, nz - me.z) > 6.5) return this.toast(me, 'Слишком далеко');
        this.wear(me, tool);
        const bk = me.prof.bk ?? -1, g = W.height(nx, nz), setBk = v => { me.prof.bk = v; profDirty = true; this.broadcast({ t: 'bk', id: me.id, v }); };
        if (bk < 0) { // зачерпнуть
          const f = W.fluids.get(key), src = this.flSrc(i, j); let k = -1;
          if (f && f.w - g > .25 && (f.k === 1 || W.pondAt(x, z))) k = f.k; else if (src) k = src.k; else if (W.baseHeight(nx, nz) < W.water() - .3) k = 0;
          else { for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const s2 = this.flSrc(i + a, j + b); if (s2) { k = s2.k; break; } } }
          if (k < 0) return this.toast(me, 'Тут нечего зачерпнуть — кликни по воде или лаве');
          if (k === 1 && tool !== 'ibucket') return this.toast(me, 'Деревянное ведро сгорит! Лаву носят в железном');
          if (f && f.k === k && f.w - g > .25) { f.w -= .5; const ch = new Map(); if (f.w - g < .03) { W.fluids.delete(key); ch.set(key, null); } else ch.set(key, f); this.flFlush(ch); this.flWake(i, j); }
          setBk(k); this.broadcast({ t: 'fx', k: k ? 'snort' : 'splash', x: nx, y: g + .3, z: nz }); this.broadcast({ t: 'anim', id: me.id, e: 83 });
          this.toast(me, k ? 'Ведро лавы! Осторожно — выливай подальше от себя' : 'Набрал(а) воды. Кликни по яме или земле — вылить');
        } else { // вылить
          if (bk === 1 && this.protectedAt(nx, nz, 3)) return this.toast(me, 'Здесь лаву лить нельзя — тут люди');
          this.addFluid(i, j, bk, .7); setBk(-1); this.broadcast({ t: 'fx', k: bk ? 'snort' : 'splash', x: nx, y: g + .3, z: nz }); this.broadcast({ t: 'anim', id: me.id, e: 71 });
        }
        break;
      }
      case 'work': {
        const R = WORKS[m.k]; if (!R || !cool('work', 300)) return;
        for (const [r, v] of Object.entries(R[0])) if ((me.inv[r] | 0) < v) return this.toast(me, `Не хватает: ${ITEM_NAMES[r]} (нужно ${v})`);
        if (R[1] === 'gems' && this.gainLeft(me, 'craft') < R[2]) return this.toast(me, 'Мастерская пока не меняет вещи на кристаллы: лимит на этот час исчерпан');
        for (const [r, v] of Object.entries(R[0])) this.addItem(me, r, -v);
        if (R[1] === 'gems') this.gain(me, 'craft', R[2]); else this.addItem(me, R[1], R[2]);
        this.toast(me, `Готово: ${R[3]}`); this.broadcast({ t: 'anim', id: me.id, e: 68 });
        break;
      }
      case 'craft': {
        const k = m.k, T = TOOLS[k];
        if (!T || !cool('craft', 400)) return;
        if (T.lv && lvlOf(me.prof.xp) < T.lv) return this.toast(me, `Откроется на ${T.lv} уровне`);
        const spare = this.hasTool(me, k); if (spare && (!DUR[k] || (me.prof.tn[k] | 0) >= 9)) return this.toast(me, DUR[k] ? 'Запасных уже хватит (9)' : 'Это уже есть в кармане');
        if (LD.METAL.has(k) && !this.nearForge(me)) return this.sendTo(me, { t: 'x', k: 'lnof' });
        if (this.lack(me, T.cost)) return;
        for (const [r, v] of Object.entries(T.cost)) r === 'gems' ? this.setGems(me, me.gems - v) : this.addItem(me, r, -v);
        if (spare) { me.prof.tn[k] = (me.prof.tn[k] | 0) + 1; profDirty = true; this.sendTools(me); this.toast(me, `+1 запасной: ${T.n} (×${me.prof.tn[k] + 1})`); break; }
        me.prof.tools.push(k); if (DUR[k]) me.prof.dur[k] = DUR[k]; profDirty = true;
        this.sendTools(me);
        this.toast(me, `Сделано: ${T.n}! Возьми в руки в кармане`);
        me.hand = k; this.broadcast({ t: 'hand', id: me.id, k });
        break;
      }
      case 'equip': {
        const k = m.k === '' ? '' : m.k;
        if (k !== '' && !this.hasTool(me, k)) return;
        if (!cool('equip', 200)) return;
        me.hand = k; this.broadcast({ t: 'hand', id: me.id, k });
        break;
      }
      case 'net': {
        if (me.hand !== 'net' || locked || !cool('net', 2500)) return;
        this.broadcast({ t: 'anim', id: me.id, e: 85 });
        if (this.night() || W.height(me.x, me.z) < .2) return this.toast(me, 'Бабочки летают днём над травой');
        if (Math.random() < .4) { this.addItem(me, 'butterfly', 1); this.addXp(me, 2); this.toast(me, 'Поймал(а) бабочку! Её можно отпустить в кармане'); } else this.toast(me, 'Мимо! Бабочка улетела');
        break;
      }
      case 'release': {
        if (!(me.inv.butterfly > 0) || !cool('release', 800)) return;
        this.addItem(me, 'butterfly', -1); this.broadcast({ t: 'fx', k: 'butterfly', x: r2(me.x), y: r2(me.y + 1.5), z: r2(me.z) });
        if (Math.random() < .08 && this.gain(me, 'small', 1)) this.toast(me, 'Бабочка благодарит: +1 кристалл'); else this.toast(me, 'Бабочка улетает ♥');
        break;
      }
      case 'magnet': {
        if (me.hand !== 'magnet' || !cool('magnet', 6000)) return;
        let n = 0; for (const g of this.gems.values()) if (!g.h && Math.hypot(g.x - me.x, g.z - me.z) < 14) { g.x = +(me.x + Math.sin(n) * .8).toFixed(2); g.z = +(me.z + Math.cos(n) * .8).toFixed(2); n++; this.broadcast({ t: 'gem-', id: g.id, by: 0 }); this.broadcast({ t: 'gem+', g }); }
        this.toast(me, n ? `Магнит притянул ${n} крист.` : 'Рядом нет кристаллов'); break;
      }
      case 'play': { // гитара: успокаивает зомби, радует коров и лечит друзей рядом
        if (!(me.role === 11 || (songs.includes(me.hand) && this.hasTool(me, me.hand))) || locked || !cool('play', 1500)) return;
        const R = me.role === 11 ? 14 : 9;
        this.broadcast({ t: 'note', id: me.id, s: Math.floor(Math.random() * 1e6), i: Math.max(0, songs.indexOf(me.hand)) });
        for (const p of this.players.values()) if (p !== me && Math.hypot(p.x - me.x, p.z - me.z) < R && p.hp < 100) { p.hp = Math.min(100, p.hp + 3); this.sendHp(p); }
        for (const mob of this.mobs.values()) if (Math.hypot(mob.x - me.x, mob.z - me.z) < R) {
          if (mob.kind === 3) mob.calm = now + 8000; else { mob.angry = 0; mob.charge = null; if (Math.random() < .3) this.broadcast({ t: 'fx', k: 'hearts', x: mob.x, y: mob.y + 1.6, z: mob.z }); }
        }
        if (me.role === 11 && now - (me.cd.busk || 0) > 90000 && [...this.players.values()].some(p => p !== me && Math.hypot(p.x - me.x, p.z - me.z) < R)) { me.cd.busk = now; if (this.gain(me, 'job', 1)) this.toast(me, 'Слушатели довольны: +1 кристалл'); }
        break;
      }
      case 'hs': this.hsMsg(me, m, now); break;
      case 'chest': {
        const c = this.chests.get(m.id);
        if (!c || Math.hypot(c.x - me.x, c.z - me.z) > 3 || locked || !cool('chest', 500)) return;
        this.chests.delete(c.id); this.broadcast({ t: 'chest-', id: c.id, by: me.id });
        if (me.role === 16) { const g = this.gain(me, 'chest', 3); if (g) this.toast(me, `Пиратская удача: +${g} кристалла`); }
        this.broadcast({ t: 'anim', id: me.id, e: 75 });
        if (Math.random() < .12) { this.addItem(me, 'book', 1); this.toast(me, 'В сундуке лежит старая книга. Открой карман и прочитай её'); }
        const r = Math.random(), missing = Object.keys(TOOLS).filter(k => !this.hasTool(me, k) && (TOOLS[k].lv || 1) < 8 && !PLD.GEAR[k]); // вершину ремесла в сундуке не найти
        if (r < .3 && missing.length) { const k = missing[Math.floor(Math.random() * missing.length)]; me.prof.tools.push(k); if (DUR[k]) me.prof.dur[k] = DUR[k]; profDirty = true; this.sendTo(me, { t: 'tools', tools: me.prof.tools, dur: me.prof.dur, tn: me.prof.tn }); this.toast(me, `В сундуке: ${TOOLS[k].n}!`); }
        else if (r < .45 && !me.prof.treasure) this.giveTreasureMap(me);
        else if (r < .65) { for (const [k, n] of [['pie', 1], ['apple', 2], ['candy', 2], ['seeds', 3]]) this.addItem(me, k, n); this.toast(me, 'В сундуке еда и семена!'); }
        else { const g = this.gain(me, 'chest', 2 + Math.floor(Math.random() * 2)); if (g) this.toast(me, `В сундуке ${g} кристаллов!`); else { this.addItem(me, 'iron', 2); this.toast(me, 'В сундуке железо: +2'); } }
        break;
      }
      case 'dbg': {
        if (!process.env.DEBUG) return;
        if (m.e === 'tornado') this.spawnTornado(me.x + 15, me.z);
        if (m.e === 'quake') this.quake(me.x, me.z);
        if (m.e === 'due') { this.quakeT = this.meteorT = this.floodT = 0; if (m.calm) this.calmUntil = 0; }
        if (m.e === 'heal') { for (const s of this.scars.values()) s.t = 0; for (let q = 0; q < (m.n | 0); q++) this.healScars(now); }
        if (m.e === 'night') { this.dayT0 = now - .6 * DAY_LEN * 1000; this.broadcast({ t: 'day', ph: this.dayPh() }); }
        if (m.e === 'storm') { this.weather = this.weather.map(() => 3); this.weatherT = this.weatherT.map(() => 300); this.broadcast({ t: 'weather', w: this.weather }); }
        if (m.e === 'day') { this.dayT0 = now - .2 * DAY_LEN * 1000; this.broadcast({ t: 'day', ph: this.dayPh() }); }
        if (m.e === 'chest') this.spawnChest(me.x, me.z, 3, 4);
        if (m.e === 'gems') this.setGems(me, me.gems + 50);
        if (m.e === 'blood') { this.dayT0 = now - .6 * DAY_LEN * 1000; this.wasNight = false; this.forceBlood = true; }
        if (m.e === 'mob') { const k = int(m.k, 0, 23); if (k !== null) this.spawnMob(k, me.x + 3, me.z); }
        if (m.e === 'boss') this.spawnBoss();
        if (m.e === 'kraken' || m.e === 'pirate') this.xSea(m.e === 'kraken' ? 33 : 34, me);
        if (m.e === 'snowboss') this.xSnowBoss(me);
        if (m.e === 'meteor') this.meteors();
        if (m.e === 'flood') this.startFlood();
        if (m.e === 'tp') { const x = num(m.x, -LIMIT, LIMIT), z = num(m.z, -LIMIT, LIMIT); if (x !== null && z !== null) { const to = [...this.players.values()].find(p => p.name === m.to) || me; this.sendTo(to, { t: 'tp', x, z }); } }
        if (m.e === 'event') this.startEvent(m.k);
        if (m.e === 'items') for (const k of ['wheat', 'carrot', 'milk', 'egg', 'pumpkin', 'wool', 'fish', 'seeds', 'apple', 'honey', 'wood', 'stone', 'iron', 'gold', 'diamond', 'coal', 'sapling', 'snow', 'wool', 'sand', 'rubber', 'copper', 'oil', 'clay']) this.addItem(me, k, 30);
        if (m.e === 'grow') for (const c of this.crops.values()) { c.g = 1; this.broadcast({ t: 'crop', c: this.cpub(c) }); }
        if (m.e === 'tmap') this.giveTreasureMap(me);
        if (m.e === 'tools') { for (const k of Object.keys(TOOLS)) if (!this.hasTool(me, k)) { me.prof.tools.push(k); if (DUR[k]) me.prof.dur[k] = DUR[k]; } this.sendTools(me); }
        break;
      }
      case 'fall': { // урон от падения: клиент сообщает скорость удара о землю
        if (!cool('fall', 700) || me.riding) return;
        const v = num(m.v, 0, 45); if (v === null || v < 15) return;
        const dmg = Math.min(55, Math.round((v - 14) * 2.6));
        this.hurt(me, dmg, 0, 0, 'fall', 0);
        if (dmg >= 25) this.toast(me, 'Больно! Падение с высоты: −' + dmg + ' ❤');
        break;
      }
      case 'shell': {
        if (!cool('shell', 2500) || W.height(me.x, me.z) > -1 || me.y > -.4) return;
        if (Math.random() < .3) { const r = Math.random(); if (r < .08 && this.gain(me, 'small', 1)) this.toast(me, 'Ракушка с жемчужиной! +1 ✦'); else { this.addXp(me, 3); this.toast(me, 'Нашёл красивую ракушку на дне'); } }
        break;
      }
      case 'path': { // тропинка: мотыгой (или лопатой) красим клетку земли 2×2 м под тропу; повторно — убрать
        const x = num(m.x, -LIMIT, LIMIT), z = num(m.z, -LIMIT, LIMIT);
        if (x === null || z === null || locked || !cool('path', 150)) return;
        if (!['hoe', 'shovel'].includes(me.hand)) return this.toast(me, 'Тропинку делают мотыгой или лопатой');
        if (Math.hypot(x - me.x, z - me.z) > 6 || W.height(x, z) < .2 || W.townAt(x, z) || !this.canEdit(me, x, z)) return this.toast(me, 'Здесь тропинку не проложить');
        const i = Math.floor(x / W.DG), j = Math.floor(z / W.DG), k = i + ',' + j, on = !this.paths.has(k);
        if (on && this.paths.size > 40000) return this.toast(me, 'В мире уже слишком много тропинок');
        if (on) this.paths.add(k); else this.paths.delete(k);
        this.broadcast({ t: 'path', i, j, on: on ? 1 : 0 }); this.blocksDirty = true;
        break;
      }
      case 'plantc': {
        const x = num(m.x, -LIMIT, LIMIT), z = num(m.z, -LIMIT, LIMIT);
        if (x === null || z === null || locked || !cool('plantc', 300)) return;
        if (me.hand !== 'hoe') return this.toast(me, 'Возьми мотыгу (карман — I)');
        if (!(me.inv.seeds > 0)) return this.toast(me, 'Нет семян: потряси деревья или купи у жителя');
        if (Math.hypot(x - me.x, z - me.z) > 6 || W.height(x, z) < .4 || this.protectedAt(x, z, 1)) return this.toast(me, 'Здесь не посадить');
        for (const c of this.crops.values()) if (Math.hypot(c.x - x, c.z - z) < 1) return;
        if (this.crops.size > 1500) return this.toast(me, 'В мире слишком много грядок');
        const r = Math.random(), c = { id: this.cropId++, x: r2(x), z: r2(z), k: r < .45 ? 0 : r < .85 ? 1 : 2, g: 0 };
        this.crops.set(c.id, c); this.addItem(me, 'seeds', -1); this.blocksDirty = true;
        this.broadcast({ t: 'crop', c: this.cpub(c) }); this.broadcast({ t: 'anim', id: me.id, e: 63 });
        break;
      }
      case 'sign': {
        const gx = int(m.x, -40000, 40000), gy = int(m.y, -10, 100), gz = int(m.z, -40000, 40000), b = gx === null ? null : this.blocks.get(this.bkey(gx, gy, gz));
        if (!b || b.k !== 17 || Math.hypot((gx + .5) * BS - me.x, (gz + .5) * BS - me.z) > 5 || !cool('sign', 1000)) return;
        if (b.txt && b.o !== me.uid) return this.toast(me, 'Это чужая табличка');
        b.txt = censor(clean(m.txt, 40)); this.blocksDirty = true; this.broadcast({ t: 'blk', b: this.bpub(b) });
        break;
      }
      case 'buyacc': {
        const a = int(m.a, 0, ACC.length - 1); if (a === null || !cool('buy', 180)) return;
        const prof = me.prof;
        if (a && !prof.acc.includes(a)) {
          if (lvlOf(prof.xp) < ACC[a].lv) return this.toast(me, `Нужен уровень ${ACC[a].lv}`);
          if (me.gems < ACC[a].p) return this.toast(me, `Не хватает кристаллов: нужно ${ACC[a].p}`);
          this.setGems(me, me.gems - ACC[a].p); prof.acc.push(a); this.toast(me, `Куплено: ${ACC[a].n}!`);
        }
        prof.worn = !a ? [] : prof.worn.includes(a) ? prof.worn.filter(k => k !== a) : outfit([...prof.worn, a], prof.acc);
        prof.accOn = prof.worn.at(-1) || 0; profDirty = true;
        this.sendTo(me, { t: 'accs', own: prof.acc }); this.broadcast({ t: 'acc', id: me.id, a: prof.accOn, worn: prof.worn });
        break;
      }
      case 'buy': {
        const s = int(m.s, 0, SKIN_PRICE.length - 1);
        if (s === null || !cool('buy', 500)) return;
        const prof = me.prof;
        if (!prof.skins.includes(s)) {
          if (me.gems < SKIN_PRICE[s]) return this.toast(me, `Не хватает кристаллов: нужно ${SKIN_PRICE[s]}`);
          this.setGems(me, me.gems - SKIN_PRICE[s]); prof.skins.push(s);
          this.toast(me, 'Скин куплен и надет!');
        }
        prof.skin = me.skin = s; profDirty = true;
        this.sendTo(me, { t: 'skins', own: prof.skins, skin: s });
        this.broadcast({ t: 'skin', id: me.id, s });
        break;
      }
    }
  }

  // ----- взаимодействия из меню (E) -----
  act(me, m, now, locked) {
    const W = this.W, a = m.a, inv = me.inv;
    if (typeof a !== 'string' || locked || !(now - (me.cd.act || 0) > 300)) return;
    me.cd.act = now;
    const mob = m.k === 'm' ? this.mobs.get(m.id) : null;
    const pl = m.k === 'p' ? this.byId(m.id) : null;
    if (m.k === 'm' && (!mob || Math.hypot(mob.x - me.x, mob.z - me.z) > 3.6)) return;
    if (m.k === 'p' && (!pl || pl === me || Math.hypot(pl.x - me.x, pl.z - me.z) > 3.2)) return;
    const toast = t => this.toast(me, t);
    const anim = e => this.broadcast({ t: 'anim', id: me.id, e });
    const fx = (k, x, y, z) => this.broadcast({ t: 'fx', k, x: r2(x), y: r2(y), z: r2(z) });
    const say = (mb, text) => this.broadcast({ t: 'say', m: mb.id, text });
    const cool = (k, ms) => { if (now - (me.cd[k] || 0) < ms) return false; me.cd[k] = now; return true; };
    const food = () => ['apple', 'candy', 'coconut'].find(k => inv[k] > 0);
    switch (a) {
      // ---- животные и зомби ----
      case 'love': {
        if (!mob || !(mob.kind in LOVE) || mob.owner || mob.rider) return;
        if (mob.baby > now) return toast('Это малыш — пусть сначала подрастёт');
        if ((mob.loveCd || 0) > now) return toast('Ему пока не до этого — попробуй позже');
        const it = LOVE[mob.kind];
        if (me.role !== 17) { if (!(inv[it] > 0)) return toast(`Нужно: ${ITEM_NAMES[it] || it}`); this.addItem(me, it, -1); }
        mob.love = now + 30000; mob.lover = me.id; anim(74); fx('hearts', mob.x, mob.y + 1.6, mob.z); if (VOICE[mob.kind]) say(mob, voice(mob.kind) + ' ♥');
        toast('Сердечки! Покорми ещё одного такого же зверя рядом — появится малыш');
        break;
      }
      case 'mplay': {
        if (!mob || HOST.has(mob.kind) || mob.kind === 11) return;
        if (now - (me.cd.mplay || 0) < 4000) return toast('Дай зверю отдохнуть');
        me.cd.mplay = now; anim(21); this.broadcast({ t: 'fx', k: 'mplay', id: mob.id, x: r2(mob.x), y: r2(mob.y + 1.2), z: r2(mob.z) });
        if (VOICE[mob.kind]) say(mob, voice(mob.kind)); this.addXp(me, 1);
        if (!mob.owner) { mob.follow = me.id; mob.followUntil = now + 20000; mob.task = null; }
        break;
      }
      case 'mname': {
        const n = clean(m.n, 14);
        if (!mob || HOST.has(mob.kind) || mob.kind === 11 || !n || hasBad(n)) return;
        if (mob.owner && mob.owner !== me.id) return toast('У этого зверя уже есть хозяин');
        mob.name = n; mob.named = 1; if (VOICE[mob.kind]) say(mob, voice(mob.kind) + ' ♥'); fx('hearts', mob.x, mob.y + 1.6, mob.z); toast('Теперь у зверя есть имя!');
        break;
      }
      case 'fetch': {
        if (!mob || mob.kind !== 22) return;
        const x = me.x + Math.sin(me.ry) * 9, z = me.z + Math.cos(me.ry) * 9;
        mob.task = { k: 'goto', x, z, back: me.id, until: now + 15000 }; mob.flee = null; anim(7);
        this.broadcast({ t: 'fx', k: 'stick', x: r2(me.x), y: r2(me.y + 1.5), z: r2(me.z), tx: r2(x), tz: r2(z) }); say(mob, 'Гав-гав!');
        break;
      }
      case 'arm': {
        if (!pl) return;
        if (pl.arm && pl.arm.to === me.id && now - pl.arm.t < 20000) {
          pl.arm = null; const sa = lvlOf(me.prof ? me.prof.xp : 0) + Math.random() * 6, sb = lvlOf(pl.prof ? pl.prof.xp : 0) + Math.random() * 6, w = sa >= sb ? me : pl, l = w === me ? pl : me;
          this.broadcast({ t: 'pair', a: me.id, b: pl.id, k: 'arm', w: w.id }); this.addXp(w, 4);
          setTimeout(() => this.sys(`Армрестлинг: ${w.name} побеждает ${l.name}!`), 1800);
        } else { me.arm = { to: pl.id, t: now }; this.toast(pl, `${me.name} вызывает тебя на армрестлинг! Подойди → E → Армрестлинг`); toast('Вызов отправлен — ждём ответа'); }
        break;
      }
      case 'teach': {
        if (!pl) return; const la = lvlOf(me.prof ? me.prof.xp : 0), lb = lvlOf(pl.prof ? pl.prof.xp : 0);
        if (la <= lb) return toast('Учить можно тех, у кого уровень ниже твоего');
        if (now - (me.cd.teach || 0) < 120000) return toast('Следующий урок — через пару минут');
        me.cd.teach = now; this.addXp(pl, 8); this.addXp(me, 3);
        this.broadcast({ t: 'pair', a: me.id, b: pl.id, k: 'teach' }); this.toast(pl, `${me.name} научил(а) тебя кое-чему: +8 опыта`); toast('Урок проведён: +3 опыта');
        break;
      }
      case 'joke': {
        if (!pl || now - (me.cd.joke || 0) < 6000) return; me.cd.joke = now;
        this.broadcast({ t: 'psay', id: me.id, text: JOKES[Math.floor(Math.random() * JOKES.length)] });
        setTimeout(() => this.broadcast({ t: 'pair', a: me.id, b: pl.id, k: 'joke' }), 2500);
        break;
      }
      case 'bouquet': { if (!pl || now - (me.cd.bq || 0) < 10000) return; me.cd.bq = now; this.broadcast({ t: 'pair', a: me.id, b: pl.id, k: 'bouquet' }); this.toast(pl, `${me.name} дарит тебе букет цветов!`); break; }
      case 'tag': {
        if (!pl) return; if (this.tagG && now < this.tagG.until) return toast('Салки уже идут!');
        this.tagG = { it: pl.id, until: now + 120000, prev: 0, at: now }; this.broadcast({ t: 'tag', it: pl.id, until: this.tagG.until });
        this.sys(`${me.name} начинает салки! Водит ${pl.name} — убегайте! (2 минуты)`); break;
      }
      case 'pet':
        if (!mob) return; anim(74);
        if (mob.kind === 3) { const dx = me.x - mob.x, dz = me.z - mob.z, d = Math.hypot(dx, dz) || 1; say(mob, 'Ррр!'); return this.hurt(me, 5, dx / d, dz / d, 'zombie', 1); }
        fx('hearts', mob.x, mob.y + 1.6, mob.z);
        if (mob.kind === 1 && me.role !== 12 && Math.random() < .25) { this.anger(mob, me); return toast('Бык не в настроении!'); }
        if (mob.kind === 15 && !mob.owner && Math.random() < .2) { const dx = me.x - mob.x, dz = me.z - mob.z, d = Math.hypot(dx, dz) || 1; say(mob, 'РРРР!'); return this.hurt(me, 6, dx / d, dz / d, 'bear', 1); }
        say(mob, mob.kind === 21 ? 'Мурр…' : voice(mob.kind));
        if (mob.kind === 2) { mob.follow = me.id; mob.followUntil = now + 30000; }
        break;
      case 'monkey': {
        if (!mob || mob.kind !== 19) return; if (now - (me.cd.monkey || 0) < 30000) return toast('Обезьянка пока занята своими делами');
        me.cd.monkey = now; anim(74); say(mob, 'У-у-а-а!');
        if (Math.random() < .5) { this.addItem(me, 'coconut', 1); toast('Обезьянка бросила тебе кокос!'); } else if (Math.random() < .5) { this.addItem(me, 'banana', 1); toast('Обезьянка поделилась бананом!'); } else toast('Обезьянка корчит рожицы и смеётся');
        break;
      }
      case 'kiss': {
        if (!mob || mob.kind !== 17) return; if (now - (me.cd.kiss || 0) < 20000) return toast('Лягушка смущена. Подожди немного');
        me.cd.kiss = now; anim(3); fx('hearts', mob.x, mob.y + .8, mob.z);
        if (Math.random() < .15 && this.gain(me, 'frog', 3)) { say(mob, 'Ква ♥'); this.sys(`${me.name} поцеловал(а) лягушку — и нашёл(ла) 3 кристалла!`); } else { say(mob, 'Ква?'); toast('Принцем лягушка не стала… но ей приятно'); }
        break;
      }
      case 'honey': {
        if (!mob || mob.kind !== 15) return; if (!(me.inv.honey > 0)) return toast('Медведь хочет мёд. Найди улей на дереве в лесу');
        if (!mob.owner && this.petN(me) >= this.PETS) return toast('У тебя уже три питомца. Одного можно отпустить на волю: подойди к нему и открой меню');
        if (!mob.owner) { mob.hunt = 0; mob.hp0 = 0; mob.rage = 0; }
        this.addItem(me, 'honey', -1); anim(80); mob.owner = mob.owner || me.id; mob.name = mob.name || 'Топтыжка'; say(mob, 'Ммм ♥'); toast('Медведь теперь твой друг — на нём можно ездить'); this.addXp(me, 10);
        break;
      }
      case 'milk': {
        if (!mob || (mob.kind !== 0 && mob.kind !== 18)) return;
        if (now < mob.milkT) return toast('Эту корову уже подоили. Попробуй позже');
        mob.milkT = now + 40000; const n = me.role === 4 ? 2 : 1;
        this.addItem(me, 'milk', n); anim(78); say(mob, 'Муу!'); toast(`+${n} молоко`);
        break;
      }
      case 'pstay': case 'pfollow': case 'pguard': {
        if (!mob || mob.owner !== me.id) return toast('Это не твой питомец');
        if (a === 'pstay') { mob.stay = { x: mob.x, z: mob.z }; say(mob, voice(mob.kind)); toast(`${mob.name} ждёт здесь` + (mob.grd !== 0 ? ' и сторожит это место' : '')); }
        else if (a === 'pfollow') { mob.stay = null; mob.recallAt = 0; say(mob, '♥'); toast(`${mob.name} идёт за тобой`); }
        else { mob.grd = mob.grd === 0 ? 1 : 0; toast(mob.grd ? `${mob.name} будет защищать тебя от чудищ` : `${mob.name} больше не бросается в драку`); }
        this.sendTo(me, { t: 'pmode', id: mob.id, s: mob.stay ? 1 : 0, g: mob.grd === 0 ? 0 : 1 });
        break;
      }
      case 'roast': { // жарим всё сырое мясо (до 6 кусков за раз)
        if (!this.nearFire(me.x, me.z) && me.role !== 7) return toast('Нужен костёр (или роль повара)');
        if (me.cookUntil > now) return toast('На огне уже что-то готовится — подожди');
        let left = 6; const got = [], give = [];
        for (const r of RAW) { const n = Math.min(left, inv[r] | 0); if (!n) continue; left -= n; this.addItem(me, r, -n); const c = COOKED[r], k = n * (me.role === 7 ? 2 : 1); give.push([c, k]); got.push(`+${k} ${ITEM_NAMES[c]}`); if (!left) break; }
        if (!got.length) return toast('Нет сырого мяса — поохоться на зверей или птиц');
        this.cookLater(me, 2.5 + (6 - left) * .8, 'мясо', () => { for (const [c, k] of give) this.addItem(me, c, k); this.toast(me, 'Мясо прожарилось: ' + got.join(', ')); });
        anim(77); fx('steam', me.x, me.y + 1.5, me.z);
        break;
      }
      case 'uproot': { // выкорчевать пень / убрать щебень — место освобождается навсегда
        const k = String(m.key || ''), mt = /^(r:)?(-?\d+),(-?\d+),(\d+)$/.exec(k);
        if (!mt || !this.felled.has(k) || this.cleared.has(k) || !cool('uproot', 700)) return;
        const isR = !!mt[1], ch = W.chunk(+mt[2], +mt[3]), o = isR ? ch.rocks[+mt[4]] : ch.trees[+mt[4]];
        if (!o || Math.hypot(o.x - me.x, o.z - me.z) > 4) return;
        if (isR ? !/pick/.test(me.hand) : me.hand !== 'shovel' && !isAxe(me.hand)) return toast(isR ? 'Щебень разгребают киркой' : 'Пень выкорчёвывают лопатой или топором');
        this.felled.delete(k); this.cleared.add(k); W.felled.add(k); this.blocksDirty = true;
        this.broadcast({ t: 'clear', k, by: me.id }); anim(isR ? 61 : 60);
        if (isR) { this.addItem(me, 'stone', 2); toast('Место расчищено: +2 камень'); }
        else { const sp = Math.random() < .75 ? 1 : 0; this.addItem(me, 'wood', 2); if (sp) this.addItem(me, 'sapling', 1); toast('Пень выкорчеван: +2 дерево' + (sp ? ', +1 саженец — посади где хочешь (карманы)' : '')); }
        break;
      }
      case 'tplant': { // посадить саженец
        const x = num(m.x, -LIMIT, LIMIT), z = num(m.z, -LIMIT, LIMIT);
        if (x === null || z === null || !cool('tplant', 600)) return;
        if (!(inv.sapling > 0)) return toast('Нет саженцев: выкорчуй пень или потряси дерево');
        const h = W.height(x, z);
        if (Math.hypot(x - me.x, z - me.z) > 5 || h < .4 || h > 16 || this.protectedAt(x, z, 1.5) || this.W.houseAt(x, z)) return toast('Здесь дерево не вырастет');
        if (W.obsNear(x, z).some(o => !(o.tr && W.felled.has(o.tr)) && (o.b ? x > o.x0 - 1 && x < o.x1 + 1 && z > o.z0 - 1 && z < o.z1 + 1 : Math.hypot(o.x - x, o.z - z) < o.r + 1.4))) return toast('Слишком тесно — отойди от деревьев, камней и стен');
        for (const c of this.crops.values()) if (Math.hypot(c.x - x, c.z - z) < (c.k === 3 ? 2.6 : 1.2)) return toast('Слишком близко к другому растению');
        if ([...this.crops.values()].filter(c => c.k === 3).length >= 400) return toast('В мире уже очень много посаженных деревьев');
        const c = { id: this.cropId++, x: r2(x), z: r2(z), k: 3, g: 0 };
        this.crops.set(c.id, c); this.addItem(me, 'sapling', -1); this.blocksDirty = true; this.ptObs = null;
        this.broadcast({ t: 'crop', c: this.cpub(c) }); anim(64); toast('Саженец посажен! Через несколько минут вырастет дерево');
        break;
      }
      case 'feedgrass': {
        if (!mob || ![0, 1, 4, 6, 7, 18].includes(mob.kind) || mob.rider || me.riding ||
            Math.abs(me.y - mob.y) > 1.6 || !cool('feedgrass', 1500) || (mob.grassUntil || 0) > now) return;
        if (!(inv.grass > 0)) return toast('Нужна трава');
        this.addItem(me, 'grass', -1);
        mob.grassUntil = now + 30000;
        if (!mob.owner) { mob.follow = me.id; mob.followUntil = now + 12000; }
        anim(80);
        fx('hearts', mob.x, mob.y + 1.3, mob.z);
        break;
      }
      case 'feed': {
        if (!mob) return;
        const it = food(); if (!it) return toast('Нужна еда: яблоко, конфета или кокос — потряси дерево');
        this.addItem(me, it, -1); anim(80); fx('hearts', mob.x, mob.y + 1.6, mob.z);
        if (mob.kind === 23) { this.birdUp(mob, me.x, me.z, now); return toast('Птичка склевала крошки и упорхнула'); }
        if (HOST.has(mob.kind)) { mob.calm = now + 20000; say(mob, 'Ням…'); return toast('Чудище жуёт и 20 секунд никого не трогает'); }
        if (mob.kind === 11) return toast('Житель вежливо отказывается');
        if (mob.owner && mob.hp0) this.petHeal(mob, .4);
        mob.fed = mob.fed || {}; mob.fed[me.id] = (mob.fed[me.id] || 0) + 1;
        if (mob.fed[me.id] >= 3 && !mob.owner) {
          if (this.petN(me) >= this.PETS) return toast('У тебя уже три питомца. Одного можно отпустить на волю: подойди к нему и открой меню');
          else { mob.owner = me.id; mob.hunt = 0; mob.hp0 = 0; mob.name = `${['Звёздочка', 'Пушок', 'Бублик', 'Ромашка', 'Уголёк', 'Персик'][mob.id % 6]}`; say(mob, '♥'); this.sys(`${me.name} приручает питомца: ${mob.name}!`); this.addXp(me, 15); break; }
        }
        mob.follow = me.id; mob.followUntil = now + (me.role === 4 ? 180000 : 90000); mob.angry = 0; mob.charge = null;
        toast(mob.owner === me.id ? 'Питомец доволен!' : `Ходит за тобой. Покорми ещё ${Math.max(0, 3 - mob.fed[me.id])} р., чтобы приручить`);
        break;
      }
      case 'vpart': { // верстак: колёса, мотор, канистра
        const P = PARTS[m.p]; if (!P || !cool('vpart', 350)) return;
        if (!this.blockObs(me.x, me.z).some(o => o.k === 44 && Math.hypot((o.x0 + o.x1) / 2 - me.x, (o.z0 + o.z1) / 2 - me.z) < 4)) return toast('Нужен верстак рядом');
        for (const [r, v] of Object.entries(P.cost)) if ((inv[r] | 0) < v) return toast(`Не хватает: ${ITEM_NAMES[r]} (нужно ${v})`);
        for (const [r, v] of Object.entries(P.cost)) this.addItem(me, r, -v);
        this.addItem(me, m.p, 1); anim(68); fx('break', me.x, me.y + 1, me.z); toast(`Готово: ${P.n}!`);
        break;
      }
      case 'vbuild': { // верстак: собрать машину перед собой
        const k = m.v | 0, V = VEH[k]; if (!V || !cool('vbuild', 1500)) return;
        const wb = this.blockObs(me.x, me.z).find(o => o.k === 44 && Math.hypot((o.x0 + o.x1) / 2 - me.x, (o.z0 + o.z1) / 2 - me.z) < 4);
        if (!wb) return toast('Нужен верстак рядом');
        if ([...this.mobs.values()].filter(q => isVeh(q.kind) && q.cown === me.uid).length >= 6) return toast('У тебя уже 6 машин — разбери одну');
        if (V.ny && !extras.season()) return toast('Сани собирают только под Новый год: с 15 декабря по 14 января');
        for (const [r, v] of Object.entries(V.cost)) if ((r === 'gems' ? me.gems : inv[r] | 0) < v) return toast(`Не хватает: ${r === 'gems' ? 'кристаллы' : ITEM_NAMES[r]} (нужно ${v})`);
        const wx = (wb.x0 + wb.x1) / 2, wz = (wb.z0 + wb.z1) / 2, a = Math.atan2(me.x - wx, me.z - wz), body = mobBody(k, false, true);
        let x = 0, z = 0, found = false;
        for (const r of V.boat ? [3, 4, 5, 6, 7, 8.5, 10, 12, 14, 16, 18, 20.5, 23, 26, 29, 32] : [2.4, 3.2, 4.2, 5.4, ...(V.air ? [6.5, 8] : [])]) { const nn = r > 11 ? 24 : 12; for (let i = 0; i < nn && !found; i++) { const b = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI * 2 / nn; x = wx + Math.sin(b) * r; z = wz + Math.cos(b) * r; const y = this.carGround(x, z);
          found = (V.boat ? W.waterDepth(x, z) > V.boat + .15 : V.water || W.height(x, z) > .1) && ![...W.obsNear(x, z), ...this.blockObs(x, z)].some(o => mobHits(x, y, z, body, o)) && ![...this.mobs.values()].some(q => isVeh(q.kind) && Math.hypot(q.x - x, q.z - z) < body.r + mobBody(q.kind).r + .3); } if (found) break; }
        if (!found) return toast(V.boat ? 'Нужна глубокая вода рядом: поставь верстак не дальше 30 метров от моря или озера' : 'Вокруг верстака тесно — машине негде встать');
        for (const [r, v] of Object.entries(V.cost)) r === 'gems' ? this.setGems(me, me.gems - v) : this.addItem(me, r, -v);
        this.blocksDirty = true; const car = this.spawnVehicle(k, x, z, a, { cown: me.uid, cname: me.name, v: Math.floor(Math.random() * 4) });
        this.broadcast({ t: 'fx', k: 'poof', x: r2(car.x), y: r2(car.y + .6), z: r2(car.z) }); this.addXp(me, 10);
        toast(`${V.n} собран(а)! Подойди → E → «Сесть за руль». ${V.desc}`); this.sys(`${me.name} собрал(а): ${V.n}!`);
        break;
      }
      case 'vlight': { const car = this.mobs.get(me.riding); if (!car || !isVeh(car.kind) || !cool('vlight', 250)) return; car.lit = !car.lit; break; }
      case 'horn': { const car = this.mobs.get(me.riding); if (!car || !isVeh(car.kind) || !cool('horn', 600)) return; this.broadcast({ t: 'horn', id: car.id, k: car.kind, ...(car.kind === 31 ? { s: now % 65536 } : {}) }); if (car.kind === 31) for (const id of car.pass) this.broadcast({ t: 'anim', id, e: 3 }); break; }
      case 'vseat': { // пассажиром
        if (!mob || !isVeh(mob.kind) || me.riding || me.seat || me.cuffedBy) return;
        if (mob.pass.length >= VEH[mob.kind].seats) return toast(VEH[mob.kind].seats ? 'Все места заняты' : 'Тут нет места для пассажира');
        mob.pass.push(me.id); me.seat = mob.id; this.broadcast({ t: 'seat', pid: me.id, id: mob.id, i: mob.pass.length - 1 }); toast('Едем! E — выйти');
        break;
      }
      case 'vout': this.unseat(me); break;
      case 'vtrunk': {
        // mob уже проверен на расстояние до игрока. Состояние задаём явно на случай повторных пакетов.
        if (!this.canTrunk(mob, me) || typeof m.open !== 'boolean' || mob.trunk === m.open) return;
        if (me.riding !== mob.id && me.seat !== mob.id && Math.abs(me.y - mob.y) > 3.6) return;
        if (!cool('vtrunk', 600)) return;
        mob.trunk = m.open; this.blocksDirty = true;
        break;
      }
      case 'vdj': { // «Пульт для всех»: хозяин или водитель разрешает всем рядом управлять музыкой
        const car = mob || this.mobs.get(me.riding || me.seat);
        if (!car || car.kind !== 31 || !cool('vdj', 500)) return;
        if (!this.canTrunk(car, me)) return toast('Пульт раздаёт водитель или хозяин диско-кара');
        car.djAll = !car.djAll;
        return toast(car.djAll ? '🎛 Пульт для всех: теперь музыку могут менять все рядом' : '🎛 Пульт снова только у водителя, пассажиров и хозяина');
      }
      case 'vvol': { // громкость музыки диско-кара, слышна всем
        const car = mob || this.mobs.get(me.riding || me.seat);
        if (!car || car.kind !== 31 || !cool('vvol', 120)) return;
        if (!this.canDJ(car, me)) return toast(car.djAll ? 'Музыкой управляют все рядом' : 'Музыкой управляют водитель, пассажиры и хозяин. Хозяин может открыть «Пульт для всех»');
        car.mvol = Math.max(0, Math.min(150, Math.round((+m.v || 0) / 10) * 10));
        break;
      }
      case 'vmusic': { // диско-кар: музыка с YouTube по ссылке
        const car = mob || this.mobs.get(me.riding || me.seat);
        if (!car || car.kind !== 31 || !cool('vmusic', 3000)) return;
        if (!this.canDJ(car, me)) return toast(car.djAll ? 'Музыкой управляют все рядом' : 'Музыкой управляют водитель, пассажиры и хозяин. Хозяин может открыть «Пульт для всех»');
        if (m.off) { carAudio.release(car); car.yt = ''; car.radioT = 0; return toast('Музыка выключена'); }
        if (m.radio === 1) {
          carAudio.release(car); car.yt = ''; car.radioT = now;
          return toast('🎵 Музыка играет! Её слышно всем рядом с машиной');
        }
        const u = clean(m.u, 300), id = (u.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([A-Za-z0-9_-]{11})/) || u.match(/^([A-Za-z0-9_-]{11})$/) || [])[1];
        if (!id) return toast('Не похоже на ссылку YouTube. Пример: https://youtu.be/xxxxxxxxxxx');
        if (car.song && car.yt === id) return;
        if (!cool('vtrack', 10000)) return toast('Подожди немного перед сменой трека');
        car.radioT = 0; car.yt = id; car.ytT = now;
        toast('Готовим пространственный звук…');
        const pid = me.id;
        carAudio.start(this, car, msg => {
          const player = this.byId(pid); if (player) this.toast(player, msg);
        });
        break;
      }
      case 'vcargo': { // кузов
        if (!mob || !isVeh(mob.kind) || !VEH[mob.kind].cargo || !cool('vcargo', 500)) return;
        if (mob.lock && mob.cown !== me.uid) return toast('Машина заперта хозяином');
        if (m.op === 'put') { let room = VEH[mob.kind].cargo - this.cargoN(mob), n = 0; for (const r of CARGO_RES) { const k = Math.min(inv[r] | 0, room); if (k > 0) { this.addItem(me, r, -k); mob.cargo[r] = (mob.cargo[r] | 0) + k; room -= k; n += k; } } toast(n ? `В кузов: ${n} шт. (свободно ${room})` : room ? 'Нечего грузить: кузов берёт сырьё' : 'Кузов полон'); }
        else { let n = 0; const left = {}; for (const [r, v] of Object.entries(mob.cargo)) if (r[0] === '#') left[r] = v; else { this.addItem(me, r, v); n += v; } mob.cargo = left; toast(n ? `Из кузова: ${n} шт.` : 'Кузов пуст'); }
        this.blocksDirty = true; anim(79); break;
      }
      case 'vfuel': { // канистра или бензоколонка
        if (!mob || !isVeh(mob.kind) || !VEH[mob.kind].fuel || !cool('vfuel', 500)) return; const V = VEH[mob.kind];
        if (mob.fuel >= V.fuel - .5) return toast('Бак и так полный');
        const pump = this.blockObs(mob.x, mob.z).some(o => o.k === 43 && Math.hypot((o.x0 + o.x1) / 2 - mob.x, (o.z0 + o.z1) / 2 - mob.z) < 5);
        if (pump && (inv.oil | 0) >= 1) { this.addItem(me, 'oil', -1); mob.fuel = V.fuel; toast('Бензоколонка: полный бак за 1 нефть'); }
        else if ((inv.fuel | 0) >= 1) { this.addItem(me, 'fuel', -1); mob.fuel = Math.min(V.fuel, mob.fuel + 60); toast('Залито из канистры'); }
        else return toast(pump ? 'Нужна 1 нефть (копай поглубже)' : 'Нужна канистра бензина (верстак) или бензоколонка рядом');
        this.blocksDirty = true;
        const driver = mob.rider && this.byId(mob.rider);
        if (driver) this.sendTo(driver, { t: 'fuel', id: mob.id, f: this.fuelPercent(mob) });
        this.broadcast({ t: 'fx', k: 'steam', x: r2(mob.x), y: r2(mob.y + 1), z: r2(mob.z) }); break;
      }
      case 'vpaint': { if (!mob || !isVeh(mob.kind) || (mob.cown !== me.uid) || !cool('vpaint', 500)) return; this.blocksDirty = true; mob.v = (mob.v + 1) & 7; fx('hearts', mob.x, mob.y + 1.2, mob.z); break; }
      case 'vlock': { if (!mob || !isVeh(mob.kind) || mob.cown !== me.uid) return; this.blocksDirty = true; mob.lock = !mob.lock; toast(mob.lock ? 'Заперто: рулить можешь только ты' : 'Открыто: рулить может любой'); break; }
      case 'vtake': { // разобрать — вернуть детали и груз
        if (!mob || !isVeh(mob.kind) || mob.cown !== me.uid || mob.rider || !cool('vtake', 1500)) return; if (Object.keys(mob.cargo).some(k => k[0] === '#')) return toast('Сначала сдай или выбрось ящики из кузова');
        carAudio.release(mob);
        for (const id of [...mob.pass]) this.unseat(this.byId(id));
        for (const [r, v] of Object.entries(VEH[mob.kind].cost)) r === 'gems' ? this.setGems(me, me.gems + v) : this.addItem(me, r, v);
        for (const [r, v] of Object.entries(mob.cargo)) this.addItem(me, r, v);
        if (mob.tu) for (const [r, v] of Object.entries(tuneCost(mob.tu))) this.addItem(me, r, v);
        this.blocksDirty = true; this.mobs.delete(mob.id); this.broadcast({ t: 'mdie', id: mob.id, x: r2(mob.x), z: r2(mob.z), k: mob.kind }); toast('Разобрано: детали вернулись в карман');
        break;
      }
      case 'ride':
        if (mob && isVeh(mob.kind) && mob.lock && mob.cown !== me.uid) return toast('Машина заперта хозяином. Можно сесть пассажиром');
        if (mob && isVeh(mob.kind) && me.seat) this.unseat(me);
        if (!mob || !RIDE.has(mob.kind) || mob.rider || mob.car || me.riding || me.cuffedBy) return;
        if (me.captive) return toast('Сначала доведи задержанного');
        const mounted = mobBody(mob.kind, false, true), bare = this.bodyOf(mob); // во что машина уже упёрлась, посадке не мешает
        if (W.obsNear(mob.x, mob.z).some(o => mobHits(mob.x, mob.y, mob.z, mounted, o) && !mobHits(mob.x, mob.y, mob.z, bare, o))) return toast('В проходе кто-то стоит');
        this.ride(me, mob);
        toast(mob.kind === 1 ? 'Родео! Жми пробел, когда бык брыкается' : isVeh(mob.kind) ? `За рулём! W/S — газ/тормоз, A/D — руль, E — выйти. ${VEH[mob.kind].desc}` : 'Поехали! E — слезть');
        if (isVeh(mob.kind) && VEH[mob.kind].fuel) this.sendTo(me, { t: 'fuel', id: mob.id, f: this.fuelPercent(mob) });
        break;
      case 'dismount': this.unride(me); break;
      case 'shear': {
        if (!mob || mob.kind !== 4) return;
        if (now < mob.milkT) return toast('Шерсть ещё не отросла');
        mob.milkT = now + 60000; const n = (me.role === 4 ? 2 : 1) + (Math.random() < .5 ? 1 : 0);
        this.addItem(me, 'wool', n); anim(81); say(mob, 'Бее!'); toast(`+${n} шерсть`);
        break;
      }
      case 'egg': {
        if (!mob || mob.kind !== 5) return;
        if (now < mob.milkT) return toast('Курица пока не снеслась');
        mob.milkT = now + 45000; const n = me.role === 4 ? 2 : 1;
        this.addItem(me, 'egg', n); anim(65); say(mob, 'Ко-ко!'); toast(`+${n} яйцо`);
        break;
      }
      case 'townWater': {
        if (!cool('bucket', 350)) return;
        const near = W.facilityAt(me.x, me.y, me.z);
        if (!near || !['well', 'fountain'].includes(near.k)) return;
        if (!['bucket', 'ibucket'].includes(me.hand) || !this.hasTool(me, me.hand) || (me.prof.bk ?? -1) >= 0)
          return toast('Возьми пустое ведро');
        this.wear(me, me.hand);
        me.prof.bk = 0;
        profDirty = true;
        this.broadcast({ t: 'bk', id: me.id, v: 0 });
        anim(83);
        toast('Ведро наполнено водой');
        break;
      }
      case 'trade': {
        if (!cool('trade', 450) || typeof m.op !== 'string') return;
        if (m.stall === true) {
          if (mob || W.facilityAt(me.x, me.y, me.z)?.k !== 'stall') return;
        } else if (!mob || mob.kind !== 11 || Math.abs(me.y - mob.y) > 2.5) return;
        const T = { milk: ['milk', 3, 1], egg: ['egg', 3, 1], wool: ['wool', 3, 1], pumpkin: ['pumpkin', 1, 1] };
        if (m.op === 'fish') { if ((inv.fish | 0) < 2) return toast('Нужно 2 × ' + ITEM_NAMES.fish); this.addItem(me, 'fish', -2); this.addItem(me, 'bread', 1); if (mob) say(mob, 'По рукам!'); return toast('Обмен: 2 рыбы → хлеб'); }
        if (m.op === 'seeds' || m.op === 'bread') {
          if (me.gems < 1) return toast('Нужен 1 кристалл');
          this.setGems(me, me.gems - 1); this.addItem(me, m.op, m.op === 'seeds' ? 4 : 1); if (mob) say(mob, 'Спасибо!'); return toast(m.op === 'seeds' ? '+4 семена' : '+1 хлеб');
        }
        const t = T[m.op]; if (!Array.isArray(t)) return;
        if ((inv[t[0]] | 0) < t[1]) return toast(`Нужно ${t[1]} × ${ITEM_NAMES[t[0]]}`);
        if (!this.gain(me, 'trade', t[2])) return toast('Сейчас больше не покупают — приходи позже'); this.addItem(me, t[0], -t[1]); if (mob) say(mob, 'По рукам!'); toast(`Продано: ${t[1]} × ${ITEM_NAMES[t[0]]} → ${t[2]} ✦`);
        break;
      }
      case 'vtalk': {
        if (!mob || mob.kind !== 11 || !cool('vtalk', 2500)) return;
        if (mob.sleep) { this.broadcast({ t: 'say', m: mob.id, text: pick(['Хр-р-р… ещё пять минуточек…', 'Zzz… кто там?.. Утром приходи…', 'Мм… мне снились пироги…']) }); break; }
        if (mob.task?.k === 'talk' || mob.task?.k === 'wait') mob.task = null;
        const L = mob.guard && Math.random() < .6 ? pick(VGUARD) : this.night() && Math.random() < .5 ? pick(VNIGHT) : pick(VCHAT);
        mob.task = { k: 'wait', tgt: 0, until: now + 6000 };
        say(mob, Array.isArray(L) ? L[0] : L);
        if (Array.isArray(L)) setTimeout(() => this.mobs.has(mob.id) && say(mob, L[1]), 2600);
        break;
      }
      case 'quest': {
        if (!mob || mob.kind !== 11) return;
        const [it, n, rew] = QUESTS[(mob.id * 7 + mob.q) % QUESTS.length];
        if ((inv[it] | 0) < n) { say(mob, `Принеси ${n} × ${ITEM_NAMES[it]}`); return toast(`Задание от ${mob.name}: принеси ${n} × ${ITEM_NAMES[it]}. Награда: ${rew} ✦`); }
        this.addItem(me, it, -n); const pay = this.gain(me, 'quest', rew); if (!pay) this.addItem(me, 'bread', 1); this.addXp(me, 20); mob.q++;
        say(mob, 'Вот спасибо!'); toast(pay ? `Задание выполнено: +${pay} кристаллов` : 'Задание выполнено! Житель угостил тебя хлебом'); fx('hearts', mob.x, mob.y + 2, mob.z);
        break;
      }
      case 'harvest': {
        const c = this.crops.get(m.id); if (!c || Math.hypot(c.x - me.x, c.z - me.z) > 3) return;
        if (c.k === 3) {
          if (c.g < 1) return toast(`Деревце растёт: ${Math.round(c.g * 100)}%`);
          if (!isAxe(me.hand)) return toast('Срубить дерево можно топором');
          this.crops.delete(c.id); this.blocksDirty = true; this.ptObs = null; this.broadcast({ t: 'crop-', id: c.id, fell: 1 });
          this.addItem(me, 'wood', 4); const sp = Math.random() < .6 ? 1 : 0; if (sp) this.addItem(me, 'sapling', 1); anim(60); toast('+4 дерево' + (sp ? ', +1 саженец' : ''));
          break;
        }
        if (c.g < 1) return toast(`Ещё не созрело: ${Math.round(c.g * 100)}%`);
        const it = ['carrot', 'wheat', 'pumpkin'][c.k], n = (c.k === 2 ? 1 : 2) * (me.role === 4 || me.role === 13 ? 2 : 1) + (this.sk(me, 12) ? 1 : 0) + this.skMore(me, 3);
        this.crops.delete(c.id); this.blocksDirty = true; this.broadcast({ t: 'crop-', id: c.id });
        this.addItem(me, it, n); this.addItem(me, 'seeds', 1 + (Math.random() < .5 ? 1 : 0)); anim(66); toast(`+${n} ${ITEM_NAMES[it]}, +семена`);
        break;
      }
      case 'recipe': {
        const R = RECIPES[m.r]; if (!R) return;
        if (!this.nearFire(me.x, me.z) && me.role !== 7) return toast('Нужен костёр (или роль повара)');
        for (const [k, v] of Object.entries(R[0])) if ((inv[k] | 0) < v) return toast(`Для «${R[1]}» нужно: ` + Object.entries(R[0]).map(([a, b]) => `${b} ${ITEM_NAMES[a]}`).join(', '));
        if (me.cookUntil > now) return toast('На огне уже что-то готовится — подожди');
        for (const [k, v] of Object.entries(R[0])) this.addItem(me, k, -v);
        const n = me.role === 7 ? 2 : 1, cnt = Object.values(R[0]).reduce((s, v) => s + v, 0), r = m.r;
        this.cookLater(me, Math.min(10, 2 + cnt * 1.4), R[1], () => { this.addItem(me, r, n); this.toast(me, `Готово: ${R[1]} ×${n}`); });
        anim(77); fx('steam', me.x, me.y + 1.5, me.z);
        break;
      }
      case 'door': case 'sleep': {
        let gx = int(m.x, -40000, 40000), gy = int(m.y, -10, 100), gz = int(m.z, -40000, 40000), b = gx === null ? null : this.blocks.get(this.bkey(gx, gy, gz));
        if (b && b.k === 36) { const a = (b.c | 0) * Math.PI / 2; gx += Math.round(Math.sin(a)); gz += Math.round(Math.cos(a)); b = this.blocks.get(this.bkey(gx, gy, gz)); if (!b || b.k !== 16) return; }
        if (!b || Math.hypot((gx + .5) * BS - me.x, (gz + .5) * BS - me.z) > 4.2) return;
        if (a === 'door' && b.k === 12 && !this.canEdit(me, (b.x + .5) * BS, (b.z + .5) * BS, true)) return toast('Дверь заперта: хозяин участка тебя не пускал');
        if (a === 'door' && b.k === 12) {
          if (b.open) {
            const a0 = (b.c | 0) * Math.PI / 2, boxes = [blockBox(b.x, b.y, b.z, 12)];
            for (const sign of [-1, 1]) {
              const o = this.blocks.get(this.bkey(b.x + sign * Math.round(Math.cos(a0)), b.y, b.z - sign * Math.round(Math.sin(a0))));
              if (o && o.k === 12 && o.open && (o.c | 0) === (b.c | 0)) boxes.push(blockBox(o.x, o.y, o.z, 12));
            }
            if (this.occupied(boxes)) return toast('В проходе кто-то стоит');
          }
          if (b.open) for (const p of this.players.values()) if (p.x > b.x * BS - .3 && p.x < (b.x + 1) * BS + .3 && p.z > b.z * BS - .3 && p.z < (b.z + 1) * BS + .3 && Math.abs(p.y - b.y * BS) < 2) return toast('В проходе кто-то стоит');
          b.open = !b.open; b.obs = b.open ? null : blockBox(b.x, b.y, b.z, b.k, b.c); this.blocksDirty = true; this.broadcast({ t: 'blk', b: this.bpub(b) }); anim(76);
          { // вторая створка двойной двери открывается вместе
            const a0 = (b.c | 0) * Math.PI / 2, ux = Math.round(Math.cos(a0)), uz = Math.round(-Math.sin(a0));
            for (const s of [-1, 1]) { const o = this.blocks.get(this.bkey(b.x + ux * s, b.y, b.z + uz * s)); if (o && o.k === 12 && (o.c | 0) === (b.c | 0) && o.open !== b.open) { o.open = b.open; o.obs = o.open ? null : blockBox(o.x, o.y, o.z, o.k); this.broadcast({ t: 'blk', b: this.bpub(o) }); } }
          }
        }
        if (a === 'sleep' && b.k === 16) {
          const bedY = W.fitBed(b);
          if (me.riding || me.captive || me.fish || Math.abs(me.y - bedY - .6) > 2.5 || this.hs.hide.has(me.id) || this.hs.seek.has(me.id)) return;
          const [fx, fz] = this.bedFoot(b), head = this.bkey(gx, gy, gz), foot = this.bkey(fx, gy, fz);
          const other = this.blocks.get(foot);
          if (other?.k !== 36 || (other.c | 0) !== (b.c | 0)) return;
          if ([...this.players.values()].some(p => p.sleep?.head === head)) return toast('Эта кровать уже занята');
          me.prof.bed = me.prof.bed || {}; const nb = !(me.prof.bed[this.seed] && me.prof.bed[this.seed].join() === [gx, gy, gz].join()); me.prof.bed[this.seed] = [gx, gy, gz]; profDirty = true;
          if (nb) { this.sendTo(me, { t: 'bed', b: [gx, gy, gz] }); toast('Кровать запомнила тебя: после обморока очнёшься здесь'); }
          if (!this.night()) return nb ? undefined : toast('Спать можно только ночью');
          me.sleep = { head, foot };
          Object.assign(me, { x: (gx + fx + 1) * BS / 2, z: (gz + fz + 1) * BS / 2,
            y: bedY + .6, ry: wrap((b.c | 0) * Math.PI / 2 + Math.PI), mv: 0, vx: 0, vz: 0, lastMove: now });
          this.bedState(me); toast('Ты лёг спать. Если уснут все — наступит утро');
          const all = [...this.players.values()];
          if (all.every(p => p.sleep)) { this.dayT0 = now - .975 * DAY_LEN * 1000; this.blood = false; this.sys('Все уснули… Наступает утро!'); this.broadcast({ t: 'day', ph: this.dayPh(), blood: false }); }
          else this.sys(`${me.name} спит. Чтобы наступило утро, лягте спать все (${all.filter(p => p.sleep).length}/${all.length})`);
        }
        break;
      }
      case 'taunt':
        if (!mob || mob.kind !== 1) return;
        anim(1); this.anger(mob, me); toast('Тореадор! Уворачивайся — за каждое «Оле!» кристалл');
        break;
      case 'cure':
        if (!mob || mob.kind !== 3 || me.role !== 5) return;
        this.mobs.delete(mob.id); anim(14);
        this.broadcast({ t: 'mdie', id: mob.id, x: r2(mob.x), z: r2(mob.z), cured: 1 });
        if (mob.wasV) { const v = this.spawnMob(11, mob.x, mob.z); v.name = mob.wasV; say(v, 'Спасибо, доктор!'); }
        this.gain(me, 'cure', 2);
        this.sys(`${me.name} вылечивает зомби — он снова житель!`);
        break;
      // ---- деревья, камни, костёр ----
      case 'chop': case 'mine': {
        const cx = num(m.cx, -9999, 9999), cz = num(m.cz, -9999, 9999);
        if (cx === null || cz === null) return;
        const c = W.chunk(cx, cz), o = a === 'chop' ? c.trees[m.i | 0] : c.rocks[m.i | 0];
        if (!o || Math.hypot(o.x - me.x, o.z - me.z) > (a === 'chop' ? 3.4 : o.s + 2.4)) return;
        if (a === 'chop' && W.isFelled(cx, cz, m.i | 0)) return toast('Тут только пень — дерево вырастет заново');
        if (a === 'mine' && W.felled.has(o.key)) return toast('Тут только щебень — камень ещё не вырос');
        const PK = (LD.PICK[me.hand] || [0])[0], AX = isAxe(me.hand);
        const key = a + cx + ',' + cz + ',' + (m.i | 0); let u = this.uses.get(key);
        if (!u || now - u.t > 180000) u = { n: 0, t: now };
        if (a === 'chop' && o.k !== 5 && u.n + 1 >= Math.max(1, (AX ? LD.AXE[me.hand] : me.role === 6 ? 4 : 5) - (this.sk(me, 2) ? 1 : 0))) { // дерево падает
          this.uses.delete(key); const tk = cx + ',' + cz + ',' + (m.i | 0); this.felled.set(tk, now + 300000); W.felled.add(tk);
          const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz) || 1, n = (3 + Math.floor(Math.random() * 3) + (AX ? 2 : 0) + (me.hand === 'staxe' || me.hand === 'taxe' ? 2 : 0)) * (me.hand === 'xaxe' ? 2 : 1) + (me.armSet === 1 ? 3 : 0) + (this.sk(me, 2) ? 2 : 0) + this.skMore(me, 0);
          this.addItem(me, 'wood', n); anim(60); toast(`Дерево падает! +${n} дерева`); if (AX) this.wear(me);
          this.broadcast({ t: 'fell', cx, cz, i: m.i | 0, dx: dx / d, dz: dz / d, by: me.id }); this.blocksDirty = true;
          if (Math.random() < .3) { this.addItem(me, 'seeds', 1); }
          break;
        }
        if (a === 'mine' && u.n + 1 >= Math.max(1, (PK >= 5 ? 1 : PK >= 3 ? 2 : PK || me.role === 10 ? 3 : 5) - (this.sk(me, 3) ? 1 : 0))) { // камень рассыпается
          this.uses.delete(key); this.felled.set(o.key, now + 360000); W.felled.add(o.key);
          const n = 3 + Math.floor(Math.random() * 3) + (PK ? 2 : 0) + this.skMore(me, 0); this.addItem(me, 'stone', n); anim(61); toast(`Камень раскололся! +${n} камня`); if (PK) this.wear(me);
          const hi = o.y > 6, x = Math.random() < (hi ? .8 : .5) && this.landOre(o.x, o.z, Math.max(1, PK)); if (x) { this.addItem(me, x, hi ? 2 : 1); toast(`+${hi ? 2 : 1} ${ITEM_NAMES[x]}`); }
          this.broadcast({ t: 'crumble', cx, cz, i: o.i, by: me.id }); this.blocksDirty = true;
          break;
        }
        if (u.n >= (AX || PK ? 6 : 4)) return toast(a === 'chop' ? 'Это дерево пока хватит рубить — приходи позже' : 'Тут камня больше нет — приходи позже');
        u.n++; this.uses.set(key, u); if (this.uses.size > 4000) this.uses.delete(this.uses.keys().next().value);
        const res = a === 'chop' ? 'wood' : 'stone', tool = a === 'chop' ? AX : PK;
        const n = (me.role === 6 || (a === 'mine' && me.role === 10) ? 2 : 1) * (tool ? 2 : 1) + (Math.random() < .3 ? 1 : 0);
        this.addItem(me, res, n); anim(a === 'chop' ? 60 : 61); toast(`+${n} ${ITEM_NAMES[res]}`); if (tool) this.wear(me);
        if (Math.random() < .35) { const x = a === 'chop' ? LD.RUBBER.has(W.biomeAt(o.x, o.z)) && 'rubber' : this.landOre(o.x, o.z, Math.max(1, PK)); if (x) { this.addItem(me, x, 1); toast(`+1 ${ITEM_NAMES[x]}`); } }
        if (a === 'chop') this.broadcast({ t: 'shake', cx, cz, i: o.i, by: 0, w: me.id }); else fx('dust', o.x, o.y + o.s * .6, o.z);
        break;
      }
      case 'snowgrab': {
        const bw = W.biomeW(me.x, me.z);
        if (!(bw[2] > .35 || bw[8] > .35 || W.height(me.x, me.z) > 14)) return toast('Тут нет снега — снежки лепят в снежных горах и ледяном краю');
        if (!cool('snowgrab', 1200)) return;
        if ((inv.snow | 0) >= 40) return toast('Больше снежков в карман не влезет');
        this.addItem(me, 'snow', 6); anim(83); toast('+6 снежков');
        break;
      }
      case 'cook': case 'pie': {
        if (!this.nearFire(me.x, me.z) && me.role !== 7) return toast('Нужен костёр (или роль повара)');
        const n = me.role === 7 ? 2 : 1;
        if (me.cookUntil > now) return toast('На огне уже что-то готовится — подожди');
        if (a === 'cook') { if (!inv.fish) return toast('Нет сырой рыбы — порыбачь у воды'); this.addItem(me, 'fish', -1); this.cookLater(me, 3, 'жареная рыба', () => { this.addItem(me, 'grilled', n); this.toast(me, `Готово: +${n} жареная рыба`); }); }
        else { if (!inv.apple || !inv.milk) return toast('Для пирога нужно яблоко и молоко'); this.addItem(me, 'apple', -1); this.addItem(me, 'milk', -1); this.cookLater(me, 7, 'пирог', () => { this.addItem(me, 'pie', n); this.toast(me, `Готово: +${n} пирог`); }); }
        anim(77); fx('steam', me.x, me.y + 1.5, me.z);
        break;
      }
      case 'warm':
        if (!this.nearFire(me.x, me.z) || now - (me.cd.warm || 0) < 8000) return;
        me.cd.warm = now; me.hp = Math.min(100, me.hp + 15); this.sendHp(me); anim(77); toast('Тепло! +15 здоровья');
        break;
      // ---- игроки ----
      case 'rps': {
        if (!pl) return; const c = int(m.c, 0, 2); if (c === null) return;
        const RN = ['камень', 'ножницы', 'бумага'];
        if (pl.rps && pl.rps.to === me.id && now - pl.rps.t < 30000) {
          const o = pl.rps.c; pl.rps = null; me.rps = null;
          const res = c === o ? 0 : (c - o + 3) % 3 === 2 ? 1 : -1;
          this.broadcast({ t: 'pair', a: me.id, b: pl.id, k: 'rps' });
          if (!res) this.sys(`Камень-ножницы-бумага: ${me.name} и ${pl.name} — оба ${RN[c]}. Ничья!`);
          else { const w = res > 0 ? me : pl, l = res > 0 ? pl : me; this.sys(`Камень-ножницы-бумага: ${w.name} (${RN[res > 0 ? c : o]}) побеждает ${l.name} (${RN[res > 0 ? o : c]})!`); this.addXp(w, 5); }
        } else { me.rps = { to: pl.id, c, t: now }; toast(`Ты загадал(а): ${RN[c]}. Ждём ход ${pl.name}`); this.toast(pl, `${me.name} зовёт сыграть в камень-ножницы-бумага! Подойди → E → выбери`); }
        break;
      }
      case 'plotget': case 'plotset': case 'plotfr': { // настройки участка
        const b = this.blocks.get(this.bkey(int(m.x, -40000, 40000), int(m.y, -10, 100), int(m.z, -40000, 40000)));
        if (!b || b.k !== 19 || Math.hypot((b.x + .5) * BS - me.x, (b.z + .5) * BS - me.z) > 8) return;
        if (a === 'plotget') return this.sendTo(me, this.plotPub(b, me));
        if (b.o !== me.uid) return toast('Это не твой участок');
        if (!cool('plot', 300)) return;
        const s = plotS(b);
        if (a === 'plotfr') { const u = String(m.uid || ''); b.fr = (b.fr || []).filter(q => q !== u); if (b.frn) delete b.frn[u]; }
        else {
          const r = int(m.r, PLOT_MIN, PLOT_MAX);
          if (r !== null && r !== s.r) { if (r > s.r && !this.plotRoom(b, r)) { let ok = s.r; while (ok < r && this.plotRoom(b, ok + 1)) ok++; this.toast(me, `Дальше мешает чужой участок — можно максимум ${ok} м`); s.r = ok; } else s.r = r; }
          if ([0, 1, 2].includes(m.b)) s.b = m.b; if ([0, 1].includes(m.d)) s.d = m.d;
          if (typeof m.n === 'string') { const n = m.n.replace(/[<>\n\r]/g, '').trim().slice(0, 24); if (n) b.txt = n; }
        }
        this.blocksDirty = true; this.broadcast({ t: 'blk', b: this.bpub(b) }); this.sendTo(me, this.plotPub(b, me));
        break;
      }
      case 'friend': {
        if (!pl) return;
        const locks = [...this.blocks.values()].filter(b => b.k === 19 && b.o === me.uid);
        if (!locks.length) return toast('Сначала поставь «Замок участка» в стройке');
        const on = !locks[0].fr.includes(pl.uid);
        for (const b of locks) { b.fr = b.fr.filter(u => u !== pl.uid); if (b.frn) delete b.frn[pl.uid]; if (on) { b.fr.push(pl.uid); (b.frn || (b.frn = {}))[pl.uid] = pl.name; } }
        this.blocksDirty = true; toast(on ? `${pl.name} теперь может заходить на твой участок` : `${pl.name} больше не может заходить на участок`);
        this.toast(pl, on ? `${me.name} пустил тебя на свой участок` : `${me.name} закрыл для тебя свой участок`);
        break;
      }
      case 'cave': {
        const mn = W.mineById(m.id); if (!mn || Math.hypot(mn.x - me.x, mn.z - me.z) > 4) return;
        this.addXp(me, 2); break;
      }
      case 'cart': { // обыскать вагонетку в шахте: иногда пусто
        const mn = W.mineById(m.id); if (!mn || me.y > -30 || !cool('cart', 800)) return;
        const ck = 'cart:' + mn.id, last = me.prof.cart && me.prof.cart[ck] || 0;
        if (now - last < 600000) return toast(`Ты уже обыскал эту вагонетку. Загляни через ${Math.ceil((600000 - (now - last)) / 60000)} мин`);
        if (!me.prof.cart || typeof me.prof.cart !== 'object') me.prof.cart = {}; me.prof.cart[ck] = now; profDirty = true;
        for (const k of Object.keys(me.prof.cart)) if (now - me.prof.cart[k] > 600000) delete me.prof.cart[k];
        this.broadcast({ t: 'fx', k: 'dust', x: me.x, y: me.y + .8, z: me.z }); anim(84);
        if (Math.random() < .35) return toast(['Вагонетка пустая — кто-то успел раньше', 'Пусто… только пыль и паутина', 'Ничего нет. Попробуй в другой шахте'][Math.floor(Math.random() * 3)]);
        const LOOT = [['coal', 2, 5, 30], ['iron', 1, 3, 22], ['stone', 3, 6, 18], ['gold', 1, 2, 10], ['arrow', 3, 8, 8], ['bread', 1, 2, 7], ['gems', 1, 3, 6], ['clay', 2, 4, 6], ['diamond', 1, 1, 2], ['fossil', 1, 1, 3]];
        const tot = LOOT.reduce((s, l) => s + l[3], 0), got = [];
        for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n; i++) {
          let r = Math.random() * tot, L = LOOT[0]; for (const l of LOOT) { r -= l[3]; if (r < 0) { L = l; break; } }
          const q = L[1] + Math.floor(Math.random() * (L[2] - L[1] + 1));
          if (L[0] === 'gems') { if (!this.gain(me, 'chest', q)) continue; } else this.addItem(me, L[0], q);
          got.push(`${q} ${L[0] === 'gems' ? 'кристаллы' : ITEM_NAMES[L[0]]}`);
        }
        if (Math.random() < .08) { const pool = ['knife', 'ipick', 'torch', 'compass'].filter(k => !this.hasTool(me, k)); if (pool.length) { const k = pool[Math.floor(Math.random() * pool.length)]; me.prof.tools.push(k); if (DUR[k]) me.prof.dur[k] = DUR[k]; this.sendTools(me); got.push(TOOLS[k].n); } }
        if (!got.length) return toast('Вагонетка пустая — кто-то успел раньше'); toast('Вагонетка: ' + got.join(', ') + '!'); fx('ole', me.x, me.y + 1, me.z);
        break;
      }
      case 'grass': {
        if (me.y < -20 || me.riding || !cool('grass', 650)) return;
        const cx = int(m.cx, -9999, 9999), cz = int(m.cz, -9999, 9999), i = int(m.i, 0, 35);
        if (cx === null || cz === null || i === null || Math.abs(Math.floor(me.x / W.CH) - cx) > 1 || Math.abs(Math.floor(me.z / W.CH) - cz) > 1) return;
        const g = W.chunk(cx, cz).grass.find(g => g.i === i);
        if (!g || Math.hypot(g.x - me.x, g.z - me.z) > 2.4 || (this.grassT.get(g.key) || 0) > now) return;
        const y = W.grassHeight(g);
        if (y === null || Math.abs(me.y - y) > 1.4) return;
        this.grassT.set(g.key, now + 150000);
        this.blocksDirty = true;
        this.broadcast({ t: 'grass', key: g.key, ms: 150000 });
        this.addItem(me, 'grass', 1);
        anim(66);
        toast('+1 трава');
        break;
      }
      case 'houseLight':
      case 'houseStairs':
      case 'roofLadder': {
        if (me.y < -20 || me.riding || !cool('house', 650)) return;
        const h = W.townOf(me.x, me.z)?.houses.find(h => h.id === m.id && !W.noHouse().has(h.id));
        if (!h) return;
        const inside = W.houseInterior(h, me.x, me.y, me.z);
        const level = W.houseLevel(h, me.y), floor = level ? h.upper : h.fy;
        const f = h.fixtures;
        if (a === 'houseLight') {
          if (!inside || Math.abs(me.y - floor) > 1.2) return;
          const key = h.id + '/' + level;
          const night = this.night();
          const on = m.auto === true ? null : !(this.houseLights.get(key) ?? night);
          if (on === null) this.houseLights.delete(key);
          else this.houseLights.set(key, on);
          this.blocksDirty = true;
          this.broadcast({ t: 'houseLight', key, on });
          break;
        }
        let x, y, z;
        if (a === 'houseStairs') {
          if (!inside || h.fl !== 2 || Math.hypot(me.x - f.stairs.x, me.z - f.stairs.z) > 2 ||
              Math.abs(me.y - floor) > 1) return;
          ({ x, z } = f.stairs);
          y = level ? h.fy : h.upper;
        } else {
          const l = f.ladder, above = W.roofHeight(h, me.x, me.z);
          const down = above !== null && me.y >= above - .25;
          if (inside || Math.hypot(me.x - l.x, me.z - l.z) > 2.05) return;
          if (!down && (me.x - l.x) * l.dx + (me.z - l.z) * l.dz > 0) return;
          x = l.x + l.dx * (down ? -1.05 : 1.1);
          z = l.z + l.dz * (down ? -1.05 : 1.1);
          y = down ? W.ground(x, z) : W.roofHeight(h, x, z);
          const from = down ? above : W.ground(l.x - l.dx, l.z - l.dz);
          if (y === null || Math.abs(from - me.y) > 1.3 || W.lavaAt(x, z)) return;
        }
        if (collide(x, z, .38, y + .22, W.obsNear(x, z)).hit) return toast('Проход занят');
        Object.assign(me, { x, y, z, mv: 0, vx: 0, vz: 0, lastMove: now });
        this.sendTo(me, { t: 'tp', x, y, z });
        break;
      }
      case 'bush': { // собрать ягоды с куста
        const cx = int(m.cx, -9999, 9999), cz = int(m.cz, -9999, 9999); if (cx === null || cz === null || !cool('bush', 500)) return;
        const bu = (W.chunk(cx, cz).bushes || [])[m.i | 0]; if (!bu || Math.hypot(bu.x - me.x, bu.z - me.z) > 3) return;
        if (this.cleared.has(bu.key)) return; if ((this.bushT.get(bu.key) || 0) > now) return toast('Ягоды ещё не выросли');
        this.bushT.set(bu.key, now + 240000); this.broadcast({ t: 'bush', key: bu.key, s: 240 }); anim(66);
        if (bu.k === 0) { this.addItem(me, 'wood', 1); if (Math.random() < .35) this.addItem(me, 'seeds', 1); toast('Набрал веточек'); }
        else { const it = ['', 'berry', 'blueberry', 'currant'][bu.k], n = 2 + Math.floor(Math.random() * 3); this.addItem(me, it, n); toast(`+${n} ${ITEM_NAMES[it]}`); }
        break;
      }
      case 'bushcut': { // вырубить куст топором — место освобождается навсегда
        const cx = int(m.cx, -9999, 9999), cz = int(m.cz, -9999, 9999); if (cx === null || cz === null || !cool('bushcut', 700)) return;
        const bu = (W.chunk(cx, cz).bushes || [])[m.i | 0]; if (!bu || this.cleared.has(bu.key) || Math.hypot(bu.x - me.x, bu.z - me.z) > 3.2) return;
        if (!isAxe(me.hand)) return toast('Куст вырубают топором (карман — I)');
        if (!this.canEdit(me, bu.x, bu.z)) return toast('Это чужой участок');
        this.cleared.add(bu.key); W.felled.add(bu.key); this.wear(me);
        this.broadcast({ t: 'clear', k: bu.key, by: me.id }); anim(60);
        const sp = Math.random() < .3; this.addItem(me, 'wood', 1); if (sp) this.addItem(me, 'seeds', 1);
        if (bu.k && !((this.bushT.get(bu.key) || 0) > now)) { const it = ['', 'berry', 'blueberry', 'currant'][bu.k]; this.addItem(me, it, 1); }
        toast('Куст вырублен: +1 дерево' + (sp ? ', +1 семена' : ''));
        break;
      }
      case 'drop': { // выбросить вещь на землю (или на блок)
        if (!cool('drop', 250) || this.drops.size > 600) return;
        const x = num(m.x, -LIMIT, LIMIT), y = num(m.y, -200, 200), z = num(m.z, -LIMIT, LIMIT); if (x === null || y === null || z === null || Math.hypot(x - me.x, z - me.z) > 3.5 || Math.abs(y - me.y) > 4) return;
        const d = { id: this.dropId++, x: r2(x), y: r2(y), z: r2(z), t: now, o: me.uid };
        if (m.tool) {
          const k = m.tool; if (!TOOLS[k] || !this.hasTool(me, k)) return;
          if ((me.prof.tn[k] | 0) > 0) { me.prof.tn[k]--; d.dur = DUR[k] || 0; }
          else { d.dur = me.prof.dur[k] || 0; delete me.prof.dur[k]; me.prof.tools = me.prof.tools.filter(t => t !== k); if (me.hand === k) { me.hand = ''; this.broadcast({ t: 'hand', id: me.id, k: '' }); } }
          d.tl = k; d.n = 1; profDirty = true; this.sendTools(me);
        } else {
          const k = m.k; if (!ITEMS.includes(k)) return; const n = Math.min(int(m.n, 1, 999) || 1, me.inv[k] | 0); if (n < 1) return;
          this.addItem(me, k, -n); d.k = k; d.n = n;
        }
        { const wl = this.W.waterLevel(d.x, d.z); if (wl !== null && d.y < wl - .4) d.y = r2(wl - .4); } // вещи в воде всплывают
        this.drops.set(d.id, d); this.broadcast({ t: 'drop', d }); anim(69);
        break;
      }
      case 'pickup': {
        const d = this.drops.get(m.id | 0); if (!d || Math.hypot(d.x - me.x, d.z - me.z) > 3 || Math.abs(d.y - me.y) > 3 || !cool('pickup', 150)) return;
        if (d.tl) {
          const k = d.tl; if (this.hasTool(me, k)) { if (!DUR[k] || (me.prof.tn[k] | 0) >= 9) return toast('Такое у тебя уже есть'); me.prof.tn[k] = (me.prof.tn[k] | 0) + 1; }
          else { me.prof.tools.push(k); if (DUR[k]) me.prof.dur[k] = d.dur || DUR[k]; }
          profDirty = true; this.sendTools(me); toast(`Подобрал: ${TOOLS[k].n}`);
        } else { this.addItem(me, d.k, d.n); toast(`Подобрал: ${d.n} ${ITEM_NAMES[d.k] || d.k}`); }
        this.drops.delete(d.id); this.broadcast({ t: 'drop-', id: d.id, by: me.id }); anim(65);
        break;
      }
      case 'gemhit': { // откалываем кристалл киркой
        const g = this.gems.get(m.id | 0); if (!g || !g.h || me.riding || Math.hypot(g.x - me.x, g.z - me.z) > 3) return;
        const pw = this.hasTool(me, me.hand) && PICK_POW[me.hand]; if (!pw) return toast('Кристалл крепко сидит в земле — возьми в руки кирку (карман — I)');
        if (!cool('gemhit', 550)) return;
        anim(61); this.wear(me); g.h = Math.max(0, g.h - pw - (me.role === 10 ? 1 : 0));
        if (g.h) return this.broadcast({ t: 'gemhit', id: g.id, h: g.h });
        this.gems.delete(g.id); this.broadcast({ t: 'gem-', id: g.id, by: me.id });
        this.setGems(me, me.gems + 1); toast('Кристаллы! +1');
        break;
      }
      case 'ore': {
        const mn = W.mineById(m.id); if (!mn) return;
        const cv = W.cave(mn), n = cv.nodes.find(q => q.i === m.i);
        if (!n || Math.hypot(n.x - me.x, n.z - me.z) > 3 || me.y > -30) return;
        const key = m.id + ':' + n.i; if ((this.ores.get(key) || 0) > now) return toast('Тут пока пусто — руда отрастёт');
        const pw = this.hasTool(me, me.hand) && PICK_POW[me.hand], rich = n.k === 1 || n.k === 2;
        if (!pw && (rich || me.role !== 10)) return toast('Руду добывают киркой (карман — I)');
        if (!cool('gemhit', 550)) return;
        anim(61); if (pw) this.wear(me);
        if (rich) { // кристаллы и золотая жила — за несколько ударов
          const h = (this.oreHp.get(key) ?? VEIN_HP) - pw - (me.role === 10 ? 1 : 0) - (this.sk(me, 3) ? 1 : 0);
          if (h > 0) { this.oreHp.set(key, h); return this.broadcast({ t: 'orehit', id: m.id, i: n.i, x: r2(n.x), y: r2(me.y), z: r2(n.z) }); }
          this.oreHp.delete(key);
        }
        const back = rich ? 1200 : 120; this.ores.set(key, now + back * 1000); this.broadcast({ t: 'ore', id: m.id, i: n.i, s: back });
        if (n.k === 1) { if (this.gain(me, 'ore', 1)) toast('Кристаллы! +1'); else { const q = this.landOre(mn.x, mn.z, 9) || 'coal'; this.addItem(me, q, 1); toast(`+1 ${ITEM_NAMES[q]}`); } }
        else if (n.k === 2) { this.addItem(me, 'stone', 2); this.addItem(me, 'gold', 1); const g = this.gain(me, 'ore', 2); toast(g ? `Золотая жила! +${g} ✦, +1 золото` : 'Золотая жила! +1 золото'); }
        else { const st = (me.role === 10 ? 4 : 2) * (/pick/.test(me.hand) ? 2 : 1); this.addItem(me, 'stone', st); if (Math.random() < .03 && this.gain(me, 'ore', 1)) toast(`Руда: +${st} камня и кристалл!`); else toast(`Руда: +${st} камня`); }
        fx('ole', n.x, me.y + 1, n.z);
        break;
      }
      case 'tickle': case 'selfie': case 'bow': case 'pillow':
        if (!pl) return;
        if (a === 'pillow') { const dx = pl.x - me.x, dz = pl.z - me.z, d = Math.hypot(dx, dz) || 1; this.sendTo(pl, { t: 'fling', dx: dx / d * .5, dz: dz / d * .5, up: 5, k: 'pillow' }); fx('feathers', pl.x, pl.y + 1.5, pl.z); }
        this.broadcast({ t: 'pair', a: me.id, b: pl.id, k: a });
        if (a === 'selfie' && now - (me.cd.selfie || 0) > 300000) { me.cd.selfie = now; if (this.gain(me, 'party', 1)) toast('Классное фото! +1 кристалл'); }
        break;
      case 'cake': {
        if (!pl) return;
        const it = inv.pie > 0 ? 'pie' : inv.candy > 0 ? 'candy' : null;
        if (!it) return toast('Нужен пирог или конфета, чтобы запустить в лицо');
        this.addItem(me, it, -1);
        this.broadcast({ t: 'pair', a: me.id, b: pl.id, k: 'cake' });
        break;
      }
      case 'mdance':
        if (!mob) return; anim(2);
        if (mob.kind === 3) { mob.calm = now + 15000; say(mob, 'Ыы-ыы ♪'); this.broadcast({ t: 'fx', k: 'mdance', id: mob.id, x: mob.x, y: mob.y, z: mob.z }); toast('Зомби танцует и 15 секунд никого не трогает'); }
        else { fx('hearts', mob.x, mob.y + 1.6, mob.z); say(mob, voice(mob.kind) + ' ♪'); this.broadcast({ t: 'fx', k: 'mdance', id: mob.id, x: mob.x, y: mob.y, z: mob.z }); }
        break;
      case 'brush':
        if (!mob || mob.kind === 3) return; anim(74); fx('hearts', mob.x, mob.y + 1.6, mob.z); say(mob, mob.kind === 21 ? 'Мурр-мурр' : voice(mob.kind) + ' ♥');
        mob.angry = 0; mob.charge = null;
        if (now - (me.cd.brush || 0) > 240000) { me.cd.brush = now; toast(this.gain(me, 'pet', 1) ? 'Животное довольно: +1 кристалл' : 'Животное довольно ♥'); }
        break;
      case 'hug': case 'dance': case 'handshake':
        if (!pl) return;
        this.broadcast({ t: 'pair', a: me.id, b: pl.id, k: a });
        break;
      case 'give': {
        if (!pl) return;
        const it = ['pie', 'grilled', 'apple', 'coconut', 'candy', 'milk', 'fish'].find(k => inv[k] > 0);
        if (!it) return toast('Нечем угостить');
        this.addItem(me, it, -1); this.addItem(pl, it, 1);
        this.broadcast({ t: 'pair', a: me.id, b: pl.id, k: 'give' });
        this.toast(pl, `${me.name} угощает: ${ITEM_NAMES[it]}`); toast(`Угощение: ${ITEM_NAMES[it]}`);
        break;
      }
      case 'heal':
        if (!pl || me.role !== 5 || now - (me.cd.heal || 0) < 4000) return;
        me.cd.heal = now; anim(14); fx('cure', pl.x, pl.y + 2, pl.z);
        pl.hp = Math.min(100, pl.hp + 40); this.sendHp(pl);
        if (pl.role === 8) { pl.role = 0; this.broadcast({ t: 'role', id: pl.id, r: 0 }); this.sys(`${me.name} вылечивает игрока ${pl.name} от зомби-вируса`); }
        else this.toast(pl, `${me.name} тебя лечит: +40 здоровья`);
        break;
    }
  }

  // ----- мяч -----
  goalNets(b, px, py, pz) {
    const W = this.W, F = W.F, R = BALL_R;
    for (const side of [-1, 1]) {
      const gx = F.x + side * F.hl;
      const u = (b.x - gx) * side, v = b.z - F.z, h = b.y - W.G0;
      if (u < -R - .3 || u > F.gd + R + .3 || Math.abs(v) > F.goalW + R + .3 || h > F.gh + R + .3) continue;
      if (Math.abs(v) < F.goalW) { // перекладина
        const dh = h - F.gh, d = Math.hypot(u, dh), mm = R + .12;
        if (d < mm && d > 1e-6) {
          const nu = u / d, nh = dh / d;
          b.x = gx + side * nu * mm; b.y = W.G0 + F.gh + nh * mm;
          const vu = b.vx * side, vn = vu * nu + b.vy * nh;
          if (vn < 0) { b.vx = (vu - 1.7 * vn * nu) * side; b.vy -= 1.7 * vn * nh; }
          continue;
        }
      }
      const u0 = (px - gx) * side, v0 = pz - F.z, h0 = py - W.G0;
      const inside0 = u0 > 0 && Math.abs(v0) < F.goalW && h0 < F.gh;
      if (inside0) { // сетка изнутри гасит мяч
        if (u > F.gd - R) { b.x = gx + side * (F.gd - R); if (b.vx * side > 0) b.vx *= -.15; b.vz *= .7; b.vy *= .8; }
        if (Math.abs(v) > F.goalW - R) { b.z = F.z + Math.sign(v) * (F.goalW - R); if (b.vz * Math.sign(v) > 0) b.vz *= -.15; }
        if (h > F.gh - R && u > .15) { b.y = W.G0 + F.gh - R; if (b.vy > 0) b.vy *= -.15; }
      } else {
        const inU = u > 0 && u < F.gd, inV = Math.abs(v) < F.goalW;
        if (inU && inV && h > F.gh - .05 && h < F.gh + R) { b.y = W.G0 + F.gh + R; if (b.vy < 0) b.vy *= -.25; b.vx *= .97; b.vz *= .97; }
        else if (inV && h < F.gh && u >= F.gd && u < F.gd + R) { b.x = gx + side * (F.gd + R); if (b.vx * side < 0) b.vx *= -.3; }
        else if (inU && h < F.gh && Math.abs(v) >= F.goalW && Math.abs(v) < F.goalW + R) { b.z = F.z + Math.sign(v) * (F.goalW + R); if (b.vz * Math.sign(v) < 0) b.vz *= -.3; }
      }
    }
  }
  stepBall(dt) {
    const W = this.W, b = this.ball, R = BALL_R;
    if (b.frozen > 0) { b.frozen -= dt; if (b.frozen <= 0) this.resetBall(); }
    const px = b.x, py = b.y, pz = b.z;
    const h = W.height(b.x, b.z), inWater = h < W.WATER && b.y < W.WATER + R;
    b.vy -= 20 * dt;
    if (inWater) {
      const depth = Math.min(1, (W.WATER + R * .3 - b.y) / R);
      if (depth > 0) b.vy += 34 * depth * dt;
      const k = Math.exp(-2.4 * dt); b.vx *= k; b.vz *= k; b.vy *= Math.exp(-3 * dt);
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    const g = W.height(b.x, b.z);
    if (b.y - R < g) {
      const e = .4, hx = (W.height(b.x + e, b.z) - W.height(b.x - e, b.z)) / (2 * e), hz = (W.height(b.x, b.z + e) - W.height(b.x, b.z - e)) / (2 * e);
      let nx = -hx, ny = 1, nz = -hz; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      b.y = g + R;
      const vn = b.vx * nx + b.vy * ny + b.vz * nz;
      if (vn < 0) { const rest = vn < -3 ? 1.5 : 1; b.vx -= rest * vn * nx; b.vy -= rest * vn * ny; b.vz -= rest * vn * nz; }
      const k = Math.exp(-0.9 * dt); b.vx *= k; b.vz *= k;
    } else if (!inWater) { const k = Math.exp(-0.12 * dt); b.vx *= k; b.vz *= k; }
    // постройки: мяч может лежать на блоках
    for (const o of this.blockObs(b.x, b.z)) {
      if (b.x > o.x0 && b.x < o.x1 && b.z > o.z0 && b.z < o.z1 && b.y - R < o.top && b.y > o.top - .3) { b.y = o.top + R; if (b.vy < 0) b.vy *= -.4; }
    }
    this.goalNets(b, px, py, pz);
    const c = collide(b.x, b.z, R, b.y - R * .5, W.obsNear(b.x, b.z).filter(o => !o.net));
    if (c.hit) {
      b.x = c.x; b.z = c.z;
      const vn = b.vx * c.nx + b.vz * c.nz;
      if (vn < 0) { b.vx -= 1.6 * vn * c.nx; b.vz -= 1.6 * vn * c.nz; }
    }
    for (const p of this.players.values()) {
      if (b.y - R > p.y + 1.8 || b.y + R < p.y) continue;
      const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz), mm = R + .42;
      if (d >= mm || d < 1e-5) continue;
      const nx = dx / d, nz = dz / d;
      b.x = p.x + nx * mm; b.z = p.z + nz * mm;
      const rel = (b.vx - p.vx) * nx + (b.vz - p.vz) * nz;
      if (rel < 0) { b.vx -= 1.55 * rel * nx; b.vz -= 1.55 * rel * nz; b.vy = Math.max(b.vy, Math.min(2.5, -rel * .15)); }
      b.kicker = p.name;
    }
    if (Math.hypot(b.vx, b.vz) < .05 && b.y - R - g < .02) { b.vx = 0; b.vz = 0; }
  }

  // улов: 0 ботинок, 1 карась, 2 окунь, 3 щука, 4 лосось, 5 золотая рыбка, 6 сундучок
  landFish(p, now) {
    this.wear(p, 'rod');
    const f = p.fish, W = this.W, cold = [2, 8].includes(W.biomeAt(f.x, f.z)), r = Math.random() * (f.good ? .8 : 1);
    let kind = r < .02 ? 5 : r < .05 ? 6 : r < .14 ? (cold ? 4 : 3) : r < .3 ? (cold ? 3 : 4) : r < .55 ? 2 : r < .85 ? 1 : 0;
    if (kind === 4 && !cold && Math.random() < .5) kind = 2;
    const FISH = [0, 1, 1, 2, 3, 1, 0], GEM = [0, 0, 0, 0, 0, 3, 2]; // кристаллы — только за золотую рыбку или сундучок и не чаще раза в час
    p.fish = null;
    this.broadcast({ t: 'fishing', id: p.id, on: 0 });
    this.broadcast({ t: 'catch', id: p.id, kind, x: f.x, z: f.z });
    if (GEM[kind]) this.gain(p, 'fish', GEM[kind]);
    if (FISH[kind]) this.addItem(p, 'fish', FISH[kind]);
    if (kind === 6) { const it = ['cake', 'honey', 'gold', 'iron', 'candy'][Math.floor(Math.random() * 5)]; this.addItem(p, it, 1); }
    if (kind === 5) this.sys(`${p.name} поймал(а) золотую рыбку!`);
    if (FISH[kind] && this.ev && this.ev.k === 'fish') this.evScore(p, FISH[kind] + (kind >= 3 ? 1 : 0));
    this.addXp(p, kind ? 2 : 0);
  }
  // оползень: слишком крутые стенки ямы осыпаются внутрь (в камне стенки держатся круче)
  // Старые ямы со временем оплывают: острые воронки и колодцы сглаживаются в чаши (раз в минуту, понемногу)
  erode() {
    const W = this.W, DG = W.DG, now = Date.now(); let n = 0;
    for (const [k, v] of W.digs) {
      if (v >= -.05 || now - (this.digT.get(k) || 0) < 20 * 60e3 || W.fluids.has(k)) continue;
      const [i, j] = k.split(',').map(Number), x = i * DG, z = j * DG;
      const h = W.height(x, z); let s = 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) s += W.height((i + a) * DG, (j + b) * DG);
      const lift = s / 4 - h; if (lift < .35) continue;
      if (this.protectedAt(x, z, 1)) continue;
      const nv = Math.min(0, Math.round((v + Math.min(.25, lift * .2)) * 100) / 100);
      W.setDigRaw(i, j, nv); this.broadcast({ t: 'dig', i, j, v: nv, l: 0, er: 1 }); this.blocksDirty = true;
      if (++n >= 30) break;
    }
  }
  // Яма от катастрофы (метеор, землетрясение) помнит прежнюю глубину и позже затягивается до неё.
  // Ямы игроков не трогаем: копнул в такой яме — она стала твоей (W.setDig снимает метку).
  scar(i, j, limit) {
    const W = this.W, key = i + ',' + j, cur = W.digs.get(key) || 0, v0 = this.scars.get(key)?.v0 ?? cur;
    const v = Math.min(cur, Math.max(limit, cur - 1)); if (v === cur) return;
    W.setDig(i, j, v); this.scars.set(key, { v0, t: Date.now() + SCAR_WAIT });
    this.blocksDirty = true; this.flWake(i, j); this.broadcast({ t: 'dig', i, j, v });
  }
  healScars(now) {
    const W = this.W, DG = W.DG;
    for (const [key, s] of this.scars) {
      if (now < s.t) continue;
      const [i, j] = key.split(',').map(Number), x = i * DG, z = j * DG;
      // постройку или машину в яме не засыпаем — ждём, пока место освободится
      if (this.blockObs(x, z).some(o => o.x0 !== undefined && o.x1 > x - DG && o.x0 < x + DG && o.z1 > z - DG && o.z0 < z + DG)) continue;
      if ([...this.mobs.values()].some(m => isVeh(m.kind) && Math.hypot(m.x - x, m.z - z) < DG + 2)) continue;
      const v = Math.min(s.v0, Math.round(((W.digs.get(key) || 0) + .1) * 100) / 100);
      W.setDigRaw(i, j, v); if (v >= s.v0) this.scars.delete(key);
      this.broadcast({ t: 'dig', i, j, v, l: 0, er: 1 }); this.flWake(i, j); this.blocksDirty = true;
    }
  }
  slide(i, j, me) {
    const W = this.W, DG = W.DG, key = i + ',' + j, g = W.height(i * DG, j * DG), rock = -(W.digs.get(key) || 0) > 4;
    let raise = 0;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue;
      const ni = i + a, nj = j + b, nk = ni + ',' + nj, x = ni * DG, z = nj * DG;
      if (this.protectedAt(x, z, 1) || W.obsNear(x, z).some(o => !o.b && !o.blk && !(o.tr && W.felled.has(o.tr)) && Math.hypot(o.x - x, o.z - z) < o.r + 1)) continue;
      const gn = W.height(x, z), lim = (rock ? 4.5 : 1.5) * (a && b ? 1.41 : 1), ex = gn - g - lim; // мягкая земля осыпается раньше — ямы выходят чашей, а не острым конусом
      if (ex <= .15) continue;
      const nd = Math.round(((W.digs.get(nk) || 0) - ex * .5) * 100) / 100; if (nd < -32) continue;
      W.setDig(ni, nj, nd); this.broadcast({ t: 'dig', i: ni, j: nj, v: nd, l: 0, slide: 1 }); this.flWake(ni, nj); raise += ex * .12;
    }
    if (raise > .05) {
      const nv = Math.round(((W.digs.get(key) || 0) + Math.min(raise, .8)) * 100) / 100; W.setDig(i, j, nv);
      this.broadcast({ t: 'dig', i, j, v: nv, l: 0, slide: 1 }); this.blocksDirty = true;
      if (me && Date.now() - (me.slideT || 0) > 8000) { me.slideT = Date.now(); this.toast(me, 'Земля осыпается! Делай яму шире — или копай в камне, там стенки крепче'); }
    }
  }
  // ===== жидкости: вода и лава перетекают по узлам сетки, море и трещины — бесконечные источники =====
  flPub() { return [...this.W.fluids].map(([k, f]) => [...k.split(',').map(Number), f.k, r2(f.w)]); }
  flWake(i, j, r = 1) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) this.flAct.add((i + a) + ',' + (j + b)); }
  flSrc(i, j) { // источник рядом: море (вода) или трещина (лава)
    const W = this.W, x = i * W.DG, z = j * W.DG, sea = Math.max(0, W.water());
    if (W.baseHeight(x, z) < sea - .05) return { k: 0, w: sea };
    const l = W.crackLava(x, z); if (l !== null) return { k: 1, w: l };
    return null;
  }
  flSolid(key, i, j, f, ch) { // вода + лава = камень
    const W = this.W, g = W.height(i * W.DG, j * W.DG), add = Math.max(.3, Math.min(2, f.w - g));
    W.fluids.delete(key); ch.set(key, null);
    W.setDig(i, j, Math.min(3, Math.round(((W.digs.get(key) || 0) + add) * 100) / 100)); this.blocksDirty = true;
    this.broadcast({ t: 'dig', i, j, v: W.digs.get(key) || 0 }); this.broadcast({ t: 'fx', k: 'steam', x: i * W.DG, y: g + add + .4, z: j * W.DG });
    this.flWake(i, j);
  }
  addFluid(i, j, k, vol) {
    const W = this.W, key = i + ',' + j, g = W.height(i * W.DG, j * W.DG), f = W.fluids.get(key), ch = new Map();
    if (f && f.k !== k) { this.flSolid(key, i, j, f, ch); this.flFlush(ch); return; }
    if (W.fluids.size > 5000) return;
    const next = { k, w: Math.max(f ? f.w : g, g) + vol, t: Date.now() };
    W.fluids.set(key, next); ch.set(key, next); this.flFlush(ch); this.flWake(i, j);
  }
  flFlush(ch) {
    if (!ch.size) return; const l = [];
    for (const [key, f] of ch) {
      this.flPending.delete(key);
      if (f) this.flSent.set(key, { w: f.w, k: f.k }); else this.flSent.delete(key);
    }
    for (const [key, f] of ch) { const [i, j] = key.split(',').map(Number); l.push(f ? [i, j, f.k, r2(f.w)] : [i, j, -1, 0]); }
    this.broadcast({ t: 'fl', l }); this.blocksDirty = true;
  }
  stepFluids(now) {
    const W = this.W, F = W.fluids, DG = W.DG, ch = new Map(), act = [...this.flAct].slice(0, 2500); this.flAct.clear();
    if (now - (this.flAllT || 0) > 4000) { this.flAllT = now; for (const k of F.keys()) act.push(k); }
    const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], seen = new Set();
    for (const key of act) {
      if (seen.has(key)) continue; seen.add(key);
      const [i, j] = key.split(',').map(Number); if (!Number.isFinite(i)) continue;
      if (this.flSrc(i, j)) { if (F.has(key)) { F.delete(key); ch.set(key, null); } continue; } // в море и в трещине своя жидкость
      const x = i * DG, z = j * DG, g = W.height(x, z);
      let f = F.get(key);
      // приток из источников рядом
      for (const [a, b] of N4) {
        const s = this.flSrc(i + a, j + b); if (!s) continue;
        const cur = f ? f.w : g;
        if (s.w > cur + .02 && (f || (W.digs.get(key) || 0) < -.05)) { // источник заливает только выкопанное
          if (f && f.k !== s.k) { this.flSolid(key, i, j, f, ch); f = null; break; }
          const nw = Math.min(s.w, cur + (s.k ? .12 : .5)); f = { k: s.k, w: nw, t: now }; F.set(key, f); ch.set(key, f); this.flWake(i, j);
        } else if (f && f.k === 0 && s.k === 0 && f.w > s.w + .01) { f.w = Math.max(g, s.w, f.w - (f.w - s.w) * .6); ch.set(key, f); this.flWake(i, j); } // стекает в море
        else if (f && f.k !== s.k && f.w > g + .05) { this.flSolid(key, i, j, f, ch); f = null; break; }
      }
      if (!f) continue;
      // растекание по соседям: уровни выравниваются, лава течёт медленнее
      const rate = f.k ? .18 : .45;
      for (const [a, b] of N4) {
        const vol = f.w - g; if (vol <= .005) break;
        const ni = i + a, nj = j + b, nk = ni + ',' + nj; if (this.flSrc(ni, nj)) continue;
        const gm = W.height(ni * DG, nj * DG), q = F.get(nk), wm = q ? q.w : gm;
        if (f.w <= wm + .01) continue;
        if (q && q.k !== f.k) { this.flSolid(nk, ni, nj, q, ch); continue; }
        const dv = Math.min(vol, (f.w - Math.max(wm, gm)) / 2 * rate);
        if (dv < .004) continue;
        f.w -= dv; const nq = q || { k: f.k, w: gm, t: now }; nq.w = Math.max(nq.w, gm) + dv; if (!q) { if (F.size > 5000) { f.w += dv; continue; } F.set(nk, nq); }
        ch.set(key, f); ch.set(nk, nq); this.flWake(i, j); this.flAct.add(nk);
      }
      // вода впитывается в нетронутую землю, тонкий слой высыхает; лава без подпитки остывает в камень
      const vol = f.w - g, dug = (W.digs.get(key) || 0) < -.2;
      if (f.k === 0 && !dug && vol > 0) { f.w -= .012; ch.set(key, f); this.flAct.add(key); }
      if (vol < .03) { F.delete(key); ch.set(key, null); continue; }
      if (f.k === 1 && now - f.t > 60000 && !N4.some(([a, b]) => { const s = this.flSrc(i + a, j + b); return s && s.k === 1; })) { this.flSolid(key, i, j, f, ch); continue; }
    }
    // шлём только заметные изменения
    const out = new Map();
    for (const key of this.flPending) if (!ch.has(key)) {
      out.set(key, F.get(key) || null);
    }
    for (const [key] of ch) {
      const f = F.get(key), prev = this.flSent.get(key);
      if (!f || !prev || prev.k !== f.k || Math.abs(prev.w - f.w) > .03) out.set(key, f || null);
      else if (r2(prev.w) !== r2(f.w)) this.flPending.add(key);
      else this.flPending.delete(key);
    }
    this.flFlush(out);
  }
  everySecond(now) {
    const W = this.W;
    for (const [k, t] of this.felled) if (t < now) { this.felled.delete(k); W.felled.delete(k); this.broadcast({ t: 'regrow', k }); }
    // погода: у каждого края своя буря
    for (let i = 0; i < this.weather.length; i++) {
      this.weatherT[i] -= 1;
      if (this.weatherT[i] > 0) continue;
      const r = Math.random(), lvl = r < .7 ? 0 : r < .9 ? 1 : r < .97 ? 2 : 3;
      this.weatherT[i] = lvl >= 2 ? 50 + Math.random() * 60 : 150 + Math.random() * 200;
      if (lvl === this.weather[i]) continue;
      this.prevW = this.weather.slice(); this.weather[i] = lvl;
      this.broadcast({ t: 'weather', w: this.weather });
      if (lvl === 3) this.sys(`Край «${W.BIOMES[i].name}»: началась ${STORM_NAME[i]}! Прячься под крышу или к костру`);
      if (lvl === 0 && this.prevW && this.prevW[i] >= 2) { this.broadcast({ t: 'rainbow', b: i }); for (const p of this.players.values()) if (W.biomeAt(p.x, p.z) === i) this.spawnGemNear(p.x, p.z, 8, 25, 1); }
    }
    // утро/день/вечер/ночь
    const night = this.night();
    if (night !== this.wasNight) {
      this.wasNight = night;
      this.blood = night && (this.forceBlood || Math.random() < .12); this.forceBlood = false;
      this.broadcast({ t: 'day', ph: this.dayPh(), blood: this.blood });
      this.sys(night ? (this.blood ? 'КРОВАВАЯ ЛУНА! Зомби втрое больше, а где-то бродит великан' : 'Наступает ночь… Из-под земли лезут зомби, скелеты и призраки! Держись поближе к огню') : 'Рассвет! Ночные чудища сгорают на солнце');
      if (this.blood) this.spawnBoss();
    }
    if (!night) for (const mob of this.mobs.values()) if (mob.kind === 10 || mob.kind === 8) { this.mobs.delete(mob.id); this.broadcast({ t: 'mdie', id: mob.id, x: r2(mob.x), z: r2(mob.z), k: mob.kind }); if (mob.kind === 10) this.sys('Великан уходит под землю до следующей кровавой луны'); }
    else if (mob.wasV) { this.mobs.delete(mob.id); const v = this.spawnMob(11, mob.x, mob.z); v.name = mob.wasV; this.broadcast({ t: 'say', m: v.id, text: 'Ой… что это было? Я снова человек!' }); }
    else if (HOST.has(mob.kind) && mob.kind < 32 && Math.random() < .3) {
      mob.hp -= 14; this.broadcast({ t: 'fx', k: 'burn', id: mob.id, x: r2(mob.x), y: r2(mob.y + 1.5), z: r2(mob.z) });
      if (mob.hp <= 0) { this.mobs.delete(mob.id); this.broadcast({ t: 'mdie', id: mob.id, x: r2(mob.x), z: r2(mob.z) }); }
    }
    // торнадо в бурю, землетрясения изредка
    const list0 = [...this.players.values()];
    // Пока в мире никого нет, катастрофы не копятся, а после пустого мира — четверть часа покоя
    if (!list0.length) this.wasEmpty = true;
    else if (this.wasEmpty) { this.wasEmpty = false; this.calmUntil = Math.max(this.calmUntil || 0, now + 900000); }
    if (now - this.healT > 15000) { this.healT = now; this.healScars(now); }
    if (list0.length && this.tors.length < 1 && now > (this.torCD || 0) && now > (this.calmUntil || 0) && Math.max(...this.weather) >= 2 && Math.random() < 1 / 600) {
      this.torCD = now + 1800000; this.calmUntil = now + 600000;
      const p = list0[Math.floor(Math.random() * list0.length)];
      if (this.wAt(p.x, p.z).lvl >= 2) { const a = Math.random() * 6.28; this.spawnTornado(p.x + Math.cos(a) * 55, p.z + Math.sin(a) * 55); }
    }
    if (list0.length) this.quakeT -= 1;
    if (this.quakeT <= 0 && list0.length && now > (this.calmUntil || 0)) { this.calmUntil = now + CALM; this.quakeT = QUAKE_T(); const p = list0[Math.floor(Math.random() * list0.length)]; this.quake(p.x, p.z); }
    if (list0.length && [...this.chests.values()].filter(c => !c.isl).length < 6 && Math.random() < 1 / 25) { const p = list0[Math.floor(Math.random() * list0.length)]; this.spawnChest(p.x, p.z, 35, 90); }
    this.hsSecond(now);
    // огород растёт, в дождь быстрее
    for (const c of this.crops.values()) {
      if (c.g >= 1) continue;
      const st = Math.floor(c.g * 3); c.g = Math.min(1, c.g + (this.wAt(c.x, c.z).lvl >= 1 ? 2 : 1) / (c.k === 3 ? 360 : 120));
      if (Math.floor(c.g * 3) !== st || c.g >= 1) { this.blocksDirty = true; this.ptObs = null; this.broadcast({ t: 'crop', c: this.cpub(c) }); }
    }
    // наводнение
    if (this.fl) {
      const t = (now - this.fl.t0) / 1000, d = this.fl.dur, v = this.fl.max * Math.min(1, t / 25, (d - t) / 25);
      if (t >= d) { this.fl = null; W.setFlood(0); this.broadcast({ t: 'flood', v: 0 }); this.sys('Вода ушла. Наводнение закончилось'); }
      else { W.setFlood(Math.max(0, v)); this.broadcast({ t: 'flood', v: r2(Math.max(0, v)) }); }
    } else if (this.players.size && --this.floodT <= 0) { if (now > (this.calmUntil || 0)) this.startFlood(); else this.floodT = 600; }
    // метеориты
    if (list0.length && --this.meteorT <= 0 && now > (this.calmUntil || 0)) { this.meteorT = METEOR_T(); this.calmUntil = now + CALM; this.meteors(); }
    // мини-игры
    if (this.ev) {
      const e = this.ev;
      if (e.k === 'race') for (const p of this.players.values()) if (Math.hypot(p.x - e.x, p.z - e.z) < 4) { this.evScore(p, 1); e.end = 0; break; }
      if (e.k === 'hill') for (const p of this.players.values()) if (Math.hypot(p.x - e.x, p.z - e.z) < 4.5 && Math.abs(p.y - W.ground(e.x, e.z)) < 3) this.evScore(p, 1, true);
      if (now > e.end) this.endEvent(); else if (now - (e.sent || 0) > 2000) { e.sent = now; this.broadcast({ t: 'ev', ev: this.evPub() }); }
    } else if (this.players.size >= 2 && --this.evT <= 0) { this.evT = 420 + Math.random() * 300; this.startEvent(); }
    // танцпол
    for (const p of this.players.values()) {
      if (!(now - (p.danceT || 0) < 3000)) continue;
      if (!this.blockObs(p.x, p.z).some(o => o.k === 18 && p.x > o.x0 - .2 && p.x < o.x1 + .2 && p.z > o.z0 - .2 && p.z < o.z1 + .2 && Math.abs(o.top - p.y) < .4)) continue;
      p.danceAcc = (p.danceAcc || 0) + 1;
      if (p.danceAcc % 180 === 0) { if (this.gain(p, 'party', 1)) this.toast(p, 'Зажигаешь на танцполе! +1 кристалл'); }
    }
    // голод, здоровье, буря
    for (const p of this.players.values()) {
      let changed = false;
      p.foodAcc++;
      if (p.foodAcc >= (p.armSet === 3 ? 54 : 27) * (p.skH || 1)) { p.foodAcc = 0; if (p.food > 0) { p.food--; changed = true; } }
      if (p.food <= 0 && now % 2000 < 1000) { this.hurt(p, 1, 0, 0, 'hunger', 0); continue; }
      if (p.food > 60 && p.hp < 100 && now - (p.hurtT || 0) > 4000) { p.hp = Math.min(100, p.hp + 1); changed = true; }
      const lv = W.lavaAt(p.x, p.z);
      if (lv && p.role !== 15 && p.y < lv.y + .7 && p.y > -20) { this.hurt(p, 14, 0, 0, 'lava', 0); this.sendTo(p, { t: 'fling', dx: 0, dz: 0, up: 9, k: 'lava' }); if (now - (p.lavaT || 0) > 4000) { p.lavaT = now; this.toast(p, 'Горячо! Это лава'); } continue; }
      const w = this.wAt(p.x, p.z);
      if (w.lvl >= 3 && [2, 3, 6, 8, 10, 12].includes(w.b) && !p.jailUntil && (p.stormAcc = (p.stormAcc || 0) + 1) % 3 === 0 && !this.sheltered(p) && !this.nearFire(p.x, p.z, 6) && !this.climOk(p, w.b === 2 || w.b === 8 ? 1 : 0)) {
        if (now - (p.stormToast || 0) > 12000) { p.stormToast = now; this.toast(p, w.b === 2 || w.b === 8 ? 'Мороз! Спрячься под крышу или к костру' : w.b === 6 ? 'Пепел жжёт! Спрячься под крышу' : 'Песок режет глаза! Спрячься под крышу'); }
        this.hurt(p, 2, 0, 0, 'storm', 0); continue;
      }
      if (changed) this.sendHp(p);
    }
    // мобы рядом с игроками
    const list = [...this.players.values()];
    if (list.length) this.populate(list[Math.floor(Math.random() * list.length)]);
  }

  tick(dt) {
    const W = this.W, F = W.F, ball = this.ball, now = Date.now();
    this.tickN++;
    if (this.tickN % 120 === 0) for (const d of this.drops.values()) if (now - d.t > 600000) { this.drops.delete(d.id); this.broadcast({ t: 'drop-', id: d.id }); }
    for (let i = 0; i < SUB; i++) this.stepBall(dt / SUB);
    // гол: мяч полностью за линией, под перекладиной, между штангами
    for (const side of [-1, 1]) {
      const u = (ball.x - (F.x + side * F.hl)) * side, v = ball.z - F.z, h = ball.y - W.G0;
      if (ball.frozen <= 0 && u > BALL_R * .8 && u < F.gd && Math.abs(v) < F.goalW && h < F.gh) {
        const team = side > 0 ? 0 : 1;
        this.score[team]++;
        ball.frozen = 2.5;
        this.broadcast({ t: 'goal', team, score: this.score, by: ball.kicker, x: ball.x, z: ball.z });
      }
    }
    let near = false;
    for (const p of this.players.values()) if (Math.hypot(p.x - ball.x, p.z - ball.z) < 50) { near = true; break; }
    ball.lonely = near ? 0 : ball.lonely + dt;
    if ((ball.lonely > 15 && Math.hypot(ball.x - F.x, ball.z - F.z) > 25) || Math.hypot(ball.x, ball.z) > LIMIT) this.resetBall();

    // снежки
    for (let i = this.proj.length - 1; i >= 0; i--) {
      const pr = this.proj[i]; let done = null;
      const owner = this.byId(pr.o);
      for (let s = 0; s < 3 && !done; s++) {
        const d = dt / 3;
        pr.vy -= 14 * d; pr.x += pr.vx * d; pr.y += pr.vy * d; pr.z += pr.vz * d; pr.t += d;
        if (pr.y < W.ground(pr.x, pr.z) || pr.t > 3) { done = { t: 'splat' }; break; }
        if (collide(pr.x, pr.z, .15, pr.y, W.obsNear(pr.x, pr.z)).hit) { done = { t: 'splat' }; break; }
        for (const p of this.players.values()) {
          if (p.id === pr.o || (pr.k && p.role !== 8 && !pr.bone)) continue;
          const deck = pr.why === 'cannon' && VEH[this.mobs.get(p.riding || p.seat)?.kind]?.boat; // ядро бьёт по всему корпусу
          if (Math.hypot(pr.x - p.x, pr.z - p.z) < (deck ? 2 : .6) && pr.y > p.y - (deck ? 1.5 : 0) && pr.y < p.y + (deck ? 3 : 2)) {
            done = { t: 'hit', id: p.id };
            if (pr.bone) { const l = Math.hypot(pr.vx, pr.vz) || 1; this.hurt(p, 8, pr.vx / l, pr.vz / l, pr.why || 'skeleton', .8); break; }
            if (owner && this.ev && this.ev.k === 'snow' && p.id !== owner.id) this.evScore(owner, 1);
            if (owner) this.ctfHit(p, owner);
            if (p.role === 8 && owner && owner.role !== 8) { const l = Math.hypot(pr.vx, pr.vz) || 1; this.hurt(p, pr.dmg ? Math.round(pr.dmg * .7) : 6, pr.vx / l, pr.vz / l, 'hit', .5); }
            break;
          }
        }
        if (!done && pr.bone && this.petL) for (const q of this.petL) if (!q.ko && Math.hypot(pr.x - q.x, pr.z - q.z) < .7 && pr.y > q.y && pr.y < q.y + 1.5) { done = { t: 'splat' }; this.petHurt(q, 8, 0, 0); break; }
        if (!done && !pr.bone) for (const mob of this.mobs.values()) {
          if (mob.car) continue;
          const big = mob.rad ? [mob.rad, mob.rad * 2.6] : BIG[mob.kind]; if (Math.hypot(pr.x - mob.x, pr.z - mob.z) < (big ? big[0] : .75) && pr.y > mob.y - (big ? .4 : 0) && pr.y < mob.y + (big ? big[1] : 1.9)) {
            done = { t: 'splat' }; const l = Math.hypot(pr.vx, pr.vz) || 1;
            this.damageMob(mob, pr.dmg || (owner && owner.role === 3 ? 12 : 8), owner, pr.vx / l, pr.vz / l); break;
          }
        }
        if (!done && !pr.bone && Math.hypot(pr.x - ball.x, pr.y - ball.y, pr.z - ball.z) < BALL_R + .2) {
          ball.vx += pr.vx * .25; ball.vz += pr.vz * .25; ball.vy += 2; done = { t: 'splat' };
        }
      }
      if (done) { this.proj.splice(i, 1); this.broadcast({ ...done, k: pr.k, pid: pr.pid, o: pr.o, x: r2(pr.x), y: r2(pr.y), z: r2(pr.z), vx: pr.vx, vz: pr.vz }); }
    }

    // игроки: наручники, камера, рыбалка, розыск
    for (const p of this.players.values()) {
      if (p.sleep) {
        const bed = this.blocks.get(p.sleep.head);
        if (!bed || bed.k !== 16) this.wakePlayer(p);
        else {
          const y = W.fitBed(bed) + .6;
          if (p.y !== y) { p.y = y; this.bedState(p); }
        }
      }
      if (p.cuffedBy) {
        const cop = this.byId(p.cuffedBy);
        if (!cop) { this.uncuff(p, 'left'); continue; }
        p.struggle = Math.max(0, p.struggle - 12 * dt);
        const fx = Math.sin(cop.ry), fz = Math.cos(cop.ry);
        const tx = cop.x - fx * 1.4, tz = cop.z - fz * 1.4, k = Math.min(1, dt * 8);
        p.x += (tx - p.x) * k; p.z += (tz - p.z) * k; p.y = W.ground(p.x, p.z); p.ry = cop.ry; p.mv = cop.mv;
        if (W.inZone(cop.x, cop.z, W.station.zone)) this.jail(p, cop);
        else if (now - p.cuffT > 45000) { this.uncuff(p, 'timeout'); this.sys(`${p.name} отпускают: время вышло`); }
      }
      if (p.jailUntil && p.jailUntil <= now) this.unjail(p, 'time');
      if (p.fish && !p.fish.bite && now > p.fish.until) { // клюёт! есть секунда-полторы, чтобы подсечь
        p.fish.bite = 1; p.fish.biteEnd = now + (p.fish.good ? 1900 : 1300) * (this.sk(p, 28) ? 1.5 : 1);
        this.broadcast({ t: 'bite', id: p.id });
      } else if (p.fish && p.fish.bite && now > p.fish.biteEnd + 150) {
        p.fish = null; this.broadcast({ t: 'fishing', id: p.id, on: 0 }); this.broadcast({ t: 'catch', id: p.id, kind: -1 });
      }
      if (p.wanted > 0 && now - (p.wantedT || 0) > 45000) { p.wanted--; p.wantedT = now; this.broadcast({ t: 'wanted', id: p.id, w: p.wanted }); }
      if (now - p.lastMove > 250) { p.vx = 0; p.vz = 0; }
    }

    this.stepMobs(dt, now);
    this.stepTornados(dt, now);

    this.secT += dt;
    if (this.secT >= 1) { this.secT -= 1; this.everySecond(now); }
    this.flT += dt; if (this.flT >= .25) { this.flT = 0; this.stepFluids(now); }

    this.gemTimer += dt;
    if (this.gemTimer > 60 && this.players.size) {
      this.gemTimer = 0;
      const list = [...this.players.values()], p = list[Math.floor(Math.random() * list.length)];
      let close = 0; for (const g of this.gems.values()) if (Math.hypot(g.x - p.x, g.z - p.z) < 80) close++;
      if (close < 2) this.spawnGemNear(p.x, p.z, 30, 75, 1);
    }

    if (!this.players.size) return;
    const pl = [...this.players.values()].map(p => [p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.ry), p.mv, ...(p.hp < 99.5 ? [Math.max(0, Math.round(p.hp))] : [])]); // здоровье — только если не полное
    const tor = this.tors.map(t => [t.id, r2(t.x), r2(t.z)]);
    const b = [r2(ball.x), r2(ball.y), r2(ball.z), r2(ball.vx), r2(ball.vy), r2(ball.vz)];
    if (this.tickN % 2) { const s = JSON.stringify({ t: 's', p: pl, b, tor }); for (const ws of this.players.keys()) if (ws.readyState === 1) ws.send(s); return; }
    const mobs = [...this.mobs.values()];
    for (const [ws, me] of this.players) {
      if (ws.readyState !== 1) continue;
      const ml = [];
      for (const m of mobs) if (Math.abs(m.x - me.x) < 120 && Math.abs(m.z - me.z) < 120) ml.push([m.id, m.kind, r2(m.x), r2(m.y), r2(m.z), r2(m.ry), m.st, m.baby > now ? m.v | 16 : m.v, m.rider, m.owner, m.name, isVeh(m.kind) ? this.vinfo(m, me) : m.lvl | 0, ...(m.car ? [m.car] : m.hp0 || BOSS.has(m.kind) ? [0, Math.max(0, Math.round(m.hp)), Math.round(m.hp0 || MAXHP[m.kind])] : [])]);
      ws.send(JSON.stringify({ t: 's', p: pl, b, m: ml, tor }));
    }
  }
  saveData() {
    const now = Date.now();
    for (const [key, until] of this.grassT) if (until <= now) this.grassT.delete(key);
    return { cars: [...this.mobs.values()].filter(m => isVeh(m.kind) && !m.loan).map(m => [m.kind, r2(m.x), r2(m.z), r2(m.ry), m.v, r2(m.fuel), m.cown, m.cname, m.cargo, m.lock ? 1 : 0, m.trunk ? 1 : 0, m.tu || 0]), paths: [...this.paths], grass: [...this.grassT], houseLights: [...this.houseLights], cleared: [...this.cleared], crops: [...this.crops.values()].map(c => [c.x, c.z, c.k, r2(c.g)]), blocks: [...this.blocks.values()].map(b => [b.x, b.y, b.z, b.k, b.o, b.paid, b.c | 0, b.open ? 1 : 0, b.txt || '', b.fr || [], b.s || null, b.frn || null]), digs: [...this.W.digs].map(([k, v]) => [...k.split(',').map(Number), v]), scars: [...this.scars].map(([k, s]) => [...k.split(',').map(Number), s.v0, s.t]), fluids: this.flPub() }; }

  // ----- сундуки -----
  spawnChest(cx, cz, r0, r1) {
    const W = this.W;
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * 6.28, r = r0 + Math.random() * (r1 - r0), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (W.height(x, z) < .3 || this.protectedAt(x, z)) continue;
      if (collide(x, z, .8, 0, W.obsNear(x, z).map(o => ({ ...o, top: 99, bot: undefined }))).hit) continue;
      const c = { id: this.chestId++, x: r2(x), z: r2(z), ry: r2(Math.random() * 6.28) };
      this.chests.set(c.id, c); this.broadcast({ t: 'chest+', c }); return;
    }
  }
  // внутри постройки: крыша над головой или стены хотя бы с трёх сторон
  indoors(p) {
    if (p.pl) return true; // под землёй непогоды нет
    if (this.sheltered(p)) return true;
    { const h = this.W.houseAt(p.x, p.z); if (this.W.houseInterior(h, p.x, p.y, p.z)) return true; }
    const obs = this.blockObs(p.x, p.z), y = p.y + 1;
    let walls = 0;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let d = .5; d <= 6; d += .5) {
        const x = p.x + dx * d, z = p.z + dz * d;
        if (obs.some(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && y > o.bot && y < o.top + .6)) { walls++; break; }
      }
    }
    return walls >= 3;
  }
  blocksNear(x, z, r) { return this.blockObs(x, z).some(o => x > o.x0 - r && x < o.x1 + r && z > o.z0 - r && z < o.z1 + r); }
  cpub(c) { return [c.id, c.x, c.z, c.k, c.g >= 1 ? 3 : Math.floor(c.g * 3)]; }
  giveTreasureMap(p) {
    const W = this.W;
    for (let i = 0; i < 40; i++) {
      const a = Math.random() * 6.28, r = 80 + Math.random() * 140, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (W.height(x, z) < .8 || this.protectedAt(x, z, 4)) continue;
      p.prof.treasure = { x: r2(x), z: r2(z), w: this.seed }; profDirty = true;
      this.sendTo(p, { t: 'treasure', tr: p.prof.treasure }); this.toast(p, 'Карта сокровищ! Крестик на карте (M). Копай лопатой'); return;
    }
  }
  startFlood() {
    this.calmUntil = Math.max(this.calmUntil || 0, Date.now() + CALM); this.floodT = 9000 + Math.random() * 5400; this.fl = { t0: Date.now(), dur: 100, max: .9 + Math.random() * .6 };
    this.sys('НАВОДНЕНИЕ! Вода поднимается — низины затопит. Забирайся повыше или бери лодку');
  }
  meteors() {
    const W = this.W, list = [...this.players.values()], spots = [];
    for (const p of list.slice(0, 3)) for (let i = 0; i < 5; i++) {
      const a = Math.random() * 6.28, r = 12 + Math.random() * 45, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
      if (W.height(x, z) > .3 && !this.protectedAt(x, z, 2)) spots.push([r2(x), r2(z)]);
    }
    if (!spots.length) return;
    this.broadcast({ t: 'meteor', list: spots }); this.sys('Метеоритный дождь! В упавших камнях — кристаллы');
    setTimeout(() => {
      for (const [x, z] of spots) {
        for (const p of this.players.values()) { const d = Math.hypot(p.x - x, p.z - z); if (d < 3 && !this.indoors(p)) this.hurt(p, 12, (p.x - x) / (d || 1), (p.z - z) / (d || 1), 'meteor', 2); }
        this.scar(Math.round(x / W.DG), Math.round(z / W.DG), -12);
        if (Math.random() < .5) this.spawnGemNear(x, z, .5, 2, 1);
      }
    }, 3600);
  }
  evPub() { const e = this.ev; if (!e) return null; return { k: e.k, end: e.end - Date.now(), x: e.x, z: e.z, ctf: e.flags ? { f: e.flags.map(f => [f.x, f.z, f.c, f.bx, f.bz]), team: [...e.team], score: e.score } : null, top: [...e.sc].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => [this.byId(id)?.name || '?', Math.floor(n)]) }; }
  evScore(p, n) { if (!this.ev) return; this.ev.sc.set(p.id, (this.ev.sc.get(p.id) || 0) + n); }
  startEvent(k) {
    const W = this.W; k = k || ['hill', 'fish', 'snow', 'race', 'ctf'][Math.floor(Math.random() * 5)];
    if (k === 'ctf' && this.players.size < 2) k = 'race';
    if (k === 'snow') for (const p of this.players.values()) { this.addItem(p, 'snow', 15); this.toast(p, 'Снежная битва! Каждому +15 снежков'); }
    const e = { k, end: Date.now() + (k === 'fish' ? 180 : 120) * 1000, sc: new Map(), x: 0, z: 0 };
    if (k === 'hill') { let best = -1; for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = 25 + Math.random() * 50, x = Math.cos(a) * r, z = Math.sin(a) * r, h = W.height(x, z); if (h > best && !this.protectedAt(x, z)) { best = h; e.x = r2(x); e.z = r2(z); } } }
    if (k === 'race') { const ps = [...this.players.values()], cx = ps.reduce((s, p) => s + p.x, 0) / (ps.length || 1), cz = ps.reduce((s, p) => s + p.z, 0) / (ps.length || 1);
      for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = 90 + Math.random() * 60, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; if (W.height(x, z) > .5) { e.x = r2(x); e.z = r2(z); break; } } }
    if (k === 'ctf') {
      const ps = [...this.players.values()].sort(() => Math.random() - .5), cx = ps.reduce((s, p) => s + p.x, 0) / ps.length, cz = ps.reduce((s, p) => s + p.z, 0) / ps.length;
      e.end = Date.now() + 240000; e.team = new Map(ps.map((p, i) => [p.id, i % 2])); e.score = [0, 0]; e.flags = [];
      let a = Math.random() * 6.28;
      for (let t = 0; t < 30; t++, a += .7) { const ok = [0, 1].map(s => { const x = cx + Math.cos(a) * 35 * (s ? 1 : -1), z = cz + Math.sin(a) * 35 * (s ? 1 : -1); return W.height(x, z) > .5 ? [r2(x), r2(z)] : null; }); if (ok[0] && ok[1]) { e.flags = ok.map(([x, z]) => ({ bx: x, bz: z, x, z, c: 0 })); break; } }
      if (!e.flags.length) e.flags = [0, 1].map(s => ({ bx: r2(cx + (s ? 30 : -30)), bz: r2(cz), x: r2(cx + (s ? 30 : -30)), z: r2(cz), c: 0 }));
      for (const p of ps) this.toast(p, `Захват флага! Ты в команде ${e.team.get(p.id) ? 'Бирюзовых' : 'Розовых'}. Укради чужой флаг и принеси к своему`);
    }
    this.ev = e;
    this.sys({ ctf: 'Захват флага! Две команды: укради флаг соперников и принеси к своей базе. Снежок по несущему — флаг вернётся (4 мин)', race: 'Гонка! Кто первым добежит (доскачет на лошади!) до флага — смотри на карте',  hill: 'Мини-игра «Царь горы»! Стой на вершине с флагом — кто дольше, тот победил (2 мин)', fish: 'Рыболовный турнир! Кто наловит больше рыбы за 3 минуты', snow: 'Снежная битва! Очко за каждое попадание снежком в игрока (2 мин)' }[k]);
    this.broadcast({ t: 'ev', ev: this.evPub() });
  }
  ctfMove(p) {
    const e = this.ev; if (!e || e.k !== 'ctf') return;
    const t = e.team.get(p.id); if (t === undefined) { e.team.set(p.id, e.team.size % 2); return; }
    const enemy = e.flags[1 - t], own = e.flags[t];
    if (!enemy.c && Math.hypot(enemy.x - p.x, enemy.z - p.z) < 2) { enemy.c = p.id; this.sys(`${p.name} схватил флаг ${t ? 'Розовых' : 'Бирюзовых'}!`); this.broadcast({ t: 'ev', ev: this.evPub() }); }
    if (enemy.c === p.id) { enemy.x = r2(p.x); enemy.z = r2(p.z);
      if (!own.c && Math.hypot(own.bx - p.x, own.bz - p.z) < 3) { e.score[t]++; this.gain(p, 'mini', 3); this.sys(`${p.name} приносит флаг! Счёт ${e.score[0]} : ${e.score[1]}`); enemy.c = 0; enemy.x = enemy.bx; enemy.z = enemy.bz; this.broadcast({ t: 'ev', ev: this.evPub() }); } }
    // свой упавший флаг — вернуть
    if (!own.c && (own.x !== own.bx || own.z !== own.bz) && Math.hypot(own.x - p.x, own.z - p.z) < 2) { own.x = own.bx; own.z = own.bz; this.broadcast({ t: 'ev', ev: this.evPub() }); }
  }
  ctfHit(p, by) {
    const e = this.ev; if (!e || e.k !== 'ctf' || !by || e.team.get(p.id) === e.team.get(by.id)) return;
    for (const f of e.flags) if (f.c === p.id) { f.c = 0; f.x = f.bx; f.z = f.bz; this.sys(`${by.name} сбивает ${p.name} — флаг вернулся на базу`); this.broadcast({ t: 'ev', ev: this.evPub() }); }
  }
  endEvent() {
    const e = this.ev; this.ev = null;
    if (e.k === 'ctf') {
      const [a, b] = e.score, win = a === b ? -1 : a > b ? 0 : 1;
      if (win < 0) this.sys(`Захват флага окончен вничью ${a} : ${b}`);
      else { const names = []; for (const [id, t] of e.team) if (t === win) { const p = this.byId(id); if (p) { this.gain(p, 'mini', 6); this.addXp(p, 25); names.push(p.name); } } this.sys(`Победили ${win ? 'Бирюзовые' : 'Розовые'} (${a} : ${b})! +6 кристаллов: ${names.join(', ')}`); }
      this.broadcast({ t: 'ev', ev: null }); return;
    }
    const top = [...e.sc].sort((a, b) => b[1] - a[1])[0], w = top && this.byId(top[0]);
    if (w && top[1] > 0) { const g = this.gain(w, 'mini', 8); this.addXp(w, 30); this.sys(`Победитель мини-игры: ${w.name} (${Math.floor(top[1])})${g ? ` — +${g} кристаллов!` : ''}`); }
    else this.sys('Мини-игра окончена: победителя нет');
    this.broadcast({ t: 'ev', ev: null });
  }
  spawnBoss() {
    const list = [...this.players.values()]; if (!list.length) return;
    const p = list[Math.floor(Math.random() * list.length)];
    for (let i = 0; i < 20; i++) { const a = Math.random() * 6.28, x = p.x + Math.cos(a) * 45, z = p.z + Math.sin(a) * 45; if (this.W.height(x, z) > .6 && !this.safe(x, z)) { this.spawnMob(10, x, z); return; } }
  }
  // ----- торнадо -----
  spawnTornado(x0, z0) {
    let x = x0, z = z0, ok = false;
    for (let i = 0; i < 12 && !ok; i++) { if (i) { const a = Math.random() * 6.28, r = 5 + i * 4; x = x0 + Math.cos(a) * r; z = z0 + Math.sin(a) * r; } ok = this.W.height(x, z) > .3 && !this.protectedAt(x, z, 10) && !this.blocksNear(x, z, 8); }
    if (!ok) return;
    const t = { id: this.torId++, x, z, dir: Math.random() * 6.28, life: 50 + Math.random() * 40, hitT: new Map() };
    this.tors.push(t);
    this.sys(`Торнадо в краю «${this.W.BIOMES[this.W.biomeAt(x, z)].name}»! Держись подальше`);
  }
  stepTornados(dt, now) {
    const W = this.W;
    for (let i = this.tors.length - 1; i >= 0; i--) {
      const t = this.tors[i];
      t.life -= dt;
      let tgt = null, td = 60; for (const p of this.players.values()) { const d = Math.hypot(p.x - t.x, p.z - t.z); if (d < td) { td = d; tgt = p; } }
      if (tgt && Math.random() < dt * .5) t.dir = Math.atan2(tgt.z - t.z, tgt.x - t.x) + (Math.random() - .5) * 1.4;
      t.dir += (Math.random() - .5) * dt;
      const nx = t.x + Math.cos(t.dir) * 4 * dt, nz = t.z + Math.sin(t.dir) * 4 * dt;
      if (W.height(nx, nz) < -1 || this.protectedAt(nx, nz, 8) || this.blocksNear(nx, nz, 4)) t.dir += Math.PI * (.5 + Math.random() * .5); else { t.x = nx; t.z = nz; }
      if (t.life <= 0) { this.tors.splice(i, 1); this.spawnGemNear(t.x, t.z, 1, 6); this.broadcast({ t: 'torend', id: t.id, x: r2(t.x), z: r2(t.z) }); continue; }
      for (const p of this.players.values()) {
        const dx = p.x - t.x, dz = p.z - t.z, d = Math.hypot(dx, dz);
        if (d > 6 || p.jailUntil > now || this.indoors(p)) continue;
        if (now - (t.hitT.get(p.id) || 0) < 1500) continue;
        t.hitT.set(p.id, now);
        this.unride(p);
        const a = Math.atan2(dz, dx) + 1.3;
        this.sendTo(p, { t: 'fling', dx: r2(Math.cos(a)), dz: r2(Math.sin(a)), up: 14 });
        this.hurt(p, 4, Math.cos(a), Math.sin(a), 'tornado', 0);
      }
      for (const m of this.mobs.values()) {
        if (m.rider || m.car || Math.hypot(m.x - t.x, m.z - t.z) > 5) continue;
        const a = Math.random() * 6.28, x = m.x + Math.cos(a) * 9, z = m.z + Math.sin(a) * 9;
        if (W.height(x, z) > .2) this.moveTo(m, x, z, m.fly ? m.y : undefined);
        if (m.kind === 3) this.damageMob(m, 15, null, 0, 0); else this.scare(m, t);
      }
      const b = this.ball; if (Math.hypot(b.x - t.x, b.z - t.z) < 5) { b.vy = 12; b.vx += (Math.random() - .5) * 10; b.vz += (Math.random() - .5) * 10; }
    }
  }
  // ----- землетрясение -----
  quake(x, z) {
    const W = this.W;
    this.broadcast({ t: 'quake', x: r2(x), z: r2(z), r: 70, dur: 7 });
    this.sys('Землетрясение! Земля трескается — в трещинах блестят кристаллы');
    for (let k = 0; k < 8; k++) {
      const a = Math.random() * 6.28, r = 8 + Math.random() * 40, nx = x + Math.cos(a) * r, nz = z + Math.sin(a) * r;
      const i = Math.round(nx / W.DG), j = Math.round(nz / W.DG);
      if (this.protectedAt(i * W.DG, j * W.DG, 2) || W.height(i * W.DG, j * W.DG) < .5) continue;
      this.scar(i, j, -5);
      if (Math.random() < .3) this.spawnGemNear(i * W.DG, j * W.DG, 0, 1.5, 1);
    }
    for (const m of this.mobs.values()) if (m.kind !== 3 && Math.hypot(m.x - x, m.z - z) < 70) this.scare(m, { x: m.x + Math.random() - .5, z: m.z + Math.random() - .5 });
    this.ball.vy += 7;
  }
  // ----- прятки -----
  hsPub() { const h = this.hs; return { ph: h.ph, end: h.end ? h.end - Date.now() : 0, q: [...h.q], seek: [...h.seek], hide: [...h.hide] }; }
  hsSend() { this.broadcast({ t: 'hs', s: this.hsPub() }); }
  hsMsg(me, m, now) {
    const h = this.hs;
    if (m.a === 'join') {
      if (h.q.has(me.id)) return;
      if (me.cuffedBy || me.jailUntil > now) return;
      h.q.add(me.id); this.sys(`${me.name} хочет играть в прятки (${h.q.size}). Жми P, чтобы присоединиться!`);
      if (h.ph === 'idle' && h.q.size >= 2) { h.ph = 'lobby'; h.end = now + 12000; }
      this.hsSend();
    } else if (m.a === 'leave') { this.hsLeave(me); this.toast(me, 'Ты вышел из пряток'); }
    else if (m.a === 'prop') {
      if (!h.hide.has(me.id) || !(now - (me.cd.prop || 0) > 600)) return;
      if (h.ph !== 'hide' && now - (me.cd.propSeek || 0) < 20000) return this.toast(me, 'Во время поиска менять облик можно раз в 20 секунд');
      me.cd.prop = now; if (h.ph !== 'hide') me.cd.propSeek = now;
      h.hide.set(me.id, (h.hide.get(me.id) + 1) % PROPS); this.hsSend();
    }
  }
  hsLeave(p) {
    const h = this.hs; if (!p) return;
    const was = h.q.delete(p.id) | h.seek.delete(p.id) | h.hide.delete(p.id);
    if (!was) return;
    if (h.ph === 'lobby' && h.q.size < 2) { h.ph = 'idle'; h.end = 0; }
    this.hsSend(); this.hsCheck();
  }
  hsFound(b, seeker) {
    const h = this.hs;
    h.hide.delete(b.id); h.seek.add(b.id);
    this.gain(seeker, 'hide', 2);
    this.broadcast({ t: 'found', a: seeker.id, b: b.id });
    this.sys(`Прятки: ${seeker.name} находит игрока ${b.name}! Теперь и он ищет. Осталось спрятанных: ${h.hide.size}`);
    this.hsSend(); this.hsCheck();
  }
  hsCheck() {
    const h = this.hs;
    if ((h.ph === 'hide' || h.ph === 'seek') && (!h.hide.size || !h.seek.size)) this.hsFinish(!h.hide.size ? 'seek' : 'hide');
  }
  hsFinish(win) {
    const h = this.hs;
    if (win === 'hide') { for (const id of h.hide.keys()) { const p = this.byId(id); if (p) this.gain(p, 'hide', 4); } this.sys(`Прятки окончены: не нашли ${h.hide.size} — каждому +4 кристалла!`); }
    else this.sys('Прятки окончены: всех нашли! Ищущие победили');
    h.seek.clear(); h.hide.clear(); h.ph = h.q.size >= 2 ? 'lobby' : 'idle'; h.end = h.ph === 'lobby' ? Date.now() + 20000 : 0;
    this.hsSend();
  }
  hsSecond(now) {
    const h = this.hs;
    for (const id of h.q) if (!this.byId(id)) h.q.delete(id);
    if (h.ph === 'lobby' && now > h.end) {
      const ids = [...h.q].filter(id => { const p = this.byId(id); return p && !p.cuffedBy && !(p.jailUntil > now); });
      if (ids.length < 2) { h.ph = 'idle'; h.end = 0; return this.hsSend(); }
      const sk = ids[Math.floor(Math.random() * ids.length)];
      h.seek = new Set([sk]); h.hide = new Map(ids.filter(i => i !== sk).map(i => [i, Math.floor(Math.random() * PROPS)]));
      for (const id of ids) { const p = this.byId(id); this.unride(p); }
      const s = this.byId(sk); this.wakePlayer(s); s.x = 1; s.z = 1; this.sendTo(s, { t: 'tp', x: 1, z: 1 });
      h.ph = 'hide'; h.end = now + 30000; h.peep = now + 45000;
      this.sys(`Прятки начались! Ищет: ${s.name}. У остальных 30 секунд, чтобы спрятаться (P — сменить облик)`);
      this.hsSend();
    } else if (h.ph === 'hide' && now > h.end) {
      h.ph = 'seek'; h.end = now + 150000; this.sys('Кто не спрятался — я не виноват! Ищущий выходит (F — проверить предмет)'); this.hsSend();
    } else if (h.ph === 'seek') {
      if (now > h.end) return this.hsFinish('hide');
      if (now > h.peep) { h.peep = now + 25000; for (const id of h.hide.keys()) { const p = this.byId(id); if (p) this.broadcast({ t: 'fx', k: 'peep', id, x: r2(p.x), y: r2(p.y + 1.2), z: r2(p.z) }); } }
    }
  }
  saveBlocks() {
    if (!this.blocksDirty) return;
    this.blocksDirty = false;
    writeJSON(`world-${this.seed}.json`, this.saveData());
  }
}

const rooms = new Map(), extras = require('./extras')(Room, { ACH, BLOCKS, BS, VEH, ITEMS, ITEM_NAMES, HOST, BOSS, isVeh, num, int, clean, censor, hasBad, r2, wrap, collide, plotS, readJSON, writeJSON, profiles, rooms: () => rooms,
  accounts, markProf: () => { profDirty = true; }, dataPath: f => path.join(DATA, f), mobHits, blockBox, lvlOf, seatHeight, mobBody });
require('./machines')(Room, { EL, COOKED, ITEMS, BLOCKS, VEH, TUNE, tuneCost, BS, ITEM_NAMES, HOST, isVeh, int, num, clean, hasBad, censor, r2, wrap, blockBox, mobHits, seatHeight, mobBody, collide, EL_N: Math.max(1, Math.round(.2 / TICK)) });
require('./voyage')(Room, { VEH, BS, isVeh, num, r2, wrap, mobHits, seatHeight, mobBody, MAXHP, TICK });
require('./feats')(Room, { VEH, isVeh, lvlOf, markProf: () => { profDirty = true; } });
const storyD = require('./story')(Room, { BS, BIOMES, ACC, VEH, TOOLS, DUR, SKIN_PRICE, HOST, BIG, MAXHP, r2, wrap, int, readJSON, writeJSON, markProf: () => { profDirty = true; }, blockBox, mobHits, mobBody, rng, ITEMS, ITEM_NAMES });
require('./play')(Room, { BS, VEH, isVeh, int, num, r2, readJSON, writeJSON, markProf: () => { profDirty = true; }, MINED: new Set(['chop', 'shake', 'mine', 'ore', 'dig', 'harvest', 'grass', 'house', 'fish', 'bush', 'bushcut']) });
require('./foes')(Room, { BS, HOST, BIG, r2, collide, WEAPON, markProf: () => { profDirty = true; } });
require('./town')(Room, { BS, BLOCKS, ITEMS, ITEM_NAMES, HOST, VNAMES, isVeh, int, r2, clean, censor, readJSON, writeJSON, markProf: () => { profDirty = true; } });
require('./ways')(Room, { BS, HOST, mobHits, mobBody, r2 });
require('./fight')(Room, { HOST, BOSS, AHP, r2, isVeh, wrap, markProf: () => { profDirty = true; } });
require('./epic')(Room, { r2, markProf: () => { profDirty = true; } });
require('./lands')(Room, { LD, BS, TOOLS, DUR, ITEMS, ITEM_NAMES, rng, int, markProf: () => { profDirty = true; } });
require('./armor')(Room, { LD, AR: require('./public/armor.js'), BS, BLOCKS, VEH, HOST, r2, int, lvlOf, markProf: () => { profDirty = true; } });
require('./skills')(Room, { SK: require('./public/skills.js'), LD, WEAPON, HOST, BOSS, isVeh, r2, int, lvlOf, markProf: () => { profDirty = true; } });
require('./pets')(Room, { PT: require('./public/pets.js'), LD, FOOD, r2, int, markProf: () => { profDirty = true; } });
require('./places')(Room, { PL: PLD, LD, BS, ITEMS, collide, rng, r2, int, lvlOf, markProf: () => { profDirty = true; } });
require('./trade')(Room, { TD: TRD, LD, VEH, isVeh, ITEMS, int, markProf: () => { profDirty = true; } });
require('./lore')(Room, { LO: require('./public/lore.js'), LD, DUR, WEAPON, TOOLS, BS, int, clean, hasBad, markProf: () => { profDirty = true; } });
require('./tale')(Room, { S: storyD, BS, r2, int, rng, mobHits, markProf: () => { profDirty = true; } });
const atelier = require('./atelier')(Room, { ACC, SKIN_PRICE, accounts, profiles, outfit, lvlOf, rooms: () => rooms, int, clean, hasBad, readJSON, writeJSON, markProf: () => { profDirty = true; }, dataPath: f => path.join(DATA, f) });
function getRoom(seed) {
  if (!validSeed(seed)) seed = MAIN_SEED;
  let room = rooms.get(seed);
  if (!room) {
    if (rooms.size >= MAX_WORLDS) return rooms.get(MAIN_SEED);
    room = new Room(seed);
    rooms.set(seed, room);
    console.log(`Создан мир ${seed}: ${room.W.name} (${room.W.biome.name})`);
  }
  return room;
}
getRoom(MAIN_SEED);
const worldList = () => [...rooms.values()].map(r => ({ ...r.info, main: r.seed === MAIN_SEED })).sort((a, b) => b.main - a.main || b.n - a.n);


// ---------- аккаунты: логин + пароль, без почты ----------
const crypto = require('crypto');
let accDirty = false;
const sessIdx = new Map(), claimed = new Set();
for (const [k, a] of Object.entries(accounts)) { claimed.add(a.token); for (const s of a.sessions || []) sessIdx.set(s, k); }
const LOGIN_RE = /^[A-Za-zА-Яа-яЁё0-9_]{3,16}$/;
const MAX_FAILS = 3, BAN_MS = 20 * 60000;
const ipFails = new Map(), ipRegs = new Map();
const scryptP = (p, salt) => new Promise((res, rej) => crypto.scrypt(p, salt, 32, (e, k) => (e ? rej(e) : res(k))));
const rndTok = n => { const A = 'abcdefghijklmnopqrstuvwxyz0123456789', b = crypto.randomBytes(n); let s = ''; for (const x of b) s += A[x % 36]; return s; };
const mins = ms => Math.max(1, Math.ceil(ms / 60000));
function ipBump(map, ip, lim, win) { const now = Date.now(); let r = map.get(ip); if (!r || r.t < now - win) r = { n: 0, t: now, until: 0 }; r.n++; if (r.n >= lim) r.until = now + win; map.set(ip, r); }
function ipBlocked(map, ip) { const r = map.get(ip); return r && r.until > Date.now() ? r.until - Date.now() : 0; }
function newSession(key) {
  const a = accounts[key], s = rndTok(32);
  a.sessions = [s, ...(a.sessions || [])].slice(0, 5);
  for (const [k, v] of sessIdx) if (v === key && !a.sessions.includes(k)) sessIdx.delete(k);
  sessIdx.set(s, key); accDirty = true; return s;
}
async function authenticate(A, ip) {
  if (!A || typeof A !== 'object') return { err: 'Нужно войти в аккаунт. Обнови страницу' };
  const now = Date.now();
  if (typeof A.s === 'string') {
    const key = sessIdx.get(A.s);
    if (!key || !accounts[key]) return { err: 'Вход устарел — введи логин и пароль ещё раз', relog: 1 };
    return { key, s: A.s };
  }
  const login = clean(A.l, 16), pass = typeof A.p === 'string' ? A.p.slice(0, 64) : '', key = login.toLowerCase();
  const wait = ipBlocked(ipFails, ip);
  if (wait) return { err: `Слишком много неудачных попыток с этого устройства. Подожди ${mins(wait)} мин.` };
  if (A.a === 'reg') {
    if (!LOGIN_RE.test(login)) return { err: 'Логин: от 3 до 16 букв, цифр или _' };
    if (hasBad(login)) return { err: 'Этот логин нельзя — выбери другой' };
    if (pass.length < 6) return { err: 'Пароль слишком короткий — нужно хотя бы 6 символов' };
    if (pass.toLowerCase() === key) return { err: 'Пароль не должен совпадать с логином' };
    if (accounts[key]) return { err: 'Такой логин уже занят — придумай другой' };
    const rw = ipBlocked(ipRegs, ip); if (rw) return { err: `Слишком много новых аккаунтов. Подожди ${mins(rw)} мин.` };
    const salt = crypto.randomBytes(16).toString('hex'), hash = (await scryptP(pass, salt)).toString('hex');
    if (accounts[key]) return { err: 'Такой логин уже занят — придумай другой' };
    const old = typeof A.old === 'string' && /^[a-z0-9]{16,40}$/i.test(A.old) && profiles[A.old] && !claimed.has(A.old) ? A.old : null;
    const token = old || rndTok(24);
    accounts[key] = { login, salt, hash, token, created: now, fails: 0, ban: 0, sessions: [] };
    claimed.add(token); ipBump(ipRegs, ip, 5, 3600000); accDirty = true;
    console.log(`Новый аккаунт: ${login}${old ? ' (с прежним прогрессом)' : ''}`);
    return { key, s: newSession(key), fresh: 1 };
  }
  const acc = accounts[key];
  if (!login || !pass) return { err: 'Введи логин и пароль' };
  if (!acc) { ipBump(ipFails, ip, 15, BAN_MS); return { err: 'Такого логина нет. Проверь написание или зарегистрируйся' }; }
  if (acc.ban > now) return { err: `Вход в «${acc.login}» заблокирован после ${MAX_FAILS} неверных паролей. Осталось ${mins(acc.ban - now)} мин.`, ban: 1 };
  const h = await scryptP(pass, acc.salt), ok = crypto.timingSafeEqual(h, Buffer.from(acc.hash, 'hex'));
  if (!ok) {
    acc.fails = (acc.fails | 0) + 1; ipBump(ipFails, ip, 15, BAN_MS); accDirty = true;
    if (acc.fails >= MAX_FAILS) { acc.fails = 0; acc.ban = now + BAN_MS; console.log(`Бан входа на 20 мин: ${acc.login}`); return { err: `Неверный пароль ${MAX_FAILS} раза подряд — вход в «${acc.login}» заблокирован на 20 минут`, ban: 1 }; }
    const left = MAX_FAILS - acc.fails;
    return { err: `Неверный пароль. Осталось попыток: ${left}${left === 1 ? ' — потом бан на 20 минут' : ''}` };
  }
  acc.fails = 0; accDirty = true;
  return { key, s: newSession(key) };
}
const onlineAcc = new Map();
const onlineTotal = () => { let n = 0; for (const r of rooms.values()) n += r.players.size; return n; };

// ---------- соединения ----------
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 12288 }); // большие только рецепты обликов
wss.on('connection', (ws, req) => {
  let me = null, busy = false;
  const ip = String(req.headers['x-forwarded-for'] || req.headers['cf-connecting-ip'] || req.socket.remoteAddress || '').split(',')[0].trim();
  ws.alive = true;
  ws.on('pong', () => { ws.alive = true; });
  ws.on('message', raw => {
    if (stopping) return;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string' || (raw.length > 2048 && (m.t !== 'ug' || !me))) return;
    if (m.t === 'worlds') return send(ws, { t: 'worlds', list: worldList() });
    if (m.t === 'join' && !me && !busy) {
      busy = true;
      authenticate(m.auth, ip).then(r => {
        busy = false;
        if (ws.readyState !== 1) return;
        if (r.err) return send(ws, { t: 'auth', err: r.err, relog: r.relog | 0, ban: r.ban | 0 });
        const acc = accounts[r.key], prof = loadProfile(acc.token);
        if (m.sx === 'm' || m.sx === 'f') { prof.sx = m.sx; profDirty = true; }
        const prev = onlineAcc.get(r.key);
        if (prev && prev !== ws) { send(prev, { t: 'kick', text: 'В этот аккаунт вошли с другого устройства' }); try { prev.close(); } catch {} }
        onlineAcc.set(r.key, ws);
        send(ws, { t: 'auth', ok: 1, s: r.s, login: acc.login, fresh: r.fresh | 0 });
        me = {
          id: nextId++, name: acc.login, acc: r.key,
          color: COLORS.includes(m.color) ? m.color : COLORS[0],
          hat: Number.isInteger(m.hat) && m.hat >= 0 && m.hat <= 9 ? m.hat : 0,
          ry: 0, mv: 0, cd: {}, prof, uid: acc.token.slice(0, 12),
        };
        getRoom(m.world).add(ws, me);
      }).catch(e => { busy = false; console.error('auth', e); send(ws, { t: 'auth', err: 'Ошибка входа, попробуй ещё раз' }); });
      return;
    }
    if (m.t === 'logout' && typeof m.s === 'string') { const k = sessIdx.get(m.s); if (k && accounts[k]) { accounts[k].sessions = accounts[k].sessions.filter(x => x !== m.s); sessIdx.delete(m.s); accDirty = true; } return; }
    if (me) me.room.handle(ws, me, m, Date.now());
  });
  ws.on('close', () => { if (me) { if (onlineAcc.get(me.acc) === ws) onlineAcc.delete(me.acc); me.room.remove(ws); } });
});

setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.alive) { ws.terminate(); continue; }
    ws.alive = false; ws.ping();
  }
}, 10000);

setInterval(() => {
  if (stopping) return;
  const now = Date.now();
  for (const [seed, room] of rooms) {
    if (!room.players.size && seed !== MAIN_SEED && now - room.emptySince > EMPTY_TTL) { room.saveBlocks(); rooms.delete(seed); continue; }
    room.tick(TICK);
  }
}, TICK * 1000);

const saveAll = () => {
  if (stopping) return;
  for (const r of rooms.values()) for (const p of r.players.values()) r.savePos(p);
  if (profDirty) { profDirty = false; writeJSON('profiles.json', profiles); }
  if (accDirty) { accDirty = false; writeJSON('accounts.json', accounts); }
  for (const r of rooms.values()) r.saveBlocks();
};
setInterval(saveAll, 15000);
let stopping = false;
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => {
  if (stopping) return;
  stopping = true;
  for (const ws of wss.clients) ws.close(1012, 'Service restart');
  server.close();
  try {
    for (const r of rooms.values()) for (const p of r.players.values()) r.savePos(p);
    fs.writeFileSync(path.join(DATA, 'profiles.json'), JSON.stringify(profiles));
    extras.flush(); atelier.flush();
    fs.writeFileSync(path.join(DATA, 'accounts.json'), JSON.stringify(accounts));
    for (const r of rooms.values()) if (r.blocksDirty) fs.writeFileSync(path.join(DATA, `world-${r.seed}.json`), JSON.stringify(r.saveData()));
  } catch {}
  // Дать прокси доставить кадр закрытия, сохраняя ограничение на время остановки.
  setTimeout(() => process.exit(0), 250);
});

server.listen(PORT, () => console.log(`Journey of Worlds: http://localhost:${PORT}  (главный мир: ${MAIN_SEED})`));
