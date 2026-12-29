// Темп игры: ограничение FPS, плавающая чёткость (обе настройки выключены, пока игрок сам их не включит) и экран «Замер скорости».
window.Pace = env => {
  const { SET, renderer, E, tr } = env, med = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : 0;
  const P = { k: 1, noDraw: false, busy: false };
  let due = 0, t0 = 0, prev = 0, draw = 0, rec = null;
  // ---------- предел FPS ----------
  P.skip = now => {
    const cap = +SET.cap || 0; if (!cap || P.busy) return false; const step = 1000 / cap;
    if (now < due - 1.5) return true; due = (now - due > step ? now : due) + step; return false;
  };
  // ---------- плавающая чёткость ----------
  // Тяжело видеочипу — картинка ступенькой мягче, стало легко — снова чётче. Если от мягкости не прибавилось кадров, дело не в ней: возвращаем как было.
  const STEPS = [1, .85, .72, .6], D = { i: 0, at: 0, n: 0, sum: 0, js: 0, was: 0, hold: 0, calm: 0, up: 0, rest: 0 };
  const setStep = (i, now) => { D.i = i; D.at = now + 700; D.n = D.sum = D.js = 0; P.k = STEPS[i]; env.apply(); };
  function dyn(now, gap, js) {
    if (!SET.dyn || P.busy) { if (D.i) setStep(0, now); return; }
    if (now < D.at || gap > 250) return; D.n++; D.sum += gap; D.js += js; if (D.sum < 1500) return;
    const avg = D.sum / D.n, own = D.js / D.n, goal = SET.cap ? 1000 / SET.cap * 1.12 : 19.5; D.n = D.sum = D.js = 0;
    if (D.was) { const w = D.was; D.was = 0; if (avg > w * .95) { D.hold = now + 60000; return setStep(D.i - 1, now); } }
    if (avg > goal) { D.calm = 0; if (D.up) { D.up = 0; D.hold = 0; D.rest = now + 60000; } if (D.i < STEPS.length - 1 && now > D.hold && own < avg * .7) { D.was = avg; setStep(D.i + 1, now); } }
    else { D.up = 0; if (D.i && ++D.calm > 5 && now > D.rest) { D.calm = 0; D.up = 1; setStep(D.i - 1, now); } }
  }
  // ---------- кадр ----------
  P.begin = now => { t0 = performance.now(); draw = 0; };
  P.draw = f => { if (P.noDraw) return; const a = performance.now(); f(); draw += performance.now() - a; };
  P.end = now => { const js = performance.now() - t0, gap = prev ? now - prev : 0; prev = now; if (!gap) return; if (rec) { rec.gap.push(gap); rec.js.push(js); rec.draw.push(draw); rec.ref += spin(refN); } dyn(now, gap, js); };
  // Телефон при лёгкой работе сбавляет частоту процессора, и те же расчёты идут дольше. Чтобы это видеть, каждый кадр замера делаем один и тот же счёт
  // и сравниваем его время с лучшим, которое процессор показал под полной нагрузкой.
  let refN = 0, refBest = 0, refSum = 0;
  const spin = n => { const a = performance.now(); let s = 1.1; for (let i = 0; i < n; i++) s = Math.sqrt(s * 1.7 + (i & 7)); refSum += s; return performance.now() - a; };
  async function tune() { // полсекунды полной нагрузки кусками, чтобы страница не замирала
    let n = 20000, best = Infinity; spin(n); for (let k = 0; k < 6; k++) { const t0 = performance.now(); while (performance.now() - t0 < 85) { const t = spin(n); if (t < 4) n *= 2; else best = Math.min(best, t / n); } await wait(0); }
    refBest = best; refN = Math.max(1000, Math.round(.3 / best));
  }

  // ---------- замер: по очереди убираем части картинки и смотрим, что сколько стоит ----------
  const wait = ms => new Promise(r => setTimeout(r, ms)); let box = null;
  async function phase() {
    await wait(700); rec = { gap: [], js: [], draw: [], ref: 0 }; const i = renderer.info.render; await wait(2500); const r = rec; rec = null;
    const s = r.gap.slice().sort((a, b) => b - a), all = r.gap.reduce((a, b) => a + b, 0) || 1;
    return { fps: r.gap.length * 1000 / all, low: 1000 / (s[Math.floor(s.length / 100)] || 1), worst: s[0] || 0, js: med(r.js), draw: med(r.draw), cpu: Math.min(1, refBest * refN * r.gap.length / (r.ref || 1)), calls: i.calls, tris: i.triangles };
  }
  const gpuName = () => { try { const gl = renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)).replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 90); } catch (e) { return '?'; } };
  const close = () => { if (box) box.remove(); box = null; };
  function panel(title) { close(); box = E('div', 'raw'); box.id = 'paceBox'; box.append(E('b', '', tr(title))); document.body.append(box); return box; }
  P.test = async () => {
    if (P.busy) return; const maps = renderer.shadowMap, shade = maps.render, keep = { line: SET.line, glow: SET.glow, paint: SET.paint }, res = [], k0 = P.k;
    const run = [
      ['Как сейчас'],
      ['Чёткость вдвое ниже', () => { P.k = .5; env.apply(); }, () => { P.k = 1; env.apply(); }],
      ['Без контуров и свечения', () => Object.assign(SET, { line: 0, glow: false, paint: false }), () => Object.assign(SET, keep)],
      ['Без перерисовки теней', () => { maps.render = () => {}; }, () => { maps.render = shade; }],
      ['Без травы', () => env.grass(false), () => env.grass(true)],
      ['Без склейки фигур', () => env.figs(false), () => env.figs(true)],
      ['Только расчёты, без картинки', () => { P.noDraw = true; }, () => { P.noDraw = false; }],
    ];
    P.busy = true; P.k = 1; env.apply(); const b = panel('Замер скорости'), st = E('p', '', ''); b.append(st, E('small', '', tr('Около 20 секунд. Не трогай экран: картинка будет меняться, потом всё вернётся как было')));
    await tune();
    try { for (const [i, [name, on, off]] of run.entries()) { st.textContent = (i + 1) + ' / ' + run.length + ' · ' + tr(name); if (on) on(); try { res.push([name, await phase()]); } finally { if (off) off(); } if (document.hidden) throw 0; } }
    catch (e) { P.busy = false; P.k = k0; env.apply(); close(); return env.toast('Замер прерван: не сворачивай игру и начни ещё раз'); }
    P.busy = false; P.k = k0; env.apply(); show(res);
  };
  function show(res) {
    const a = res[0][1], half = res[1][1], n = v => v.toFixed(v < 10 ? 1 : 0), b = panel('Замер скорости'), v = renderer.getDrawingBufferSize(env.v2());
    const top = Math.max(...res.map(r => r[1].fps)), full = a.fps > top * .93; // выше top не поднялось ни разу, даже без картинки: это потолок экрана или браузера
    const why = half.fps > a.fps * 1.15 ? 'Больше всего занят видеочип: помогут чёткость пониже, эффекты и тени' : full && a.js * a.cpu > 700 / top ? 'Всё хорошо: быстрее не даёт экран или браузер. Но запас у процессора небольшой' : !full ? 'Больше всего занят процессор: помогут графика пониже и меньше зверей вдали' : 'Запас есть: скорость упирается в экран, а не в игру';
    const lines = [Math.round(a.fps) + ' FPS · ' + tr('в тяжёлые моменты') + ' ' + Math.round(a.low) + ' · ' + tr('худший кадр') + ' ' + n(a.worst) + ' ms', tr(why)]; lines[0] += ' · ' + tr('потолок') + ' ' + Math.round(top);
    if (a.cpu < .8) lines.push(tr('Процессор работает не в полную силу: бережёт заряд, нагрелся или занят другим') + ' (' + Math.round(a.cpu * 100) + '%). ' + tr('На полной скорости код занял бы') + ' ' + n(a.js * a.cpu) + ' ms');
    b.append(E('h3', '', lines[0]), E('p', '', lines[1])); if (lines[2]) b.append(E('p', '', lines[2])); const T = E('table'), row = (t, c) => { const r = E('tr'); for (const x of c) r.append(E(t, '', x)); T.append(r); };
    row('th', ['', 'FPS', tr('код'), tr('кадр'), tr('ЦП')]); for (const [name, r] of res) row('td', [tr(name), n(r.fps), n(r.js) + ' ms', n(r.draw) + ' ms', Math.round(r.cpu * 100) + '%']); b.append(T);
    const mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : '', nav = performance.getEntriesByType('navigation')[0];
    const info = [gpuName(), v.x + '×' + v.y + ' · ×' + (devicePixelRatio || 1).toFixed(2) + ' · ' + tr(['Низкая', 'Средняя', 'Высокая', 'Ультра'][env.q()]) + ' · ' + tr('трава') + ' ' + SET.grass, (navigator.hardwareConcurrency || '?') + ' CPU · ' + (navigator.deviceMemory ? navigator.deviceMemory + ' GB · ' : '') + mem, a.calls + ' calls · ' + Math.round(a.tris / 1000) + 'k tris · load ' + (nav ? (nav.domComplete / 1000).toFixed(1) : '?') + ' s', env.where(), navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 130)];
    const foot = E('div', 'pi'); for (const t of info) foot.append(E('span', '', t)); b.append(foot);
    const txt = [...lines, ...res.map(([m, r]) => tr(m) + ': ' + n(r.fps) + ' FPS, ' + n(r.js) + ' / ' + n(r.draw) + ' ms, CPU ' + Math.round(r.cpu * 100) + '%'), ...info].join('\n'), bar = E('div', 'pb'), cp = E('button', 'ghost', tr('Скопировать')), ok = E('button', 'ghost', tr('Закрыть'));
    cp.type = ok.type = 'button'; cp.onclick = () => navigator.clipboard?.writeText(txt).then(() => env.toast('Скопировано'), () => {}); ok.onclick = close; bar.append(cp, ok); b.append(bar, E('small', '', tr('Сделай снимок экрана и пришли его автору')));
  }
  P.info = () => ({ k: P.k, i: D.i });
  return P;
};
