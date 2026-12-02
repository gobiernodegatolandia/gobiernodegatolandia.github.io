/* ============================================================
   BOR · Boletin Oficial del Reino de Gatolandia
   Indice dinamico de leyes.

   NO hace falta editar este archivo para publicar una ley nueva.
   Basta con crear un archivo en /bor/leyes/<id>.js con este
   formato (sin corchetes, sin comillas alrededor del texto y
   SIN depender de los "---", que ahora son opcionales):

   ------------------------------------------------------------
   `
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
   `;
   ------------------------------------------------------------

   MARKDOWN en el texto: se admiten **negrita**, *cursiva*,
   \`codigo\`, [enlaces](https://...), encabezados "# ...", listas
   "- ..." / "1. ..." y separadores "---" (estos ultimos se
   detectan dentro del texto y se QUITAN al mostrar/copiar).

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

// ------------------------------------------------------------
// MARKDOWN: las leyes admiten **negrita**, *cursiva*, `codigo`,
// [texto](url), listas con "- ", encabezados "#..######", saltos
// horizontales "---" (se quitan) y parrafos separados por linea en
// blanco. Esto convierte ese markdown a HTML seguro (todo el texto
// va escapado antes de insertar cualquier etiqueta).
// ------------------------------------------------------------
function escapaHTML(s) {
    return String(s == null ? '' : s)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function mdInline(s) {
    var t = escapaHTML(s);
    t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
    t = t.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/__([^_]+?)__/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, txt, url) {
        if (!/^(https?:\/\/|#|\/)/i.test(url)) return txt;
        return '<a href="' + url + '" target="_blank" rel="noopener">' + txt + '</a>';
    });
    return t;
}
function esSeparadorMD(l) {
    return /^\s{0,3}(?:([-*_])\s*)(?:\1\s*){2,}$/.test(l);
}
function esEncabezadoMD(l) {
    return /^\s{0,3}#{1,6}\s+\S/.test(l);
}
function esListaMD(l) {
    return /^\s*[-*+]\s+\S/.test(l) || /^\s*\d+[.)]\s+\S/.test(l);
}
// Divide el texto en bloques (encabezado / lista / parrafo), quitando
// los separadores "---" que aparezcan dentro del texto de la ley.
function mdABloques(texto) {
    var lineas = String(texto || '').replace(/\r/g, '').split('\n');
    var bloques = [], cur = [], tipo = null;
    function flush() {
        if (!cur.length) return;
        bloques.push({ tipo: tipo, lineas: cur.slice() });
        cur = []; tipo = null;
    }
    for (var i = 0; i < lineas.length; i++) {
        var l = lineas[i];
        if (!l.trim()) { flush(); continue; }
        if (esSeparadorMD(l)) { flush(); continue; }   // "---" dentro del texto: se quita
        var t = esEncabezadoMD(l) ? 'h' : (esListaMD(l) ? 'li' : 'p');
        if (tipo && tipo !== t) flush();
        tipo = t;
        cur.push(l);
    }
    flush();
    return bloques;
}
// Devuelve [{tipo:'h'|'p'|'ul'|'ol', html:'...'}] listo para innerHTML.
function renderMarkdown(texto) {
    var out = [];
    mdABloques(texto).forEach(function (b) {
        if (b.tipo === 'h') {
            var h = b.lineas.map(function (l) { return l.replace(/^\s*#{1,6}\s+/, ''); }).join(' ');
            out.push({ tipo: 'h', html: mdInline(h) });
        } else if (b.tipo === 'li') {
            var ord = /^\s*\d+[.)]\s+/.test(b.lineas[0]);
            var items = b.lineas.map(function (l) {
                return '<li>' + mdInline(l.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '')) + '</li>';
            }).join('');
            out.push({ tipo: ord ? 'ol' : 'ul', html: items });
        } else {
            out.push({ tipo: 'p', html: mdInline(b.lineas.join(' ').trim()) });
        }
    });
    return out;
}
// Version en texto plano del markdown (para copiar / descargar / imprimir):
// sin etiquetas ni marcas, y con los "---" eliminados.
function quitarMarkdown(texto) {
    return String(texto || '')
        .split('\n')
        .filter(function (l) { return !esSeparadorMD(l); })
        .join('\n')
        .replace(/\*\*([^*]+?)\*\*/g, '$1')
        .replace(/__([^_]+?)__/g, '$1')
        .replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1$2')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\[([^\]]+)\]\(([^)]*)\)/g, '$1')
        .replace(/^\s{0,3}#{1,6}\s+/gm, '')
        .replace(/[ \t]+$/gm, '');
}

// Parser minimo del formato "ficha" (claves simples + bloque de texto).
// YA NO depende de los "---": la ficha empieza en la primera clave
// (id:, titulo:, texto:...) al margen izquierdo y termina al acabar el
// archivo. Los "---" que haya DENTRO del texto de la ley no rompen nada:
// se conservan en bruto y se quitan al renderizar/copiar/descargar.
function parseLeyFile(raw, nombreArchivo) {
    // El archivo puede venir envuelto en una plantilla `...` (para que
    // tambien sea un .js valido) -> se extrae su contenido primero.
    var unido = String(raw || '').replace(/^/, '').trim();
    var mEnv = unido.match(/^([`'"])([\s\S]*?)\1\s*;?\s*$/);
    var contenido = mEnv ? mEnv[2] : unido;
    return parseContenido(contenido, nombreArchivo);
}

function parseContenido(contenido, nombreArchivo) {
    var lineas = String(contenido || '').replace(/^/, '').replace(/\r/g, '').split('\n');
    var reClave = /^([A-Za-zÁÉÍÓÚÑáéíóúñ_][A-Za-z0-9ÁÉÍÓÚÑáéíóúñ_-]*)\s*:(.*)$/;

    // Ignorar preambulo/comentarios hasta la primera clave de ficha.
    var inicio = -1;
    for (var k = 0; k < lineas.length; k++) {
        if (reClave.test(lineas[k])) { inicio = k; break; }
    }
    if (inicio > 0) lineas = lineas.slice(inicio);

    var ley = { id: '', titulo: '', meta: '', estado: 'Vigente', historial: [], texto: '' };
    var limpiar = function (s) { return String(s || '').trim().replace(/^["'](.*)["']$/, '$1'); };

    for (var i = 0; i < lineas.length; i++) {
        var m = lineas[i].match(reClave);
        if (!m) continue;
        var clave = m[1].toLowerCase();
        var valor = (m[2] || '').trim();

        if (clave === 'texto') {
            // Bloque literal: "texto: |-" (o "texto:") seguido de lineas.
            var cuerpo = [];
            while (i + 1 < lineas.length) {
                var sig = lineas[i + 1];
                if (reClave.test(sig)) break;          // otra clave al margen izquierdo
                cuerpo.push(sig.startsWith('  ') ? sig.slice(2) : sig);
                i++;
            }
            // Los "---" internos NO se tocan aqui: se quitan al renderizar.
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

// ------------------------------------------------------------
// API publica del renderizado markdown (la usa bor.html):
//   window.BOR_MD.render(texto)      -> [{tipo:'h'|'p'|'ul'|'ol', html}]
//   window.BOR_MD.plano(texto)       -> texto limpio (copiar/descargar/imprimir)
//   window.BOR_MD.inline(s)          -> HTML en linea (historial, etc.)
// ------------------------------------------------------------
if (typeof window !== 'undefined') {
    window.BOR_MD = {
        render: renderMarkdown,
        plano: quitarMarkdown,
        inline: mdInline,
        escapa: escapaHTML
    };
}
