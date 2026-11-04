/* ============================================================
   BOR · Boletin Oficial del Reino de Gatolandia
   Indice dinamico de leyes.

   NO hace falta editar este archivo para publicar una ley nueva.
   Basta con crear un archivo en /bor/leyes/<id>.js con este
   formato (sin corchetes, sin comillas alrededor del texto):

   ------------------------------------------------------------
   ---
   id: mi-nueva-ley
   titulo: "Ley Organica de Ejemplo"
   meta: "BOR no 020 · 01/01/2027 · Asamblea Nacional"
   estado: "Vigente"
   historial:
     - 01/01/2027 · Publicacion inicial (BOR no 020)
   texto: |-
     Aqui empieza el texto de la ley, escrito en claro.
     Cada linea es un parrafo. Las lineas que empiezan por
     TITULO, CAPITULO, Articulo, PREAMBULO o DISPOSICION
     generan el indice automaticamente.
   ---
   ------------------------------------------------------------

   El navegador lee automaticamente la carpeta /bor/leyes/ y
   publica todo lo que encuentre en ella.
   ============================================================ */

var BOR_CARPETA_LEYES = 'bor/leyes/';

// ------------------------------------------------------------
// ANTI-CACHA: las leyes se leen SIEMPRE frescas del servidor.
// Cada peticion lleva un parametro de hora actual y cache:'no-store',
// asi que al actualizar el archivo de una ley basta con recargar
// bor.html normalmente (ya no hace falta Ctrl+Mayus+R).
// ------------------------------------------------------------
function urlSinCache(u) {
    return u + (u.indexOf('?') >= 0 ? '&' : '?') + '_ts=' + Date.now();
}
function fetchSinCache(u) {
    return fetch(urlSinCache(u), {
        cache: 'no-store',
        headers: { 'Cache-Control': 'no-cache', 'Pragma': 'no-cache' }
    });
}

// Parser minimo del formato "ficha" (claves simples + bloque de texto).
function parseLeyFile(raw, nombreArchivo) {
    // El archivo puede venir envuelto en una plantilla `...` (para que
    // tambien sea un .js valido) → se extrae su contenido primero.
    const unido = raw.replace(/^/, '').trim();
    const m = unido.match(/^[`'"]([\s\S]*?)[`'"]\s*;?\s*$/);
    return parseContenido(m ? m[1] : raw, nombreArchivo);
}

function parseContenido(contenido, nombreArchivo) {
    let lineas = contenido.replace(/^/, '').replace(/\r/g, '').split('\n');

    // Saltar el preambulo hasta el primer separador "---"
    const inicio = lineas.findIndex(l => l.trim() === '---');
    if (inicio >= 0) {
        lineas = lineas.slice(inicio + 1);
        const fin = lineas.findIndex(l => l.trim() === '---');
        if (fin >= 0) lineas = lineas.slice(0, fin);
    }

    const ley = { id: '', titulo: '', meta: '', estado: 'Vigente', historial: [], texto: '' };
    const limpiar = s => s.trim().replace(/^["'](.*)["']$/, '$1');

    for (let i = 0; i < lineas.length; i++) {
        const m = lineas[i].match(/^\s*([A-Za-zÁÉÍÓÚÑáéíóúñ_]+)\s*:\s*(.*)$/);
        if (!m) continue;
        const clave = m[1].toLowerCase();
        const valor = m[2].trim();

        if (clave === 'texto') {
            // Bloque literal: "texto: |-" seguido de lineas sangradas.
            const cuerpo = [];
            while (i + 1 < lineas.length) {
                const sig = lineas[i + 1];
                if (/^[A-Za-zÁÉÍÓÚÑáéíóúñ_]+\s*:/.test(sig)) break; // otra clave al margen izquierdo
                cuerpo.push(sig.startsWith('  ') ? sig.slice(2) : sig);
                i++;
            }
            ley.texto = cuerpo.join('\n').replace(/\s+$/, '');
        } else if (clave === 'historial') {
            while (i + 1 < lineas.length && /^\s*-\s+/.test(lineas[i + 1])) {
                ley.historial.push(limpiar(lineas[i + 1].replace(/^\s*-\s+/, '')));
                i++;
            }
        } else if (clave in ley) {
            ley[clave] = limpiar(valor);
        }
    }

    if (!ley.id) ley.id = nombreArchivo.replace(/\.(js|txt|md)$/i, '');
    if (!ley.titulo) ley.titulo = ley.id;
    return ley;
}

// Nombres de archivo de la carpeta /bor/leyes/.
// GitHub Pages NO permite listar directorios (devuelve 404), asi que usamos
// dos vias: (1) un manifest opcional bor/leyes/_indice.txt, creado solo por
// quien quiera usarlo; (2) sondeo directo de ids conocidos. Para ANADIR una
// ley basta con subir su archivo y recargar: se descubre sola via manifest o
// porque su id este en la lista de sondeo. La lista de sondeo solo hay que
// tocarla si se RETIRA una ley.
async function nombresDeArchivosLeyes() {
    // Via 1: manifest opcional (una linea por archivo, admite comentarios #)
    try {
        const res = await fetchSinCache(BOR_CARPETA_LEYES + '_indice.txt');
        if (res.ok) {
            const txt = await res.text();
            const nombres = [...new Set(txt.split(/\r?\n/)
                .map(l => l.trim())
                .filter(l => l && !l.startsWith('#') && /\.(js|txt|md)$/i.test(l)))]
                .sort((a, b) => a.localeCompare(b, 'es'));
            if (nombres.length) return nombres;
        }
    } catch (e) { /* sigue al sondeo */ }
    // Via 2: sondeo de ids conocidos (defaults + ampliacion opcional)
    const idsBase = ['constitucion', 'sanidad', 'carreteras', 'incendios', 'educacion', 'accesibilidad',
        'loidg', 'justicia', 'divisionterritorial', 'nedg', 'ntdg', 'ndtig', 'publicidad',
        'dispositivos-electronicos', 'lsp', 'telecomunicaciones', 'gdg2026017', 'lpdap',
        'lodepearpdrzr', 'lacrandp'];
    const extra = (typeof BOR_LEYES_IDS !== 'undefined' && Array.isArray(BOR_LEYES_IDS)) ? BOR_LEYES_IDS : [];
    const ids = [...new Set(idsBase.concat(extra))];
    return ids.map(id => id + '.js');
}

async function escanearCarpetaLeyes() {
    const nombres = await nombresDeArchivosLeyes();
    const leyes = await Promise.all(nombres.map(async nombre => {
        try {
            const r = await fetchSinCache(BOR_CARPETA_LEYES + encodeURIComponent(nombre));
            if (!r.ok) return null;
            return parseLeyFile(await r.text(), nombre);
        } catch (e) { return null; }
    }));
    return leyes.filter(Boolean);
}

async function cargarLeyes() {
    return escanearCarpetaLeyes();
}

// Orden de publicacion: por numero de BOR si la meta lo contiene
// ("BOR no 001 ..."), y como desempate, el nombre del archivo.
function ordenarLeyes(leyes) {
    const numBor = l => {
        const m = (l.meta || '').match(/n[º°o]\s*0*(\d+)/i);
        return m ? parseInt(m[1], 10) : 999999;
    };
    return leyes.slice().sort((a, b) =>
        numBor(a) - numBor(b) || a.id.localeCompare(b.id, 'es'));
}

// Rellena la variable global LEYES que usa bor.html.
async function publicarLeyes() {
    try {
        const leyes = await cargarLeyes();
        window.LEYES = ordenarLeyes(leyes);
    } catch (e) {
        console.error('BOR: no se pudieron cargar las leyes', e);
        window.LEYES = [];
    }
    document.dispatchEvent(new CustomEvent('bor:leyes-listas'));
}

// ------------------------------------------------------------
// Recarga automatica: si detecta una ley nueva o modificada (comparando
// tamano + primeras lineas de cada archivo), vuelve a cargarlas todas y
// avisa con un aviso discreto.
// ------------------------------------------------------------
async function firmaLeyes() {
    try {
        const nombres = await nombresDeArchivosLeyes();
        const partes = await Promise.all(nombres.map(async nombre => {
            try {
                const t = await (await fetchSinCache(BOR_CARPETA_LEYES + encodeURIComponent(nombre))).text();
                return nombre + ':' + t.length + ':' + t.slice(0, 160);
            } catch (e) { return nombre + ':err'; }
        }));
        return partes.join('|');
    } catch (e) { return null; }
}

let ultimaFirma = null;
async function revisarLeyes() {
    const f = await firmaLeyes();
    if (!f) return;
    if (ultimaFirma === null) { ultimaFirma = f; return; }
    if (f !== ultimaFirma) {
        ultimaFirma = f;
        await publicarLeyes();
        document.dispatchEvent(new CustomEvent('bor:leyes-actualizadas'));
    }
}
function iniciarVigilanteLeyes() {
    setInterval(revisarLeyes, 30000);
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') revisarLeyes();
    });
}

publicarLeyes().then(() => {
    if (typeof document !== 'undefined' && document.addEventListener) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarVigilanteLeyes);
        else iniciarVigilanteLeyes();
    }
});
