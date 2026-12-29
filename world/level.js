// Земля подстраивается под блоки: под постройкой приподнимается или прогибается до ровного уровня, а рядом плавно сходит на нет.
// Сдвиги считает сервер (W.levs, узлы той же сетки, что и раскопки) и рассылает готовыми. Выкопанное не трогаем: яма остаётся ямой.
module.exports = (Room, D) => {
  const { BS, blockBox, EL, OWN } = D, R = Room.prototype, o = { setBlock: R.setBlock, saveData: R.saveData, tick: R.tick };
  const GAP = 1.3, BURY = .6, EPS = .04, DUG = -.05, SHALLOW = -1.25, SCRATCH = -.65, MAX = 1.6;
  const SKIP = new Set([6, 19, 55]); // костёр сам ложится по склону, замок и гирлянда землю не давят
  const RING = [[1, 0, .42], [-1, 0, .42], [0, 1, .42], [0, -1, .42], [1, 1, .25], [1, -1, .25], [-1, 1, .25], [-1, -1, .25], [2, 0, .15], [-2, 0, .15], [0, 2, .15], [0, -2, .15], [2, 1, .1], [2, -1, .1], [-2, 1, .1], [-2, -1, .1], [1, 2, .1], [1, -2, .1], [-1, 2, .1], [-1, -2, .1]];
  const boxOf = b => { const q = blockBox(b.x, b.y, b.z, b.k, b.c); return q && [].concat(q); };
  const heavy = b => b.o !== OWN && !SKIP.has(b.k) && !(EL.ATT.has(b.k) && b.c) && !!boxOf(b);

  R.setBlock = function (x, y, z, b) {
    const L = this.lv || (this.lv = { col: new Map(), dirty: new Set(), force: new Set(), t: 0 }), old = this.blocks.get(this.bkey(x, y, z)), k = x + ',' + z;
    o.setBlock.call(this, x, y, z, b);
    if (old) { const c = L.col.get(k); if (c && c.delete(old)) { L.dirty.add(k); if (!c.size) L.col.delete(k); } }
    if (b && heavy(b)) { let c = L.col.get(k); if (!c) L.col.set(k, c = new Set()); c.add(b); L.dirty.add(k); if (!old) L.force.add(k); }
  };
  // на каком уровне земля должна подойти к столбику блоков: [уровень, выше чего она вылезет наружу] или null
  R.lvCol = function (gx, gz, dug) {
    const c = this.lv.col.get(gx + ',' + gz); if (!c) return null; const W = this.W, x = (gx + .5) * BS, z = (gz + .5) * BS;
    const h = W.baseHeight(x, z) + (dug ? W.digAt(x, z) : Math.max(0, W.digAt(x, z)));
    let in_ = null, up = null; for (const b of c) { const y = b.y * BS; if (y <= h) { if (!in_ || b.y > in_.y) in_ = b; } else if (!up || b.y < up.y) up = b; }
    if (in_) {
      const y = in_.y * BS, B = boxOf(in_), top = Math.max(...B.map(q => q.top)), full = B.length === 1 && top - y > BS - .01;
      if (h < y + BS) return h - y <= .75 || !full ? [y, full ? top - EPS : y] : [top - EPS, top - EPS];
      if (!up || up.y * BS - h > GAP) return h - top <= BURY ? [top - EPS, top - EPS] : null; // пол чуть ниже травы: снимаем землю до пола
    }
    return up && up.y * BS - h <= GAP ? [up.y * BS, up.y * BS] : null;
  };
  // узел прямо под постройкой: общий уровень для всех столбиков, до которых достаёт его земля
  R.lvNode = function (i, j, memo) {
    const k = i + ',' + j; if (memo.has(k)) return memo.get(k);
    const W = this.W, DG = W.DG, x = i * DG, z = j * DG, dig = W.digs.get(k) || 0, dug = dig < DUG, tight = dig < SCRATCH; let t = -1e9, cap = 1e9;
    const x0 = tight ? x - .01 : x - DG + .01, x1 = tight ? x + .01 : x + DG - .01, z0 = tight ? z - .01 : z - DG + .01, z1 = tight ? z + .01 : z + DG - .01;
    for (let a = Math.floor(x0 / BS); a <= Math.floor(x1 / BS); a++) for (let b = Math.floor(z0 / BS); b <= Math.floor(z1 / BS); b++) { const q = this.lvCol(a, b, dug); if (q) { t = Math.max(t, q[0]); cap = Math.min(cap, q[1]); } }
    const v = t > -1e8 ? Math.min(t, cap) : null; memo.set(k, v); return v;
  };
  R.lvHold = function (i, j) { // место, где землю двигать нельзя: берег, площадь, дома города, шахты, вода и лава
    const W = this.W, DG = W.DG, x = i * DG, z = j * DG; if (W.baseHeight(x, z) < .15 || Math.hypot(x, z) < 17 || this.protectedAt(x, z, 2)) return true;
    for (const [a, b] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) if (W.houseAtRoof(x + a, z + b)) return true;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (W.fluids.has((i + a) + ',' + (j + b))) return true;
    return W.obsNear(x, z).some(q => !q.b && !q.blk && !q.tr && !q.isle && Math.hypot(q.x - x, q.z - z) < (q.r || 0) + 2);
  };
  R.lvFlush = function (first) {
    const L = this.lv; if (!L || !L.dirty.size) return []; const W = this.W, DG = W.DG, near = new Set(), under = new Set(), touch = new Set(), memo = new Map(), out = [];
    for (const k of L.dirty) {
      const [gx, gz] = k.split(',').map(Number), i0 = Math.floor(gx * BS / DG), i1 = Math.ceil((gx + 1) * BS / DG), j0 = Math.floor(gz * BS / DG), j1 = Math.ceil((gz + 1) * BS / DG);
      for (let i = i0 - 2; i <= i1 + 2; i++) for (let j = j0 - 2; j <= j1 + 2; j++) near.add(i + ',' + j);
      if (L.force.has(k)) for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { touch.add(i + ',' + j); if (Math.floor(i * DG / BS) === gx && Math.floor(j * DG / BS) === gz) under.add(i + ',' + j); }
    }
    L.dirty.clear(); L.force.clear();
    for (const k of near) {
      const [i, j] = k.split(',').map(Number), dig = W.digs.get(k) || 0, cur = W.levs.get(k) || 0; let v = 0;
      // выкопанное трогаем только под новым блоком: царапины — под всем блоком, ямки поглубже — если узел прямо под ним
      if (dig < DUG && !(dig >= SCRATCH && touch.has(k)) && !(dig >= SHALLOW && under.has(k))) continue;
      if (!this.lvHold(i, j)) {
        const h = W.wild(i * DG, j * DG), t = this.lvNode(i, j, memo);
        if (t !== null) v = Math.max(-MAX, Math.min(MAX, t - h));
        else if (dig >= DUG) { let keep = 1, s = 0, ws = 0; for (const [a, b, w] of RING) { const q = this.lvNode(i + a, j + b, memo); if (q === null || (W.digs.get((i + a) + ',' + (j + b)) || 0) < DUG) continue; keep *= 1 - w; s += q * w; ws += w; } if (ws) v = Math.max(-.9, Math.min(.9, (s / ws - h) * (1 - keep))); }
        if (v < 0 && h + v < .3) v = Math.min(0, .3 - h);
        v = Math.abs(v) < .03 ? 0 : Math.round(v * 100) / 100;
      }
      if (v !== cur) out.push([i, j, v]);
    }
    if (out.length) W.setLevs(out);
    if (first && out.length) console.log(`Земля выровнена под постройками: ${out.length} узлов`);
    return out;
  };
  // загрузка мира: узлы в выкопанной земле помнят свой уровень, остальное считаем заново по блокам
  R.lvInit = function (saved) {
    if (!this.lv) this.lv = { col: new Map(), dirty: new Set(), force: new Set(), t: 0 };
    if (saved.levs) { this.W.setLevs(saved.levs.filter(q => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite))); this.lv.force.clear(); }
    this.lvFlush(true); if (!saved.levs) this.blocksDirty = true;
  };
  R.saveData = function () { const s = o.saveData.call(this); s.levs = [...this.W.levs].filter(([k]) => (this.W.digs.get(k) || 0) < DUG).map(([k, v]) => [...k.split(',').map(Number), v]); return s; };
  R.tick = function (...a) {
    const L = this.lv, now = Date.now(); if (L && L.dirty.size && now - L.t > 180) { L.t = now; const l = this.lvFlush(); if (l.length) this.broadcast({ t: 'lev', l }); }
    return o.tick.apply(this, a);
  };
};
