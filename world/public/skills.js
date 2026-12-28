// Умения: восемь веток, которые растут от дел, и очки за уровни. Данные общие для сервера и браузера; Skills(env) — окно и приёмы игрока.
(() => {
  // u — что даёт каждый уровень ветки, p — умения за очки. Номер умения = ветка * 4 + место
  const B = [
    { n: 'Шахтёр', ic: '⛏️', c: '#c9a06a', g: 'Руби деревья, коли камни и жилы, копай руду', u: 'Лишний кусочек породы, руды или дерева: +1,5% за уровень', p: [['Бережная рука', 'Кирка, топор и лопата изнашиваются вдвое медленнее'], ['Рудное чутьё', 'Руда под землёй попадается чаще на 30%'], ['Дровосек', 'Дерево падает на удар раньше и даёт на 2 дерева больше'], ['Молот гор', 'Камни и жилы раскалываются быстрее']] },
    { n: 'Боец', ic: '⚔️', c: '#ff6a5a', g: 'Побеждай чудищ и хранителей', u: 'Урон врагам: +1% за уровень', p: [['Толстая кожа', 'Удары врагов слабее на 10%'], ['Удар по земле', 'В прыжке нажми удар: всех врагов рядом отбросит и оглушит'], ['Кровь кипит', 'Когда здоровья меньше 35, бьёшь сильнее на 30%'], ['Второе дыхание', 'Вместо обморока остаёшься на ногах с 30 здоровья. Раз в 5 минут']] },
    { n: 'Путешественник', ic: '🧭', c: '#5ad8c0', g: 'Ходи, плавай, езди и летай', u: 'Голод приходит медленнее: 1,5% за уровень', p: [['Рывок', 'Дважды быстро нажми в сторону движения или жми 💨 — пролетишь вперёд'], ['Мягкая посадка', 'Падать вдвое менее больно'], ['Закалка', '+1 защиты от жары, холода, яда и темноты'], ['Лёгкие ноги', 'Бегаешь быстрее на 10%']] },
    { n: 'Фермер и повар', ic: '🌾', c: '#ffd166', g: 'Сажай, собирай урожай и растения, готовь еду', u: 'Лишний плод с грядки или растения: +1,5% за уровень', p: [['Щедрая грядка', 'С каждой грядки на один плод больше'], ['Жаркий огонь', 'Готовишь вдвое быстрее'], ['Сытный обед', 'Еда насыщает и лечит на 40% лучше'], ['Двойная порция', 'Иногда из тех же продуктов выходит два блюда']] },
    { n: 'Механик', ic: '🔧', c: '#8ab4ff', g: 'Собирай и чини машины, води, плавь металл, проводи ток', u: 'Топлива уходит меньше: 1% за уровень', p: [['Экономный ход', 'Топлива уходит ещё на 30% меньше'], ['Умелый ремонт', 'Починка вещей и доспехов дешевле на 30%'], ['Плавильщик', 'Каждый четвёртый слиток выходит с добавкой'], ['На века', 'Все вещи и доспехи изнашиваются медленнее на 30%']] },
    { n: 'Строитель', ic: '🧱', c: '#e0906a', g: 'Ставь блоки. Рядом с другими строителями растёт вдвое быстрее', u: 'Блок бесплатно: +0,5% за уровень', p: [['Бережливый', 'Каждый восьмой блок не тратит материалы'], ['Длинные руки', 'Ставишь и убираешь блоки за 13 метров'], ['Высотник', 'Пока строишь, падать не больно'], ['Мастер-каменщик', 'Ещё каждый пятый блок бесплатно']] },
    { n: 'Друг зверей', ic: '🐕', c: '#ff9ac8', g: 'Гладь зверей, приручай, езди верхом', u: 'Питомцы кусают сильнее: 1% за уровень', p: [['Зов', 'Клавиша 9: питомцы прибегут, подлечатся и 15 секунд будут драться яростнее'], ['Крепкий зверь', 'Питомцам достаётся на 30% меньше урона'], ['Одна команда', 'Питомцы кусают сильнее на 30%'], ['Верный друг', 'Питомец без сил встаёт через 20 секунд, а не через минуту']] },
    { n: 'Рыбак', ic: '🎣', c: '#6ac8ff', g: 'Лови рыбу', u: 'Клюёт быстрее: 1,5% за уровень', p: [['Терпеливый', 'Рыба дольше держится на крючке'], ['Две на крючке', 'Каждый третий раз вытягиваешь лишнюю рыбу'], ['Клад со дна', 'Иногда вместе с рыбой всплывает руда этого края'], ['Морской волк', 'Плаваешь быстрее на 40%']] }
  ];
  const COST = [1, 2, 3, 4], NEED = [2, 5, 9, 14], MAX = 20, STEP = 12, EVERY = 5; // уровень n требует 12·n² дел; каждый пятый уровень ветки даёт очко
  const lv = x => Math.min(MAX, Math.floor(Math.sqrt((x || 0) / STEP))), at = n => STEP * n * n, spent = p => p.reduce((s, i) => s + COST[i % 4], 0);
  const total = (lvl, x) => lvl - 1 + x.reduce((s, v) => s + Math.floor(lv(v) / EVERY), 0);
  const DASH = 4500, SLAM = 9000, CALL = 45000;
  // что растит ветку: дело -> [ветка, очков опыта за единицу]
  const GROW = { wood: [[0, .4]], stone: [[0, .4]], kill: [[1, 4]], mega: [[1, 25]], boss: [[1, 25]], walk: [[2, .02]], swim: [[2, .04]], fly: [[2, .004], [4, .002]], drive: [[2, .004], [4, .004]], world: [[2, 10]], harvest: [[3, 1.5]], cook: [[3, 4]], plant: [[3, 2]], build: [[4, 25]], repair: [[4, 6]], tune: [[4, 6]], el: [[4, 2]], place: [[5, 1]], tame: [[6, 25]], breed: [[6, 15]], pet: [[6, 1.5]], horse: [[6, .01]], fish: [[7, 5]] };
  const D = { B, COST, NEED, MAX, lv, at, spent, total, DASH, SLAM, CALL, GROW };

  function Skills(env) {
    const { tr, E, toast, banner, sfx, xnet, burst, floatAt } = env, cd = { dash: 0, slam: 0, call: 0 }; let x = B.map(() => 0), has = new Set(), pts = 0, pick = 0, H = null, cool = '';
    const L = i => lv(x[i]), now = () => performance.now();
    function msg(m) {
      if (m.k === 'sk') { x = m.x; has = new Set(m.p); pts = m.n; hud(); if (env.open()) env.redraw(); return true; }
      if (m.k === 'skup') { const b = B[m.b]; banner(b.ic + ' ' + tr(b.n) + ' ' + m.l, tr(b.u)); sfx('levelup'); return true; }
      if (m.k === 'sknew') { banner(B[m.n >> 2].ic + ' ' + tr(B[m.n >> 2].p[m.n % 4][0]), tr(B[m.n >> 2].p[m.n % 4][1])); sfx('levelup'); return true; }
      if (m.k === 'skpt') { toast('⭐ ' + tr('Новое очко умений! Потрать его: Задания (N) → «Умения»')); return true; }
      if (m.k === 'skmate') { toast('🧱 ' + tr('Строите вместе! Опыт строителя растёт вдвое быстрее, а умения общие')); return true; }
      if (m.k === 'skwind') { banner('💨 ' + tr('Второе дыхание'), tr('Ещё держишься на ногах! Отойди и поешь')); sfx('levelup'); return true; }
      if (m.k === 'skdash') { const a = env.avatar(m.id); if (a && a !== env.me()) trail(a); return true; }
      if (m.k === 'skslam') { const a = env.avatar(m.id); if (a) boom(a); return true; }
      if (m.k === 'skcall') { if (!m.n) { cd.call = 0; hud(); toast(tr('У тебя пока нет питомцев. Приручи зверя: подойди с едой и нажми E')); } else toast('🐾 ' + tr('Питомцы рядом и готовы к драке!')); return true; }
      return false;
    }
    // ---- приёмы ----
    const trail = a => { const p = a.g.position; burst(p.x, p.y + .5, p.z, { kind: 'g', ch: '☁', colors: ['#dff6ff', '#bfe8ff'], n: 7, sp: 1.6, up: .8, g: 0, life: .5, size: .5 }); sfx('swish', p); };
    const boom = a => { const p = a.g.position; for (const [ch, c, n, sp] of [['☁', ['#d8c8a8', '#efe4c8'], 16, 6], ['◆', ['#8a7458', '#6a5844'], 10, 4]]) burst(p.x, p.y + .2, p.z, { kind: 'g', ch, colors: c, n, sp, up: ch === '◆' ? 4 : .6, g: ch === '◆' ? 12 : 0, life: .7, size: ch === '◆' ? .3 : .7 }); sfx('thud', p); if (a === env.me()) env.shake(.3); };
    const free = () => { const m = env.me(); return m && !m.riding && !m.seat && !m.sleep && !m.cuffedBy && !env.busy(); };
    function dash(dx, dz) {
      if (!has.has(8) || !free() || now() < cd.dash) return false; const m = env.me(); if (!(Math.hypot(dx, dz) > .05)) [dx, dz] = env.dir(); const l = Math.hypot(dx, dz) || 1;
      cd.dash = now() + DASH; m.kx = dx / l * 21; m.kz = dz / l * 21; if (m.vy < 1.5) m.vy = Math.max(m.vy, 1.5); trail(m); env.roll(dx / l, dz / l); xnet('skd'); hud(); return true;
    }
    // удар в прыжке: летим вниз, а о землю бьёт сервер
    function slam() { if (!has.has(5) || !free() || now() < cd.slam) return false; const m = env.me(); if (env.above() < .9 || env.swim()) return false; cd.slam = now() + SLAM; m.slam = 1; m.vy = Math.min(m.vy, -20); m.kx *= .3; m.kz *= .3; hud(); return true; }
    function land(v) { const m = env.me(); if (!m.slam) return false; m.slam = 0; if (env.swim()) return true; xnet('sks'); return v < 32; } // с большой высоты всё равно больно
    function call() { if (!has.has(24)) return toast(tr('Это умение «Зов» из ветки «Друг зверей». Его учат за очки: Задания (N) → «Умения»')); if (!free() || now() < cd.call) return; cd.call = now() + CALL; xnet('skc'); env.wave(); sfx('pop'); hud(); }
    // ---- кнопки приёмов с перезарядкой ----
    const M = [['dash', 8, '💨', 'Рывок', () => dash(0, 0), DASH, '×2'], ['slam', 5, '💥', 'Удар по земле', () => { if (!slam()) env.hop(); }, SLAM, 'F'], ['call', 24, '🐕', 'Зов', call, CALL, '9']];
    function hud() {
      if (!H) { H = E('div'); H.id = 'skHud'; for (const [k, , ic, n, f, , key] of M) { const b = E('button'); b.type = 'button'; b.dataset.k = k; b.append(E('i', '', ic), E('u'), E('b', '', key)); b.title = tr(n); b.setAttribute('aria-label', tr(n)); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); f(); }); H.append(b); } document.getElementById(env.touch ? 'touchBtns' : 'dock').append(H); }
      let any = 0; M.forEach(([k, id], i) => { const on = has.has(id); H.children[i].hidden = !on; any += on; }); H.hidden = !any; step();
    }
    function step() { if (!H || H.hidden) return; const t = now(); let s = ''; const v = M.map(([k, , , , , d]) => Math.max(0, Math.ceil((cd[k] - t) / d * 20))); s = v.join(); if (s === cool) return; cool = s; v.forEach((q, i) => { H.children[i].children[1].style.height = q * 5 + '%'; H.children[i].classList.toggle('wait', q > 0); }); }
    // ---- окно ----
    function draw(box) {
      const st = E('div', 'skpts'); st.append(E('b', '', '⭐ ' + pts), E('span', '', tr('очков умений. Очко дают за каждый твой уровень и за каждый пятый уровень ветки'))); box.append(st);
      const g = E('div', 'skgrid'); B.forEach((b, i) => { const l = L(i), t = E('button', '', '', () => { pick = i; env.redraw(); }), bar = E('span', 'skbar'), u = E('u'), n = b.p.filter((q, j) => has.has(i * 4 + j)).length; u.style.width = (l >= MAX ? 100 : (x[i] - at(l)) / (at(l + 1) - at(l)) * 100) + '%'; u.style.background = b.c; bar.append(u); t.style.borderLeftColor = b.c; t.setAttribute('aria-pressed', i === pick); t.append(E('b', '', b.ic + ' ' + tr(b.n)), E('small', '', tr('Уровень') + ' ' + l + ' · ' + n + '/4'), bar); g.append(t); }); box.append(g);
      const b = B[pick], l = L(pick); box.append(E('h3', 'skh', b.ic + ' ' + tr(b.n) + ' · ' + tr('уровень') + ' ' + l + (l < MAX ? ' (' + Math.floor(x[pick]) + '/' + at(l + 1) + ')' : '')), E('p', 'xhint', tr('Как растить') + ': ' + tr(b.g) + '. ' + tr('Каждый уровень') + ': ' + tr(b.u)));
      b.p.forEach(([n, d], j) => {
        const id = pick * 4 + j, own = has.has(id), low = l < NEED[j], q = own ? E('strong', '', '✓') : E('button', low || pts < COST[j] ? 'ghost' : 'primary', COST[j] + ' ⭐', () => { sfx('pop'); xnet('skb', { n: id }); }); if (!own) q.disabled = low || pts < COST[j];
        const r = env.xRow(['①', '②', '③', '④'][j], tr(n), tr(d) + (low && !own ? '. ' + tr('Нужен уровень ветки') + ' ' + NEED[j] : ''), q); if (own) r.classList.add('done'); if (low && !own) r.classList.add('sklow'); box.append(r);
      });
    }
    return { msg, draw, dash, slam, land, call, step, has: i => has.has(i), get points() { return pts; }, get x() { return x; }, set pick(v) { pick = v; }, cd };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else { window.SKILL_D = D; window.Skills = Skills; }
})();
