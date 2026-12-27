// ================= тело: руки и ноги на опорах, ткань и волосы =================
// Ноги и руки ставятся точно в точку (седло, педаль, руль, ступенька). Юбки, полы, плащи и длинные волосы
// слушаются ног, собственного веса, ветра, бега и пола. Считается только у героев рядом с камерой.
(function () {
  const T = THREE, { sin, cos, abs, max, min, hypot, acos, asin, sqrt, round, PI } = Math;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const e = new T.Vector3(), t = new T.Vector3(), up = new T.Vector3(), nn = new T.Vector3(), q0 = new T.Quaternion(), m0 = new T.Matrix4();

  // ---------- конечность тянется в точку ----------
  // pv — плечо или бедро, J — локоть или колено, L2 — от сустава до ладони или подошвы; sgn: колено гнётся назад (1), локоть вперёд (−1)
  function reach(pv, J, L2, x, y, z, sgn, stretch = 1.16) {
    const L1 = abs(J.position.y), L = (L1 + L2) * .995; t.set(x, y, z).sub(pv.position); let d = t.length(); if (d < 1e-3) return; const st = clamp(d / L, 1, stretch); pv.scale.y = st; d = clamp(d / st, abs(L1 - L2) + .02, L);
    const b = PI - acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)); J.rotation.x = sgn * b; e.set(0, -L1 - L2 * cos(b), -L2 * sin(b) * sgn).normalize(); pv.quaternion.setFromUnitVectors(e, t.normalize());
  }
  const LEG = .2, HAND = .15;
  const leg = (a, i, x, y, z, st) => { reach(a.legs[i], a.knees[i], LEG, x, y, z, 1, st); a.ik = 1; }, arm = (a, i, x, y, z, st) => { reach(a.arms[i], a.elbows[i], HAND, x, y, z, -1, st); a.ik = 1; };
  function free(a) { if (a.ik) { a.ik = 0; for (const p of a.arms) p.scale.y = 1; for (const p of a.legs) p.scale.y = 1; } }
  // насколько согнуть ногу, чтобы подошва поднялась на h: [бедро, колено]
  const lift = h => { const k = 2 * acos(clamp(1 - h / .4, .3, 1)); return [-k / 2, k]; };
  const seatY = a => max(.25, a.H?.P?.rows[0][0] ?? .3); // низ туловища: им сидят

  // ---------- ткань ----------
  // плащ и волосы — цепочка звеньев: каждое следующее догоняет предыдущее
  const NL = 5, CX = new Float32Array(NL + 1), CY = new Float32Array(NL + 1), CZ = new Float32Array(NL + 1);
  function reset(a) { if (a.cl) for (const s of a.cl.list) s.geo.dispose(); a.cl = null; a.clFit = 0; a.armOut = 0; }
  function fit(a) {
    a.clFit = 1; const list = [], yh = a.legs[0].position.y, lx = abs(a.legs[0].position.x), skip = new Set([...(a.skinWings || []), ...(a.wings || []), ...(a.spins || []).map(s => s.o)]); let wide = 0;
    const take = (o, kind, M) => {
      const P = o.geometry?.attributes?.position; if (!o.isMesh || !P || !P.count || o.geometry.index) return; const n = P.count, id = [], uid = [], rest = [], seen = new Map(), I = M.equals(m0.identity()), v = new T.Vector3(); let low = 0;
      const top = kind === 'skirt' ? yh + .05 : kind === 'cape' ? 1.02 : kind === 'foot' ? -.075 : .06;
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i); if (!I) v.applyMatrix4(M); if (kind === 'skirt' && v.y > .52 && v.y < .8 && abs(v.z) < .2) wide = max(wide, abs(v.x)); if (v.y >= top) continue; if (kind === 'skirt' && v.y < yh - .115 && hypot(v.x, v.z) > .17) low++;
        const k = round(v.x * 2e3) + ',' + round(v.y * 2e3) + ',' + round(v.z * 2e3); let u = seen.get(k); if (u === undefined) { u = rest.length / 3; seen.set(k, u); rest.push(v.x, v.y, v.z); } id.push(i); uid.push(u); }
      if (id.length < 9 || kind === 'skirt' && low < 9) return;
      const geo = o.geometry.clone(); if (!o.geometry.keep) o.geometry.dispose(); geo.keep = false; delete geo.cut; const at = geo.attributes.position; at.setUsage(T.DynamicDrawUsage); geo.computeBoundingSphere(); geo.boundingSphere.radius += .45; o.geometry = geo;
      const U = rest.length / 3, W = new Float32Array(U * 4); for (let i = 0; i < U; i++) { const x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2], r = hypot(x, z) || 1, c = z / r; W[i * 4] = ss(-.75, .55, c); W[i * 4 + 1] = ss(-.75, .55, -c); W[i * 4 + 2] = ss(-lx * 1.1, lx * 1.1, x); W[i * 4 + 3] = max(0, top - y); }
      let hm = .1, zm = 0; for (let i = 0; i < U; i++) { hm = max(hm, W[i * 4 + 3]); zm += rest[i * 3 + 2] / U; } list.push({ o, geo, at, kind, hm, zm, id: Uint32Array.from(id), uid: Uint32Array.from(uid), rest: Float32Array.from(rest), W, out: new Float32Array(U * 3), inv: I ? null : M.clone().invert(), a: id[0], n: id.at(-1) - id[0] + 1 });
    };
    const walk = (o, kind, M) => { if (skip.has(o) || !o.visible && !a.sleep) return; o.updateMatrix(); const N = M.clone().multiply(o.matrix); take(o, kind, N); for (const c of o.children) walk(c, kind, N); }, I = new T.Matrix4();
    take(a.torso, 'skirt', I); for (const o of a.skinG.children) if (!o.userData.bk) walk(o, 'skirt', I); else if (o.userData.cape) walk(o, 'cape', I);
    for (const g of a.accG.children) if (!g.userData.back) { walk(g, 'skirt', I); } else if (g.userData.cape || g.children.some(o => o.userData.cape)) walk(g, 'cape', I);
    for (const o of a.roleG.children) walk(o, 'skirt', I); for (const o of a.hairG.children) if (o.userData.sway) walk(o, 'hair', I);
    a.armOut = wide ? clamp(asin(clamp((wide + .075 - (a.armX || .4)) / .39, 0, .8)), 0, .6) : 0;
    for (let i = 0; i < 2; i++) { const n = list.length; walk(a.knees[i].hold, 'foot', I); for (let j = n; j < list.length; j++) list[j].leg = i; }
    if (list.length) a.cl = { list, yh, lx, x: 0, z: 0, vx: 0, vz: 0, up: 0, px: a.g.position.x, py: a.g.position.y, pz: a.g.position.z, ry: a.g.rotation.y, lvx: 0, lvz: 0, lvy: 0, wait: 0, ax: 0, az: 0, wx: 0, wz: 0, tr: 0, tw: 0, vt: 0, fl: 0, vf: 0, ph: a.g.id % 7, amp: .02, ch: new Float32Array(NL * 4) };
  }
  // env: ветер wx, wz; пол fl в координатах героя; tight — сидит в кресле; far — дальность кадра
  function step(a, dt, now, env) {
    if (!a.clFit) fit(a); const c = a.cl; if (!c) return; if (env.far > 1 && (c.wait = (c.wait + 1) % env.far)) { c.acc = (c.acc || 0) + dt; return; } dt += c.acc || 0; c.acc = 0; const D = clamp(dt, .004, .05);
    const p = a.g.position, ry = a.g.rotation.y, s = sin(ry), k = cos(ry), f = 1 - Math.exp(-dt * 9); let wx = (p.x - c.px) / max(dt, .004), wz = (p.z - c.pz) / max(dt, .004), wy = (p.y - c.py) / max(dt, .004), tr = ry - c.ry; tr = atan(tr) / max(dt, .004); c.px = p.x; c.py = p.y; c.pz = p.z; c.ry = ry; if (abs(wx) + abs(wz) > 70 || abs(wy) > 60) wx = wz = wy = 0;
    // скорость сглаживаем дважды: сеть и разные кадры дают рывки
    const f2 = 1 - Math.exp(-dt * 20), fw = 1 - Math.exp(-dt * 3); c.ax += (wx - c.ax) * f2; c.az += (wz - c.az) * f2; c.lvx += (c.ax - c.lvx) * f; c.lvz += (c.az - c.lvz) * f; c.lvy += (wy - c.lvy) * f; c.wx += (env.wx - c.wx) * fw; c.wz += (env.wz - c.wz) * fw; c.tr += (clamp(tr, -9, 9) - c.tr) * (1 - Math.exp(-dt * 12));
    const ax = c.wx - c.lvx, az = c.wz - c.lvz, lx = ax * k - az * s, lz = ax * s + az * k, air = min(14, hypot(lx, lz)), T0 = c.tr, spin = min(1, T0 * T0 * .022);
    c.up += (clamp(-c.lvy * .085 - .1, 0, 1) - c.up) * min(1, dt * 6);
    const gx = clamp(lx * .062 + T0 * .07, -.8, .8), gz = clamp(lz * .085, -1.15, .7), sway = sin(c.ph * .31) * min(.16, .02 + air * .022), kx = clamp(lx * .062 + T0 * .15 + sway, -1, 1), kz = clamp(lz * .085 - spin * .75 - c.up * .85, -1.4, .5), Q = c.ch;
    for (let r = 0; r < 2; r++) { const h = D / 2; c.vx += ((gx - c.x) * 70 - c.vx * 9) * h; c.vz += ((gz - c.z) * 70 - c.vz * 9) * h; c.x += c.vx * h; c.z += c.vz * h; c.vt += ((T0 - c.tw) * 60 - c.vt * 7) * h; c.tw += c.vt * h; c.vf += ((min(1, spin + c.up * .35) - c.fl) * 55 - c.vf * 7) * h; c.fl += c.vf * h;
      for (let i = 0, X = kx, Z = kz; i < NL; i++) { const j = i * 4, K = 85 - i * 9, d = 8.6 - i * .7; Q[j + 2] += (((i ? kx * .35 + X * .65 : kx) - Q[j]) * K - Q[j + 2] * d) * h; Q[j + 3] += (((i ? kz * .35 + Z * .65 : kz) - Q[j + 1]) * K - Q[j + 3] * d) * h; X = Q[j] += Q[j + 2] * h; Z = Q[j + 1] += Q[j + 3] * h; } }
    c.amp += (min(.13, .016 + air * .011 + spin * .03) - c.amp) * (1 - Math.exp(-dt * 5)); c.ph += dt * (2.6 + air * .75); if (c.ph > 6283.18) c.ph -= 6283.18; // волна бежит без скачков, как бы ни менялась скорость
    const B = a.body, amp = c.amp, ph = c.ph; up.set(0, 1, 0).applyQuaternion(q0.copy(B.quaternion).invert()); const ux = up.x, uy = up.y, uz = up.z, by = B.position.y, fl = env.fl + .012, gp = env.gp || 0; nn.set(0, cos(gp), -sin(gp)); const nb = nn.y * B.position.y + nn.z * B.position.z - fl * nn.y; nn.applyQuaternion(q0); const nx = nn.x, ny = nn.y, nz = nn.z; // пол — плоскость, на склоне наклонная
    const L = a.legs, i0 = L[0].position.x < L[1].position.x ? 0 : 1, th = i => { e.set(0, -1, 0).applyQuaternion(L[i].quaternion); return Math.atan2(-e.z, max(.02, -e.y) * (e.y > 0 ? -1 : 1)); }, tL = th(i0), tR = th(1 - i0), kL = a.knees[i0].rotation.x, kR = a.knees[1 - i0].rotation.x, yh = c.yh, legR = .15;
    const lying = abs(uz) > .5, lay = ss(.55, .95, abs(uz)), H = a.hd, hy = H.position.y;
    CX[0] = CY[0] = CZ[0] = 0; for (let i = 0; i < NL; i++) { const X = clamp(Q[i * 4], -1.1, 1.1), Z = clamp(-Q[i * 4 + 1], -.3, 1.5); CX[i + 1] = CX[i] + sin(X); CY[i + 1] = CY[i] + 1 - cos(X) * cos(Z); CZ[i + 1] = CZ[i] - sin(Z); }
    for (const m of c.list) { if (!m.o.visible) continue; const R = m.rest, W = m.W, O = m.out, n = O.length / 3, kind = m.kind;
      if (kind === 'foot') { // подошва ложится ровно, носок не уходит в землю
        const g = m.leg, f = env.sole ? env.sole[g] : 1; q0.copy(B.quaternion).multiply(L[g].quaternion).multiply(a.knees[g].quaternion); const zy = e.set(0, 0, 1).applyQuaternion(q0).y, yy = t.set(0, 1, 0).applyQuaternion(q0).y, to = yy > .1 ? clamp(Math.atan2(zy - (env.pitch ? env.pitch[g] : 0), max(.02, yy)), -1.5, 1.5) * f : zy < 0 ? -1.15 : 0, be = m.be === undefined || m.be > 5 ? to : m.be + (to - m.be) * min(1, dt * 22); // на колене носок вытянут назад
        if (abs(be - (m.be ?? 9)) < .004) continue; m.be = be; for (let i = 0; i < n; i++) { const j = i * 3, u = be * ss(0, .05, W[i * 4 + 3]), C = cos(u), S = sin(u), y = R[j + 1] + .1, z = R[j + 2]; O[j] = R[j]; O[j + 1] = y * C - z * S - .1; O[j + 2] = y * S + z * C; } put(m); continue;
      }
      for (let i = 0; i < n; i++) { const j = i * 3, w = i * 4; let x = R[j], y = R[j + 1], z = R[j + 2]; const h = W[w + 3], x0 = x, z0 = z;
        if (kind === 'skirt') {
          const sd = W[w + 2], q = tL + (tR - tL) * sd, side = ss(-.4, .4, q), wt = max(lay, W[w] + (W[w + 1] - W[w]) * side), an = q * wt * ss(0, .07, h), kn = (kL + (kR - kL) * sd) * wt, mm = min(1, abs(an) / .9); let yy = y - yh;
          if (mm > .01) z += ((z > 0 ? min(z, legR + .02) : max(z, -legR - .02)) - z) * mm;
          if (kn > .02 && yy < -.2) { const Y = yy + .2, C = cos(kn), S = sin(kn); yy = Y * C - z * S - .2; z = Y * S + z * C; }
          if (an) { const C = cos(an), S = sin(an), Y = yy; yy = Y * C - z * S; z = Y * S + z * C; } y = yy + yh;
          const fr = h * (1 - mm), sag = fr * .62; x -= ux * sag; y += (1 - uy) * sag; z -= uz * sag;
          if (lying && abs(x) < c.lx + .17) { if (uz > 0 && z0 > .03) z = max(z, legR); if (uz < 0 && z0 < -.03) z = min(z, -legR); }
          const sw = fr * (c.x * x0 + c.z * z0 < 0 ? .3 : 1); x += c.x * sw * .8; z += c.z * sw * .8; const g = 1 + c.up * h * 1.1 + c.fl * h * .75 + sin(ph + x0 * 7 + z0 * 6) * amp * h * 1.6; x *= g; z *= g; y += (c.up * .9 + c.fl * .45) * h * h; { const u = -c.tw * h * .13, C = cos(u), S = sin(u), X = x; x = X * C + z * S; z = z * C - X * S; }
        } else if (kind === 'cape') {
          const u = min(NL, h / m.hm * NL), g = min(NL - 1, u | 0), r = u - g, L1 = m.hm / NL, rp = sin(ph - h * 5.5 + x0 * 2.2) * amp * h;
          x += (CX[g] + (CX[g + 1] - CX[g]) * r) * L1 + rp * .35 - ux * h * .7; y += (CY[g] + (CY[g + 1] - CY[g]) * r) * L1 + (1 - uy) * h * .7; z += (CZ[g] + (CZ[g + 1] - CZ[g]) * r) * L1 - rp * 1.1 + c.tw * x0 * h * .16 - uz * h * .7; x *= 1 + c.fl * h * .28;
          { const lim = z0 + .012, q = z - lim, w = .05 * min(1, h * 3); z = lim + (q - Math.sqrt(q * q + w * w)) / 2; } if (env.tight) { const lim = -env.tight - .1 + clamp(z0 - m.zm, -.1, .1) * .7, q = z - lim, w = .03; z = lim + (q + Math.sqrt(q * q + w * w)) / 2; } // подкладка не слипается с лицом
        } else { const rp = sin(ph - h * 7 + x0 * 5) * amp * h, back = z0 < .12 ? 1 : .35, g = min(NL - 1, h * 7 | 0) * 4; x += (Q[g] * h * .75 + rp * .6 - ux * h * .6) * back; z += (min(.1, Q[g + 1] * h * .8) + rp * .5 - uz * h * .6) * back; y += (1 - uy) * h * .5 + (1 - cos(c.z)) * h * .5 * back; }
        const Y = kind === 'hair' ? y + hy : y, df = -(nx * x + ny * Y + nz * z + nb); if (df > 0 && !(env.edge && z > .12)) { x += nx * df; y += ny * df; z += nz * df; const g = 1 + min(.4, df * .55); x *= g; if (kind === 'cape') z -= df * (env.tight ? 0 : .55) * max(0, uy); else if (kind !== 'hair') z *= g; }
        O[j] = x; O[j + 1] = y; O[j + 2] = z; }
      put(m); }
  }
  function put(m) { const A = m.at.array, id = m.id, uid = m.uid, V = m.inv, O = m.out; for (let i = 0; i < id.length; i++) { const j = uid[i] * 3, q = id[i] * 3; if (V) { e.set(O[j], O[j + 1], O[j + 2]).applyMatrix4(V); A[q] = e.x; A[q + 1] = e.y; A[q + 2] = e.z; } else { A[q] = O[j]; A[q + 1] = O[j + 1]; A[q + 2] = O[j + 2]; } } m.at.updateRange.offset = m.a * 3; m.at.updateRange.count = m.n * 3; m.at.needsUpdate = true; }
  function rest(a) { if (a.cl) for (const m of a.cl.list) { m.be = 9; m.out.set(m.rest); put(m); } } // герой далеко: одежда в обычной форме
  const atan = v => Math.atan2(sin(v), cos(v));
  window.Rig = { reach, leg, arm, free, lift, seatY, reset, fit, step, rest };
})();
