// Journey of Worlds — деревья, камни, пни и всё, что с ними происходит: удары, падение, брёвна.
// Модель собирается прямо в массивы вершин и цветов участка: без сотен отдельных деталей и без новых геометрий.
(function (root) {
const PI2 = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rng = s => { s |= 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
// Облик дерева зависит только от него самого: стоячее, трясущееся и падающее выглядят одинаково
const seedOf = t => t.q ?? (Math.imul(Math.round(t.x * 64), 73856093) ^ Math.imul(Math.round(t.z * 64), 19349663) ^ Math.imul((t.i | 0) + 1, 83492791));

root.Trees = ({ THREE, PALS, rich: isRich, height, fx: fxEnv }) => {
  // ---------- холст: треугольники одной модели ----------
  let P = new Float32Array(9 * 3000), K = new Float32Array(9 * 3000), n = 0, R = Math.random, rich = true, lo = false, mute = false; // lo — вид издалека: та же форма из меньшего числа граней
  const rnd = (a, b) => a + R() * (b - a), one = a => a[Math.floor(R() * a.length)];
  const hexes = new Map(), tmpC = new THREE.Color();
  const hx = c => { let v = hexes.get(c); if (!v) { tmpC.set(c); hexes.set(c, v = [tmpC.r, tmpC.g, tmpC.b]); } return v; };
  const tone = (c, f) => [c[0] * f, c[1] * f, c[2] * f], mix = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
  function tri(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b) {
    if (mute) return;
    if (n + 9 > P.length) { const p = new Float32Array(P.length * 2), k = new Float32Array(P.length * 2); p.set(P); k.set(K); P = p; K = k; }
    P[n] = ax; P[n + 1] = ay; P[n + 2] = az; P[n + 3] = bx; P[n + 4] = by; P[n + 5] = bz; P[n + 6] = cx; P[n + 7] = cy; P[n + 8] = cz;
    for (let i = 0; i < 9; i += 3) { K[n + i] = r; K[n + i + 1] = g; K[n + i + 2] = b; }
    n += 9;
  }
  const T3 = (a, b, c, k) => tri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], k[0], k[1], k[2]);

  // ---------- заготовки комков: мятые шары с почти плоским низом ----------
  function lump(geo, seed, amp, flat, low, spike = 0) {
    const q = rng(seed), deg = new Map(), p = geo.index ? geo.toNonIndexed().attributes.position : geo.attributes.position, seen = new Map(), v = [];
    const keyOf = i => Math.round(p.getX(i) * 50) + ',' + Math.round(p.getY(i) * 50) + ',' + Math.round(p.getZ(i) * 50); for (let i = 0; i < p.count; i++) { const k = keyOf(i); deg.set(k, (deg.get(k) || 0) + 1); }
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = keyOf(i);
      let o = seen.get(key);
      if (!o) { const f = 1 + (q() - .5) * amp + (deg.get(key) < 6 ? spike : -spike * .45); let Y = y * f + (q() - .5) * amp * .4; if (Y < -low) Y = -low + (Y + low) * flat; seen.set(key, o = [x * f + (q() - .5) * amp * .5, Y, z * f + (q() - .5) * amp * .5]); }
      v.push(o);
    }
    const pos = new Float32Array(v.length * 3), ny = new Float32Array(v.length / 3), nz = new Float32Array(v.length / 3);
    v.forEach((o, i) => pos.set(o, i * 3));
    for (let i = 0; i < ny.length; i++) {
      const [a, b, c] = [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      const X = uy * wz - uz * wy, Y = uz * wx - ux * wz, Z = ux * wy - uy * wx, l = Math.hypot(X, Y, Z) || 1; ny[i] = Y / l; nz[i] = (q() - .5);
    }
    geo.dispose(); return { pos, ny, nz };
  }
  const L80 = [1, 2, 3, 4, 5, 6].map(i => lump(new THREE.IcosahedronGeometry(1, 1), i * 91, .24, .45, .55, .17));
  const L32 = [1, 2, 3, 4, 5].map(i => lump(new THREE.OctahedronGeometry(1, 1), i * 57, .26, .45, .55, .16));
  const L20 = [1, 2, 3].map(i => lump(new THREE.IcosahedronGeometry(1, 0), i * 33, .34, .5, .5));
  const L8 = [1, 2, 3].map(i => lump(new THREE.OctahedronGeometry(1.08, 0), i * 21, .3, .5, .55));
  const ROCK = [1, 2, 3, 4, 5].map(i => lump(new THREE.DodecahedronGeometry(1, 0), i * 71 + 3, .3, .9, .75));

  // цвет листвы: сверху тёплый и светлый, снизу прохладный и тёмный
  let c0 = 0, c1 = 1; // низ и верх кроны
  function blob(S, x, y, z, rx, ry, rz, base) {
    const a = R() * PI2, ca = Math.cos(a), sa = Math.sin(a), p = S.pos;
    for (let i = 0, f = 0; i < p.length; i += 9, f++) {
      const ax = p[i] * ca + p[i + 2] * sa, az = p[i + 2] * ca - p[i] * sa, bx = p[i + 3] * ca + p[i + 5] * sa, bz = p[i + 5] * ca - p[i + 3] * sa, cx = p[i + 6] * ca + p[i + 8] * sa, cz = p[i + 8] * ca - p[i + 6] * sa;
      const h = clamp((y + p[i + 1] * ry - c0) / (c1 - c0), 0, 1), u = clamp((S.ny[f] * .5 + .5) * .6 + h * .4 + S.nz[f] * .1, 0, 1), k = .84 + .4 * u, w = Math.max(0, u - .5) * .6, d = 1 - u;
      tri(x + ax * rx, y + p[i + 1] * ry, z + az * rz, x + bx * rx, y + p[i + 4] * ry, z + bz * rz, x + cx * rx, y + p[i + 7] * ry, z + cz * rz,
        Math.min(1, base[0] * k + (1 - base[0]) * w * .42), Math.min(1, base[1] * k + (1 - base[1]) * w * .3), Math.min(1, base[2] * k * (1 + d * .16)));
    }
  }
  const big = (x, y, z, r, h, c) => { const A = rich ? L80 : L32, s = one(A); blob(lo ? L20[A.indexOf(s) % 3] : s, x, y, z, r, h, r, c); };
  const mid = (x, y, z, r, h, c) => { const A = rich ? L32 : L20, s = one(A); blob(lo ? L8[A.indexOf(s) % 3] : s, x, y, z, r, h, r, c); };

  // ---------- стволы и ветви: трубка по точкам [x, y, z, r] ----------
  // o.flare — корни звездой у земли, o.lit — доля осветления кверху, o.tip — сходится в остриё, o.cols — цвет колец по очереди
  function tube(pts, sides, col, o = {}) {
    const m = pts.length, a0 = o.a ?? R() * PI2; let prev = null, shades = [];
    for (let i = 0; i < sides; i++) shades.push(.88 + R() * .24);
    if (lo && !mute) { if (pts[0][3] < .1) return [[], []]; if (sides > 4) sides = 4; if (pts.length > 4) return tube([pts[0], pts[pts.length >> 1], pts[pts.length - 1]], 3, col, { ...o, a: a0, rib: 0, flare: 0 }); }
    const d0 = pts[1], vert = Math.abs(d0[1] - pts[0][1]) > Math.hypot(d0[0] - pts[0][0], d0[2] - pts[0][2]), hl = Math.hypot(d0[0] - pts[0][0], d0[2] - pts[0][2]) || 1, ref = vert ? [0, 0, 1] : [(pts[0][2] - d0[2]) / hl, 0, (d0[0] - pts[0][0]) / hl]; let first = null; // опорная ось не совпадает с направлением ни в одном колене
    for (let j = 0; j < m; j++) {
      const q = pts[j], A = pts[Math.max(0, j - 1)], B = pts[Math.min(m - 1, j + 1)]; let dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      // v = d × ref, u = v × d: тройка (u, v, d) правая
      let vx = dy * ref[2] - dz * ref[1], vy = dz * ref[0] - dx * ref[2], vz = dx * ref[1] - dy * ref[0]; l = Math.hypot(vx, vy, vz) || 1; vx /= l; vy /= l; vz /= l;
      const ux = vy * dz - vz * dy, uy = vz * dx - vx * dz, uz = vx * dy - vy * dx, ring = [];
      const last = o.tip && j === m - 1, a1 = a0 + (o.twist || 0) * j;
      for (let i = 0; i < sides; i++) { const a = a1 + i / sides * PI2, r = last ? 0 : q[3] * (o.flare && j < 2 ? (i & 1 ? (j ? .96 : 1.12) : (j ? 1.18 : 2.1)) : o.rib ? (i & 1 ? .74 : 1.1) : 1), c = Math.cos(a) * r, s = Math.sin(a) * r;
        ring.push([q[0] + ux * c + vx * s, q[1] + uy * c + vy * s, q[2] + uz * c + vz * s]); }
      if (!j) first = ring;
      if (prev) { const u = (j - 1) / Math.max(1, m - 2), C = o.cols ? o.cols[(j - 1) % o.cols.length] : col;
        for (let i = 0; i < sides; i++) { const k = (i + 1) % sides, f = shades[i] * lerp(o.dark ?? .8, o.lit ?? 1.08, u) * (o.rib ? (i & 1 ? 1.1 : .92) : 1), c = tone(o.swirl ? o.swirl[i % o.swirl.length] : C, f);
          if (last) T3(prev[i], prev[k], ring[0], c); else { T3(prev[i], prev[k], ring[k], c); T3(prev[i], ring[k], ring[i], c); } } }
      prev = ring;
    }
    return [first, prev];
  }
  const limb = (a, b, r0, r1, col, bend = .2) => { // ветка с изломом: сначала в сторону, потом вверх
    if (lo && r0 < .15) { for (let i = rich ? 5 : 4; i--;) R(); return; }
    const mx = lerp(a[0], b[0], .55), mz = lerp(a[2], b[2], .55), my = lerp(a[1], b[1], .55 - bend);
    if (rich) tube([[a[0], a[1], a[2], r0], [mx, my, mz, (r0 + r1) * .5], [b[0], b[1], b[2], r1]], 4, col, { dark: .9 });
    else tube([[a[0], a[1], a[2], r0], [b[0], b[1], b[2], r1]], 3, col, { dark: .9 });
  };
  // ствол: корни, лёгкий изгиб; возвращает функцию «ось на высоте y»
  let axis = null;
  function trunk(h, r0, r1, col, bend = .25, o = {}) {
    const a = R() * PI2, w = R() * PI2, bx = Math.cos(a) * bend, bz = Math.sin(a) * bend, sx = Math.cos(w) * bend * .35, sz = Math.sin(w) * bend * .35;
    const at = y => { const u = clamp(y / h, 0, 1.2); return [bx * u * u + sx * Math.sin(u * 5), y, bz * u * u + sz * Math.sin(u * 5), lerp(r0, r1, Math.pow(u, .8))]; };
    const lv = rich ? [-.3, .42, h * .36, h * .68, h] : [-.3, h * .3, h], pts = lv.map(at); pts[0][3] = r0 * 1.06;
    tube(pts, rich ? o.sides || 6 : 5, col, { flare: 1, ...o }); axis = at; return at;
  }
  const quad = (a, b, c, d, k) => { T3(a, b, c, k); T3(a, c, d, k); };
  const gem = (x, y, z, r, h, c) => { // маленький восьмигранник: яблоко, орех, искра
    if (lo) return;
    const V = [[x + r, y, z], [x, y, z + r], [x - r, y, z], [x, y, z - r]], t = [x, y + h, z], b = [x, y - h, z], l = tone(c, 1.12), d = tone(c, .72);
    for (let i = 0; i < 4; i++) { const k = (i + 1) % 4; T3(V[k], V[i], t, i & 1 ? l : c); T3(V[i], V[k], b, d); }
  };
  const litter = (cols, m, r) => { mute = lo; if (rich) for (let i = 0; i < m; i++) { const a = R() * PI2, d = .5 + R() * r, x = Math.cos(a) * d, z = Math.sin(a) * d, b = R() * PI2, s = rnd(.08, .13), cx = Math.cos(b) * s, sx = Math.sin(b) * s, c = tone(hx(one(cols)), rnd(.85, 1.1)); // листик лежит домиком
    T3([x - cx, .14, z - sx], [x - sx * .6, .18, z + cx * .6], [x + cx, .14, z + sx], c); T3([x - cx, .14, z - sx], [x + cx, .14, z + sx], [x + sx * .6, .18, z - cx * .6], tone(c, .88)); } mute = false; };

  // ---------- метки: где кончается «земля» (подстилка), ствол и начинается листва ----------
  let mWood = 0, mLeaf = 0;
  const wood = () => { mWood = n; }, leaf = () => { mLeaf = n; };

  // крона: тёмное ядро, комки по кругу на двух уровнях, светлая макушка. lim — ветви к комкам
  function crown(at, cx, cy, cz, r, h, m, cols, C, fork, o = {}) {
    const L = [], a0 = R() * PI2; c0 = cy - h * .5; c1 = cy + h * .55;
    for (let i = 0; i < m; i++) { const a = a0 + i / m * PI2 + rnd(-.3, .3), d = r * rnd(.56, .72), up = (i & 1 ? .13 : -.16) * h + rnd(-.08, .08) * h, s = r * rnd(.46, .6); L.push([cx + Math.cos(a) * d, cy + up, cz + Math.sin(a) * d, s]); }
    if (fork) { const nb = o.nb ?? 3; for (let i = 0; i < Math.min(nb, m); i++) { const q = L[Math.floor(i * m / nb)], y = fork + rnd(-.15, .25), s = at(y); limb(s, [q[0], q[1] - q[3] * .25, q[2]], s[3] * .72, s[3] * .3, C); } }
    leaf();
    big(cx, cy, cz, r * .78, h * .46, tone(cols[0], .9));
    L.forEach((q, i) => { const c = tone(cols[(i + 1) % cols.length], rnd(.93, 1.07)); (i % 3 === 2 || !rich ? mid : big)(q[0], q[1], q[2], q[3], q[3] * rnd(.72, .9), c); });
    const tp = o.top ?? 2; for (let i = 0; i < tp; i++) { const a = a0 + i * 2.6, d = i ? r * .34 : r * .08; big(cx + Math.cos(a) * d, cy + h * (i ? .27 : .34), cz + Math.sin(a) * d, r * (i ? .42 : .56), h * (i ? .2 : .24), tone(cols[i % cols.length], 1.04)); }
  }
  const tuft = (at, x, y, z, r, h, c, C, fy) => { const s = at(fy); limb(s, [x, y - h * .3, z], s[3] * .6, s[3] * .22, C); return [x, y, z, r, h, c]; };
  const puffs = L => { leaf(); c0 = Math.min(...L.map(q => q[1] - q[4])); c1 = Math.max(...L.map(q => q[1] + q[4])); for (const q of L) (q[6] ? mid : big)(q[0], q[1], q[2], q[3], q[4], q[5]); };

  // ярус ели: зубчатая юбка с опущенными концами; sn — верх в снегу
  function skirt(x, y, z, r, h, m, c, sn, u) {
    const a0 = R() * PI2, top = [x, y + h, z], M = [], V = [], N = [], low = [x, y + h * .28, z], dark = tone(c, .5), W = [.96, .98, 1];
    for (let i = 0; i < m; i++) { const a = a0 + i / m * PI2, b = a + PI2 / m * .5, rr = r * rnd(.88, 1.12), v = r * rnd(.62, .72), q = r * rnd(.4, .56);
      M.push([x + Math.cos(a) * q, y + h * rnd(.4, .5), z + Math.sin(a) * q]); V.push([x + Math.cos(a) * rr, y - h * rnd(.02, .2), z + Math.sin(a) * rr]); N.push([x + Math.cos(b) * v, y + h * .14, z + Math.sin(b) * v]); }
    for (let i = 0; i < m; i++) { const k = (i + 1) % m, f = .86 + u * .26 + rnd(-.05, .05), a = tone(c, f), l = tone(c, f * 1.16), hi = sn ? tone(W, rnd(.94, 1)) : tone(c, f * .94);
      if (lo) { if (sn) R(); T3(V[k], V[i], top, sn ? mix(l, hi, .55) : a); T3(V[i], V[k], low, dark); continue; }
      T3(M[k], M[i], top, hi); T3(V[i], M[i], N[i], l); T3(M[i], M[k], N[i], sn && R() < .5 ? tone(W, .93) : a); T3(M[k], V[k], N[i], tone(l, .92));
      T3(V[i], N[i], low, dark); T3(N[i], V[k], low, dark); }
  }
  // гранёный кристалл: книзу уже, выше плечо и скошенная вершина
  function shard(x, z, lx, lz, r, h, m, c, y0 = -.3) {
    const a0 = R() * PI2, B = [], S = [], sh = h * rnd(.6, .74), k0 = tone(c, .72), T = [x + lx, h, z + lz];
    for (let i = 0; i < m; i++) { const a = a0 + i / m * PI2, X = Math.cos(a), Z = Math.sin(a), u = sh / h, y = sh + rnd(-.08, .08) * h; B.push([x + X * r * .72, y0, z + Z * r * .72]); S.push([x + lx * u + X * r, y, z + lz * u + Z * r]); }
    for (let i = 0; i < m; i++) { const k = (i + 1) % m, f = [.82, 1.06, .92, 1.14, .88, 1][i % 6], hi = mix(tone(c, f * 1.1), [1, 1, 1], .28);
      T3(B[k], B[i], S[i], tone(k0, f)); T3(B[k], S[i], S[k], tone(c, f)); T3(S[k], S[i], T, hi); }
  }
  const spike = (x, z, lx, lz, r, h, c) => { const a0 = R() * PI2, Q = [0, 1, 2].map(i => [x + Math.cos(a0 + i * 2.094) * r, -.3, z + Math.sin(a0 + i * 2.094) * r]), T = [x + lx, h, z + lz]; for (let i = 0; i < 3; i++) T3(Q[(i + 1) % 3], Q[i], T, tone(c, [.85, 1.05, 1.18][i])); };

  const GREEN = { 16: [0x4f9a3a, 0x63ad48, 0x3f8a30], 15: [0x8ad04a, 0xa4e45e, 0x74bc3c] };
  // кора, древесина на срезе, кольцо, цвет крошки от листвы
  const BARK = { 0: [0x8e5f46, 0xe2b57c], 1: [0x8a5a40, 0xdca86c], 2: [0x84543e, 0xd8a670], 3: [0x5fa86a, 0xcfe8a8], 4: [0xb07e4c, 0xe6cc98], 5: [0xffffff, 0xffb0d0], 6: [0x925a3e, 0xe0ac70], 7: [0xf2e8d4, 0xfffaf0], 8: [0x80583e, 0xd89a62], 9: [0xa8dcff, 0xffffff], 10: [0x40322f, 0xff7a3a], 11: [0x7e5458, 0xe0a890], 12: [0xb57bff, 0xffffff], 13: [0x76603f, 0xb89a68], 14: [0x9a6e42, 0xe8c080], 15: [0xf2eee6, 0xf0d8a8], 16: [0x8c6446, 0xe6bc80] };

  const RECIPE = {
    0: (t, p) => round(t, [p.leaf[0], p.leaf[1], p.leaf[0]].map(hx), hx(BARK[0][0]), p.snow ? 0 : 5),
    6: (t, p) => { litter(PALS[1].autumn, 14, 2.2); wood(); round(t, [one(PALS[1].autumn), one(PALS[1].autumn), one(PALS[1].autumn)].map(hx), hx(BARK[6][0]), 0); },
    2: (t, p) => { // высокое тёмное дерево: крона в три этажа
      const C = hx(BARK[2][0]), A = hx(p.leaf[2]), B = hx(p.leaf[1]), at = trunk(4.4, .31, .15, C, .3), L = [], sl = R() < .4, w = sl ? .82 : 1;
      const a0 = R() * PI2, lim = rich ? 3 : 2;
      for (let i = 0; i < lim; i++) { const a = a0 + i * PI2 / lim, d = 1.08 * w; L.push(tuft(at, Math.cos(a) * d, 3.8 + (i & 1) * .35, Math.sin(a) * d, 1.2 * w, .92, i & 1 ? A : tone(A, .94), C, 2.3 + i * .15)); }
      const c = at(5); if (rich) for (let i = 0; i < 3; i++) { const a = a0 + 1 + i * 2.1, d = .78 * w; L.push([c[0] + Math.cos(a) * d, 4.95 + (i & 1) * .3, c[2] + Math.sin(a) * d, .98 * w, .82, i & 1 ? B : A, i & 1]); }
      L.push([c[0], 4.6, c[2], 1.3 * w, 1.3, tone(B, .95)]); L.push([c[0] + rnd(-.15, .15), 6.0, c[2] + rnd(-.15, .15), 1.0 * w, 1.05, A]); if (rich) L.push([c[0] + rnd(-.2, .2), 6.85, c[2], .62 * w, .62, B, 1]);
      puffs(L); },
    1: (t, p) => { // ель: зубчатые ярусы, снег лежит прямо на гранях
      const v = R(), H = v < .35 ? 7.9 : v < .7 ? 7.1 : 6.5, w = v < .35 ? .86 : v < .7 ? 1 : 1.14, c = hx(p.leaf[1]), at = trunk(3.6, .27, .16, hx(BARK[1][0]), .1, { dark: .75 });
      const m = rich ? 6 : 4, y0 = 2.7, nb = rich ? 6 : 5; leaf();
      for (let i = 0; i < m; i++) { const u = i / (m - 1), y = lerp(y0, H - 1.25, Math.pow(u, .94)), h = lerp(1.75, 1.35, u) * (rich ? 1 : 1.25); skirt(rnd(-.08, .08) + at(3)[0] * u, y, rnd(-.08, .08) + at(3)[2] * u, lerp(1.72, .56, u) * w, h, u > .7 ? nb - 1 : nb, c, p.snow, u); } },
    3: () => { // сагуаро: рёбра, руки с локтями, цветы
      const c = hx(BARK[3][0]), h = rnd(3.5, 4.3), sd = rich ? 10 : 6, a0 = R() * PI2, O = { rib: 1, dark: .82, lit: 1.12 }; wood();
      axis = y => [0, y, 0, .36];
      tube([[0, -.3, 0, .3], [0, h * .35, 0, .38], [.03, h * .8, 0, .36], [.04, h * .96, 0, .24], [.04, h, 0, 0]], sd, c, { ...O, tip: 1 });
      const na = R() < .15 ? 0 : R() < .5 ? 2 : rich ? 3 : 1;
      for (let i = 0; i < na; i++) { const a = a0 + i * (PI2 / na) + rnd(-.4, .4), X = Math.cos(a), Z = Math.sin(a), y = rnd(1.5, 2.3), d = rnd(.85, 1.05), up = rnd(.9, 1.6);
        tube([[X * .25, y, Z * .25, .17], [X * d * .72, y + .02, Z * d * .72, .21], [X * d, y + .34, Z * d, .24], [X * d, y + up, Z * d, .21], [X * d, y + up + .2, Z * d, 0]].slice(rich ? 0 : 1), rich ? 6 : 4, c, { tip: 1, dark: .85, lit: 1.12 });
        if (rich && R() < .5) gem(X * d, y + up + .22, Z * d, .13, .09, hx(0xff5d8f)); }
      leaf(); if (R() < .6) { gem(.04, h + .04, 0, .2, .12, hx(0xff5d8f)); if (rich) gem(.04, h + .12, 0, .09, .08, hx(0xffd166)); } },
    4: () => { // пальма: кольчатый гнутый ствол, перистые листья
      const c = hx(BARK[4][0]), ln = rnd(.5, 1.5), a = R() * PI2, h = rnd(4.6, 5.4), at = y => { const u = y / h; return [Math.cos(a) * ln * u * u, y, Math.sin(a) * ln * u * u, lerp(.27, .15, u)]; };
      const m = rich ? 9 : 4, pts = []; for (let i = 0; i <= m; i++) { const q = at(i / m * h); if (rich) q[3] *= i & 1 ? .86 : 1.08; if (!i) { q[1] = -.3; q[3] = .4; } pts.push(q); }
      wood(); axis = at; tube(pts, 6, c, { cols: [c, tone(c, .84)], dark: .92 }); leaf();
      const [tx, , tz] = at(h), F = rich ? 11 : 8, G = [0x4f9a4a, 0x62ae52, 0x3f8a42].map(hx);
      for (let i = 0; i < F; i++) { const b = i / F * PI2 + rnd(-.18, .18), X = Math.cos(b), Z = Math.sin(b), up = i & 1 ? rnd(.35, .7) : rnd(-.05, .25), L = rnd(1.9, 2.4), g = tone(G[i % 3], rnd(.9, 1.1)), sg = rich ? 4 : 2, S = [];
        for (let j = 0; j <= sg; j++) { const u = j / sg, d = L * (1 - Math.pow(1 - u, 1.25)) * .98, y = h + .08 + up * Math.sin(u * 2.3) - u * u * (1.75 - up * .5), w = [.1, .34, .36, .25, 0][rich ? j : j * 2]; S.push([[tx + X * d, y + .1, tz + Z * d], [tx + X * d - Z * w - X * .16 * u, y - w * .5, tz + Z * d + X * w - Z * .16 * u], [tx + X * d + Z * w - X * .16 * u, y - w * .5, tz + Z * d - X * w - Z * .16 * u]]); }
        for (let j = 0; j < sg; j++) { const [s, l, r] = S[j], [S2, l2, r2] = S[j + 1], k = tone(g, .84 + j / sg * .34), d = tone(g, .55), e = j === sg - 1;
          T3(s, l, S2, tone(k, 1.08)); T3(s, S2, r, k); if (!e) { T3(l, l2, S2, tone(k, 1.08)); T3(r, S2, r2, k); quad(l, r, r2, l2, d); } else T3(l, r, S2, d); } }
      for (let i = 0; i < 3; i++) gem(tx + Math.cos(i * 2.1 + a) * .24, h - .2, tz + Math.sin(i * 2.1 + a) * .24, .17, .19, hx(0x7a4e2a)); },
    5: () => { // леденец: спираль из цветных долек; бывает трость и букет
      const W5 = hx(0xffffff), L = PALS[4].lolli, c = hx(one(L)), v = R(); wood(); axis = y => [0, y, 0, .13];
      const pop = (x, y, z, r, a, c, m) => { const X = Math.cos(a), Z = Math.sin(a), pt = (u, q, d) => [x + X * Math.cos(q) * r * u + Z * d, y + Math.sin(q) * r * u, z + Z * Math.cos(q) * r * u - X * d], rr = rich ? [[0, .2], [.38, .19], [.74, .16], [1, .09]] : [[0, .2], [.55, .18], [1, .09]];
        for (const sd of [1, -1]) for (let j = 0; j < rr.length - 1; j++) for (let i = 0; i < m; i++) { const q0 = (i + j * .8) / m * PI2, q1 = (i + 1 + j * .8) / m * PI2, w = .8 / m * PI2, k = tone(i & 1 ? W5 : c, .92 + .1 * Math.sin(q0 + 1)), A = pt(rr[j][0], q0, rr[j][1] * sd), B = pt(rr[j][0], q1, rr[j][1] * sd), D = pt(rr[j + 1][0], q0 + w, rr[j + 1][1] * sd), E = pt(rr[j + 1][0], q1 + w, rr[j + 1][1] * sd);
          if (sd < 0) { T3(A, D, E, k); if (j) T3(A, E, B, k); } else { T3(A, E, D, k); if (j) T3(A, B, E, k); } }
        for (let i = 0; i < m; i++) { const w = (rr.length - 1) * .8, q0 = (i + w) / m * PI2, q1 = (i + 1 + w) / m * PI2; quad(pt(1, q0, .09), pt(1, q1, .09), pt(1, q1, -.09), pt(1, q0, -.09), tone(i & 1 ? W5 : c, .86)); } };
      const m = rich ? 16 : 14, st = (pts, r, s) => tube(pts.map(q => [...q, r]), 6, W5, { swirl: [W5, W5, s], a: 0, twist: .55, dark: .95, lit: 1.02 });
      if (v < .22) { // карамельная трость
        const Q = [[0, -.3, 0]]; for (let i = 1; i <= 6; i++) Q.push([0, i * .62, 0]); const hk = rich ? 7 : 5; for (let i = 1; i <= hk; i++) { const a = i / hk * 3.5; Q.push([.75 - Math.cos(a) * .75, 3.72 + Math.sin(a) * .85, 0]); }
        tube(Q.map(q => [...q, .2]), 6, W5, { swirl: [c, c, W5], a: 0, twist: .8, dark: .96, lit: 1.03 }); leaf(); gem(1.5, 3.3, 0, .1, .1, c);
      } else if (v < .5) { // букет из трёх
        st([[0, -.3, 0], [0, 1, 0], [.03, 2, 0], [0, 3.6, 0]], .11, c); leaf(); pop(0, 4.5, 0, 1.12, 0, c, m); const a = R() * 6;
        for (const [s, y, h] of [[1, 1.5, 3.1], [-1, 1.9, 2.8]]) { const X = Math.cos(a) * s, Z = Math.sin(a) * s, k = hx(one(L)); st([[X * .05, y, Z * .05], [X * .85, h - .3, Z * .85], [X * 1.05, h + .1, Z * 1.05]], .07, k); pop(X * 1.08, h + .55, Z * 1.08, .58, a + 1.57, k, 12); }
      } else { st([[0, -.3, 0], [.02, .8, 0], [.05, 1.7, 0], [.03, 2.6, 0], [0, 3.5, 0]], .13, c); leaf(); pop(0, 4.55, 0, 1.38, 0, c, rich ? 20 : 16);
        if (rich) for (const s of [1, -1]) { const y = 3.12; T3([0, y, 0], [s * .6, y + .3, .06], [s * .55, y - .32, .06], tone(c, 1.05)); T3([0, y, 0], [s * .55, y - .32, .06], [s * .6, y + .3, .06], tone(c, .8)); } } },
    7: (t, p) => { // гигантский гриб: ножка-бочонок, юбочка, пластинки, пятна
      const S = hx(BARK[7][0]), v = R(), c = hx(p.leaf[Math.floor(R() * 3)]), H = v < .33 ? 3.5 : 3.1, bx = rnd(-.3, .3), bz = rnd(-.3, .3), m = rich ? 11 : 9; wood();
      axis = y => [bx * y / H, y, bz * y / H, .34];
      tube([[0, -.3, 0, .46], [bx * .1, .5, bz * .1, .42], [bx * .4, H * .5, bz * .4, .27], [bx, H, bz, .25]], rich ? 8 : 6, S, { dark: .84, lit: 1 });
      if (rich) { const y = H * .74, Q = [], I = axis(y); for (let i = 0; i < 9; i++) { const a = i / 9 * PI2, r = i & 1 ? .56 : .48; Q.push([I[0] + Math.cos(a) * r, y - (i & 1 ? .24 : .16), I[2] + Math.sin(a) * r]); } for (let i = 0; i < 9; i++) { const k = (i + 1) % 9; T3(Q[k], Q[i], [I[0], y + .1, I[2]], tone(S, .96)); T3(Q[i], Q[k], [I[0], y - .04, I[2]], tone(S, .7)); } }
      leaf();
      // профиль шляпки: [радиус, высота]
      const cap = (x, y, z, k, m, pr, col, sp) => { const rows = pr.map(([r, h]) => { const Q = []; for (let i = 0; i < m; i++) { const a = i / m * PI2, w = r * k * (1 + Math.sin(i * 2.4 + bx * 9) * .04); Q.push([x + Math.cos(a) * w, y + h * k + (r > 1 ? Math.sin(i * 1.9) * .06 * k : 0), z + Math.sin(a) * w]); } return Q; });
        const J = rows.length; for (let j = 0; j < J - 1; j++) for (let i = 0; i < m; i++) { const q = (i + 1) % m, f = .82 + j / (J - 1) * .34 + ((i * 7 + j * 3) % 5 - 2) * .018, e = tone(col, f); if (pr[j + 1][0] < .01) T3(rows[j][q], rows[j][i], rows[j + 1][0], tone(e, 1.05)); else quad(rows[j][q], rows[j][i], rows[j + 1][i], rows[j + 1][q], e); }
        const u = [x, y + .16 * k, z], g0 = hx(0xf6e4cc); for (let i = 0; i < m; i++) T3(rows[0][i], rows[0][(i + 1) % m], u, tone(g0, i & 1 ? .74 : .88));
        for (let s = 0; s < sp; s++) { const j = 1 + s % (J - 2), i = (s * 5 + j * 2) % m, q = (i + 1) % m, a = rows[j][i], b = rows[j][q], d = rows[j + 1][q], e = rows[j + 1][i], cx = (a[0] + b[0] + d[0] + e[0]) / 4, cy = (a[1] + b[1] + d[1] + e[1]) / 4, cz = (a[2] + b[2] + d[2] + e[2]) / 4; // пятно лежит на грани
          let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2], nx = vy * uz - vz * uy, ny = vz * ux - vx * uz, nz = vx * uy - vy * ux; const l = Math.hypot(nx, ny, nz) || 1, lu = Math.hypot(ux, uy, uz) || 1; nx /= l; ny /= l; nz /= l; ux /= lu; uy /= lu; uz /= lu;
          if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; } const wx = ny * uz - nz * uy, wy = nz * ux - nx * uz, wz = nx * uy - ny * ux, rr = k * [.24, .17, .2][s % 3], O = []; for (let w = 0; w < 6; w++) { const A = w / 6 * PI2, C = Math.cos(A) * rr, D = Math.sin(A) * rr; O.push([cx + ux * C + wx * D + nx * .015, cy + uy * C + wy * D + ny * .015, cz + uz * C + wz * D + nz * .015]); }
          const mm = [cx + nx * .09 * k, cy + ny * .09 * k, cz + nz * .09 * k]; for (let w = 0; w < 6; w++) T3(O[w], O[(w + 1) % 6], mm, hx(0xfffaf0)); } };
      const dome = [[1.5, -.28], [1.56, .1], [1.24, .82], [.66, 1.3], [0, 1.46]], hat = [[1.42, -.36], [1.24, .14], [.74, .96], [.34, 1.66], [0, 2.2]], flat = [[1.8, -.12], [1.86, .16], [1.25, .6], [.6, .82], [0, .9]];
      cap(bx, H, bz, 1, m, v < .33 ? hat : v < .75 ? dome : flat, c, rich ? 9 : 6);
      if (rich) { const a = R() * PI2, x = Math.cos(a) * .72, z = Math.sin(a) * .72; tube([[x * .7, -.2, z * .7, .12], [x, .55, z, .09]], 5, S); cap(x, .55, z, .26, 7, dome, c, 0); } },
    8: (t, p) => { // великан джунглей: корни-доски, ярусы, лианы
      const C = hx(BARK[8][0]), A = hx(p.leaf[0]), B = hx(p.leaf[1]), D = hx(p.leaf[2] ?? p.leaf[0]), H = 7.2, at = trunk(H, .36, .2, C, .5), a0 = R() * PI2, L = [];
      const nf = rich ? 5 : 3; for (let i = 0; i < nf; i++) { const a = a0 + i / nf * PI2, X = Math.cos(a), Z = Math.sin(a), d = rnd(.8, 1.05), h = rnd(1.2, 1.9), o = [X * d, -.3, Z * d], tp = [X * .24, h, Z * .24], l = [X * .2 - Z * .16, -.3, Z * .2 + X * .16], r = [X * .2 + Z * .16, -.3, Z * .2 - X * .16]; T3(l, tp, o, tone(C, .82)); T3(o, tp, r, tone(C, .95)); }
      const low = rich ? 3 : 1; for (let i = 0; i < low; i++) { const a = a0 + i * 2.3, d = rnd(1.25, 1.6), y = 4.6 + i * .75; L.push(tuft(at, Math.cos(a) * d, y, Math.sin(a) * d, rnd(.75, .95), .52, i & 1 ? D : B, C, y - 1.1)); }
      const c = at(H), m = rich ? 5 : 3; for (let i = 0; i < m; i++) { const a = a0 + .7 + i / m * PI2, d = 1.35, y = 7.3 + (i & 1) * .45; const q = [c[0] + Math.cos(a) * d, y, c[2] + Math.sin(a) * d, rnd(.95, 1.15), .72, i % 3 ? A : D, i % 2]; if (i % 2 === 0) { const s = at(H * .8); limb(s, [q[0], y - .2, q[2]], .14, .07, C); } L.push(q); }
      L.push([c[0], 7.75, c[2], 1.5, 1.0, B]); L.push([c[0] + .2, 8.75, c[2], .95, .75, D]);
      const nv = rich ? 7 : 3, G = hx(0x4a9a34); puffs(L);
      for (let i = 0; i < nv; i++) { const a = a0 + i * 2.4, d = rnd(.9, 1.75), x = c[0] + Math.cos(a) * d, z = c[2] + Math.sin(a) * d, y0 = 7.1, y1 = rnd(2.7, 5), sw = rnd(-.25, .25); // лиана с листиками
        tube([[x, y0, z, .045], [x + sw, (y0 + y1) / 2, z + sw, .04], [x + sw * .4, y1, z, .05]], 3, G, { tip: rich ? 0 : 1 });
        if (rich) for (let j = 0; j < 3; j++) { const u = (j + .6) / 3.2, y = lerp(y0, y1, u), q = x + sw * Math.sin(u * 3), b = R() * PI2, X = Math.cos(b) * .24, Z = Math.sin(b) * .24; T3([q, y + .08, z], [q + X - Z * .5, y - .12, z + Z + X * .5], [q + X + Z * .5, y - .12, z + Z - X * .5], D); T3([q, y + .08, z], [q + X + Z * .5, y - .12, z + Z - X * .5], [q + X - Z * .5, y - .12, z + Z + X * .5], tone(D, .9)); } } },
    9: () => { // ледяной шип
      const I = [0x9ad8ff, 0xc8ecff, 0xb0e2ff].map(hx), h = rnd(3.8, 4.8), a = R() * PI2; wood(); leaf(); axis = y => [0, y, 0, .34];
      shard(0, 0, rnd(-.35, .35), rnd(-.35, .35), .46, h, rich ? 7 : 6, I[0]);
      const m = rich ? 5 : 3; for (let i = 0; i < m; i++) { const b = a + i / m * PI2, X = Math.cos(b), Z = Math.sin(b), q = h * rnd(.32, .66); shard(X * .38, Z * .38, X * q * .3, Z * q * .3, rnd(.2, .3), q, rich ? 5 : 4, I[(i + 1) % 3]); }
      if (rich) for (let i = 0; i < 4; i++) { const b = a + 1 + i * 1.7, X = Math.cos(b), Z = Math.sin(b); spike(X * .8, Z * .8, X * .2, Z * .2, .13, rnd(.4, .9), I[1]); } },
    12: (t, p) => { // кристальный шпиль
      const h = rnd(3.9, 5), a = R() * PI2, c = i => hx(p.leaf[(i + (a * 3 | 0)) % 3]); wood(); leaf(); axis = y => [0, y, 0, .34];
      shard(0, 0, rnd(-.4, .4), rnd(-.4, .4), .44, h, rich ? 6 : 5, c(0));
      if (rich) { for (let i = 0; i < 2; i++) { const b = a + i * 2.6, X = Math.cos(b), Z = Math.sin(b), q = h * (i ? .48 : .68); shard(X * .4, Z * .4, X * q * .3, Z * q * .3, .29, q, 5, c(i + 1)); } for (let i = 0; i < 5; i++) { const b = a + 1.2 + i * 1.35, X = Math.cos(b), Z = Math.sin(b); spike(X * .62, Z * .62, X * .35, Z * .35, .15, rnd(.6, 1.5), c(i)); } }
      else { const X = Math.cos(a), Z = Math.sin(a), q = h * .6; shard(X * .4, Z * .4, X * q * .3, Z * q * .3, .28, q, 4, c(1)); spike(-X * .5, -Z * .5, -X * .4, -Z * .4, .18, 1.4, c(2)); } },
    10: () => { // обугленное дерево: корявые сучья, тлеющие трещины
      const C = hx(BARK[10][0]), at = trunk(3.4, .32, .13, C, .5, { dark: .7, lit: 1.25 }), a0 = R() * PI2, m = rich ? 4 : 3;
      for (let i = 0; i < m; i++) { const a = a0 + i * 2.2, y = 1.7 + i * .5, s = at(y), L = rnd(.9, 1.3), X = Math.cos(a), Z = Math.sin(a), e = [s[0] + X * L, y + rnd(.5, .9), s[2] + Z * L, .07];
        tube([s.slice(0, 3).concat(s[3] * .6), e, [e[0] + X * .25, e[1] + rnd(.6, 1), e[2] + Z * .25, 0]].slice(0, 3), rich ? 4 : 3, C, { tip: 1, lit: 1.3 });
        if (rich) tube([[lerp(s[0], e[0], .7), lerp(s[1], e[1], .7), lerp(s[2], e[2], .7), .05], [e[0] + Z * .5, e[1] + .5, e[2] - X * .5, 0]], 3, C, { tip: 1 }); }
      const s = at(3.4), b = R() * PI2; tube([[s[0], 3.3, s[2], .13], [s[0] + Math.cos(b) * .3, 4.2, s[2] + Math.sin(b) * .3, .08], [s[0] + Math.cos(b + 1) * .4, 5, s[2] + Math.sin(b + 1) * .4, 0]], 4, C, { tip: 1, lit: 1.3 });
      leaf(); const E1 = hx(0xff7a2a), E2 = hx(0xffc23a); if (rich) for (let i = 0; i < 4; i++) { const y = .6 + i * .55, a = a0 + i * 1.9, q = at(y), r = q[3] * 1.12, w = .22, A = [q[0] + Math.cos(a - w) * r, y, q[2] + Math.sin(a - w) * r], B = [q[0] + Math.cos(a + w) * r, y + .1, q[2] + Math.sin(a + w) * r], T = at(y + .5), D = at(y - .4), rt = T[3] * 1.1, rd = D[3] * 1.12; T3(B, A, [T[0] + Math.cos(a) * rt, y + .5, T[2] + Math.sin(a) * rt], E1); T3(A, B, [D[0] + Math.cos(a) * rd, y - .4, D[2] + Math.sin(a) * rd], E2); } },
    11: (t, p) => { // сакура: витой ствол, раскидистые ветви, облака лепестков
      litter([0xffb0d0, 0xffd0e4, 0xff8fc0], 16, 2.4); wood();
      const C = hx(BARK[11][0]), at = trunk(4.1, .32, .13, C, .75), F = p.leaf.map(hx), a0 = R() * PI2, m = rich ? 5 : 4, L = [], c = at(4.1);
      for (let i = 0; i < m; i++) { const a = a0 + i / m * PI2 + rnd(-.25, .25), d = rnd(1.35, 1.75), y = 3.5 + (i & 1) * .55 + rnd(-.1, .15), X = c[0] + Math.cos(a) * d, Z = c[2] + Math.sin(a) * d; L.push(tuft(at, X, y, Z, rnd(.85, 1.05), rnd(.5, .62), F[i % 3], C, 1.9 + (i % 3) * .3));
        if (rich) { L.push([X + Math.cos(a) * .5, y - .3, Z + Math.sin(a) * .5, .5, .34, F[2], 1]); L.push([X - Math.sin(a) * .7, y + .22, Z + Math.cos(a) * .7, .6, .42, F[(i + 1) % 3], i & 1]); } }
      L.push([c[0], 4.35, c[2], 1.35, .85, tone(F[1], .96)]); L.push([c[0] + rnd(-.3, .3), 5.15, c[2] + rnd(-.3, .3), .95, .62, F[0]]); if (rich) { L.push([c[0] + .5, 4.95, c[2] - .5, .7, .5, F[2]]); L.push([c[0] - .6, 4.85, c[2] + .4, .72, .5, F[2]]); L.push([c[0], 5.65, c[2], .5, .36, F[2], 1]); }
      puffs(L); },
    13: (t, p) => { // болотная ива: купол и занавес плакучих прядей
      const C = hx(BARK[13][0]), at = trunk(4.3, .42, .17, C, .55), A = tone(hx(p.leaf[0]), 1.2), B = tone(hx(p.leaf[1]), 1.2), D = tone(hx(p.leaf[2] ?? p.leaf[1]), 1.25), c = at(4.3);
      crown(at, c[0], 4.75, c[2], 1.75, 2.2, rich ? 5 : 2, [A, B, D], C, 2.2, { top: rich ? 2 : 1, nb: rich ? 4 : 2 });
      const m = rich ? 18 : 9, a0 = R() * PI2; for (let i = 0; i < m; i++) { const a = a0 + i / m * PI2 + rnd(-.1, .1), d = rnd(1.35, 1.75), X = c[0] + Math.cos(a) * d, Z = c[2] + Math.sin(a) * d, y0 = rnd(4.3, 4.8), y1 = rnd(2.15, 2.9), o = rnd(.12, .3), k = mix(B, D, R()), w = rnd(.17, .25); // прядь
        tube([[X - Math.cos(a) * .3, y0, Z - Math.sin(a) * .3, w * .6], [X + Math.cos(a) * o, lerp(y0, y1, .45), Z + Math.sin(a) * o, w], [X + Math.cos(a) * o * .6, y1, Z + Math.sin(a) * o * .6, 0]], rich ? 4 : 3, k, { tip: 1, dark: .82, lit: 1.22 }); } },
    14: (t, p) => { // акация: раскинутые сучья, плоский зонтик
      const C = hx(BARK[14][0]), at = trunk(2.1, .29, .2, C, .3), F = p.leaf.map(hx), a0 = R() * PI2, m = R() < .5 ? 3 : 2, s = at(2), L = [];
      for (let i = 0; i < 3; i++) { const a = a0 + i * PI2 / 3, d = i < m ? 1.15 : .5, y = 4.8 + i * .24, q = [s[0] + Math.cos(a) * d, y, s[2] + Math.sin(a) * d]; if (i < m) limb([s[0], 1.95, s[2]], [q[0], y - .12, q[2]], .18, .08, C, .1); L.push([...q, i < m ? rnd(1.45, 1.7) : 1.35, .52, F[i % 3]]); }
      leaf(); c0 = 4.3; c1 = 5.6; for (const q of L) big(...q); },
    15: () => { // берёза: белый ствол насквозь, лёгкие комки по спирали, висячие серёжки
      litter([0xd8d040, 0x9ae05a], 6, 1.6); wood();
      const C = hx(BARK[15][0]), at = trunk(6.3, .23, .05, C, .45, { dark: .84, lit: 1 }), F = GREEN[15].map(hx), a0 = R() * PI2, m = rich ? 7 : 4, L = [], K0 = hx(0x33302e);
      if (rich) for (let i = 0; i < 9; i++) { const y = .5 + i * .33, a = R() * PI2, q = at(y), r = q[3] * 1.04 + .012, w = rnd(.45, .8), h = rnd(.03, .06), e = (b, Y) => [q[0] + Math.cos(b) * r, Y, q[2] + Math.sin(b) * r]; T3(e(a + w, y), e(a - w, y + h * .4), e(a, y + h), K0); T3(e(a - w, y + h * .4), e(a + w, y), e(a, y - h), K0); }
      for (let i = 0; i < m; i++) { const u = i / (m - 1), a = a0 + i * 2.4, d = lerp(1.05, .35, u), y = lerp(3.35, 6.3, u), q = at(y), r = lerp(.92, .55, u) * (rich ? 1 : 1.12); L.push(tuft(at, q[0] + Math.cos(a) * d, y, q[2] + Math.sin(a) * d, r, r * .88, F[i % 3], tone(C, .8), y - .75));
        if (rich && i < 5) L.push([q[0] + Math.cos(a + .5) * (d + .45), y - .42, q[2] + Math.sin(a + .5) * (d + .45), .42, .5, F[(i + 1) % 3], 1]); }
      const tp = at(6.3); L.push([at(4.8)[0], 4.75, at(4.8)[2], .85, 1.25, tone(F[2], .95)]); L.push([tp[0], 6.95, tp[2], .48, .62, F[1], 1]); puffs(L); },
    16: (t, p) => { // яблоня: приземистая, раскидистая, вся в яблоках
      const C = hx(BARK[16][0]), F = GREEN[16].map(hx); if (rich) for (let i = 0; i < 3; i++) { const a = R() * PI2, d = rnd(.9, 1.8); gem(Math.cos(a) * d, .19, Math.sin(a) * d, .09, .09, hx(0xe8343a)); } wood();
      const at = trunk(3.5, .34, .15, C, .6), c = at(3.5); crown(at, c[0], 4.1, c[2], 2.0, 2.5, rich ? 8 : 5, F, C, 1.7, { nb: rich ? 5 : 3, top: rich ? 3 : 2 });
      fruit(c, rich ? 14 : 9, () => R() < .2 ? 0xffd166 : 0xe8343a); }
  };
  // яблоки висят на наружных гранях листвы: из нескольких случайных граней берём самую внешнюю
  function fruit(c, m, col) {
    if (lo) return;
    const f0 = mLeaf / 9, f1 = n / 9, L = [];
    for (let i = 0; i < m; i++) { let b = null, bd = 0; for (let j = 0; j < 7; j++) { const f = Math.floor(rnd(f0, f1)) * 9, x = (P[f] + P[f + 3] + P[f + 6]) / 3, y = (P[f + 1] + P[f + 4] + P[f + 7]) / 3, z = (P[f + 2] + P[f + 5] + P[f + 8]) / 3, d = Math.hypot(x - c[0], z - c[2]) - Math.abs(y - c0 - (c1 - c0) * .4) * .3; if (d > bd && !L.some(q => Math.hypot(q[0] - x, q[1] - y, q[2] - z) < .45)) { bd = d; b = [x, y, z]; } } if (b) L.push(b); }
    for (const [x, y, z] of L) { const d = Math.hypot(x - c[0], z - c[2]) || 1; gem(x + (x - c[0]) / d * .05, y - .05, z + (z - c[2]) / d * .05, .13, .13, hx(col())); }
  }
  // круглая крона: развесистая, высокая или из отдельных облачков
  function round(t, F, C, apples) {
    const v = R(); if (!mWood) wood();
    if (v < .4) { const at = trunk(3.9, .31, .14, C, .5), c = at(3.9); crown(at, c[0], 4.35, c[2], 2.05, 3, rich ? 7 : 3, F, C, 2, { nb: rich ? 3 : 2, top: rich ? 2 : 1 }); if (apples) fruit(c, apples, () => 0xe8343a); }
    else if (v < .7) { const at = trunk(4.2, .29, .13, C, .45), c = at(4.2); crown(at, c[0], 4.6, c[2], 1.65, 3.1, rich ? 6 : 2, F, C, 2.3, { nb: 2, top: 1 }); big(c[0] + rnd(-.2, .2), 5.95, c[2] + rnd(-.2, .2), 1.15, .95, tone(F[0], 1.04)); if (rich) mid(c[0], 6.7, c[2], .5, .42, F[1]); if (apples) fruit(c, apples, () => 0xe8343a); }
    else { const at = trunk(4.4, .3, .13, C, .7), a0 = R() * PI2, L = [], m = rich ? 5 : 3; // облачка на ветках
      for (let i = 0; i < m; i++) { const u = i / (m - 1), a = a0 + i * 2.2, d = lerp(1.45, .85, u), y = lerp(3.3, 5.1, u), q = at(y); L.push(tuft(at, q[0] + Math.cos(a) * d, y, q[2] + Math.sin(a) * d, lerp(1.08, .82, u), lerp(.78, .62, u), F[i % 3], C, y - 1.15)); if (rich) L.push([q[0] + Math.cos(a + .6) * (d + .3), y + .32, q[2] + Math.sin(a + .6) * (d + .3), .55, .42, F[(i + 1) % 3], 1]); }
      const c = at(4.6); L.push([c[0], 5.35, c[2], 1.1, .9, F[0]]); if (rich) L.push([c[0] + .3, 6.15, c[2], .66, .52, F[1]]); puffs(L); if (apples) fruit(c, apples, () => 0xe8343a); }
  }

  // ---------- сборка ----------
  const cap0 = { s: 1, ca: 1, sa: 0, sx: 1, sy: 1 };
  function make(t) { // собирает дерево в холст; возвращает масштаб и поворот
    n = mWood = mLeaf = 0; axis = null; rich = isRich(); R = rng(seedOf(t));
    const sy = rnd(.96, 1.14), sx = rnd(.95, 1.07), a = R() * PI2; (RECIPE[t.k] || RECIPE[0])(t, PALS[t.b] || PALS[0]);
    cap0.s = t.s || 1; cap0.ca = Math.cos(a); cap0.sa = Math.sin(a); cap0.sx = sx; cap0.sy = sy; return cap0;
  }
  function put(pos, col, from, to, m, x, y, z) {
    const X = m.s * m.sx, Y = m.s * m.sy; for (let i = from; i < to; i += 3) { const a = P[i] * X, b = P[i + 2] * X; pos.push(x + a * m.ca + b * m.sa, y + P[i + 1] * Y, z + b * m.ca - a * m.sa); col.push(K[i], K[i + 1], K[i + 2]); }
  }
  const into = (t, pos, col, far) => {
    lo = !!far; const m = make(t), at = pos.length; lo = false; put(pos, col, 0, n, m, t.x, t.y - .1, t.z);
    if (mWood && height && t.q === undefined) { // опавшее лежит по склону, а не висит; в воду не падает
      const kx = (height(t.x + 1.6, t.z) - height(t.x - 1.6, t.z)) / 3.2, kz = (height(t.x, t.z + 1.6) - height(t.x, t.z - 1.6)) / 3.2;
      for (let i = at; i < at + mWood; i += 9) { let low = 9; for (let j = i; j < i + 9; j += 3) { pos[j + 1] += (pos[j] - t.x) * kx + (pos[j + 2] - t.z) * kz; low = Math.min(low, pos[j + 1]); } if (low < .12) for (let j = i; j < i + 9; j++) pos[j] = j % 3 === 1 ? t.y - .3 : pos[i + j % 3]; }
    }
  };
  // точка на оси ствола (y — высота в мире над основанием): [x, y, z, r] относительно дерева
  const CUT = .42; // высота пня при s = 1
  const onAxis = (m, y) => { const q = axis ? axis(y / m.s / m.sy) : [0, 0, 0, .3], X = m.s * m.sx, a = q[0] * X, b = q[2] * X; return [a * m.ca + b * m.sa, y, b * m.ca - a * m.sa, q[3] * X]; };

  // ---------- пень: корни, кора, кольца на срезе, щепа, росток ----------
  function rings(ring, c, wd, bark, up) { // срез: кора по краю, светлое дерево, тёмное кольцо, сердцевина
    const at = u => ring.map(q => [lerp(c[0], q[0], u), lerp(c[1], q[1], u), lerp(c[2], q[2], u)]), S = ring.length, L = rich ? [[1, bark], [.86, wd], [.58, tone(wd, .78)], [.46, tone(wd, 1.04)]] : [[1, bark], [.82, wd]];
    for (let j = 0; j < L.length; j++) { const A = at(L[j][0]), B = j < L.length - 1 ? at(L[j + 1][0]) : null; for (let i = 0; i < S; i++) { const k = (i + 1) % S, a = up ? A[i] : A[k], b = up ? A[k] : A[i]; if (B) { const d = up ? B[i] : B[k], e = up ? B[k] : B[i]; quad(a, b, e, d, L[j][1]); } else T3(a, b, c, L[j][1]); } }
  }
  function stump(t, pos, col) {
    const m = make(t), b = BARK[t.k] || BARK[0], C = hx(b[0]), D = hx(b[1]), yc = CUT / m.sy, q = axis ? axis(yc) : [0, yc, 0, .34], r0 = q[3]; n = 0;
    if (t.k === 9 || t.k === 12) { const c = i => hx(t.k === 9 ? [0x9ad8ff, 0xc8ecff][i % 2] : PALS[t.b].leaf[i % 3]); for (let i = 0; i < (rich ? 5 : 3); i++) { const a = i * 2.1 + .4; shard(Math.cos(a) * .26, Math.sin(a) * .26, Math.cos(a) * .14, Math.sin(a) * .14, .19, rnd(.35, .75), 4, c(i)); } return put(pos, col, 0, n, m, t.x, t.y - .1, t.z); }
    const S = rich ? 7 : 5, [, top] = tube([[0, -.3, 0, r0 * 1.12], [q[0] * .4, .16, q[2] * .4, r0 * 1.06], [q[0], yc, q[2], r0]], S, C, { flare: 1, dark: .82, lit: 1.05 });
    rings(top, [q[0], yc - .015, q[2]], D, tone(C, .8), true);
    if (rich && t.k !== 3 && t.k !== 7) { // щепа там, где дерево надломилось
      for (let i = 0; i < 3; i++) { const p = top[i], k = top[i + 1], c = [lerp(p[0], q[0], .3), yc, lerp(p[2], q[2], .3)], h = [(p[0] + k[0]) / 2, yc + rnd(.1, .24), (p[2] + k[2]) / 2]; T3(p, h, k, tone(C, .95)); T3(p, c, h, tone(D, 1.02)); T3(c, k, h, tone(D, .88)); }
      if (R() < .6) { const g = hx(PALS[t.b]?.snow ? 0x7ab89a : 0x7ed05a), a = R() * PI2, X = Math.cos(a), Z = Math.sin(a), x = q[0] + X * r0 * 1.25, z = q[2] + Z * r0 * 1.25; // росток у корня
        for (const s of [1, -1]) { const e = [x - Z * .17 * s, .4, z + X * .17 * s], w = [x - Z * .08 * s + X * .06, .28, z + X * .08 * s + Z * .06], v = [x - Z * .08 * s - X * .06, .3, z + X * .08 * s - Z * .06], o = [x, .2, z]; T3(o, s > 0 ? w : v, e, g); T3(o, e, s > 0 ? v : w, tone(g, 1.1)); T3(o, s > 0 ? v : w, e, tone(g, .8)); }
        T3([x - .02, .02, z], [x + .02, .02, z], [x, .22, z], tone(g, .7)); }
      for (let i = 0; i < 4; i++) { const a = i * 1.7 + R(), d = rnd(.5, .85), x = Math.cos(a) * d, z = Math.sin(a) * d, b = R() * PI2, X = Math.cos(b) * .12, Z = Math.sin(b) * .12; T3([x - X, .13, z - Z], [x - Z * .5, .17, z + X * .5], [x + X, .14, z + Z], tone(D, rnd(.85, 1.05))); T3([x - X, .13, z - Z], [x + X, .14, z + Z], [x + Z * .4, .14, z - X * .4], tone(D, .8)); }
    }
    put(pos, col, 0, n, m, t.x, t.y - .1, t.z);
  }

  // ---------- камни: гранёные, сверху светлее, в зелёных краях — мох, в снежных — снег ----------
  const MOSS = { 0: 0x7fb85a, 5: 0x4f9a3a, 9: 0x84c06a, 11: 0x5a7a34, 14: 0x9ab060 };
  function stone(T, x, y, z, sx, sy, sz, ry, c, moss, snow) {
    const p = T.pos, ca = Math.cos(ry), sa = Math.sin(ry);
    for (let i = 0, f = 0; i < p.length; i += 9, f++) {
      const v = [0, 3, 6].map(j => { const a = p[i + j] * sx, b = p[i + j + 2] * sz; return [x + a * ca + b * sa, y + p[i + j + 1] * sy, z + b * ca - a * sa]; }), u = T.ny[f], h = (p[i + 1] + p[i + 4] + p[i + 7]) / 3;
      const top = u > .55 && T.nz[f] > (snow ? -.5 : -.05), k = top && snow ? [.95, .97, 1] : top && moss ? mix(c, moss, .75) : c;
      T3(v[0], v[1], v[2], tone(k, .84 + u * .14 + clamp(h, -1, 1) * .1 + T.nz[f] * .1));
    }
  }
  const flush = (pos, col) => { for (let i = 0; i < n; i++) { pos.push(P[i]); col.push(K[i]); } };
  const rockSeed = k => (Math.imul(Math.round(k.x * 64), 73856093) ^ Math.imul(Math.round(k.z * 64), 19349663)) >>> 0;
  function rock(k, pos, col) { // радиус s и высота .95s — как у столкновений
    n = 0; const p = PALS[k.b]; stone(ROCK[rockSeed(k) % ROCK.length], k.x, k.y + k.s * .25, k.z, k.s, k.s * .7, k.s, k.ry, hx(p.rock), MOSS[k.b] && hx(MOSS[k.b]), p.snow); flush(pos, col);
  }
  const PEB = [1, 2, 3].map(i => lump(new THREE.IcosahedronGeometry(1, 0), i * 47, .4, .9, .75));
  function rubble(k, pos, col) { // щебень на месте камня
    n = 0; const c = hx(PALS[k.b].rock); for (let q = 0; q < 7; q++) { const a = q * 2.4 + k.ry, d = k.s * (q ? .28 + (q % 3) * .16 : 0), s = k.s * [.24, .13, .18, .1, .15, .09, .12][q]; stone(PEB[q % 3], k.x + Math.cos(a) * d, k.y + s * .35, k.z + Math.sin(a) * d, s, s * .8, s, a, tone(c, .92 + (q % 3) * .07)); } flush(pos, col);
  }

  // ================= удары, падение, брёвна, крошка =================
  // env: scene, chunks, W(), me(), near(x, z, r) — кто рядом, mat, propMat, sfx, burst, bump
  function effects(env) {
    const { scene, chunks, mat, propMat, sfx, burst, bump } = env, V3 = THREE.Vector3;
    const chipG = new THREE.BoxGeometry(.17, .045, .1), leafG = new THREE.OctahedronGeometry(.12, 0).scale(1, .22, .62);
    const bare = T => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(T.pos, 3)); g.computeVertexNormals(); return g; }, rockG = ROCK.map(bare);
    const far = (x, z) => { const m = env.me(); return m ? Math.hypot(x - m.g.position.x, z - m.g.position.z) : 0; };
    const q16 = v => Math.min(240, Math.round(clamp(v, 0, 1) * 15) * 16), hex = c => q16(c[0]) << 16 | q16(c[1]) << 8 | q16(c[2]), css = c => '#' + c.toString(16).padStart(6, '0');
    const U = () => Math.random(), sw = (a, b) => a + U() * (b - a);

    // ----- крошка: щепки, листья, осколки -----
    const bits = [];
    function bit(g, c, x, y, z, vx, vy, vz, o = {}) {
      if (bits.length > (isRich() ? 170 : 80)) { const d = bits.shift(); scene.remove(d.g); }
      const m = new THREE.Mesh(g, mat(c)); m.position.set(x, y, z); m.scale.setScalar(o.s || 1); if (o.sy) m.scale.y *= o.sy; m.rotation.set(U() * 6, U() * 6, U() * 6); m.castShadow = !!o.cast; scene.add(m);
      bits.push({ g: m, vx, vy, vz, sp: sw(-9, 9), t: 0, life: o.life || 2.4, leaf: o.leaf, r: o.r || .04, gy: -1e9, ph: U() * 6, f: U() * 9 | 0 });
    }
    const few = k => isRich() ? k : Math.ceil(k / 2);
    // щепки летят от дерева в сторону удара
    function chips(x, y, z, dx, dz, cols, k) { for (let i = 0; i < few(k); i++) { const s = sw(1.2, 3.6), a = sw(-.9, .9), c = Math.cos(a), n1 = Math.sin(a); bit(chipG, cols[i % cols.length], x, y + sw(-.12, .12), z, (dx * c - dz * n1) * s, sw(1.6, 4.2), (dz * c + dx * n1) * s, { s: sw(.55, 1.25), life: sw(1.6, 2.6) }); } }
    function leaves(x, y, z, r, h, cols, k, sp = .7) { for (let i = 0; i < few(k); i++) { const a = U() * PI2, d = Math.sqrt(U()) * r; bit(leafG, cols[i % cols.length], x + Math.cos(a) * d, y + sw(-h, h), z + Math.sin(a) * d, Math.cos(a) * sp * U(), sw(-.2, .9) * sp, Math.sin(a) * sp * U(), { leaf: 1, s: sw(.8, 1.5), life: sw(3, 5) }); } }
    function stepBits(dt) {
      const W = env.W();
      for (let i = bits.length - 1; i >= 0; i--) {
        const d = bits[i], p = d.g.position; d.t += dt; if ((d.f = (d.f + 1) % 9) === 0 || d.gy < -1e8) d.gy = W.ground(p.x, p.z) + d.r;
        const down = p.y <= d.gy;
        if (d.leaf) { // лист планирует, качаясь
          if (!down) { d.vy = Math.max(-1.25, d.vy - 5 * dt); const w = d.t * 3.2 + d.ph; p.x += (d.vx + Math.cos(w) * .75) * dt; p.z += (d.vz + Math.sin(w * .8) * .75) * dt; p.y += d.vy * dt; d.g.rotation.set(Math.sin(w) * .7, d.ph + d.t, Math.cos(w * 1.3) * .7); } else { p.y = d.gy; d.g.rotation.x = d.g.rotation.z = 0; }
        } else {
          d.vy -= 18 * dt; p.x += d.vx * dt; p.y += d.vy * dt; p.z += d.vz * dt; d.g.rotation.x += d.sp * dt; d.g.rotation.z += d.sp * .7 * dt;
          if (p.y < d.gy) { p.y = d.gy; d.vy = Math.abs(d.vy) > 1 ? Math.abs(d.vy) * .32 : 0; d.vx *= .55; d.vz *= .55; d.sp *= .5; }
        }
        if (d.t > d.life) { d.g.scale.multiplyScalar(Math.max(0, 1 - dt * 6)); if (d.t > d.life + .5) { scene.remove(d.g); bits.splice(i, 1); } }
      }
    }

    // ----- дрожь: двигаем вершины этого дерева прямо в детали участка, потом возвращаем на место -----
    const wob = [];
    const spot = (cx, cz, key) => { const c = chunks.get(cx + ',' + cz), q = c && c.tr && c.props && c.tr.get(key); return q ? { c, attr: c.props.geometry.attributes.position, s: q[0], e: q[1] } : null; };
    function touch(a, s, k) { const u = a.updateRanges[0]; if (!u) a.addUpdateRange(s, k); else { const e = Math.max(u.start + u.count, s + k); u.start = Math.min(u.start, s); u.count = e - u.start; } a.needsUpdate = true; }
    function wobble(cx, cz, o, H, dx, dz, amp, hz, T) {
      const q = spot(cx, cz, o.key); if (!q) return;
      const was = wob.find(w => w.key === o.key); if (was && was.attr === q.attr) { Object.assign(was, { t: 0, dx, dz, amp: Math.min(amp * 1.5, amp + was.amp * .3) }); return; }
      wob.push({ ...q, key: o.key, ck: cx + ',' + cz, base: q.attr.array.slice(q.s, q.e), x: o.x, y: o.y, z: o.z, H, dx, dz, amp, hz, T, t: 0 });
    }
    function stepWob(dt) {
      for (let i = wob.length - 1; i >= 0; i--) {
        const w = wob[i], c = chunks.get(w.ck); if (c !== w.c) { wob.splice(i, 1); continue; }
        w.t += dt; const a = w.attr.array, b = w.base, end = w.t >= w.T;
        if (end) { a.set(b, w.s); wob.splice(i, 1); }
        else { const f = Math.exp(-4.6 * w.t / w.T), s = Math.sin(w.t * w.hz) * w.amp * f, q = Math.sin(w.t * w.hz * 1.7 + 1) * w.amp * .3 * f, j = w.amp * .22 * f, ph = w.t * w.hz * 2.3;
          for (let k = 0; k < b.length; k += 3) { const h = Math.max(0, (b[k + 1] - w.y) / w.H), u = h * Math.sqrt(h), v = h > .4 ? Math.sin(ph + b[k] * 3 + b[k + 2] * 5) * j : 0; a[w.s + k] = b[k] + (w.dx * s - w.dz * q) * u + v; a[w.s + k + 1] = b[k + 1] + v * .6; a[w.s + k + 2] = b[k + 2] + (w.dz * s + w.dx * q) * u + v; } }
        touch(w.attr, w.s, b.length);
      }
    }

    // расстояние от оси до коры в сторону a (мир) на высоте y: луч по граням ствола, собранного в холсте
    function bark(m, y, a, r) {
      const q = axis(y / m.s / m.sy), c = Math.cos(a), s = Math.sin(a), dx = c * m.ca - s * m.sa, dz = c * m.sa + s * m.ca, Y = q[1]; let best = 0; const lim = r / m.s / m.sx * 1.7;
      for (let i = mWood; i < mLeaf; i += 9) {
        if ((P[i + 1] < Y && P[i + 4] < Y && P[i + 7] < Y) || (P[i + 1] > Y && P[i + 4] > Y && P[i + 7] > Y)) continue;
        const ax = P[i] - q[0], ay = P[i + 1] - Y, az = P[i + 2] - q[2], ex = P[i + 3] - P[i], ey = P[i + 4] - P[i + 1], ez = P[i + 5] - P[i + 2], fx = P[i + 6] - P[i], fy = P[i + 7] - P[i + 1], fz = P[i + 8] - P[i + 2];
        const hx1 = -dz * fy, hy1 = dz * fx - dx * fz, hz1 = dx * fy, det = ex * hx1 + ey * hy1 + ez * hz1; if (Math.abs(det) < 1e-9) continue;
        const u = -(ax * hx1 + ay * hy1 + az * hz1) / det; if (u < -.001 || u > 1.001) continue; const qx = -ay * ez + az * ey, qy = -az * ex + ax * ez, qz = -ax * ey + ay * ex, v = (dx * qx + dz * qz) / det; if (v < -.001 || u + v > 1.001) continue;
        const t = (fx * qx + fy * qy + fz * qz) / det; if (t > best && t < lim) best = t;
      }
      return best ? best * m.s * m.sx : r;
    }
    // ----- зарубка на стволе: растёт с каждым ударом -----
    const cuts = new Map();
    const uncut = key => { const c = cuts.get(key); if (c) { scene.remove(c.g); c.g.geometry.dispose(); cuts.delete(key); } };
    function notch(t, m, dx, dz, b) {
      const old = cuts.get(t.key), now = performance.now(), k = old && now - old.t < 180000 ? old.k + 1 : 1; if (old) { dx = old.dx; dz = old.dz; } uncut(t.key);
      const y = clamp(.95 * m.s, .8, 1.2), q = onAxis(m, y), r = q[3], a0 = Math.atan2(dz, dx), u = Math.min(1, .45 + k * .17), W1 = .5 + u * .6, h = r * (.32 + u * .42), D = hx(b[1]), C = hx(b[0]), S = 6;
      const at = (a, v, o) => { const e = bark(m, y + v, a0 + a, r) + o, c = onAxis(m, y + v); return [c[0] + Math.cos(a0 + a) * e, v, c[2] + Math.sin(a0 + a) * e]; }, Q = [];
      for (let i = 0; i < S; i++) { const f = j => Math.sin((j + .001) / S * Math.PI) + .02, a = lerp(-W1, W1, i / S), e = lerp(-W1, W1, (i + 1) / S), t0 = f(i), t1 = f(i + 1); // верх зарубки в тени, низ светлый, посередине тёмная щель
        Q.push([at(a, h * t0 * .2, .02), at(a, h * t0, .02), at(e, h * t1, .02), at(e, h * t1 * .2, .02), tone(D, .74)]);
        Q.push([at(a, -h * t0 * .8, .02), at(a, 0, .02), at(e, 0, .02), at(e, -h * t1 * .8, .02), tone(D, 1.12)]);
        Q.push([at(a, -h * t0 * .08, .026), at(a, h * t0 * .26, .026), at(e, h * t1 * .26, .026), at(e, -h * t1 * .08, .026), tone(C, .45)]); }
      n = 0; for (const f of Q) quad(...f);
      const p = [], c = []; flush(p, c); const g = new THREE.Mesh(geo(p, c), propMat); g.position.set(t.x, t.y - .1 + y, t.z); g.receiveShadow = true; scene.add(g); cuts.set(t.key, { g, k, t: now, dx, dz, cx: t.x, cz: t.z });
    }
    let cutT = 0;
    function stepCuts(dt) { if ((cutT += dt) < 2) return; cutT = 0; const now = performance.now(); for (const [k, c] of cuts) if (now - c.t > 180000 || far(c.cx, c.cz) > 120) uncut(k); }

    const tint = () => { const L = []; for (let i = 0; i < 5; i++) { const f = Math.floor(sw(mLeaf / 9, n / 9)) * 9; if (f < n) L.push(hex([K[f] * 1.1, K[f + 1] * 1.1, K[f + 2] * 1.1])); } return L.length ? L : [0x80c060]; };
    const hardK = k => k === 9 || k === 12;
    // удар по дереву (chop — топором, иначе просто трясут); who — кто стоит рядом
    function hit(t, cx, cz, chop, who) {
      if (far(t.x, t.z) > 70) return; const m = make(t), b = BARK[t.k] || BARK[0], cols = tint(), s = t.s || 1; let H = 0; for (let i = 1; i < n; i += 3) if (P[i] > H) H = P[i]; H *= s * m.sy;
      let dx = who ? who.x - t.x : U() - .5, dz = who ? who.z - t.z : U() - .5; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const soft = hardK(t.k) || t.k === 3 || t.k === 5 ? .4 : 1, y = clamp(.95 * s, .8, 1.2), q = onAxis(m, y), x = t.x + q[0] + dx * q[3], z = t.z + q[2] + dz * q[3];
      wobble(cx, cz, t, H, -dx, -dz, (chop ? .34 : .5) * soft, chop ? 21 : 15, chop ? .75 : 1.1);
      if (chop) { chips(x, t.y + y, z, dx, dz, hardK(t.k) ? cols : [b[1], b[1], b[0]], 8); if (hardK(t.k)) burst(x, t.y + y, z, { kind: 'g', ch: '✦', colors: ['#ffffff', css(cols[0])], n: 5, sp: 2, up: 2, g: 6, life: .6, size: .35 }); else notch(t, m, dx, dz, b); }
      if (!hardK(t.k) && t.k !== 5 && t.k !== 10) leaves(t.x + q[0], t.y + H * .66, t.z + q[2], 1.5 * s, H * .14, cols, chop ? 5 : 13); else if (t.k === 10) leaves(t.x, t.y + H * .6, t.z, .8, 1, [0x4a4446, 0xff8a3a], 5);
    }
    function hitRock(r, cx, cz, who) {
      if (far(r.x, r.z) > 60) return; let dx = who ? who.x - r.x : 1, dz = who ? who.z - r.z : 0; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const c = hx(PALS[r.b].rock), x = r.x + dx * r.s * .8, z = r.z + dz * r.s * .8, y = r.y + r.s * .6;
      wobble(cx, cz, r, r.s, -dx, -dz, .07 + r.s * .03, 48, .38);
      for (let i = 0; i < few(8); i++) { const a = Math.atan2(dz, dx) + sw(-1, 1), v = sw(1.2, 3.4); bit(rockG[i % rockG.length], hex(tone(c, sw(.8, 1.2))), x, y, z, Math.cos(a) * v, sw(1.8, 4.2), Math.sin(a) * v, { s: sw(.05, .13), life: sw(1.4, 2.4) }); }
      burst(x, y, z, { kind: 'g', ch: '☁', colors: [css(hex(mix(c, [1, 1, 1], .45)))], n: 3, sp: .9, up: .7, g: -.3, life: .8, size: .5 });
    }
    // камень раскололся: крупные куски, осколки, пыль в цвет камня
    function crumble(r) {
      const c = hx(PALS[r.b].rock), d = far(r.x, r.z); if (d > 90) return; const pale = css(hex(mix(c, [1, 1, 1], .5)));
      for (let q = 0; q < few(14); q++) { const a = q * 2.4 + U(), big = q < 5, s = r.s * (big ? sw(.26, .4) : sw(.09, .18)), v = big ? sw(1.2, 2.4) : sw(2.4, 5); bit(rockG[q % rockG.length], hex(tone(c, sw(.82, 1.15))), r.x + Math.cos(a) * r.s * .4, r.y + r.s * sw(.3, .8), r.z + Math.sin(a) * r.s * .4, Math.cos(a) * v, big ? sw(2, 3.6) : sw(3.5, 6.5), Math.sin(a) * v, { s, sy: .8, r: s * .55, cast: big, life: big ? sw(2.4, 3.2) : sw(1.6, 2.4) }); }
      burst(r.x, r.y + r.s * .5, r.z, { kind: 'g', ch: '☁', colors: [pale, '#e4ded8'], n: few(12), sp: 2.2, up: 1.1, g: -.4, life: 1.3, size: .8 });
      sfx('mine', r); setTimeout(() => sfx('thud', r), 80); if (d < 7) bump(.22);
    }

    // ----- падение -----
    const falls = [], logs = [];
    function part(pos, col) { if (!pos.length) return null; const m = new THREE.Mesh(geo(pos, col), propMat); m.castShadow = m.receiveShadow = true; return m; }
    function fell(t, dx, dz) {
      uncut(t.key); const d = far(t.x, t.z); if (d > 110) return;
      const m = make(t), s = t.s || 1, cut = CUT * s, a0 = mWood, a1 = Math.max(mWood, mLeaf), cols = tint(), b = BARK[t.k] || BARK[0], piv = new THREE.Group(), q = onAxis(m, cut), pw = [], cw = [], pl = [], cl = [];
      put(pw, cw, a0, a1, m, 0, -cut, 0); put(pl, cl, a1, n, m, 0, -cut, 0);
      for (let i = 0; i < pw.length; i += 3) if (pw[i + 1] < 0) { const x = pw[i] - q[0], z = pw[i + 2] - q[2], l = Math.hypot(x, z) || 1, r = Math.min(l, q[3]); pw[i] = q[0] + x / l * r; pw[i + 1] = 0; pw[i + 2] = q[2] + z / l * r; } // всё ниже среза осталось пнём
      let H = 0; for (let i = 1; i < pl.length; i += 3) H = Math.max(H, pl[i]); for (let i = 1; i < pw.length; i += 3) H = Math.max(H, pw[i]); const TL = hardK(t.k) ? H * .7 : clamp(H * .62, 1, 6), R3 = [.12, .5, .85].map(u => onAxis(m, cut + TL * u)[3]);
      if (pw.length) { n = 0; const S = 7, ring = []; for (let i = 0; i < S; i++) { const a = i / S * PI2; ring.push([q[0] + Math.sin(a) * q[3], 0, q[2] + Math.cos(a) * q[3]]); } rings(ring, [q[0], -.02, q[2]], hx(b[1]), tone(hx(b[0]), .8), false); flush(pw, cw); }
      const wd = part(pw, cw), lf = part(pl, cl); if (wd) piv.add(wd); if (lf) piv.add(lf); piv.position.set(t.x, t.y - .1 + cut, t.z); scene.add(piv);
      const W = env.W(), L = H * .7, gy = W.ground(t.x + dx * L, t.z + dz * L), end = clamp(Math.PI / 2 - Math.atan2(gy - piv.position.y, L) - .07, .75, 2.2);
      falls.push({ g: piv, wd, lf, ax: new V3(dz, 0, -dx).normalize(), t: 0, x: t.x, y: t.y, z: t.z, dx, dz, s, H, TL, R3, end, cols, b, k: t.k, st: 0 });
      sfx('chop', t); setTimeout(() => sfx('crack', t), 90);
      chips(t.x + q[0], t.y + cut + .2, t.z + q[2], -dx, -dz, hardK(t.k) ? cols : [b[1], b[1], b[0]], 14); leaves(t.x, t.y + H * .7, t.z, 1.5 * s, H * .15, cols, 8);
    }
    const T0 = .55, T1 = 1.05, dir = new V3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), X1 = new V3(1, 0, 0);
    function log(f, i, m) { // бревно: кора, кольца на торцах; катится поперёк ствола
      const len = f.TL / m * .94, r0 = f.R3[Math.min(2, i)], r1 = f.R3[Math.min(2, i + 1)] || r0; n = 0; R = Math.random; rich = isRich(); const C = hx(f.b[0]), D = hx(f.b[1]);
      const [A, B] = tube([[-len / 2, 0, 0, r0], [0, sw(-.04, .04), sw(-.04, .04), (r0 + r1) / 2], [len / 2, 0, 0, r1]], 7, C, { dark: .9 }); rings(A, [-len / 2 - .01, 0, 0], D, tone(C, .8), false); rings(B, [len / 2 + .01, 0, 0], D, tone(C, .8), true);
      const p = [], c = []; flush(p, c); const g = part(p, c), d = (i + .5) / m * f.TL, u = Math.sin(f.end), r = Math.max(r0, r1); g.position.set(f.x + f.dx * d * u, 0, f.z + f.dz * d * u); scene.add(g);
      logs.push({ g, r, len, yaw: Math.atan2(f.dz, f.dx), w: sw(-.35, .35), v: (i & 1 ? -1 : 1) * sw(.9, 1.9), a: U() * 6, t: 0, y: null, hop: sw(.8, 1.6), life: sw(2.6, 3.4) });
    }
    function stepLogs(dt) {
      const W = env.W();
      for (let i = logs.length - 1; i >= 0; i--) {
        const l = logs[i], p = l.g.position; l.t += dt; l.yaw += l.w * dt; l.w *= 1 - dt * 1.4; const c = Math.cos(l.yaw), s = Math.sin(l.yaw), h = l.len * .4, ga = W.ground(p.x + c * h, p.z + s * h), gb = W.ground(p.x - c * h, p.z - s * h), g0 = Math.max((ga + gb) / 2, W.ground(p.x, p.z));
        const sl = (W.ground(p.x - s * .5, p.z + c * .5) - W.ground(p.x + s * .5, p.z - c * .5)); l.v = clamp((l.v - sl * 7 * dt) * (1 - dt * 1.15), -4, 4); p.x += -s * l.v * dt; p.z += c * l.v * dt; l.a += l.v / l.r * dt; // под горку катится само
        if (l.y === null) l.y = g0 + l.r + .25; l.hop -= 9 * dt; l.y += l.hop * dt; if (l.y < g0 + l.r * .95) { l.y = g0 + l.r * .95; l.hop = l.hop < -1.2 ? -l.hop * .3 : 0; } p.y = l.y;
        dir.set(c * h * 2, ga - gb, s * h * 2).normalize(); qa.setFromUnitVectors(X1, dir); qb.setFromAxisAngle(X1, l.a); l.g.quaternion.copy(qa).multiply(qb);
        if (l.t > l.life) { if (!l.off) { l.off = 1; burst(p.x, p.y, p.z, { kind: 'g', ch: '☁', colors: ['#e8dcc4'], n: 4, sp: .8, up: .8, g: -.3, life: .8, size: .5 }); } l.g.scale.multiplyScalar(Math.max(0, 1 - dt * 7)); if (l.t > l.life + .45) { scene.remove(l.g); l.g.geometry.dispose(); logs.splice(i, 1); } }
      }
    }
    function stepFalls(dt) {
      for (let i = falls.length - 1; i >= 0; i--) {
        const f = falls[i]; f.t += dt; let a; const u = (f.t - T0) / T1;
        if (u < 0) a = .1 * smooth(f.t / T0) + Math.sin(f.t * 34) * .008 * (f.t / T0); // скрипит и клонится
        else if (u < 1) a = .1 + (f.end - .1) * Math.pow(u, 2.5); // падает всё быстрее
        else { const v = f.t - T0 - T1, b1 = v < .34 ? Math.sin(v / .34 * Math.PI) * .13 : v < .54 ? Math.sin((v - .34) / .2 * Math.PI) * .04 : 0; a = f.end - b1; }
        f.g.quaternion.setFromAxisAngle(f.ax, a);
        const at = d => [f.x + f.dx * d * Math.sin(a), f.y + Math.max(.3, Math.cos(a) * d + .5), f.z + f.dz * d * Math.sin(a)];
        if (u >= 1 && !f.st) { f.st = 1; const c = at(f.H * .72), o = at(f.H * .35), D = far(f.x, f.z); sfx('thud', f); if (D < 16) bump(.38 * (1 - D / 24));
          if (hardK(f.k)) for (let q = 0; q < few(16); q++) { const p = at(f.H * U()), w = U() * PI2; bit(rockG[q % 5], f.cols[q % f.cols.length], p[0], p[1], p[2], Math.cos(w) * 2.5, sw(1.5, 5), Math.sin(w) * 2.5, { s: sw(.1, .3) * f.s, sy: 1.8, r: .1, life: sw(1.8, 3) }); }
          else leaves(c[0], c[1] + .4, c[2], 2 * f.s, .7, f.cols, 22, 2.6);
          for (const p of [c, o]) burst(p[0], p[1], p[2], { kind: 'g', ch: '☁', colors: ['#d8c8a8', '#efe6d4'], n: few(7), sp: 2.4, up: .7, g: -.4, life: 1.1, size: .75 }); }
        const e = f.t - T0 - T1 - .5;
        if (e > 0 && f.st === 1) { f.st = 2; if (f.wd) { f.wd.visible = false; sfx('crack', f); const m = f.TL > 4 ? 3 : 2; for (let q = 0; q < m; q++) log(f, q, m); for (let q = 1; q < m; q++) { const p = at(f.TL * q / m); chips(p[0], p[1], p[2], -f.dz, f.dx, [f.b[1]], 5); } } }
        if (e > 0 && f.lf) { const k = clamp(1 - e / .75, 0, 1), w = smooth(k); f.lf.scale.set(lerp(.8, 1, w), 1, lerp(.8, 1, w)); f.g.position.y = f.y - .1 + CUT * f.s - (1 - w) * 2.6 * f.s; // листва оседает и рассыпается
          if (k > .1 && U() < dt * 26) { const p = at(f.H * sw(.4, .95)); if (hardK(f.k)) bit(rockG[0], f.cols[0], p[0], p[1], p[2], sw(-1, 1), sw(1, 3), sw(-1, 1), { s: .1, life: 1.2 }); else leaves(p[0], p[1], p[2], 1.4 * f.s, .3, f.cols, 2, 1.6); } }
        if (e > .75) { scene.remove(f.g); f.wd?.geometry.dispose(); f.lf?.geometry.dispose(); falls.splice(i, 1); }
      }
    }
    // руда в пещере: вздрагивает от удара, на последнем разлетается
    const nods = [];
    function ore(o, x, y, z, c, last) { if (!o) return; if (!nods.some(q => q.o === o)) nods.push({ o, t: 0, x: o.position.x, z: o.position.z }); for (let i = 0; i < few(last ? 14 : 6); i++) { const a = U() * PI2, v = sw(1, 3); bit(rockG[i % 5], c[i % c.length], x, y + sw(.3, .9), z, Math.cos(a) * v, sw(2, 4.5), Math.sin(a) * v, { s: sw(.06, last ? .2 : .13), life: sw(1, 2) }); } }
    function stepOre(dt) { for (let i = nods.length - 1; i >= 0; i--) { const q = nods[i]; q.t += dt; const k = q.t >= .35 ? 0 : (1 - q.t / .35) * .07; q.o.position.x = q.x + Math.sin(q.t * 70) * k; q.o.position.z = q.z + Math.cos(q.t * 57) * k; if (!k) nods.splice(i, 1); } }

    return { hit, hitRock, crumble, fell, uncut, ore, step(dt) { if (!env.W()) return; stepWob(dt); stepCuts(dt); stepFalls(dt); stepLogs(dt); stepBits(dt); stepOre(dt); } };
  }
  const geo = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
  return { into, stump, rock, rubble, geo, rng, ...(fxEnv ? effects(fxEnv) : {}) };
};
})(typeof window === 'undefined' ? globalThis : window);
