// Фигура одним куском: подвижные детали зверя, игрока или машины уходят видеокарте за один вызов отрисовки.
// Сами детали остаются в игре как были: ими по-прежнему двигают анимации, просто камера их не рисует (слой выключен),
// а общая сетка фигуры берёт место каждой детали из таблицы skT — она одна на всех и отправляется раз в кадр.
// Деталь, у которой сменился материал, форма или слой, сама выходит из куска и рисуется отдельно, пока всё не вернётся.
window.Figs = env => {
  const T = env.THREE, on = env.renderer.capabilities.isWebGL2, ROW = 64; // 64 детали в строке таблицы, на деталь 4 точки: три строки матрицы и признаки
  const F = { on, all: new Map(), n: 0, drawn: 0 };
  if (!on) { F.step = F.sync = F.drop = () => {}; F.mat = m => m; F.warm = () => []; return F; }
  // ---------- таблица мест ----------
  let rows = 8, data = new Float32Array(rows * ROW * 16); const free = [], U = { skT: { value: null } };
  const table = () => { const t = new T.DataTexture(data, ROW * 4, rows, T.RGBAFormat, T.FloatType); t.needsUpdate = true; if (U.skT.value) U.skT.value.dispose(); U.skT.value = t; };
  table(); for (let i = rows * ROW; i--;) free.push(i);
  function take() {
    if (!free.length) { const was = rows * ROW; rows *= 2; const d = new Float32Array(rows * ROW * 16); d.set(data); data = d; table(); for (let i = rows * ROW; i-- > was;) free.push(i); }
    return free.pop();
  }
  const give = i => { data.fill(0, i * 16, i * 16 + 16); free.push(i); };
  // ---------- материалы ----------
  const HEAD = 'attribute float slot;\nuniform highp sampler2D skT;\nvec4 skR(int k){int s=int(slot+.5);return texelFetch(skT,ivec2((s%' + ROW + ')*4+k,s/' + ROW + '),0);}\n';
  const POS = '#include <begin_vertex>\n{vec4 p=vec4(transformed,1.);transformed=vec3(dot(skR(0),p),dot(skR(1),p),dot(skR(2),p));}';
  const NOR = '#include <beginnormal_vertex>\n{vec3 a=skR(0).xyz,b=skR(1).xyz,c=skR(2).xyz;vec3 l=vec3(a.x*a.x+b.x*b.x+c.x*c.x,a.y*a.y+b.y*b.y+c.y*c.y,a.z*a.z+b.z*b.z+c.z*c.z);vec3 q=objectNormal/max(l,vec3(1e-9));objectNormal=vec3(dot(a,q),dot(b,q),dot(c,q));}';
  const skin = (sh, shade) => { sh.uniforms.skT = U.skT; sh.vertexShader = HEAD + sh.vertexShader.replace('#include <begin_vertex>', shade ? POS + '\ntransformed*=skR(3).x;' : POS).replace('#include <beginnormal_vertex>', NOR); };
  const copies = new WeakMap();
  F.mat = m => { // такой же материал, но детали стоят по таблице
    let c = copies.get(m); if (c && c.userData.of === m.version) return c; const fresh = m.clone(); fresh.userData = { of: m.version, fig: 1 };
    fresh.onBeforeCompile = (sh, r) => { m.onBeforeCompile(sh, r); skin(sh); }; fresh.customProgramCacheKey = () => 'fig|' + m.customProgramCacheKey(); copies.set(m, fresh); return fresh;
  };
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }), dist = new T.MeshDistanceMaterial();
  for (const m of [depth, dist]) { m.onBeforeCompile = sh => skin(sh, true); m.customProgramCacheKey = () => 'figShade'; }
  // ---------- из чего собрать ----------
  let uid = 0; const idOf = new WeakMap(), id = o => idOf.get(o) || (idOf.set(o, ++uid), uid), bans = new WeakSet(), moved = new WeakMap();
  // плащ и другая ткань гнутся каждый кадр: такую деталь в кусок не берём
  const bends = q => { const v = q.geometry.attributes.position.version, w = moved.get(q); if (!w) { moved.set(q, [v, 0]); return false; } w[1] = v === w[0] ? 0 : w[1] + 1; w[0] = v; if (w[1] > 2) bans.add(q); return w[1] > 0; };
  const fits = m => m && !Array.isArray(m) && !m.transparent && !m.map && !m.alphaTest && m.visible && !m.wireframe && (m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshBasicMaterial) && !m.userData.fig;
  const attrs = q => { const g = q.geometry; let s = g.userData.figA; if (s === undefined) s = g.userData.figA = Object.keys(g.attributes).filter(k => !k.startsWith('uv')).sort().map(k => k + g.attributes[k].itemSize + (g.attributes[k].isInterleavedBufferAttribute || g.attributes[k].array.constructor !== Float32Array ? '!' : '')).join(); return s; };
  // Новая краска — новая программа видеокарты, а её сборка прямо в кадре останавливает игру на секунду. Поэтому собираем заранее в фоне и склеиваем, только когда готово.
  const ready = new Set(), todo = new Map(), kinds = new WeakMap(); let busy = false;
  const kind = (q, a) => { const m = q.material; let k = kinds.get(m); if (!k || k[0] !== m.version) kinds.set(m, k = [m.version, [m.type, m.flatShading, m.vertexColors, m.side, m.fog, m.customProgramCacheKey()].join('|')]); return k[1] + a + q.receiveShadow; };
  const known = (q, a) => { const k = kind(q, a); if (ready.has(k)) return true; if (!todo.has(k)) todo.set(k, { m: q.material, a: Object.entries(q.geometry.attributes).filter(([n]) => !n.startsWith('uv')).map(([n, b]) => [n, b.itemSize]), r: q.receiveShadow }); return false; };
  const blank = (list, m, r) => { const g = new T.BufferGeometry(); for (const [k, z] of [...list, ['slot', 1]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(3 * z), z)); const o = new T.Mesh(g, F.mat(m)); o.receiveShadow = r; return o; };
  function prepare() { // по одной за раз
    if (busy || !todo.size) return; const [k, t] = todo.entries().next().value; busy = true;
    const o = blank(t.a, t.m, t.r); env.compile(o).catch(() => {}).then(() => { keep.push(o.material); ready.add(k); todo.delete(k); busy = false; });
  }
  const keep = []; // пока материал жив, его программа не выбрасывается
  function collect(g, own) {
    const by = new Map(); (function walk(q) {
      if (q.userData.fig) return; if (q.isMesh && !q.isInstancedMesh && !q.isSkinnedMesh && !q.renderOrder && (q.layers.mask === 1 || own.has(q)) && fits(q.material) && !q.geometry.groups.length && !q.geometry.morphAttributes.position && q.geometry.attributes.position && q.geometry.drawRange.count === Infinity && !bans.has(q) && !bends(q)) {
        const a = attrs(q); if (!a.includes('!') && known(q, a)) { const k = id(q.material) + '.' + q.material.version + (q.receiveShadow ? 'r' : '') + a, L = by.get(k); L ? L.push(q) : by.set(k, [q]); }
      } for (const c of q.children) walk(c);
    })(g); for (const [k, L] of by) if (L.length < 2) by.delete(k); return by;
  }
  const sign = by => { let s = ''; for (const [k, L] of by) { s += '|' + k; for (const q of L) s += ',' + q.id + ':' + q.geometry.id + '.' + q.geometry.attributes.position.version + (q.matrixWorld.determinant() < 0 ? '-' : ''); } return s; };
  // ---------- готовые куски: у одинаковых зверей числа общие ----------
  const cache = new Map();
  function pack(L) {
    const key = L.map(q => q.geometry.id + '.' + q.geometry.attributes.position.version + (q.matrixWorld.determinant() < 0 ? '-' : '')).join(); let c = cache.get(key); if (c) { c.at = ++uid; return c; }
    let n = 0; const G = L.map(q => { const g = q.geometry, ix = g.index, k = ix ? ix.count : g.attributes.position.count; n += k; return [g, ix, k, q.matrixWorld.determinant() < 0]; }), A = {}, part = new Uint16Array(n);
    for (const k of Object.keys(L[0].geometry.attributes)) { if (k.startsWith('uv')) continue; const z = L[0].geometry.attributes[k].itemSize, out = new Float32Array(n * z); let at = 0;
      for (const [g, ix, cnt, flip] of G) { const src = g.attributes[k].array; for (let i = 0; i < cnt; i++) { const j = flip ? i - i % 3 + 2 - i % 3 : i, v = (ix ? ix.array[j] : j) * z; for (let e = 0; e < z; e++) out[at++] = src[v + e]; } } A[k] = [out, z]; }
    { let at = 0; G.forEach(([, , cnt], p) => { part.fill(p, at, at + cnt); at += cnt; }); }
    if (cache.size > 80) { const old = [...cache].sort((a, b) => a[1].at - b[1].at); for (let i = 0; i < 30; i++) cache.delete(old[i][0]); }
    cache.set(key, c = { A, part, n, at: ++uid }); return c;
  }
  // ---------- фигуры ----------
  const show = (p, sep) => { p.sep = sep; p.q.layers.mask = sep ? 1 : 0; };
  function clear(f) {
    for (const s of f.sets) { for (const p of s.P) { if (!p.sep && p.q.layers.mask === 0) p.q.layers.mask = 1; give(p.i); } f.g.remove(s.m); s.m.geometry.dispose(); }
    f.sets = []; f.own.clear(); f.sig = '';
  }
  function build(f, by, sig) {
    clear(f); f.sig = sig;
    for (const L of by.values()) {
      const c = pack(L), P = L.map(q => ({ q, i: take(), g: q.geometry, v: q.geometry.attributes.position.version, cv: q.geometry.attributes.color?.version, m: q.material, sep: false })), slot = new Float32Array(c.n), geo = new T.BufferGeometry();
      for (let i = 0; i < c.n; i++) slot[i] = P[c.part[i]].i; for (const k in c.A) geo.setAttribute(k, new T.BufferAttribute(...c.A[k])); geo.setAttribute('slot', new T.BufferAttribute(slot, 1));
      let r = 0; for (const q of L) { if (!q.geometry.boundingSphere) q.geometry.computeBoundingSphere(); const b = q.geometry.boundingSphere; v.copy(b.center).applyMatrix4(q.matrixWorld); r = Math.max(r, v.distanceTo(o3.setFromMatrixPosition(f.g.matrixWorld)) + b.radius * q.matrixWorld.getMaxScaleOnAxis()); }
      geo.boundingSphere = new T.Sphere(new T.Vector3(), r * 1.35 + .6); // с запасом: прыжок, взмах, поворот
      const m = new T.Mesh(geo, F.mat(L[0].material)); m.userData.fig = 1; m.userData.cast0 = true; m.receiveShadow = L[0].receiveShadow; m.castShadow = true; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.customDepthMaterial = depth; m.customDistanceMaterial = dist; m.raycast = m.updateMatrixWorld = m.updateWorldMatrix = () => {}; // место куска ставит только place: поворот уже есть в таблице
      f.g.add(m); f.sets.push({ m, P, src: L[0].material }); for (const p of P) { f.own.add(p.q); show(p, false); }
    }
  }
  const v = new T.Vector3(), o3 = new T.Vector3();
  function place(f) { // места деталей на этот кадр, от точки, где стоит фигура: так вдали от начала мира ничего не дрожит
    const g = f.g, e = g.matrixWorld.elements, X = e[12], Y = e[13], Z = e[14];
    for (const s of f.sets) {
      const M = s.m.matrixWorld.elements; M[12] = X; M[13] = Y; M[14] = Z; let any = false, cast = false;
      for (const p of s.P) {
        const q = p.q, geo = q.geometry, k = q.layers.mask; let o = q, seen = true; while (o && o !== g) { if (!o.visible) seen = false; o = o.parent; } // o пусто — деталь сняли с фигуры: сменили предмет или одежду
        let ok = !!o && q.material === p.m && geo === p.g && geo.attributes.position.version === p.v && geo.attributes.color?.version === p.cv && k < 2, w = p.i * 16;
        if (ok) { if (k) q.layers.mask = 0; p.sep = false; } else if (!p.sep) { p.sep = true; if (k === 0) q.layers.mask = 1; }
        if (!ok || !seen) { data[w] = data[w + 1] = data[w + 2] = data[w + 3] = data[w + 4] = data[w + 5] = data[w + 6] = data[w + 7] = data[w + 8] = data[w + 9] = data[w + 10] = data[w + 11] = data[w + 12] = 0; continue; }
        const a = q.matrixWorld.elements; any = true; data[w] = a[0]; data[w + 1] = a[4]; data[w + 2] = a[8]; data[w + 3] = a[12] - X; data[w + 4] = a[1]; data[w + 5] = a[5]; data[w + 6] = a[9]; data[w + 7] = a[13] - Y; data[w + 8] = a[2]; data[w + 9] = a[6]; data[w + 10] = a[10]; data[w + 11] = a[14] - Z;
        data[w + 12] = q.castShadow ? 1 : 0; if (q.castShadow) cast = true;
      }
      s.m.visible = any; s.m.castShadow = cast; const A = s.m.material, B = s.src; A.color.copy(B.color); if (B.emissive) { A.emissive.copy(B.emissive); A.emissiveIntensity = B.emissiveIntensity; }
    }
  }
  // list — фигуры, которые сейчас вблизи; собираем не больше одной за кадр, чтобы не было рывка
  let tick = 0, live = [];
  F.step = (list, now) => {
    prepare(); tick++; live = list; for (const g of list) { let f = F.all.get(g); if (!f) F.all.set(g, f = { g, sets: [], own: new Set(), sig: '', want: '', next: now + 300 + (g.id % 7) * 40, at: 0 }); f.at = tick; f.now = now; }
    for (const [g, f] of F.all) if (f.at !== tick) F.drop(g);
  };
  F.drop = g => { const f = F.all.get(g); if (!f) return; clear(f); F.all.delete(g); };
  F.sync = () => { // после того как сцена посчитала места всех деталей
    let made = false; F.n = F.all.size; F.drawn = 0;
    for (const f of F.all.values()) { try {
      if (f.now >= f.next && !made) { f.next = f.now + 700; const by = collect(f.g, f.own), s = sign(by); if (s !== f.sig) { if (s === f.want) { build(f, by, s); made = true; } else f.next = f.now + (f.sig ? 600 : 120); } f.want = s; }
      if (f.sets.length) { place(f); F.drawn += f.sets.length; }
      } catch (e) { console.error('figs', e); f.next = Infinity; try { clear(f); } catch { f.sets = []; } } // ошибка в одной фигуре не должна останавливать игру: рисуем её по деталям
    }
    if (F.drawn) U.skT.value.needsUpdate = true;
  };
  F.warm = mats => mats.map(m => { const g = new T.BoxGeometry(1, 1, 1).toNonIndexed(), n = g.attributes.position.count; for (const [k, z] of [['color', 3], ['pal', 3], ['slot', 1]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(n * z), z)); const o = new T.Mesh(g, F.mat(m)); o.customDepthMaterial = depth; o.customDistanceMaterial = dist; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; return o; });
  F.info = () => ({ figs: F.all.size, sets: F.drawn, slots: rows * ROW - free.length, rows, cache: cache.size });
  return F;
};
