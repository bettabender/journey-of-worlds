// Рисует плитки карты: рельеф, воду, лес, камни, тропинки и дома.
// Обычно работает в отдельном потоке (воркере), чтобы игра не ждала карту. В старых браузерах вызывается прямо из игры, маленькими шагами.
(function (root) {
  const T = 256; // сторона плитки в точках
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const hex = c => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
  const mul = (c, f) => (clamp((c >> 16 & 255) * f, 0, 255) << 16) | (clamp((c >> 8 & 255) * f, 0, 255) << 8) | clamp((c & 255) * f, 0, 255);
  const rgb = (c, o, i) => { o[i] = c >> 16 & 255; o[i + 1] = c >> 8 & 255; o[i + 2] = c & 255; };

  // ---------- деревья сверху ----------
  // R — радиус кроны в метрах при размере 1
  const CROWN = [1.75, 1.55, 1.75, .5, 2.2, 1.05, 1.75, 1.7, 1.95, .8, .9, 1.95, .95, 1.8, 2.2, 1.55, 2];
  function blob(g, x, y, r, c, n, seed) { // крона из «облачков»: тёмный край, светлая макушка
    g.fillStyle = hex(mul(c, .72)); g.beginPath();
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + seed, X = x + Math.cos(a) * r * .5, Y = y + Math.sin(a) * r * .5; g.moveTo(X + r * .56, Y); g.arc(X, Y, r * .56, 0, 6.3); }
    g.fill();
    g.fillStyle = hex(c); g.beginPath();
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + seed + .4, X = x - r * .1 + Math.cos(a) * r * .4, Y = y - r * .1 + Math.sin(a) * r * .4; g.moveTo(X + r * .42, Y); g.arc(X, Y, r * .42, 0, 6.3); }
    g.fill();
    g.fillStyle = hex(mul(c, 1.2)); g.beginPath(); g.arc(x - r * .28, y - r * .3, r * .34, 0, 6.3); g.fill();
  }
  function star(g, x, y, r, n, c, seed, inner) { // звезда: ель, пальма, кристалл
    g.fillStyle = c; g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = i / n * 3.1416 + seed, R = i & 1 ? r * inner : r; g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); }
    g.closePath(); g.fill();
  }
  function treeColor(t, P, P4) {
    const h = (Math.abs(Math.sin(t.x * 12.9 + t.z * 78.2)) * 1000 | 0), k = t.k;
    if (k === 3) return 0x5fa86a; if (k === 4) return 0x4f9a4a; if (k === 5) return P4.lolli[h % P4.lolli.length]; if (k === 6) return P.au[h % P.au.length];
    if (k === 9) return 0xb4e4ff; if (k === 10) return 0x3a2e30; if (k === 15) return 0x8ad04a; if (k === 16) return 0x4f9a3a; if (k === 1) return P.leaf[1];
    if (k === 2) return P.leaf[2]; return P.leaf[h % P.leaf.length];
  }
  function tree(g, t, x, y, s, P, P4) {
    const k = t.k, r = CROWN[k] * t.s * s, c = treeColor(t, P, P4), seed = t.x * 1.7 + t.z;
    if (r < 2.4) { g.fillStyle = hex(mul(c, .7)); g.beginPath(); g.arc(x, y, Math.max(r, .9), 0, 6.3); g.fill(); if (r > 1.1) { g.fillStyle = hex(mul(c, 1.08)); g.beginPath(); g.arc(x - r * .25, y - r * .25, r * .55, 0, 6.3); g.fill(); } return; }
    if (k === 1) { star(g, x, y, r, 9, hex(mul(c, .7)), seed, .72); star(g, x, y, r * .74, 8, hex(P.snow ? 0xf4f8ff : c), seed + .3, .7); star(g, x, y, r * .42, 7, hex(P.snow ? 0xc4d8ea : mul(c, 1.25)), seed, .65); return; }
    if (k === 4) { star(g, x, y, r, 8, hex(mul(c, .8)), seed, .26); star(g, x, y, r * .8, 8, hex(mul(c, 1.15)), seed + .2, .22); g.fillStyle = '#6b4a2a'; g.beginPath(); g.arc(x, y, r * .14, 0, 6.3); g.fill(); return; }
    if (k === 3) { g.fillStyle = hex(mul(c, .75)); g.fillRect(x - r * 1.9, y - r * .5, r * 3.8, r); g.beginPath(); g.arc(x, y, r * 1.1, 0, 6.3); g.fill(); g.fillStyle = hex(mul(c, 1.2)); g.beginPath(); g.arc(x - r * .2, y - r * .2, r * .65, 0, 6.3); g.fill(); return; }
    if (k === 5) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.fillStyle = hex(c); g.beginPath(); g.arc(x, y, r * .8, 0, 6.3); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = r * .16; g.beginPath(); g.arc(x, y, r * .42, 0, 4.6); g.stroke(); return; }
    if (k === 7) { g.fillStyle = hex(mul(c, .7)); g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.fillStyle = hex(c); g.beginPath(); g.arc(x - r * .08, y - r * .08, r * .84, 0, 6.3); g.fill(); g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + Math.cos(i + seed) * r * (i ? .55 : 0), y + Math.sin(i + seed) * r * (i ? .55 : 0), r * .13, 0, 6.3); g.fill(); } return; }
    if (k === 9 || k === 12) { star(g, x, y, r, 6, hex(mul(c, .75)), seed, .5); star(g, x - r * .08, y - r * .08, r * .66, 6, hex(mul(c, 1.2)), seed, .45); return; }
    if (k === 10) { g.strokeStyle = hex(c); g.lineWidth = Math.max(1, r * .16); g.beginPath(); for (let i = 0; i < 6; i++) { g.moveTo(x, y); g.lineTo(x + Math.cos(i * 1.05 + seed) * r, y + Math.sin(i * 1.05 + seed) * r); } g.stroke(); return; }
    blob(g, x, y, r, c, r > 7 ? 7 : 5, seed);
    if (k === 16) { g.fillStyle = '#e8343a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.05 + seed) * r * .6, y + Math.sin(i * 1.05 + seed) * r * .6, Math.max(.7, r * .1), 0, 6.3); g.fill(); } }
    if (k === 2 || k === 11) { g.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.3 + seed) * r * .55, y + Math.sin(i * 1.3 + seed) * r * .55, Math.max(.6, r * .09), 0, 6.3); g.fill(); } }
  }

  // ---------- дома и тропинки ----------
  const ROOF = [0xc8483a, 0xb8643a, 0x4f7aa8, 0x7a5a94];
  function towns(g, W, list, X, Z, s) {
    for (const t of list) {
      const no = W.noHouse(), hs = t.houses.filter(h => !no.has(h.id)), cx = X(t.x), cz = Z(t.z);
      for (const [w, c] of [[.5, t.big ? 0x847c78 : 0x94744a], [0, t.big ? 0xb8b0aa : 0xcaa878]]) { // край, потом сама дорожка
        g.strokeStyle = g.fillStyle = hex(c); g.lineCap = 'round'; g.lineWidth = Math.max(w ? 0 : .8, ((t.big ? 2.8 : 2.2) + w) * s);
        if (w && s < .5) continue;
        const N = s < .22 ? null : W.townNet(t); if (N) { g.lineJoin = 'round'; for (const l of N.list) { if (l.id && no.has(l.id) || l.t && s < .6) continue; g.lineWidth = Math.max(w ? 0 : .8, (l.w + w) * s); g.beginPath(); l.p.forEach((q, i) => i ? g.lineTo(X(q[0]), Z(q[1])) : g.moveTo(X(q[0]), Z(q[1]))); g.stroke(); } for (const q of N.spots) { g.beginPath(); g.arc(X(q.x), Z(q.z), (q.r + w / 2) * s, 0, 6.3); g.fill(); } }
        g.beginPath(); g.arc(cx, cz, ((t.big ? 10 : 7.5) + w / 2) * s, 0, 6.3); g.fill();
      }
      if (s >= 1) for (const d of t.deco) {
        const x = X(d.x), z = Z(d.z);
        if (d.k === 'fountain' || d.k === 'well') { const r = (d.k === 'well' ? .9 : 2.4) * s; g.fillStyle = '#8a8490'; g.beginPath(); g.arc(x, z, r, 0, 6.3); g.fill(); g.fillStyle = '#5ac8e0'; g.beginPath(); g.arc(x, z, r * .74, 0, 6.3); g.fill(); }
        else if (d.k === 'statue') { g.fillStyle = '#8a8490'; g.fillRect(x - .9 * s, z - .9 * s, 1.8 * s, 1.8 * s); g.fillStyle = '#d8a84a'; g.beginPath(); g.arc(x, z, .6 * s, 0, 6.3); g.fill(); }
        else if (d.k === 'gate') { const u = Math.cos(d.ry) * d.w * s, v = -Math.sin(d.ry) * d.w * s; g.strokeStyle = d.t.big ? '#8a8490' : '#7a4a2a'; g.lineWidth = .7 * s; g.beginPath(); g.moveTo(x - u, z - v); g.lineTo(x + u, z + v); g.stroke(); }
        else if (d.k === 'stall') { const c = ['#e8545a', '#4fa8d8', '#5ab86a', '#ffb93a'][d.c & 3]; for (let i = 0; i < 4; i++) { g.fillStyle = i & 1 ? '#ffffff' : c; g.fillRect(x + (-1.3 + i * .65) * s, z - .9 * s, .66 * s, 1.8 * s); } }
        else if (d.k === 'ttree') { const r = 1.5 * s; g.fillStyle = 'rgba(20,10,40,.22)'; g.beginPath(); g.arc(x + r * .3, z + r * .35, r, 0, 6.3); g.fill(); blob(g, x, z, r, 0x5fa85a, 5, d.x); }
        else if (d.k === 'flowers') { for (let i = 0; i < 5; i++) { g.fillStyle = ['#ff5d8f', '#ffd166', '#ffffff', '#b57bff'][(i + d.c) & 3]; g.beginPath(); g.arc(x + Math.cos(i * 1.26) * .5 * s, z + Math.sin(i * 1.26) * .5 * s, .26 * s, 0, 6.3); g.fill(); } }
        else if (d.k === 'lamp') { g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(x, z, Math.max(1, .35 * s), 0, 6.3); g.fill(); }
        else { g.fillStyle = d.k === 'hay' ? '#e8c860' : d.k === 'forge' ? '#ff8a2a' : '#8a5a3a'; g.fillRect(x - .5 * s, z - .5 * s, s, s); }
      }
      for (const h of hs) { // крыша: тень, два ската, конёк
        const o = .45, x0 = X(h.x0 - o), x1 = X(h.x1 + o), z0 = Z(h.z0 - o), z1 = Z(h.z1 + o), w = Math.max(1.6, x1 - x0), d = Math.max(1.6, z1 - z0), c = ROOF[h.k & 3], sh = h.H * .3 * s;
        g.fillStyle = 'rgba(20,10,40,.3)'; g.fillRect(x0 + sh, z0 + sh, w, d);
        if (s < .6) { g.fillStyle = hex(c); g.fillRect(x0, z0, w, d); continue; }
        if (h.roof.flat) { g.fillStyle = hex(mul(c, .7)); g.fillRect(x0, z0, w, d); const b = Math.max(1, .3 * s); g.fillStyle = hex(mul(c, 1.05)); g.fillRect(x0 + b, z0 + b, w - b * 2, d - b * 2); continue; }
        const a = h.roof.alongX;
        g.fillStyle = hex(mul(c, 1.12)); g.fillRect(x0, z0, a ? w : w / 2, a ? d / 2 : d);
        g.fillStyle = hex(mul(c, .78)); g.fillRect(a ? x0 : x0 + w / 2, a ? z0 + d / 2 : z0, a ? w : w / 2, a ? d / 2 : d);
        if (s >= 3) { g.strokeStyle = 'rgba(40,10,20,.2)'; g.lineWidth = 1; g.beginPath(); for (let q = .8 * s; q < (a ? d : w); q += .8 * s) { if (a) { g.moveTo(x0, z0 + q); g.lineTo(x1, z0 + q); } else { g.moveTo(x0 + q, z0); g.lineTo(x0 + q, z1); } } g.stroke(); }
        g.strokeStyle = hex(mul(c, .5)); g.lineWidth = Math.max(1, .14 * s); g.beginPath(); if (a) { g.moveTo(x0, z0 + d / 2); g.lineTo(x1, z0 + d / 2); } else { g.moveTo(x0 + w / 2, z0); g.lineTo(x0 + w / 2, z1); } g.stroke(); g.strokeRect(x0, z0, w, d);
      }
    }
  }

  // ---------- одна плитка ----------
  // S = { W, pals, cleared, paths }; L — уровень: 2^L точек на метр. Работает по шагам (yield), чтобы в старых браузерах не было рывков.
  const tmp = new Float32Array(3), tmp2 = new Float32Array(3);
  function* paint(S, L, tx, tz, canvas) {
    const { W, pals } = S, s = 2 ** L, span = T / s, ox = tx * span, oz = tz * span, NB = W.BIOMES.length;
    const st = L <= -3 ? 2 : L >= 3 ? 8 : 4, n = T / st + 1, m = st / s; // сетка замеров рельефа
    const H = new Float32Array((n + 2) * (n + 2)), C = new Float32Array(n * n * 10), dry = W.digs.size > 0;
    for (let j = -1; j <= n; j++) {
      for (let i = -1; i <= n; i++) {
        const x = ox + i * m, z = oz + j * m, bw = W.biomeW(x, z); let h = W.height(x, z, bw), dig = 0; const at = (j + 1) * (n + 2) + i + 1;
        if (dry) { dig = -W.digAt(x, z); if (dig > .3 && h < .5) { const b = W.baseHeight(x, z, bw); if (b >= 0) h = Math.max(.02, Math.min(b, .5 + b * .1)); } if (dig < 0) dig = 0; }
        const pond = W.fluids.size ? (W.pondAt(x, z)?.d || 0) : 0; if (pond > .05) h = -Math.max(.4, pond);
        H[at] = h;
        if (i < 0 || j < 0 || i >= n || j >= n) continue;
        const o = (j * n + i) * 10; let lr = 0, lg = 0, lb = 0, sr = 0, sg = 0, sb = 0, wr = 0, wg = 0, wb = 0, fo = 0;
        const v = W.fbm(x * .09, z * .09), far = L < -1 ? (L < -2 ? .25 : .5) : 1, k1 = clamp((h - 7) / 7, 0, 1) * far, k2 = clamp((h - 12) / 3, 0, 1) * far; // издалека вершины не рябят
        for (let b = 0; b < NB; b++) {
          const w = bw[b]; if (w < .01) continue; const P = pals[b];
          for (let q = 0; q < 3; q++) { let c = P.g0[q] + (P.g1[q] - P.g0[q]) * v; c += (P.hill[q] - c) * k1; c += (P.peak[q] - c) * k2; tmp[q] = c; }
          lr += tmp[0] * w; lg += tmp[1] * w; lb += tmp[2] * w; sr += P.sand[0] * w; sg += P.sand[1] * w; sb += P.sand[2] * w; wr += P.wat[0] * w; wg += P.wat[1] * w; wb += P.wat[2] * w;
          fo += W.BIOMES[b].forest * w;
        }
        if (L < 0 && h > .4) { // издалека отдельных деревьев не видно — тонируем лес
          const f = L > -4 ? clamp((W.fbm(x * .05 + 40, z * .05 - 9) - fo) * 9, 0, 1) : clamp(.62 - fo, 0, .4);
          if (f > 0) { let bi = 0; for (let b = 1; b < NB; b++) if (bw[b] > bw[bi]) bi = b; const c = pals[bi].wood, a = f * (L < -2 ? .22 : L < -1 ? .35 : .5); lr += (c[0] - lr) * a; lg += (c[1] - lg) * a; lb += (c[2] - lb) * a; }
        }
        if (dig > .35) { const a = clamp((dig - .35) / .8, 0, 1), b = clamp((dig - 2.4) / 1.6, 0, 1); lr += (106 - lr) * a; lg += (74 - lg) * a; lb += (50 - lb) * a; lr += (112 - lr) * b; lg += (106 - lg) * b; lb += (118 - lb) * b; sr = lr; sg = lg; sb = lb; }
        { const y = lr * .3 + lg * .59 + lb * .11, sat = L < -1 ? .7 : .84; lr = y + (lr - y) * sat + 5; lg = y + (lg - y) * sat + 5; lb = y + (lb - y) * sat + 5; } // спокойнее цвета: значки должны читаться
        wr += (66 - wr) * .8; wg += (150 - wg) * .8; wb += (184 - wb) * .8; // вода во всех краях одного тона
        C[o] = lr; C[o + 1] = lg; C[o + 2] = lb; C[o + 3] = sr; C[o + 4] = sg; C[o + 5] = sb; C[o + 6] = wr; C[o + 7] = wg; C[o + 8] = wb;
      }
      if ((j & 3) === 3) yield;
    }
    // свет с северо-запада: склоны получают объём
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (j + 1) * (n + 2) + i + 1, sl = ((H[a + 1] - H[a - 1]) + (H[a + n + 2] - H[a - n - 2])) / (2 * m) * (L < -2 ? .15 : L < -1 ? .4 : 1); C[(j * n + i) * 10 + 9] = clamp(1 + sl * .32, .72, 1.22) + clamp(H[a] * .008, 0, .12); }
    yield;
    const g = canvas.getContext('2d'), img = g.createImageData(T, T), D = img.data, a = new Float32Array(11), da = new Float32Array(11), ea = new Float32Array(11), de = new Float32Array(11);
    for (let j = 0; j < n - 1; j++) {
      for (let i = 0; i < n - 1; i++) {
        const o = (j * n + i) * 10, r = o + 10, u = o + n * 10, v = u + 10, h0 = (j + 1) * (n + 2) + i + 1, h1 = h0 + n + 2;
        const gr = Math.hypot(H[h0 + 1] - H[h0], H[h1] - H[h0]) / st + 1e-4; // перепад высоты на одну точку — для ровной полоски прибоя
        for (let y = 0; y < st; y++) {
          const f = (y + .5) / st;
          for (let q = 0; q < 10; q++) { const A = C[o + q] + (C[u + q] - C[o + q]) * f, B = C[r + q] + (C[v + q] - C[r + q]) * f; da[q] = (B - A) / st; a[q] = A + da[q] * .5; }
          { const A = H[h0] + (H[h1] - H[h0]) * f, B = H[h0 + 1] + (H[h1 + 1] - H[h0 + 1]) * f; da[10] = (B - A) / st; a[10] = A + da[10] * .5; }
          let p = ((j * st + y) * T + i * st) * 4;
          for (let x = 0; x < st; x++, p += 4) {
            const h = a[10]; let R, G, B;
            if (h < 0) {
              const d = clamp(-h / 9, 0, 1), k = 1.06 - d * .5, near = clamp(1 + h / 1.1, 0, 1) * .4; // мелководье светлее, глубина темнее
              R = a[6] * k; G = a[7] * k; B = a[8] * (k + d * .08); R += (a[3] - R) * near; G += (a[4] - G) * near; B += (a[5] - B) * near;
              const e = -h / gr; if (e < 1.2 && L > -3) { const w = L >= 0 ? .5 : L < -1 ? .1 : .22; R += (255 - R) * w; G += (255 - G) * w; B += (255 - B) * w; }
            } else {
              const sa = clamp((.75 - h) / .4, 0, 1), k = a[9]; R = (a[0] + (a[3] - a[0]) * sa) * k; G = (a[1] + (a[4] - a[1]) * sa) * k; B = (a[2] + (a[5] - a[2]) * sa) * k;
              if (L >= 0) { const X = (tx * T + i * st + x) * 374761393 + (tz * T + j * st + y) * 668265263 | 0, q = ((Math.imul(X ^ (X >>> 13), 1274126177) >>> 24) - 128) * .022; R += q; G += q; B += q; } // лёгкая зернистость травы
            }
            D[p] = R; D[p + 1] = G; D[p + 2] = B; D[p + 3] = 255;
            for (let q = 0; q < 11; q++) a[q] += da[q];
          }
        }
      }
      if ((j & 7) === 7) yield;
    }
    g.putImageData(img, 0, 0);
    yield;
    const X = x => (x - ox) * s, Z = z => (z - oz) * s, hit = (x0, z0, x1, z1) => x1 > ox && x0 < ox + span && z1 > oz && z0 < oz + span;
    // тропинки игроков
    if (S.paths.size) {
const D2 = W.DG, P = S.paths, seg = []; // соседние клетки соединяем плавной линией, а не лесенкой
      for (const k of P) {
        const q = k.indexOf(','), i = +k.slice(0, q), j = +k.slice(q + 1), x = (i + .5) * D2, z = (j + .5) * D2; if (!hit(x - 5, z - 5, x + 5, z + 5)) continue;
        const has = (a, b) => P.has((i + a) + ',' + (j + b)), e = has(1, 0), d = has(0, 1); seg.push([x, z, x, z + .01]);
        if (e) seg.push([x, z, x + D2, z]); if (d) seg.push([x, z, x, z + D2]);
        if (has(1, 1)) seg.push([x, z, x + D2, z + D2]); if (has(-1, 1)) seg.push([x, z, x - D2, z + D2]);
      }
      if (seg.length) { g.lineCap = 'round'; for (const [e, c] of [[.7, '#94744a'], [0, '#cba679']]) { if (e && s < 1) continue; g.strokeStyle = c; g.lineWidth = Math.max(1.4, (D2 * 1.05 + e) * s); g.beginPath(); for (const [a, b, c2, d] of seg) { g.moveTo(X(a), Z(b)); g.lineTo(X(c2), Z(d)); } g.stroke(); } }
    }
    const near = W.townsNear(ox + span / 2, oz + span / 2, span / 2 + 80).filter(t => hit(t.x - 80, t.z - 80, t.x + 80, t.z + 80));
    // площадь, поле и участок у начала мира
    if (hit(-9, -9, 9, 9)) { g.fillStyle = '#e8c79a'; g.beginPath(); g.arc(X(0), Z(0), 6.3 * s, 0, 6.3); g.fill(); }
    const F = W.F; if (hit(F.x - F.hl - 3, F.z - F.hw - 3, F.x + F.hl + 3, F.z + F.hw + 3)) {
      for (let q = 0, x = F.x - F.hl; x < F.x + F.hl - .01; x += 2.6, q++) { g.fillStyle = q & 1 ? '#7cc46a' : '#8bd178'; g.fillRect(X(x), Z(F.z - F.hw), Math.min(2.6, F.x + F.hl - x) * s + .5, F.hw * 2 * s); }
      g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1, .18 * s); g.strokeRect(X(F.x - F.hl), Z(F.z - F.hw), F.hl * 2 * s, F.hw * 2 * s);
      g.beginPath(); g.moveTo(X(F.x), Z(F.z - F.hw)); g.lineTo(X(F.x), Z(F.z + F.hw)); g.moveTo(X(F.x) + F.hw * .35 * s, Z(F.z)); g.arc(X(F.x), Z(F.z), F.hw * .35 * s, 0, 6.3); g.stroke();
    }
    const A = W.station, zn = A.zone; if (hit(zn.x0, zn.z0, zn.x1, zn.z1)) {
      g.fillStyle = '#b8b0c8'; g.fillRect(X(zn.x0), Z(zn.z0), (zn.x1 - zn.x0) * s, (zn.z1 - zn.z0) * s);
      g.fillStyle = 'rgba(20,10,40,.3)'; g.fillRect(X(A.x0 + .9), Z(A.z0 + .9), (A.x1 - A.x0) * s, (A.z1 - A.z0) * s);
      g.fillStyle = '#2f58b8'; g.fillRect(X(A.x0), Z(A.z0), (A.x1 - A.x0) * s, (A.z1 - A.z0) * s); if (s > 1) { g.fillStyle = '#4f7ae8'; g.fillRect(X(A.x0 + .4), Z(A.z0 + .4), (A.x1 - A.x0 - .8) * s, (A.z1 - A.z0 - .8) * s); }
    }
    towns(g, W, near, X, Z, s);
    yield;
    // лес, камни, кусты, шахты
    const mines = [];
    if (L >= 0) {
      const CH = W.CH, all = [], pad = 5;
      for (let cz = Math.floor((oz - pad) / CH); cz <= Math.floor((oz + span + pad) / CH); cz++) {
        for (let cx = Math.floor((ox - pad) / CH); cx <= Math.floor((ox + span + pad) / CH); cx++) {
          const c = W.chunk(cx, cz);
          for (const t of c.trees) if (hit(t.x - 4, t.z - 4, t.x + 4, t.z + 4) && !S.cleared.has(t.key)) all.push([t.z, 0, t, W.felled.has(t.key)]);
          for (const r of c.rocks) if (hit(r.x - 3, r.z - 3, r.x + 3, r.z + 3) && !W.felled.has(r.key)) all.push([r.z, 1, r]);
          if (L >= 1) for (const b of c.bushes) if (hit(b.x - 2, b.z - 2, b.x + 2, b.z + 2) && !W.felled.has(b.key)) all.push([b.z, 2, b]);
          for (const q of c.mines) if (hit(q.x, q.z, q.x, q.z)) mines.push([q.x, q.z]);
        }
        yield;
      }
      { g.fillStyle = 'rgba(20,10,40,.24)'; g.beginPath(); for (const [, ty, t, st2] of all) { if (st2) continue; const r = (ty ? (ty === 1 ? t.s * .9 : t.s * .6) : CROWN[t.k] * t.s) * s, x = X(t.x) + r * .35, z = Z(t.z) + r * .4; g.moveTo(x + r, z); g.arc(x, z, r, 0, 6.3); } g.fill(); }
      all.sort((p, q) => q[1] - p[1] || p[0] - q[0]);
      g.globalAlpha = L ? 1 : .6;
      for (const [, ty, t, st2] of all) {
        const x = X(t.x), z = Z(t.z), P = pals[t.b];
        if (ty === 1) { const r = Math.max(.9, t.s * .95 * s); g.fillStyle = hex(mul(P.rock, .75)); g.beginPath(); for (let i = 0; i < 7; i++) { const w = i * .9 + t.ry, R = r * (.85 + (i * 37 % 5) * .06); g.lineTo(x + Math.cos(w) * R, z + Math.sin(w) * R); } g.closePath(); g.fill(); if (r > 1.6) { g.fillStyle = hex(mul(P.rock, 1.15)); g.beginPath(); for (let i = 0; i < 5; i++) g.lineTo(x - r * .18 + Math.cos(i * 1.257 + t.ry) * r * .55, z - r * .18 + Math.sin(i * 1.257 + t.ry) * r * .55); g.closePath(); g.fill(); } }
        else if (ty === 2) { const r = Math.max(.8, t.s * .65 * s); g.fillStyle = hex(mul(P.leaf[0], .85)); g.beginPath(); g.arc(x, z, r, 0, 6.3); g.fill(); if (r > 2 && t.k) { g.fillStyle = ['', '#e8343a', '#5b6ae8', '#ff8fd0'][t.k] || '#ffd166'; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.6) * r * .5, z + Math.sin(i * 1.6) * r * .5, r * .18, 0, 6.3); g.fill(); } } }
        else if (st2) { if (s >= 1) { g.fillStyle = '#6a4a2e'; g.beginPath(); g.arc(x, z, .42 * s, 0, 6.3); g.fill(); g.fillStyle = '#d8b27a'; g.beginPath(); g.arc(x, z, .28 * s, 0, 6.3); g.fill(); } }
        else tree(g, t, x, z, s, P, pals[4]);
      }
      g.globalAlpha = 1;
    }
    return { mines, towns: near.filter(t => hit(t.x, t.z, t.x, t.z)).map(t => [t.id, t.x, t.z, t.name, t.en, t.big]) };
  }

  // правки мира от игры: ямы, срубленные деревья, тропинки, дома, лужи
  function apply(S, ops) {
    for (const [t, k, v] of ops) {
      if (t === 'dig') { const q = k.indexOf(','); S.W.setDig(+k.slice(0, q), +k.slice(q + 1), v); }
      else if (t === 'house') S.W.noHouse().add(k);
      else { const set = t === 'fell' ? S.W.felled : t === 'clear' ? S.cleared : t === 'path' ? S.paths : S.W.fluids; if (t === 'fluid') { if (v) set.set(k, v); else set.delete(k); } else if (v) set.add(k); else set.delete(k); }
    }
  }
  root.MapPaint = { T, paint, apply };

  if (typeof document === 'undefined' && root.importScripts) { // мы в отдельном потоке
    root.importScripts('/lands.js', '/shared.js');
    let S = null, ep = 0;
    root.onmessage = e => {
      const m = e.data;
      if (m.t === 'init') { ep = m.ep; S = { W: root.IslandWorld.makeWorld(m.seed), pals: m.pals, cleared: new Set(), paths: new Set() }; return; }
      if (!S || m.ep !== ep) return;
      if (m.t === 'ops') return apply(S, m.ops);
      const c = new OffscreenCanvas(T, T), it = paint(S, m.L, m.tx, m.tz, c); let r; do r = it.next(); while (!r.done);
      const bmp = c.transferToImageBitmap(); root.postMessage({ ep, id: m.id, bmp, ...r.value }, [bmp]);
    };
  }
})(typeof self !== 'undefined' ? self : this);
