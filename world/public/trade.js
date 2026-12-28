// Груз, поломки в пути и обмен из рук в руки. Данные общие для сервера и клиента, окна — только в браузере.
(root => {
  const LD = typeof module !== 'undefined' && module.exports ? require('./lands.js') : root.LANDS_D;
  // что можно возить в кузове
  const HAUL = ['wood', 'stone', 'dirt', 'sand', 'clay', 'coal', 'iron', 'gold', 'copper', 'rubber', 'oil', 'wool', 'wheat', 'grass', 'snow', 'hide', ...Object.keys(LD.RES)];
  const UNIT = 50, NEAR = 28, FAR = 150, HOUR_MAX = 36; // ящик занимает 50 мест; ближе 150 м его не покупают
  const GOODS = ['Луговой мёд', 'Осенние яблоки', 'Горная шерсть', 'Пряности', 'Карамель', 'Тропические фрукты', 'Вулканическое стекло', 'Сушёные грибы', 'Чистый лёд', 'Сакуровый чай', 'Хрустальная посуда', 'Болотные травы', 'Глиняные кувшины', 'Кожаные барабаны', 'Лавандовое масло'];
  const key = (b, x, z) => '#' + b + ':' + Math.round(x) + ':' + Math.round(z), parse = k => { const m = /^#(\d+):(-?\d+):(-?\d+)$/.exec(k); return m && +m[1] < 15 ? { b: +m[1], x: +m[2], z: +m[3] } : null; };
  const crates = c => { const l = []; for (const [k, v] of Object.entries(c || {})) { const q = parse(k); if (q && v > 0) l.push({ ...q, k, n: Math.round(v / UNIT) }); } return l; };
  // плата за ящик: чем дальше ехали, тем больше. [кристаллы, ресурсы края, опыт]
  const pay = d => d < FAR ? [0, 0, 0] : [Math.max(1, Math.round(d / 350)), 1 + Math.floor(d / 400), Math.round(8 + d / 30)];
  // поломки: [что сломалось, как чинить, значок]
  const BREAK = { 1: ['Пробито колесо', { rubber: 2 }, '🛞'], 2: ['Заглох мотор', { iron: 2, copper: 1 }, '⚙️'], 3: ['Течь в днище', { wood: 5 }, '🪵'] };
  const breakOf = V => V.boat ? 3 : V.air ? 2 : Math.random() < .6 ? 1 : 2;
  const D = { HAUL, UNIT, NEAR, FAR, HOUR_MAX, GOODS, key, parse, crates, pay, BREAK, breakOf, SLOW: .45, SLOW_AIR: .65 };

  function Trade(env) {
    const { THREE, tr, E, xRow, xnet, toast, banner, sfx, mobs, VEH, itemName, itemIc, costStr, inv, me, W } = env; let car = null, deal = null, ask = null, pick = '', geo = null, mat = null;
    const row = (ic, a, b, ...btn) => { const r = xRow(ic, a, b); if (btn.length) { const w = E('div', 'tbtn'); w.append(...btn); r.append(w); } return r; }, H = t => E('h3', '', t), P = t => E('p', 'xhint', t), nm = k => k === 'gems' ? tr('Кристаллы') : tr(itemName(k)), ic = k => k === 'gems' ? '✦' : itemIc(k);
    const cost = c => costStr(c), ALL = window.LANG === 'en' ? 'all' : 'всё';

    // ---------- кузов ----------
    function drawCar(box) {
      const c = car, o = c && mobs.get(c.id); if (!o) return box.append(P('Машина уехала')); const V = VEH[o.kind], L = crates(c.c), used = Object.values(c.c).reduce((a, b) => a + b, 0), go = (r, n) => xnet('trm', { id: c.id, r, n });
      box.append(row('📦', tr(V.n) + ' · ' + used + ' / ' + c.cap, tr('Сырьё из кармана перевозится в кузове, ящики — только в нём')));
      if (L.length) { box.append(H('Ящики')); for (const q of L) box.append(row('📦', tr(GOODS[q.b]) + ' ×' + q.n, tr('Откуда') + ': ' + tr(LD.LAND_N[q.b]) + ' · ' + tr('путь') + ' ' + env.dist(Math.hypot(q.x - me().g.position.x, q.z - me().g.position.z)), E('button', 'ghost', 'Выбросить', () => { if (pick === q.k) { pick = ''; xnet('trx', { id: c.id, k: q.k }); } else { pick = q.k; toast(tr('Нажми ещё раз, чтобы выбросить ящик')); } }))); }
      box.append(H('Сырьё')); let n = 0; for (const r of HAUL) { const a = c.c[r] | 0, b = inv()[r] | 0; if (!a && !b) continue; n++; const B = (t, v, on) => { const e = E('button', 'ghost', t, () => go(r, v)); e.disabled = !on; return e; }; box.append(row(ic(r), nm(r), tr('в кузове') + ' ' + a + ' · ' + tr('в кармане') + ' ' + b, B('⬆ 10', 10, b), B('⬆ ' + ALL, 1e6, b), B('⬇ 10', -10, a), B('⬇ ' + ALL, -1e6, a))); } if (!n) box.append(P('Сырья пока нет: наруби дерева или накопай камня'));
    }
    // ---------- грузовой двор на рынке ----------
    let yard = null;
    function drawYard(box) {
      const y = yard; if (!y) return box.append(P('Загружаем…')); box.append(P('Возьми ящик и отвези в другой город. Чем дальше, тем больше плата'));
      if (!y.id) box.append(row('🚚', tr('Нужен кузов'), tr('Подгони тележку, грузовик или лодку ближе к прилавку'))); else { const V = VEH[y.kind], room = Math.floor((y.cap - y.used) / UNIT);
        box.append(row('🚚', tr(V.n) + ' · ' + y.used + ' / ' + y.cap, room > 0 ? tr('Влезет ящиков') + ': ' + room : tr('Кузов полон')));
        box.append(row('📦', tr(GOODS[y.b]), tr('Товар этого города. Ящик занимает мест') + ': ' + UNIT, ...(room > 0 ? [E('button', 'primary', 'Погрузить', () => xnet('trb', { id: y.id, n: 1 })), ...(room > 1 ? [E('button', 'ghost', 'Полный кузов', () => xnet('trb', { id: y.id, n: room }))] : [])] : [E('strong', '', 'Нет места')])));
        const S = y.l.filter(q => q[4] >= FAR), sum = S.reduce((a, q) => a + q[1], 0); if (sum) { const g = S.reduce((a, q) => a + q[1] * pay(q[4])[0], 0), r = S.reduce((a, q) => a + q[1] * pay(q[4])[1], 0); box.append(H('Привезли сюда')); for (const q of S) box.append(row('📦', tr(GOODS[q[0]]) + ' ×' + q[1], tr('Проехали') + ' ' + env.dist(q[4]))); box.append(row('🤝', tr('Плата') + ': ' + g + ' ✦ + ' + r + ' ' + ic(y.g) + ' ' + nm(y.g), tr('Кристаллов не больше 12 в час'), E('button', 'primary', 'Сдать всё', () => xnet('trs', { id: y.id })))); } }
      box.append(H('Куда везти')); const p = me().g.position, T = W().townsNear(p.x, p.z, 2600).map(t => [Math.hypot(t.x - y.x, t.z - y.z), t]).filter(t => t[0] >= FAR).sort((a, b) => a[0] - b[0]).slice(0, 5); for (const [d, t] of T) { const q = pay(d); box.append(row('🏘', window.LANG === 'en' ? t.en : t.name, env.dist(d) + ' · ' + tr('за ящик') + ' ' + q[0] + ' ✦ + ' + q[1] + ' ' + ic(LD.SPEC[t.bi][0][0]), E('button', 'ghost', 'Вести', () => { env.nav({ x: t.x, z: t.z, n: window.LANG === 'en' ? t.en : t.name, c: '#ffd166' }); }))); } if (!T.length) box.append(P('Других городов рядом не видно'));
    }
    // ---------- обмен ----------
    function drawDeal(box) {
      const d = deal; if (!d) return box.append(P('Обмен закончен')); const side = (t, l, mine) => { const w = E('div', 'tside'); w.append(E('h3', '', t)); const L = Object.entries(l); if (!L.length) w.append(P(mine ? 'Выбери вещи ниже' : 'Пока ничего')); for (const [k, n] of L) w.append(row(ic(k), nm(k) + ' ×' + n, '', ...(mine ? [E('button', 'ghost', '×', () => xnet('tri', { r: k, n: 0 }))] : []))); return w; };
      const w = E('div', 'tdeal'), a = side(tr('Ты отдаёшь'), d.my, 1), b = side(d.n + ' ' + tr('отдаёт'), d.his); a.classList.toggle('ok', !!d.r); b.classList.toggle('ok', !!d.hr); w.append(a, b); box.append(w);
      box.append(row(d.hr ? '✅' : '⏳', d.hr ? tr('Второй игрок согласен') : tr('Второй игрок ещё думает'), d.r ? tr('Ты согласен. Ждём второго игрока') : tr('Проверь вещи и подтверди'), E('button', d.r ? 'ghost' : 'primary', d.r ? 'Передумать' : 'Меняемся', () => xnet('trr', { v: d.v, on: d.r ? 0 : 1 })), E('button', 'ghost', 'Отменить', () => { xnet('trc'); })));
      box.append(H('Добавить')); if (pick) { const f = E('div', 'xform'), i = env.input('trN', 'Сколько', 5, pick === 'gems' ? me().gems : inv()[pick] | 0, d.my[pick] || 1); f.append(E('b', '', ic(pick) + ' ' + nm(pick)), i, E('button', 'primary', 'Положить', () => { xnet('tri', { r: pick, n: +i.value | 0 }); pick = ''; })); box.append(f); }
      const L = [['gems', me().gems | 0], ...env.items().map(k => [k, inv()[k] | 0])].filter(q => q[1] > 0), g = E('div', 'tgrid'); for (const [k, n] of L) { const e = E('button', 'ghost', ic(k) + ' ' + n, () => { pick = k; env.redraw(); }); e.title = nm(k); e.setAttribute('aria-label', nm(k) + ' ' + n); e.setAttribute('aria-pressed', pick === k); g.append(e); } box.append(g);
    }
    const askEl = E('div'); askEl.id = 'dealAsk'; askEl.hidden = true; document.body.append(askEl); let askT = 0;
    function showAsk(m) { ask = m; askEl.textContent = ''; askEl.append(E('span', '', '🤝 ' + m.n + ' ' + tr('предлагает обмен'))); const y = E('button', '', tr('Открыть') + (env.touch ? '' : ' (Y)'), accept), n = E('button', '', 'Нет', () => { ask = null; askEl.hidden = true; }); askEl.append(y, n); askEl.hidden = false; clearTimeout(askT); askT = setTimeout(() => { ask = null; askEl.hidden = true; }, 20000); sfx('pop'); }
    function accept() { if (!ask) return false; xnet('tra', { id: ask.id }); ask = null; askEl.hidden = true; return true; }

    // ---------- ящики видно на машине ----------
    function look(o) {
      const V = VEH[o.kind]; if (!V || !V.cargo) return; const l = (o.vi && o.vi.cr) || [], k = l.join() + '/' + (o.vi ? o.vi.p | 0 : 0); if (o.crK === k) return; o.crK = k; if (o.crG) { o.crG.parent && o.crG.parent.remove(o.crG); o.crG = null; } if (!l.length) return;
      if (!geo) { geo = new THREE.BoxGeometry(.58, .5, .58); mat = [0x9a6a3e, 0xb07a44].map(c => new THREE.MeshLambertMaterial({ color: c, flatShading: true })); } const S = env.seats(o.kind).slice(o.vi ? o.vi.p | 0 : 0), g = o.crG = new THREE.Group(); l.slice(0, Math.max(1, S.length) * 2).forEach((b, i) => { const s = S[i % Math.max(1, S.length)] || [0, .8, -.8], up = Math.floor(i / Math.max(1, S.length)); const m = new THREE.Mesh(geo, mat[i & 1]); m.position.set(s[0], s[1] + .22 + up * .52, s[2]); m.rotation.y = (i * 37 % 10 - 5) * .03; m.castShadow = true; g.add(m); const t = new THREE.Mesh(geo, env.lam(env.tint(b))); t.scale.set(1.04, .22, 1.04); t.position.copy(m.position); t.rotation.y = m.rotation.y; g.add(t); }); (o.rig || o.g).add(g);
    }
    let was = false;
    function step() { const on = env.tab() === 'deal'; if (deal && was && !on) { deal = null; xnet('trc'); } was = on; }

    function msg(m) {
      if (m.k === 'trv') { car = m; if (m.open) { pick = ''; env.open('cargo'); } else if (env.tab() === 'cargo') env.redraw(); return true; }
      if (m.k === 'try') { yard = m; if (m.open) env.open('yard'); else if (env.tab() === 'yard') env.redraw(); return true; }
      if (m.k === 'trsold') { const l = [...(m.g ? [m.g + ' ✦'] : []), ...(m.c ? [ic(m.r) + ' ' + nm(m.r) + ' ×' + m.c] : [])].join(' · '); sfx('fanfare'); banner('🚚 ' + tr('Груз доставлен'), l); return true; }
      if (m.k === 'trbk') { const q = BREAK[m.b]; sfx('dull'); banner(q[2] + ' ' + tr(q[0]), tr('Едешь медленно. Починка') + ': ' + cost(q[1]) + ' · E'); return true; }
      if (m.k === 'trask') { showAsk(m); return true; }
      if (m.k === 'trd') { const first = !deal; deal = m; if (first) { pick = ''; env.open('deal'); was = true; } else env.redraw(); return true; }
      if (m.k === 'trend') { const h = !!deal; deal = null; pick = ''; if (h) { env.close('deal'); if (m.ok) { sfx('fanfare'); toast('🤝 ' + tr('Обмен состоялся')); } else toast(tr('Обмен отменён')); } return true; }
      return false;
    }
    const fixOpt = (o, A) => { const b = o.vi && o.vi.bk; return b && BREAK[b] ? [A(tr(BREAK[b][0]) + '. ' + tr('Починить') + ': ' + cost(BREAK[b][1]), () => xnet('trf', { id: o.id }), BREAK[b][2])] : []; };
    return { msg, step, look, accept, fixOpt, draw: box => env.tab() === 'cargo' ? drawCar(box) : env.tab() === 'yard' ? drawYard(box) : drawDeal(box), slow: (o, air) => o.vi && o.vi.bk ? air ? D.SLOW_AIR : D.SLOW : 1, get ask() { return ask; }, title: { cargo: 'Кузов', yard: 'Грузовой двор', deal: 'Обмен' } };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else { root.TRADE_D = D; root.Trade = Trade; }
})(typeof window !== 'undefined' ? window : globalThis);
