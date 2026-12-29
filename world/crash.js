// Сервер: машины твёрдые, сбивают людей и зверей, толкают друг друга.
module.exports = (Room, D) => {
  const { VEH, HOST, BOSS, isVeh, r2, num, wrap, mobHits, seatHeight } = D, PH = require('./public/physics.js'), R = Room.prototype, hyp = Math.hypot, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const o = {}; for (const k of ['stepMobs', 'stepVehicle', 'xMsg2', 'petRide']) o[k] = R[k];
  const LAND = new Set([24, 25, 26, 27, 28, 29, 30, 31]), HUGE = m => m.mega || m.big || m.kind === 10 || m.kind === 32 || m.kind === 40 && !m.min, LIGHT = m => m.kind !== 8 && m.kind !== 23 && m.kind !== 33 && m.kind !== 34; // призраки и птицы сквозь машины летают

  // ---------- препятствия ----------
  R.carObs = function (x, z, far) { // круги кузовов рядом с точкой; пересчитываются, только когда машина сдвинулась
    const out = []; for (const c of this.carL || []) { const d = far + PH.HULL[c.kind].r; if (Math.abs(c.x - x) > d || Math.abs(c.z - z) > d) continue; const k = c.x + ',' + c.z + ',' + c.y + ',' + c.ry; if (c.dsK !== k) { c.dsK = k; c.ds = PH.discs(c.kind, c); } for (const q of c.ds) out.push(q); }
    return out;
  };
  R.carMix = function (L, m, far = 3.5) {
    if (!this.carL || !this.carL.length || !LIGHT(m) || HUGE(m) || m.car) return L; const C = this.carObs(m.x, m.z, far); if (!C.length) return L;
    const b = this.bodyOf(m), own = m.owner && this.byId(m.owner), mine = own && (own.riding || own.seat); return L.concat(C.filter(q => q.car !== mine && !mobHits(m.x, m.y, m.z, b, q))); // кто уже внутри — тот выходит; к машине хозяина питомец подбегает вплотную
  };

  // ---------- шаг ----------
  R.stepMobs = function (dt, now) {
    this.carL = []; for (const m of this.mobs.values()) if (isVeh(m.kind) && PH.HULL[m.kind]) this.carL.push(m);
    o.stepMobs.call(this, dt, now); if (!this.carL.length) return;
    for (const m of this.mobs.values()) { // машина наехала тихонько или встала на зверя — отодвигаем его от борта
      if (isVeh(m.kind) || !LIGHT(m) || HUGE(m) || m.car || m.kn || m.rider || m.fly) continue; let b = null;
      for (const c of this.carL) { const d = PH.HULL[c.kind].r + 1; if (Math.abs(c.x - m.x) > d || Math.abs(c.z - m.z) > d) continue; b = b || this.bodyOf(m); const f = PH.push(c.kind, c, m.x, m.z, m.y, b.r * .7, b.h); if (!f) continue; const s = Math.min(f[2], .4); this.moveTo(m, m.x + f[0] * s, m.z + f[1] * s, undefined, (x, z) => this.W.lavaAt(x, z), 1.3, false, 1); break; }
    }
  };
  // сбитый зверь летит, скользит, лежит и встаёт; пока идёт падение, своих дел у него нет
  R.knStep = function (m, dt, now) {
    const k = m.kn; if (!k) return false; m.st = 0;
    if (now > k.end) { m.kn = null; if (k.by && !m.owner && !HOST.has(m.kind) && m.kind !== 40 && m.kind !== 11) { const p = this.byId(k.by); if (p) m.kind === 1 ? this.anger(m, p) : this.scare(m, k); } return false; }
    if (now > k.air) { const f = Math.exp(-dt * 4.2); k.vx *= f; k.vz *= f; } if (hyp(k.vx, k.vz) < .15) return true; const W = this.W;
    if (!this.moveTo(m, m.x + k.vx * dt, m.z + k.vz * dt, undefined, (x, z) => W.lavaAt(x, z) || W.height(x, z) < .1 && W.height(m.x, m.z) > .1, 1.3, false, 1)) { k.vx *= -.25; k.vz *= -.25; } return true;
  };

  // ---------- наезд ----------
  R.carHit = function (c, me, ox, oz, now) {
    const H = PH.HULL[c.kind]; if (!H) return; const dt = cl((now - (c.hitAt || now - 66)) / 1000, .045, .4); c.hitAt = now; const dx = c.x - ox, dz = c.z - oz, d = hyp(dx, dz); if (d > 12) { c.svx = c.svz = 0; return; }
    const q = .5; c.svx = (c.svx || 0) * (1 - q) + dx / dt * q; c.svz = (c.svz || 0) * (1 - q) + dz / dt * q; const sp = Math.min(hyp(c.svx, c.svz), VEH[c.kind].spd * 1.7); if (sp < 4.2 || VEH[c.kind].air && c.y > this.W.ground(c.x, c.z) + 2) return;
    const ux = c.svx / hyp(c.svx, c.svz), uz = c.svz / hyp(c.svx, c.svz), n = Math.max(1, Math.ceil(d / .9)), pose = { x: 0, y: c.y, z: 0, ry: c.ry };
    const touch = (x, y, z, r, h) => { if (hyp(x - c.x, z - c.z) > H.r + r + d + .5) return null; for (let i = n; i > 0; i--) { pose.x = ox + dx * i / n; pose.z = oz + dz * i / n; const f = PH.push(c.kind, pose, x, z, y, r, h); if (f && (f[2] > r + .25 || f[0] * ux + f[1] * uz > .4) && (x - pose.x) * ux + (z - pose.z) * uz > 0) return f; } return null; };
    const fling = (f, M) => { const k = H.m / (H.m + M), a = ux * .85 + f[0] * .32, b = uz * .85 + f[1] * .32, l = hyp(a, b) || 1, v = cl((sp * .62 + 1.6) * Math.min(1, k * 1.15), 2.4, 10.5); return { vx: r2(a / l * v), vz: r2(b / l * v), vy: r2(cl(1.8 + sp * .17, 2.4, 5) * Math.min(1, .28 + k * k * .75)), T: r2(cl(1.6 + sp * .07, 1.8, 3.1)), s: r2(cl(1 - M / (H.m + M) * 1.2, .1, 1)) }; };
    const send = (w, k) => this.broadcast({ t: 'x', k: 'kn', ...w, ...k, by: c.id, v: r2(sp) });
    for (const p of this.players.values()) {
      if (p === me || p.seat || p.riding || p.sleep || p.hp <= 0 || (p.knT || 0) > now || Math.abs(p.y - c.y) > 4) continue; const f = touch(p.x, p.y, p.z, .42, 1.7); if (!f) continue;
      this.knockMan(p, fling(f, .08), sp, send, now);
    }
    for (const m of [...this.mobs.values()]) {
      if (m === c || isVeh(m.kind) || m.car || m.kn || !LIGHT(m) && m.kind !== 23 || (m.knT || 0) > now || Math.abs(m.x - c.x) > 9 || Math.abs(m.z - c.z) > 9) continue; const b = this.bodyOf(m), f = touch(m.x, m.y, m.z, Math.max(.3, b.r * .85), b.h); if (!f) continue;
      if (m.kind === 23) { this.birdUp(m, c.x, c.z, now); continue; }
      const M = HUGE(m) ? 30 : .55 * b.r * b.r * b.h, k = fling(f, M); m.knT = now + k.T * 1000 + 700;
      if (HUGE(m)) { m.knT = now + 500; this.sendTo(me, { t: 'x', k: 'kn', by: c.id, s: .1, v: r2(sp) }); continue; } // в великана машина упирается
      if (m.rider) { const r = this.byId(m.rider); if (r === me) continue; if (r && sp > 7) { this.unride(r); this.knockMan(r, fling(f, .08), sp, send, now); } }
      m.charge = m.wu = m.stk = m.hold = null; m.kn = { vx: k.vx, vz: k.vz, x: c.x, z: c.z, air: now + k.vy / 11 * 1000, end: now + k.T * 1000, by: me.id }; send({ m: m.id }, k);
      if (HOST.has(m.kind) || m.kind === 40) this.damageMob(m, Math.round((sp - 2) * 5.5 * Math.min(1.4, .6 + H.m * .3)), me, 0, 0);
      else if (m.kind === 11) this.broadcast({ t: 'say', m: m.id, text: ['Ой! Смотри, куда едешь!', 'Эй! Тут люди ходят!', 'Ух… Права покажи!'][Math.random() * 3 | 0] });
    }
  };
  // сбить можно, вывести из игры — нет: немного здоровья остаётся всегда, и второй раз сразу не собьют
  R.knockMan = function (p, k, sp, send, now) {
    p.knT = now + k.T * 1000 + 2500; if (p.fish) { p.fish = null; this.broadcast({ t: 'fishing', id: p.id, on: 0 }); } send({ p: p.id }, k);
    const d = Math.min(cl((sp - 5) * 1.6, 0, 26), p.hp - 10); if (d >= 1) this.hurt(p, d, 0, 0, 'car', 0);
  };

  // ---------- машина о машину ----------
  R.xMsg2 = function (me, m, now, busy, cool, toast) {
    if (m.a !== 'ram') return o.xMsg2.call(this, me, m, now, busy, cool, toast);
    const c = this.mobs.get(me.riding), b = this.mobs.get(m.id), A = c && PH.HULL[c.kind], B = b && PH.HULL[b.kind]; if (!A || !B || c === b || !cool('ram' + (m.id & 3), 60) || hyp(c.x - b.x, c.z - b.z) > A.r + B.r + 1.6 || Math.abs(c.y - b.y) > 3) return true;
    let vx = num(m.vx, -20, 20), vz = num(m.vz, -20, 20); const x = num(m.x, -6e4, 6e4), z = num(m.z, -6e4, 6e4); if (vx === null || vz === null || x === null || z === null) return true;
    const v = hyp(vx, vz), top = Math.min(9, (hyp(c.svx || 0, c.svz || 0) + 3) * 1.5 * A.m / (A.m + B.m)); if (v > top) { vx *= top / v; vz *= top / v; } if (v < .1) return true;
    const ax = cl(x - b.x, -B.r, B.r), az = cl(z - b.z, -B.r, B.r), r = b.rider && this.byId(b.rider); if (r) { this.sendTo(r, { t: 'x', k: 'ram', id: b.id, vx: r2(vx), vz: r2(vz), x: r2(ax), z: r2(az) }); return true; }
    const p = b.pv || (b.pv = { vx: 0, vz: 0, w: 0 }); p.vx = cl(p.vx + vx, -8, 8); p.vz = cl(p.vz + vz, -8, 8); p.w = cl(p.w + (az * vx - ax * vz) * .28, -2.5, 2.5); return true;
  };
  R.stepVehicle = function (m, dt, now) {
    o.stepVehicle.call(this, m, dt, now); const p = m.pv; if (!p) return; if (m.rider || VEH[m.kind].air && m.y > this.W.ground(m.x, m.z) + 1) { m.pv = null; return; }
    // стоящую машину протащило: вперёд она катится легче, вбок шины держат
    const s = Math.sin(m.ry), k = Math.cos(m.ry); let u = p.vx * s + p.vz * k, w = p.vx * k - p.vz * s; const slow = (v, a) => v > 0 ? Math.max(0, v - a * dt) : Math.min(0, v + a * dt); u = slow(u, 7); w = slow(w, 15); p.w *= Math.exp(-dt * 5); p.vx = u * s + w * k; p.vz = u * k - w * s;
    if (hyp(p.vx, p.vz) < .1 && Math.abs(p.w) < .05) { m.pv = null; return; }
    if (!this.moveTo(m, m.x + p.vx * dt, m.z + p.vz * dt, undefined, null, VEH[m.kind].step || 1.3, true, 0)) { p.vx *= -.2; p.vz *= -.2; } m.ry = wrap(m.ry + p.w * dt); this.blocksDirty = true;
    for (const c of this.carL || []) if (c !== m && !c.rider) { const q = PH.clash(m.kind, m, c.kind, c); if (!q) continue; const vn = p.vx * q[0] + p.vz * q[1]; if (vn >= 0) continue; const A = PH.HULL[m.kind].m, B = PH.HULL[c.kind].m, j = -vn / (1 / A + 1 / B); p.vx += q[0] * j / A; p.vz += q[1] * j / A; const g = c.pv || (c.pv = { vx: 0, vz: 0, w: 0 }); g.vx -= q[0] * j / B; g.vz -= q[1] * j / B; }
  };
};
