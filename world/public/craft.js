// ================= мастерская: скины и одежда, придуманные игроками =================
// Рецепт (looks.js) превращается в те же сетки, что и готовые скины: руки и ноги гнутся, одежда садится по фигуре.
(function () {
  const T = THREE, L = Looks, HR = Heroes, B = HR.lib, { both, cc } = B, PI = Math.PI, { sin, cos, abs, max, min } = Math, WHITE = 0xffffff, INK = 0x241c30, GOLD = 0xffc93c;
  const hex = s => parseInt(s, 16), lerp = (a, b, t) => a + (b - a) * t, dk = (c, v) => cc(c, -v), lt = (c, v) => cc(c, v);
  const table = (R, y) => { if (y >= R[0][0]) return R[0][1]; for (let i = 1; i < R.length; i++) if (y >= R[i][0]) return lerp(R[i - 1][1], R[i][1], (y - R[i - 1][0]) / (R[i][0] - R[i - 1][0])); return R[R.length - 1][1]; };
  // углы, при которых клетки по кругу одинаковой ширины: у овального и квадратного тела синус и косинус дают разные шаги
  function even(P, y, U) { const N = 400, S = [0]; let q = P.at(-PI, y); for (let i = 1; i <= N; i++) { const p = P.at(-PI + i / N * PI * 2, y); S.push(S[i - 1] + Math.hypot(p[0] - q[0], p[2] - q[2])); q = p; }
    const out = []; for (let u = 0, i = 0; u <= U; u++) { const want = S[N] * u / U; while (i < N && S[i + 1] < want) i++; const d = (S[i + 1] ?? S[N]) - S[i]; out.push(-PI + (i + (d ? (want - S[i]) / d : 0)) / N * PI * 2); } out[U] = PI; return out; }
  // поверхность для рисунка: at(u, v) — точка угла клетки; u слева направо, v сверху вниз
  const round = (s, P, y1, y0, off, ym = (y0 + y1) / 2) => { const [U, V] = L.GRID[s], A = even(P, ym, U); return { U, V, at: (u, v) => P.at(A[u], lerp(y1, y0, v / V), off) }; };
  const tubeS = (s, R, y1, y0, k = 1) => { const [U, V] = L.GRID[s]; return { U, V, at: (u, v) => { const y = lerp(y1, y0, v / V), t = -PI + u / U * PI * 2, r = table(R, y) * k; return [sin(t) * r, y, cos(t) * r]; } }; };
  const flatS = (s, x, y1, y0, z) => { const [U, V] = L.GRID[s]; return { U, V, at: (u, v) => [lerp(x, -x, u / U), lerp(y1, y0, v / V), z] }; };
  const capeS = ({ R, z, y0, y1, flare, arc }, off = .014) => { const [U, V] = L.GRID.c; return { U, V, at: (u, v) => { const t = PI - arc + u / U * arc * 2, k = v / V, r = lerp(R - .04, R + flare, k) + off; return [sin(t) * r, lerp(y1, y0, k), cos(t) * r + z]; } }; };
  // рисунок ложится на готовую сетку: из оси на каждой высоте пускаем луч до самой дальней грани отмеченных деталей
  const mark = (o, ...l) => { for (const q of [o, ...l]) if (q) q.sh = 1; return o; };
  function drape(S, kits) {
    const { U, V } = S, tri = []; let X = null;
    for (const k of kits) for (const o of k.items) { if (!o.sh) continue; o.updateMatrix(); const e = o.matrix.elements, P = o.pos; for (let i = 0; i < P.length; i += 9) { const t = []; for (let j = i; j < i + 9; j += 3) t.push(e[0] * P[j] + e[4] * P[j + 1] + e[8] * P[j + 2] + e[12], e[1] * P[j] + e[5] * P[j + 1] + e[9] * P[j + 2] + e[13], e[2] * P[j] + e[6] * P[j + 1] + e[10] * P[j + 2] + e[14]); tri.push(t); } }
    const make = () => { X = []; for (let v = 0; v <= V; v++) { const y = S.at(0, v)[1] + 1e-5, seg = [];
      for (const t of tri) { const c = []; for (let a = 0; a < 9; a += 3) { const b = (a + 3) % 9, p = t[a + 1] - y, q = t[b + 1] - y; if (p < 0 !== q < 0) { const w = p / (p - q); c.push(t[a] + (t[b] - t[a]) * w, t[a + 2] + (t[b + 2] - t[a + 2]) * w); } } if (c.length === 4) seg.push(c); }
      const a0 = S.at(0, v), a1 = S.at(1, v), off = .003 + Math.hypot(a1[0] - a0[0], a1[2] - a0[2]) * .12;
      for (let u = 0; u <= U; u++) { const p = S.at(u, v), r = Math.hypot(p[0], p[2]) || 1, dx = p[0] / r, dz = p[2] / r; let far = 0;
        for (const [x0, z0, x1, z1] of seg) { const s0 = x0 * dz - z0 * dx, s1 = x1 * dz - z1 * dx; if (s0 > 1e-6 && s1 > 1e-6 || s0 < -1e-6 && s1 < -1e-6) continue; const w = abs(s0 - s1) < 1e-9 ? 0 : max(0, min(1, s0 / (s0 - s1))), d = (x0 + (x1 - x0) * w) * dx + (z0 + (z1 - z0) * w) * dz; if (d > far && d < r * 1.7) far = d; }
        X.push(far ? [dx * (far + off), p[1], dz * (far + off)] : p); } } };
    return { U, V, at: (u, v) => { if (!X) make(); return X[v * (U + 1) + u]; } };
  }
  function quad(S, u, v) { const a = S.at(u, v + 1), b = S.at(u + 1, v + 1), f = S.at(u + 1, v), e = S.at(u, v); return [...a, ...b, ...f, ...a, ...f, ...e]; }
  // рисунок рецепта на поверхности: каждый ряд клеток — отдельная деталь, чтобы локоть и колено сгибались между рядами
  function ink(kit, r, s, S) {
    if (!r.p || !r.p[s]) return; const a = L.unpack(r.p[s], S.U * S.V), pal = r.pl.map(hex);
    for (let v = 0; v < S.V; v++) { const pos = [], col = []; for (let u = 0; u < S.U; u++) { const c = a[v * S.U + u]; if (c < 0) continue; pos.push(...quad(S, u, v)); col.push(pal[c], pal[c]); } if (pos.length) kit.add(pos, col); }
  }

  // ---------- скин ----------
  const BLD = ['kid', 'slim', 'stocky', 'pear', 'big', 'mech', 'ball'];
  const HEADS = [{}, { rx: .39, ry: .37, rz: .37, cheek: .08, jaw: .02 }, { rx: .435, ry: .315, rz: .365, cheek: .09 }, { rx: .355, ry: .39, rz: .345, jaw: .2 }, { rx: .385, ry: .345, rz: .355, p: 9, q: 8, cheek: 0, jaw: 0 }, { rx: .45, ry: .41, rz: .42, cheek: .05, y: .06 }];
  const EYE = ['dot', 'girl', 'big', 'wide', 'oval', 'glow', 'slit', 'angry', 'star'];
  const ARM = { long: [[.0, .1], [-.05, .109], [-.2, .107], [-.36, .107]], short: [[.0, .1], [-.05, .109], [-.13, .112], [-.145, .125], [-.19, .125], [-.192, .09], [-.3, .079], [-.36, .068]], bare: [[.0, .09], [-.03, .097], [-.14, .093], [-.3, .078], [-.36, .068]], robe: [[.0, .107], [-.2, .12], [-.34, .158], [-.36, .172]], plate: [[.0, .15], [-.06, .13], [-.2, .112], [-.36, .112]] };
  const LEG = { long: [[0, .127], [-.08, .128], [-.2, .117], [-.24, .125], [-.3, .124]], short: [[0, .127], [-.08, .13], [-.13, .13], [-.132, .1], [-.3, .085]], bare: [[0, .127], [-.08, .128], [-.2, .115], [-.3, .1]], plate: [[0, .138], [-.12, .138], [-.2, .13], [-.3, .138]] };
  const skirtRows = (P, y1, y0, w, d) => { const a = P.row(y1); return new HR.Prof([[y0, w, d], [lerp(y0, y1, .35), lerp(w, a[1], .28), lerp(d, a[2], .28)], [lerp(y0, y1, .7), lerp(w, a[1], .62), lerp(d, a[2], .62)], [y1, a[1] + .016, a[2] + .016]], 2.05); };
  function skirtOn(k, Q, c, trim) { const R = [...Q.rows].reverse(), e = R[R.length - 1]; return k.loft(c, [...R.slice(0, -1), [e[0] + .045, lerp(e[1], R[2][1], .16), lerp(e[2], R[2][2], .16)], trim, [e[0] + .044, e[1] + .006, e[2] + .006], [e[0], e[1] + .008, e[2] + .008]], { n: 20, q: 2.05, cap: 0, dbl: true }); }
  const curls = (k, H, c) => { for (let i = 0; i < 17; i++) { const t = .5 + i * .33, p = H.at(t, H.y0 + H.ry * (.12 + (i % 3) * .27), .02); k.ball(i & 1 ? c : lt(c, .1), ...p, .1); } for (let i = 0; i < 7; i++) { const t = i * .9; k.ball(i & 1 ? c : lt(c, .1), sin(t) * .19, H.y0 + H.ry * .93, cos(t) * .18, .11); } };
  function ears(k, n, H, e, c2) { // e — номер; невысокие уши рисуются с головой, высокие прячутся под шапкой
    const w = H.rx / .385, h = H.y0 + H.ry - .345, skin = 'L';
    if (e === 2) B.earPoint(k, skin, c2, .235 * w, .24 + h, .135, .25, .32); if (e === 3) B.earRound(k, H, skin, c2, .29 * w, .28 + h, .125);
    if (e === 4) both(d => { const q = [k.ball(skin, d * .16 * w, .55 + h, -.03, .078, .25, .05), k.ball(c2, d * .16 * w, .55 + h, .012, .045, .19, .022)]; for (const o of q) o.rotation.z = -d * .16; });
    if (e === 5) B.earPoint(k, skin, c2, .25 * w, .27 + h, .15, .33, .24); if (e === 7) B.earRound(k, H, skin, c2, .37 * w, .23 + h, .185, -.02);
    if (e === 8) both(d => k.tube(dk(c2, .12), [[d * .25 * w, .27 + h, -.02], [d * .41 * w, .24 + h, 0], [d * .47 * w, .06 + h, .02], [d * .46 * w, -.16 + h, .04]], [.06, .085, .1, .03], 7));
    if (e === 9) both(d => { k.tube(skin, [[d * .13 * w, .28 + h, 0], [d * .18 * w, .45 + h, .02], [d * .27 * w, .58 + h, .04]], [.026, .02, .016], 6); n.ball(c2, d * .28 * w, .6 + h, .04, .055); });
  }
  function headgear(k, n, m, H, id, c) {
    const y = H.y0 + H.ry - .345, w = H.rx + .02, z = H.rz + .02;
    if (id === 1) { m.loft(c, [[.17 + y, w * .94, z * .94], [.19 + y, w, z], [.29 + y, w + .005, z + .005], [.292 + y, w * .92, z * .92]], { n: 18, cap: 0, dbl: true }); for (let i = 0; i < 8; i++) { const t = i * PI / 4; m.cone(c, sin(t) * w * .97, .37 + y, cos(t) * z * .97, .06, .17); m.dot(lt(c, .5), sin(t) * w * .97, .465 + y, cos(t) * z * .97, .03); n.gem([0xff4a5a, 0x4ab0ff, 0x5ae08a][i % 3], sin(t) * w * 1.01, .24 + y, cos(t) * z * 1.01, .036); } }
    if (id === 2) n.ring(c, .58 + y, .24, .032);
    if (id === 3) both(d => k.tube([c, c, dk(c, .3)], [[d * .19, .27 + y, .05], [d * .27, .42 + y, .04], [d * .27, .54 + y, .07], [d * .21, .63 + y, .12]], [.075, .056, .035, .005], 7));
    if (id === 4) { k.loft(c, [[.13 + y, w - .005, z - .005], [.2 + y, w, z], [.3 + y, w * .84, z * .84], [.39 + y, w * .5, z * .5], [.42 + y, .02, .02]], { n: 18 }); k.ball(dk(c, .25), 0, .12 + y, z + .05, w * .62, .032, .22).rotation.x = .32; k.dot(WHITE, 0, .42 + y, 0, .03); }
    if (id === 5) { k.cyl(dk(c, .15), 0, .2 + y, 0, .55, .55, .03, false, 22); k.cyl(c, 0, .47 + y, 0, w * .84, w * .78, .52, false, 20); k.cyl(0xe0405e, 0, .27 + y, 0, w * .81, w * .8, .08, true, 20); }
    if (id === 6) B.ribbon(k, H, c);
    if (id === 7) { k.ring(0x4f9a4a, .17 + y, w * .92, .04); for (let i = 0; i < 9; i++) { const t = i * .698, x = sin(t) * w * .98, q = cos(t) * z * .98, col = i & 1 ? c : lt(c, .5); for (let j = 0; j < 5; j++) { const e = j * 1.257; k.ball(col, x + cos(t) * cos(e) * .055, .2 + y + sin(e) * .055, q - sin(t) * cos(e) * .055, .04, .04, .03); } k.dot(GOLD, x * 1.07, .2 + y, q * 1.07, .032); } }
    if (id === 8) { k.tube(dk(c, .3), [-1, -.7, -.35, 0, .35, .7, 1].map(u => [sin(u * PI / 2) * (w + .02), cos(u * PI / 2) * (H.ry + .05) + H.y0, 0]), .028, 7); both(d => { k.cyl(c, d * (w + .02), H.y0, 0, .12, .12, .09).rotation.z = PI / 2; k.cyl(INK, d * (w - .03), H.y0, 0, .1, .1, .03).rotation.z = PI / 2; n.band(lt(c, .3), d * (w + .07), H.y0, 0, .07, .012).rotation.y = PI / 2; }); }
    if (id === 9) { k.loft(c, [[.12 + y, .59, .55], [.14 + y, .6, .56], [.17 + y, .42, .39]], { n: 20 }); k.tube(c, [[0, .14 + y, 0], [0, .42 + y, -.03], [.03, .68 + y, -.1], [.12, .86 + y, -.2], [.24, .9 + y, -.3]], [.39, .27, .16, .08, .015], 14); k.loft(dk(c, .35), [[.17 + y, .39, .37], [.24 + y, .36, .345]], { n: 18, cap: 0 }); k.rbox(GOLD, 0, .21 + y, .37, .12, .11, .03, .012); for (const [a, b, q, r] of [[-.12, .42, .24, .05], [.1, .56, .16, .035]]) n.gem(0xffe27a, a, b + y, q, r).scale.z = .5; }
    if (id === 10) both(d => { const s = y; k.tube(c, [[d * .15, .28 + s, -.02], [d * .22, .42 + s, -.04], [d * .33, .53 + s, -.03], [d * .35, .72 + s, .02]], [.036, .032, .024, .006], 6); k.tube(c, [[d * .22, .42 + s, -.04], [d * .16, .54 + s, .02], [d * .17, .65 + s, .05]], [.026, .02, .005], 5); k.tube(c, [[d * .32, .52 + s, -.03], [d * .45, .58 + s, 0]], [.022, .005], 5); });
  }
  const butterfly = c => (b, n, m, d) => { const f = (col, x, y, w, h, z, a) => { b.ball(col, d * x, y, 0, w, h, z).rotation.z = d * a; }; f(INK, .42, .32, .47, .36, .014, .55); f(c, .42, .32, .41, .3, .02, .55); f(lt(c, .45), .36, .28, .22, .17, .026, .55); f(INK, .32, -.2, .32, .28, .014, -.6); f(dk(c, .15), .32, -.2, .27, .23, .02, -.6); f(lt(c, .6), .34, -.22, .11, .1, .026, 0); };
  // поверхности скина: одни и те же для готовой фигуры и для кисти в редакторе
  function skinSurf(r, R) {
    const P = R.P, H = R.H, as = R.B.arm, ls = R.B.leg, long = r.tp === 6 || r.tp === 9, top = r.tp;
    const arm = top === 0 || top === 5 && false ? ARM.bare : top === 6 ? ARM.robe : top === 7 ? ARM.plate : top === 1 || top === 5 || top === 8 || top === 9 ? ARM.short : ARM.long;
    const leg = r.lg === 0 ? LEG.bare : r.lg === 2 ? LEG.short : r.lg === 4 ? LEG.plate : LEG.long;
    return { b: () => round('b', P, 1.075, long ? .62 : .42, top === 0 ? .014 : top === 4 || top === 5 ? .05 : top === 7 ? .052 : top === 8 ? .042 : top === 3 ? .036 : .026), h: () => round('h', H, H.y0 + H.ry * .84, H.y0 - H.ry * .8, .0085, H.y0), al: () => tubeS('al', arm, 0, -.36, as), ar: () => tubeS('ar', arm, 0, -.36, as),
      ll: () => tubeS('ll', leg, 0, -.3, ls), lr: () => tubeS('lr', leg, 0, -.3, ls), s: () => round('s', skirtOf(r, P), top === 6 ? .58 : .6, top === 6 ? .16 : .32, .012), c: () => capeS(capeOf(P)), k: () => flatS('k', .185, 1.0, .64, -P.row(.8)[2] - .222) };
  }
  const skirtOf = (r, P) => r.tp === 6 ? skirtRows(P, .64, .1, .43, .4) : skirtRows(P, .66, .27, P.row(.5)[1] + .15, P.row(.5)[2] + .15);
  const capeOf = P => { const R = P.row(1.0)[1] + .02; return { R, z: R - P.row(.95)[2] - .05, y0: .16, y1: 1.1, flare: .2, arc: 1 }; };
  function spec(r) {
    const C = r.c.map(hex), nm = BLD[r.b], c2 = C[1], hair = C[2], E = C[5], shoe = C[7], bc = C[9], H0 = HEADS[r.h], fem = () => HR.sex() === 'f' && HR.FEM[nm] || HR.BUILDS[nm];
    const pants = r.lg === 0 ? 'L' : 'D', g = (n, k) => r.g ? n : k, S = { custom: 1, r, pal: [C[4], C[0], C[6]], build: nm, skin: 'L', hip: pants, ink: C[3], eyes: EYE[r.ey], H: H0, eye: {}, fit: { cube: r.b === 5 && r.h === 4 } };
    if (r.ey === 5) S.eye.y = .03; if (r.h === 4) S.eye.yaw = 0; if (r.h === 2) S.eye.x = .165; if (r.h === 5) Object.assign(S.eye, { x: .17, y: .04 });
    S.brow = r.hr && [0, 1, 2, 4, 8].includes(r.ey) ? { c: dk(hair, .15) } : null;
    const HP = HR.skullProf(H0), mz = (y, z) => ({ y, z: HP.z(0, y) + z }), nz = r.ns;
    S.mouth = r.mo === 2 || nz === 5 || r.fc === 8 || r.fc === 3 && false ? null : { k: r.mo ? 'cat' : 'smile', ...(nz === 2 ? mz(-.155, .05) : nz === 3 ? { ...mz(-.165, .118), z: HP.z(0, -.12) + .108 } : nz === 4 ? mz(-.18, .012) : {}) };
    if (nz >= 2) S.fit.nose = HP.z(0, -.05) + [0, 0, .04, .1, .09, .14, .2][nz];
    const surf = () => skinSurf(r, { P: fem().P, H: HR.skullProf(H0), B: fem() }), live = Craft.live; S.sur = {};
    const lay = (K, k, s, kits) => { const w = r.p && r.p[s]; if (!w && !live) return; const q = surf()[s](), Q = kits ? drape(q, kits) : q; if (live) S.sur[s] = () => Q; ink(K, r, s, Q); };
    S.head = (k, H, n, m) => {
      mark(k.skull('L', H, r.h === 4 ? 24 : 16)); const e = r.er;
      if (nz === 1) k.ball('L-.12', 0, -.045, H.z(0, -.045) + .004, .032, .026, .03);
      if (nz === 2) { B.snout(k, H, { c: c2, w: .105, h: .062, d: .05, nose: 0xff7a94, nw: .034 }); B.whisk(k, H, dk(c2, .5)); } if (nz === 3) B.snout(k, H, { c: c2, w: .155, h: .115, d: .12, y: -.12, nw: .058, up: .065 });
      if (nz === 4) { const z = H.z(0, -.07); k.cyl(c2, 0, -.07, z + .03, .1, .115, .12).rotation.x = PI / 2; both(d => k.ball(dk(c2, .4), d * .036, -.07, z + .09, .018, .028, .01)); }
      if (nz === 5) { const u = k.cone(c2, 0, -.055, H.z(0, -.05) + .065, .085, .17, .012); u.rotation.x = PI / 2; u.scale.set(1, 1, .55); k.ball(dk(c2, .2), 0, -.1, H.z(0, -.1) + .02, .058, .018, .05); }
      if (nz === 6) k.tube(0xff8a2a, [[0, -.04, H.z(0, -.04) - .02], [0, -.045, H.rz + .14], [0, -.035, H.rz + .25]], [.055, .036, .004], 7);
      if (e === 1) both(d => { const x = H.at(PI / 2 * d, -.03)[0]; k.ball('L', x + d * .012, -.03, -.01, .042, .075, .06); k.ball('L-.16', x + d * .043, -.03, .012, .016, .042, .034); });
      if (e === 6) both(d => { const q = k.cone('L', d * (H.rx + .04), .03, -.02, .07, .27, .004); q.rotation.z = -d * 1.05; q.scale.z = .5; const w = k.cone('L-.18', d * (H.rx + .03), .025, .005, .035, .17, .003); w.rotation.z = -d * 1.05; w.scale.z = .4; });
      if (r.fc === 1) both(d => k.patch(0xff93a4, H, d * H.rx * .62, -.095, .058, .036, { off: .006, n: 10, m: 2 }));
      if (r.fc === 2) for (const x of [-.2, -.155, -.11, .11, .155, .2]) k.dot('L-.25', x, -.07 - (abs(x) * 100 % 2 < 1 ? .022 : 0), H.z(x, -.08) + .004, .009);
      if (r.fc === 3) B.beard(k, H, hair, .26, .25); if (r.fc === 4) both(d => k.tube(hair, [[d * .01, -.1, H.z(0, -.1) + .03], [d * .09, -.105, H.z(.09, -.1) + .04], [d * .17, -.08, H.z(.17, -.09) + .036], [d * .21, -.02, H.z(.21, -.04) + .036]], [.028, .036, .022, .004], 6));
      if (r.fc === 9) { k.tube(dk('L', .35), [[.1, .17, H.z(.1, .17) + .008], [.17, .05, H.z(.17, .05) + .008], [.21, -.09, H.z(.21, -.09) + .008]], .01, 4); for (const [x, y] of [[.13, .12], [.2, -.03]]) k.box(dk('L', .35), x, y, H.z(x, y) + .012, .055, .012, .008).rotation.z = .5; }
      const y = H.y0, f = r.hr; if (f === 1 || f === 2) k.hair(hair, H, B.line(.5, .16, -.6)); if (f === 3) k.hair(hair, H, B.line(.5, -.45, -.95, .05), { th: .06 }); if (f >= 4 && f <= 7) k.hair(hair, H, B.line(.5, f === 4 ? -.1 : .05, f === 4 ? -.95 : -.8, .08, f === 5 ? .1 : 0), { th: .036 });
      if (f === 8) k.hair(dk(hair, .3), H, B.line(.6, .1, -.5, .02), { th: .008 }); if (f === 9) k.hair(hair, H, B.line(.45, .0, -.7, .05), { th: .035 }); if (f === 10) k.hair(hair, H, B.line(.5, .1, -.7, .14), { th: .034 });
      lay(g(n, k), k, 'h', [k]);
    };
    S.hair = (k, H, n) => { ears(k, n, H, r.er, c2); const f = r.hr, L2 = (t, u, d, l, q, z) => B.lock(k, hair, H, t, u, d, l, q, z);
      if (f === 1) L2(.3, .82, [.5, .15, .75], .17, .075, -.07); if (f === 2) { L2(-.35, .86, [-.5, .5, .7], .2, .085, -.05); L2(.1, .9, [.35, .75, .55], .27, .1, -.03); L2(.75, .78, [.9, .35, .35], .19, .075, -.05); L2(2.6, .8, [.1, .6, -.8], .17, .08, -.06); }
      if (f === 4 || f === 5) L2(-.4, .8, [-.55, -.2, .6], .2, .07, -.07); if (f === 8) for (let i = 0; i < 8; i++) { const t = .75 - i * .36, l = .4 - abs(i - 2.5) * .035; k.spike(i & 1 ? hair : lt(hair, .22), 0, H.y0 + (H.ry - .05 + l * .3) * cos(t), (H.rz - .045 + l * .3) * sin(t), [0, cos(t), sin(t) + .08], .12, l).scale.x = .5; }
      if (f === 9) curls(k, H, hair); if (f === 10) for (let i = 0; i < 16; i++) { const t = i * 2.4, u = .3 + (i * .618 % 1) * .62, p = H.at(t, H.y0 + H.ry * u, -.01); k.spike(i & 1 ? hair : lt(hair, .12), p[0] * 1.12, p[1] + .05, p[2] * 1.12, [p[0], u * .8, p[2]], .085, .24); } };
    S.long = (k, H) => { const f = r.hr; if (f === 3) both(d => k.tube(hair, [[d * H.rx * .92, .06, .1], [d * (H.rx + .03), -.12, .1], [d * H.rx * .96, -.27, .13]], [.06, .075, .03], 7)); if (f >= 4 && f <= 7) B.tress(k, H, hair, ['free', 'tail', 'pigs', 'bun'][f - 4]); };
    if (r.fc >= 5 && r.fc <= 8) { S.mask = 1; S.face = (k, H, n, m) => { const ex = S.eye.x || .145, ey = S.eye.y || .025, z = H.z(ex, ey) + .04;
      if (r.fc === 5) { both(d => { k.band(INK, d * ex, ey, z, .1, .013); k.box(INK, d * (H.rx * .82), ey + .02, z - .12, .015, .02, .26); }); k.box(INK, 0, ey + .02, z + .004, ex * 2 - .18, .018, .015); }
      if (r.fc === 6) { both(d => { k.rbox(0x14121c, d * ex, ey, z, .2, .13, .03, .012); k.box(0x6a7ab0, d * ex - .035, ey + .03, z + .017, .07, .016, .004).rotation.z = .5; k.box(0x14121c, d * (H.rx * .84), ey + .02, z - .12, .02, .026, .28); }); k.box(0x14121c, 0, ey + .045, z, .52, .026, .026); }
      if (r.fc === 7) { k.patch(0x1a1424, H, ex, ey, .1, .11, { off: .03 }); k.tube(0x1a1424, [[ex + .06, ey + .07, H.z(ex + .06, ey + .07) + .016], [0, .15, H.z(0, .15) + .016], [-.2, .2, H.z(-.2, .2) + .03]], .013, 4); }
      if (r.fc === 8) { const a = (y, o) => { const q = H.row(y); return [y, q[1] + o, q[2] + o, q[3] || 0]; }, y0 = H.y0; k.loft(E, [a(y0 - H.ry * .93, .012), a(y0 - H.ry * .7, .02), a(y0 - H.ry * .4, .022), a(y0 - H.ry * .17, .02)], { n: 18, q: H.q, cap: 1 }); both(d => k.tube(dk(E, .15), [[d * .03, .0, -H.rz - .01], [d * .1, -.1, -H.rz - .1], [d * .16, -.26, -H.rz - .12]], [.035, .04, .01], 5)); } }; }
    if (r.hd) S.top = (k, H, n, m) => headgear(k, n, m, H, r.hd, C[8]);
    S.body = (k, P, n, m) => {
      const t = r.tp, i0 = k.items.length, paint = s => lay(g(n, k), k, s, s === 'c' || s === 'k' ? null : s === 's' ? [{ items: k.items.filter(o => o.skirt) }].map(q => (q.items.forEach(o => { o.sh = 1; }), q)) : [{ items: k.items.filter(o => !o.skirt) }, m]);
      if (t === 0) { mark(k.loft('L', P.rows, { q: P.q, cap: 1, n: 16 }), k.patch(c2, P, 0, .72, P.row(.72)[1] * .68, .27, { off: .012 })); if (r.lg) { const R = P.rows.filter(q => q[0] < .53); k.loft('D', [...R.map(q => [q[0], q[1] + .012, q[2] + .012]), [.53, P.row(.53)[1] + .014, P.row(.53)[2] + .014]], { q: P.q, cap: 1 }); } }
      else if (t === 1 || t === 2 || t === 3) { B.humanBody(k, P, { shirt: 'B', trim: t === 3 ? 'B-.2' : E, pants, collar: t === 3 ? 0 : E, hem: t === 1 ? .47 : .43 }); if (t === 2) k.hoop(E, P, 1.09, .05, .03);
        if (t === 3) { k.tube('B-.14', [[-.22, 1.1, -.12], [-.24, 1.09, .1], [-.1, 1.02, .24], [.1, 1.02, .24], [.24, 1.09, .1], [.22, 1.1, -.12]].map(([x, y, z]) => [x * P.row(1)[1] / .32, y, z * P.row(1)[2] / .238]), [.07, .075, .06, .06, .075, .07], 7); k.ball('B-.14', 0, 1.02, -P.row(1)[2] - .01, .22, .13, .11); both(d => k.tube(E, [[d * .06, 1.0, P.z(.06, 1) + .055], [d * .07, .9, P.z(.07, .9) + .04], [d * .065, .8, P.z(.07, .8) + .034]], .012, 5)); if (!r.p?.b) k.patch('B-.22', P, 0, .6, .19, .1, { off: .035, n: 6, m: 3 }); } }
      else if (t === 4 || t === 5) { B.humanBody(k, P, { shirt: E, trim: dk(E, .15), pants, collar: 0 }); const vs = k.vest('B', P, { y0: t === 4 ? .44 : .5, y1: 1.12, gap: .45, gap1: .48, off: .036, flare: t === 4 ? .03 : 0, trim: 'B+.2' }); mark(vs); both(d => { k.rbox('B+.12', d * .2, 1.0, P.z(.2, 1) + .05, .1, .1, .03, .01).rotation.z = d * .6; }); if (t === 4) k.loft('B-.15', [[1.04, P.row(1.05)[1] - .03, P.row(1.05)[2] + .02, -.02], [1.12, .24, .22, -.03], [1.17, .22, .21, -.035]], { n: 16, cap: 0, dbl: true }); k.hoop(dk('D', .4), P, .5, .06, .024); }
      else if (t === 6 || t === 9) { B.hips(k, P, pants); B.neckOf(k, P); B.coat(k, P, .6, t === 6 ? 1.12 : 1.09, 'B'); if (t === 9) both(d => k.ball(E, d * .06, 1.05, P.z(.06, 1.05) + .035, .055, .035, .025)); skirtOn(k, skirtOf(r, P), 'B', E).skirt = 1; k.hoop(E, P, .645, .06, .028); if (t === 6) k.rbox(GOLD, 0, .645, P.z(0, .645) + .034, .11, .085, .03, .012); paint('s'); }
      else if (t === 7) { B.hips(k, P, pants); B.neckOf(k, P); const w = (y, o) => { const q = P.row(y); return [y, q[1] + o, q[2] + o]; }; mark(m.loft(C[4], [w(.5, .02), w(.6, .04), w(.8, .045), w(.95, .045), w(1.04, .02), w(1.1, -.0)], { q: 2.8, n: 18 })); m.loft(E, [w(1.05, .03), w(1.09, .03), [1.16, .2, .19], [1.17, .17, .16]], { n: 16, cap: 0, dbl: true }); m.hoop(E, P, .53, .075, .05); n.gem(E, 0, .9, P.z(0, .9) + .055, .06); both(d => m.tube(E, [[d * .02, .74, P.z(0, .74) + .05], [d * .15, .83, P.z(.15, .83) + .05], [d * .22, 1.0, P.z(.22, 1) + .05]], [.014, .024, .01], 5)); }
      else if (t === 8) { B.humanBody(k, P, { shirt: E, pants: 'B', collar: dk(E, .2) }); mark(B.coat(k, P, .44, .72, 'B', .022, 'B-.2'), k.rbox('B', 0, .82, P.z(0, .82) + .018, .32, .28, .03, .012)); both(d => { k.tube('B', [[d * .14, .94, P.z(.14, .94) + .02], [d * .19, 1.05, P.z(.19, 1.05) + .03], [d * .18, 1.1, .0], [d * .16, 1.0, -P.row(1)[2] - .012], [d * .1, .72, -P.row(.72)[2] - .016]], .034, 5); m.dot(GOLD, d * .13, .935, P.z(.13, .935) + .045, .028); }); if (!r.p?.b) k.rbox('B-.18', 0, .8, P.z(0, .8) + .036, .18, .12, .02, .008); }
      else { B.humanBody(k, P, { shirt: 'B', pants, collar: 0, trim: 'B-.2', hem: .42 }); k.flat(WHITE, [[-.09, 1.08], [.09, 1.08], [0, .74]], P.z(0, .92) + .004, .02); both(d => { k.rbox('B-.25', d * .105, .95, P.z(.1, .95) + .012, .05, .3, .02, .008).rotation.z = -d * .3; k.ball(E, d * .055, 1.05, P.z(.05, 1.05) + .03, .055, .035, .025); }); k.dot(E, 0, 1.05, P.z(0, 1.05) + .04, .025); for (const y of [.6, .69]) m.dot(GOLD, 0, y, P.z(0, y) + .024, .016); }
      if (t && t !== 7) mark(k.items[i0]); // бёдра под подолом
      if ([1, 2, 3, 4, 5, 8, 10].includes(t)) mark(k.items[i0 + 2]); if (t === 6 || t === 9) mark(k.items[i0 + 2]);
      paint('b');
    };
    const round16 = k => k.items.forEach((o, i) => { if (!o.limb) return; const l = o.limb; l.o = { ...l.o, n: 16 }; const q = k.loft(l.c, l.rows, { q: 2.1, ...l.o }); k.items.pop(); q.limb = l; k.items[i] = mark(q); }); // глаже: рисунок ровно ложится
    S.arm = (k, d, n, m) => { const s = fem().arm, t = r.tp;
      if (t === 0) B.bareArm(k, s, 'L'); else if (t === 6) { k.limb('B', [[.05, .036, .038], [.03, .076, .078], [-.02, .102, .104], [-.2, .112, .114], [-.34, .15, .15], E, [-.341, .162, .162], [-.385, .164, .164], 'L', [-.375, .06, .062], [-.4, .06, .062]].map(q => Array.isArray(q) ? [q[0], q[1] * s, q[2] * s] : q)); B.hand(k, 'L', s < 1 ? .95 : 1); }
      else if (t === 7) { k.limb('D', [[.03, .08 * s, .08 * s], [-.4, .072 * s, .072 * s]]); mark(m.ball(C[4], d * .03, .03, 0, .17 * s, .14, .18 * s)); m.cyl(E, d * .03, -.05, 0, .165 * s, .165 * s, .025); mark(m.cyl(C[4], 0, -.34, 0, .125 * s, .09 * s, .15)); m.cyl(E, 0, -.265, 0, .13 * s, .13 * s, .022); mark(k.cyl(C[4], 0, -.17, 0, .105 * s, .1 * s, .16)); B.hand(k, dk(C[4], .25), 1.04); }
      else { const short = t === 1 || t === 5 || t === 8 || t === 9; B.humanArm(k, { s, sleeve: t === 5 || t === 8 ? E : 'B', cuff: t === 4 || t === 3 ? 'B-.2' : t === 10 ? WHITE : t === 5 || t === 8 ? dk(E, .15) : E, len: short ? .19 : .33, puff: t === 9 ? .012 : t === 3 ? .008 : 0 }); }
      round16(k); lay(g(n, k), k, d < 0 ? 'al' : 'ar', [k, m]); };
    S.leg = (k, d, n, m) => { const s = fem().leg, p = r.lg, ft = r.ft, high = ft === 2 ? .22 : 0, boot = ft === 0 ? 'L' : shoe, sole = ft === 0 ? 'L-.12' : ft === 1 ? WHITE : dk(shoe, .45), toe = ft === 1 ? WHITE : 0, base = { s, boot, sole, toe, high };
      if (ft === 4) B.beastLeg(k, { s, fur: pants === 'D' ? 'D' : 'L', end: 'L', toes: c2 }); else if (p === 0) B.humanLeg(k, { ...base, pants: 'L', cuff: 'L', len: .3 }); else if (p === 2) B.humanLeg(k, { ...base, pants: 'D', cuff: 'D-.18', skin: 'L', len: .15 }); else B.humanLeg(k, { ...base, pants: 'D', cuff: 'D-.2' });
      if (p === 3) k.box(E, d * .12 * s, -.13, 0, .014, .3, .045); if (p === 4) { mark(m.cyl(C[6], 0, -.07, 0, .135 * s, .125 * s, .17)); m.ball(E, 0, -.17, .08, .08, .08, .06); mark(m.cyl(C[6], 0, -.27, 0, .12 * s, .13 * s, .14)); }
      round16(k); lay(g(n, k), k, d < 0 ? 'll' : 'lr', [k, m]); };
    const b = r.bk; if (b && b < 5 || b > 7) S.back = (k, P, n) => {
      if (b === 1) B.tailUp(k, bc, [.062, .05], P, { len: .36, up: .72, curl: .02 }); if (b === 2) B.tailUp(k, bc, [.07, .05, .12], P, { len: .5, up: .35, tip: c2, n: 8 });
      if (b === 3) { B.tailUp(k, bc, [.17, .035], P, { y: .44, len: .72, up: .12, w: .06 }); const z = -P.row(.44)[2] + .04; for (const u of [.3, .5, .7]) k.spike(E, sin(u * 3) * .06, .44 + .12 * u * u + .1, z - .72 * sin(u * 1.7), [0, 1, -.4], .05, .14); for (const y of [.98, .8, .64]) k.spike(E, 0, y, -P.row(y)[2] - .03, [0, .3, -1], .06, .16); }
      if (b === 4) { const q = capeOf(P); B.cloakOn(k, bc, dk(bc, .3), P, q); lay(g(n, k), k, 'c'); }
      if (b === 8) { const z = -P.row(.8)[2] - .11; k.rbox(bc, 0, .82, z, .42, .46, .22, .05); k.rbox(dk(bc, .2), 0, 1.02, z - .005, .4, .12, .22, .03); if (!r.p?.k) { k.rbox(dk(bc, .12), 0, .73, z - .12, .26, .18, .05, .02); k.box(GOLD, 0, .82, z - .15, .04, .03, .012); } both(d => k.tube(dk(bc, .3), [[d * .17, 1.03, z + .1], [d * .2, 1.1, 0], [d * .2, .98, P.z(.2, .98) + .03], [d * .22, .7, P.z(.22, .7) + .02], [d * .24, .62, .02]], .024, 5)); lay(g(n, k), k, 'k'); }
      if (b === 9) { const z = -P.row(.75)[2]; k.ball(bc, 0, .78, z - .02, .36, .4, .2); k.band(dk(bc, .35), 0, .78, z + .01, .36, .04).scale.y = 1.1; for (const [x, y] of [[0, 0], [.17, .16], [-.17, .16], [.17, -.16], [-.17, -.16], [0, .28], [0, -.28]]) k.ball(lt(bc, .22), x, .78 + y, z - .02 - .2 * Math.sqrt(max(.05, 1 - (x / .36) ** 2 - (y / .4) ** 2)), .075, .08, .03); } };
    if (b >= 5 && b <= 7) S.extra = (a, M) => M.wings(0, b === 5 ? M.feather([bc, lt(bc, .3), lt(bc, .6)], .95) : b === 6 ? M.bat(bc, dk(bc, .4), .95) : butterfly(bc));
    return S;
  }

  // ---------- одежда ----------
  let cur = null; const M = {}; // материалы игры: обычный, светящийся, блестящий
  const put = (p, G) => { for (const k of ['b', 'n', 'm']) if (G[k]) { G[k].keep = false; const o = new T.Mesh(G[k], M[k]); o.castShadow = o.receiveShadow = k !== 'n'; p.add(o); } return p; };
  const cook = (p, f) => { cur = p; return put(p, HR.cook(f)); }, group = p => { const g = new T.Group(); p.add(g); return g; };
  const SLEEVE = [[.0, .124], [-.27, .121], [-.36, .118]], TROU = [[.0, .14], [-.1, .141], [-.3, .138]], WIDE = [[.0, .141], [-.1, .148], [-.3, .172]];
  // поверхность одежды по меркам фигуры a: те же для вещи и для кисти
  function clothProf(q) { const { P, blob } = q, Y = y => blob ? .22 + (y - .44) * .55 : y, ys = blob ? Array.from({ length: 9 }, (_, i) => .44 + i * .085) : [.44, ...P.rows.map(r => r[0]).filter(y => y > .46 && y < 1.1), 1.11]; const R = new HR.Prof(ys.map(y => { const r = P.row(Y(y)); return [Y(y), r[1] + .034, r[2] + .032, r[3] || 0]; }), P.q); R.Y = Y; return R; }
  const HATS = { 0: [[.12, .372], [.24, .345], [.36, .26], [.44, .13]], 1: [[.2, .376], [.3, .34], [.4, .24], [.47, .1]], 2: [[.18, .36], [.3, .325], [.38, .29]], 3: [[.22, .325], [.45, .335], [.68, .347]], 6: [[.14, .392], [.24, .365], [.36, .28], [.45, .14]], 7: [[.2, .372], [.4, .27], [.6, .17], [.72, .11]] };
  function clothSurf(r, a) {
    const q = a.fit, ls = max(1, q.ls), as = max(.92, q.as), CP = clothProf(q);
    return { b: () => round('b', CP, CP.Y(1.075), CP.Y(r.m === 6 ? .62 : .47), r.m === 4 || r.m === 5 ? .022 : r.m === 7 ? .03 : .012), al: () => tubeS('al', SLEEVE, 0, -.36), ar: () => tubeS('ar', SLEEVE, 0, -.36), ll: () => tubeS('ll', r.m === 2 ? WIDE : TROU, 0, -.3), lr: () => tubeS('lr', r.m === 2 ? WIDE : TROU, 0, -.3),
      s: () => round('s', clothSkirt(r, q), r.k === 'top' ? .6 : .54, .32, .012), c: () => capeS(clothCape(q)), k: () => r.m === 5 ? flatS('k', .27, 1.16, .56, -P0(q) - .165) : flatS('k', .19, 1.0, .62, -P0(q) - .262), d: () => { const [U, V] = L.GRID.d, R = HATS[r.m] || HATS[0], y0 = R[0][0], y1 = R[R.length - 1][0], RR = [...R].reverse(); return { U, V, at: (u, v) => { const y = lerp(y1, y0, v / V), t = -PI + u / U * PI * 2, w = table(RR, y) + .008; return [sin(t) * w, y, cos(t) * w]; } }; } };
  }
  const P0 = q => q.P.row(q.blob ? .47 : .85)[2] + q.on;
  const clothSkirt = (r, q) => { const { P } = q, y1 = r.k === 'top' ? .66 : .57, a = P.row(q.blob ? .3 : .5); return skirtRows({ row: () => [0, P.row(q.blob ? .3 : y1)[1] + .024, P.row(q.blob ? .3 : y1)[2] + .024] }, y1, .27, a[1] + .19, a[2] + .19); };
  const clothCape = q => { const R0 = max(.36, q.wide) + .02; return { R: R0 + .04, z: R0 * .82 - P0(q) + .02 - .02, y0: .14, y1: q.blob ? .7 : 1.18, flare: .22, arc: .95 }; };
  function dress(a, ag, r, t) { a.sur = {}; // t — «портной» игры: мерки и крепления
    const C = r.c.map(hex), [c, e, f] = C, on = i => r.x >> i & 1, q = a.fit, sur = clothSurf(r, a), pick = (k, n) => r.g ? n : k, paint = (k, n, s, ...o) => { if (!Craft.live && !r.p?.[s]) return; const q0 = sur[s](), Q = o.length ? drape(q0, [{ items: o.filter(Boolean).map(i => mark(i)) }]) : q0; if (Craft.live) a.sur[s] = { S: Q, p: cur }; ink(pick(k, n), r, s, Q); }, m0 = r.m;
    const arms = fn => { if (!q.blob) a.arms.forEach((p, i) => { const d = i ? a.hs : -a.hs, g = group(p); cook(g, (k, n, m) => fn(k, n, m, d)); g.scale.set(max(.92, q.as), 1, max(.92, q.as)); a.limbs.push(g); }); }, legs = fn => { if (!q.blob && !a.float) a.legs.forEach((p, i) => { const g = group(p); cook(g, (k, n, m) => fn(k, n, m, i ? 1 : -1)); g.scale.set(max(1, q.ls), 1, max(1, q.ls)); a.limbs.push(g); }); };
    if (r.k === 'top') {
      const P = clothProf(q), Y = P.Y, metal = m0 === 7;
      cook(group(ag), (k, n, m) => { const K = metal ? m : k, R = P.rows, w = (y, o) => { const s = P.row(Y(y)); return [Y(y), s[1] + o, s[2] + o, s[3] || 0]; }, z = (x, y) => P.z(x, Y(y)), open = m0 === 4 || m0 === 5, dress = m0 === 6, sh = [];
        if (open) { sh.push(k.loft(e, [...R, [Y(1.125), P.row(Y(1.1))[1] - .07, P.row(Y(1.1))[2] - .06]], { q: P.q, n: 20, cap: 0 })); sh.push(q.blob ? k.loft(c, R.map(s => [s[0], s[1] + .014, s[2] + .014]), { q: P.q, n: 20, cap: 0 }) : k.vest(c, P, { y0: m0 === 4 ? .44 : .5, y1: 1.1, gap: .42, gap1: .46, off: .016, flare: .02, trim: lt(c, .2) })); }
        else { const y0 = dress ? .6 : .46, S = R.filter(s => s[0] >= Y(y0) - .001); sh.push(K.loft(c, [w(y0, -.012), w(y0, .002), ...S, [Y(1.125), P.row(Y(1.1))[1] - .07, P.row(Y(1.1))[2] - .06]], { q: P.q, n: 20, cap: 0 })); if (!dress) sh.push(K.loft(e, [w(y0 - .005, .004), w(y0 + .04, .005)], { q: P.q, n: 20, cap: 0 })); }
        const col = m0 === 1 ? 0 : e; if (col && !open && !q.blob) { const s = P.row(1.1); K.loft(col, [[1.085, s[1] + .004, s[2] + .004], [1.12, s[1] - .035, s[2] - .03], [1.15, s[1] - .075, s[2] - .065], [1.14, s[1] - .1, s[2] - .09]], { n: 16, cap: 0, dbl: true }); }
        if (m0 === 3 && !q.blob) { const s = P.row(1), x = s[1] / .354, zz = s[2] / .27; k.tube(dk(c, .14), [[-.22, 1.12, -.12], [-.25, 1.11, .1], [-.1, 1.04, .26], [.1, 1.04, .26], [.25, 1.11, .1], [.22, 1.12, -.12]].map(p => [p[0] * x, p[1], p[2] * zz]), [.07, .075, .06, .06, .075, .07], 7); k.ball(dk(c, .14), 0, 1.03, -s[2] - .01, .23, .14, .12); both(d => k.tube(e, [[d * .06, 1.0, z(.06, 1) + .05], [d * .07, .9, z(.07, .9) + .03], [d * .065, .8, z(.07, .8) + .024]], .012, 5)); }
        if (m0 === 4 && !q.blob) k.loft(dk(c, .15), [[1.06, P.row(1.05)[1] - .05, P.row(1.05)[2] - .02, -.02], [1.14, .25, .23, -.03], [1.19, .235, .22, -.035]], { n: 16, cap: 0, dbl: true });
        if (dress) { if (q.blob) k.loft(c, [[.3, .5, .48], [.2, .56, .54]], { n: 20, cap: 0, dbl: true }); else { paint(k, n, 's', skirtOn(k, clothSkirt(r, q), c, e)); } k.hoop(e, P, Y(.64), .055, .012); }
        if (metal) { m.hoop(e, P, Y(.52), .07, .02); m.hoop(e, P, Y(1.06), .04, .012); n.gem(f, 0, Y(.88), z(0, .88) + .035, .07); both(d => m.tube(e, [[d * .02, Y(.7), z(0, .7) + .016], [d * .16, Y(.8), z(.16, .8) + .018], [d * .23, Y(.98), z(.23, .98) + .018]], [.014, .026, .01], 5)); }
        if (on(0)) { const o = open ? .035 : .012; k.rbox(f, .15, Y(.88), z(.15, .88) + o, .12, .1, .022, .008).rotation.y = .4; k.rbox(dk(f, .2), .15, Y(.925), z(.15, .925) + o + .006, .125, .028, .022, .008).rotation.y = .4; }
        if (on(1)) for (const y of [.58, .7, .82, .94]) k.ball(f, 0, Y(y), z(0, y) + .012, .024, .024, .014);
        if (on(2)) { for (const y of [.5, .6, .7, .8, .9, 1.0]) m.box(f, 0, Y(y), z(0, y) + .008, .022, .1, .014); m.box(f, 0, Y(1.0), z(0, 1.0) + .02, .04, .06, .016); }
        if (on(4)) { const s = P.row(Y(1.08)); k.ring(f, Y(1.13), 1, .055 / s[1]).scale.set(s[1] - .03, s[2] - .02, s[1]); k.tube(f, [[.12, Y(1.1), z(.12, 1.05) + .03], [.15, Y(.95), z(.15, .95) + .05], [.15, Y(.72), z(.15, .72) + .045]], [.055, .06, .06], 6); k.box(lt(f, .35), .15, Y(.76), z(.15, .76) + .1, .125, .03, .01); }
        if (on(5)) { k.hoop(dk(f, .1), P, Y(.56), .07, .022); m.rbox(GOLD, 0, Y(.56), z(0, .56) + .026, .13, .1, .03, .012); }
        paint(k, n, 'b', ...sh); });
      if (m0 !== 1 && m0 !== 5) arms((k, n, m, d) => { const long = m0 === 2 || m0 === 3 || m0 === 4 || m0 === 7, e0 = long ? -.42 : -.2, K = metal ? m : k, sh = K.loft(c, [[.1, .012, .012], [.092, .061, .061], [.062, .107, .107], [.005, .122, .122], [-.13, .121, .121], [e0 + .05, long ? .113 : .124, long ? .113 : .124], m0 === 4 ? dk(c, .2) : e, [e0 + .049, long ? .12 : .128, long ? .12 : .128], [e0, long ? .118 : .13, long ? .118 : .13]], { n: 16, cap: 0, dbl: true });
        if (m0 === 6) k.ball(c, 0, -.02, 0, .15, .12, .15); if (metal) { m.ball(e, d * .02, .05, 0, .17, .12, .18); m.ball(c, d * .025, .09, 0, .13, .1, .14); }
        if (on(3)) { k.rbox(f, d * .03, .1, 0, .2, .035, .15, .012); for (let i = 0; i < 5; i++) k.box(f, d * .13, .06, -.06 + i * .03, .012, .07, .018); }
        paint(k, n, d < 0 ? 'al' : 'ar', sh); });
    }
    if (r.k === 'legs') {
      const metal = m0 === 4, { P } = q; if (!q.blob && !(a.wearBody && m0 !== 3)) cook(group(ag), (k, n, m) => { const K = metal ? m : k, ys = P.rows.map(s => s[0]).filter(y => y < .56); if (!a.wearBody) { K.loft(c, [...ys, .57].map(y => { const s = P.row(y); return [y, s[1] + .027, s[2] + .027, s[3] || 0]; }), { q: P.q, n: 20, cap: 1 }); const s = P.row(.56); K.loft(e, [[.535, s[1] + .02, s[2] + .02], [.536, s[1] + .036, s[2] + .036], [.585, s[1] + .034, s[2] + .034], [.586, s[1] + .01, s[2] + .01]], { q: P.q, n: 20, cap: 0 }); } if (m0 === 3) { paint(k, n, 's', skirtOn(k, clothSkirt(r, q), c, e)); if (on(0)) { const Q = clothSkirt(r, q); for (const y of [.36, .43]) k.hoop(f, Q, y, .022, .01, 20); } } });
      if (m0 !== 3) legs((k, n, m, d) => { const K = metal ? m : k, len = m0 === 1 ? .19 : .36, wd = m0 === 2 ? 1.22 : 1, sh = K.loft(c, [[.06, .09, .09], [.01, .136, .136], [-.1, lerp(.136, .136 * wd, .4), lerp(.136, .136 * wd, .4)], [.02 - len, .134 * wd, .134 * wd]], { n: 16, cap: 0, dbl: true });
        if (on(0)) k.box(f, d * .139 * (1 + (wd - 1) * .5), .02 - len / 2, 0, .014, len - .03, .045).rotation.z = (wd - 1) * d * .14; if (on(1) && len > .3) k.rbox(f, 0, -.15, .135, .15, .13, .03, .012); if (on(2)) { k.rbox(f, d * .145, -.11, 0, .03, .11, .12, .012); k.rbox(dk(f, .2), d * .15, -.065, 0, .032, .03, .13, .01); } if (on(3)) k.cyl(e, 0, .035 - len, 0, .142 * wd, .144 * wd, .05, false, 14);
        if (metal) { m.ball(e, 0, -.14, .11, .08, .085, .055); m.cyl(e, 0, -.29, 0, .15, .155, .07, false, 12); n.gem(f, 0, -.14, .17, .028); } paint(k, n, d < 0 ? 'll' : 'lr', sh); });
    }
    if (r.k === 'feet') legs((k, n, m, d) => { const glow = on(3) ? n : k; k.ball(c, 0, -.335, .055, .135, m0 === 3 ? .09 : .083, m0 === 2 ? .195 : .2); glow.rbox(on(3) ? lt(e, .2) : e, 0, -.392, .05, .25, m0 === 4 ? .05 : .035, .37, .012);
      if (m0 === 0) { k.cyl(c, 0, -.27, -.02, .136, .136, .1, false, 12); k.ball(e, 0, -.35, .2, .1, .055, .07); } if (m0 === 1) { k.cyl(c, 0, -.21, -.01, .16, .142, .24, false, 12); k.cyl(e, 0, -.1, -.01, .168, .168, .035, false, 12); } if (m0 === 2) { k.cyl(c, 0, -.25, -.01, .145, .14, .14, false, 12); k.cyl(f, 0, -.185, -.01, .15, .15, .025, false, 12); k.ball(dk(c, .2), 0, -.345, .18, .105, .07, .08); }
      if (m0 === 3) { k.ball(lt(c, .3), 0, -.27, -.02, .13, .05, .13); both(s => { k.ball(c, s * .055, -.22, .1, .035, .09, .025).rotation.set(-.4, 0, -s * .2); k.dot(INK, s * .05, -.3, .235, .018); }); k.dot(f, 0, -.33, .262, .022); } if (m0 === 4) { k.cyl(c, 0, -.265, -.02, .138, .135, .11, false, 12); both(s => k.box(f, s * .127, -.33, .06, .014, .03, .17).rotation.x = .3); k.ball(e, 0, -.34, .2, .1, .05, .06); }
      if (on(0)) for (const z of [.07, .115, .16]) k.box(m0 === 4 ? WHITE : f, 0, -.262 - (z - .07) * .42, z + .012, .12, .014, .022); if (on(1)) { m.rbox(GOLD, 0, -.275, .13, .11, .08, .025, .01); k.box(c, 0, -.275, .144, .055, .035, .006); } if (on(2)) for (let i = 0; i < 4; i++) k.ball(i & 1 ? WHITE : lt(f, .6), d * (.16 + i * .012), -.2 + i * .045, -.09 - i * .025, .022, .045, .14 - i * .018).rotation.x = .5 + i * .18; });
    if (r.k === 'head') cook(t.headG(), (k, n, m) => {
      if (m0 === 0) { k.dome(c, 0, .1, 0, .37, .5); k.ball(e, 0, .1, .42, .26, .035, .25).rotation.x = .3; k.ring(e, .115, .366, .02); k.dot(f, 0, .47, 0, .035); }
      if (m0 === 1) { k.dome(c, 0, .1, 0, .375, .5); k.loft(e, [[.07, .37, .37], [.075, .4, .4], [.17, .4, .4], [.175, .37, .37]], { n: 20, cap: 0, rib: .05, q: 2 }); if (!on(0)) k.ball(e, 0, .5, 0, .07); }
      if (m0 === 2) { k.loft(c, [[.39, .02, .02], [.38, .29, .29], [.3, .325, .325], [.16, .362, .362]], { n: 20, q: 2, cap: 0 }); k.loft(c, [[.17, .36, .36], [.08, .54, .54]], { n: 20, q: 2, cap: 0, dbl: true }); k.ring(e, .085, .54, .016); k.cyl(e, 0, .195, 0, .358, .368, .05, true, 20); }
      if (m0 === 3) { k.cyl(dk(c, .1), 0, .17, 0, .51, .51, .03, false, 24); k.cyl(c, 0, .44, 0, .345, .32, .52, false, 20); k.cyl(e, 0, .235, 0, .333, .328, .09, true, 20); }
      if (m0 === 4) { m.cyl(c, 0, .22, 0, .37, .355, .12, true, 22); m.cyl(dk(c, .15), 0, .22, 0, .35, .34, .11, true, 22); for (let i = 0; i < 8; i++) { const u = i * PI / 4; m.cone(c, sin(u) * .362, .35, cos(u) * .362, .06, .18); m.dot(e, sin(u) * .362, .45, cos(u) * .362, .032); n.gem(f, sin(u) * .378, .22, cos(u) * .378, .04); } }
      if (m0 === 5) { k.band(dk(c, .3), 0, .02, -.02, .365, .02); both(d => { k.cone(c, d * .2, .4, -.02, .13, .27, .01).rotation.z = -d * .25; k.cone(e, d * .2, .38, .035, .08, .18, .006).rotation.z = -d * .25; }); }
      if (m0 === 6) { m.dome(c, 0, .08, 0, .39, .5); m.ring(e, .12, .385, .035); m.band(e, 0, .1, 0, .39, .022).rotation.y = PI / 2; m.rbox(e, 0, .05, .38, .06, .18, .04, .012); }
      if (m0 === 7) { k.loft(c, [[.13, .6, .6], [.15, .61, .61], [.18, .4, .4]], { n: 20, q: 2 }); k.tube(c, [[0, .15, 0], [0, .42, 0], [.02, .62, -.03], [.06, .76, -.08], [.16, .86, -.16]], [.385, .262, .16, .09, .012], 16); k.cyl(e, 0, .215, 0, .355, .375, .08, true, 18); m.rbox(GOLD, 0, .215, .375, .12, .11, .03, .012); }
      const top = [.47, .5, .4, .7, .3, .42, .47, .5][m0]; if (on(0)) k.ball(f, m0 === 7 ? .17 : 0, m0 === 7 ? .87 : top + .05, m0 === 7 ? -.17 : 0, .11); if (on(1)) { k.tube(f, [[.33, .2, -.02], [.42, .42, -.08], [.44, .66, -.18], [.4, .82, -.3]], [.02, .055, .05, .006], 5); }
      if (on(2)) { const zz = [.36, .41, .37, .345, .385, .3, .4, .33][m0], yy = [.24, .25, .28, .45, .22, .2, .26, .34][m0]; k.flat(f, B.star5(.085, .038, yy), zz - .02, .035); } if (on(3)) both(d => k.tube([f, f, dk(f, .3)], [[d * .26, .27, .02], [d * .38, .38, .02], [d * .4, .5, .05], [d * .34, .6, .1]], [.075, .056, .035, .005], 7)); if (on(4)) { for (let j = 0; j < 5; j++) { const u = j * 1.257; k.ball(f, -.27 + cos(u) * .062, .25 + sin(u) * .062, .27, .046, .046, .03); } k.dot(GOLD, -.27, .25, .3, .036); }
      paint(k, n, 'd', (m0 === 6 ? m : k).items[m0 === 3 || m0 === 7 ? 1 : 0]); });
    if (r.k === 'back') {
      if (m0 === 2) t.wingsOn(1.05, t.feather([c, e, f], 1.05)); if (m0 === 3) t.wingsOn(1.0, t.bat(c, e, 1.1)); if (m0 === 4) t.wingsOn(1.02, butterfly(c));
      const z = -P0(q); cook(group(ag), (k, n, m) => {
        if (m0 === 0) { const s = clothCape(q), R = s.R; k.cape(c, (s.y0 + s.y1) / 2, s.y1 - s.y0, R - .04, R + s.flare, s.arc, s.z); k.cape(e, (s.y0 + s.y1) / 2, s.y1 - s.y0 - .01, R - .054, R + s.flare - .016, s.arc * .985, s.z); if (on(1)) for (let i = 0; i < 13; i++) { const u = PI + (i - 6) * .155; k.ball(f, sin(u) * (R + s.flare), s.y0, cos(u) * (R + s.flare) + s.z, .06, .045, .04); } paint(k, n, 'c'); }
        if (m0 === 1) { const y = q.blob ? .5 : .82; k.rbox(c, 0, y, z - .14, .46, .5, .24, .05); k.rbox(dk(c, .15), 0, y + .21, z - .145, .44, .13, .24, .03); if (!r.p?.k) { k.rbox(e, 0, y - .1, z - .275, .28, .2, .05, .02); k.box(f, 0, y, z - .305, .05, .03, .012); } if (on(1)) both(d => k.rbox(e, d * .25, y - .09, z - .14, .06, .2, .16, .02)); paint(k, n, 'k'); }
        if (m0 === 5) { const y = q.blob ? .55 : .86; k.rbox(e, 0, y, z - .11, .66, .7, .06, .02); k.rbox(c, 0, y, z - .13, .58, .62, .06, .02); if (!r.p?.k) m.ball(f, 0, y, z - .17, .1, .1, .05); if (on(1)) both(d => both(s => m.dot(f, d * .29, y + s * .31, z - .15, .03))); paint(k, n, 'k'); }
        if (on(0)) { const w = q.P.row(q.blob ? .5 : 1.04); for (let i = 0; i < 14; i++) { const u = i * PI / 7; k.ball(i & 1 ? f : lt(f, .3), sin(u) * (w[1] + .03), q.blob ? .7 : 1.12, cos(u) * (w[2] + .02), .1, .075, .09); } } if (on(2)) { m.ball(GOLD, 0, q.blob ? .68 : 1.06, P0(q) + .03, .07, .07, .03); n.gem(f, 0, q.blob ? .68 : 1.06, P0(q) + .06, .045); } }); }
  }

  // ---------- учёт: номер работы → скин или вещь ----------
  // Чужие работы имеют отрицательные номера: −12 — двенадцатая работа, готовые скины и одежда остаются с нуля.
  const defs = new Map(), key = r => { let h = 7; for (const c of JSON.stringify(r)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return (h >>> 0).toString(36); };
  function learn(list, SKINS, ACC) { for (const w of list || []) { const r = L.fix(w.r); if (!r || !(w.id < 0)) continue; const old = defs.get(w.id); if (old && JSON.stringify(old.r) === JSON.stringify(r)) { Object.assign(old, w, { r }); } else { defs.set(w.id, { ...w, r }); if (r.k === 'skin') { HR.drop(w.id); HR.SK[w.id] = spec(r); } }
    const it = { n: w.n, p: w.p, lv: 1, own: 1, by: w.by, h: key(r) }; Craft.rev += old && old.h === it.h ? 0 : 1; defs.get(w.id).h = it.h; if (r.k === 'skin') SKINS[w.id] = it; else ACC[w.id] = { ...it, slot: L.slot(r), r }; } }
  function setSkin(id, r) { HR.drop(id); HR.SK[id] = spec(r); }
  const packDefs = ids => ids.filter(i => i < 0 && defs.has(i)).map(i => { const { id, n, p, by, r } = defs.get(i); return { id, n, p, by, r }; });
  window.Craft = { rev: 0, pack: packDefs, M, defs, learn, setSkin, spec, dress, skinSurf, clothSurf, quad, hex };
})();
