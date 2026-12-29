// ================= звери: ноги с коленями, копыта и лапы на земле =================
// Каждая лапа стоит в своей точке мира и не скользит, пока не придёт её очередь шагать. Под ней ищется своя земля:
// склон, ступенька, край блока. Туловище ложится на опоры, а колено подгибает ногу ровно настолько, насколько нужно.
// Считается только рядом с камерой; вдали у ноги одна деталь и простое качание.
(function () {
  const T = THREE, { sin, cos, abs, max, min, hypot, sqrt, atan2, floor, PI } = Math, TAU = PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, frac = v => v - floor(v), turn = a => atan2(sin(a), cos(a));
  const v0 = new T.Vector3(), up = new T.Vector3(), qg = new T.Quaternion(), qb = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), e1 = new T.Euler(0, 0, 0, 'YXZ'), GEO = new Map();

  // брусок, который сужается книзу: верх на y = t, низ на y = t − h
  function taper(w0, d0, w1, d1, h, t = 0, z1 = 0) {
    const k = [w0, d0, w1, d1, h, t, z1].map(v => v.toFixed(3)).join(); let g = GEO.get(k); if (g) return g;
    g = new T.BoxGeometry(1, 1, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (u ? w0 : w1), u ? t : t - h, p.getZ(i) * (u ? d0 : d1) + (u ? 0 : z1)); }
    g.computeVertexNormals(); GEO.set(k, g); return g;
  }
  const mesh = (p, g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  /* c: x, z — где нога под туловищем; hip — высота бедра; w — толщина; fh — высота копыта; k — запас длины (нога стоит чуть согнутой);
     sgn: 1 — колено вперёд, −1 — назад; th — толщина бедра спереди назад; m, mf — цвет ноги и копыта; foot — вид ступни */
  function leg(b, c) {
    const w = c.w, fh = c.fh || w * .6, L = (c.hip - fh) * (c.k || 1.035), L1 = L * (c.split || .5), L2 = L - L1, pv = new T.Group(), kn = new T.Group(), ft = new T.Group();
    pv.position.set(c.x, c.hip, c.z); kn.position.y = -L1; ft.position.y = -L2; b.add(pv); pv.add(kn); kn.add(ft);
    mesh(pv, taper(w * (c.tw || 1.45), w * (c.th || 1.8), w * 1.02, w * 1.12, L1 + w * .5, w * .22), c.m);
    mesh(kn, taper(w * .96, w * 1.04, w * .76, w * .8, L2 + w * .3, w * .3), c.m);
    const mf = c.mf || c.m;
    if (c.foot === 'paw') { mesh(ft, taper(w * 1.0, w * 1.15, w * 1.3, w * 1.75, fh * 1.05, fh * .05, w * .3), mf); }
    else if (c.foot === 'long') mesh(ft, taper(w * .8, w * .9, w * 1.15, w * 2.7, fh * 1.05, fh * .05, w * .8), mf);
    else if (c.foot === 'bird') { for (const s of [-1, 0, 1]) mesh(ft, taper(w * .7, w * .8, w * .55, w * 3.2, fh, 0, w * 1.1), mf).rotation.y = s * .5; mesh(ft, taper(w * .6, w * .8, w * .5, w * 1.2, fh, 0, -w * .7), mf); }
    else if (c.foot === 'web') mesh(ft, taper(w * .8, w, w * 2.4, w * 3, fh, 0, w * .8), mf);
    else mesh(ft, taper(w * .84, w * .9, w * 1.16, w * 1.28, fh * 1.04, fh * .04, w * .08), mf);
    const l = { pv, kn, ft, L1, L2, fh, x: c.x, z: c.z, hip: c.hip, sgn: c.sgn || 1, lo: c.foot === 'paw' ? .45 : c.foot ? 1.2 : .22, fd: c.foot ? 0 : w * .5 }; still(l); return l;
  }
  const still = l => { Rig.reach(l.pv, l.kn, l.L2, l.x, l.fh, l.z, l.sgn); l.ft.quaternion.copy(l.pv.quaternion).multiply(l.kn.quaternion).invert(); };

  // склейка: у ноги три подвижные детали вблизи и одна вдали, цвет — в вершинах
  const BK = new Map();
  function bake(key, list, inv) {
    let geo = BK.get(key); if (geo) return geo; const P = [], N = [], C = [], v = v0, nm = new T.Matrix3(), M = new T.Matrix4();
    for (const m of list) { M.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(M); const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, a = q.attributes.position, n = q.attributes.normal, c = m.material.color; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(c.r, c.g, c.b); } }
    geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); BK.set(key, geo); return geo;
  }
  function finish(o, key, shared) {
    if (!o.paw) return o; o.g.updateMatrixWorld(true); const mat = shared || new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true, vertexColors: true }), inv = new T.Matrix4();
    o.paw.forEach((l, i) => {
      const own = g => g.children.filter(m => m.isMesh), A = own(l.pv), B = own(l.kn), D = own(l.ft), k = key + ':' + i;
      const G = [[l.pv, A], [l.kn, B], [l.ft, D]].map(([g, L], j) => bake(k + ':' + j, L, inv.copy(g.matrixWorld).invert()));
      const fg = bake(k + ':f', [...A, ...B, ...D], inv.makeTranslation(l.x, l.hip, l.z).premultiply(o.body.matrixWorld).invert());
      for (const [g, L] of [[l.pv, A], [l.kn, B], [l.ft, D]]) for (const m of L) g.remove(m);
      l.near = [mesh(l.pv, G[0], mat), l.kn]; mesh(l.kn, G[1], mat); mesh(l.ft, G[2], mat); l.far = mesh(l.pv, fg, mat);
    });
    if (!shared) o.mats.push(mat); o.pw = null; show(o, 0); return o;
  }
  function show(o, near) { for (const l of o.paw) { if (!l.far) continue; l.far.visible = !near; for (const m of l.near) m.visible = !!near; l.pv.rotation.set(0, 0, 0); l.pv.scale.y = 1; } o.pawNear = near; }
  const far = o => { if (o.pawNear) { show(o, 0); o.pw = null; o.body.position.set(0, 0, 0); } };
  // танец, сон, обморок: ноги просто висят под туловищем
  function loose(o) { if (!o.pawNear) show(o, 1); for (const l of o.paw) still(l); o.pw = null; o.body.position.x = o.body.position.z = 0; }

  // чья очередь шагать: [сдвиг шага задняя левая, задняя правая, передняя левая, передняя правая], доля шага на земле, размах, подъём
  const GAIT = {
    walk: [[0, .5, .25, .75], .66, .5, .13], trot: [[0, .5, .5, 0], .48, .52, .2], run: [[0, .12, .48, .6], .36, .72, .24],
    hop: [[0, .03, .4, .47], .36, .7, .34], frog: [[0, 0, .06, .06], .4, .62, .4], step: [[0, .5, 0, .5], .62, .5, .16], jog: [[0, .5, 0, .5], .42, .7, .3]
  };
  const idx = (o, l) => (o.paw.length > 2 && l.z > 0 ? 2 : 0) + (l.x > 0 ? 0 : 1);

  // земля под лапой: если там обрыв или стенка, лапа ставится ближе к туловищу
  function seek(o, f, x, z, E, H, py, tilt) {
    const p = o.g.position, yy = py + .05 + max(0, H * .72 - .7); let X = x, Z = z, h = py;
    for (const k of [1, .62, .3, 0]) { X = p.x + (x - p.x) * k; Z = p.z + (z - p.z) * k; h = E.h(X, Z, k ? yy : py + .05, k ? .02 : .25); if (h - py < H * .73 && h - py > -H * .8 && !(k && E.wall(X, Z, h))) break; } // внутрь стены или высокой ступени не ставим
    const s = sin(o.g.rotation.y), c = cos(o.g.rotation.y);
    if (h - py < -H * .28) { const q = (X - p.x) * c - (Z - p.z) * s; for (const k of [.5, 1, 1.5, 2.2]) { const x2 = X - c * q * k, z2 = Z + s * q * k, h2 = E.h(x2, z2, py + .05, .02); if (h2 > h + H * .22 && abs(h2 - py) < H * .28) { X = x2; Z = z2; h = h2; break; } } } // сбоку край: ноги ставятся у́же, как на бревне
    f.gx = X; f.gy = h; f.gz = Z; if (!tilt) return; const d = .11, a = E.h(X + s * d, Z + c * d, py + .05, .02) - h, b = E.h(X + c * d, Z - s * d, py + .05, .02) - h; // уклон вперёд и вбок
    f.ga = abs(a) < .13 ? -atan2(a, d) : 0; f.gb = abs(b) < .13 ? atan2(b, d) : 0;
  }
  function plant(f) { f.x = f.gx; f.y = f.gy; f.z = f.gz; f.a = f.ga; f.b = f.gb; f.s = -1; }
  function lift(f, T) { f.fx = f.cx - f.rx; f.fy = f.cy; f.fz = f.cz - f.rz; f.fa = f.a; f.fb = f.b; f.fr = f.r; f.r0 = f.ry; f.hy = f.y; f.s = 0; f.T = T; f.q = 0; }

  function step(o, dt, now, E) {
    const g = o.g, p = g.position, w = g.scale.x, ry = g.rotation.y, S = sin(ry), C = cos(ry), n = o.paw.length, H = o.paw[0].hip * w, four0 = n > 2; dt = min(dt, .06);
    if (!o.pawNear) show(o, 1);
    let P = o.pw; if (!P || hypot(p.x - P.px, p.z - P.pz) > max(1.5, H * 2.5)) P = o.pw = { px: p.x, pz: p.z, py: p.y, vx: 0, vz: 0, vf: 0, vl: 0, u: Math.random(), y: 0, by: 0, a: 0, b: 0, m: 0, w: 0, ac: 0, v: 0, ry, hr: 0, top: 0, ln: 0, z: 0, zv: 0, hy: 0, br: 0, was: 0, mode: '', du: .66, n: 0, h0: p.y, nt: 0, fresh: 1, L: o.paw.map(() => ({ s: -1, r: ry })) };
    const kv = min(1, dt * 15); const mx = (p.x - P.px) / max(dt, .004), mz = (p.z - P.pz) / max(dt, .004); P.vf += (mx * S + mz * C - P.vf) * kv; P.vl += (mx * C - mz * S - P.vl) * kv; P.vx = P.vf * S + P.vl * C; P.vz = P.vf * C - P.vl * S; /* скорость — от туловища: в повороте она не отстаёт */ const jy = p.y - P.py, v = min(14, hypot(P.vx, P.vz)); P.px = p.x; P.pz = p.z; P.py = p.y;
    const wr = P.fresh ? 0 : clamp(turn(ry - P.ry) / max(dt, .004), -10, 10), ac0 = P.fresh ? 0 : clamp((v - P.v) / max(dt, .004), -45, 45); P.ry = ry; P.v = v; P.w += (wr - P.w) * min(1, dt * 14); P.ac += (ac0 - P.ac) * min(1, dt * 12); // поворот и разгон: лапы целятся туда, где туловище будет
    if (abs(jy) > .1 + v * dt * 1.3) P.y -= jy; // резкая ступенька: туловище догоняет плавно
    if (--P.n <= 0) { P.n = 4; P.h0 = E.h(p.x, p.z, p.y + .1, .25); P.wl = E.wet(p); } const wet = P.wl > 0, air = wet || p.y - P.h0 > .16 + H * .22, go = v > .16 + H * .06 && !air;
    // походка по скорости и длине ног: у телёнка рысь начинается раньше, чем у лошади
    const start = go && !P.was, br = P.br = go && four0 && P.ac < (P.br ? -1.5 : -4.5) ? 1 : 0; P.was = go; // тормозит: походка не меняется, каждой ноге остаётся один шаг
    const vn = (v + max(0, P.ac) * .22) / sqrt(9.8 * H), hop = o.hop ? 'frog' : o.kind === 13 ? 'hop' : 0, was = P.mode, mode = hop || (br && was ? was : 0) || (n < 3 ? vn < (was === 'jog' ? .85 : 1) ? 'step' : 'jog' : vn < (was === 'walk' ? .95 : .82) ? 'walk' : vn < (was === 'run' ? 1.75 : 2) ? 'trot' : 'run'), Q = GAIT[mode];
    P.mode = mode; const run4 = four0 && mode !== 'walk' && !hop, kg = was && !(start && P.m < .15) ? min(1, dt * 6) : 1; if (start && P.m < .15) P.u = floor(P.u) + Q[1]; P.du += (Q[1] - P.du) * kg; P.m += ((go ? br ? .3 : 1 : 0) - P.m) * min(1, dt * 7);
    const D0 = P.du, A0 = H * Q[2] * (mode === 'walk' || mode === 'step' ? .6 + .4 * min(1, vn) : 1), r0 = clamp(v * D0 / (2 * A0), mode === 'walk' || mode === 'step' ? .55 : 1.1, hop ? 5.5 : 4.2), rate = br ? max(r0, P.hr) : r0, du = run4 ? min(D0, 1.44 * H * rate / max(v, .1)) : D0, A = min(v * du / (2 * rate), H * .95); if (go) P.u += dt * rate; else if (wet) P.u += dt * .9;
    if (!br) { P.hr = r0; P.top = v; } const left = br ? min(v * .4, v * v / (2 * max(4, -P.ac))) : 1e9, ahead = t => br ? min(left, v * t * (1 - .5 * min(1, t * v / (2 * left + .01)))) : v * t; // сколько туловище ещё проедет
    const dx = v > .01 ? P.vx / v : 0, dz = v > .01 ? P.vz / v : 0; const side = min(1, abs(P.vl) / max(v, .5)), lim = H * (run4 ? .2 : .5) + A * side; let busy = 0; // насколько лапа может уйти вбок от бедра for (const f of P.L) if (f.s >= 0) busy++;
    let worst = null, wd = H * (four0 ? .19 : .13);
    o.paw.forEach((l, i) => {
      const f = P.L[i], j = idx(o, l), rx = p.x + (l.x * C + l.z * S) * w, rz = p.z + (l.z * C - l.x * S) * w; f.rx = rx; f.rz = rz; f.ry = ry;
      if (P.fresh) { seek(o, f, rx, rz, E, H, p.y, 1); plant(f); f.cx = f.x; f.cy = f.hy = f.y; f.cz = f.z; f.off = Q[0][j]; f.r = ry; f.toe = 0; return; }
      f.off += turn((Q[0][j] - f.off) * TAU) / TAU * kg;
      if (air) { // прыжок и падение: лапы поджаты, в воде — гребут
        const fr = n > 2 ? (l.z > 0 ? 1 : -1) : 0, ph = (P.u - f.off) * TAU, ly = wet ? P.y + H * (.22 + .16 * sin(ph)) : H * (fr > 0 ? .34 : .2), lz = (l.z * w) + (wet ? H * .3 * cos(ph) : H * .26 * fr), k = min(1, dt * 12);
        const tx = p.x + l.x * w * C + lz * S, tz = p.z + lz * C - l.x * w * S; if (f.s !== -2) { f.s = -2; f.lx = f.cx - p.x; f.ly = f.cy - p.y; f.lz = f.cz - p.z; } f.lx += (tx - p.x - f.lx) * k; f.ly += (ly - f.ly) * k; f.lz += (tz - p.z - f.lz) * k;
        f.cx = f.x = p.x + f.lx; f.cy = f.y = p.y + f.ly; f.cz = f.z = p.z + f.lz; f.a = f.b = 0; f.toe += (.5 - f.toe) * k; f.r = ry; return;
      }
      if (f.s === -2) lift(f, .11); // приземлились
      if (four0 && f.s === -1 && go) { const ex = f.x - rx, ez = f.z - rz, q = ex * C - ez * S, r = clamp(q, -lim, lim) - q; if (r) { f.x += C * r; f.z -= S * r; } }
      const d = hypot(f.x - rx, f.z - rz), ph = frac(P.u - f.off);
      if (f.s === -1) {
        const beh = !run4 || (f.x - rx) * dx + (f.z - rz) * dz < -H * .12; // толчок: пока лапа впереди бедра, она не отрывается, иначе все ноги остаются вынесены вперёд
        if (go && !(br && busy > 1) && (ph >= du && ph < du + (1 - du) * .55 || d > (beh ? A * 1.2 + H * .16 : A * 1.5 + H * .4) || beh && d > H * .3 && hypot(d, p.y + P.y + P.by + l.hip * w - f.y - l.fh * w) > (l.L1 + l.L2) * w * (mode === 'run' ? 1.1 : 1.05))) { lift(f, br ? min(.2, (1 - du) / rate) : (run4 ? min(1 - ph, (1 - du) * 1.5) : 1 - du) / rate); busy++; /* опустится в свой такт, даже если оторвалась раньше */ }
        else if (!go && d > wd) { wd = d; worst = f; }
      }
      if (f.s >= 0) {
        if (br) f.T = min(f.T, .17); f.s += dt / f.T; const rem = max(0, 1 - f.s) * f.T, tr = go ? ahead(rem) : 0, ra = P.w * min(rem, .3), s1 = sin(ry + ra), c1 = cos(ry + ra), sh = sin(ra / 2), ch = cos(ra / 2), ox = (l.x * c1 + l.z * s1) * w, oz = (l.z * c1 - l.x * s1) * w, ax = p.x + ox + (dx * ch + dz * sh) * tr, az = p.z + oz + (dz * ch - dx * sh) * tr; // где будет бедро, когда лапа опустится
        let hx = 0, hz = 0; if (go) { const cv = cos(ra), sv = sin(ra); hx = P.vx * cv + P.vz * sv + P.w * oz; hz = P.vz * cv - P.vx * sv - P.w * ox; const hv = hypot(hx, hz) || 1, aa = br ? min(A, max(0, left - tr) + H * (l.z > 0 ? .3 : .14) * min(1, P.top / (3 * sqrt(H)))) : min(H * .95, A * hv / max(v, .3)) - (run4 ? min(A * .3, H * .1) : 0); hx *= aa / hv; hz *= aa / hv; if (four0) { const q = hx * c1 - hz * s1, r = clamp(q, -lim * .8, lim * .8) - q; hx += c1 * r; hz -= s1 * r; } } const X = ax + hx, Z = az + hz;
        if (f.q === 0 || f.q === 1 && f.s > .4 || f.q === 2 && f.s > .78) { const a = f.q++; seek(o, f, X, Z, E, H, p.y, a === 0 || a === 2); if (!a) { f.tx = f.gx; f.ty = f.gy; f.tz = f.gz; } }
        const k = min(1, dt * 22); f.tx += (f.gx - f.tx) * k; f.ty += (f.gy - f.ty) * k; f.tz += (f.gz - f.tz) * k;
        const s = min(1, f.s), u = ss(s), hy = f.ty > f.fy ? ss(s * 1.8) : ss((s - .4) / .6), arc = sin(PI * s); // вверх — сначала поднять, потом вперёд; вниз — наоборот
        const r1 = turn(ry - f.r0), cr = cos(r1), sr = sin(r1); f.cx = rx + (f.fx * cr + f.fz * sr) * (1 - u) + (f.tx - ax) * u; f.cz = rz + (f.fz * cr - f.fx * sr) * (1 - u) + (f.tz - az) * u; // вынос считается от туловища: лапа не убегает вперёд
        if (four0 && go) { const ex = f.cx - rx, ez = f.cz - rz, q = ex * C - ez * S, r = clamp(q, -lim, lim) - q; f.cx += C * r; f.cz -= S * r; if (s >= 1) { f.tx = f.cx; f.tz = f.cz; } } // и вбок не уезжает
         f.cy = f.fy + (f.ty - f.fy) * hy + arc * H * (go ? Q[3] : .12); f.hy += (f.ty - f.hy) * min(1, dt * 14); f.a = f.fa + (f.ga - f.fa) * u; f.b = f.fb + (f.gb - f.fb) * u; f.r = f.fr + turn(ry - f.fr) * u; f.toe = arc * (go ? .75 : .3);
        if (s >= 1) { f.gx = f.tx; f.gz = f.tz; f.gy = E.h(f.tx, f.tz, p.y + .05, .02); if (abs(f.gy - f.ty) > H * .5) f.gy = f.ty; plant(f); f.cy = f.y; f.toe = 0; }
      } else { f.cx = f.x; f.cy = f.y; f.cz = f.z; f.hy = f.y; f.toe = 0; }
    });
    if (worst && busy < (wd > H * .4 || abs(P.w) > 1 || P.m > .25 ? 2 : 1)) lift(worst, .15 + .09 * sqrt(H)); // стоит на месте: переступает, на быстром развороте — парой
    if (!go && !air && now > P.nt) { P.nt = now + 500 + Math.random() * 300; const f = P.L[(P.ni = (P.ni | 0) + 1) % n]; if (f.s === -1 && abs(E.h(f.x, f.z, p.y + .05, .02) - f.y) > .03) lift(f, .2); } // под лапой копнули или поставили блок

    // туловище: по опорам под передними, задними, левыми и правыми ногами
    let F = 0, B = 0, R = 0, Lf = 0, nf = 0, nr = 0, zf = 0, zb = 0, sx = 0, avg = 0;
    o.paw.forEach((l, i) => { const h = air ? p.y : P.L[i].hy; avg += h / n; if (l.z > 0) { F += h; nf++; zf += l.z; } else { B += h; zb += l.z; } if (l.x > 0) { R += h; nr++; } else Lf += h; sx = max(sx, abs(l.x)); });
    const four = n > 2, ta = four && !air ? clamp(atan2(B / (n - nf) - F / nf, (zf / nf - zb / (n - nf)) * w) * .92, -.62, .62) : 0, tb = four && !air ? clamp(atan2(R / nr - Lf / (n - nr), sx * 2 * w) * .75, -.38, .38) : 0, ks = P.fresh ? 1 : min(1, dt * 11);
    P.ln += ((four && !air ? clamp(v * P.w * .03, -.13, .13) : 0) - P.ln) * min(1, dt * 7); // наклон внутрь поворота
    P.a += (ta - P.a) * ks; P.b += (tb - P.b) * ks;
    let ty = wet ? min(0, P.wl - H * .98) : avg - p.y; const sa = sin(P.a), ca = cos(P.a), sb = sin(P.b - P.ln), cb = cos(P.b - P.ln), sx0 = four ? o.paw[0].hip * sin(P.b) : 0, sz0 = four ? o.paw[0].hip * sa * .95 : 0; // на склоне бёдра остаются над лапами
    if (!air) for (let pass = 0; pass < 2; pass++) o.paw.forEach((l, i) => { // ни одна стоящая нога не должна висеть или складываться пополам
      const f = P.L[i]; if (f.s >= 0) return; const M = (l.L1 + l.L2) * w, hx = l.x * cb - l.hip * sb + sx0, hy0 = l.hip * cb + l.x * sb, hz = l.z * ca + hy0 * sa - sz0, hy = hy0 * ca - l.z * sa, wx = p.x + (hx * C + hz * S) * w, wz = p.z + (hz * C - hx * S) * w, d = min(hypot(f.cx - wx, f.cz - wz), M * .8), ank = f.cy + l.fh * w - p.y - hy * w;
      if (pass) ty = min(ty, ank + sqrt(M * M * .99 - d * d)); else ty = max(ty, ank + M * .45);
    });
    P.y += (clamp(ty, -H * (wet ? 1.2 : .75) - .1, H * .75 + .1) - P.y) * (P.fresh ? 1 : min(1, dt * 13)); P.fresh = 0;
    const u = P.u * TAU, m = P.m; let by = sin(now / 850 + o.id) * .005 * H * (1 - m), pa = 0;
    if (mode === 'walk' || mode === 'step') by -= cos(u * 2) * .014 * H * m; else if (mode === 'trot' || mode === 'jog') by += (.5 + .5 * cos(u * 2)) * .06 * H * m; else if (mode === 'run') { by += (cos(u - 5.9) * .05 - .09) * H * m; pa = sin(u - 2.3) * .075 * m; } else { by += max(0, cos(u - (mode === 'frog' ? 4.6 : 5.15))) ** 2 * max(.12 * w, H * .55) * m; pa = sin(u - 2.4) * .16 * m; }
    if (four) { // вес: при торможении туловище подаётся вперёд над ногами и мягко возвращается, при разгоне — отстаёт
      const zt = air ? 0 : clamp(-P.ac * .009, -.13, .15) * H; P.zv += ((zt - P.z) * 130 - P.zv * 13) * dt; P.z += P.zv * dt; pa += P.z / H * .22; by -= abs(P.z) * .15;
      P.hy += (clamp(P.w * .13, -.5, .5) - P.hy) * min(1, dt * 8); if (o.st !== 4) { o.head.rotation.y = P.hy; if (m > .2) o.tail.rotation.y = -P.hy * .8; } // голова смотрит в поворот
    }
    P.by = by; const b = o.body; b.position.x = sx0; b.position.z = P.z / w - sz0 * ca; b.position.y = (P.y + by) / w - sz0 * sa; b.rotation.x = (o.rear > 0 ? b.rotation.x : 0) + pa + (o.st === 4 && four ? .05 : 0); if (o.waddle) b.rotation.z = sin(u - .3) * .15 * m; if (o.arms) o.arms.forEach((q, i) => { q.rotation.x = (i ? 1 : -1) * cos(u - 1.9) * .75 * m; });
    g.rotation.x = P.a; g.rotation.z = P.b - P.ln;

    // нога тянется в свою точку
    qg.setFromEuler(g.rotation).invert(); qb.copy(b.quaternion).invert();
    o.paw.forEach((l, i) => {
      const f = P.L[i], tp = f.tp ?? f.a; q1.setFromEuler(e1.set(four ? tp : f.a + f.toe, f.r, f.b, 'YXZ')); up.set(0, 1, 0).applyQuaternion(q1);
      if (o.rear > 0 && l.z > 0 && four) { still(l); l.pv.rotation.x -= .7; l.kn.rotation.x += .9; return; } // встал на дыбы: передние в воздухе
      if (o.st === 5 && i === 0 && four && f.s === -1) { const q = max(0, sin(now / 90)); v0.set(f.cx, f.cy + q * .12 * H, f.cz); v0.x -= S * q * .2 * H; v0.z -= C * q * .2 * H; } else v0.set(f.cx, f.cy, f.cz); // бык роет землю копытом
      if (four) v0.y += abs(sin(tp - f.a)) * l.fd * w;
      v0.addScaledVector(up, l.fh * w).sub(p).applyQuaternion(qg).multiplyScalar(1 / w).sub(b.position).applyQuaternion(qb);
      Rig.reach(l.pv, l.kn, l.L2, v0.x, v0.y, v0.z, l.sgn, 1.14);
      l.ft.quaternion.copy(l.pv.quaternion).multiply(l.kn.quaternion).invert().multiply(qb).multiply(qg);
      if (four) { // копыто сгибается вслед за голенью: нога позади — смотрит носком вниз, в воздухе подобрано, на земле лежит ровно
        q2.copy(l.ft.quaternion).invert(); up.set(0, 1, 0).applyQuaternion(q2); const t0 = atan2(up.x * S + up.z * C, up.y), th = f.th = f.th === undefined ? t0 : f.th + turn(t0 - f.th), k = f.s >= 0 ? min(1, sin(PI * min(1, f.s)) * 1.5) * (go ? 1 : .4) : air ? 1 : 0, lo = l.lo + (1 - m) * .9;
        const to = clamp(f.a + (th + .4 - f.a) * k, th - lo, th + .9); f.tp = f.tp === undefined ? to : clamp(f.tp + (to - f.tp) * min(1, dt * 32), th - lo - .15, th + 1.05); if (f.s === -1 && abs(f.th) > PI) { const q = turn(f.th) - f.th; f.th += q; f.tp += q; }
      }
      l.ft.quaternion.multiply(q1);
    });
  }
  window.Paws = { leg, finish, step, far, loose };
})();
