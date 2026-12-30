// Физика: форма машин, езда, столкновения, падение сбитых. Первая часть общая для сервера и браузера, Falls(env) — только для браузера.
(() => {
  const { sin, cos, tan, atan, atan2, abs, max, min, sign, hypot, sqrt, exp, PI } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  // ---------- форма ----------
  // w — полуширина, m — масса в тоннах, t — ступени кузова вдоль машины: [от, до, верх]. Нос смотрит в +z.
  const HULL = {
    24: { w: .8, m: .25, t: [[-1.6, 1.3, 1.03]] },
    25: { w: .26, m: .1, t: [[-.9, .9, .95]] },
    26: { w: .92, m: 1, t: [[-1.37, -.92, .98], [-.92, .48, 1.87], [.48, 1.37, .98]] },
    27: { w: 1.1, m: 2.6, t: [[-3.06, -.55, 1.02], [-.55, 1.36, 2.3], [1.36, 1.97, 1.15]] },
    28: { w: .98, m: .8, t: [[-1.73, .2, .78], [.2, 2.28, .62]] },
    29: { w: 1.5, m: 2.2, t: [[-2.1, -.62, 1.6], [-.62, .55, 2.83], [.55, 2.1, 2.1]] },
    30: { w: .94, m: 1.3, t: [[-1.56, 2, .95]] },
    31: { w: .92, m: 1.1, t: [[-1.85, 1.4, .95]] },
    35: { w: .85, m: .3, t: [[-1.8, 1.85, .57]] },
    36: { w: 1.5, m: 6, t: [[-4.5, 4.2, 1]] },
    37: { w: .6, m: 1.2, t: [[-3.2, 2.2, 1.2]] },
    38: { w: .85, m: .3, t: [[-.85, .85, 1.1]] },
    39: { w: .7, m: .5, t: [[-1.5, 1.5, .9]] },
    41: { w: 1.75, m: .8, t: [[-2.4, 2.2, .35]] },
  };
  for (const h of Object.values(HULL)) { h.z0 = h.t[0][0]; h.z1 = h.t[h.t.length - 1][1]; h.top = max(...h.t.map(q => q[2])); h.r = hypot(h.w, max(-h.z0, h.z1)); }
  // точка мира в осях машины: x — к левому борту, z — вперёд
  const local = (c, x, z) => { const s = sin(c.ry), k = cos(c.ry), dx = x - c.x, dz = z - c.z; return [dx * k - dz * s, dx * s + dz * k]; };
  const world = (c, x, z) => { const s = sin(c.ry), k = cos(c.ry); return [x * k + z * s, z * k - x * s]; };
  // верх кузова под точкой, если туда можно шагнуть с высоты y
  function top(kind, c, x, z, y, step = .35, m = .12) {
    const H = HULL[kind]; if (!H || abs(x - c.x) > H.r + 1 || abs(z - c.z) > H.r + 1) return -1e9; const [lx, lz] = local(c, x, z); if (abs(lx) > H.w + m) return -1e9;
    let t = -1e9; for (const q of H.t) if (lz > q[0] - m && lz < q[1] + m && c.y + q[2] <= y + step) t = max(t, c.y + q[2]); return t;
  }
  // куда вытолкнуть круг радиуса r, стоящий на высоте y ростом h: [dx, dz, глубина] или null
  function push(kind, c, x, z, y, r, h = 1.7, step = .35) {
    const H = HULL[kind]; if (!H || abs(x - c.x) > H.r + r || abs(z - c.z) > H.r + r || y + h < c.y + .1) return null;
    let a = 9, b = -9; for (const q of H.t) if (c.y + q[2] > y + step) { a = min(a, q[0]); b = max(b, q[1]); } if (a > b) return null;
    const [lx, lz] = local(c, x, z), ex = lx - clamp(lx, -H.w, H.w), ez = lz - clamp(lz, a, b), d = hypot(ex, ez); let nx, nz, pen;
    if (d > r) return null;
    if (d > 1e-4) { nx = ex / d; nz = ez / d; pen = r - d; }
    else { const px = H.w - abs(lx), pf = b - lz, pb = lz - a, m = min(px, pf, pb); nx = nz = 0; if (m === px) nx = lx < 0 ? -1 : 1; else nz = m === pf ? 1 : -1; pen = m + r; }
    const [dx, dz] = world(c, nx, nz); return [dx, dz, pen];
  }
  // кузов как ряд круглых препятствий: их понимают поиск пути и шаг зверей
  function discs(kind, c) {
    const H = HULL[kind]; if (!H) return []; const L = H.z1 - H.z0, w = H.w + .04, n = max(1, Math.ceil(L / (w * 1.25))), out = [];
    for (let i = 0; i < n; i++) { const z = n < 2 ? (H.z0 + H.z1) / 2 : H.z0 + w * .85 + (L - w * 1.7) * i / (n - 1), [dx, dz] = world(c, 0, z); out.push({ x: c.x + dx, z: c.z + dz, r: w, bot: c.y - .2, top: c.y + H.top, car: c.id }); }
    return out;
  }
  // две машины: [нормаль от второй к первой x, z, глубина, точка касания x, z] или null
  function clash(ka, a, kb, b) {
    const A = HULL[ka], B = HULL[kb]; if (!A || !B || hypot(a.x - b.x, a.z - b.z) > A.r + B.r || a.y > b.y + B.top - .1 || b.y > a.y + A.top - .1) return null;
    const box = (H, c) => { const m = (H.z0 + H.z1) / 2, [ox, oz] = world(c, 0, m), s = sin(c.ry), k = cos(c.ry); return { x: c.x + ox, z: c.z + oz, u: [[k, -s, H.w], [s, k, (H.z1 - H.z0) / 2]] }; }, P = box(A, a), Q = box(B, b), dx = P.x - Q.x, dz = P.z - Q.z; let best = 1e9, nx = 0, nz = 0;
    for (const [x, z] of [...P.u, ...Q.u]) { const R = o => o.u.reduce((s, u) => s + abs(u[0] * x + u[1] * z) * u[2], 0), d = dx * x + dz * z, p = R(P) + R(Q) - abs(d); if (p <= 0) return null; if (p < best) { best = p; nx = d < 0 ? -x : x; nz = d < 0 ? -z : z; } }
    const tip = (o, x, z) => { let px = o.x, pz = o.z; for (const u of o.u) { const d = u[0] * x + u[1] * z; if (abs(d) > .12) { px += u[0] * u[2] * sign(d); pz += u[1] * u[2] * sign(d); } } return [px, pz]; }, [ax, az] = tip(P, -nx, -nz), [bx, bz] = tip(Q, nx, nz);
    return [nx, nz, best, (ax + bx) / 2, (az + bz) / 2];
  }

  // ---------- езда ----------
  // Машина стоит на двух осях. Каждая держит дорогу только до своего предела, вес в разгоне уходит назад, а в торможении вперёд.
  // s: u — скорость вперёд, w — вбок, r — поворот кузова, st — руль. Вид из-под капота: L база, a доля веса спереди, st — наибольший угол колёс.
  const G = 22, CAR = {
    24: { L: 2, f: .5, st: .62, mu: .8, k: 1.1 }, 25: { L: 1.3, f: .5, st: .75, mu: .95, k: .8, bike: 1 },
    26: { L: 1.8, f: .5, st: .6, mu: .95, k: 1 }, 27: { L: 3.2, f: .5, st: .62, mu: .8, k: 1.12 },
    28: { L: 2.5, f: .46, st: .56, mu: 1.1, k: .95 }, 29: { L: 2.4, f: .5, st: .66, mu: .9, k: 1.1 },
    30: { L: 2.3, f: .5, st: .64, mu: .88, k: 1.05 }, 31: { L: 2.1, f: .5, st: .62, mu: .9, k: 1 },
  };
  const tyre = a => sin(1.42 * atan(8.5 * a)); // хватка растёт до ~10° увода, дальше шина скользит и держит хуже
  function drive(s, kind, o, dt) { // o: steer −1…1 (вправо +), grip, hand — ручник, gas 0…1, ax — ускорение вперёд, side — уклон вбок, air
    const C = CAR[kind] || CAR[26], b = C.L * C.f, a = C.L - b, n = Math.ceil(dt / .006), h = dt / n; if (!n) return s;
    for (let i = 0; i < n; i++) {
      const v = abs(s.u), sp = hypot(s.u, s.w), beta = v > 1 ? atan2(s.w, v) : 0, slide = min(1, max(0, abs(beta) - .24) / .25);
      s.st += (o.steer - s.st) * (1 - exp(-h * (o.steer ? 8.5 : 13)));
      if (o.air) { s.r *= exp(-h * .5); continue; }
      // занос начинает ручник в повороте, держит газ и руль; отпустил или вывернул навстречу — машина выравнивается
      const D = s.dr || 0, on = s.u > (D ? 2.4 : 4.4) && !o.wet; s.dr = on && o.hand && abs(s.st) > .3 ? D || sign(s.st) : D && on && o.gas > .1 && o.steer * D > -.2 && abs(beta) > .14 && s.dt < .7 ? D : 0; s.dt = o.steer * D > .2 ? 0 : (s.dt || 0) + h;
      const mu = C.mu * o.grip * G;
      // на скорости руль не вывернуть сильнее, чем способны удержать шины; в заносе открыт весь угол, чтобы ловить машину
      const lim = min(C.st, atan(C.L * mu * 1.02 / max(1, s.u * s.u)) + .085), full = lim + (C.st - lim) * slide * (o.steer * beta < 0 ? 1 : .35), d = -s.st * full * (s.u < -.2 ? -1 : 1);
      const load = clamp(o.ax * .22 / (C.L * G) * 2.2, -.22, .22), nf = C.f - load, nr = 1 - nf, u1 = max(v, 1.6);
      const af = atan2(s.w + a * s.r, u1) - d, ar = atan2(s.w - b * s.r, u1);
      const spin = 1.14 - (o.gas || 0) * (.06 + (o.steer * beta > 0 ? .5 : .05) * slide) * (kind === 28 ? 1.15 : 1);
      const yf = -mu * nf * tyre(af), yr = -mu * nr * tyre(ar) * (s.dr ? .86 : o.hand ? .5 : spin);
      const t = clamp((max(v, abs(s.w)) - 1.2) / 2.6, 0, 1), sg = s.u < 0 ? -1 : 1;
      s.w += (yf * cos(d) + yr - s.u * s.r - (o.side || 0)) * h; s.r += (a * yf * cos(d) - b * yr) / (a * b * C.k) * h;
      s.u += (s.w * s.r - yf * sin(d) * sg) * h * t; // шагом колёса катятся без сноса и ход не тормозят
      const now = hypot(s.u, s.w); if (sp > 3 && now < sp && now > .1) { const q = (sp - (sp - now) * (o.gas ? .28 : .42)) / now; s.u *= q; s.w *= q; } // боком машина теряет ход, но не встаёт колом
      // шагом машина просто катится за колёсами
      const kr = s.u * tan(d * sg) / C.L, kw = b * kr; s.r = kr + (s.r - kr) * (1 - (1 - t) * min(1, h * 26)); s.w = kw + (s.w - kw) * (1 - (1 - t) * min(1, h * 26));
      // помощник: не даёт развернуться волчком и мягко возвращает нос, когда руль отпущен
      if (sp > 4) { const over = abs(beta) - (o.hand ? .5 : .55); if (over > 0) { s.r += sign(beta) * over * 60 * h * sg; s.w *= exp(-h * over * 3); } s.r *= exp(-h * (slide ? (o.steer * beta > 0 ? .6 : 4) : .25)); }
      if (s.dr && sp > 4) { const to = (yf + yr) / sp + 4.2 * (beta - s.dr * (.22 + .3 * max(0, s.st * s.dr) + (o.hand ? .1 : 0))); s.r += (to - s.r) * min(1, h * 9); }
      s.r = clamp(s.r, -2.9, 2.9);
    }
    if (abs(s.u) < .12 && abs(s.w) < .3 && abs(o.ax) < .1) s.w = s.r = 0;
    s.slip = hypot(s.u, s.w) > .5 ? atan2(s.w - b * s.r, max(1, abs(s.u))) : 0; // увод задних колёс: по нему дым, следы и очки заноса
    return s;
  }

  // ---------- падение ----------
  // Тело — связка точек с весом: таз, плечи и голова держат форму, кисти и ступни болтаются на свою длину.
  // Точки летят, бьются о землю, скользят и останавливаются сами, поэтому каждое падение выходит своим. Потом сбитый встаёт.
  function Falls(env) {
    const T = env.THREE, F = {}, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), q0 = new T.Quaternion(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), m4 = new T.Matrix4(), ax = V(), ay = V(), az = V(), v0 = V(), v1 = V(), UP = V(0, 1, 0), ss = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    const mk = (pts, vel, rad) => ({ p: pts, o: pts.map((p, i) => p.clone().addScaledVector(vel[i], -H)), r: rad, g: pts.map(() => 0), hit: 0, acc: 0 }), H = 1 / 120;
    function sim(B, dt, links) { // Верле: шаг, связи, земля
      const { p, o, r, g } = B; for (let i = 0; i < p.length; i++) g[i] = env.ground(p[i].x, p[i].z, p[i].y + .25); B.acc = min(.06, B.acc + dt);
      while (B.acc >= H) { B.acc -= H;
        for (let i = 0; i < p.length; i++) { const a = p[i], b = o[i], x = a.x, y = a.y, z = a.z, air = .9985; a.x += (x - b.x) * air; a.y += (y - b.y) * air - 20 * H * H; a.z += (z - b.z) * air; b.set(x, y, z); }
        for (let n = 0; n < 5; n++) { for (const [i, j, d, k] of links) { const a = p[i], b = p[j]; let dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z; const l = sqrt(dx * dx + dy * dy + dz * dz) || 1e-4; if (k === 1 && l < d || k === 2 && l > d) continue; const wi = B.m ? B.m[i] : 1, wj = B.m ? B.m[j] : 1, q = (l - d) / l / (wi + wj); a.x += dx * q * wi; a.y += dy * q * wi; a.z += dz * q * wi; b.x -= dx * q * wj; b.y -= dy * q * wj; b.z -= dz * q * wj; }
          for (let i = 0; i < p.length; i++) { const a = p[i], f = g[i] + r[i]; if (a.y < f) { const b = o[i], vy = (a.y - b.y) / H; if (vy < -3.5) B.hit = max(B.hit, -vy); a.y = f; if (!n) { b.y = f + min(0, vy) * H * .22; b.x += (a.x - b.x) * .075; b.z += (a.z - b.z) * .075; } } } }
        for (let i = 0; i < p.length; i++) { const a = p[i], b = o[i], dy = (a.y - b.y) / H, dh = hypot(a.x - b.x, a.z - b.z) / H; if (dy > 5.5) b.y = a.y - 5.5 * H; if (dh > 15) { const q = 15 / dh; b.x = a.x - (a.x - b.x) * q; b.z = a.z - (a.z - b.z) * q; } } // выталкивание из земли не превращается в прыжок
      }
    }
    const lift = B => { let d = 0; B.p.forEach((a, i) => { d = max(d, env.ground(a.x, a.z, a.y + .4) + B.r[i] - a.y); }); if (d > 0) shift(B, 0, min(d, 1), 0); return B; }; // стартуем над землёй
    const shift = (B, x, y, z) => { for (let i = 0; i < B.p.length; i++) { B.p[i].x += x; B.p[i].y += y; B.p[i].z += z; B.o[i].x += x; B.o[i].y += y; B.o[i].z += z; } };
    const frame = (up, side) => { ay.copy(up).normalize(); ax.copy(side).addScaledVector(ay, -side.dot(ay)).normalize(); az.crossVectors(ax, ay); return q0.setFromRotationMatrix(m4.makeBasis(ax, ay, az)); };

    // ---------- человек ----------
    F.man = (a, k) => {
      const b = a.body, S = a.g.scale.x, ry = q1.setFromAxisAngle(UP, a.g.rotation.y).clone(), w = v => v.applyQuaternion(b.quaternion).add(b.position).multiplyScalar(S).applyQuaternion(ry).add(a.g.position), I = a.arms[0].position.x * a.legs[0].position.x > 0 ? [0, 1] : [1, 0]; // у модели руки и ноги пронумерованы с разных сторон
      const loc = [a.legs[0].position.clone(), a.legs[1].position.clone(), a.arms[I[0]].position.clone(), a.arms[I[1]].position.clone(), V(0, a.hd.position.y + .2, 0)], ends = [...I.map(i => env.end(a, a.arms[i], a.elbows[i], .15).clone()), ...[0, 1].map(i => env.end(a, a.legs[i], a.knees[i], .2).clone())];
      const P = [...loc.map(v => w(v.clone())), ...ends.map(v => v.multiplyScalar(S).applyQuaternion(ry).add(a.g.position))], LA = (abs(a.elbows[0].position.y) + .15) * .97 * S, LL = (abs(a.knees[0].position.y) + .2) * .97 * S;
      // удар приходится по ногам и тазу, поэтому верх отстаёт и тело опрокидывает на капот
      const e = () => (Math.random() - .5) * .9, vel = [1.12, 1.12, .62, .62, .5, .55, .55, 1.25, 1.25].map((f, i) => V(k.vx * f + e(), k.vy * (i < 2 || i > 6 ? 1.08 : .85) + e() * .6, k.vz * f + e())), L = [];
      for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) L.push([i, j, P[i].distanceTo(P[j])]);
      for (let i = 0; i < 2; i++) { L.push([2 + i, 5 + i, LA, 1], [2 + i, 5 + i, LA * .45, 2], [i, 7 + i, LL, 1], [i, 7 + i, LL * .5, 2], [i, 5 + i, .2 * S, 2], [4, 5 + i, .3 * S, 2]); } L.push([7, 8, .2 * S, 2], [5, 6, .24 * S, 2]);
      const B = mk(P, vel, [.13, .13, .14, .14, max(.2, (a.fit?.rz || .28) * .92), .05, .05, .04, .04].map(v => v * S)); B.m = [.7, .7, .75, .75, .9, 1.6, 1.6, 1.4, 1.4];
      lift(B); a.sit = false; a.ko = { B, L, S, loc, I, t: 0, T: k.T, up: 0, x: a.g.position.x, z: a.g.position.z, blob: !!a.fit?.blob, dust: 0 }; if (a.mo) a.mo.stop = true;
    };
    const mid = (B, out) => out.copy(B.p[0]).add(B.p[1]).multiplyScalar(.5);
    F.stop = a => { a.ko = null; };
    F.sim = (a, dt, mine) => { // mine — свой герой: точка на карте идёт за телом. Чужой: тело подтягивается к присланному месту
      const K = a.ko, B = K.B, p = a.g.position; K.t += dt; if (K.t >= K.T) { a.ko = null; return false; } if (K.up) return true;
      sim(B, dt, K.L); if (B.hit > 3.5 && !K.dust) { K.dust = 1; env.thud(p, B.hit); }
      mid(B, v0); if (mine) { const q = env.wall(v0.x, v0.z, max(p.y, env.ground(v0.x, v0.z, p.y + .3))); if (q) { const dx = q.x - v0.x, dz = q.z - v0.z; if (abs(dx) + abs(dz) > 1e-4) { shift(B, dx, 0, dz); for (const [i, o] of B.o.entries()) { o.x += (B.p[i].x - o.x) * .7; o.z += (B.p[i].z - o.z) * .7; } } } mid(B, v0); let low = 1e9; for (let i = 0; i < B.p.length; i++) low = min(low, B.p[i].y - B.r[i]); p.x = v0.x; p.z = v0.z; p.y += (max(env.ground(p.x, p.z, p.y + .4), min(low, v0.y)) - p.y) * min(1, dt * 14); }
      else if (K.t > .2) { const f = min(1, dt * 4); shift(B, (a.target.x - v0.x) * f, 0, (a.target.z - v0.z) * f); p.x = v0.x + (a.target.x - v0.x) * f; p.z = v0.z + (a.target.z - v0.z) * f; }
      const side = v1.copy(B.p[3]).sub(B.p[2]).add(B.p[1]).sub(B.p[0]).multiplyScalar(sign(K.loc[1].x - K.loc[0].x)), up = v0.copy(B.p[2]).add(B.p[3]).sub(B.p[0]).sub(B.p[1]); K.q = (K.q || new T.Quaternion()).copy(frame(up, side));
      if (K.t > K.T - .85) { K.up = K.t; az.set(0, 0, 1).applyQuaternion(K.q); ay.set(0, 1, 0).applyQuaternion(K.q); const back = az.y > 0; K.hip = mid(B, V()); K.ends = B.p.slice(5).map(v => v.clone()); K.yaw = hypot(ay.x, ay.z) > .3 ? atan2(back ? -ay.x : ay.x, back ? -ay.z : ay.z) : atan2(az.x, az.z); if (mine) { a.g.rotation.y = K.yaw; p.y = env.ground(p.x, p.z, p.y + .3); } }
      return true;
    };
    F.pose = (a, dt) => {
      const K = a.ko, b = a.body, p = a.g.position, S = K.S, yaw = q1.setFromAxisAngle(UP, a.g.rotation.y).clone(), inv = yaw.clone().invert(), toG = v => v.sub(p).applyQuaternion(inv).multiplyScalar(1 / S), hipL = v1.copy(K.loc[0]).add(K.loc[1]).multiplyScalar(.5).clone();
      if (!K.q) return; let ends = K.up ? null : K.B.p.slice(5).map(v => toG(v.clone())), hip;
      if (!K.up) { b.quaternion.copy(inv).multiply(K.q); hip = toG(mid(K.B, V())); }
      else { // встаёт: подбирает ноги, опирается руками, садится, поднимается
        const u = clamp((K.t - K.up) / (K.T - K.up), 0, 1), turn = ss(u / .8), rise = ss((u - .3) / .7), crouch = sin(PI * clamp((u - .25) / .75, 0, 1)); q2.setFromAxisAngle(ax.set(1, 0, 0), .55 * crouch); q2.premultiply(yaw); q0.copy(K.q).slerp(q2, turn); b.quaternion.copy(inv).multiply(q0);
        const lie = toG(K.hip.clone()); hip = lie.clone().lerp(V(0, hipL.y, 0), rise); hip.x = lie.x * (1 - ss(u / .7)); hip.z = lie.z * (1 - ss(u / .7)) - .12 * crouch; hip.y = max(hip.y, .13);
        const E = K.ends.map(v => toG(v.clone())), f = ss(u / .5), h = ss(u / .32), d = ss((u - .5) / .5); ends = E.map((v, i) => { if (i > 1) return v.lerp(V(K.loc[i - 2].x, 0, 0), f).setY(max(0, v.y) + .1 * sin(PI * f)); const x = K.loc[2 + i].x; return v.lerp(V(x * 1.25, .06, .12), h).lerp(V(x * 1.12, .55, .05), d); });
      }
      b.position.copy(hip).sub(hipL.applyQuaternion(b.quaternion)); if (!K.blob) for (let i = 0; i < 2; i++) { env.arm(a, K.I[i], ends[i].x, ends[i].y, ends[i].z); env.leg(a, i, ends[2 + i].x, ends[2 + i].y, ends[2 + i].z); }
    };
    F.head = a => a.ko && !a.ko.up ? a.ko.B.p[4] : null;

    // ---------- зверь ----------
    const LK = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) LK.push([i, j]);
    F.beast = (o, k, size) => {
      const p = o.g.position, two = !!o.arms || o.legs && o.legs.length < 3, hw = size.r * (two ? .55 : .5), hl = size.r * (two ? .4 : 1.05), h = size.h * (two ? .95 : .82), ry = o.g.rotation.y, s = sin(ry), c = cos(ry), l = hypot(k.vx, k.vz) || 1, ux = k.vx / l, uz = k.vz / l, w = min(6.5, 1.8 + l * .42) * (two ? .85 : 1) / max(.8, size.h), C = [], P = [], vel = [];
      for (const y of [0, 1]) for (const z of [-1, 1]) for (const x of [-1, 1]) { const X = x * hw * (y ? two ? .8 : .28 : 1), Y = y * h, Z = z * hl; C.push(V(X, Y, Z)); P.push(V(p.x + X * c + Z * s, p.y + Y + .02, p.z - X * s + Z * c)); const yy = Y - h * .5, side = (X * c + Z * s) * ux + (Z * c - X * s) * uz; vel.push(V(k.vx - ux * w * yy + (Math.random() - .5) * .5, k.vy + w * side, k.vz - uz * w * yy + (Math.random() - .5) * .5)); }
      const b = o.body; o.fall = { B: lift(mk(P, vel, P.map(() => .02))), L: LK.map(([i, j]) => [i, j, P[i].distanceTo(P[j])]), C, t: 0, T: k.T, q: new T.Quaternion(), sp: b.position.clone(), sq: b.quaternion.clone(), up: 0, h };
    };
    F.beastStep = (o, dt) => {
      const K = o.fall, b = o.body, B = K.B, p = o.g.position, S = o.g.scale.x, done = () => { b.position.copy(K.sp); b.quaternion.copy(K.sq); o.fall = null; for (const l of [...(o.legs || []), ...(o.arms || [])]) l.rotation.x = 0; return false; }; K.t += dt; if (K.t >= K.T) return done();
      const gq = o.g.quaternion, inv = q1.copy(gq).invert().clone(), low = v1.set(0, 0, 0).clone(); let q;
      if (!K.up) {
        sim(B, dt, K.L); if (B.hit > 3.5 && !K.dust) { K.dust = 1; env.thud(p, B.hit); } const P = B.p; v0.set(0, 0, 0); for (const v of P) v0.addScaledVector(v, .125); const f = min(1, dt * 5) * (K.t > .15 ? 1 : 0); shift(B, (p.x - v0.x) * f, 0, (p.z - v0.z) * f);
        const up = v0.set(0, 0, 0), side = v1.set(0, 0, 0); for (let i = 0; i < 4; i++) up.add(P[i + 4]).sub(P[i]); for (let i = 0; i < 8; i++) side.addScaledVector(P[i], i & 1 ? 1 : -1); K.q.copy(frame(up, side)); q = K.q; for (let i = 0; i < 4; i++) low.addScaledVector(P[i], .25); K.vy = (P[0].y - B.o[0].y) / H; K.sp2 = hypot(P[0].x - B.o[0].x, P[0].z - B.o[0].z) / H;
        if (K.t > K.T - .8) { K.up = K.t; K.low = low.clone(); K.uq = K.q.clone(); }
      } else { const u = (K.t - K.up) / (K.T - K.up), e = ss(u); q = K.q.copy(K.uq).slerp(q2.setFromAxisAngle(UP, o.g.rotation.y), e); let m = 1e9; for (const c of K.C) m = min(m, v0.copy(c).applyQuaternion(q).y); low.copy(K.low).lerp(p, e); low.y = env.ground(p.x, p.z, p.y + .3) - m; K.sp2 = 3 * (1 - u); }
      b.quaternion.copy(inv).multiply(q); b.position.copy(low).sub(p).applyQuaternion(inv).multiplyScalar(1 / S);
      const sw = min(1, (K.sp2 || 0) * .16), rest = K.up ? 1 - ss((K.t - K.up) / (K.T - K.up)) : 1; (o.legs || []).forEach((l, i) => { const to = (sin(K.t * 13 + i * 2.1) * .75 * sw + (i & 1 ? .22 : -.2) * (1 - sw)) * rest; l.rotation.x += (to - l.rotation.x) * min(1, dt * 14); }); if (o.arms) o.arms.forEach((l, i) => { const to = (-.6 - sin(K.t * 11 + i * 3) * 1.1 * sw) * rest; l.rotation.x += (to - l.rotation.x) * min(1, dt * 12); });
      return true;
    };
    return F;
  }

  const PH = { HULL, CAR, G, local, world, top, push, discs, clash, drive };
  if (typeof module !== 'undefined') { module.exports = PH; return; }
  window.PHYS = PH; PH.Falls = Falls;
})();
