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
function esTituloLey(t) {
    // Lineas tipo "TITULO I:", "CAPÍTULO II", "Artículo 5.", "DISPOSICIÓN...",
    // "PREÁMBULO", "LEY nº ...", "SECCIÓN..." -> se resaltan y van al índice.
    return RE_TITULO_LEY.test(String(t == null ? '' : t).replace(/^#{1,6}\s+/, '').trim());
}
function mdInline(s) {
    var t = String(s == null ? '' : s);
    // Imagen con pie: ![Pie de foto](https://.../foto.png)
    var figs = [];
    t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (_, alt, url) {
        if (!/^(https?:\/\/|\.?\/)/i.test(url)) return escapaHTML(_);
        var i = figs.length;
        figs.push('<figure class="md-fig"><img src="' + url + '" alt="' + escapaHTML(alt) +
            '" loading="lazy">' + (alt ? '<figcaption>' + escapaHTML(alt) + '</figcaption>' : '') + '</figure>');
        return '\u0000FIG' + i + '\u0000';
    });
    t = escapaHTML(t);
    t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
    t = t.replace(/\*\*([^*]+?)\*\*/g, '<strong>$1</strong>');
    t = t.replace(/__([^_]+?)__/g, '<strong>$1</strong>');
    t = t.replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
    t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, txt, url) {
        if (!/^(https?:\/\/|#|\/)/i.test(url)) return txt;
        return '<a href="' + url + '" target="_blank" rel="noopener">' + txt + '</a>';
    });
    t = t.replace(/\u0000FIG(\d+)\u0000/g, function (_, i) { return figs[+i]; });
    return t;
}
function esSeparadorMD(l) {
    return /^\s{0,3}(?:([-*_])\s*)(?:\1\s*){2,}$/.test(l);
}
function esEncabezadoMD(l) {
    return /^\s{0,3}#{1,6}\s+\S/.test(l);
}
function esListaMD(l) {
    // "- punto" o "* punto": lista. Pero "- La Constitución..." (rayado
    // tipico de las leyes antiguas) NO: solo es lista si tras el espacio no
    // empieza con mayuscula seguida de texto normal... en la practica:
    // consideramos lista si el marcador va seguido de palabra minuscula,
    // numero, o si la linea anterior era tambien de lista.
    return /^\s*[-*]\s+\S/.test(l) || /^\s*\d+[.)]\s+\S/.test(l);
}
// Lineas que son "titulos de ley" sin markdown (TITULO I:, Articulo 5., ...).
// Se resaltan y generan indice, como siempre.
var RE_TITULO_LEY = /^\s*((LEY|CONSTITUC[IÓ]N)\b|(PRE[AÁ]MBULO|EXPOSICI[ÓO]N(?:\s+DE\s+MOTIVOS)?|DISPOSICI[ÓO]N(?:ES)?( ADJUNTAS| FINALES| TRANSITORIAS| GENERALES| ADICIONALES)?\b)|(T[IÍ]TULO|CAP[IÍ]TULO|SECCI[ÓO]N)\s+[IVXLCDM0-9]+|(Art[ií]culo|ART[IÍ]CULO)\s+[0-9IVXLC]+(\.|\s|-))/;

// Reglas CSS del resaltado de textos legales (mismo estilo en pantalla y PDF).
// Se aplican por clase dentro de #textoLey, asi que tambien las leyes antiguas
// sin markdown salen resaltadas exactamente como antes.
var BOR_CSS_LEY = [
    '#textoLey p { margin: 0 0 18px; }',
    '#textoLey h2.titulo-ley { color: var(--primary); font-weight: 800; font-size: 1.3rem; margin: 40px 0 16px; border-left: 4px solid var(--accent); padding-left: 15px; scroll-margin-top: 30px; line-height: 1.35; }',
    '#textoLey h2.titulo-ley.articulo { font-size: 1.08rem; color: var(--accent); margin: 30px 0 12px; }',
    '#textoLey ul.md-lista, #textoLey ol.md-lista { margin: 0 0 18px 26px; }',
    '#textoLey li { margin-bottom: 6px; }',
    '#textoLey a { color: var(--accent); text-decoration: underline; }',
    '#textoLey code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }',
    '#textoLey figure.md-fig { margin: 26px auto; text-align: center; max-width: 640px; }',
    '#textoLey figure.md-fig img { max-width: 100%; border-radius: 8px; border: 1px solid var(--border); }',
    '#textoLey figure.md-fig figcaption { font-size: 0.82rem; color: var(--text-muted); margin-top: 8px; font-style: italic; }'
].join('\n');

// Divide el texto en bloques. REGLA DE ORO: cada linea NO vacia es su propio
// bloque (asi NUNCA se juntan lineas entre si, ni leyes antiguas ni nuevas).
// Los separadores "---" internos se detectan y se quitan.
function mdABloques(texto) {
    var lineas = String(texto || '').replace(/\r/g, '').split('\n');
    var bloques = [];
    var i = 0;
    while (i < lineas.length) {
        var l = lineas[i];
        if (!l.trim()) { i++; continue; }               // linea en blanco = corte
        if (esSeparadorMD(l)) { i++; continue; }        // "---" interno: fuera
        if (esEncabezadoMD(l)) {                        // "# ..." markdown
            bloques.push({ tipo: 'h', lineas: [l.replace(/^\s*#{1,6}\s+/, '')] });
            i++; continue;
        }
        if (esListaMD(l)) {
            // Lista = DOS o mas lineas consecutivas con marcador. Una linea
            // suelta tipo "- Texto..." es solo un rayado de la ley: parrafo.
            var j = i, items = [];
            while (j < lineas.length && esListaMD(lineas[j])) {
                items.push(lineas[j].replace(/^\s*(?:[-*+]|\d+[.)])\s+/, ''));
                j++;
            }
            var numerada = /^\s*\d+[.)]\s/.test(items[0].trim()) || /^\s*\d+[.)]/.test(lineas[i].trim());
            var cortas = items.every(function (x) { return x.length <= 120; });
            if (items.length >= 2 && (numerada || cortas)) {
                bloques.push({ tipo: 'li', lineas: items });
                i = j;
                continue;
            }
        }
        // Una linea = un parrafo (las consecutivas NO se unen).
        // Si la linea es SOLO una imagen markdown -> bloque figura aparte.
        var mImg = l.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
        if (mImg && /^(https?:\/\/|\.?\/)/i.test(mImg[2])) {
            bloques.push({ tipo: 'fig', lineas: [l] });
            i++; continue;
        }
        bloques.push({ tipo: 'p', lineas: [l], tituloLey: RE_TITULO_LEY.test(l) });
        i++;
    }
    return bloques;
}
// Devuelve [{tipo:'h'|'p'|'ul'|'ol'|'fig', html, tituloLey}] listo para el DOM.
function renderMarkdown(texto) {
    var out = [];
    mdABloques(texto).forEach(function (b) {
        if (b.tipo === 'h') {
            out.push({ tipo: 'h', lineas: b.lineas, html: mdInline(b.lineas[0]), tituloLey: RE_TITULO_LEY.test(b.lineas[0]) });
        } else if (b.tipo === 'li') {
            var ord = /^\d+[.)]/.test(b.lineas[0].trim());
            var items = b.lineas.map(function (x) { return '<li>' + mdInline(x) + '</li>'; }).join('');
            out.push({ tipo: ord ? 'ol' : 'ul', lineas: b.lineas, html: items });
        } else if (b.tipo === 'fig') {
            out.push({ tipo: 'fig', lineas: b.lineas, html: mdInline(b.lineas[0]) });
        } else {
            out.push({ tipo: 'p', lineas: b.lineas, html: mdInline(b.lineas[0]), tituloLey: !!b.tituloLey });
        }
    });
    return out;
}
// Version en texto plano del markdown (para copiar / descargar / imprimir):
// sin etiquetas ni marcas, y con los "---" eliminados.
function quitarMarkdown(texto) {
    // Quita MARCAS de markdown (**, #, [x](y)...) pero respeta el guion
    // inicial "- " cuando es un rayado de la ley (no una lista real).
    var lineas = String(texto || '').split('\n');
    var out = [];
    for (var k = 0; k < lineas.length; k++) {
        if (esSeparadorMD(lineas[k])) continue;   // "---" internos: fuera
        out.push(lineas[k]);
    }
    return out.join('\n')
        .replace(/!\[([^\]]*)\]\(([^)]*)\)/g, function (_, alt) { return alt ? '[' + alt + ']' : ''; })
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

// Nombres de archivo de la carpeta /bor/leyes/, descubiertos SIN editar nada.
// Vias, por orden:
//  1) Manifest opcional bor/leyes/_indice.txt (si alguien lo crea).
//  2) Listado del directorio (funciona en servidores con autoindex).
//  3) Sondeo inteligente: ids base + TODOS los ids que ya se conocian en la
//     ultima carga + los declarados en BOR_LEYES_IDS + variantes derivadas de
//     las tarjetas del propio BOR (window.TARJETAS_BOR). Asi, cuando subes un
//     archivo nuevo de una ley publicada en el BOR, aparece solo sin tocar
//     ninguna lista. Y si creas _indice.txt, a partir de entonces cualquier
//     archivo anadido al manifiesto se publica automaticamente.
var ultimosIdsConocidos = [];
function idsDerivadosDeTarjetas() {
    var out = [];
    try {
        var t = (typeof window !== 'undefined' && window.TARJETAS_BOR) || [];
        t.forEach(function (x) {
            var s = String((x && (x.href || x.enlace || x.url || x.archivo || x.id || x.nombre)) || '');
            var m = s.match(/([A-Za-z0-9_-]+)\.(js|txt|md)/i);
            if (m) out.push(m[1]);
            var d = s.replace(/\.(js|txt|md)$/i, '').replace(/^.*\//, '');
            if (/^[A-Za-z0-9_-]+$/.test(d)) out.push(d);
        });
    } catch (e) { /* sin tarjetas */ }
    return out;
}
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
    } catch (e) { /* sigue */ }
    // Via 2: listado del directorio (servidores con autoindex, tipo Apache)
    try {
        const resDir = await fetchSinCache(BOR_CARPETA_LEYES);
        if (resDir.ok) {
            const html = await resDir.text();
            const nombres = [...new Set([...html.matchAll(/href="([^"?#]+\.(?:js|txt|md))"/gi)]
                .map(m => decodeURIComponent(m[1]).replace(/^\.?\//, '')))].sort((a, b) => a.localeCompare(b, 'es'));
            if (nombres.length) return nombres;
        }
    } catch (e) { /* sigue al sondeo */ }
    // Via 3: sondeo (base + conocidos + tarjetas + extras manuales)
    const idsBase = ['constitucion', 'sanidad', 'carreteras', 'incendios', 'educacion', 'accesibilidad',
        'loidg', 'justicia', 'divisionterritorial', 'nedg', 'ntdg', 'ndtig', 'publicidad',
        'dispositivos-electronicos', 'lsp', 'telecomunicaciones', 'gdg2026017', 'lpdap',
        'lodepearpdrzr', 'lacrandp', 'servicioselectricos'];
    const extra = (typeof BOR_LEYES_IDS !== 'undefined' && Array.isArray(BOR_LEYES_IDS)) ? BOR_LEYES_IDS : [];
    const ids = [...new Set(idsBase.concat(ultimosIdsConocidos, idsDerivadosDeTarjetas(), extra))];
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
    const ok = leyes.filter(Boolean);
    // Memorizar ids exitosos: el sondeo los re-intenta en la proxima carga,
    // para que una ley nueva nunca dependa de editar listas.
    ultimosIdsConocidos = [...new Set(ultimosIdsConocidos.concat(ok.map(l => l.id)))];
    return ok;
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
    // 1) Intento rapido: comparar la firma de los archivos ya conocidos.
    const f = await firmaLeyes();
    if (f && ultimaFirma !== null && f !== ultimaFirma) {
        ultimaFirma = f;
        await publicarLeyes();
        document.dispatchEvent(new CustomEvent('bor:leyes-actualizadas'));
        return;
    }
    if (f && ultimaFirma === null) ultimaFirma = f;
    // 2) Comprobar si hay leyes nuevas que aun no estan en LEYES: ids sacados
    //    de las tarjetas del BOR y de BOR_LEYES_IDS (asi una ley nueva se
    //    publica sola al anadir su archivo + tarjeta, sin editar listas).
    try {
        const actuales = new Set((window.LEYES || []).map(l => l.id));
        const candidatos = [...new Set(idsDerivadosDeTarjetas()
            .concat((typeof BOR_LEYES_IDS !== 'undefined' && Array.isArray(BOR_LEYES_IDS)) ? BOR_LEYES_IDS : []))]
            .filter(id => id && !actuales.has(id));
        let algunaNueva = false;
        for (const id of candidatos) {
            try {
                const r = await fetchSinCache(BOR_CARPETA_LEYES + encodeURIComponent(id) + '.js');
                if (r.ok) { algunaNueva = true; break; }
            } catch (e) { /* nada */ }
        }
        if (algunaNueva) {
            await publicarLeyes();
            ultimaFirma = await firmaLeyes();
            document.dispatchEvent(new CustomEvent('bor:leyes-actualizadas'));
        }
    } catch (e) { /* nada */ }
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

// API publica del renderizado (la usa bor.html):
//   window.BOR_MD.render(texto)  -> [{tipo:'h'|'p'|'ul'|'ol', html, tituloLey}]
//   window.BOR_MD.plano(texto)   -> texto limpio (copiar/descargar/imprimir)
//   window.BOR_MD.inline(s)      -> HTML en linea (historial, etc.)
//   window.BOR_MD.esTitulo(t)    -> true si la linea es TITULO/Articulo/...
if (typeof window !== 'undefined') {
    window.BOR_MD = {
        render: renderMarkdown,
        plano: quitarMarkdown,
        inline: mdInline,
        escapa: escapaHTML,
        css: BOR_CSS_LEY,
        esTitulo: t => RE_TITULO_LEY.test(String(t || ''))
    };
}
