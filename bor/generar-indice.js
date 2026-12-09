#!/usr/bin/env node
/*
 * generar-indice.js — Crea/actualiza bor/leyes/_indice.txt
 *
 * El BOR lee las leyes de la carpeta /bor/leyes/. GitHub Pages no permite
 * listar carpetas desde el navegador, por eso existe este manifiesto:
 * una linea por archivo de ley. Si no existe, el sistema intenta otros
 * metodos (listado de directorio y sondeo), pero lo fiable es tenerlo.
 *
 * USO (desde la raiz del repositorio):
 *      node bor/generar-indice.js
 *
 * Escanea bor/leyes/, escribe _indice.txt con todos los .js/.txt/.md
 * encontrados (ordenados) y te dice si ha cambiado algo.
 * Luego: git add -A && git commit && git push  → publicado.
 */
const fs = require('fs');
const path = require('path');

const dir = __dirname + '/leyes';
const out = path.join(dir, '_indice.txt');

const nombres = fs.readdirSync(dir)
    .filter(f => /\.(js|txt|md)$/i.test(f) && !f.startsWith('_') && f !== 'generar-indice.js')
    .sort((a, b) => a.localeCompare(b, 'es'));

const contenido =
    '# INDICE AUTOMATICO DE LEYES DEL BOR\n' +
    '# Una linea por archivo. Generado con: node bor/generar-indice.js\n' +
    '# (puedes anadir/quitar lineas a mano si quieres controlar qu\u00e9 se publica)\n' +
    nombres.join('\n') + '\n';

let viejo = '';
try { viejo = fs.readFileSync(out, 'utf8'); } catch (e) { /* no existe */ }

if (viejo === contenido) {
    console.log('OK: _indice.txt ya estaba actualizado (' + nombres.length + ' leyes).');
} else {
    fs.writeFileSync(out, contenido, 'utf8');
    console.log('Escrito ' + path.relative(process.cwd(), out) + ' con ' + nombres.length + ' leyes:');
    nombres.forEach(n => console.log('  - ' + n));
    console.log('\nSiguiente paso: git add bor/leyes/_indice.txt && git commit -m "Indice de leyes" && git push');
}
