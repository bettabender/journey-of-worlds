'use strict';
// Умные звери: понимают постройки. Ищут дорогу вокруг стен, через проёмы, двери и лестницы,
// сами заходят под крышу и выходят обратно, не бьют сквозь стены.
module.exports = (Room, { BS, HOST, mobHits, mobBody, r2 }) => {
  const R = Room.prototype, o = {}; for (const k of ['moveMob', 'wander', 'tick', 'bodyOf', 'thinkMob', 'stepMobs']) o[k] = R[k];
  const C = BS / 2, N = 40, W2 = N * 2 + 1, STEP = 1.3, hyp = Math.hypot; // клетка поиска — полблока: центр проёма всегда попадает в узел
  const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const CAP = 2000, WILD = 520, BUD = 2.5; // узлов на поиск, узлов на прогулку, мс на все поиски за один такт

  // отрезок задевает стену: тело радиуса r, стоящее на высоте y
  R.wSeg = function (obs, x0, z0, x1, z1, lo, hi, r) {
    const dx = x1 - x0, dz = z1 - z0, ax = Math.min(x0, x1) - r, bx = Math.max(x0, x1) + r, az = Math.min(z0, z1) - r, bz = Math.max(z0, z1) + r;
    for (const b of obs) {
      if (!b.b || b.top <= lo || b.bot >= hi || b.x1 < ax || b.x0 > bx || b.z1 < az || b.z0 > bz) continue;
      let a = 0, c = 1, no = false;
      for (const [p, d, l, h] of [[x0, dx, b.x0 - r, b.x1 + r], [z0, dz, b.z0 - r, b.z1 + r]]) {
        if (Math.abs(d) < 1e-6) { if (p < l || p > h) { no = true; break; } continue; }
        const u = (l - p) / d, v = (h - p) / d; a = Math.max(a, Math.min(u, v)); c = Math.min(c, Math.max(u, v)); if (a > c) { no = true; break; }
      }
      if (!no) return true;
    }
    return false;
  };
  // между ними стена (по грудь тому, кто выше)? Через неё не дотянуться
  R.wWall = function (m, t) {
    const lo = Math.max(m.y, t.y) + .9, hi = Math.min(m.y, t.y) + 1.1;
    const L = this.W.obsNear(m.x, m.z).filter(b => b.b && b.top > lo && b.bot < hi && !(t.x > b.x0 && t.x < b.x1 && t.z > b.z0 && t.z < b.z1));
    return L.length > 0 && this.wSeg(L, m.x, m.z, t.x, t.z, -1e9, 1e9, 0);
  };
  R.wWallC = function (m, t, now) { if (now > (m.wlT || 0)) { m.wlT = now + 350; m.wl = this.wWall(m, t); } return m.wl; }; // то же, но не чаще трёх раз в секунду

  // мелкая свита Скукотеня ростом с человека, а не со стража: проходит в дверь
  R.bodyOf = function (m) { return m.min && !m.big && !m.mega ? { r: .42, h: 1.8 } : o.bodyOf.call(this, m); };

  // ---------- двери ----------
  const doorOf = (S, b) => S.blocks.get(S.bkey(Math.floor((b.x0 + b.x1) / 2 / BS), Math.round(b.bot / BS), Math.floor((b.z0 + b.z1) / 2 / BS)));
  // питомец входит, куда пускают хозяина; житель — в незапертое. Двери на проводах сами не поддаются
  R.wMay = function (m, b) {
    if (!b || b.pw !== undefined) return false; const own = m.owner && this.byId(m.owner); if (!own && m.kind !== 11) return false;
    try { return this.canEdit(own || { uid: '~', y: m.y, prof: {} }, (b.x + .5) * BS, (b.z + .5) * BS, true); } catch { return false; }
  };
  R.wShut = function (now) {
    if (!this.wD || !this.wD.size) return;
    for (const [k, at] of this.wD) {
      if (now < at) continue; const b = this.blocks.get(k); if (!b || b.k !== 12 || !b.open) { this.wD.delete(k); continue; }
      let busy = false; for (const p of this.players.values()) if (Math.abs(p.x - (b.x + .5) * BS) < 1.5 && Math.abs(p.z - (b.z + .5) * BS) < 1.5 && Math.abs(p.y - b.y * BS) < 2) busy = true;
      if (busy || this.elDoor(b, false) === false) this.wD.set(k, now + 500); else this.wD.delete(k);
    }
  };

  // ---------- поиск дороги ----------
  // mode: 0 — к цели, 1 — прогулка, 2 — бегство от точки
  // поиск идёт кусочками, чтобы не задерживать такт сервера
  R.wFind = function* (m, gx, gz, gy, mode, shut) {
    const W = this.W, B0 = this.bodyOf(m), body = { r: B0.r + .03, h: B0.h }, hop = m.owner || m.probe ? 1 : 2, i0 = Math.round(m.x / C), j0 = Math.round(m.z / C), wild = !m.owner, zom = m.kind === 3, st = W.station.zone;
    const all = W.obsNear(m.x, m.z), doors = [], DS = new Set();
    if (mode !== 1) { const may = b => { if (!b.blk || b.k !== 12) return false; if (hyp(b.x0 - m.x, b.z0 - m.z) > 26) return false; const q = doorOf(this, b); if (!q || q.k !== 12 || !this.wMay(m, q)) return false; doors.push([b, this.bkey(q.x, q.y, q.z)]); return true; }; if (m.owner || m.kind === 11) for (const b of all) if (may(b)) DS.add(b); }
    if (!this.wL || Date.now() - this.wLt > 1200) { this.wL = new Map(); this.wLt = Date.now(); } // списки клеток общие для всех поисков
    const bk = this.wL, list = (x, z) => {
      const a = Math.floor(x / 2.5), c = Math.floor(z / 2.5), k = a * 1e6 + c; let L = bk.get(k); if (L) return L;
      const x0 = a * 2.5 - 2.3, x1 = a * 2.5 + 4.8, z0 = c * 2.5 - 2.3, z1 = c * 2.5 + 4.8;
      L = all.filter(b => b.b || b.blk ? b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 : b.x + b.r > x0 && b.x - b.r < x1 && b.z + b.r > z0 && b.z - b.r < z1); bk.set(k, L); return L;
    };
    const T = Date.now(); if (!this.wG || T - this.wGt > 9000 || this.wG.size > 60000) { this.wG = new Map(); this.wGt = T; } const G = this.wG; // высоты общие на всех, раз в 9 с заново: вдруг выкопали яму
    const gr = (i, j, raw) => { const k = i * 262144 + j; let g = G.get(k); if (g === undefined) {
      if (i & 1 || j & 1) { const a = gr(i - (i & 1), j - (j & 1), 1), b = gr(i + (i & 1), j + (j & 1), 1); if (a > -900 && b > -900 && Math.abs(a - b) < .22) g = (a + b) / 2; } // ровное место: середину не считаем
      if (g === undefined) { const x = i * C, z = j * C; g = W.lavaAt(x, z) ? -999 : W.ground(x, z); } G.set(k, g); }
      return !raw && g > -900 && (zom ? this.safe(i * C, j * C) : wild && W.inZone(i * C, j * C, st, 1)) ? -999 : g; };
    const R7 = body.r * .7, R1 = body.r + .01;
    // встать в точку, придя с высоты y: новая высота или null — те же правила, что у настоящего шага
    const stand = (x, z, g, y, px, pz, pg, V) => {
      const L = list(x, z); if (!V) V = L; let ny = g, near = false;
      for (const b of V) {
        if (!b.blk || DS.has(b)) continue; const ex = x - (x < b.x0 ? b.x0 : x > b.x1 ? b.x1 : x), ez = z - (z < b.z0 ? b.z0 : z > b.z1 ? b.z1 : z), e = ex * ex + ez * ez; if (e >= R1 * R1) continue; near = true;
        if (b.top <= ny || b.top - y > STEP || b.bot > y + STEP) continue; const on = b.top <= y + .05, r = on ? R1 : R7;
        if (e < r * r && (on || W.hopOn(b, px, y, pz, STEP, hop, L))) ny = b.top;
      }
      if (hop === 2 && y - ny > 1.6 && y > pg + .3) return null; if (wild && ny < .15) return null;
      for (const b of V) if ((near || !b.blk) && mobHits(x, ny, z, body, b) && !DS.has(b) && !(b.blk && W.hopOn(b, px, y, pz, STEP, hop, L))) return null;
      return ny;
    };
    const cc = new Map(), RC = body.r + C * 1.45, col = (i, j) => { const k = (i - i0 + N) * W2 + j - j0 + N; let V = cc.get(k); if (V) return V; const x = i * C, z = j * C; V = []; for (const b of list(x, z)) { if (DS.has(b)) continue; if (b.b || b.blk) { const ex = x - (x < b.x0 ? b.x0 : x > b.x1 ? b.x1 : x), ez = z - (z < b.z0 ? b.z0 : z > b.z1 ? b.z1 : z); if (ex * ex + ez * ez < RC * RC) V.push(b); } else if (hyp(x - b.x, z - b.z) < b.r + RC) V.push(b); } cc.set(k, V); return V; };
    // рядом с узлом вообще ничего нет — шаг можно не проверять
    const fr = new Uint8Array(W2 * W2), RF = body.r + C * .8, free = (i, j) => { const k = (i - i0 + N) * W2 + j - j0 + N; if (!fr[k]) { const x = i * C, z = j * C; let f = 1; for (const b of list(x, z)) { if (b.b || b.blk) { const ex = x - (x < b.x0 ? b.x0 : x > b.x1 ? b.x1 : x), ez = z - (z < b.z0 ? b.z0 : z > b.z1 ? b.z1 : z); if (ex * ex + ez * ez < RF * RF) { f = 2; break; } } else if (hyp(x - b.x, z - b.z) < b.r + RF) { f = 2; break; } } fr[k] = f; } return fr[k] === 1; };
    // куча по f
    const H = [], F = [], push = (n, f) => { let i = H.length; H.push(n); F.push(f); while (i) { const p = i - 1 >> 1; if (F[p] <= f) break; H[i] = H[p]; F[i] = F[p]; i = p; } H[i] = n; F[i] = f; };
    const pop = () => { const r = H[0], n = H.pop(), f = F.pop(); let i = 0; const l = H.length; if (l) { for (;;) { let c = i * 2 + 1; if (c >= l) break; if (c + 1 < l && F[c + 1] < F[c]) c++; if (F[c] >= f) break; H[i] = H[c]; F[i] = F[c]; i = c; } H[i] = n; F[i] = f; } return r; };
    const hh = (x, z, y) => { if (mode) return 0; const a = Math.abs(gx - x), b = Math.abs(gz - z); return (Math.max(a, b) + .414 * Math.min(a, b) + Math.abs(gy - y) * .8) * 1.25; };
    const nodes = new Map(), KEY = (i, j, y) => ((i - i0 + N) * W2 + j - j0 + N) * 512 + (Math.round(y / .6) & 511), done = [], end = .9 + Math.max(0, body.r - .4), cap = mode === 3 ? 300 : mode === 1 && this.wAt(m.x, m.z).lvl >= 2 ? 1200 : mode ? WILD : CAP;
    // первый узел — ближайший доступный от того места, где стоим
    const y0 = m.y, g0 = W.ground(m.x, m.z);
    for (const [a, b] of [[0, 0], ...DIR]) { const i = i0 + a, j = j0 + b, x = i * C, z = j * C, g = gr(i, j); if (g < -900 || ((a || b) && this.wSeg(list(x, z), m.x, m.z, x, z, y0 + STEP, y0 + body.h, body.r * .5))) continue; const y = stand(x, z, g, y0, m.x, m.z, g0); if (y === null || nodes.has(KEY(i, j, y))) continue; const c = hyp(x - m.x, z - m.z), n = { i, j, x, z, y, g, c, h: hh(x, z, y), p: null, d: 0 }; nodes.set(KEY(i, j, y), n); push(n, c + n.h); if (!a && !b) break; }
    let best = null, ok = false, cnt = 0, last = 0;
    while (H.length && cnt < cap) {
      if ((cnt & 7) === 7) yield;
      const n = pop(); if (n.d) continue; n.d = 1; cnt++; if (mode) done.push(n);
      else { if (!best || n.h < best.h) { best = n; last = cnt; } if (shut && cnt - last > 60) break; if (hyp(n.x - gx, n.z - gz) < end && Math.abs(n.y - gy) < 1.35 && !this.wSeg(list(n.x, n.z), n.x, n.z, gx, gz, Math.max(n.y, gy) + .9, Math.min(n.y, gy) + 1.1, 0)) { best = n; ok = true; break; } }
      let V = null;
      for (let q = 0; q < 8; q++) {
        const [a, b] = DIR[q], i = n.i + a, j = n.j + b; if (Math.abs(i - i0) > N || Math.abs(j - j0) > N) continue;
        const e0 = nodes.get(KEY(i, j, n.y)); if (e0 && (e0.d || e0.c <= n.c + (q > 3 ? C * 1.414 : C))) continue; // туда уже есть дорога не длиннее
        const g = gr(i, j); if (g < -900 || (wild && g < .15 && n.y < .3 && n.g > .15 && !list(i * C, j * C).some(v => v.blk))) continue;
        const L = q > 3 ? C * 1.414 : C; if (g - n.g > (wild ? .85 : 1.35) && !(n.y >= g - .3) && !W.houseAt(i * C, j * C)) continue;
        const x = i * C, z = j * C; let y; if (n.y === n.g && free(n.i, n.j) && free(i, j)) y = g; else {
        if (!V) { V = []; for (const b of col(n.i, n.j)) if (!(b.top < n.y - 1.8 || b.bot > n.y + STEP + body.h + .1)) V.push(b); }
        const K = q > 3 ? 4 : 2; let px = n.x, pz = n.z, pg = n.g; y = n.y;
        for (let v = 1; v <= K && y !== null; v++) { const u = v / K, mx = n.x + (x - n.x) * u, mz = n.z + (z - n.z) * u, mg = v === K ? g : Math.abs(g - n.g) > .3 ? W.ground(mx, mz) : n.g + (g - n.g) * u; y = stand(mx, mz, mg, y, px, pz, pg, n.y - Math.min(g, n.g) > 1.7 && n.y > n.g + .3 ? null : V); px = mx; pz = mz; pg = mg; }
        if (y === null) continue; }
        let c = n.c + L + Math.max(0, y - n.y) * .5 + (n.y - y > 1.6 ? 3 : 0); for (const [v] of doors) if (mobHits(x, y, z, body, v)) { c += 1.5; break; }
        const k = KEY(i, j, y), e = nodes.get(k); if (e) { if (e.d || e.c <= c + 1e-6) continue; e.c = c; e.p = n; e.y = y; push(e, c + e.h); continue; }
        const t = { i, j, x, z, y, g, c, h: hh(x, z, y), p: n, d: 0 }; nodes.set(k, t); push(t, c + t.h);
      }
    }
    if (mode === 3) return H.length ? null : done; // вся запертая область
    if (mode === 2) for (const n of done) { n.h = -hyp(n.x - gx, n.z - gz) + n.c * .15; if (!best || n.h < best.h) best = n; }
    if (mode === 1) best = this.wPick(m, done, list);
    if (!best) return null;
    // дорога от конца к началу; прямые куски склеиваем
    const P = []; for (let n = best; n; n = n.p) P.push(n); P.reverse();
    const pts = []; for (let k = 0; k < P.length; k++) { const a = P[k - 1], b = P[k], c = P[k + 1]; if (a && c && b.i - a.i === c.i - b.i && b.j - a.j === c.j - b.j) continue; pts.push([b.x, b.z]); }
    const D = doors.filter(([b]) => P.some(n => mobHits(n.x, n.y, n.z, body, b))).map(q => q[1]);
    return { pts, ok: ok || mode > 0, part: !ok && !shut && H.length > 0, doors: D, x: best.x, z: best.z, y: best.y, cnt, far: best.c };
  };
  // куда прогуляться: из постройки чаще наружу, снаружи иногда внутрь, в непогоду — под крышу
  const roofed = (S, n, L) => L.some(b => b.blk && b.bot > n.y + .9 && b.bot < n.y + 9 && n.x > b.x0 && n.x < b.x1 && n.z > b.z0 && n.z < b.z1) || !!S.W.houseAt(n.x, n.z);
  R.wPick = function (m, done, list) {
    if (done.length < 3) return null; const wet = this.wAt(m.x, m.z).lvl >= 2, L = [], I = [], In = roofed(this, done[0], list(done[0].x, done[0].z));
    const st = Math.max(1, Math.floor(done.length / 220)); for (let k = Math.floor(Math.random() * st); k < done.length; k += st) { const n = done[k]; if (n.c >= 1.5) (roofed(this, n, list(n.x, n.z)) ? I : L).push(n); }
    const rnd = A => A[Math.floor(Math.random() * A.length)] || null;
    if (In) return !I.length || (!wet && Math.random() < .4 && L.length) ? (wet ? null : rnd(L)) : rnd(I);
    if (I.length && Math.random() < (wet ? .95 : .4)) return rnd(I);
    return rnd(L) || rnd(I);
  };
  // цель заперта со всех сторон? Заливка от самой цели: если кончилась быстро — снаружи не войти (помним 2 с)
  R.wShutIn = function* (m, to, y, now) {
    if (m.owner || m.kind === 11 || !this.W.obsNear(to.x, to.z).some(b => b.b && b.x1 > to.x - 7 && b.x0 < to.x + 7 && b.z1 > to.z - 7 && b.z0 < to.z + 7 && b.top > y + 1)) return false;
    const B = this.bodyOf(m), k = Math.round(to.x / C) + ',' + Math.round(to.z / C) + ',' + Math.round(y) + ',' + Math.ceil(B.r * 4), M = this.wSh || (this.wSh = new Map()); let c = M.get(k); to.key = k; if (c && c.no && c.t >= now) return true; // сосед только что обыскал всё и не нашёл входа
    if (!c || c.t < now || c.no) { if (M.size > 300) M.clear(); const q = yield* this.wFind({ id: 0, kind: m.kind, min: m.min, big: m.big, mega: m.mega, baby: m.baby, x: to.x, z: to.z, y, owner: 0, probe: 1 }, 0, 0, 0, 3); c = { t: now + 2000, b: q }; M.set(k, c); }
    return !!c.b && !c.b.some(n => hyp(n.x - m.x, n.z - m.z) < 1.2 && Math.abs(n.y - m.y) < 1.3);
  };
  R.wAsk = function* (m, to, y, mode) { const shut = mode ? false : yield* this.wShutIn(m, to, y, Date.now()); const r = yield* this.wFind(m, to.x, to.z, y, mode, shut);
    if (r && !r.ok && !shut && !mode && to.key && r.cnt > 500) this.wSh.set(to.key, { t: Date.now() + 5000, no: 1 }); return r; };
  R.wAdd = function (m, gen, done) { const Q = this.wQ || (this.wQ = []); if (Q.length > 60) return false; Q.push({ m, gen, done }); return true; };
  R.wJobs = function () {
    const Q = this.wQ; if (!Q || !Q.length) return; const t0 = performance.now(), S = process.env.DEBUG ? this.wStat || (this.wStat = { n: 0, ms: 0, max: 0, no: 0, q: 0 }) : null; if (S) S.q = Math.max(S.q, Q.length);
    while (Q.length && performance.now() - t0 < BUD) {
      const j = Q[0]; if (!this.mobs.has(j.m.id)) { Q.shift(); continue; }
      let r; try { r = j.gen.next(); } catch (e) { r = { done: true, value: null }; if (Date.now() - (this.wErr || 0) > 6e4) { this.wErr = Date.now(); console.error('ways', e); } }
      if (r.done) { Q.shift(); j.done(r.value); if (S) { S.n++; if (!r.value || !r.value.ok) S.no++; } }
    }
    if (S) { const d = performance.now() - t0; S.ms += d; S.max = Math.max(S.max, d); }
  };
  // пока искали, зверь прошёл дальше первой точки — не возвращаться
  const trim = (S, m, p) => { const O = S.W.obsNear(m.x, m.z), B = S.bodyOf(m); while (p.pts.length > 1 && !S.wSeg(O, m.x, m.z, p.pts[1][0], p.pts[1][1], m.y + .35, m.y + B.h, B.r + .02) && hyp(p.pts[1][0] - m.x, p.pts[1][1] - m.z) < hyp(p.pts[1][0] - p.pts[0][0], p.pts[1][1] - p.pts[0][1])) p.pts.shift(); };

  // препятствия вокруг точки: список на клетку 2,5 м, живёт один такт — у большой базы блоков тысячи, а рядом десятки
  R.wNear = function (x, z) {
    const M = this.wCell, a = Math.floor(x / 2.5), c = Math.floor(z / 2.5), k = a * 1e6 + c; if (M) { const L = M.get(k); if (L) return L; }
    const O = this.W.obsNear(x, z), x0 = a * 2.5 - 4, x1 = a * 2.5 + 6.5, z0 = c * 2.5 - 4, z1 = c * 2.5 + 6.5, L = [];
    for (let i = 0; i < O.length; i++) { const b = O[i]; if (b.b || b.blk ? b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1 : b.x + b.r > x0 && b.x - b.r < x1 && b.z + b.r > z0 && b.z - b.r < z1) L.push(b); }
    if (M) M.set(k, L); return L;
  };
  R.stepMobs = function (dt, now) { this.W.setMemo(true); this.wCell = new Map(); try { o.stepMobs.call(this, dt, now); } finally { this.W.setMemo(false); this.wCell = null; } };

  // ---------- шаг ----------
  // во что-то вмуровали (рядом поставили блок, выросло дерево): выбирается на ближайшее свободное место
  R.wOut = function (m) {
    const W = this.W, B = this.bodyOf(m), O = W.obsNear(m.x, m.z), In = O.filter(b => mobHits(m.x, m.y, m.z, B, b)); if (!In.length) return false;
    for (let d = .15; d < 1.9; d += .15) for (let i = 0; i < 16; i++) {
      const a = i * .3927, x = m.x + Math.sin(a) * d, z = m.z + Math.cos(a) * d, y = W.support(x, z, m.y, O); if (Math.abs(y - m.y) > 1.3 || (!m.owner && y < .15) || O.some(b => mobHits(x, y, z, B, b)) || this.wSeg(O.filter(b => !In.includes(b)), m.x, m.z, x, z, m.y + .5, m.y + B.h, 0)) continue;
      m.x = x; m.z = z; m.y = y; return true;
    }
    return false;
  };
  // m.to — куда на самом деле идёт (ставит тот, кто управляет зверем); vx, vz — направление по прямой
  R.moveMob = function (m, vx, vz, spd, dt) {
    const T0 = Date.now(), k = m.sk; if (!k || T0 - k.t > 2500) m.sk = { t: T0, x: m.x, z: m.z }; else if (T0 - k.t > 1500) { if (hyp(m.x - k.x, m.z - k.z) < .05) this.wOut(m); m.sk = { t: T0, x: m.x, z: m.z }; }
    const to = m.to; m.to = null; if (!to || m.st === 3 || m.charge) return o.moveMob.call(this, m, vx, vz, spd, dt);
    const W = this.W, now = Date.now(), s = m.wy && now - m.wy.last < 400 ? m.wy : (m.wy = { chk: 0, nx: 0, p: null, i: 0, hold: 0, sx: m.x, sz: m.z, sT: now, sd: 0, stuck: 0 }); s.last = now;
    s.sd += spd * dt; if (now - s.sT > 700) { s.stuck = s.sd > .5 && hyp(m.x - s.sx, m.z - s.sz) < s.sd * .3 ? 1 : 0; s.sx = m.x; s.sz = m.z; s.sT = now; s.sd = 0; }
    if (now >= s.chk) {
      s.chk = now + 260 + m.id % 7 * 20; const obs = W.obsNear(m.x, m.z), B = this.bodyOf(m), D = hyp(to.x - m.x, to.z - m.z), ty = to.y === undefined ? m.y : to.y;
      let need = to.flee ? this.wSeg(obs, m.x, m.z, m.x + vx * 2.5, m.z + vz * 2.5, m.y + .35, m.y + B.h, B.r * .7) : this.wSeg(obs, m.x, m.z, to.x, to.z, m.y + .35, m.y + B.h, B.r * .7);
      if (!need && !to.flee && Math.abs(ty - m.y) > 1.25 && D < 14) need = ty - W.ground(to.x, to.z) > .6 || m.y - W.ground(m.x, m.z) > .6;
      s.clear = !need; if (!need) s.f = 0; const want = need || s.stuck;
      if (!want) { if (now > s.hold) s.p = null; }
      else if (now >= s.nx && (!s.p || s.stuck || now > s.exp || (!to.flee && (hyp(s.gx - to.x, s.gz - to.z) > 1.2 + D * .12 || Math.abs(s.gy - ty) > 1.3))) && !s.job) {
        const g = { x: to.x, z: to.z }, flee = !!to.flee;
        s.job = this.wAdd(m, this.wAsk(m, g, flee ? 0 : ty, flee ? 2 : 0), r => {
          if (r && !r.ok && r.part && hyp(r.x - m.x, r.z - m.z) < 1) r.part = false; // ближе уже не подойти
          s.f = r && r.ok ? 0 : s.f || Date.now(); const t = Date.now(), good = r && (r.ok || r.part); s.job = false; if (r) trim(this, m, r);
          s.gx = g.x; s.gz = g.z; s.gy = ty; s.p = r; s.i = 0; s.nx = t + (good ? 650 : 2600) + Math.random() * 300; s.exp = t + (flee ? 2200 : good ? 7000 : 4000); if (s.stuck) { s.hold = t + 2500; s.stuck = 0; }
        });
      }
    }
    if (m.owner && !m.stay && !to.flee && s.f && now - s.f > 3000) { // дороги к хозяину нет — догоняет скачком
      s.f = 0; const own = this.byId(m.owner); if (own && !m.gtg && !own.riding && !own.seat && Math.abs(W.support(own.x, own.z, own.y) - own.y) < .5 && this.petTp(m, own)) { m.wy = null; return; }
    }
    const p = s.p;
    if (p) {
      while (s.i < p.pts.length && hyp(p.pts[s.i][0] - m.x, p.pts[s.i][1] - m.z) < .12) s.i++;
      if (s.i < p.pts.length) {
        const [x, z] = p.pts[s.i], dx = x - m.x, dz = z - m.z, d = hyp(dx, dz);
        for (const k of p.doors) { const b = this.blocks.get(k); if (!b || b.k !== 12) continue; if (hyp((b.x + .5) * BS - m.x, (b.z + .5) * BS - m.z) < 1.7) { if (!b.open) this.elDoor(b, true); (this.wD || (this.wD = new Map())).set(k, now + 1500); } }
        if (m.owner) spd = Math.max(spd, 5);
        return o.moveMob.call(this, m, dx / d, dz / d, Math.min(spd, d / dt), dt);
      }
      if (p.ok || p.part) { s.p = null; s.nx = Math.min(s.nx, now + 250); if (p.part) return; }
      else { // дороги нет: ждёт у стены, а не толкает её
        m.st = 0; m.ry = Math.atan2(to.x - m.x, to.z - m.z); s.sd = 0;
        if (HOST.has(m.kind) && now > (m.knock || 0)) { m.knock = now + 9000 + Math.random() * 9000; this.broadcast({ t: 'say', m: m.id, text: ['Открывааай…', 'Тук-тук…', 'Я подожду…'][Math.floor(Math.random() * 3)] }); }
        return;
      }
    }
    // место за спиной хозяина оказалось за стеной — подождать рядом с ним
    if (to.slot && s.clear) { const D = hyp(to.x - m.x, to.z - m.z), sx = to.slot[0], sz = to.slot[1]; if (now > (s.slT || 0)) { s.slT = now + 300; const B = this.bodyOf(m); s.slB = this.wSeg(W.obsNear(m.x, m.z), m.x, m.z, sx, sz, m.y + .35, m.y + B.h, B.r * .7); } if (s.slB) { if (D < 2.6) { m.st = 0; m.ry = Math.atan2(to.x - m.x, to.z - m.z); s.sd = 0; return; } vx = (to.x - m.x) / D; vz = (to.z - m.z) / D; } }
    return o.moveMob.call(this, m, vx, vz, spd, dt);
  };

  // ---------- прогулка ----------
  // рядом стены — выбирает место, куда есть дорога, а не случайную сторону
  const covered = (S, m) => !!S.W.houseAt(m.x, m.z) || S.W.obsNear(m.x, m.z).some(b => b.blk && b.bot > m.y + .9 && m.x > b.x0 && m.x < b.x1 && m.z > b.z0 && m.z < b.z1);
  // в грозу из-под крыши по пустякам не выходят
  R.thinkMob = function (m, now) { o.thinkMob.call(this, m, now); if (m.task && (m.task.k === 'near' || m.task.k === 'chase') && this.wAt(m.x, m.z).lvl >= 2 && covered(this, m)) m.task = null; };
  R.wander = function (m, dt, sp) {
    const now = Date.now(), g = m.wgo;
    if (g) {
      const d = hyp(g.x - m.x, g.z - m.z), s = m.wy;
      if (d < .5 || now > g.until || (s && (s.stuck || (s.p && !s.p.ok && !s.p.part)))) { m.wgo = null; m.walk = false; m.turnT = 1.5 + Math.random() * 4; m.st = m.kind === 3 ? 0 : 4; return [0, 0, 0]; }
      m.st = 1; m.to = g; return [(g.x - m.x) / d, (g.z - m.z) / d, sp];
    }
    if (!m.walk && m.turnT > 2 && m.kind !== 3 && now > (m.wetT || 0)) { m.wetT = now + 4000; if (this.wAt(m.x, m.z).lvl >= 2 && !covered(this, m)) { m.turnT = 0; m.wet = 1; } } // гроза: не стоять под дождём
    const turn = m.turnT <= dt, r = o.wander.call(this, m, dt, sp); if (m.wet && turn) { m.wet = 0; m.walk = true; }
    if (turn && m.walk && this.W.obsNear(m.x, m.z).some(b => b.b && b.x1 > m.x - 12 && b.x0 < m.x + 12 && b.z1 > m.z - 12 && b.z0 < m.z + 12 && b.top > m.y - 1) && !m.wjob) {
      m.wjob = this.wAdd(m, this.wAsk(m, m, 0, 1), q => { m.wjob = false; if (!q || m.task || m.flee && m.flee.until > Date.now()) return; const now = Date.now(); trim(this, m, q); m.wgo = { x: q.x, z: q.z, y: q.y, until: now + 4000 + q.far / sp * 1400 }; m.wy = { chk: now + 1e9, nx: 0, p: q, i: 0, hold: 0, sx: m.x, sz: m.z, sT: now, sd: 0, stuck: 0, last: now, gx: q.x, gz: q.z, gy: q.y, exp: now + 6e4 }; });
    }
    return r;
  };
  R.tick = function (dt) { o.tick.call(this, dt); this.wJobs(); if (this.tickN % 10 === 0) this.wShut(Date.now()); };
};
