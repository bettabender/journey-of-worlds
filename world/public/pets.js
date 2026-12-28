// Питомцы: настроение, воспитание, характер и своё дело у каждого зверя. Данные общие для сервера и браузера; Pets(env) — окно и похвала.
(root => {
  // дело зверя: [значок, название, что делает]
  const ROLE = { ore: ['⛏️', 'Нюхач', 'Вынюхивает руду края, где вы гуляете'], herb: ['🌿', 'Травник', 'Находит растения края, где вы гуляете'], fish: ['🐟', 'Рыболов', 'Приносит рыбу'], cargo: ['🎒', 'Носильщик', 'Если ты потеряешь силы рядом с ним, сбережёт половину припасов'], guard: ['🛡️', 'Сторож', 'Пока он рядом, враги бьют тебя слабее на 12%'], far: ['🧳', 'Контрабандист', 'Приносит растения из чужих краёв'], egg: ['🥚', 'Несушка', 'Приносит яйца и семена'] };
  const JOB = { 0: 'cargo', 1: 'guard', 2: 'herb', 4: 'herb', 5: 'egg', 6: 'ore', 7: 'cargo', 12: 'far', 13: 'herb', 14: 'herb', 15: 'guard', 16: 'fish', 17: 'fish', 18: 'cargo', 19: 'far', 20: 'fish', 21: 'fish', 22: 'ore' };
  // характер: [значок, название, что даёт]
  const CH = [['🦁', 'Храбрый', 'Кусает сильнее, до +25%'], ['🦊', 'Хитрый', 'Находит вещи чаще, до +50%'], ['💗', 'Нежный', 'Понемногу лечит тебя, когда вы рядом'], ['😜', 'Озорной', 'Иногда притаскивает втрое больше']];
  // поступок: [похвала растит, укор растит]
  const DEED = { fight: [0, 1], find: [1, 2], prank: [3, 2], cuddle: [2, 0] }, DEED_N = { fight: 'смело бросается в драку', find: 'приносит находку', prank: 'хрустит едой из твоего кармана', cuddle: 'ластится к тебе' }, DEED_MS = 14000;
  const GR = [['😢', 'Обижается'], ['😕', 'Грустит'], ['🙂', 'Не жалуется'], ['😄', 'Сияет от счастья']], MUL = [.8, .9, 1, 1.15];
  const mood = d => Math.min(100, (d.f + d.j + d.r) / 3 + (d.at ? 15 : 0)), grade = d => { const m = mood(d); return m >= 72 ? 3 : m >= 45 ? 2 : m >= 20 ? 1 : 0; };
  const chOf = c => { let b = -1; c.forEach((v, i) => { if (v >= 3 && (b < 0 || v > c[b])) b = i; }); return b; }, eff = v => Math.min(1, v / 10);
  const D = { ROLE, JOB, CH, DEED, DEED_MS, GR, MUL, mood, grade, chOf, eff };

  function Pets(env) {
    const { tr, E, xRow, toast, banner, sfx, burst, xnet } = env; let L = new Map(), deed = null, box = null; const nm = id => (env.mobs.get(id)?.tagName || '').split(' ♥')[0] || '🐾';
    const parse = q => ({ id: q[0], f: q[1], j: q[2], r: q[3], c: q[4], fav: q[5], at: q[6] });
    function msg(m) {
      if (m.k === 'pt') { L = new Map(m.l.map(q => [q[0], parse(q)])); env.hud(); if (env.open()) env.redraw(); return true; }
      if (m.k === 'pdeed') { deed = { id: m.id, d: m.d, t: performance.now() + DEED_MS }; ask(); return true; }
      if (m.k === 'pch') { banner(CH[m.c][0] + ' ' + nm(m.id), tr('Характер') + ': ' + tr(CH[m.c][1]) + '. ' + tr(CH[m.c][2])); sfx('levelup'); return true; }
      if (m.k === 'pfb') { const o = env.mobs.get(m.id); if (o) { const p = o.g.position; burst(p.x, p.y + 1, p.z, { kind: 'g', ch: m.v ? '♥' : '…', colors: m.v ? ['#ff8fc8', '#ffd166'] : ['#9ab0c0'], n: m.v ? 9 : 3, sp: 1.2, up: 2, g: 1.5, life: 1.1 }); } sfx('pop'); toast(nm(m.id) + ' ' + tr(m.n ? m.v ? 'запомнит, что так делать хорошо' : 'запомнит, что так делать не надо' : m.v ? 'радуется, хоть и не понимает, за что' : 'не понимает, за что ругают')); return true; }
      if (m.k === 'pbag') { toast('🎒 ' + nm(m.id) + ' ' + tr('спасает половину твоих припасов')); return true; }
      return false;
    }
    const say = v => { if (!deed || performance.now() > deed.t) return; xnet('pp', { id: deed.id, v }); deed = null; ask(); };
    // вопрос сразу после поступка: похвалить или пожурить
    function ask() {
      if (!box) { box = E('div'); box.id = 'petAsk'; const b = (v, ic, t, key) => { const q = E('button'); q.type = 'button'; q.append(E('span', '', ic + ' ' + tr(t)), E('kbd', '', key)); q.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); say(v); }); return q; }; box.append(E('b'), b(1, '👍', 'Похвалить', '0'), b(0, '👎', 'Пожурить', '−')); document.getElementById('dock').append(box); }
      box.hidden = !deed; if (deed) box.firstChild.textContent = nm(deed.id) + ' ' + tr(DEED_N[deed.d]);
    }
    const step = () => { if (deed && performance.now() > deed.t) { deed = null; ask(); } };
    const face = id => { const d = L.get(id); return d ? GR[grade(d)][0] : '🐕'; };
    function draw(b) {
      b.append(E('p', 'xhint', 'Корми, гладь, играй и давай отдохнуть: довольный зверь дерётся лучше и чаще приносит находки. Сразу после поступка похвали его или пожури — так растёт характер')); let n = 0;
      for (const d of L.values()) {
        const o = env.mobs.get(d.id); if (!o) continue; n++; const g = GR[grade(d)], R = ROLE[JOB[o.kind]], c = chOf(d.c), card = E('div', 'petcard'), h = E('div', 'pethead'); h.append(E('i', '', g[0]), E('b', '', nm(d.id)), E('small', '', tr(env.kind(o.kind)) + ' · ' + tr(g[1]) + (d.at ? ' · ' + tr('в любимом краю') : ''))); card.append(h);
        const bars = E('div', 'petbars'); for (const [k, t, col] of [['f', 'Сытость', '#ffb84a'], ['j', 'Ласка', '#ff8fc8'], ['r', 'Бодрость', '#6ad8ff']]) { const q = E('div'), s = E('span', 'skbar'), u = E('u'); u.style.width = d[k] + '%'; u.style.background = col; s.append(u); q.append(E('small', '', tr(t)), s); bars.append(q); } card.append(bars);
        if (R) card.append(E('p', '', R[0] + ' ' + tr(R[1]) + '. ' + tr(R[2])));
        card.append(E('p', '', c >= 0 ? CH[c][0] + ' ' + tr(CH[c][1]) + ' ' + Math.round(eff(d.c[c]) * 100) + '%. ' + tr(CH[c][2]) : '❔ ' + tr('Характер ещё не сложился. Хвали или жури его сразу после поступков')), E('p', '', '🏞️ ' + tr('Любимый край') + ': ' + tr(env.land[d.fav] || '')));
        const w = d.f < 45 ? 'Хочет есть: самое время покормить' : d.j < 45 ? 'Скучает: погладь, почеши или поиграй' : d.r < 45 ? 'Хочет отдохнуть: вели сидеть и ждать' : ''; if (w) card.append(E('p', 'petneed', '💡 ' + tr(w)));
        const a = E('div', 'petbtn'); a.append(E('button', 'ghost', '👍 ' + tr('Похвалить'), () => xnet('pp', { id: d.id, v: 1 })), E('button', 'ghost', '👎 ' + tr('Пожурить'), () => xnet('pp', { id: d.id, v: 0 })), E('button', 'ghost', '📣 ' + tr('Позвать'), () => env.call(d.id))); card.append(a); b.append(card);
      }
      if (!n) b.append(E('p', 'xhint', 'Питомцев пока нет. Подойди к зверю с яблоком или ягодами и покорми его три раза'));
    }
    return { msg, draw, step, face, say, get asked() { return !!deed; }, get list() { return L; } };
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = D; else { root.PET_D = D; root.Pets = Pets; }
})(typeof self === 'undefined' ? globalThis : self);
