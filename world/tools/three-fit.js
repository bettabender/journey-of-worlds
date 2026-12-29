// Подгонка новой Three.js под игру: свет, цвета и тела героев настроены под прежние правила движка (r149).
// Дописывается в конец public/three.min.js, поэтому действует и на странице, и в отдельном потоке.
(function (T) {
  const C = T.ShaderChunk; T.ColorManagement.enabled = false; // цвета в игре заданы сразу такими, какими видны на экране
  const swap = (k, a, b) => { if (!C[k].includes(a)) console.warn('three-fit: ' + k); C[k] = C[k].split(a).join(b); };
  // сила света в прежних единицах
  const L = 'lights_pars_begin';
  swap(L, 'vec3 irradiance = ambientLightColor;', 'vec3 irradiance = ambientLightColor * PI;');
  swap(L, 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );', 'vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight ) * PI;');
  swap(L, 'light.color = directionalLight.color;', 'light.color = directionalLight.color * PI;');
  swap(L, 'light.color = pointLight.color;', 'light.color = pointLight.color * PI;');
  swap(L, 'light.color = spotLight.color * spotAttenuation;', 'light.color = spotLight.color * spotAttenuation * PI;');
  // лампа гаснет ровно на своей дальности, без яркого пятна у самой колбы
  swap(L, 'float distanceFalloff = 1.0 / max(', 'if ( cutoffDistance > 0.0 && decayExponent > 0.0 ) return pow( saturate( 1.0 - lightDistance / cutoffDistance ), decayExponent );\n\treturn 1.0;\n\tfloat distanceFalloff = 1.0 / max(');
  // спящие ветки сцены (matrixWorldAutoUpdate = false) не обходим вовсе: в мире тысячи неподвижных деталей
  T.Object3D.prototype.updateMatrixWorld = function (force) {
    if (this.matrixAutoUpdate) this.updateMatrix();
    if (this.matrixWorldNeedsUpdate || force) {
      if (this.parent === null) this.matrixWorld.copy(this.matrix); else this.matrixWorld.multiplyMatrices(this.parent.matrixWorld, this.matrix);
      this.matrixWorldNeedsUpdate = false; force = true;
    }
    const c = this.children; for (let i = 0, l = c.length; i < l; i++) { const o = c[i]; if (o.matrixWorldAutoUpdate === true || force === true) o.updateMatrixWorld(force); }
  };
  // капсула прежней сетки: по ней раскрашены костюмы
  T.CapsuleGeometry = class CapsuleGeometry extends T.LatheGeometry {
    constructor(radius = 1, length = 1, capSegments = 4, radialSegments = 8) {
      const p = new T.Path(); p.absarc(0, -length / 2, radius, Math.PI * 1.5, 0); p.absarc(0, length / 2, radius, 0, Math.PI * .5);
      super(p.getPoints(capSegments), radialSegments); this.type = 'CapsuleGeometry'; this.parameters = { radius, height: length, capSegments, radialSegments };
    }
  };
})(typeof self !== 'undefined' ? self.THREE : globalThis.THREE);
