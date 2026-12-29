// ================= эпичные бои: кинокамера, выход босса, фазы, коронные приёмы и добивание =================
// Epic(env) → { msg, cam, step, slow, on, skip, left, soon }. Сервер присылает сцены только участникам боя.
window.Epic = env => {
  const { THREE, scene, camera, mobs, burst, floatAt, sfx, tone, hiss, SFX, tr, textSprite, name, avatar, act, rumble, bump, color, clearCam, faceTo } = env;
  const { sin, cos, min, max, hypot, atan2, random, PI } = Math, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
  // прозвище на титрах и способ выйти на сцену: падает с неба или вылезает из земли
  const WHO = {
    0: ['Гроза лужаек, пикников и голых пяток', 'drop', 330], 1: ['Помнит времена, когда деревья были маленькими', 'rise', 92], 2: ['Тот, кто выключил отопление во всём крае', 'drop', 80], 3: ['Повелитель трёх слоёв и одной втулки', 'rise', 72],
    4: ['Ни одной пломбы за тысячу лет', 'drop', 115], 5: ['Начальник отдела бананов', 'drop', 76], 6: ['Жарит всё, что движется. Остальное маринует', 'rise', 52], 7: ['Съедобен. Но ровно один раз', 'rise', 88], 8: ['Страж ледяного этикета', 'drop', 62],
    9: ['Девять жизней, ноль терпения', 'drop', 230], 10: ['Сто сорок граней и ни одной мягкой', 'rise', 58], 11: ['Барон, целитель и просто жаба', 'drop', 66], 12: ['Закон. Порядок. Фотосинтез', 'rise', 98], 13: ['Доктор рычательных наук', 'drop', 60],
    14: ['Проверит даже твои карманы', 'drop', 140], 16: ['До неё ещё никто не досчитал', 'drop', 210], 17: ['Осталась ещё одна серия…', 'rise', 95], 18: ['Начинается внезапно', 'drop', 48], 19: ['Тот, кто выключил музыку', 'rise', 44],
    30: ['Встаёт раньше всех. Будит тоже всех', '', 180], 31: ['С него ещё никто не вставал вовремя', '', 70], 32: ['Гусь. Просто очень большой', '', 200],
  };
  Object.assign(SFX, {
    eroar: ({ f = 80 }) => { tone(f * 1.5, f * .8, 1.5, { type: 'sawtooth', vol: .34, lp: 260 + f * 7, q: 3, attack: .12, vib: f * .09, vibF: 9 }); tone(f * .75, f * .45, 1.7, { type: 'square', vol: .16, lp: 420, attack: .1 }); hiss(1.5, { vol: .22, type: 'lowpass', f: 900, f1: 220, attack: .14 }); },
    erumble: () => { hiss(1.9, { vol: .4, type: 'lowpass', f: 90, f1: 210, attack: .9 }); tone(38, 46, 1.9, { vol: .3, attack: .7 }); }, ehit: () => { tone(150, 32, .9, { vol: .5 }); hiss(.5, { vol: .4, type: 'lowpass', f: 2600, f1: 160 }); hiss(.12, { vol: .3, f: 5200 }); },
    ewarn: () => { tone(520, 520, .09, { type: 'triangle', vol: .13 }); }, eslow: () => { tone(620, 180, .5, { vol: .16 }); hiss(.5, { vol: .08, f: 1800, f1: 400 }); }, ebeam: () => { tone(120, 190, 1, { type: 'sawtooth', vol: .1, lp: 900, attack: .5 }); }, ewavef: () => { hiss(1, { vol: .26, type: 'lowpass', f: 300, f1: 900, attack: .06 }); tone(70, 40, .6, { vol: .3 }); },
  });

  // ---------- экран: полосы, титры, вспышка ----------
  const box = document.createElement('div'); box.id = 'cine'; box.hidden = true; box.innerHTML = '<i></i><i></i><div class="ct"><small></small><b></b><p></p></div><em></em><span></span>'; document.body.append(box);
  const [barA, barB, card, flash, hint] = box.children, title = (a, b, c, hot) => { card.children[0].textContent = a ? tr(a) : ''; card.children[1].textContent = b ? tr(b) : ''; card.children[2].textContent = c ? tr(c) : ''; card.className = 'ct' + (hot ? ' hot' : ''); void card.offsetWidth; card.classList.add('on'); };
  const white = (a = .85) => { flash.style.transition = 'none'; flash.style.opacity = a; void flash.offsetWidth; flash.style.transition = 'opacity .5s'; flash.style.opacity = 0; };
  let C = null, slowT = 0, slowK = 1, saved = null, adr = 0, cardT = 0, hidT = 0; const zones = [], waves = [], beams = [], fly = [];
  const me = () => env.me(), T = () => performance.now(), bossOf = id => mobs.get(id), gy = (x, z, y) => { const g = env.W().ground(x, z); return Math.abs(g - y) < 4.5 ? g : y; };
  const slowMo = (k, ms) => { slowK = k; slowT = T() + ms; };

  const bb = new THREE.Box3(), tall = o => o.tall || (o.tall = bb.setFromObject(o.body).getSize(V()).y || 4); // рост босса: от него зависят все планы камеры
  function begin(m) {
    if (!me()) return; if (C) finish(); const o = bossOf(m.id), t = T(); C = { ...m, gen: /^g\d$/.test(m.b), t0: t, done: {}, k: 0, o }; env.closeTalk();
    const b = o ? o.g.position : V(m.x, m.y, m.z), p = me().g.position; C.p = V(b.x, b.y, b.z); if (m.a === 'in' && m.x !== undefined) C.p.set(m.x, m.y, m.z); C.f = atan2(p.x - C.p.x, p.z - C.p.z); { const free = s => { let d = 0; for (const [a, r] of [[.5, 8], [-.5, 5.5]]) { look.set(C.p.x, C.p.y + 2, C.p.z); at.set(C.p.x + sin(C.f + s * a) * r, C.p.y + 1.5, C.p.z + cos(C.f + s * a) * r); clearCam(look, at); d += at.distanceTo(look) / r; } return d; }; C.side = free(1) >= free(-1) ? 1 : -1; } // с какой стороны меньше деревьев
    C.big = o ? clamp(tall(o) / 4.2, .9, 2.6) : m.v === 19 ? 2.5 : 1; C.hero = m.by && avatar(m.by) || me(); box.hidden = false; void box.offsetWidth; box.classList.add('on'); document.body.classList.add('cine'); card.className = 'ct'; hint.textContent = tr(env.touch ? 'Коснись, чтобы пропустить' : 'Пробел — пропустить'); clearTimeout(hidT);
    if (m.a === 'in') { C.how = env.closed(m.b) ? 'rise' : (WHO[m.v] || [])[1] || 'drop'; sfx('erumble'); } if (m.a === 'ph') sfx('dull');
    if (m.a === 'fin') { slowMo(.35, 900); const h = C.hero, a = atan2(C.p.x - h.g.position.x, C.p.z - h.g.position.z); h.g.rotation.y = a; setTimeout(() => { h.mv = 0; act(h, 'atk3', .7); }, 120); const d = clamp(hypot(C.p.x - h.g.position.x, C.p.z - h.g.position.z), 2, 9), fr = s => { let q = 0; for (const [b, r, o] of [[s * PI / 2, 4.2 + d * .55, .5], [s * .5, 8, 0]]) { look.set(mix(C.p.x, h.g.position.x, o), C.p.y + 1.9, mix(C.p.z, h.g.position.z, o)); at.set(look.x + sin(a + PI + b) * r, C.p.y + 1.4, look.z + cos(a + PI + b) * r); clearCam(look, at); q += at.distanceTo(look) / r; } return q; }; C.side = fr(1) >= fr(-1) ? 1 : -1; }
  }
  function finish() { const c = C; C = null; camera.layers.enable(2); if (c.o && c.o.hpBar) c.o.hpBar.visible = true; slowT = 0; box.classList.remove('on'); document.body.classList.remove('cine'); clearTimeout(hidT); hidT = setTimeout(() => { if (!C && !cardT) box.hidden = true; }, 500); if (c && c.o) rest(c.o); if (saved) camera.position.copy(saved); }
  const rest = o => { o.body.scale.set(1, 1, 1); o.body.rotation.x = 0; }, once = (k, f) => { if (!C.done[k]) { C.done[k] = 1; f(); } };
  const skip = () => { if (C && T() - C.t0 > 450) { if (C.a === 'fin' && T() - C.t0 < C.hit) return; finish(); } };
  const eat = e => { if (!C || e.type === 'keydown' && !['Space', 'Escape', 'Enter'].includes(e.code)) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) skip(); };
  addEventListener('keydown', eat, { capture: true }); addEventListener('pointerdown', e => { if (C && !(e.target.closest && e.target.closest('.modal'))) eat(e); }, { capture: true });

  const dust = (x, y, z, n, sp, col) => burst(x, y + .3, z, { kind: 'g', ch: '☁', colors: col || ['#d8cdb8', '#b8a88e'], n, sp, up: 2.4, g: 3, life: 1.3, size: 1.1 });
  function ring(x, y, z, v, big = 1) { const g = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 48).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: color(v), transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true })); g.position.set(x, y + .35, z); scene.add(g); fly.push({ m: g, t: 0, d: .9, f(q, u) { q.m.scale.setScalar(1 + u * 13 * big); q.m.material.opacity = .8 * (1 - u); } }); }

  // ---------- камера: где стоит и куда смотрит в каждый миг сцены ----------
  const at = V(), look = V(), nP = V(), nQ = new THREE.Quaternion(), m4 = new THREE.Matrix4(), q1 = new THREE.Quaternion();
  const put = (P, a, d, h, lx, lh) => { const z = C.big || 1; d *= z; lx *= z; lh *= z; h *= z; at.set(P.x + sin(a) * d, P.y + h, P.z + cos(a) * d); lx *= clamp(camera.aspect - .8); look.set(P.x - cos(a) * lx, P.y + lh, P.z + sin(a) * lx); }; // lx — сдвиг босса вправо, место для титров
  function shot(s) { // → доля сцены (1 — кино, 0 — обычная камера) и угол обзора
    const c = C, P = c.p, S = c.side, L = c.ms / 1000; if (c.o && c.a !== 'in') P.copy(c.o.g.position);
    if (c.a === 'in') {
      if (s < 2.25) { put(P, c.f + S * .55, 8.6 - s * .5, 1.5 + s * .25, 0, c.how === 'drop' ? mix(6.5, 2, ss(.7, 1.75, s)) : mix(.4, 2.2, ss(1, 2, s))); return [1, 58]; }
      if (s < 4.9) { const u = (s - 2.25) / 2.65; put(P, c.f + S * mix(-.75, .3, u), mix(5.1, 6.3, u), mix(.75, 1.5, u), 1.9, 2.5); return [1, mix(58, 52, ss(0, .5, u))]; }
      const u = ss(4.9, L - .15, s); put(P, c.f, 8, 2.4, 0, 2); return [1 - u, 55];
    }
    if (c.a === 'ph') { const u = s / 1.9; if (s < 1.9) { put(P, c.f + S * mix(.55, .25, u), mix(7.4, 5.7, ss(0, .4, u)), mix(.8, 1.3, u), 1.8, 2.5); return [1, mix(62, 51, ss(.1, .4, u))]; } put(P, c.f + S * .25, 5.7, 1.3, 1.8, 2.5); return [1 - ss(1.9, L - .05, s), 55]; }
    const h = c.hero.g.position, a = atan2(h.x - P.x, h.z - P.z), d = min(9, hypot(h.x - P.x, h.z - P.z)), hit = c.hit / 1000;
    if (s < 1.05) { const mx = P.x + sin(a) * d * .5, mz = P.z + cos(a) * d * .5, r = 4.2 * c.big + d * .55 - s * .5; at.set(mx + sin(a + S * PI / 2) * r, P.y + 1.3 * c.big, mz + cos(a + S * PI / 2) * r); look.set(mx, P.y + 1.8 * c.big, mz); return [1, 54]; }
    if (s < hit) { const u = (s - 1.05) / (hit - 1.05); put(P, a + S * mix(.75, .2, u), mix(9.4, 8.2, u), mix(1, 1.8, u), 0, 2.6); return [1, mix(56, 50, u)]; }
    const u = ss(L - .8, L - .1, s); at.set(h.x + sin(a + S * .35) * 5.4, h.y + 1.7, h.z + cos(a + S * .35) * 5.4); look.set(P.x, P.y + 2.6, P.z); return [1 - u, 58];
  }
  function cam(now) {
    if (!C) { saved = null; return 0; } camera.layers.disable(2); (saved || (saved = V())).copy(camera.position); const s = (now - C.t0) / 1000; if (s * 1000 > C.ms) { finish(); return 0; }
    if (C.a !== 'fin' && !C.done.turn && s > (C.a === 'in' ? 4.6 : 1.7)) { C.done.turn = 1; faceTo(C.p.x, C.p.z); }
    const [k, fov] = shot(s); clearCam(look, at); const g = gy(at.x, at.z, C.p.y) + .35; if (at.y < g) at.y = g; const j = env.shake() * .5; at.x += (random() - .5) * j; at.y += (random() - .5) * j;
    nP.copy(camera.position); nQ.copy(camera.quaternion); m4.lookAt(at, look, camera.up); q1.setFromRotationMatrix(m4); camera.position.lerpVectors(nP, at, k); camera.quaternion.slerpQuaternions(nQ, q1, k); return mix(env.fov(), fov + (camera.aspect < .8 ? 16 : 0), k);
  }
  const pre = () => { if (C && saved) camera.position.copy(saved); };

  // ---------- что делает босс во время сцены ----------
  function actor(now) {
    const c = C, s = (now - c.t0) / 1000, o = c.o = bossOf(c.id) || c.o, live = bossOf(c.id), P = c.p, v = c.v, w = WHO[v] || ['', 'drop', 80], hiB = live && live.hpBar; if (hiB) hiB.visible = false; if (live && live.bubble) live.bubble.visible = false;
    const roar = (t, n) => once('r' + n, () => { sfx('eroar', { f: w[2] }); bump(.75); rumble(700, .9, .6); ring(P.x, P.y, P.z, v, 1.4); burst(P.x, P.y + 3.4, P.z, { kind: 'g', ch: '✸', colors: ['#fff', '#ffe08a'], n: 14, sp: 7, up: 3, g: 5, life: .8, size: .5, radial: true }); });
    const pose = u => { if (!live) return; live.hold = 0; const k = sin(clamp(u) * PI), j = u > 0 && u < 1 ? sin(now / 28) * .035 : 0; live.body.scale.set(1 + k * .16 + j, 1 + k * .22, 1 + k * .16 - j); live.body.rotation.x = -k * .28; live.head.rotation.x = -k * .5; live.head.rotation.y = 0; live.arms.forEach((a, i) => { a.rotation.x = mix(a.rotation.x, -2.7 + sin(now / 40 + i) * .15, k); a.rotation.z = mix(a.rotation.z, (i ? 1 : -1) * .7, k); }); };
    if (c.a === 'in') {
      if (live) { live.hold = 0; const y = c.how === 'drop' ? s < 1 ? 60 : 24 * (1 - clamp((s - 1) / .8) ** 2) : -6.2 * c.big * (1 - ss(1, 2.05, s)); live.body.position.y = y; live.g.rotation.y = c.f; if (c.how === 'rise' && s < 2.05) live.body.rotation.z = sin(now / 45) * .06; }
      if (s < 1.9) { bump(.12 + s * .12); if (random() < .3) dust(P.x + (random() - .5) * 5, P.y, P.z + (random() - .5) * 5, 1, 1); if (c.how === 'rise' && s > .9 && random() < .5) burst(P.x, P.y + .4, P.z, { kind: 'g', ch: '•', colors: ['#8a6a4a', '#5a4632', '#c8b48a'], n: 3, sp: 4, up: 6, g: 13, life: 1, size: .7 }); }
      if (s > (c.how === 'drop' ? 1.8 : 1.95)) once('land', () => { sfx('boom'); bump(1.1); rumble(500, 1, .8); dust(P.x, P.y, P.z, 26, 7); ring(P.x, P.y, P.z, v, 1.1); if (live) live.jumpQ = now; });
      if (live && s > 1.8 && s < 2.2 && c.how === 'drop') { const q = sin(clamp((s - 1.8) / .4) * PI); live.body.scale.set(1 + q * .25, 1 - q * .3, 1 + q * .25); }
      if (s > 2.7) { roar(s, 1); pose((s - 2.7) / 1.5); } if (s > 2.85) once('title', () => title(c.hd ? 'Усложнённый бой' : c.b === 'final' ? 'Последний бой' : c.gen ? 'Генерал Скукотеня' : 'Хранитель края', name(v), w[0])); if (s > 5.1) once('off', () => card.classList.remove('on'));
    }
    if (c.a === 'ph') { if (s > .3) { roar(s, 1); pose((s - .3) / 1.35); once('t', () => { white(.4); title(c.n === 3 ? 'Последняя фаза' : 'Фаза 2', c.u, c.n === 3 ? 'Теперь он бьёт изо всех сил' : 'Коронный приём', 1); }); } if (s > 2.15) once('off', () => card.classList.remove('on')); }
    if (c.a === 'fin') {
      const H = c.hit / 1000; if (s > .72) once('blow', () => { white(.9); sfx('ehit'); bump(1); rumble(300, 1, 1); slowMo(.3, 700); burst(P.x, P.y + 2, P.z, { kind: 'g', ch: '✸', colors: ['#fff', '#ffe08a', '#ff9a3a'], n: 26, sp: 9, up: 3, g: 4, life: .9, size: .7, radial: true }); });
      if (live) { live.hold = 0; const u = ss(.72, H, s); live.body.rotation.x = -.35 * ss(.72, 1, s) + u * .2; live.body.position.y = u * .5; const j = u * .07; live.body.scale.set(1 + sin(now / 22) * j + u * .12, 1 + sin(now / 27) * j + u * .12, 1 + cos(now / 24) * j + u * .12); live.body.rotation.z = sin(now / 30) * u * .1; }
      if (s > 1 && s < H && random() < .4 + s * .15) { burst(P.x, P.y + (1 + random() * 2.4) * c.big, P.z, { kind: 'g', ch: '✦', colors: ['#fff', '#ffe9a0', '#' + new THREE.Color(color(v)).getHexString()], n: 2, sp: 6, up: 2, g: 0, life: .5, size: .6, radial: true }); bump(.1 + (s - 1) * .2); }
      if (s > 1.05) once('rays', () => { const g = new THREE.Group(), M = new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: .55, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }); for (let i = 0; i < 11; i++) { const r = new THREE.Mesh(new THREE.ConeGeometry(.35 + random() * .35, 7, 5, 1, true).translate(0, -3.5, 0), M); r.rotation.set(random() * TAU, random() * TAU, random() * TAU); r.userData.d = random() * .8; g.add(r); } g.scale.setScalar(c.big); g.position.set(P.x, P.y + 1.9 * c.big, P.z); scene.add(g); fly.push({ m: g, t: 0, d: (c.hit - 1050) / 1000, f(q, u) { q.m.rotation.y = u * 1.2; for (const r of q.m.children) r.scale.setScalar(max(.01, ss(r.userData.d, min(1, r.userData.d + .25), u))); } }); sfx('ewavef'); });
      if (s > H || (!live && s > .9)) once('boom', () => blast(P, v, c));
      if (s > H + .5) once('win', () => title('Победа', name(v), 'Повержен', 0)); if (s > c.ms / 1000 - .5) once('off', () => card.classList.remove('on'));
    }
  }
  function blast(P, v, c) {
    white(1); sfx('boom'); setTimeout(() => sfx('ehit'), 160); bump(1.4); rumble(900, 1, 1); slowMo(.4, 650); const h = '#' + new THREE.Color(color(v)).getHexString(); for (const [n, sp, ch, sz] of [[34, 13, '✸', .8], [26, 8, '★', .7], [18, 5, '☁', 1.6]]) burst(P.x, P.y + 2, P.z, { kind: 'g', ch, colors: ['#fff', h, '#ffd166'], n, sp, up: 5, g: ch === '☁' ? .5 : 5, life: 1.5, size: sz, radial: true });
    ring(P.x, P.y, P.z, v, 2); setTimeout(() => ring(P.x, P.y + .6, P.z, v, 1.5), 170); if (!c) return;
    const m = new THREE.Mesh(env.shardGeo, new THREE.MeshBasicMaterial({ color: color(v) })), hero = me(); m.scale.setScalar(1.3); m.position.set(P.x, P.y + 2, P.z); scene.add(m); // осколок летит к герою
    fly.push({ m, t: 0, d: 1.35, own: 1, f(q, u) { const e = hero.g.position, k = ss(.35, 1, u); q.m.position.set(mix(P.x, e.x, k), mix(P.y + 2, e.y + 1.3, k) + sin(min(1, u * 1.15) * PI) * 2.6, mix(P.z, e.z, k)); q.m.rotation.y = u * 14; if (random() < .6) burst(q.m.position.x, q.m.position.y, q.m.position.z, { kind: 'g', ch: '✦', colors: ['#fff', h], n: 1, sp: .6, up: .4, g: 1, life: .6, size: .35 }); if (u >= 1) { burst(e.x, e.y + 1.4, e.z, { kind: 'g', ch: '✦', colors: ['#fff', h], n: 18, sp: 4, up: 3, g: 4, life: .8, size: .5 }); sfx('gem'); } } });
  }

  // ---------- зоны на земле ----------
  // фигуры лежат по рельефу; мелкая сетка, чтобы край не тонул в склоне
  function patch(S, y) {
    const P = [], I = [], add = (x, z) => { P.push(x, gy(x, z, y) + .13, z); return P.length / 3 - 1; }, grid = (n, k, f) => { const b = P.length / 3; for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) add(...f(i / n, j / k)); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = b + i * (k + 1) + j, c = a + k + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } };
    for (const q of S) { const [t, x, z] = q; if (t === 'l') { const [, , , a, w, l] = q, s = sin(a), c = cos(a); grid(Math.ceil(l / 1.3), Math.ceil(w / 1.3), (u, v) => { const f = (u - .5) * l, r = (v - .5) * w; return [x + s * f + c * r, z + c * f - s * r]; }); continue; }
      const r0 = t === 'a' ? q[3] : 0, r1 = t === 'a' ? q[4] : q[3], a0 = t === 's' ? q[4] - q[5] : 0, a1 = t === 's' ? q[4] + q[5] : TAU; grid(Math.ceil((r1 - r0) / 1.3), clamp(Math.ceil((a1 - a0) * r1 / 1.2), 8, 60), (u, v) => { const r = mix(r0, r1, u), a = mix(a0, a1, v); return [x + sin(a) * r, z + cos(a) * r]; }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g;
  }
  const zMat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), kill = m => { scene.remove(m); m.traverse(q => { if (q.geometry && q.geometry !== env.shardGeo) q.geometry.dispose(); if (q.material) q.material.dispose(); }); };
  function zone(m) {
    if (!me() || hypot(me().g.position.x - m.x, me().g.position.z - m.z) > 60) return; const g = new THREE.Group(), z = { m: g, id: m.id, t: 0, d: m.ms / 1000, S: m.s, y: m.y, v: m.v, inv: m.inv, safe: [] };
    z.fill = new THREE.Mesh(patch(m.inv ? [['c', m.x, m.z, m.A + 3]] : m.s, m.y), zMat(0xff2436, .12)); z.fill.renderOrder = 5; g.add(z.fill);
    if (m.inv) for (const s of m.s) { const q = new THREE.Mesh(patch([s], m.y), zMat(0x4aff9a, .75)), b = new THREE.Mesh(new THREE.CylinderGeometry(s[3], s[3], 5, 28, 1, true), zMat(0x7affb8, .2)); q.renderOrder = 6; b.position.set(s[1], gy(s[1], s[2], m.y) + 2.5, s[2]); b.renderOrder = 7; g.add(q, b); z.safe.push(b); }
    scene.add(g); zones.push(z); if (m.ms > 900) sfx('ewarn'); if (m.inv && C === null) floatAt(me().g.position.x, me().g.position.y + 3, me().g.position.z, 'Беги в зелёный круг!', '#7affb8');
  }
  function pop(z) { // залп
    const p = me().g.position, near = z.S.reduce((d, q) => min(d, hypot(q[1] - p.x, q[2] - p.z)), 99), col = ['#fff', '#' + new THREE.Color(color(z.v)).getHexString(), '#ffb03a'], n = z.inv ? 1 : z.S.length, k = max(1, Math.round(16 / n)); sfx(n > 1 || z.inv ? 'boom' : 'thud', { x: z.S[0][1], z: z.S[0][2] }); if (near < 14) { bump(z.inv ? .7 : .35); rumble(160, .6, .4); }
    const boom = (x, zz) => burst(x, gy(x, zz, z.y) + .3, zz, { kind: 'g', ch: '✸', colors: col, n: 2, sp: 2.2, up: 5, g: 11, life: .8, size: .6 }); if (z.inv) { for (let i = 0; i < 16; i++) { const a = random() * TAU, r = Math.sqrt(random()) * 12; boom(z.S[0][1] + cos(a) * r, z.S[0][2] + sin(a) * r); } return; }
    for (const q of z.S) for (let i = 0; i < k; i++) { let x = q[1], y = q[2]; if (q[0] === 'l') { const f = (random() - .5) * q[5], r = (random() - .5) * q[4]; x += sin(q[3]) * f + cos(q[3]) * r; y += cos(q[3]) * f - sin(q[3]) * r; } else { const a = q[0] === 's' ? q[4] + (random() - .5) * 2 * q[5] : random() * TAU, r = q[0] === 'a' ? mix(q[3], q[4], random()) : Math.sqrt(random()) * q[3]; x += sin(a) * r; y += cos(a) * r; } boom(x, y); }
  }
  // опасно ли стоять в точке: доля времени до залпа (0 — безопасно)
  const risk = (x, z) => { let r = 0; for (const q of zones) { if (q.pop) continue; const hit = q.S.some(f => { const dx = x - f[1], dz = z - f[2], d = hypot(dx, dz); if (f[0] === 'c') return d < f[3]; if (f[0] === 'a') return d > f[3] && d < f[4]; if (f[0] === 'l') return Math.abs(dx * sin(f[3]) + dz * cos(f[3])) < f[5] / 2 && Math.abs(dx * cos(f[3]) - dz * sin(f[3])) < f[4] / 2; const a = atan2(dx, dz) - f[4]; return d < f[3] && Math.abs(atan2(sin(a), cos(a))) < f[5]; }); if (q.inv ? !hit : hit) r = max(r, q.t / q.d); } return r; };
  function wave(m) {
    const N = 56, g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((N + 1) * 9), 3)); for (let i = 0; i < N; i++) for (let r = 0; r < 2; r++) { const a = i * 3 + r, b = a + 3; I.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(I);
    const q = new THREE.Mesh(g, zMat(color(m.c), .8)); q.frustumCulled = false; q.renderOrder = 5; q.visible = false; scene.add(q); waves.push({ ...m, m: q, t: -m.ms / 1000 }); const o = bossOf(m.id); if (o) o.windT = T() + m.ms;
  }
  function beam(m) { const g = new THREE.Mesh(new THREE.BoxGeometry(1.1, .5, m.L).translate(0, 0, m.L / 2 + .6), zMat(color(m.c), .25)); g.renderOrder = 5; g.scale.set(.25, .3, 1); g.rotation.y = m.a; scene.add(g); beams.push({ ...m, m: g, t: 0 }); sfx('ebeam', bossOf(m.id)?.g.position); }
  const clear = id => { for (const L of [zones, waves, beams]) for (let i = L.length - 1; i >= 0; i--) if (L[i].id === id) { kill(L[i].m); L.splice(i, 1); } };

  // ---------- сообщения ----------
  function msg(m) {
    const o = m.id && bossOf(m.id), p = me() && me().g.position;
    if (m.k === 'cin') { begin(m); return true; } if (m.k === 'ezone') { zone(m); return true; } if (m.k === 'ewave') { wave(m); return true; } if (m.k === 'espin') { beam(m); return true; } if (m.k === 'eclr') { clear(m.id); if (o) o.knT = o.tenT = 0; return true; }
    if (m.k === 'eopen') { if (o) o.knT = o.tenT = T() + m.ms; env.banner('Он выдохся!', 'Бей изо всех сил'); sfx('fanfare'); return true; }
    if (m.k === 'ekneel') { if (o) { o.knT = T() + m.ms; o.hpN = 1; env.mobHp(o); const s = textSprite('ДОБЕЙ!', { size: 44, bg: 'rgba(255,60,60,.92)' }); s.userData.w = [s.scale.x, s.scale.y]; scene.add(s); fly.push({ m: s, t: 0, d: m.ms / 1000, spr: 1, f(q, u) { const b = bossOf(m.id); if (!b || C || !b.knT) return q.t = q.d; const k = 1.5 + sin(T() / 110) * .18; q.m.scale.set(s.userData.w[0] * k, s.userData.w[1] * k, 1); q.m.position.set(b.g.position.x, b.g.position.y + tall(b) * .92 + 1 + sin(T() / 200) * .15, b.g.position.z); } }); env.banner('Добей его!', 'Он стоит на колене'); sfx('bell'); slowMo(.4, 500); } return true; }
    if (m.k === 'eimm') { if (o) floatAt(o.g.position.x, o.g.position.y + (o.bubbleY || 4) + .6, o.g.position.z, 'Сейчас не берёт!', '#cfd0e0'); return true; }
    if (m.k === 'eadr') { adr = T() + m.ms; slowMo(.42, 420); sfx('eslow'); if (p) floatAt(p.x, p.y + 2.7, p.z, 'Идеально! Следующий удар мощнее', '#7af0ff'); document.body.classList.add('adr'); return true; }
    return false;
  }
  const lite = (a, b, c) => { if (C) return; box.hidden = false; title(a, b, c); clearTimeout(hidT); cardT = T() + 3200; }; // титры без камеры — для огромных боссов в общем мире

  function step(dt, now) {
    if (cardT && now > cardT) { cardT = 0; card.classList.remove('on'); hidT = setTimeout(() => { if (!C) box.hidden = true; }, 700); } if (!me()) return; const p = me().g.position;
    if (C) actor(now); if (adr) { if (now > adr) { adr = 0; document.body.classList.remove('adr'); } else if (random() < dt * 14) burst(p.x + (random() - .5) * .8, p.y + .4 + random() * 1.4, p.z + (random() - .5) * .8, { kind: 'g', ch: '✦', colors: ['#7af0ff', '#fff'], n: 1, sp: .3, up: 1.2, g: -1, life: .5, size: .3 }); }
    for (const o of mobs.values()) if (o.kind === 40 && o.knT > now && !C) { o.body.rotation.x = .38; o.body.position.y = -.42 + sin(now / 170) * .05; o.head.rotation.x = .45; o.head.rotation.y = sin(now / 300) * .2; } else if (o.kind === 40 && o.knT && !C) { o.knT = 0; o.head.rotation.x = 0; }
    for (const o of mobs.values()) if (o.kind === 40 && (o.v < 20 || o.mega)) { const k = 1 + env.dark(o) * (C ? 2.6 : 1.5); if (Math.abs((o.litK || 1) - k) > .02) { o.litK = k; for (const q of o.mats || []) if (q.color) { const c0 = q.userData.c0 || (q.userData.c0 = q.color.clone()); q.color.copy(c0).multiplyScalar(k); } } } // ночью босса должно быть видно
    for (let i = zones.length - 1; i >= 0; i--) { const z = zones[i]; z.t += dt; const u = z.t / z.d; if (u >= 1 && !z.pop) { z.pop = 1; pop(z); z.fill.material.color.set(0xffffff); } if (u >= 1) { const q = (z.t - z.d) / .22; z.fill.material.opacity = .85 * (1 - q); for (const s of z.m.children) if (s !== z.fill) s.material.opacity *= .8; if (q >= 1) { kill(z.m); zones.splice(i, 1); } } else { z.fill.material.opacity = .14 + u * .34 + (u > .72 ? (sin(now / 28) + 1) * .1 : 0); for (const s of z.safe) s.material.opacity = .2 + sin(now / 120) * .08; } }
    for (let i = waves.length - 1; i >= 0; i--) { const w = waves[i]; w.t += dt; if (w.t < 0) continue; if (!w.on) { w.on = 1; w.m.visible = true; sfx('ewavef', { x: w.x, z: w.z }); bump(.4); const o = bossOf(w.id); if (o) o.atkT = .4; dust(w.x, w.y, w.z, 8, 4); } const r = w.t * w.v; if (r > w.R) { kill(w.m); waves.splice(i, 1); continue; } const a = w.m.geometry.attributes.position, N = 56, h = .75 * min(1, (w.R - r) / 3); for (let k = 0; k <= N; k++) { const q = k / N * TAU, s = sin(q), c = cos(q), x = w.x + s * r, z = w.z + c * r, y = gy(x, z, w.y) + .06; a.setXYZ(k * 3, w.x + s * max(0, r - .9), y, w.z + c * max(0, r - .9)); a.setXYZ(k * 3 + 1, x, y + h, z); a.setXYZ(k * 3 + 2, w.x + s * (r + .25), y, w.z + c * (r + .25)); } a.needsUpdate = true; w.m.material.opacity = .45 + .35 * min(1, (w.R - r) / 4); }
    for (let i = beams.length - 1; i >= 0; i--) { const b = beams[i], o = bossOf(b.id); b.t += dt * 1000; if (!o || b.t > b.wait + b.ms) { kill(b.m); beams.splice(i, 1); continue; } const on = b.t > b.wait; b.m.position.set(o.g.position.x, o.g.position.y + .42, o.g.position.z); if (on) { if (!b.on) { b.on = 1; sfx('whoosh', o.g.position); bump(.3); } b.m.rotation.y = b.a + b.w * (b.t - b.wait) / 1000; b.m.scale.set(1 + sin(now / 40) * .12, 1, 1); b.m.material.opacity = .8; o.arms.forEach(a => a.rotation.x = -1.6); } else { b.m.scale.x = .15 + b.t / b.wait * .5; b.m.material.opacity = .15 + b.t / b.wait * .3; } }
    for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.t += dt; const u = min(1, f.t / f.d); f.f(f, u); if (u >= 1 || f.t >= f.d) { if (f.spr) env.dropSprite(f.m); else kill(f.m); fly.splice(i, 1); } }
  }
  return {
    msg, cam, pre, step, skip, lite, blast, clear, slowMo, risk, WHO, slow: now => now < slowT ? slowK : 1, on: () => !!C, left: () => C ? max(0, C.ms - (T() - C.t0)) : 0, dead: id => !!C && C.a === 'fin' && C.id === id,
  };
};
