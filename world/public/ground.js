// Journey of Worlds — земля участка: рельеф, цвета, вода, деревья, камни и кусты одним расчётом.
// Обычно это считает отдельный поток, и игра на ходу не дёргается. Где копали, протоптали тропинку или выровняли землю,
// участок собирает сама игра тем же самым кодом, поэтому расхождений быть не может.
(function (root) {
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Нормали граней для вершин без индексов: то же, что computeVertexNormals, но без тысяч временных векторов
function normals(p) {
  const n = new Float32Array(p.length);
  for (let i = 0; i < p.length; i += 9) {
    const cx = p[i + 6] - p[i + 3], cy = p[i + 7] - p[i + 4], cz = p[i + 8] - p[i + 5], ax = p[i] - p[i + 3], ay = p[i + 1] - p[i + 4], az = p[i + 2] - p[i + 5];
    let x = cy * az - cz * ay, y = cz * ax - cx * az, z = cx * ay - cy * ax; const l = Math.sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
    for (let k = i; k < i + 9; k += 3) { n[k] = x; n[k + 1] = y; n[k + 2] = z; }
  }
  return n;
}

function make({ THREE, PALS, paths, grow, trees }) {
  const C = c => new THREE.Color(c), NBI = PALS.length, tc = C(0), tc2 = C(0), tc3 = C(0);
  for (const p of PALS) { if (!p.grassC) p.grassC = p.grass.map(C); for (const k of ['hill', 'peak', 'sand', 'wet', 'water']) p[k + 'C'] ||= C(p[k]); }
  const SOIL = C(0x6a4a32), CLAY = C(0xa86a4a), ROCK = C(0x7a7480), COAL = C(0x2a2630), IRON = C(0xc8906a), GOLD = C(0xffd23a);

  function biomeColor(W, i, x, y, z, out) {
    const P = PALS[i];
    if (y < 0) return out.copy(P.wetC);
    if (y < .5) return out.copy(P.sandC);
    if (y > 15) return out.copy(P.peakC);
    out.copy(P.grassC[0]).lerp(P.grassC[1], W.fbm(x * .09, z * .09));
    if (y > 7) out.lerp(P.hillC, Math.min(1, (y - 7) / 7));
    if (y > 12) out.lerp(P.peakC, (y - 12) / 3);
    return out;
  }
  function colorAt(W, x, y, z, out) {
    const F = W.F;
    if (paths.size && paths.has(Math.floor(x / W.DG) + ',' + Math.floor(z / W.DG))) { out.set(0xc09a6c); return out.offsetHSL(0, 0, (Math.abs(Math.sin(x * 3.1 + z * 7.7)) % 1) * .05 - .025); } // тропинка игрока
    if (W.inField(x, z, .6)) return out.set((Math.floor((x - F.x) / 2.6) & 1) ? 0x7cc46a : 0x8bd178);
    if (Math.hypot(x, z) < 6.3) return out.set(0xe8c79a);
    const bw = W.biomeW(x, z); out.setRGB(0, 0, 0);
    for (let i = 0; i < NBI; i++) if (bw[i] > .01) { biomeColor(W, i, x, y, z, tc2); out.r += tc2.r * bw[i]; out.g += tc2.g * bw[i]; out.b += tc2.b * bw[i]; }
    if (W.digs.size) { // в яме видны слои: земля, глина, камень и вкрапления руды
      const dd = -W.digAt(x, z);
      if (dd > .35) {
        const gr = dd < 2.6 && !(W.pondAt?.(x, z)?.d > .05) ? grow(x, z) : 0; // свежая земля зарастает цветом биома (под водой — нет, глубина не меняется)
        out.lerp(SOIL, clamp((dd - .35) / .8, 0, 1) * (1 - gr));
        if (dd > 1.5) out.lerp(CLAY, clamp((dd - 1.5) / 1.2, 0, 1) * (1 - gr * .9));
        if (dd > 3.6) { out.lerp(ROCK, clamp((dd - 3.6) / 1.2, 0, 1)); const hsh = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1; if (hsh < .07) out.copy(hsh < .015 && dd > 6 ? GOLD : hsh < .04 ? IRON : COAL); }
        if (dd > 8) out.multiplyScalar(.82);
      }
    }
    return out;
  }
  function waterColor(W, x, z, out) { const bw = W.biomeW(x, z); out.setRGB(0, 0, 0); for (let i = 0; i < NBI; i++) { tc3.copy(PALS[i].waterC); out.r += tc3.r * bw[i]; out.g += tc3.g * bw[i]; out.b += tc3.b * bw[i]; } return out; }

  // Рельеф участка: вершины и цвета земли, море, лава в трещинах
  function* terrain(W, cx, cz) {
    const CH = W.CH, N = 16, st = CH / N, x0 = cx * CH, z0 = cz * CH, H = new Float32Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * (N + 1) + i] = W.height(x0 + i * st, z0 + j * st);
    const pos = new Float32Array(N * N * 18), col = new Float32Array(N * N * 18), wp = [], wc = [], wd = [], lp = [], lu = []; let at = 0;
    const X = k => x0 + (k % (N + 1)) * st, Z = k => z0 + Math.floor(k / (N + 1)) * st;
    const tri = (a, b, d) => {
      const ax = X(a), az = Z(a);
      colorAt(W, (ax + X(b) + X(d)) / 3, (H[a] + H[b] + H[d]) / 3, (az + Z(b) + Z(d)) / 3, tc);
      tc.offsetHSL(0, 0, (Math.abs(ax * 7.13 + az * 3.37) % 1) * .03 - .015);
      for (const k of [a, b, d]) { pos[at] = X(k); pos[at + 1] = H[k]; pos[at + 2] = Z(k); col[at] = tc.r; col[at + 1] = tc.g; col[at + 2] = tc.b; at += 3; }
    };
    yield;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (!i && !(j & 1)) yield;
      const a = j * (N + 1) + i, b = a + 1, d = a + N + 1, e = d + 1; tri(a, d, b); tri(b, d, e);
      // Маска моря зависит от исходного берега. Насыпь скроет воду тестом глубины.
      if (!W.digs.size ? Math.min(H[a], H[b], H[d], H[e]) < 0 : [a, b, d, e].some(k => W.baseHeight(X(k), Z(k)) < 0)) {
        const xa = x0 + i * st, za = z0 + j * st, xb = xa + st, zb = za + st; waterColor(W, xa + st / 2, za + st / 2, tc);
        wp.push(xa, 0, za, xa, 0, zb, xb, 0, za, xb, 0, za, xa, 0, zb, xb, 0, zb); for (let q = 0; q < 6; q++) wc.push(tc.r, tc.g, tc.b); { const D = q => 1 + Math.max(0, -H[q]); wd.push(D(a), D(d), D(b), D(b), D(d), D(e)); }
      }
      { const xa = x0 + i * st, za = z0 + j * st; let L = null; // лава в трещине: уровень — максимум по углам и центру, края скрывает рельеф
        if (W.crackAt(xa + st / 2, za + st / 2) > 0 || W.crackAt(xa, za) > 0 || W.crackAt(xa + st, za + st) > 0) for (const [px, pz] of [[.5, .5], [0, 0], [1, 0], [0, 1], [1, 1]]) { const l = W.crackLava(xa + px * st, za + pz * st); if (l !== null && (L === null || l > L)) L = l; }
        if (L !== null) { const xb = xa + st, zb = za + st; lp.push(xa, L, za, xa, L, zb, xb, L, za, xb, L, za, xa, L, zb, xb, L, zb); lu.push(xa / 4, za / 4, xa / 4, zb / 4, xb / 4, za / 4, xb / 4, za / 4, xa / 4, zb / 4, xb / 4, zb / 4); } }
    }
    const F = a => new Float32Array(a);
    return { H, pos, col, nor: normals(pos), wp: F(wp), wc: F(wc), wd: F(wd), lp: F(lp), lu: F(lu) };
  }

  // ---------- растения ----------
  const flat = g => { const p = g.attributes.position.array, ix = g.index?.array; if (!ix) return p.slice(); const a = new Float32Array(ix.length * 3); for (let i = 0; i < ix.length; i++) { const k = ix[i] * 3; a[i * 3] = p[k]; a[i * 3 + 1] = p[k + 1]; a[i * 3 + 2] = p[k + 2]; } return a; };
  const BR = flat(new THREE.CylinderGeometry(.06, .11, 1, 5)), CROWN = flat(new THREE.DodecahedronGeometry(1, 0)), LEAF = CROWN, BERRY = flat(new THREE.SphereGeometry(.12, 6, 5));
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), Sc = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Q0 = new THREE.Quaternion();
  function stamp(pos, col, f, x, y, z, w, h, d, c, q) {
    const e = M.compose(V.set(x, y, z), q || Q0, Sc.set(w, h, d)).elements; tc3.set(c);
    for (let i = 0; i < f.length; i += 3) { const a = f[i], b = f[i + 1], g = f[i + 2]; pos.push(e[0] * a + e[4] * b + e[8] * g + e[12], e[1] * a + e[5] * b + e[9] * g + e[13], e[2] * a + e[6] * b + e[10] * g + e[14]); col.push(tc3.r, tc3.g, tc3.b); }
  }
  const shade = (c, f) => tc3.set(c).multiplyScalar(f).getHex();
  function bush(W, bu, cx, cz, pos, col, bp, bc, lp, lc) {
    const scale = bu.s, palette = PALS[bu.b]?.leaf || PALS[0].leaf, rng = W.rng(bu.i * 131 + cx * 7 + cz * 13), y = W.meshHeight(bu.x, bu.z), tint = [0, 0xee3557, 0x5266d9, 0x971d4e][bu.k];
    const lobe = (P, K, f, c, x, h, z, w, hh, d, q) => stamp(P, K, f, bu.x + x * scale, y + h * scale, bu.z + z * scale, w * scale, hh * scale, d * scale, c, q);
    lobe(pos, col, BR, 0x704132, 0, .22, 0, .84, .6, .84);
    lobe(pos, col, CROWN, palette[0], 0, .52, 0, .53, .43, .52);
    if (lp) lobe(lp, lc, CROWN, shade(palette[0], .94), 0, .42, 0, .74, .5, .74); // издалека куст — один комок
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + .24 * rng(), x = Math.cos(a), z = Math.sin(a), h = .32 + rng() * .15, green = shade(palette[i % palette.length], (i % 3 + 7) * .1);
      lobe(pos, col, CROWN, green, x * .38, h, z * .38, .42, .34, .42);
      lobe(pos, col, LEAF, shade(palette[0], 1.12), x * .47, h + .29, z * .47, .18, .06, .105, Q.setFromEuler(E.set(.24, -a, -.45)));
      if (!bu.k) continue;
      const count = bu.k === 3 ? 4 : 3;
      for (let j = 0; j < count; j++) {
        const side = bu.k === 3 ? .032 * (j % 2 ? 1 : -1) : (j - 1) * .098, dy = bu.k === 3 ? .23 - j * .103 : (j === 1 ? .06 : .17), size = bu.k === 3 ? .53 : .74;
        lobe(bp, bc, BERRY, shade(tint, j % 2 ? 1.13 : .93), x * .735 - z * side, h + dy, z * .735 + x * side, size, size * (bu.k === 1 ? 1.22 : 1), size);
      }
    }
  }
  // Деревья, камни и кусты участка. tr и br — где чьи вершины, l* — те же растения для дальнего вида
  function* plants(W, cx, cz, cleared) {
    const data = W.chunk(cx, cz), pos = [], col = [], lp = [], lc = [], bp = [], bc = [], tr = [], br = [];
    for (const t of data.trees) { yield; if (cleared.has(t.key)) continue; if (W.felled.has(t.key)) { trees.stump(t, pos, col); continue; } const at = pos.length; trees.into(t, pos, col); trees.into(t, lp, lc, 1); tr.push([t.key, at, pos.length]); }
    for (const k of data.rocks) {
      if (cleared.has(k.key)) continue;
      if (W.felled.has(k.key)) { trees.rubble(k, pos, col); continue; } // щебень
      const at = pos.length; trees.rock(k, pos, col); trees.rock(k, lp, lc); tr.push([k.key, at, pos.length]);
    }
    for (const bu of data.bushes || []) { if (W.felled.has(bu.key)) continue; yield; const at = bp.length; bush(W, bu, cx, cz, pos, col, bp, bc, lp, lc); if (bu.k) br.push([bu.key, at, bp.length]); }
    yield;
    const F = a => new Float32Array(a), P = F(pos), B = F(bp), L = F(lp);
    return { pos: P, col: F(col), nor: normals(P), lp: L, lc: F(lc), ln: normals(L), bp: B, bc: F(bc), bn: normals(B), tr, br, sum: sumOf(data) };
  }
  // отпечаток состава участка: игра сверяет его со своим, прежде чем взять готовое
  const sumOf = d => { let s = d.trees.length * 7 + d.rocks.length * 13 + (d.bushes || []).length * 29; for (const L of [d.trees, d.rocks, d.bushes || []]) for (const q of L) s += q.x * 3 + q.z * 5 + q.y; return s; };
  return { colorAt, waterColor, terrain, plants, sumOf, normals };
}
make.normals = normals;
root.Ground = make;
const run = it => { let r; do r = it.next(); while (!r.done); return r.value; };
make.run = run;

if (typeof document === 'undefined' && root.importScripts) { // отдельный поток
  root.importScripts(...(root.location.hash ? root.location.hash.slice(1).split(',') : ['/three.min.js', '/lands.js', '/shared.js', '/trees.js'])); // те же адреса, что у страницы: второй раз не скачиваем
  let W = null, K = null, ep = 0, rich = true; const none = new Set();
  root.onmessage = e => {
    const m = e.data;
    if (m.t === 'init') { ep = m.ep; W = root.IslandWorld.makeWorld(m.seed); K = make({ THREE: root.THREE, PALS: m.pals, paths: none, grow: () => 1, trees: root.Trees({ THREE: root.THREE, PALS: m.pals, rich: () => rich, height: (x, z) => W.height(x, z) }) }); return; }
    if (!W || m.ep !== ep) return;
    rich = m.rich; const T = run(K.terrain(W, m.cx, m.cz)), P = run(K.plants(W, m.cx, m.cz, none));
    const own = []; for (const o of [T, P]) for (const k in o) if (o[k] instanceof Float32Array) own.push(o[k].buffer);
    root.postMessage({ ep, key: m.cx + ',' + m.cz, rich: m.rich, T, P }, own);
  };
}
})(typeof self !== 'undefined' ? self : this);
