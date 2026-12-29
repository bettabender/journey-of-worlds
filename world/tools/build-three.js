// Собирает public/three.min.js из официального пакета three: новые версии выходят только модулями, а игре нужен обычный скрипт.
// Запуск из папки world после npm install: node tools/build-three.js [папка с пакетом] [full — без сжатия, для замеров]
const fs = require('fs'), path = require('path');
const dir = path.join(process.argv[2] && process.argv[2] !== 'full' ? process.argv[2] : path.join(__dirname, '../node_modules/three'), 'build'), m = process.argv.includes('full') ? '' : '.min';
const read = f => fs.readFileSync(path.join(dir, f), 'utf8'), names = s => s.split(',').map(q => q.trim()).filter(Boolean).map(q => { const [a, b] = q.split(/\s+as\s+/); return [a, b || a]; });
function toScript(src, dep) { // import/export модуля — обычные объекты
  src = src.replace(/import\s*\{([^}]*)\}\s*from\s*["'][^"']+["'];?/g, (_, l) => 'const {' + names(l).map(([a, b]) => a === b ? a : a + ':' + b) + '}=' + dep + ';')
    .replace(/export\s*\{([^}]*)\}\s*from\s*["'][^"']+["'];?/g, (_, l) => '__pass.push(' + names(l).map(([a, b]) => JSON.stringify([a, b])) + ');')
    .replace(/export\s*\{([^}]*)\};?/g, (_, l) => 'const __out={' + names(l).map(([a, b]) => b + ':' + a) + '};');
  return '(()=>{"use strict";const __pass=[];' + src + '\nfor(const [a,b] of __pass)__out[b]=' + (dep || '{}') + '[a];return __out})()';
}
const core = read('three.core' + m + '.js'), mod = read('three.module' + m + '.js'), fit = fs.readFileSync(path.join(__dirname, 'three-fit.js'), 'utf8');
const out = '/* Three.js, MIT, https://threejs.org — собрано tools/build-three.js, в конце подгонка из tools/three-fit.js */\n(function(g){const __core=' + toScript(core, '') + ';\ng.THREE=Object.assign({},__core,' + toScript(mod, '__core') + ');})(typeof self!=="undefined"?self:globalThis);\n' + fit;
fs.writeFileSync(path.join(__dirname, '../public/three.min.js'), out); console.log('public/three.min.js', (out.length / 1024 | 0) + ' КБ');
