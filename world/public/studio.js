// ================= студия: редактор обликов и прилавок игроков =================
// Рецепт правится деталями, цветами и кистью прямо по фигуре. Мир на это время не рисуется.
(function () {
  const T = THREE, L = Looks, EDIT = -999999901, THUMB = -999999902, PI = Math.PI, { min, max, abs, floor, round } = Math;
  let D = null, $ = null, tr = s => s, V = null; const St = { on: false };
  const h = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  const btn = (text, fn, cls = '') => { const b = h('button', cls, text); b.onclick = fn; return b; };
  const icon = (d, label, fn, cls = '') => { const b = btn('', fn, 'ico ' + cls); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; b.title = tr(label); b.setAttribute('aria-label', tr(label)); return b; };
  const I = { undo: 'M9 7 4 12l5 5M4 12h10a6 6 0 0 1 6 6', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 0 0-6 6', x: 'M6 6l12 12M18 6 6 18', back: 'M15 5l-7 7 7 7', l: 'M15 5l-7 7 7 7', r: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', dice: 'M5 5h14v14H5zM9 9h.01M15 15h.01M12 12h.01M15 9h.01M9 15h.01',
    brush: 'M14 4l6 6-8 8H6v-6zM12 6l6 6', fill: 'M5 12l7-8 8 8-8 8zM5 12h15M20 16v3', erase: 'M8 19h12M5 14l8-9 6 5-8 9H8z', pick: 'M14 6l4 4M16 4l4 4-3 3-4-4zM14 9l-8 8-2 3 3-2 8-8', stamp: 'M12 4l2.4 5 5.6.6-4.200 3.800 1.200 5.600-5-2.900-5 2.900 1.200-5.600L4 9.600 9.600 9z', pat: 'M4 4h6v6H4zM14 14h6v6h-6zM14 4h6v6h-6zM4 14h6v6H4z', mir: 'M12 3v18M9 7 4 17h5zM15 7l5 10h-5z' };
  const PAL = 'ffffff d7dde6 8d98a8 4a5468 23232e 0e0e14 fbe3cf f2c39b d59a68 a8683c 6b4024 3a2218 ff4d5e d8343a 8a1c2e ff8fb8 ff5d8f c23a7a ff9a5a f0762a b5541c ffd23a ffc93c fff2a0 b6e05a 4fae5a 2f6e42 8ae8c8 4fc1c6 2a7a8a 8fd4ff 5b8def 2f4fa8 c9a8ff 8f5ae0 4a2a86'.split(' ');
  const BASE = { skin: { ...L.S0, er: 1, ns: 1, ey: 0, hr: 2, tp: 1, lg: 1, ft: 1, c: 'f2c39b ffd9bd 6b4024 2a1a30 4fc1c6 ffffff 3a4a7a ff9a5a ffc93c d8343a'.split(' ') },
    top: { k: 'top', m: 0, x: 0, c: ['4fc1c6', 'ffffff', 'ffd23a'] }, legs: { k: 'legs', m: 0, x: 0, c: ['3a4a7a', '2a3560', 'ffd23a'] }, feet: { k: 'feet', m: 0, x: 1, c: ['d8343a', 'ffffff', 'ffffff'] }, head: { k: 'head', m: 0, x: 0, c: ['5b8def', '2f4fa8', 'ffd23a'] }, back: { k: 'back', m: 0, x: 1, c: ['8f5ae0', '4a2a86', 'ffd23a'] } };
  // вкладки: что показывать и какие цвета рядом
  const TABS = { skin: [['Тело', ['b', 'h', 'er', 'ns'], [0, 1]], ['Лицо', ['ey', 'mo', 'fc'], [3, 2]], ['Волосы', ['hr', 'hd'], [2, 8]], ['Одежда', ['tp', 'lg', 'ft'], [4, 5, 6, 7]], ['Спина', ['bk'], [9, 1]]] };
  const HEADF = ['h', 'er', 'ns', 'ey', 'mo', 'fc', 'hr', 'hd'], WRAP = new Set(['b', 'h', 'al', 'ar', 'll', 'lr', 's', 'd']), OTHER = { al: 'ar', ar: 'al', ll: 'lr', lr: 'll' };
  const MOVES = [['Стоит', 0], ['Идёт', 4], ['Бежит', 9], ['Прыгает', 'jump'], ['Танцует', 'dance']];
  const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} return null; };

  // ---------- картинки деталей ----------
  St.mesh = id => {
    const [f, n, x] = id.split('-'), g = new T.Group(); g.rotation.set(.1, -.38, 0);
    if (f.includes('.')) { const [w, k] = f.split('.'), r = { ...BASE[k], x: 0, [w]: w === 'x' ? 1 << +n : +n }; if (w === 'x' && k === 'top' && +n === 4) r.m = 2; return wearMesh(r, g); }
    if (f === 'demo') { const r = L.DEMO[+n].r; if (r.k !== 'skin') return wearMesh(r, g); Craft.setSkin(THUMB, r); const a = D.previewAvatar(THUMB, []); a.g.rotation.set(.1, r.bk > 3 && r.bk !== 8 ? -.7 : -.36, 0); return a.g; }
    if (f === 'kind') { if (n !== 'skin') return wearMesh(BASE[n], g); Craft.setSkin(THUMB, L.DEMO[0].r); const a = D.previewAvatar(THUMB, []); a.g.rotation.set(.1, -.36, 0); return a.g; }
    const r = { ...BASE.skin, [f]: +n }; if (f === 'er' || f === 'hd') r.hr = f === 'hd' ? 1 : 0; if (f === 'b' || f === 'h') r.hr = 1; if (f === 'bk') r.c = r.c.with ? r.c.with(9, 'f0964a') : r.c; if (f === 'ns') r.c = [...r.c.slice(0, 1), 'ffb48a', ...r.c.slice(2)]; if (f === 'ey' && +n === 5) r.c = [...r.c.slice(0, 3), '2af0ff', ...r.c.slice(4)];
    Craft.setSkin(THUMB, r); const a = D.previewAvatar(THUMB, []);
    if (HEADF.includes(f)) { g.add(a.hd); a.hd.position.set(0, 0, 0); if (f === 'hr' && (+n === 5 || +n === 7)) g.rotation.y = -2.2; return g; }
    if (f === 'tp' || f === 'lg' || f === 'ft') a.hd.visible = false; if (f === 'lg' || f === 'ft') { a.skinG.visible = false; for (const p of a.arms) p.visible = false; if (f === 'ft') a.torso.visible = false; }
    a.g.rotation.set(.1, f === 'bk' ? 2.6 : -.38, 0); return a.g;
  };
  function wearMesh(r, g) {
    D.ACC[THUMB] = { n: '', p: 0, lv: 1, slot: L.slot(r), r }; const a = D.previewAvatar(0, [THUMB]); g.add(a.accG, ...a.hd.children.slice(a.accStart)); if (r.k === 'back') g.rotation.set(.12, 2.65, 0);
    for (const l of a.limbs) { const w = new T.Group(); w.position.copy(l.parent.position); w.add(l); if (l.low) w.add(l.low); g.add(w); } delete D.ACC[THUMB]; return g;
  }
  const stampPic = (id, pat) => { const c = h('canvas'), n = 16; c.width = c.height = n; const g = c.getContext('2d'); g.fillStyle = '#eafcff'; if (pat) { for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) if (L.PATTERN[id][1](u, v, n, n)) g.fillRect(u, v, 1, 1); } else { const B = L.bits(id), y0 = (n - B.length) >> 1, x0 = (n - B[0].length) >> 1; B.forEach((s, y) => s.forEach((on, x) => { if (on) g.fillRect(x0 + x, y0 + y, 1, 1); })); } return c; };

  // ---------- сцена ----------
  function scene() {
    if (V) return V; const sc = new T.Scene(), sun = new T.DirectionalLight(0xfff0db, .8), rim = new T.DirectionalLight(0x8dbaff, .5), root = new T.Group(); sun.position.set(-4, 7, 6); rim.position.set(3, 3, -5);
    const disc = new T.Mesh(new T.CircleGeometry(1.15, 40), new T.MeshBasicMaterial({ color: 0x2f5f6b })); disc.rotation.x = -PI / 2; disc.position.y = -.02; const ring = new T.Mesh(new T.RingGeometry(1.15, 1.2, 48), new T.MeshBasicMaterial({ color: 0x5fb6bd })); ring.rotation.x = -PI / 2; ring.position.y = -.015;
    sc.add(sun, rim, new T.HemisphereLight(0xfffaff, 0xd8d0f0, .72), root, disc, ring); return V = { sc, root, cam: new T.PerspectiveCamera(28, 1, .1, 100), ray: new T.Raycaster(), hot: null };
  }
  const E = { r: null, P: {}, pl: [], tab: 0, yaw: -.35, pitch: .1, zoom: 1, fy: 1.02, tall: 2.05, move: 0, sx: 'm', tool: 'brush', size: 1, col: 'ff5d8f', mir: false, stamp: 'heart', pat: 'hor', slot: 0, id: 0, name: '', a: null, S: {}, un: [], re: [], dirty: false };
  const isSkin = () => E.r.k === 'skin', painting = () => E.tab === 'paint', K = () => L.KIND[E.r.k];

  // рецепт ⇄ состояние
  const rec = () => { const r = { ...E.r, pl: [...E.pl], p: {} }; for (const s in E.P) { const t = L.pack(E.P[s]); if (t) r.p[s] = t; } return r; };
  function load(r) { const { p, pl, ...q } = JSON.parse(JSON.stringify(r)); E.r = q; E.pl = pl || []; E.P = {}; for (const s in p || {}) if (L.GRID[s]) E.P[s] = L.unpack(p[s], L.GRID[s][0] * L.GRID[s][1]); }
  const cells = s => E.P[s] || (E.P[s] = new Array(L.GRID[s][0] * L.GRID[s][1]).fill(-1)), has = s => !!E.P[s]?.some(v => v >= 0);
  function save(first) { const s = JSON.stringify(rec()); if (E.un.at(-1) === s) return; E.un.push(s); if (E.un.length > 80) E.un.shift(); if (!first) { E.re = []; E.dirty = true; } buttons(); if (E.dirty) store('isle-draft', { r: rec(), id: E.id, n: E.name }); }
  function step(from, to) { if (from === E.un ? E.un.length < 2 : !E.re.length) return; if (from === E.un) { E.re.push(E.un.pop()); load(JSON.parse(E.un.at(-1))); } else { const s = E.re.pop(); E.un.push(s); load(JSON.parse(s)); } E.dirty = true; build(); panel(); buttons(); }
  function buttons() { if (!E.bU) return; E.bU.disabled = E.un.length < 2; E.bR.disabled = !E.re.length; const c = L.cost(L.fix(rec())); E.bCost.textContent = E.id ? tr('Правка') : free() ? tr('Пошив: первый — бесплатно') : tr('Пошив') + ': ' + c + ' ✦'; }
  const free = () => St.free === 1;

  // фигура: в режиме рисования рисунок лежит отдельными сетками, чтобы кисть не пересобирала героя
  function build() {
    const v = scene(), r = rec(); if (E.a) { D.disposeModel(E.a.g); E.a.g.removeFromParent(); } for (const s in E.S) for (const g of [E.S[s].geo, E.S[s].pick]) g?.dispose(); E.S = {};
    if (painting()) r.p = has(isSkin() || E.r.k !== 'back' ? 'b' : 'k') ? { [E.r.k === 'back' ? 'k' : 'b']: '.' } : {}; if (painting() && has('k')) r.p.k = '.';
    const keep = D.previewAvatar.sx; D.previewAvatar.sx = E.sx; let a;
    Craft.live = painting(); try { if (r.k === 'skin') { Craft.setSkin(EDIT, r); a = D.previewAvatar(EDIT, []); } else { D.ACC[EDIT] = { n: '', p: 0, lv: 1, slot: L.slot(r), r }; a = D.previewAvatar(D.me().skin === EDIT ? 0 : D.me().skin, [EDIT]); } } finally { D.previewAvatar.sx = keep; Craft.live = false; }
    a.quiet = true; a.hatG.visible = false; E.a = a; v.root.add(a.g); E.mv = null;
    { a.g.position.set(0, 0, 0); a.g.updateMatrixWorld(true); const M = new T.Matrix4().copy(v.root.matrixWorld).invert(), B = new T.Box3(); a.g.traverseVisible(o => { if (!o.isMesh || !o.geometry.attributes.position) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (!o.geometry.boundingBox.isEmpty()) B.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(M)); }); E.tall = min(3.6, max(2.05, B.max.y)); if (E.zoom < 1.05) E.fy = E.tall / 2; }
    if (painting()) { a.arms.forEach((p, i) => { p.rotation.z = (i ? 1 : -1) * .5 * a.hs; }); if (isSkin() || E.r.k === 'legs' || E.r.k === 'feet') a.legs.forEach((p, i) => { p.rotation.z = (i ? 1 : -1) * .12; }); for (const s of L.surfs(E.r)) surface(s); }
  }
  function surface(s) {
    const a = E.a; let Q, p; if (isSkin()) { const f = Heroes.SK[EDIT].sur[s]; if (!f) return; Q = f(); p = s === 'h' ? a.hd : s === 'al' || s === 'ar' ? a.arms[(s === 'al' ? -1 : 1) === a.hs ? 1 : 0] : s === 'll' || s === 'lr' ? a.legs[s === 'll' ? 0 : 1] : a.body; } else { const q = a.sur?.[s]; if (!q) return; Q = q.S; p = q.p; }
    const n = Q.U * Q.V, pos = new Float32Array(n * 18); for (let v = 0; v < Q.V; v++) for (let u = 0; u < Q.U; u++) pos.set(Craft.quad(Q, u, v), (v * Q.U + u) * 18);
    const pick = new T.BufferGeometry(); pick.setAttribute('position', new T.BufferAttribute(pos, 3)); pick.computeVertexNormals(); const pm = new T.Mesh(pick, new T.MeshBasicMaterial({ side: T.DoubleSide })); pm.visible = false; pm.userData.s = s; p.add(pm);
    const line = []; for (let v = 0; v <= Q.V; v++) for (let u = 0; u <= Q.U; u++) { const o = Q.at(u, v); if (u < Q.U) line.push(...o, ...Q.at(u + 1, v)); if (v < Q.V) line.push(...o, ...Q.at(u, v + 1)); }
    const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(line, 3)); const grid = new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .16, depthWrite: false })); p.add(grid);
    const m = new T.Mesh(new T.BufferGeometry(), Craft.M[E.r.g ? 'n' : 'b']), hov = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); hov.renderOrder = 2; p.add(m, hov);
    E.S[s] = { Q, pos, nor: pick.attributes.normal.array, pick, pm, m, hov, geo: m.geometry }; repaint(s);
  }
  const part = (S, list, colors) => { const n = list.length, p = new Float32Array(n * 18), q = new Float32Array(n * 18), c = colors && new Float32Array(n * 18), K = new T.Color(); list.forEach((i, j) => { p.set(S.pos.subarray(i * 18, i * 18 + 18), j * 18); q.set(S.nor.subarray(i * 18, i * 18 + 18), j * 18); if (c) { K.set(colors(i)); for (let k = 0; k < 6; k++) K.toArray(c, j * 18 + k * 3); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(q, 3)); if (c) g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
  function repaint(s) { const S = E.S[s]; if (!S) return; const a = E.P[s], L0 = []; if (a) a.forEach((v, i) => { if (v >= 0) L0.push(i); }); S.m.geometry.dispose(); S.geo = S.m.geometry = part(S, L0, i => '#' + E.pl[a[i]]); S.m.visible = L0.length > 0; }

  // ---------- кисть ----------
  function hit(x, y) { const v = V, c = D.renderer.domElement.getBoundingClientRect(); v.ray.setFromCamera(new T.Vector2((x - c.left) / c.width * 2 - 1, 1 - (y - c.top) / c.height * 2), v.cam); const q = v.ray.intersectObjects(Object.values(E.S).map(s => s.pm), false)[0]; if (!q) return null; const s = q.object.userData.s, i = floor(q.faceIndex / 2); return { s, u: i % L.GRID[s][0], v: floor(i / L.GRID[s][0]) }; }
  function colorAt(hex) { let i = E.pl.indexOf(hex); if (i >= 0) return i; if (E.pl.length >= L.MAXPAL) { const used = new Set(Object.values(E.P).flat()); i = E.pl.findIndex((c, j) => !used.has(j)); if (i < 0) { D.toast('Слишком много цветов: в одной работе до 32'); return -1; } E.pl[i] = hex; return i; } return E.pl.push(hex) - 1; }
  const mirrored = q => { const [U] = L.GRID[q.s], s = OTHER[q.s] || q.s; return { s, u: U - 1 - q.u, v: q.v }; };
  function dab(q, n) { const [U, W] = L.GRID[q.s], out = [], w = WRAP.has(q.s), put = (u, v) => { if (v < 0 || v >= W) return; if (w) u = (u % U + U) % U; else if (u < 0 || u >= U) return; out.push(v * U + u); }; if (n === 1) put(q.u, q.v); else if (n === 2) for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) put(q.u + a, q.v + b); else for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (a * a + b * b < (n === 3 ? 2.5 : 6)) put(q.u + a, q.v + b); return out; }
  const both = q => E.mir && E.tool !== 'pick' ? [q, mirrored(q)].filter((e, i, a) => !i || E.S[e.s] && (e.s !== a[0].s || e.u !== a[0].u)) : [q];
  function apply(q) {
    if (E.tool === 'pick') { const v = E.P[q.s]?.[q.v * L.GRID[q.s][0] + q.u] ?? -1; if (v >= 0) { E.col = E.pl[v]; E.tool = 'brush'; panel(); } return; }
    const was = Object.keys(E.P).filter(has).join(); let c = -1; if (E.tool !== 'erase') { c = colorAt(E.col); if (c < 0) return; }
    for (const e of both(q)) { const a = cells(e.s), [U, W] = L.GRID[e.s];
      if (E.tool === 'brush' || E.tool === 'erase') for (const i of dab(e, E.size)) a[i] = c;
      if (E.tool === 'stamp') L.stampOn(a, U, W, E.stamp, e.u, e.v, c); if (E.tool === 'pat') L.fillOn(a, U, W, E.pat, c);
      if (E.tool === 'fill') { const v0 = a[e.v * U + e.u], w = WRAP.has(e.s); if (v0 !== c) { const Z = [e.v * U + e.u]; a[Z[0]] = c; while (Z.length) { const i = Z.pop(), u = i % U, v = floor(i / U); for (const [x, y] of [[u + 1, v], [u - 1, v], [u, v + 1], [u, v - 1]]) { const X = w ? (x + U) % U : x; if (X < 0 || X >= U || y < 0 || y >= W) continue; const j = y * U + X; if (a[j] === v0) { a[j] = c; Z.push(j); } } } } }
      repaint(e.s); }
    E.touched = true; if (was !== Object.keys(E.P).filter(has).join()) E.rebuild = true;
  }
  function hover(q) { for (const s in E.S) { const S = E.S[s]; if (S.hov.geometry.attributes.position?.count) { S.hov.geometry.dispose(); S.hov.geometry = new T.BufferGeometry(); } } if (!q || !painting()) return;
    const by = {}; // обе стороны зеркала могут лежать на одной поверхности: собираем клетки вместе, иначе вторая затрёт ту, что под курсором
    for (const e of both(q)) { if (!E.S[e.s]) continue; let l = []; if (E.tool === 'stamp') { const [U, W] = L.GRID[e.s], t = new Array(U * W).fill(-1); L.stampOn(t, U, W, E.stamp, e.u, e.v, 1); t.forEach((v, i) => { if (v > 0) l.push(i); }); } else l = dab(e, E.tool === 'brush' || E.tool === 'erase' ? E.size : 1); by[e.s] = [...new Set([...by[e.s] || [], ...l])]; }
    for (const s in by) { const S = E.S[s]; S.hov.geometry.dispose(); S.hov.geometry = part(S, by[s]); S.hov.material.color.set(E.tool === 'erase' || E.tool === 'pick' ? '#ffffff' : '#' + E.col); } }
  function pointers(el) {
    const P = new Map(); let mode = '', at = null, pinch = 0;
    el.oncontextmenu = e => e.preventDefault();
    el.onpointerdown = e => { el.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 2) { if (mode === 'paint') end(); mode = 'pinch'; const [a, b] = [...P.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); hover(null); return; } if (P.size > 2) return; at = [e.clientX, e.clientY]; const q = painting() && e.button === 0 ? hit(e.clientX, e.clientY) : null; mode = q ? 'paint' : 'turn'; if (q) { hover(q); apply(q); } };
    el.onpointermove = e => {
      if (!P.has(e.pointerId)) { if (e.pointerType === 'mouse' && painting()) E.hov = [e.clientX, e.clientY]; return; } P.set(e.pointerId, [e.clientX, e.clientY]);
      if (mode === 'pinch' && P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom(d / max(20, pinch)); pinch = d; return; }
      if (mode === 'turn') { E.yaw += (e.clientX - at[0]) * .011; if (E.zoom > 1.25) E.fy = min(E.tall - .15, max(.2, E.fy + (e.clientY - at[1]) * .004 / E.zoom * 1.6)); else E.pitch = min(.9, max(-.5, E.pitch + (e.clientY - at[1]) * .006)); at = [e.clientX, e.clientY]; }
      if (mode === 'paint') { const x0 = at[0], y0 = at[1], x = e.clientX, y = e.clientY; at = [x, y]; if (E.tool !== 'brush' && E.tool !== 'erase') return; const n = min(40, max(1, Math.ceil(Math.hypot(x - x0, y - y0) / 5))); let q = null, last = ''; for (let i = 1; i <= n; i++) { q = hit(x0 + (x - x0) * i / n, y0 + (y - y0) * i / n); const k = q && q.s + q.u + ',' + q.v; if (q && k !== last) { apply(q); last = k; } } hover(q); }
    };
    const end = () => { if (mode === 'paint' && E.touched) { E.touched = false; save(); if (E.rebuild) { E.rebuild = false; build(); } } mode = ''; };
    el.onpointerup = el.onpointercancel = e => { if (!P.delete(e.pointerId)) return; if (!P.size) { end(); if (e.pointerType !== 'mouse') hover(null); } else mode = 'wait'; };
    el.onpointerleave = () => { E.hov = null; hover(null); }; el.onwheel = e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12); };
  }
  const zoom = k => { E.zoom = min(4, max(.8, E.zoom * k)); if (E.zoom < 1.05) E.fy = E.tall / 2; };

  St.frame = (dt, now) => {
    const v = scene(), a = E.a, R = D.renderer, W = innerWidth, H = innerHeight; if (!a || !E.stage) return;
    if (!painting()) { // герой живёт: шагает на месте теми же движениями, что в мире
      const y0 = D.baseY(), p = a.g.position, m = MOVES[E.move][1]; let y = 0, sp = typeof m === 'number' ? m : 0; if (m === 'jump') { const t = now / 1000 % 1.5; y = t < .75 ? max(0, .62 * Math.sin(t / .75 * PI)) : 0; } if (m === 'dance') { if (E.mv !== 'dance' || !a.mo?.m) { D.playMove(a, 2); E.mv = 'dance'; } } else if (E.mv) { D.dropMove(a); E.mv = null; }
      p.set(0, y0 + y, 0); a.lx = 0; a.lz = -sp * dt; a.sit = false; D.animAvatar(a, dt, now); p.set(0, y0 + y, 0); a.g.rotation.set(0, 0, 0); v.root.position.y = -y0; } else { a.g.position.set(0, 0, 0); v.root.position.y = 0; }
    v.root.rotation.y = E.yaw; const q = E.stage.getBoundingClientRect(), b = { left: q.left, top: q.top, width: q.width, height: q.height - (E.stage.lastChild.offsetHeight + 10) * .8 }, ppu = min(b.width / 1.95, b.height / (E.tall + .5)) * E.zoom, c = v.cam, d = H / ppu / (2 * Math.tan(c.fov * PI / 360)); c.aspect = W / H; c.setViewOffset(W, H, round(W / 2 - b.left - b.width / 2), round(H / 2 - b.top - b.height / 2), W, H); c.near = max(.1, d - 4); c.far = d + 8;
    c.position.set(0, E.fy + Math.sin(E.pitch) * d, Math.cos(E.pitch) * d); c.lookAt(0, E.fy, 0); c.updateProjectionMatrix(); v.sc.updateMatrixWorld(true); c.updateMatrixWorld(true);
    if (E.hov) { hover(hit(...E.hov)); E.hov = null; }
    const old = R.getClearColor(new T.Color()), al = R.getClearAlpha(); R.setRenderTarget(null); R.setClearColor(0x173743, 1); try { R.render(v.sc, c); } finally { R.setClearColor(old, al); }
  };

  // ---------- окно ----------
  const root = () => $('studio');
  function shut() { St.on = false; document.body.classList.remove('studio'); if (E.a) { D.disposeModel(E.a.g); E.a.g.removeFromParent(); E.a = null; } for (const s in E.S) { E.S[s].geo?.dispose(); E.S[s].pick.dispose(); } E.S = {}; E.stage = E.bU = null; Heroes.drop(EDIT); delete Heroes.SK[EDIT]; delete D.ACC[EDIT]; root().replaceChildren(); }
  St.open = () => { D.close(); root().hidden = false; home(); };
  function home() {
    if (St.on) shut(); const R = root(), card = h('div', 'card stHome'), top = h('div', 'caseHead'); top.append(h('h2', '', 'Мастерская обликов'), icon(I.x, 'Закрыть', () => { R.hidden = true; }, 'close')); card.append(top, h('p', 'stLead', 'Собери скин или одежду из деталей, раскрась кистью и носи сам. А можно продавать другим игрокам: с каждой покупки ты получишь 70% цены.'));
    const kinds = h('div', 'stKinds'); for (const k in L.KIND) { const b = btn('', () => edit(BASE[k])); b.append(D.modelIcon(h('i'), 'opt:kind-' + k), h('b', '', L.KIND[k].n)); kinds.append(b); } card.append(h('h3', '', 'Начать с чистого листа'), kinds);
    const d = store('isle-draft'); if (d?.r && L.fix(d.r)) { const b = btn('Продолжить черновик', () => { edit(d.r, d.id, d.n, true); }, 'primary'); card.append(b); }
    const demos = h('div', 'stKinds demo'); L.DEMO.forEach((q, i) => { const b = btn('', () => edit(q.r)); b.append(D.modelIcon(h('i'), 'opt:demo-' + i), h('b', '', q.n)); demos.append(b); }); card.append(h('h3', '', 'Или возьми готовый пример и переделай'), demos); R.replaceChildren(card); R.scrollTop = 0;
  }
  function edit(r, id = 0, name = '', dirty = false) {
    if (!L.fix(r)) return; D.close(); root().hidden = false; Object.assign(E, { un: [], re: [], id, name, dirty, tab: 0, slot: 0, zoom: 1, fy: 1.02, pitch: .1, yaw: r.k === 'back' ? 2.6 : -.35, move: 0, sx: D.sx(), touched: false, rebuild: false }); load(r); St.on = true; document.body.classList.add('studio'); if (document.pointerLockElement) document.exitPointerLock();
    const R = root(), stage = h('div', 'stStage'), bar = h('div', 'stBar'), side = h('div', 'stSide'), acts = h('div', 'stActs'), view = h('div', 'stView');
    E.stage = stage; E.bU = icon(I.undo, 'Отменить', () => step(E.un)); E.bR = icon(I.redo, 'Вернуть', () => step(E.re)); E.bCost = h('small');
    const dice = icon(I.dice, 'Случайно', random); dice.append(h('span', '', 'Случайно'));
    bar.append(icon(I.back, 'К выбору', () => home()), h('b', '', K().n), h('span', 'gap'), dice, E.bU, E.bR, icon(I.x, 'Закрыть', () => { R.hidden = true; }));
    const sx = h('div', 'stSeg'); for (const [v, n] of [['m', 'Парень'], ['f', 'Девушка']]) { const b = btn(n, () => { E.sx = v; for (const q of sx.children) q.setAttribute('aria-pressed', q === b); build(); panel(); }); b.setAttribute('aria-pressed', v === E.sx); sx.append(b); } E.mvs = h('div', 'stSeg'); MOVES.forEach(([n], i) => { const b = btn(n, () => { E.move = i; for (const q of E.mvs.children) q.setAttribute('aria-pressed', q === b); }); b.setAttribute('aria-pressed', !i); E.mvs.append(b); });
    view.append(icon(I.l, 'Повернуть влево', () => { E.yaw -= PI / 4; }), icon(I.r, 'Повернуть вправо', () => { E.yaw += PI / 4; }), icon(I.plus, 'Ближе', () => zoom(1.3)), icon(I.minus, 'Дальше', () => zoom(1 / 1.3))); const foot = h('div', 'stFoot'); foot.append(sx, E.mvs); stage.append(view, foot); pointers(stage); for (const q of [view, foot]) q.onpointerdown = e => e.stopPropagation();
    E.tabs = h('div', 'stTabs'); E.body = h('div', 'stBody'); acts.append(E.bCost, btn('Готово', finish, 'primary')); side.append(E.tabs, E.body, acts); R.replaceChildren(bar, stage, side); save(true); build(); panel(); buttons();
  }
  function swatches(cur, pick) { const g = h('div', 'stPal'); for (const c of PAL) { const b = h('button'); b.style.background = '#' + c; b.setAttribute('aria-label', '#' + c); b.setAttribute('aria-pressed', c === cur); b.onclick = () => { for (const q of g.children) q.setAttribute?.('aria-pressed', q === b); pick(c, true); own.value = '#' + c; }; g.append(b); } const l = h('label', 'stOwn'), own = h('input'); own.type = 'color'; own.value = '#' + cur; own.setAttribute('aria-label', tr('Свой цвет')); own.oninput = () => { for (const q of g.querySelectorAll('button')) q.setAttribute('aria-pressed', false); pick(own.value.slice(1), false); }; own.onchange = () => pick(own.value.slice(1), true); l.append(own, h('span', '', 'Свой цвет')); g.append(l); return g; }
  let later = 0; const soon = f => { cancelAnimationFrame(later); later = requestAnimationFrame(f); };
  function panel() {
    const tabs = isSkin() ? TABS.skin : [['Форма', null, [0, 1, 2]]], T0 = E.tabs, body = E.body, top = body.scrollTop, was = body.dataset.tab; T0.replaceChildren(); D.clearIcons(body); body.dataset.tab = E.tab;
    tabs.forEach(([n], i) => { const b = btn(n, () => go(i)); b.setAttribute('aria-pressed', E.tab === i); T0.append(b); }); if (L.surfs(E.r).length) { const b = btn('Рисунок', () => go('paint'), 'pt'); b.setAttribute('aria-pressed', painting()); T0.append(b); } else if (painting()) E.tab = 0; E.mvs.hidden = painting();
    if (painting()) paintPanel(body); else {
      const [, F, C] = tabs[E.tab], own = E.sx, tile = (key, name, on, fn) => { const b = btn('', fn); b.setAttribute('aria-pressed', on); b.append(D.modelIcon(h('i'), 'opt:' + key), h('b', '', name)); return b; };
      // цвета сверху: их меняют чаще всего
      if (!C.includes(E.slot)) E.slot = C[0]; const chips = h('div', 'stChips'); for (const i of C) { const b = btn('', () => { E.slot = i; panel(); }); const s = h('i'); s.style.background = '#' + E.r.c[i]; b.append(s, h('span', '', K().c[i])); b.setAttribute('aria-pressed', i === E.slot); chips.append(b); }
      body.append(chips, swatches(E.r.c[E.slot], (c, done) => { E.r.c = E.r.c.map((q, i) => i === E.slot ? c : q); chips.querySelector('[aria-pressed=true] i').style.background = '#' + c; soon(build); if (done) save(); }));
      const group = (title, list) => { const g = h('div', 'stOpts'); g.append(...list); body.append(h('h3', '', title), g); };
      if (isSkin()) for (const f of F) group(L.PART[f][0], L.PART[f][1].map((n, i) => tile(f + '-' + i + '-' + own, n, E.r[f] === i, () => { E.r[f] = i; done(); })));
      else { group('Модель', K().m.map((n, i) => tile('m.' + E.r.k + '-' + i, n, E.r.m === i, () => { E.r.m = i; done(); }))); group('Добавить', K().x.map((n, i) => tile('x.' + E.r.k + '-' + i, n, !!(E.r.x >> i & 1), () => { E.r.x ^= 1 << i; done(); }))); }
    }
    body.scrollTop = was === String(E.tab) ? top : 0;
  }
  const done = () => { build(); save(); panel(); }, go = i => { const p = painting(); E.tab = i; if (p !== painting()) build(); panel(); };
  function paintPanel(body) {
    const row = h('div', 'stTools'); for (const [k, n, ic] of [['brush', 'Кисть', 'brush'], ['fill', 'Залить', 'fill'], ['erase', 'Ластик', 'erase'], ['pick', 'Взять цвет', 'pick'], ['stamp', 'Штамп', 'stamp'], ['pat', 'Узор', 'pat']]) { const b = icon(I[ic], n, () => { E.tool = k; panel(); }); b.append(h('span', '', n)); b.setAttribute('aria-pressed', E.tool === k); row.append(b); } body.append(row);
    const hint = { brush: 'Веди по фигуре. Мимо фигуры — она поворачивается', fill: 'Нажми на место — закрасится целиком', erase: 'Стирай лишнее', pick: 'Нажми на рисунок, чтобы взять его цвет', stamp: 'Выбери картинку и нажми на фигуру', pat: 'Выбери узор и нажми на часть тела' }[E.tool]; body.append(h('p', 'stHint', hint));
    if (E.tool !== 'pick') { const s = h('div', 'stSeg'); for (const [v, t] of [[false, 'С одной стороны'], [true, 'С двух сторон']]) { const b = btn(t, () => { E.mir = v; panel(); }); b.setAttribute('aria-pressed', E.mir === v); s.append(b); } body.append(s); }
    if (E.tool === 'brush' || E.tool === 'erase') { const s = h('div', 'stSeg'); for (const [n, t] of [[1, 'Тонко'], [2, 'Средне'], [3, 'Широко'], [4, 'Очень широко']]) { const b = btn(t, () => { E.size = n; panel(); }); b.setAttribute('aria-pressed', E.size === n); s.append(b); } body.append(s); }
    if (E.tool === 'stamp' || E.tool === 'pat') { const g = h('div', 'stStamps'), pat = E.tool === 'pat'; for (const [id, [n]] of Object.entries(pat ? L.PATTERN : L.STAMP)) { const b = btn('', () => { E[pat ? 'pat' : 'stamp'] = id; panel(); }); b.append(stampPic(id, pat)); b.title = tr(n); b.setAttribute('aria-label', tr(n)); b.setAttribute('aria-pressed', E[pat ? 'pat' : 'stamp'] === id); g.append(b); } body.append(g); }
    if (E.tool !== 'erase' && E.tool !== 'pick') body.append(swatches(E.col, c => { E.col = c; }));
    const glow = btn('Рисунок светится', () => { if (E.r.g) delete E.r.g; else E.r.g = 1; build(); save(); panel(); }), wipe = btn('Стереть всё', () => { E.P = {}; E.pl = []; build(); save(); panel(); }); glow.setAttribute('aria-pressed', !!E.r.g); const f = h('div', 'stSeg wrap'); f.append(glow, wipe); body.append(f);
  }
  function random() {
    const pick = a => a[floor(Math.random() * a.length)], hsl = (H, S0, L0) => new T.Color().setHSL(((H % 1) + 1) % 1, S0, L0).getHexString(), H = Math.random(), H2 = H + pick([.08, .33, .5, .58]), r = E.r;
    if (isSkin()) { const beast = Math.random() < .45; for (const f in L.PART) r[f] = floor(Math.random() * L.PART[f][1].length); if (beast) { r.hr = pick([0, 0, 0, 8, 2]); r.er = pick([2, 3, 4, 5, 7, 8]); r.ns = pick([2, 3, 4]); r.fc = pick([0, 0, 1, 6]); } else { r.er = pick([1, 1, 6]); r.ns = pick([0, 1, 1]); if (E.sx === 'f' && (r.fc === 3 || r.fc === 4)) r.fc = 1; r.hr = r.hr || 2; } if (Math.random() < .5) r.hd = 0; if (Math.random() < .5) r.bk = 0; if (Math.random() < .75) r.h = 0;
      r.c = [beast ? hsl(Math.random(), .45, .6) : pick(['fbe3cf', 'f2c39b', 'd59a68', 'a8683c', '6b4024']), beast ? hsl(H, .4, .88) : 'ffd9bd', pick(['3a2218', '6b4024', 'e8b84a', 'c8562a', '1c1826', hsl(H2, .7, .55)]), '2a1a30', hsl(H, .6, .52), hsl(H2, .75, .65), hsl(H + .04, .4, .3), hsl(H2, .5, .4), pick(['ffc93c', hsl(H2, .7, .55)]), hsl(H, .55, .42)]; if (r.ey === 5) r.c[3] = hsl(H2, .9, .65); }
    else { r.m = floor(Math.random() * K().m.length); r.x = 0; K().x.forEach((n, i) => { if (Math.random() < .3) r.x |= 1 << i; }); r.c = [hsl(H, .6, .5), hsl(H2, .7, .62), pick(['ffc93c', 'ffffff', hsl(H + .5, .7, .6)])]; }
    E.P = {}; E.pl = []; if (Math.random() < .7) { const S = L.surfs(r).filter(s => 'bsckd'.includes(s) || s === 'll' || s === 'lr'); if (S.length) { const s = S[0], [U, W] = L.GRID[s], c = colorAt(hsl(H2, .8, .7)); if (Math.random() < .5) L.fillOn(cells(s), U, W, pick(Object.keys(L.PATTERN)), c); else L.stampOn(cells(s), U, W, pick(Object.keys(L.STAMP).filter(k => k.length > 2)), U >> 1, W >> 1, c); if (OTHER[s]) E.P[OTHER[s]] = [...cells(s)]; } }
    if (painting() && !L.surfs(r).length) E.tab = 0; done();
  }
  // ---------- сшить и выставить ----------
  let waitT = 0;
  function finish() {
    const r = L.fix(rec()), c = L.cost(r), lo = c, R = root(), w = h('div', 'stDone'), card = h('div', 'card'), me = D.me(), can = D.lvl() >= L.LV, old = E.id ? D.closetItem?.(E.id) : null; let sell = can;
    const name = h('input', 'field'); name.id = 'stName'; name.maxLength = 24; name.value = E.name || ''; name.placeholder = tr('Например: Лунный кот'); const l1 = h('label', '', 'Название'); l1.htmlFor = 'stName';
    const price = h('input', 'field'); price.id = 'stPrice'; price.type = 'number'; price.min = lo; price.max = L.PMAX; price.value = max(lo, E.price || round(lo * 1.6 / 5) * 5); const l2 = h('label', '', 'Цена в кристаллах'); l2.htmlFor = 'stPrice'; const get = h('p', 'stGet'), err = h('p', 'stErr'); err.setAttribute('role', 'status'); E.err = err;
    const p = () => floor(+price.value) || 0, say = () => { get.textContent = p() < lo || p() > L.PMAX ? tr('Цена') + ': ' + lo + '–' + L.PMAX + ' ✦' : tr('С каждой покупки ты получишь') + ' ' + L.share(p()) + ' ✦'; }; price.oninput = say; say();
    const seg = h('div', 'stSeg'), box = h('div', 'stSell'); for (const [v, n] of [[true, 'Продавать в магазине'], [false, 'Только для себя']]) { const b = btn(n, () => { sell = v; box.hidden = !v; for (const q of seg.children) q.setAttribute('aria-pressed', q === b); }); b.setAttribute('aria-pressed', v === sell); b.disabled = v && !can; seg.append(b); } box.hidden = !sell; box.append(l2, price, get);
    const pay = free() ? 0 : E.id ? null : c, ok = btn(pay === null ? 'Сохранить' : pay ? tr('Сшить за') + ' ' + pay + ' ✦' : 'Сшить бесплатно', () => { const n = name.value.trim(); err.textContent = ''; if (n.length < 2) { err.textContent = 'Придумай название'; name.focus(); return; } if (sell && (p() < lo || p() > L.PMAX)) { price.focus(); say(); return; } E.name = n; E.price = p(); ok.disabled = true; clearTimeout(waitT); waitT = setTimeout(() => { ok.disabled = false; err.textContent = 'Сервер не ответил. Попробуй ещё раз'; }, 6000); D.net({ t: 'ug', a: 'sew', r, n, w: 1, ...(sell ? { p: p() } : {}), ...(E.id ? { id: E.id } : {}) }); }, 'primary'); E.ok = ok;
    const row = h('div', 'stRow'); row.append(btn('Вернуться к правке', () => w.remove(), 'ghost'), ok); card.append(h('h2', '', 'Почти готово'), l1, name, seg, ...(can ? [] : [h('p', 'stGet', 'Продавать можно со 2 уровня. Пока можно сшить для себя.')]), box, err, row); w.append(card); w.onpointerdown = e => { if (e.target === w) w.remove(); }; R.append(w); name.focus();
  }

  // ---------- прилавок в гардеробе ----------
  const F = { l: [], n: 0, pg: 0, rq: 0, my: false, sel: null, key: '', mod: 0 };
  const ask = (pg = 0) => { F.rq++; F.pg = pg; if (!pg) F.l = []; F.wait = true; D.net({ t: 'ug', a: 'list', rq: F.rq, pg, k: $('folkKind').value, s: $('folkSort').value, q: $('shopFind').value.trim(), ...(F.my ? { my: 1 } : {}), ...(F.rep ? { rep: 1 } : {}), ...demoFind() }); };
  // названия примеров переводятся в браузере, поэтому ищем их здесь
  const demoFind = () => { const q = $('shopFind').value.trim().toLowerCase(); return q && !F.my ? { dn: L.DEMO.map((d, i) => tr(d.n).toLowerCase().includes(q) ? i + 1 : 0).filter(Boolean) } : {}; };
  let findT = 0;
  St.shop = () => { const k = [$('shopFind').value.trim(), $('folkKind').value, $('folkSort').value, F.my, F.rep].join('|'); $('shopGems').textContent = D.me().gems; $('skinTab').setAttribute('aria-pressed', false); $('wearTab').setAttribute('aria-pressed', false); $('folkMine').setAttribute('aria-pressed', F.my); if (k !== F.key || F.stale) { F.key = k; F.stale = false; clearTimeout(findT); findT = setTimeout(ask, 260); } draw(); };
  const isOn = w => w.r.k === 'skin' ? D.me().skin === w.id : D.me().worn.includes(w.id), got = w => D.own(w.r.k).includes(w.id);
  function draw() {
    const g = $('shopList'), me = D.me(); D.clearIcons(g); if (!F.l.some(w => w.id === F.sel)) F.sel = F.l[0]?.id ?? null;
    for (const w of F.l) { const b = h('button', isOn(w) ? 'equipped' : got(w) ? 'mine' : ''); b.type = 'button'; b.dataset.id = w.id; b.append(D.modelIcon(h('i'), D.lookKey(w.id, w.r.k === 'skin')), h('b', w.by ? 'raw' : '', w.n), h('span', 'by' + (w.by ? ' raw' : ''), w.by || 'Мастерская'), h('small', '', F.my ? (w.bad ? tr('Скрыто') : w.on ? w.p + ' ✦' : tr('Не продаётся')) : isOn(w) ? '✓ ' + tr('Надето') : got(w) ? tr('В коллекции') : w.p + ' ✦')); b.onclick = () => { F.sel = w.id; D.closet.angle = w.r.k === 'back' || w.r.k === 'skin' && w.r.bk > 3 && 0 ? PI - .52 : -.38; fit(); }; g.append(b); }
    $('folkMore').hidden = F.l.length >= F.n; const e = $('shopEmpty'); e.hidden = F.l.length > 0; e.textContent = F.wait ? 'Загружаю…' : F.my ? 'Ты ещё ничего не создал. Нажми «Создать своё»' : 'Ничего не найдено'; const now = $('wearNow'); now.replaceChildren(); fit();
  }
  let sure = '';
  function fit() {
    const w = F.l.find(q => q.id === F.sel), A = $('wearAction'), X = $('folkActs'), me = D.me(); X.replaceChildren(); for (const c of $('shopList').children) c.setAttribute('aria-pressed', +c.dataset.id === F.sel);
    if (!w) { D.showFit(D.previewAvatar(me.skin, me.worn, true)); $('fitName').textContent = ''; $('fitInfo').textContent = ''; A.hidden = true; return; }
    const skin = w.r.k === 'skin', on = isOn(w), own = got(w); D.showFit(D.previewAvatar(skin ? w.id : me.skin, skin || on ? me.worn : D.outfit([...me.worn, w.id]), true)); const N = $('fitName'); N.className = w.by ? 'raw' : ''; N.textContent = w.n;
    $('fitInfo').textContent = tr(L.KIND[w.r.k].n) + ' · ' + tr('купили') + ' ' + w.s + (w.my ? ' · ' + tr('заработано') + ' ' + (w.e | 0) + ' ✦' : ''); A.hidden = false; A.disabled = on && skin || !own && w.p > me.gems; A.textContent = on ? (skin ? 'Выбрано' : 'Снять') : own ? 'Надеть' : tr(w.p > me.gems ? 'Нужно' : 'Купить и надеть') + ' · ' + w.p + ' ✦'; A.onclick = () => D.net({ t: 'ug', a: 'buy', id: w.id, p: w.p });
    const twice = (k, a, b, fn) => { const q = btn(sure === k + w.id ? b : a, () => { if (sure !== k + w.id) { sure = k + w.id; fit(); return; } sure = ''; fn(); }); return q; };
    if (w.my) { if (w.bad) X.append(h('p', 'stErr', 'Работу скрыли по жалобам игроков')); else {
        const pr = h('input', 'field'); pr.id = 'folkPrice'; pr.type = 'number'; pr.min = L.cost(w.r); pr.max = L.PMAX; pr.value = w.p; pr.setAttribute('aria-label', tr('Цена')); const row = h('div', 'stRow'); row.append(pr, btn(w.on ? 'Сменить цену' : 'Продавать', () => D.net({ t: 'ug', a: 'sell', id: w.id, p: floor(+pr.value) || 1 }))); X.append(row, h('small', '', tr('С каждой покупки ты получишь') + ' ' + L.share(w.p) + ' ✦')); if (w.on) X.append(btn('Снять с продажи', () => D.net({ t: 'ug', a: 'sell', id: w.id, p: 0 }))); }
      X.append(btn(w.s || w.bad ? 'Сделать новую на основе' : 'Изменить', () => edit(w.r, w.s || w.bad ? 0 : w.id, w.s || w.bad ? '' : w.n))); if (!w.s) X.append(twice('del', 'Удалить', 'Точно удалить?', () => D.net({ t: 'ug', a: 'del', id: w.id }))); }
    else { const lk = btn((w.lk ? '♥ ' : '♡ ') + w.l, () => D.net({ t: 'ug', a: 'like', id: w.id })); lk.setAttribute('aria-pressed', !!w.lk); lk.setAttribute('aria-label', tr('Нравится') + ': ' + w.l); X.append(lk); if (w.by) X.append(twice('rep', 'Пожаловаться', 'Точно? Нажми ещё раз', () => D.net({ t: 'ug', a: 'rep', id: w.id }))); else X.append(btn('Взять за основу', () => edit(w.r))); }
    if (F.mod && w.by) X.append(btn((w.bad ? tr('Вернуть') : tr('Скрыть')) + ' (' + (w.rep | 0) + ')', () => D.net({ t: 'ug', a: 'mod', id: w.id, v: w.bad ? 0 : 1 })));
  }
  const put = w => { const i = F.l.findIndex(q => q.id === w.id); Craft.learn([w], D.SKINS, D.ACC); if (i >= 0) F.l[i] = w; };
  const folk = () => D.closet.mode === 'folk' && !$('shopModal').hidden;
  St.msg = m => {
    if (m.a === 'list') { if (m.rq !== F.rq) return; F.wait = false; St.free = m.free; F.mod = m.mod; F.n = m.n; $('folkRep').hidden = !m.mod; Craft.learn(m.l, D.SKINS, D.ACC); F.l = m.pg ? [...F.l, ...m.l.filter(w => !F.l.some(q => q.id === w.id))] : m.l; if (folk()) draw(); if (St.on) buttons(); return; }
    if (m.a === 'own') { if (!$('shopModal').hidden && !folk()) D.renderShop(); return; }
    if (m.a === 'no') { clearTimeout(waitT); if (E.ok?.isConnected) { E.ok.disabled = false; E.err.textContent = m.x; } else D.toast(m.x); return; }
    if (m.a === 'ok') return D.toast(m.x);
    if (m.a === 'upd') { put(m.w); if (folk()) { if (F.my || !m.w.my) draw(); } return; }
    if (m.a === 'gone') { F.l = F.l.filter(w => w.id !== m.id); F.n--; if (folk()) draw(); return; }
    if (m.a === 'bought') { put(m.w); D.toast(tr('Куплено') + ': ' + m.w.n); D.sfx?.('gem'); if (folk()) draw(); return; }
    if (m.a === 'sold') { D.toast(m.n ? tr('Купили твою работу') + ' «' + m.n + '»: +' + m.g + ' ✦' : tr('Пока тебя не было, купили твоих работ') + ': ' + m.c + ', +' + m.g + ' ✦'); D.sfx?.('gem'); F.stale = true; return; }
    if (m.a === 'made') { clearTimeout(waitT); St.free = 0; store('isle-draft', null); put(m.w); root().hidden = true; D.toast(m.w.on ? 'Готово! Работа надета и продаётся в магазине' : 'Готово! Работа надета'); F.my = true; F.stale = true; F.sel = m.w.id; $('shopFind').value = ''; $('folkKind').value = ''; D.openShop(); D.changeCloset('folk'); }
  };
  St.init = d => {
    D = d; $ = d.$; tr = d.tr; for (const k in L.KIND) $('folkKind').add(new Option(tr(L.KIND[k].n), k)); $('folkKind').onchange = $('folkSort').onchange = () => St.shop(); $('folkMine').onclick = () => { F.my = !F.my; F.rep = false; St.shop(); }; $('folkRep').onclick = () => { F.rep = !F.rep; F.my = false; St.shop(); }; $('folkNew').onclick = St.open; $('folkMore').onclick = () => ask(F.pg + 1);
    new MutationObserver(() => { if (root().hidden && (St.on || root().children.length)) shut(); }).observe(root(), { attributes: true, attributeFilter: ['hidden'] });
    addEventListener('keydown', e => { if (!St.on || /INPUT/.test(document.activeElement?.tagName) && document.activeElement.type !== 'color') return; if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); step(e.shiftKey ? E.re : E.un); } else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyY') { e.preventDefault(); step(E.re); } });
  };
  St.E = E; window.Studio = St;
})();
