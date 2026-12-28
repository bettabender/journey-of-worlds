// Лаборатория: зелья, руны, улучшение вещей, книги рецептов, теплица и находки, которые зависят от ночи и погоды. Данные общие для сервера и клиента.
(root => {
  const LD = typeof module !== 'undefined' && module.exports ? require('./lands.js') : root.LANDS_D;
  const GREEN = 123, LAB = 124;
  // находки: [ресурс, когда появляется]
  const GIFT = { moondew: 'Ночью под ясным небом', raind: 'В дождь', frostf: 'В метель на снегу и льдах', thunds: 'В сильную бурю', sunst: 'Ясным днём в жарких краях' };
  const giftFor = (night, lvl, b, noon) => lvl >= 2 && b !== 2 && b !== 8 ? 'thunds' : (b === 2 || b === 8) && lvl >= 1 ? 'frostf' : lvl >= 1 && ![3, 6].includes(b) ? 'raind' : night && lvl < 1 ? 'moondew' : noon && lvl < 1 && [3, 6, 12, 13].includes(b) ? 'sunst' : '';
  // зелья: [что делает, цена, секунд]
  const POT = {
    elheal: ['Сразу лечит 60 здоровья', { moondew: 1, berry: 2, flax: 1 }, 0], elfast: ['5 минут бегаешь быстрее', { raind: 1, sgrass: 2, honey: 1 }, 300], elluck: ['10 минут из жил и растений чаще падает лишнее', { moondew: 2, amber: 1, spore: 2 }, 600],
    elarm: ['5 минут получаешь на 40% меньше урона', { sunst: 1, obsid: 1, resin: 2 }, 300], elwarm: ['10 минут не вредят жара, холод, яд и темнота', { frostf: 1, sunst: 1, lavd: 2 }, 600], eldeep: ['5 минут дышишь под водой', { raind: 2, pearl: 1, peat: 2 }, 300], elmight: ['5 минут бьёшь врагов вдвое сильнее', { thunds: 1, teye: 1, mushroom: 2 }, 300],
  };
  // руны: [что делает, цена, для чего]
  const RUNE = { rfirm: ['Вещь изнашивается почти вдвое медленнее', { acorn: 2, resin: 2, moondew: 1 }, 'all'], rsharp: ['Урон больше на 12%', { drose: 1, teye: 1, thunds: 1 }, 'w'], rlife: ['Удар по врагу лечит тебя на 2', { jade: 1, petal: 3, moondew: 2 }, 'w'], rdig: ['Жилы раскалываются быстрее', { rcryst: 1, ochre: 3, thunds: 1 }, 'p'], rluck: ['С этой вещью в руках чаще падает лишнее', { moon: 1, amber: 1, raind: 2 }, 'all'] };
  const FIRST = ['elheal', 'rfirm'], RECIPE = [...Object.keys(POT), ...Object.keys(RUNE)], HID = RECIPE.filter(k => !FIRST.includes(k));
  // ступени улучшения: камни из разных краёв
  const STEP = [{ amber: 2, acorn: 1 }, { rcryst: 2, drose: 1, moondew: 1 }, { jade: 2, ameth: 2, raind: 1 }, { obsid: 2, meteor: 2, thunds: 1 }, { reson: 2, geode: 1, gear: 1, sunst: 1 }];
  const MAXUP = STEP.length, DMG = .04, FIRM = .06, NAME = 18, BOOK_COST = 20, GROW_MS = 20 * 60e3, BEDS = 4, ASK = 6;
  const PLANTS = LD.SPEC.map(l => l[0]).filter(q => q[3] === 'plant' || q[3] === 'shroom').map(q => q[0]);
  const hash = s => { let h = 7; for (const c of String(s)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return Math.abs(h); }, townRecipe = t => HID[hash(t.id) % HID.length];
  const fits = (r, k, weapon) => RUNE[r][2] === 'all' || RUNE[r][2] === 'p' && !!LD.PICK[k] || RUNE[r][2] === 'w' && weapon;
  // теплица и лаборатория из брусков: [ширина, высота, глубина, x, y, z, цвет, светится]
  const GREEN_PARTS = [[1.24, .34, 1.1, 0, .17, 0, 0x8a5a34], [1.12, .06, .98, 0, .36, 0, 0x4a3020], ...[-1, 1].flatMap(s => [-1, 1].map(z => [.06, .86, .06, s * .58, .77, z * .5, 0xe8f4f0])), [1.24, .06, .06, 0, 1.2, .5, 0xe8f4f0], [1.24, .06, .06, 0, 1.2, -.5, 0xe8f4f0], [.06, .06, 1.06, -.58, 1.2, 0, 0xe8f4f0], [.06, .06, 1.06, .58, 1.2, 0, 0xe8f4f0], [1.24, .05, .08, 0, 1.4, 0, 0xe8f4f0], ...[-1, 1].flatMap(s => [-1, 1].map(z => [.05, .05, .56, s * .58, 1.3, z * .25, 0xd0e8e4])),
    ...[[-.38, .28, 0x4ac84a], [0, .2, 0x7aa8f0], [.38, .3, 0xffa8d0], [-.2, -.24, 0xb07aff], [.2, -.2, 0xe8c04a]].flatMap(([x, z, c]) => [[.05, .34, .05, x, .54, z, 0x4a9a3a], [.2, .06, .08, x, .52, z, 0x5ab84a], [.17, .15, .17, x, .75, z, c]])];
  const LAB_PARTS = [[1.24, .1, .8, 0, .74, .05, 0x7a4a2a], ...[-1, 1].flatMap(s => [-1, 1].map(z => [.1, .7, .1, s * .54, .35, .05 + z * .32, 0x5a3420])), [1.1, .06, .64, 0, .26, .05, 0x6a4028], [.3, .16, .24, -.3, .37, .05, 0x8a3a4a], [.28, .12, .22, .1, .35, .1, 0x3a6a8a], [1.2, .5, .06, 0, 1.06, .4, 0x6a4028], [1.2, .06, .2, 0, 1.3, .34, 0x7a4a2a],
    [.2, .24, .2, -.42, .91, -.06, 0x7affc8, 1], [.08, .14, .08, -.42, 1.1, -.06, 0xd8f4ff], [.18, .18, .18, -.12, .88, .06, 0xff6ab0, 1], [.07, .13, .07, -.12, 1.03, .06, 0xd8f4ff], [.36, .04, .28, .24, .81, -.12, 0xf4e8c8], [.03, .04, .28, .24, .82, -.12, 0x8a3a2a], [.1, .2, .1, .5, .89, .02, 0xffb03a, 1], [.12, .2, .12, -.4, 1.43, .34, 0x9a6aff, 1], [.12, .16, .12, -.14, 1.41, .34, 0x5ac8ff, 1], [.12, .22, .12, .12, 1.44, .34, 0xff8a3a, 1], [.2, .16, .14, .42, 1.41, .34, 0xe8dcc8]];
  const D = { GREEN, LAB, GIFT, giftFor, POT, RUNE, FIRST, RECIPE, HID, STEP, MAXUP, DMG, FIRM, NAME, BOOK_COST, GROW_MS, BEDS, ASK, PLANTS, townRecipe, fits, GREEN_PARTS, LAB_PARTS };

  function Lore(env) {
    const { THREE, scene, tr, E, xRow, xnet, toast, banner, sfx, burst, floatAt, itemName, itemIc, icon, me, inv } = env; const know = new Set(FIRST), gifts = new Map(); let up = {}, tab = 'pot', sel = '', bed = null, bedAt = 0;
    const TABS = [['pot', 'Зелья'], ['rune', 'Руны'], ['up', 'Улучшение'], ['book', 'Рецепты']], nm = k => tr(itemName(k)), have = k => inv()[k] | 0, enough = c => Object.entries(c).every(([k, v]) => have(k) >= v), near = () => env.blockNear(LAB, 4), P = t => E('p', 'xhint', t);
    const row = (key, a, b, c, ...btn) => { const r = xRow('', a, b); icon(r.children[0], key); if (c) r.children[1].append(env.costEl(c)); if (btn.length) { const w = E('div', 'tbtn'); w.append(...btn); r.append(w); } return r; }, B = (t, on, fn) => { const b = E('button', on ? 'primary' : 'ghost', t, fn); b.disabled = !on; return b; };
    const nameOf = k => up[k] && up[k].n || '', tag = k => { const u = up[k]; return u ? (u.l ? ' +' + u.l : '') + (u.r ? ' ' + itemIc(u.r) : '') : ''; }, full = k => (nameOf(k) ? '«' + nameOf(k) + '»' : tr(env.toolName(k))) + tag(k);

    function draw(box) {
      if (env.tab() === 'green') return drawGreen(box); const T = E('div', 'ltabs'), F = near(); for (const [k, n] of TABS) { const b = E('button', '', n, () => { tab = k; env.redraw(); }); b.setAttribute('aria-pressed', tab === k); T.append(b); } box.append(T);
      if (!F && tab !== 'book') box.append(P('Ты не у лаборатории. Поставь её: B → «Машины и дороги»'));
      if (tab === 'pot' || tab === 'rune') { const L = tab === 'pot' ? POT : RUNE; for (const k in L) { const q = L[k]; box.append(know.has(k) ? row('res:' + k, nm(k) + (have(k) ? ' · ' + tr('у тебя') + ' ' + have(k) : ''), tr(q[0]), q[1], B(tab === 'pot' ? 'Сварить' : 'Вырезать', F && enough(q[1]), () => xnet('lob', { r: k })), ...(tab === 'pot' && have(k) ? [E('button', 'ghost', 'Выпить', () => xnet('loe', { r: k }))] : [])) : xRow('❔', tr('Неизвестный рецепт'), tr('Найди книгу или расспроси жителей городов'))); } }
      if (tab === 'up') drawUp(box, F);
      if (tab === 'book') { const n = have('book'); box.append(row('res:book', nm('book') + ' · ' + tr('у тебя') + ' ' + n, tr('Книги лежат в сундуках пещер, городов и кораблей. Ещё их продают на рынке'), null, B('Прочитать', n > 0, () => xnet('lod')))); box.append(E('h3', '', tr('Знаешь рецептов') + ': ' + know.size + ' / ' + RECIPE.length)); for (const k of RECIPE) box.append(know.has(k) ? row('res:' + k, nm(k), tr((POT[k] || RUNE[k])[0]), (POT[k] || RUNE[k])[1]) : xRow('❔', tr('Неизвестный рецепт'), tr(POT[k] ? 'Зелье' : 'Руна'))); box.append(E('h3', '', 'Находки ночи и погоды')); for (const k in GIFT) box.append(row('res:' + k, nm(k) + ' · ' + have(k), tr(GIFT[k]))); }
    }
    function drawUp(box, F) {
      const L = env.tools().filter(k => env.durMax[k]); if (!L.length) return box.append(P('Сначала сделай инструмент или оружие')); if (!L.includes(sel)) sel = L.includes(me().hand) ? me().hand : L[0]; const g = E('div', 'tgrid tup'); for (const k of L) { const b = E('button', 'ghost', '', () => { sel = k; env.redraw(); }); const i = E('i'); icon(i, 'tool:' + k); b.append(i, E('span', '', tag(k) || '·')); b.title = full(k); b.setAttribute('aria-label', full(k)); b.setAttribute('aria-pressed', sel === k); g.append(b); } box.append(g);
      const u = up[sel] || {}, l = u.l | 0, w = env.weapon(sel), c = STEP[l], low = (env.dur()[sel] ?? 9) <= 1; box.append(E('h3', '', full(sel))); if (low) box.append(P('Вещь почти сломана, улучшения не действуют. Почини её в кузнице'));
      box.append(xRow('💠', tr('Улучшение') + ' ' + l + ' / ' + MAXUP, (w ? tr('Урон') + ' +' + Math.round(l * DMG * 100) + '% · ' : '') + tr('износ') + ' −' + Math.round(l * FIRM * 100) + '%' + (LD.PICK[sel] && l ? ' · ' + tr('жилы колются быстрее') : ''), null)); if (c) { const r = xRow('⬆️', tr('Следующая ступень') + ' +' + (l + 1), tr('Камни собирают в разных краях'), B('Улучшить', F && enough(c), () => xnet('lou', { w: sel }))); r.children[1].append(env.costEl(c)); box.append(r); } else box.append(P('Это лучшая ступень'));
      box.append(E('h3', '', 'Руна')); if (u.r) box.append(row('res:' + u.r, nm(u.r), tr(RUNE[u.r][0]))); let n = 0; for (const r in RUNE) if (have(r) && r !== u.r && fits(r, sel, w)) { n++; box.append(row('res:' + r, nm(r) + ' ×' + have(r), tr(RUNE[r][0]), null, B(u.r ? 'Заменить' : 'Вставить', F, () => xnet('lor', { w: sel, r })))); } if (!n && !u.r) box.append(P('Подходящих рун нет. Их вырезают во вкладке «Руны»')); if (n && u.r) box.append(P('Прежняя руна при замене пропадёт'));
      box.append(E('h3', '', 'Имя вещи')); box.append(xRow('✏️', nameOf(sel) ? '«' + nameOf(sel) + '»' : tr('Пока без имени'), tr('Вещь с именем или улучшением не ломается насовсем'), B(nameOf(sel) ? 'Переименовать' : 'Дать имя', F, () => env.askText('Как назвать вещь?', nameOf(sel), NAME, v => xnet('loj', { w: sel, n: v })))));
    }
    // ---- теплица ----
    function drawGreen(box) {
      const b = bed; if (!b) return box.append(P('Загружаем…')); const pass = Date.now() - bedAt; box.append(P('Здесь растут растения любых краёв. Один росток даёт три, даже пока тебя нет в игре')); let ripe = 0;
      for (let i = 0; i < BEDS; i++) { const q = b.g[i]; if (!q) { box.append(xRow('🟫', tr('Свободная грядка'), tr('Выбери растение ниже'))); continue; } const left = Math.max(0, q[1] - pass); if (!left) ripe++; box.append(row('res:' + q[0], nm(q[0]), left ? tr('Созреет через') + ' ' + Math.ceil(left / 60000) + ' ' + tr('мин') : tr('Созрело!'))); }
      if (ripe) box.append(E('button', 'primary', 'Собрать урожай', () => xnet('loh', env.at()))); if (b.g.length < BEDS) { box.append(E('h3', '', 'Посадить')); let n = 0; for (const k of PLANTS) if (have(k)) { n++; box.append(row('res:' + k, nm(k) + ' ×' + have(k), tr(LD.LAND_N[LD.RES[k].b]), null, B('Посадить', true, () => xnet('lop', { ...env.at(), r: k })))); } if (!n) box.append(P('Нужны растения краёв: лён, лаванда, лиана, споры и другие')); }
    }
    // ---- находки в мире ----
    const put = q => { if (gifts.has(q[0])) return; const [id, k, x, z] = q, y = env.W().height(x, z), g = new THREE.Group(), m = env.model(k); m.scale.setScalar(.9); g.add(m); const s = env.glow('#' + LD.RES[k].c.toString(16).padStart(6, '0')); s.position.y = .55; s.scale.setScalar(1.9); g.add(s); g.position.set(x, y, z); scene.add(g); gifts.set(id, { id, k, x, y, z, g }); }, del = id => { const q = gifts.get(id); if (q) { scene.remove(q.g); gifts.delete(id); } };
    let wait = 0, sig = ''; function step(dt, now) { for (const q of gifts.values()) q.g.children[0].rotation.y = now / 1600; if ((wait -= dt) > 0) return; wait = .5; const p = me().g.position; for (const q of gifts.values()) q.g.visible = !me().cave && Math.hypot(q.x - p.x, q.z - p.z) < 90; const t = env.tab(); if (t === 'lore' || t === 'green') { const s = JSON.stringify([inv(), env.dur(), env.tools(), near(), t === 'green' ? Math.floor(Date.now() / 20000) : 0]); if (s !== sig) { sig = s; env.redraw(); } } }
    const cands = (L, p) => { for (const q of gifts.values()) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 2.6 && Math.abs(q.y - p.y) < 2.4) L.push({ k: 'gift', o: q, d: d - 1.4 }); } };
    const use = k => { if (k === 'book') { tab = 'book'; env.open('lore'); return true; } if (POT[k]) { xnet('loe', { r: k }); return true; } if (RUNE[k]) { tab = 'up'; env.open('lore'); return true; } return false; };
    const redraw = () => { const t = env.tab(); if (t === 'lore' || t === 'green') env.redraw(); };

    function msg(m) {
      if (m.k === 'lore') { know.clear(); for (const k of [...FIRST, ...m.r]) know.add(k); up = m.up || {}; env.names(); redraw(); return true; }
      if (m.k === 'logf') { for (const id of [...gifts.keys()]) del(id); m.g.forEach(put); return true; }
      if (m.k === 'logn') { put(m.g); return true; }
      if (m.k === 'logx') { const q = gifts.get(m.id); if (q && m.by) { const c = '#' + LD.RES[q.k].c.toString(16).padStart(6, '0'); burst(q.x, q.y + .6, q.z, { kind: 'g', ch: '✦', colors: [c, '#ffffff'], n: 16, sp: 2.4, up: 3.4, g: 4, life: 1, size: .4 }); sfx('gem', q.g.position); if (m.by === me().id) { floatAt(q.x, q.y + 2, q.z, '+' + m.n + ' ' + nm(q.k), c); env.found(q.k); } } del(m.id); return true; }
      if (m.k === 'lolrn') { sfx('fanfare'); banner('📖 ' + tr('Новый рецепт'), nm(m.r) + ' · ' + tr((POT[m.r] || RUNE[m.r])[0])); return true; }
      if (m.k === 'lomade') { sfx('craft'); const p = me().g.position; floatAt(p.x, p.y + 2.1, p.z, '+' + m.n + ' ' + nm(m.r), '#ffd166'); return true; }
      if (m.k === 'loupd') { sfx('fanfare'); toast('💠 ' + full(m.w)); return true; }
      if (m.k === 'lodrk') { sfx('eat'); toast(itemIc(m.r) + ' ' + nm(m.r) + ': ' + tr(POT[m.r][0])); return true; }
      if (m.k === 'lobed') { bed = m; bedAt = Date.now(); if (m.open) env.open('green'); else redraw(); return true; }
      return false;
    }
    const ask = A => { const t = env.town(); if (!t) return []; const r = townRecipe(t), s = LD.SPEC[t.bi][0][0]; return know.has(r) ? [] : [A(tr('Научиться') + ': ' + nm(r) + ' — ' + ASK + ' ' + itemIc(s) + ' ' + nm(s), () => xnet('lot'), '📖')]; };
    return { msg, draw, step, cands, use, ask, take: q => { env.emote(66); xnet('log', { id: q.id }); }, full, nameOf, tag, get up() { return up; }, title: { lore: 'Лаборатория', green: 'Теплица' }, open: t => { tab = t || tab; env.open('lore'); } };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else { root.LORE_D = D; root.Lore = Lore; }
})(typeof window !== 'undefined' ? window : globalThis);
