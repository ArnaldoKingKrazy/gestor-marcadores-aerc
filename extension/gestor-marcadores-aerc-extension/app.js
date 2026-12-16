// ==================== CONFIGURACIÓN Y ESTADO GLOBAL ====================
const COLOR_PRESETS = [
    { hex: '#ffffff', name: 'Por defecto' },
    { hex: '#e7f1ff', name: 'Azul suave' },
    { hex: '#e6f4ea', name: 'Verde menta' },
    { hex: '#fef7e0', name: 'Amarillo crema' },
    { hex: '#fce8e6', name: 'Coral suave' },
    { hex: '#f3e8fd', name: 'Lavanda' },
    { hex: '#2b3035', name: 'Carbón' },
    { hex: '#1e3a5f', name: 'Azul noche' }
];

const carpetasColapsadasIniciales = (() => {
    try {
        const valor = JSON.parse(localStorage.getItem('carpetasColapsadas') || '[]');
        return Array.isArray(valor) ? valor.map(String) : [];
    } catch {
        return [];
    }
})();

const MODOS_VISTA_VALIDOS = ['grid', 'list', 'compact'];
const ORDENES_VALIDOS = ['custom', 'alpha', 'recent', 'visits'];
const vistaPredeterminadaGuardada = localStorage.getItem('vistaPredeterminada');
const modoVistaGuardado = localStorage.getItem('modoVista');
const ordenGuardado = localStorage.getItem('ordenActual');

const AppState = {
    carpetaActual: null, // null = Todos, 'favoritos' = Favoritos, o id de carpeta
    vistaPredeterminada: vistaPredeterminadaGuardada === 'favoritos' ? 'favoritos' : 'todos', // 'todos' | 'favoritos'
    modoVista: MODOS_VISTA_VALIDOS.includes(modoVistaGuardado) ? modoVistaGuardado : 'grid', // 'grid' | 'list' | 'compact'
    ordenActual: ORDENES_VALIDOS.includes(ordenGuardado) ? ordenGuardado : 'custom', // 'custom' | 'alpha' | 'recent' | 'visits'
    carpetasColapsadas: new Set(carpetasColapsadasIniciales),
    darkMode: false,
    terminoBusqueda: '',
    draggedId: null
};

const FALLBACK_FAVICON = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"%3E%3Cpath fill="%23666" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/%3E%3C/svg%3E';

// ==================== UTILS ====================
const Utils = {
    generarId: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 9),
    // Iconos generados localmente (sin peticiones de red) para marcadores sin favicon en caché.
    avatarLocal: (url) => {
        let host = '';
        try {
            host = new URL(url).hostname.replace(/^www\./i, '');
        } catch {
            host = '';
        }
        const letra = (host.match(/[a-z0-9\u00c0-\u024f]/i) || ['?'])[0].toUpperCase();
        let hash = 0;
        const semilla = host || String(url || '');
        for (let i = 0; i < semilla.length; i++) {
            hash = ((hash << 5) - hash + semilla.charCodeAt(i)) | 0;
        }
        const hue = Math.abs(hash) % 360;
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="hsl(${hue},58%,46%)"/><text x="32" y="45" font-family="Arial,Helvetica,sans-serif" font-size="34" font-weight="700" fill="#ffffff" text-anchor="middle">${letra}</text></svg>`;
        return 'data:image/svg+xml,' + encodeURIComponent(svg);
    },
    obtenerFavicon: (url) => {
        try {
            const parsed = new URL(url);
            if (!parsed.hostname) return Utils.avatarLocal(url);
            // En la extensión usamos la caché local de favicons del navegador (_favicon).
            // No se envían dominios a ningún servicio externo.
            if (typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.getURL === 'function') {
                const faviconUrl = new URL(chrome.runtime.getURL('/_favicon/'));
                faviconUrl.searchParams.set('pageUrl', parsed.href);
                faviconUrl.searchParams.set('size', '64');
                return faviconUrl.toString();
            }
            return Utils.avatarLocal(url);
        } catch {
            return FALLBACK_FAVICON;
        }
    },
    validarUrl: (url) => {
        let u = (url || '').trim();
        if (!u) return { valida: false, url };
        if (/^(javascript|data|vbscript|file):/i.test(u)) {
            return { valida: false, url };
        }
        if (!/^https?:\/\//i.test(u)) {
            u = 'https://' + u;
        }
        try {
            const parsed = new URL(u);
            const isValidProtocol = parsed.protocol === 'http:' || parsed.protocol === 'https:';
            const host = parsed.hostname;
            const isValidHost = host === 'localhost' || host.includes('.');
            if (!isValidProtocol || !isValidHost) return { valida: false, url };
            return { valida: true, url: parsed.href };
        } catch {
            return { valida: false, url };
        }
    },
    normalizarUrlComparacion: (url) => {
        try {
            const u = new URL(url.trim().toLowerCase());
            return (u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') + u.search);
        } catch {
            return (url || '').trim().toLowerCase();
        }
    },
    sanitizarColor: (color) => {
        return /^#[0-9A-Fa-f]{6}$/.test(color || '') ? color : '#ffffff';
    },
    normalizarCarpeta: (c) => ({
        ...(c && typeof c === 'object' ? c : {}),
        id: c && c.id != null ? String(c.id) : Utils.generarId(),
        nombre: c && c.nombre != null ? String(c.nombre) : 'Carpeta',
        parentId: c && c.parentId ? String(c.parentId) : null,
        created: c && c.created ? String(c.created) : new Date().toISOString()
    }),
    normalizarMarcador: (m) => {
        const datos = (m && typeof m === 'object') ? m : {};
        const urlOriginal = datos.url != null ? String(datos.url) : '';
        const urlValidada = Utils.validarUrl(urlOriginal);
        return {
            ...datos,
            id: datos.id != null ? String(datos.id) : Utils.generarId(),
            title: datos.title != null ? String(datos.title) : '',
            url: urlValidada.valida ? urlValidada.url : urlOriginal,
            description: datos.description != null ? String(datos.description) : null,
            carpeta: datos.carpeta ? String(datos.carpeta) : null,
            color: Utils.sanitizarColor(datos.color),
            favorite: Boolean(datos.favorite),
            tags: Array.isArray(datos.tags) ? [...new Set(datos.tags.map(t => String(t).trim()).filter(Boolean))] : [],
            visits: Number.isFinite(Number(datos.visits)) ? Number(datos.visits) : 0,
            lastVisited: datos.lastVisited ? String(datos.lastVisited) : null,
            created: datos.created ? String(datos.created) : new Date().toISOString()
        };
    },
    obtenerColorTextoContraste: (hexColor) => {
        const clean = Utils.sanitizarColor(hexColor).slice(1);
        const r = parseInt(clean.substring(0, 2), 16);
        const g = parseInt(clean.substring(2, 4), 16);
        const b = parseInt(clean.substring(4, 6), 16);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance > 0.6 ? '#212529' : '#f8f9fa';
    },
    formatearFechaCorta: (iso) => {
        if (!iso) return '';
        try {
            return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
        } catch {
            return '';
        }
    },
    copiarAlPortapapeles: (texto) => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(texto)
                .then(() => Utils.mostrarAlerta('success', 'Enlace copiado'))
                .catch(() => Utils.mostrarAlerta('error', 'No se pudo copiar'));
        } else {
            const ta = document.createElement('textarea');
            ta.value = texto;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
            Utils.mostrarAlerta('success', 'Enlace copiado');
        }
    },
    mostrarAlerta: (tipo, mensaje) => {
        const dark = document.documentElement.hasAttribute('data-theme');
        Swal.fire({
            icon: tipo,
            title: mensaje,
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 2000,
            background: dark ? '#2c3034' : '#ffffff',
            color: dark ? '#ffffff' : '#212529'
        });
    },
    confirmarAccion: (mensaje, callback, textoBoton = 'Eliminar') => {
        const dark = document.documentElement.hasAttribute('data-theme');
        Swal.fire({
            title: '¿Estás seguro?',
            text: mensaje,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: textoBoton,
            cancelButtonText: 'Cancelar',
            background: dark ? '#2c3034' : '#ffffff',
            color: dark ? '#ffffff' : '#212529'
        }).then(r => { if (r.isConfirmed) callback(); });
    },
    escapeHTML: (text) => {
        const div = document.createElement('div');
        div.textContent = text == null ? '' : String(text);
        return div.innerHTML;
    },
    // Seguro para nodos de texto y para valores de atributos entre comillas dobles.
    escapeAttr: (text) => String(text == null ? '' : text)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
};

// Iconos: los favicons se leen de la caché local del navegador (_favicon).
// Si un sitio no tiene icono en caché, Chrome devuelve un globo genérico;
// lo detectamos y mostramos un avatar con la inicial del dominio.
const FaviconManager = {
    _referencia: null,
    _cache: new Map(),
    firmaImagen: (img) => {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = 16;
            canvas.height = 16;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, 16, 16);
            const datos = ctx.getImageData(0, 0, 16, 16).data;
            let firma = '';
            for (let i = 0; i < datos.length; i += 4) {
                firma += `${datos[i]},${datos[i + 1]},${datos[i + 2]},${datos[i + 3]};`;
            }
            return firma;
        } catch {
            return null;
        }
    },
    obtenerReferencia: () => {
        if (FaviconManager._referencia) return FaviconManager._referencia;
        FaviconManager._referencia = new Promise((resolve) => {
            if (!(typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.getURL === 'function')) {
                resolve(null);
                return;
            }
            const url = new URL(chrome.runtime.getURL('/_favicon/'));
            url.searchParams.set('pageUrl', 'https://dominio-sin-favicon.invalid/');
            url.searchParams.set('size', '64');
            const img = document.createElement('img');
            img.alt = '';
            img.style.cssText = 'position:absolute;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;';
            img.onload = () => {
                const firma = FaviconManager.firmaImagen(img);
                img.remove();
                resolve(firma);
            };
            img.onerror = () => {
                img.remove();
                resolve(null);
            };
            img.src = url.toString();
            document.body.appendChild(img);
        });
        return FaviconManager._referencia;
    },
    esIconoGenerico: (img) => FaviconManager.obtenerReferencia().then((referencia) => {
        if (!referencia) return false;
        const firma = FaviconManager.firmaImagen(img);
        return firma !== null && firma === referencia;
    })
};

// ==================== DATA MANAGER ====================
const DataManager = {
    STORAGE_KEY: 'gestorMarcadores',
    carpetas: [],
    marcadores: [],
    ordenGlobal: [],
    ordenPorCarpeta: {},
    historial: [],
    historialIndex: -1,
    maxHistorial: 50,

    cargarDatos: () => {
        const guardado = localStorage.getItem(DataManager.STORAGE_KEY);
        if (guardado) {
            try {
                const datos = JSON.parse(guardado);
                if (!datos || typeof datos !== 'object') throw new Error('Formato de datos no válido');
                DataManager.carpetas = (Array.isArray(datos.carpetas) ? datos.carpetas : []).map(Utils.normalizarCarpeta);
                DataManager.marcadores = (Array.isArray(datos.marcadores) ? datos.marcadores : []).map(Utils.normalizarMarcador);
                DataManager.ordenGlobal = Array.isArray(datos.ordenGlobal)
                    ? datos.ordenGlobal
                    : DataManager.marcadores.map(m => m.id);
                DataManager.ordenPorCarpeta = (datos.ordenPorCarpeta && typeof datos.ordenPorCarpeta === 'object')
                    ? datos.ordenPorCarpeta
                    : {};
                DataManager.guardarEstadoHistorial();
                return true;
            } catch (e) {
                console.error('Error leyendo localStorage:', e);
                Utils.mostrarAlerta('error', 'Error al leer datos guardados');
            }
        }
        DataManager.carpetas = [
            { id: Utils.generarId(), nombre: "Trabajo", parentId: null, created: new Date().toISOString() },
            { id: Utils.generarId(), nombre: "Personal", parentId: null, created: new Date().toISOString() }
        ];
        DataManager.marcadores = [
            { id: Utils.generarId(), title: "Google", url: "https://www.google.com", description: "Motor de búsqueda", carpeta: null, color: "#ffffff", favorite: true, tags: ["busqueda"], visits: 0, lastVisited: null, created: new Date().toISOString() },
            { id: Utils.generarId(), title: "GitHub", url: "https://github.com", description: "Repositorios de código", carpeta: null, color: "#f0f6fc", favorite: false, tags: ["desarrollo"], visits: 0, lastVisited: null, created: new Date().toISOString() }
        ];
        DataManager.ordenGlobal = DataManager.marcadores.map(m => m.id);
        DataManager.ordenPorCarpeta = {};
        DataManager.guardarDatos();
        return true;
    },

    guardarDatos: (registrarEnHistorial = true) => {
        const datos = {
            carpetas: DataManager.carpetas,
            marcadores: DataManager.marcadores,
            ordenGlobal: DataManager.ordenGlobal,
            ordenPorCarpeta: DataManager.ordenPorCarpeta
        };
        try {
            localStorage.setItem(DataManager.STORAGE_KEY, JSON.stringify(datos));
        } catch (e) {
            console.error('Error guardando en localStorage:', e);
            Utils.mostrarAlerta('error', 'No se pudo guardar en el almacenamiento local');
            return false;
        }
        if (registrarEnHistorial) {
            DataManager.guardarEstadoHistorial();
        }
        return true;
    },

    guardarEstadoHistorial: () => {
        if (DataManager.historialIndex < DataManager.historial.length - 1) {
            DataManager.historial = DataManager.historial.slice(0, DataManager.historialIndex + 1);
        }
        const estado = {
            carpetas: JSON.parse(JSON.stringify(DataManager.carpetas)),
            marcadores: JSON.parse(JSON.stringify(DataManager.marcadores)),
            ordenGlobal: [...DataManager.ordenGlobal],
            ordenPorCarpeta: JSON.parse(JSON.stringify(DataManager.ordenPorCarpeta))
        };
        DataManager.historial.push(estado);
        if (DataManager.historial.length > DataManager.maxHistorial) {
            DataManager.historial.shift();
        }
        DataManager.historialIndex = DataManager.historial.length - 1;
        actualizarBotonesHistorial();
    },

    restaurarEstadoDesdeHistorial: (estado) => {
        DataManager.carpetas = JSON.parse(JSON.stringify(estado.carpetas));
        DataManager.marcadores = JSON.parse(JSON.stringify(estado.marcadores));
        DataManager.ordenGlobal = [...estado.ordenGlobal];
        DataManager.ordenPorCarpeta = JSON.parse(JSON.stringify(estado.ordenPorCarpeta));
        DataManager.guardarDatos(false);
        if (AppState.carpetaActual && AppState.carpetaActual !== 'favoritos' &&
            !DataManager.carpetas.some(c => c.id === AppState.carpetaActual)) {
            AppState.carpetaActual = AppState.vistaPredeterminada === 'favoritos' ? 'favoritos' : null;
        }
        actualizarListaCarpetas();
        mostrarMarcadores();
        actualizarBotonesHistorial();
    },

    deshacer: () => {
        if (DataManager.historialIndex > 0) {
            DataManager.historialIndex--;
            DataManager.restaurarEstadoDesdeHistorial(DataManager.historial[DataManager.historialIndex]);
            Utils.mostrarAlerta('success', 'Deshecho');
        }
    },

    rehacer: () => {
        if (DataManager.historialIndex < DataManager.historial.length - 1) {
            DataManager.historialIndex++;
            DataManager.restaurarEstadoDesdeHistorial(DataManager.historial[DataManager.historialIndex]);
            Utils.mostrarAlerta('success', 'Rehecho');
        }
    },

    registrarVisita: (id) => {
        const m = DataManager.marcadores.find(x => x.id === id);
        if (m) {
            m.visits = (m.visits || 0) + 1;
            m.lastVisited = new Date().toISOString();
            DataManager.guardarDatos(false);
        }
    },

    agregarMarcador: (m) => {
        DataManager.marcadores.push(m);
        DataManager.ordenGlobal.push(m.id);
        if (m.carpeta) {
            if (!Array.isArray(DataManager.ordenPorCarpeta[m.carpeta])) {
                DataManager.ordenPorCarpeta[m.carpeta] = [];
            }
            DataManager.ordenPorCarpeta[m.carpeta].push(m.id);
        }
        DataManager.guardarDatos();
    },

    actualizarMarcador: (id, nuevos) => {
        const idx = DataManager.marcadores.findIndex(m => m.id === id);
        if (idx === -1) return false;
        const carpetaAnterior = DataManager.marcadores[idx].carpeta;
        DataManager.marcadores[idx] = { ...DataManager.marcadores[idx], ...nuevos, updated: new Date().toISOString() };
        const carpetaNueva = DataManager.marcadores[idx].carpeta;

        if (carpetaAnterior !== carpetaNueva) {
            if (carpetaAnterior && Array.isArray(DataManager.ordenPorCarpeta[carpetaAnterior])) {
                DataManager.ordenPorCarpeta[carpetaAnterior] = DataManager.ordenPorCarpeta[carpetaAnterior].filter(x => x !== id);
            }
            if (carpetaNueva) {
                if (!Array.isArray(DataManager.ordenPorCarpeta[carpetaNueva])) {
                    DataManager.ordenPorCarpeta[carpetaNueva] = [];
                }
                if (!DataManager.ordenPorCarpeta[carpetaNueva].includes(id)) {
                    DataManager.ordenPorCarpeta[carpetaNueva].push(id);
                }
            }
        }
        DataManager.guardarDatos();
        return true;
    },

    eliminarMarcador: (id) => {
        DataManager.marcadores = DataManager.marcadores.filter(m => m.id !== id);
        DataManager.ordenGlobal = DataManager.ordenGlobal.filter(x => x !== id);
        for (const cid in DataManager.ordenPorCarpeta) {
            DataManager.ordenPorCarpeta[cid] = DataManager.ordenPorCarpeta[cid].filter(x => x !== id);
        }
        DataManager.guardarDatos();
    },

    toggleFavorito: (id) => {
        const m = DataManager.marcadores.find(m => m.id === id);
        if (m) {
            m.favorite = !m.favorite;
            DataManager.guardarDatos();
            return m.favorite;
        }
        return false;
    },

    obtenerDescendientesCarpeta: (folderId) => {
        const ids = new Set([folderId]);
        let agregado = true;
        while (agregado) {
            agregado = false;
            DataManager.carpetas.forEach(c => {
                if (c.parentId && ids.has(c.parentId) && !ids.has(c.id)) {
                    ids.add(c.id);
                    agregado = true;
                }
            });
        }
        return ids;
    },

    agregarCarpeta: (nombre, parentId = null) => {
        const nueva = { id: Utils.generarId(), nombre, parentId: parentId || null, created: new Date().toISOString() };
        DataManager.carpetas.push(nueva);
        DataManager.ordenPorCarpeta[nueva.id] = [];
        DataManager.guardarDatos();
        return nueva;
    },

    actualizarCarpeta: (id, nombre, parentId = null) => {
        const c = DataManager.carpetas.find(c => c.id === id);
        if (c) {
            const invalidParents = DataManager.obtenerDescendientesCarpeta(id);
            c.nombre = nombre;
            c.parentId = (parentId && !invalidParents.has(parentId)) ? parentId : null;
            DataManager.guardarDatos();
            return true;
        }
        return false;
    },

    eliminarCarpeta: (id) => {
        const carpetaEliminada = DataManager.carpetas.find(c => c.id === id);
        const nuevoPadre = carpetaEliminada ? (carpetaEliminada.parentId || null) : null;
        DataManager.carpetas.forEach(c => {
            if (c.parentId === id) c.parentId = nuevoPadre;
        });
        DataManager.carpetas = DataManager.carpetas.filter(c => c.id !== id);
        DataManager.marcadores.forEach(m => { if (m.carpeta === id) m.carpeta = nuevoPadre; });
        delete DataManager.ordenPorCarpeta[id];
        DataManager.guardarDatos();
    },

    ordenarMarcadoresPorIds: (filtrados, ids) => {
        const map = Object.fromEntries(filtrados.map(m => [m.id, m]));
        const usados = new Set();
        const res = [];
        ids.forEach(id => {
            if (map[id] && !usados.has(id)) {
                res.push(map[id]);
                usados.add(id);
            }
        });
        filtrados.forEach(m => {
            if (!usados.has(m.id)) {
                res.push(m);
                usados.add(m.id);
            }
        });
        return res;
    },

    actualizarOrden: (idDragged, idTarget, idsVisiblesActuales) => {
        let baseIds;
        if (AppState.carpetaActual && AppState.carpetaActual !== 'favoritos') {
            baseIds = [...(DataManager.ordenPorCarpeta[AppState.carpetaActual] || [])];
        } else {
            baseIds = [...DataManager.ordenGlobal];
        }

        idsVisiblesActuales.forEach(id => {
            if (!baseIds.includes(id)) baseIds.push(id);
        });

        const fromIndex = baseIds.indexOf(idDragged);
        const toIndex = baseIds.indexOf(idTarget);
        if (fromIndex === -1 || toIndex === -1 || fromIndex === toIndex) return;

        const [moved] = baseIds.splice(fromIndex, 1);
        const newTargetIndex = baseIds.indexOf(idTarget);
        baseIds.splice(fromIndex < toIndex ? newTargetIndex + 1 : newTargetIndex, 0, moved);

        if (AppState.carpetaActual && AppState.carpetaActual !== 'favoritos') {
            DataManager.ordenPorCarpeta[AppState.carpetaActual] = baseIds;
        } else {
            DataManager.ordenGlobal = baseIds;
        }
        DataManager.guardarDatos();
    }
};

// ==================== RENDER ====================
function obtenerMarcadoresFiltrados() {
    let filtrados = [...DataManager.marcadores];

    if (AppState.carpetaActual === 'favoritos') {
        filtrados = filtrados.filter(m => m.favorite === true);
    } else if (AppState.carpetaActual) {
        const idsCarpetas = DataManager.obtenerDescendientesCarpeta(AppState.carpetaActual);
        filtrados = filtrados.filter(m => m.carpeta && idsCarpetas.has(m.carpeta));
    }

    if (AppState.terminoBusqueda) {
        const q = AppState.terminoBusqueda.toLowerCase();
        filtrados = filtrados.filter(m =>
            (m.title && m.title.toLowerCase().includes(q)) ||
            (m.url && m.url.toLowerCase().includes(q)) ||
            (m.description && m.description.toLowerCase().includes(q)) ||
            (m.tags && m.tags.some(t => t.toLowerCase().includes(q)))
        );
    }

    if (AppState.ordenActual === 'alpha') {
        filtrados.sort((a, b) => (a.title || '').localeCompare(b.title || ''));
    } else if (AppState.ordenActual === 'recent') {
        filtrados.sort((a, b) => new Date(b.created || 0) - new Date(a.created || 0));
    } else if (AppState.ordenActual === 'visits') {
        filtrados.sort((a, b) => (b.visits || 0) - (a.visits || 0));
    } else {
        let idsOrden;
        if (AppState.carpetaActual && AppState.carpetaActual !== 'favoritos') {
            idsOrden = DataManager.ordenPorCarpeta[AppState.carpetaActual] || filtrados.map(m => m.id);
        } else {
            idsOrden = DataManager.ordenGlobal;
        }
        filtrados = DataManager.ordenarMarcadoresPorIds(filtrados, idsOrden);
    }

    return filtrados;
}

function mostrarMarcadores() {
    const container = $('#bookmarks-container');
    container.removeClass('view-grid view-list view-compact').addClass(`view-${AppState.modoVista}`);
    container.empty();

    const filtrados = obtenerMarcadoresFiltrados();

    let titulo = '';
    if (AppState.carpetaActual === 'favoritos') titulo = '⭐ Marcadores Favoritos';
    else if (AppState.carpetaActual) {
        const c = DataManager.carpetas.find(x => x.id === AppState.carpetaActual);
        titulo = `📁 ${c ? c.nombre : 'Carpeta'}`;
    } else {
        titulo = '📚 Todos los marcadores';
    }
    if (AppState.terminoBusqueda) titulo += ` (buscando: "${AppState.terminoBusqueda}")`;
    $('#titulo-carpeta').text(titulo);

    const $topFilter = $('#search-folder-filter');
    if ($topFilter.length) $topFilter.val(AppState.carpetaActual || '');

    actualizarEstadisticas();

    if (filtrados.length === 0) {
        container.html(`<div class="no-bookmarks"><p class="text-center py-4 w-100 text-muted">${AppState.terminoBusqueda ? 'No hay coincidencias' : 'No hay marcadores en esta vista'}</p></div>`);
        return;
    }

    const folderMap = Object.fromEntries(DataManager.carpetas.map(c => [c.id, c.nombre]));
    const isDraggable = AppState.ordenActual === 'custom' && !AppState.terminoBusqueda;

    filtrados.forEach(b => {
        const colorValido = Utils.sanitizarColor(b.color);
        const tieneColorCustom = colorValido.toLowerCase() !== '#ffffff';
        const colorFondo = tieneColorCustom ? colorValido : 'var(--card-bg)';
        const colorTexto = tieneColorCustom ? Utils.obtenerColorTextoContraste(colorValido) : 'var(--text-color)';
        const safeId = Utils.escapeAttr(b.id);
        const safeUrl = Utils.escapeAttr(b.url);
        const safeTitle = Utils.escapeAttr(b.title);
        const faviconSrc = Utils.escapeAttr(Utils.obtenerFavicon(b.url));
        const faviconFallback = Utils.escapeAttr(Utils.avatarLocal(b.url));
        const folderLabel = b.carpeta && folderMap[b.carpeta] ? `📁 ${Utils.escapeHTML(folderMap[b.carpeta])}` : '';
        const visitsLabel = (b.visits || 0) > 0 ? `<span title="Visitas"><i class="bi bi-eye"></i> ${Utils.escapeAttr(b.visits)}</span>` : '';

        const card = $(`
            <div class="card-bookmark" draggable="true" data-id="${safeId}">
                <div class="card position-relative" style="background-color: ${colorFondo}; color: ${colorTexto};">
                    <div class="favorite-badge" style="display: ${b.favorite ? 'flex' : 'none'}"><i class="bi bi-star-fill"></i></div>
                    <div class="bookmark-content">
                        <img src="${faviconSrc}" data-fallback="${faviconFallback}" alt="Favicon" class="bookmark-favicon rounded">
                        <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="bookmark-title bookmark-link" data-id="${safeId}" style="color: ${colorTexto};" title="${safeTitle}&#10;${safeUrl}">${safeTitle}</a>
                        <span class="list-url-preview" style="color: ${colorTexto};">${safeUrl}</span>
                        <div class="bookmark-actions dropdown">
                            <button class="btn-quick-copy" type="button" data-url="${safeUrl}" title="Copiar URL"><i class="bi bi-clipboard"></i></button>
                            <button class="btn-dropdown-toggle" type="button" data-bs-toggle="dropdown" data-bs-boundary="viewport" aria-expanded="false"><i class="bi bi-three-dots-vertical"></i></button>
                            <ul class="dropdown-menu dropdown-menu-end">
                                <li><a class="dropdown-item btn-favorite-bookmark" href="#" data-id="${safeId}"><i class="bi ${b.favorite ? 'bi-star-fill text-warning' : 'bi-star'}"></i> ${b.favorite ? 'Quitar de favoritos' : 'Añadir a favoritos'}</a></li>
                                <li><a class="dropdown-item btn-copy-bookmark" href="#" data-url="${safeUrl}"><i class="bi bi-clipboard"></i> Copiar enlace</a></li>
                                <li><a class="dropdown-item btn-info-bookmark" href="#" data-id="${safeId}"><i class="bi bi-info-circle"></i> Ver descripción</a></li>
                                <li><hr class="dropdown-divider"></li>
                                <li><a class="dropdown-item btn-editar-bookmark" href="#" data-id="${safeId}"><i class="bi bi-pencil"></i> Editar</a></li>
                                <li><a class="dropdown-item btn-eliminar-bookmark text-danger" href="#" data-id="${safeId}"><i class="bi bi-trash"></i> Eliminar</a></li>
                            </ul>
                        </div>
                    </div>
                    <div class="tag-container">${b.tags && b.tags.length ? b.tags.map(t => `<span class="tag" data-tag="${Utils.escapeAttr(t)}">${Utils.escapeHTML(t)}</span>`).join('') : ''}</div>
                    ${(folderLabel || visitsLabel) ? `<div class="bookmark-meta" style="color: ${colorTexto};"><span>${folderLabel}</span><span>${visitsLabel}</span></div>` : ''}
                </div>
            </div>
        `);

        card.find('.bookmark-favicon').on('error', function() {
            const fallback = this.dataset.fallback || FALLBACK_FAVICON;
            if (this.getAttribute('src') !== fallback) {
                this.src = fallback;
            }
        }).on('load', function() {
            if (!this.src.startsWith('chrome-extension://') || !this.dataset.fallback) return;
            const img = this;
            FaviconManager.esIconoGenerico(img).then((generico) => {
                if (generico && img.dataset.fallback) {
                    img.src = img.dataset.fallback;
                }
            });
        });

        if (!isDraggable) {
            card.attr('title', 'Arrastra hacia una carpeta de la barra lateral para mover');
        }
        container.append(card);
    });
}

function renderizarArbolCarpetas(parentId, contenedorUl, nivel = 0) {
    const hijas = [...DataManager.carpetas]
        .filter(c => (c.parentId || null) === parentId)
        .sort((a, b) => a.nombre.localeCompare(b.nombre));

    hijas.forEach(c => {
        const subcarpetas = DataManager.carpetas.filter(sub => sub.parentId === c.id);
        const tieneHijas = subcarpetas.length > 0;
        const colapsada = AppState.carpetasColapsadas.has(c.id);
        const idsIncluidos = DataManager.obtenerDescendientesCarpeta(c.id);
        const count = DataManager.marcadores.filter(m => m.carpeta && idsIncluidos.has(m.carpeta)).length;
        const safeId = Utils.escapeAttr(c.id);
        const safeNombre = Utils.escapeAttr(c.nombre);

        const li = $(`
            <li class="list-group-item folder-drop-target ${AppState.carpetaActual === c.id ? 'active' : ''}" data-folder-id="${safeId}">
                <div class="d-flex justify-content-between align-items-center">
                    <div class="text-truncate me-1 d-flex align-items-center">
                        ${tieneHijas
                            ? `<button type="button" class="folder-toggle-btn" data-id="${safeId}" title="${colapsada ? 'Expandir' : 'Contraer'}"><i class="bi ${colapsada ? 'bi-caret-right-fill' : 'bi-caret-down-fill'}"></i></button>`
                            : '<span style="width:16px;display:inline-block;"></span>'}
                        <i class="bi ${tieneHijas && !colapsada ? 'bi-folder2-open' : 'bi-folder'} me-1"></i>
                        <span class="text-truncate">${safeNombre}</span>
                        <span class="badge bg-info ms-1">${count}</span>
                    </div>
                    <div class="dropdown">
                        <button class="btn btn-sm btn-link text-reset dropdown-toggle p-0 folder-menu-btn" type="button" data-bs-toggle="dropdown"><i class="bi bi-three-dots-vertical"></i></button>
                        <ul class="dropdown-menu dropdown-menu-end">
                            <li><a class="dropdown-item btn-open-all-folder" href="#" data-id="${safeId}"><i class="bi bi-box-arrow-up-right"></i> Abrir todos en pestañas</a></li>
                            <li><a class="dropdown-item btn-nueva-subcarpeta" href="#" data-id="${safeId}"><i class="bi bi-folder-plus"></i> Nueva subcarpeta</a></li>
                            <li><hr class="dropdown-divider"></li>
                            <li><a class="dropdown-item btn-editar-carpeta" href="#" data-id="${safeId}"><i class="bi bi-pencil"></i> Editar</a></li>
                            <li><a class="dropdown-item btn-eliminar-carpeta text-danger" href="#" data-id="${safeId}"><i class="bi bi-trash"></i> Eliminar</a></li>
                        </ul>
                    </div>
                </div>
            </li>
        `);

        li.find('.folder-menu-btn').on('click', (e) => {
            e.stopPropagation();
        });

        li.on('click', (e) => {
            if (!$(e.target).closest('.dropdown-toggle, .dropdown-menu, .folder-toggle-btn').length) {
                AppState.carpetaActual = c.id;
                actualizarListaCarpetas();
                mostrarMarcadores();
            }
        });

        li.find('.folder-toggle-btn').on('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (AppState.carpetasColapsadas.has(c.id)) AppState.carpetasColapsadas.delete(c.id);
            else AppState.carpetasColapsadas.add(c.id);
            localStorage.setItem('carpetasColapsadas', JSON.stringify([...AppState.carpetasColapsadas]));
            actualizarListaCarpetas();
        });

        li.find('.btn-open-all-folder').on('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            abrirTodosDeCarpeta(c.id, c.nombre);
        });

        li.find('.btn-nueva-subcarpeta').on('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            abrirModalNuevaCarpeta(c.id);
        });

        li.find('.btn-editar-carpeta').on('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            mostrarModalEditarCarpeta(c.id);
        });

        li.find('.btn-eliminar-carpeta').on('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            Utils.confirmarAccion('¿Eliminar esta carpeta? Sus marcadores y subcarpetas subirán un nivel.', () => {
                DataManager.eliminarCarpeta(c.id);
                if (AppState.carpetaActual === c.id) {
                    AppState.carpetaActual = AppState.vistaPredeterminada === 'favoritos' ? 'favoritos' : null;
                }
                actualizarListaCarpetas();
                mostrarMarcadores();
                Utils.mostrarAlerta('success', 'Carpeta eliminada');
            });
        });

        contenedorUl.append(li);

        if (tieneHijas && !colapsada) {
            const subUl = $('<ul class="list-group folder-children my-1"></ul>');
            renderizarArbolCarpetas(c.id, subUl, nivel + 1);
            contenedorUl.append(subUl);
        }
    });
}

function actualizarListaCarpetas() {
    const lista = $('#lista-carpetas');
    lista.empty();

    const esFavDefault = AppState.vistaPredeterminada === 'favoritos';

    const todosLi = $(`
        <li class="list-group-item folder-drop-target ${!AppState.carpetaActual ? 'active' : ''}" data-folder-id="">
            <div class="d-flex justify-content-between align-items-center">
                <span><i class="bi bi-collection"></i> Todos los marcadores</span>
                <span class="badge bg-info">${DataManager.marcadores.length}</span>
            </div>
        </li>
    `);
    todosLi.on('click', () => { AppState.carpetaActual = null; actualizarListaCarpetas(); mostrarMarcadores(); });
    lista.append(todosLi);

    const favCount = DataManager.marcadores.filter(m => m.favorite).length;
    const favLi = $(`
        <li class="list-group-item carpeta-favoritos folder-drop-target ${AppState.carpetaActual === 'favoritos' ? 'active' : ''}" data-folder-id="favoritos">
            <div class="d-flex justify-content-between align-items-center">
                <span class="text-truncate">
                    <i class="bi bi-star-fill"></i> Favoritos
                    ${esFavDefault ? '<span class="badge bg-dark text-warning ms-1" style="font-size:0.65rem;">Inicio</span>' : ''}
                </span>
                <div class="d-flex align-items-center gap-1">
                    <button type="button" class="btn btn-sm p-0 px-1 border-0 bg-transparent text-reset btn-toggle-default-fav"
                        title="${esFavDefault ? 'Favoritos es tu vista de inicio (clic para volver a Todos)' : 'Establecer Favoritos como vista predeterminada al abrir'}">
                        <i class="bi ${esFavDefault ? 'bi-pin-angle-fill' : 'bi-pin-angle'}"></i>
                    </button>
                    <span class="badge bg-warning text-dark">${favCount}</span>
                </div>
            </div>
        </li>
    `);
    favLi.on('click', (e) => {
        if (!$(e.target).closest('.btn-toggle-default-fav').length) {
            AppState.carpetaActual = 'favoritos';
            actualizarListaCarpetas();
            mostrarMarcadores();
        }
    });
    favLi.find('.btn-toggle-default-fav').on('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        alternarFavoritosPredeterminado();
    });
    lista.append(favLi);

    lista.append(`<li class="list-group-item disabled bg-transparent" style="cursor:default;"><small><i class="bi bi-folder2"></i> MIS CARPETAS</small></li>`);

    renderizarArbolCarpetas(null, lista, 0);

    actualizarSelectsCarpetas();
}

function obtenerOpcionesCarpetasJerarquicas(parentId = null, prefijo = '', excluirIds = new Set()) {
    let opciones = [];
    const hijas = [...DataManager.carpetas]
        .filter(c => (c.parentId || null) === parentId && !excluirIds.has(c.id))
        .sort((a, b) => a.nombre.localeCompare(b.nombre));

    hijas.forEach(c => {
        opciones.push({ id: c.id, label: `${prefijo}${c.nombre}` });
        opciones = opciones.concat(obtenerOpcionesCarpetasJerarquicas(c.id, `${prefijo}— `, excluirIds));
    });
    return opciones;
}

function actualizarSelectsCarpetas() {
    const opciones = obtenerOpcionesCarpetasJerarquicas();

    ['#bookmark-folder', '#editar-bookmark-folder', '#nueva-carpeta-parent'].forEach(sel => {
        const $sel = $(sel);
        if ($sel.length) {
            const val = $sel.val();
            $sel.empty().append(`<option value="">${sel === '#nueva-carpeta-parent' ? 'Ninguna (Carpeta raíz)' : 'Sin carpeta'}</option>`);
            opciones.forEach(op => {
                $sel.append($('<option></option>').val(op.id).text(op.label));
            });
            if (val) $sel.val(val);
        }
    });

    const $topFilter = $('#search-folder-filter');
    if ($topFilter.length) {
        $topFilter.empty()
            .append('<option value="">Todas las carpetas</option>')
            .append('<option value="favoritos">⭐ Favoritos</option>');
        opciones.forEach(op => {
            $topFilter.append($('<option></option>').val(op.id).text(`📁 ${op.label}`));
        });
        $topFilter.val(AppState.carpetaActual || '');
    }
}

function actualizarEstadisticas() {
    $('#total-marcadores').text(DataManager.marcadores.length);
    $('#total-carpetas').text(DataManager.carpetas.length);
    $('#total-favoritos').text(DataManager.marcadores.filter(m => m.favorite).length);
}

function actualizarBotonesHistorial() {
    $('#undo-btn').prop('disabled', DataManager.historialIndex <= 0);
    $('#redo-btn').prop('disabled', DataManager.historialIndex >= DataManager.historial.length - 1);
}

function alternarFavoritosPredeterminado() {
    if (AppState.vistaPredeterminada === 'favoritos') {
        AppState.vistaPredeterminada = 'todos';
        localStorage.setItem('vistaPredeterminada', 'todos');
        Utils.mostrarAlerta('info', 'Vista predeterminada: Todos los marcadores');
    } else {
        AppState.vistaPredeterminada = 'favoritos';
        localStorage.setItem('vistaPredeterminada', 'favoritos');
        AppState.carpetaActual = 'favoritos';
        Utils.mostrarAlerta('success', '⭐ Favoritos fijado como vista predeterminada');
    }
    actualizarListaCarpetas();
    mostrarMarcadores();
}

function abrirTodosDeCarpeta(folderId, folderNombre) {
    const ids = DataManager.obtenerDescendientesCarpeta(folderId);
    const enlaces = DataManager.marcadores.filter(m => m.carpeta && ids.has(m.carpeta));
    if (enlaces.length === 0) {
        return Utils.mostrarAlerta('info', 'Esta carpeta no tiene marcadores');
    }
    const ejecutarApertura = () => {
        enlaces.forEach(m => {
            DataManager.registrarVisita(m.id);
            window.open(m.url, '_blank', 'noopener,noreferrer');
        });
        mostrarMarcadores();
    };
    if (enlaces.length > 5) {
        Utils.confirmarAccion(
            `Se abrirán ${enlaces.length} pestañas de la carpeta "${folderNombre}". ¿Continuar?`,
            ejecutarApertura,
            `Abrir ${enlaces.length} pestañas`
        );
    } else {
        ejecutarApertura();
    }
}

// ==================== AUDITORÍA / DUPLICADOS ====================
function mostrarModalAuditoria() {
    const porUrl = {};
    DataManager.marcadores.forEach(m => {
        const norm = Utils.normalizarUrlComparacion(m.url);
        if (!porUrl[norm]) porUrl[norm] = [];
        porUrl[norm].push(m);
    });
    const duplicados = Object.values(porUrl).filter(grupo => grupo.length > 1);
    const sinOrganizar = DataManager.marcadores.filter(m => !m.carpeta && (!m.tags || m.tags.length === 0));

    let html = `
        <div class="mb-3">
            <strong>Resumen general:</strong> ${DataManager.marcadores.length} marcadores · ${DataManager.carpetas.length} carpetas · ${DataManager.marcadores.filter(m => m.favorite).length} favoritos
        </div>
        <hr>
        <h6><i class="bi bi-files text-warning"></i> URLs duplicadas (${duplicados.length} grupos)</h6>
    `;

    if (duplicados.length === 0) {
        html += `<p class="text-muted small">No se encontraron enlaces duplicados.</p>`;
    } else {
        html += `<div class="list-group mb-3">`;
        duplicados.forEach(grupo => {
            html += `<div class="list-group-item">
                <div class="small text-truncate fw-bold mb-1">${Utils.escapeHTML(grupo[0].url)}</div>
                ${grupo.map((item, idx) => `
                    <div class="d-flex justify-content-between align-items-center small py-1">
                        <span class="text-truncate me-2">${Utils.escapeHTML(item.title)} ${idx === 0 ? '<span class="badge bg-secondary">Original</span>' : ''}</span>
                        <button class="btn btn-sm btn-outline-danger py-0 px-2 btn-audit-delete" data-id="${Utils.escapeAttr(item.id)}">Eliminar</button>
                    </div>
                `).join('')}
            </div>`;
        });
        html += `</div>`;
    }

    html += `<h6><i class="bi bi-inbox text-info"></i> Sin carpeta ni etiquetas (${sinOrganizar.length})</h6>`;
    if (sinOrganizar.length === 0) {
        html += `<p class="text-muted small mb-0">Todos tus marcadores tienen carpeta o etiqueta.</p>`;
    } else {
        html += `<ul class="list-group small" style="max-height:160px;overflow-y:auto;">
            ${sinOrganizar.map(m => `<li class="list-group-item d-flex justify-content-between align-items-center">
                <span class="text-truncate me-2">${Utils.escapeHTML(m.title)}</span>
                <button class="btn btn-sm btn-outline-primary py-0 px-2 btn-audit-edit" data-id="${Utils.escapeAttr(m.id)}">Editar</button>
            </li>`).join('')}
        </ul>`;
    }

    $('#contenido-auditoria').html(html);
    $('#modalAuditoria').modal('show');
}

// ==================== EVENTOS DELEGADOS ====================
function registrarEventosGlobales() {
    $(document).on('show.bs.dropdown', '.card-bookmark .dropdown', function() {
        $('.card-bookmark').removeClass('menu-open');
        $(this).closest('.card-bookmark').addClass('menu-open');
    });

    $(document).on('hide.bs.dropdown', '.card-bookmark .dropdown', function() {
        $(this).closest('.card-bookmark').removeClass('menu-open');
    });

    $(document).on('click', '.bookmark-link', function() {
        DataManager.registrarVisita($(this).data('id'));
    });

    $(document).on('click', '.btn-quick-copy, .btn-copy-bookmark', function(e) {
        e.preventDefault();
        e.stopPropagation();
        Utils.copiarAlPortapapeles($(this).data('url'));
    });

    $(document).on('dragstart', '.card-bookmark', function(e) {
        AppState.draggedId = this.dataset.id;
        $(this).addClass('dragging');
        if (e.originalEvent.dataTransfer) {
            e.originalEvent.dataTransfer.effectAllowed = 'move';
            e.originalEvent.dataTransfer.setData('text/plain', this.dataset.id);
        }
    });

    $(document).on('dragend', '.card-bookmark', function() {
        AppState.draggedId = null;
        $('.card-bookmark').removeClass('dragging drag-over');
        $('.folder-drop-target').removeClass('folder-drag-over');
    });

    $(document).on('dragover', '.card-bookmark', function(e) {
        e.preventDefault();
        if (AppState.ordenActual === 'custom' && !AppState.terminoBusqueda && this.dataset.id !== AppState.draggedId) {
            $('.card-bookmark').removeClass('drag-over');
            $(this).addClass('drag-over');
        }
    });

    $(document).on('dragleave', '.card-bookmark', function() {
        $(this).removeClass('drag-over');
    });

    $(document).on('drop', '.card-bookmark', function(e) {
        e.preventDefault();
        $(this).removeClass('drag-over');
        if (AppState.ordenActual !== 'custom' || AppState.terminoBusqueda) return;
        const targetId = this.dataset.id;
        if (AppState.draggedId && AppState.draggedId !== targetId) {
            const idsVisibles = $('#bookmarks-container .card-bookmark').map((_, el) => el.dataset.id).get();
            DataManager.actualizarOrden(AppState.draggedId, targetId, idsVisibles);
            mostrarMarcadores();
            Utils.mostrarAlerta('success', 'Orden actualizado');
        }
    });

    $(document).on('dragover', '.folder-drop-target', function(e) {
        if (!AppState.draggedId) return;
        e.preventDefault();
        $('.folder-drop-target').removeClass('folder-drag-over');
        $(this).addClass('folder-drag-over');
    });

    $(document).on('dragleave', '.folder-drop-target', function() {
        $(this).removeClass('folder-drag-over');
    });

    $(document).on('drop', '.folder-drop-target', function(e) {
        e.preventDefault();
        $(this).removeClass('folder-drag-over');
        if (!AppState.draggedId) return;

        const targetFolder = $(this).attr('data-folder-id');
        if (targetFolder === 'favoritos') {
            const m = DataManager.marcadores.find(x => x.id === AppState.draggedId);
            if (m && !m.favorite) {
                DataManager.toggleFavorito(m.id);
                Utils.mostrarAlerta('success', 'Añadido a Favoritos');
            }
        } else {
            const nuevaCarpetaId = targetFolder || null;
            DataManager.actualizarMarcador(AppState.draggedId, { carpeta: nuevaCarpetaId });
            const nombreDestino = nuevaCarpetaId
                ? (DataManager.carpetas.find(c => c.id === nuevaCarpetaId)?.nombre || 'carpeta')
                : 'Sin carpeta';
            Utils.mostrarAlerta('success', `Movido a "${nombreDestino}"`);
        }
        actualizarListaCarpetas();
        mostrarMarcadores();
    });

    $(document).on('click', '.btn-eliminar-bookmark', function(e) {
        e.preventDefault();
        const id = $(this).data('id');
        Utils.confirmarAccion('¿Eliminar este marcador?', () => {
            DataManager.eliminarMarcador(id);
            mostrarMarcadores();
            actualizarListaCarpetas();
            Utils.mostrarAlerta('success', 'Marcador eliminado');
        });
    });

    $(document).on('click', '.btn-editar-bookmark', function(e) {
        e.preventDefault();
        mostrarModalEditarMarcador($(this).data('id'));
    });

    $(document).on('click', '.btn-info-bookmark', function(e) {
        e.preventDefault();
        const b = DataManager.marcadores.find(m => m.id === $(this).data('id'));
        if (b?.description) {
            const safeDesc = Utils.escapeHTML(b.description).replace(/\n/g, '<br>');
            $('#contenido-descripcion').html(safeDesc);
            $('#modalDescripcion').modal('show');
        } else {
            Utils.mostrarAlerta('info', 'Sin descripción');
        }
    });

    $(document).on('click', '.btn-favorite-bookmark', function(e) {
        e.preventDefault();
        const id = $(this).data('id');
        DataManager.toggleFavorito(id);
        mostrarMarcadores();
        actualizarListaCarpetas();
    });

    $(document).on('click', '.btn-audit-delete', function() {
        const id = $(this).data('id');
        DataManager.eliminarMarcador(id);
        mostrarMarcadores();
        actualizarListaCarpetas();
        mostrarModalAuditoria();
        Utils.mostrarAlerta('success', 'Duplicado eliminado');
    });

    $(document).on('click', '.btn-audit-edit', function() {
        const id = $(this).data('id');
        $('#modalAuditoria').modal('hide');
        mostrarModalEditarMarcador(id);
    });

    $(document).on('click', '.tag', function(e) {
        e.stopPropagation();
        const tag = $(this).data('tag');
        $('#search-input').val(tag);
        AppState.terminoBusqueda = tag;
        $('#clear-search').show();
        mostrarMarcadores();
    });

    $(document).on('click', '.color-swatch', function() {
        const hex = $(this).data('color');
        const targetInput = $(this).data('target');
        $(targetInput).val(hex);
    });

    $(document).on('keydown', function(e) {
        const tag = (e.target.tagName || '').toLowerCase();
        const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;

        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !isTyping) {
            e.preventDefault();
            if (e.shiftKey) DataManager.rehacer();
            else DataManager.deshacer();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !isTyping) {
            e.preventDefault();
            DataManager.rehacer();
        } else if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !isTyping)) {
            e.preventDefault();
            $('#search-input').focus().select();
        } else if (e.key === 'Escape' && document.activeElement === document.getElementById('search-input')) {
            $('#clear-search').trigger('click');
            $('#search-input').blur();
        }
    });
}

// ==================== MODALES ====================
function generarHTMLPaletaColores(targetInputSelector) {
    return `<div class="color-presets">
        ${COLOR_PRESETS.map(p => `<button type="button" class="color-swatch" data-color="${p.hex}" data-target="${targetInputSelector}" style="background-color:${p.hex};" title="${p.name}"></button>`).join('')}
    </div>`;
}

function mostrarModalEditarMarcador(id) {
    const b = DataManager.marcadores.find(m => m.id === id);
    if (!b) return;
    $('#editar-bookmark-id').val(b.id);
    $('#editar-bookmark-title').val(b.title);
    $('#editar-bookmark-url').val(b.url);
    $('#editar-bookmark-folder').val(b.carpeta || '');
    $('#editar-bookmark-color').val(Utils.sanitizarColor(b.color));
    $('#editar-bookmark-description').val(b.description || '');
    $('#editar-bookmark-tags').val(b.tags ? b.tags.join(', ') : '');
    $('#modalEditarBookmark').modal('show');
}

function abrirModalNuevaCarpeta(parentId = '') {
    actualizarSelectsCarpetas();
    $('#nombre-carpeta').val('');
    $('#nueva-carpeta-parent').val(parentId || '');
    $('#modalCarpeta').modal('show');
}

function mostrarModalEditarCarpeta(id) {
    const c = DataManager.carpetas.find(c => c.id === id);
    if (!c) return;
    const excluir = DataManager.obtenerDescendientesCarpeta(id);
    const opciones = obtenerOpcionesCarpetasJerarquicas(null, '', excluir);
    const $sel = $('#editar-carpeta-parent');
    $sel.empty().append('<option value="">Ninguna (Carpeta raíz)</option>');
    opciones.forEach(op => $sel.append($('<option></option>').val(op.id).text(op.label)));
    $sel.val(c.parentId || '');

    $('#editar-carpeta-id').val(c.id);
    $('#editar-carpeta-nombre').val(c.nombre);
    $('#modalEditarCarpeta').modal('show');
}

function agregarMarcador() {
    const title = $('#bookmark-title').val().trim();
    const rawUrl = $('#bookmark-url').val().trim();
    if (!title || !rawUrl) return Utils.mostrarAlerta('error', 'Título y URL requeridos');
    const v = Utils.validarUrl(rawUrl);
    if (!v.valida) return Utils.mostrarAlerta('error', 'URL inválida');

    const nuevo = {
        id: Utils.generarId(),
        title,
        url: v.url,
        description: $('#bookmark-description').val().trim() || null,
        carpeta: $('#bookmark-folder').val() || null,
        color: Utils.sanitizarColor($('#bookmark-color').val()),
        favorite: $('#bookmark-favorite-check').is(':checked'),
        tags: [...new Set($('#bookmark-tags').val().split(',').map(t => t.trim()).filter(Boolean))],
        visits: 0,
        lastVisited: null,
        created: new Date().toISOString()
    };
    DataManager.agregarMarcador(nuevo);
    $('#modalBookmark').modal('hide');
    $('#bookmark-title, #bookmark-url, #bookmark-description, #bookmark-tags').val('');
    $('#bookmark-color').val('#ffffff');
    $('#bookmark-favorite-check').prop('checked', false);
    mostrarMarcadores();
    actualizarListaCarpetas();
    Utils.mostrarAlerta('success', 'Marcador agregado');
}

function actualizarMarcador() {
    const id = $('#editar-bookmark-id').val();
    const title = $('#editar-bookmark-title').val().trim();
    const rawUrl = $('#editar-bookmark-url').val().trim();
    if (!title || !rawUrl) return Utils.mostrarAlerta('error', 'Título y URL requeridos');
    const v = Utils.validarUrl(rawUrl);
    if (!v.valida) return Utils.mostrarAlerta('error', 'URL inválida');

    DataManager.actualizarMarcador(id, {
        title,
        url: v.url,
        description: $('#editar-bookmark-description').val().trim() || null,
        carpeta: $('#editar-bookmark-folder').val() || null,
        color: Utils.sanitizarColor($('#editar-bookmark-color').val()),
        tags: [...new Set($('#editar-bookmark-tags').val().split(',').map(t => t.trim()).filter(Boolean))]
    });
    $('#modalEditarBookmark').modal('hide');
    mostrarMarcadores();
    actualizarListaCarpetas();
    Utils.mostrarAlerta('success', 'Marcador actualizado');
}

function agregarCarpeta() {
    const nombre = $('#nombre-carpeta').val().trim();
    const parentId = $('#nueva-carpeta-parent').val() || null;
    if (!nombre) return Utils.mostrarAlerta('error', 'Nombre requerido');
    if (DataManager.carpetas.some(c => (c.parentId || null) === parentId && c.nombre.toLowerCase() === nombre.toLowerCase())) {
        return Utils.mostrarAlerta('error', 'Ya existe una carpeta con ese nombre en este nivel');
    }
    DataManager.agregarCarpeta(nombre, parentId);
    if (parentId) AppState.carpetasColapsadas.delete(parentId);
    $('#nombre-carpeta').val('');
    $('#modalCarpeta').modal('hide');
    actualizarListaCarpetas();
    Utils.mostrarAlerta('success', 'Carpeta creada');
}

function actualizarCarpeta() {
    const id = $('#editar-carpeta-id').val();
    const nombre = $('#editar-carpeta-nombre').val().trim();
    const parentId = $('#editar-carpeta-parent').val() || null;
    if (!nombre) return Utils.mostrarAlerta('error', 'Nombre requerido');
    if (DataManager.carpetas.some(c => c.id !== id && (c.parentId || null) === parentId && c.nombre.toLowerCase() === nombre.toLowerCase())) {
        return Utils.mostrarAlerta('error', 'Ya existe otra carpeta con ese nombre en este nivel');
    }
    DataManager.actualizarCarpeta(id, nombre, parentId);
    $('#modalEditarCarpeta').modal('hide');
    actualizarListaCarpetas();
    mostrarMarcadores();
    Utils.mostrarAlerta('success', 'Carpeta actualizada');
}

// ==================== IMPORTAR/EXPORTAR (JSON Y HTML DE NAVEGADOR) ====================
function parsearBookmarksHTML(htmlTexto) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlTexto, 'text/html');
    const nuevasCarpetas = [];
    const nuevosMarcadores = [];

    function recorrerDL(dlElement, parentId) {
        if (!dlElement) return;
        const hijos = Array.from(dlElement.children);
        for (let i = 0; i < hijos.length; i++) {
            const nodo = hijos[i];
            if (nodo.tagName !== 'DT') continue;

            const h3 = nodo.querySelector(':scope > h3');
            const a = nodo.querySelector(':scope > a');

            if (h3) {
                const nombreCarpeta = h3.textContent.trim() || 'Carpeta importada';
                const folderId = Utils.generarId();
                nuevasCarpetas.push({
                    id: folderId,
                    nombre: nombreCarpeta,
                    parentId: parentId || null,
                    created: new Date().toISOString()
                });
                const subDL = nodo.querySelector(':scope > dl') || (hijos[i + 1]?.tagName === 'DL' ? hijos[i + 1] : null);
                if (subDL) recorrerDL(subDL, folderId);
            } else if (a) {
                const href = a.getAttribute('href') || '';
                const valid = Utils.validarUrl(href);
                if (valid.valida) {
                    const tagsAttr = a.getAttribute('tags') || '';
                    nuevosMarcadores.push({
                        id: Utils.generarId(),
                        title: a.textContent.trim() || valid.url,
                        url: valid.url,
                        description: null,
                        carpeta: parentId || null,
                        color: '#ffffff',
                        favorite: false,
                        tags: tagsAttr ? tagsAttr.split(',').map(t => t.trim()).filter(Boolean) : [],
                        visits: 0,
                        lastVisited: null,
                        created: new Date().toISOString()
                    });
                }
            }
        }
    }

    const rootDL = doc.querySelector('dl');
    recorrerDL(rootDL, null);
    return { carpetas: nuevasCarpetas, marcadores: nuevosMarcadores };
}

function importarMarcadores() {
    const fileInput = document.getElementById('archivo-importar');
    if (!fileInput.files.length) return Utils.mostrarAlerta('error', 'Selecciona un archivo');
    const modo = $('input[name="import-mode"]:checked').val() || 'merge';
    const file = fileInput.files[0];
    const reader = new FileReader();

    reader.onload = function(e) {
        try {
            const contenido = e.target.result;
            let importadasCarpetas = [];
            let importadosMarcadores = [];
            let ordenGlobalImp = null;
            let ordenCarpetaImp = null;

            if (file.name.toLowerCase().endsWith('.html') || contenido.trim().startsWith('<')) {
                const parsed = parsearBookmarksHTML(contenido);
                importadasCarpetas = parsed.carpetas;
                importadosMarcadores = parsed.marcadores;
            } else {
                const datos = JSON.parse(contenido);
                if (!Array.isArray(datos.marcadores) && !Array.isArray(datos.carpetas)) {
                    return Utils.mostrarAlerta('error', 'Estructura JSON no reconocida');
                }
                importadasCarpetas = (Array.isArray(datos.carpetas) ? datos.carpetas : []).map(Utils.normalizarCarpeta);
                importadosMarcadores = (Array.isArray(datos.marcadores) ? datos.marcadores : [])
                    .map(Utils.normalizarMarcador)
                    .filter(m => m.url && Utils.validarUrl(m.url).valida);
                ordenGlobalImp = Array.isArray(datos.ordenGlobal) ? datos.ordenGlobal : null;
                ordenCarpetaImp = (datos.ordenPorCarpeta && typeof datos.ordenPorCarpeta === 'object') ? datos.ordenPorCarpeta : null;
            }

            if (modo === 'replace') {
                DataManager.carpetas = importadasCarpetas;
                DataManager.marcadores = importadosMarcadores;
                DataManager.ordenGlobal = ordenGlobalImp || importadosMarcadores.map(m => m.id);
                DataManager.ordenPorCarpeta = ordenCarpetaImp || {};
            } else {
                const mapaCarpetasId = {};
                importadasCarpetas.forEach(c => {
                    const parentMapped = c.parentId ? (mapaCarpetasId[c.parentId] || c.parentId) : null;
                    const existente = DataManager.carpetas.find(
                        ex => (ex.parentId || null) === parentMapped && ex.nombre.toLowerCase() === c.nombre.toLowerCase()
                    );
                    if (existente) {
                        mapaCarpetasId[c.id] = existente.id;
                    } else {
                        const nuevoId = DataManager.carpetas.some(ex => ex.id === c.id) ? Utils.generarId() : c.id;
                        mapaCarpetasId[c.id] = nuevoId;
                        DataManager.carpetas.push({ ...c, id: nuevoId, parentId: parentMapped });
                    }
                });

                const urlsExistentes = new Set(DataManager.marcadores.map(m => Utils.normalizarUrlComparacion(m.url)));
                let agregados = 0;
                importadosMarcadores.forEach(m => {
                    const norm = Utils.normalizarUrlComparacion(m.url);
                    if (!urlsExistentes.has(norm)) {
                        urlsExistentes.add(norm);
                        const nuevoId = DataManager.marcadores.some(ex => ex.id === m.id) ? Utils.generarId() : m.id;
                        const carpetaMapeada = m.carpeta ? (mapaCarpetasId[m.carpeta] || null) : null;
                        DataManager.marcadores.push({ ...m, id: nuevoId, carpeta: carpetaMapeada });
                        DataManager.ordenGlobal.push(nuevoId);
                        agregados++;
                    }
                });
                Utils.mostrarAlerta('success', `Combinado: ${agregados} marcadores nuevos añadidos`);
            }

            DataManager.guardarDatos();
            AppState.carpetaActual = AppState.vistaPredeterminada === 'favoritos' ? 'favoritos' : null;
            actualizarListaCarpetas();
            mostrarMarcadores();
            if (modo === 'replace') Utils.mostrarAlerta('success', 'Importación completada');
            $('#modalImportar').modal('hide');
            fileInput.value = '';
        } catch (err) {
            console.error(err);
            Utils.mostrarAlerta('error', 'Archivo inválido o dañado');
        }
    };
    reader.readAsText(file);
}

function exportarMarcadoresJSON() {
    const datos = {
        carpetas: DataManager.carpetas,
        marcadores: DataManager.marcadores,
        ordenGlobal: DataManager.ordenGlobal,
        ordenPorCarpeta: DataManager.ordenPorCarpeta
    };
    const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
    descargarArchivo(blob, `marcadores-${new Date().toISOString().split('T')[0]}.json`);
    localStorage.setItem('ultimoRespaldo', new Date().toISOString());
    verificarAvisoRespaldo();
    Utils.mostrarAlerta('success', 'Respaldo JSON descargado');
    $('#modalExportar').modal('hide');
}

function exportarMarcadoresHTML() {
    function construirListaHTML(parentId, indent = '    ') {
        let salida = '';
        const marcadoresNivel = DataManager.marcadores.filter(m => (m.carpeta || null) === parentId);
        marcadoresNivel.forEach(m => {
            const tagsAttr = m.tags && m.tags.length ? ` TAGS="${Utils.escapeAttr(m.tags.join(','))}"` : '';
            salida += `${indent}<DT><A HREF="${Utils.escapeAttr(m.url)}"${tagsAttr}>${Utils.escapeHTML(m.title)}</A>\n`;
        });
        const subcarpetas = DataManager.carpetas.filter(c => (c.parentId || null) === parentId);
        subcarpetas.forEach(c => {
            salida += `${indent}<DT><H3>${Utils.escapeHTML(c.nombre)}</H3>\n`;
            salida += `${indent}<DL><p>\n`;
            salida += construirListaHTML(c.id, indent + '    ');
            salida += `${indent}</DL><p>\n`;
        });
        return salida;
    }

    const htmlDoc = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- Exportado desde Gestor de Marcadores Pro -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Marcadores</TITLE>
<H1>Marcadores</H1>
<DL><p>
${construirListaHTML(null, '    ')}</DL><p>`;

    const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
    descargarArchivo(blob, `bookmarks-${new Date().toISOString().split('T')[0]}.html`);
    localStorage.setItem('ultimoRespaldo', new Date().toISOString());
    verificarAvisoRespaldo();
    Utils.mostrarAlerta('success', 'Archivo HTML para navegador exportado');
    $('#modalExportar').modal('hide');
}

function descargarArchivo(blob, nombreArchivo) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombreArchivo;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function verificarAvisoRespaldo() {
    const ultimo = localStorage.getItem('ultimoRespaldo');
    const $banner = $('#backup-warning');
    if (!ultimo) {
        if (DataManager.marcadores.length > 5) $banner.show();
        return;
    }
    const dias = (Date.now() - new Date(ultimo).getTime()) / (1000 * 60 * 60 * 24);
    $banner.toggle(dias >= 20);
}

// ==================== RESIZE Y COLAPSO DE SIDEBAR ====================
function inicializarResizeSidebar() {
    const handle = document.getElementById('resizeHandle');
    const sidebar = document.querySelector('.sidebar-content');
    if (!handle || !sidebar) return;
    let startX, startWidth;
    handle.addEventListener('mousedown', (e) => {
        startX = e.clientX;
        startWidth = parseInt(getComputedStyle(sidebar).width, 10);
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        e.preventDefault();
    });
    function onMouseMove(e) {
        let newWidth = startWidth + (e.clientX - startX);
        newWidth = Math.min(520, Math.max(220, newWidth));
        document.documentElement.style.setProperty('--sidebar-width', newWidth + 'px');
    }
    function onMouseUp() {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        localStorage.setItem('sidebarWidth', getComputedStyle(sidebar).width);
    }
    const saved = localStorage.getItem('sidebarWidth');
    if (saved) document.documentElement.style.setProperty('--sidebar-width', saved);
}

// ==================== BÚSQUEDA ====================
function inicializarBusqueda() {
    $('#search-input').on('input', function() {
        AppState.terminoBusqueda = $(this).val();
        $('#clear-search').toggle(AppState.terminoBusqueda.length > 0);
        mostrarMarcadores();
    });
    $('#search-input').on('keydown', function(e) {
        if (e.key === 'Enter' && $('#search-mode-select').val() === 'google') {
            const term = $(this).val().trim();
            if (term) window.open(`https://www.google.com/search?q=${encodeURIComponent(term)}`, '_blank', 'noopener,noreferrer');
        }
    });
    $('#clear-search').on('click', function() {
        $('#search-input').val('');
        AppState.terminoBusqueda = '';
        $(this).hide();
        mostrarMarcadores();
    });
    $('#search-mode-select').on('change', function() {
        if ($(this).val() === 'google') {
            const term = $('#search-input').val().trim();
            if (term) window.open(`https://www.google.com/search?q=${encodeURIComponent(term)}`, '_blank', 'noopener,noreferrer');
            $('#search-input').val('');
            AppState.terminoBusqueda = '';
            $('#clear-search').hide();
            mostrarMarcadores();
            $(this).val('marcadores');
        }
    });
}

// ==================== TEMA ====================
function inicializarTema() {
    const saved = localStorage.getItem('theme');
    const prefers = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefers)) {
        document.documentElement.setAttribute('data-theme', 'dark');
        AppState.darkMode = true;
        $('#themeIcon').removeClass('bi-moon-fill').addClass('bi-sun-fill');
    } else {
        AppState.darkMode = false;
        $('#themeIcon').removeClass('bi-sun-fill').addClass('bi-moon-fill');
    }
}

function alternarTema() {
    if (AppState.darkMode) {
        document.documentElement.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
        AppState.darkMode = false;
        $('#themeIcon').removeClass('bi-sun-fill').addClass('bi-moon-fill');
    } else {
        document.documentElement.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
        AppState.darkMode = true;
        $('#themeIcon').removeClass('bi-moon-fill').addClass('bi-sun-fill');
    }
}

// ==================== INICIALIZACIÓN ====================
function cargarModuloMarcadores() {
    $('#contenedor_principal').html(`
    <div class="contenedor-flex">
        <div class="sidebar-wrapper" id="sidebarWrapper">
            <div class="sidebar-content">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <h4 class="mb-0 fs-5"><i class="bi bi-bookmarks"></i> Marcadores</h4>
                    <div class="d-flex gap-1">
                        <button class="btn btn-sm btn-info sombra" id="btn-stats" title="Auditoría, duplicados y estadísticas"><i class="bi bi-bar-chart"></i></button>
                        <button class="btn btn-sm btn-primary sombra" id="btn-importar" title="Importar (JSON o HTML)"><i class="bi bi-upload"></i></button>
                        <button class="btn btn-sm btn-info sombra" id="btn-exportar" title="Exportar respaldo"><i class="bi bi-download"></i></button>
                        <button class="btn btn-sm btn-success sombra" id="btn-nueva-carpeta" title="Nueva carpeta"><i class="bi bi-folder-plus"></i></button>
                    </div>
                </div>
                <div id="backup-warning" class="backup-warning-banner bg-warning text-dark">
                    <i class="bi bi-exclamation-triangle-fill"></i> Hace tiempo que no exportas un respaldo.
                    <a href="#" id="quick-backup-link" class="fw-bold text-dark">Exportar ahora</a>
                </div>
                <ul class="list-group" id="lista-carpetas"></ul>
            </div>
            <div id="resizeHandle" class="resize-handle"></div>
        </div>
        <div class="main-content">
            <div id="panel-marcadores">
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2 pe-5">
                    <div class="d-flex align-items-center gap-2">
                        <button class="btn btn-sm btn-outline-secondary" id="btn-toggle-sidebar" title="Mostrar/ocultar panel lateral">
                            <i class="bi bi-layout-sidebar"></i>
                        </button>
                        <h5 id="titulo-carpeta" class="mb-0">Todos los marcadores</h5>
                    </div>
                    <div class="d-flex flex-wrap align-items-center gap-2">
                        <div class="btn-group btn-group-sm" role="group" aria-label="Modo de vista">
                            <button type="button" class="btn btn-outline-primary btn-view-mode" data-view="grid" title="Vista cuadrícula"><i class="bi bi-grid"></i></button>
                            <button type="button" class="btn btn-outline-primary btn-view-mode" data-view="list" title="Vista lista"><i class="bi bi-list-ul"></i></button>
                            <button type="button" class="btn btn-outline-primary btn-view-mode" data-view="compact" title="Vista compacta"><i class="bi bi-grid-3x3-gap"></i></button>
                        </div>
                        <select class="form-select form-select-sm w-auto" id="search-folder-filter" style="min-width:170px;">
                            <option value="">Todas las carpetas</option>
                        </select>
                    </div>
                </div>
                <div id="search-container">
                    <div id="search-wrapper">
                        <input type="text" class="form-control" id="search-input" placeholder="Buscar por título, URL, descripción o etiqueta... (/ o Ctrl+K)">
                        <button id="clear-search" class="btn btn-sm" title="Limpiar búsqueda"><i class="bi bi-x-circle"></i></button>
                    </div>
                    <select id="sort-mode-select" class="form-select" title="Ordenar por">
                        <option value="custom">↕️ Orden manual</option>
                        <option value="alpha">🔤 Alfabético (A-Z)</option>
                        <option value="recent">🕒 Más recientes</option>
                        <option value="visits">👁️ Más visitados</option>
                    </select>
                    <select id="search-mode-select" class="form-select">
                        <option value="marcadores">🔖 En marcadores</option>
                        <option value="google">🌐 En Google</option>
                    </select>
                </div>
                <div id="stats-container">
                    <div class="stats-group">
                        <div class="stat-item" title="Total de marcadores"><i class="bi bi-bookmark"></i> <span id="total-marcadores">0</span></div>
                        <div class="stat-item" title="Total de carpetas"><i class="bi bi-folder"></i> <span id="total-carpetas">0</span></div>
                        <div class="stat-item" title="Total de favoritos"><i class="bi bi-star-fill text-warning"></i> <span id="total-favoritos">0</span></div>
                    </div>
                    <div class="shortcuts-hint d-none d-lg-block">
                        <code>/</code> Buscar · <code>Ctrl+Z</code> Deshacer · Arrastra tarjetas a carpetas para mover
                    </div>
                </div>
                <div id="bookmarks-container"></div>
            </div>
        </div>
    </div>
    <!-- MODALES -->
    <div class="modal fade" id="modalBookmark" tabindex="-1"><div class="modal-dialog"><div class="modal-content">
        <div class="modal-header bg-info text-dark"><h5 class="mb-0">Agregar marcador</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
            <input id="bookmark-title" class="form-control mb-2" placeholder="Título *">
            <input id="bookmark-url" class="form-control mb-2" placeholder="URL *">
            <textarea id="bookmark-description" class="form-control mb-2" rows="3" placeholder="Descripción"></textarea>
            <input id="bookmark-tags" class="form-control mb-2" placeholder="Tags (separados por coma)">
            <select id="bookmark-folder" class="form-select mb-2"></select>
            <div class="form-check mb-2">
                <input class="form-check-input" type="checkbox" id="bookmark-favorite-check">
                <label class="form-check-label" for="bookmark-favorite-check">⭐ Marcar como favorito</label>
            </div>
            <label class="form-label mb-1">Color de fondo:</label>
            <div class="d-flex align-items-center gap-2">
                <input type="color" id="bookmark-color" value="#ffffff" class="form-control form-control-color">
                ${generarHTMLPaletaColores('#bookmark-color')}
            </div>
        </div>
        <div class="modal-footer"><button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button><button class="btn btn-primary" id="btn-guardar-bookmark">Guardar</button></div>
    </div></div></div>

    <div class="modal fade" id="modalEditarBookmark" tabindex="-1"><div class="modal-dialog"><div class="modal-content">
        <div class="modal-header bg-info text-dark"><h5 class="mb-0">Editar marcador</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
            <input type="hidden" id="editar-bookmark-id">
            <input id="editar-bookmark-title" class="form-control mb-2" placeholder="Título *">
            <input id="editar-bookmark-url" class="form-control mb-2" placeholder="URL *">
            <textarea id="editar-bookmark-description" class="form-control mb-2" rows="3" placeholder="Descripción"></textarea>
            <input id="editar-bookmark-tags" class="form-control mb-2" placeholder="Tags (separados por coma)">
            <select id="editar-bookmark-folder" class="form-select mb-2"></select>
            <label class="form-label mb-1">Color de fondo:</label>
            <div class="d-flex align-items-center gap-2">
                <input type="color" id="editar-bookmark-color" class="form-control form-control-color">
                ${generarHTMLPaletaColores('#editar-bookmark-color')}
            </div>
        </div>
        <div class="modal-footer"><button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button><button class="btn btn-primary" id="btn-actualizar-bookmark">Guardar</button></div>
    </div></div></div>

    <div class="modal fade" id="modalCarpeta" tabindex="-1"><div class="modal-dialog"><div class="modal-content">
        <div class="modal-header"><h5 class="mb-0">Nueva carpeta</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
            <input id="nombre-carpeta" class="form-control mb-2" placeholder="Nombre de la carpeta *">
            <label class="form-label small">Carpeta padre (opcional para crear subcarpeta):</label>
            <select id="nueva-carpeta-parent" class="form-select"></select>
        </div>
        <div class="modal-footer"><button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button><button class="btn btn-primary" id="btn-guardar-carpeta">Guardar</button></div>
    </div></div></div>

    <div class="modal fade" id="modalEditarCarpeta" tabindex="-1"><div class="modal-dialog"><div class="modal-content">
        <div class="modal-header"><h5 class="mb-0">Editar carpeta</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
            <input type="hidden" id="editar-carpeta-id">
            <input id="editar-carpeta-nombre" class="form-control mb-2" placeholder="Nombre *">
            <label class="form-label small">Carpeta padre:</label>
            <select id="editar-carpeta-parent" class="form-select"></select>
        </div>
        <div class="modal-footer"><button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button><button class="btn btn-primary" id="btn-actualizar-carpeta">Guardar</button></div>
    </div></div></div>

    <div class="modal fade" id="modalDescripcion" tabindex="-1"><div class="modal-dialog"><div class="modal-content"><div class="modal-header bg-success text-white"><h5 class="mb-0">Descripción del marcador</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div><div class="modal-body" id="contenido-descripcion"></div><div class="modal-footer"><button class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button></div></div></div></div>

    <div class="modal fade" id="modalImportar" tabindex="-1"><div class="modal-dialog"><div class="modal-content">
        <div class="modal-header"><h5 class="mb-0">Importar marcadores (JSON o HTML)</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
            <input type="file" id="archivo-importar" class="form-control mb-3" accept=".json,.html,.htm">
            <div class="form-check">
                <input class="form-check-input" type="radio" name="import-mode" id="import-merge" value="merge" checked>
                <label class="form-check-label" for="import-merge"><strong>Combinar</strong> con mis marcadores actuales (evita duplicados)</label>
            </div>
            <div class="form-check mt-1">
                <input class="form-check-input" type="radio" name="import-mode" id="import-replace" value="replace">
                <label class="form-check-label" for="import-replace"><strong>Reemplazar</strong> toda la colección actual</label>
            </div>
        </div>
        <div class="modal-footer"><button class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button><button class="btn btn-primary" id="btn-confirmar-importar">Importar</button></div>
    </div></div></div>

    <div class="modal fade" id="modalExportar" tabindex="-1"><div class="modal-dialog"><div class="modal-content">
        <div class="modal-header"><h5 class="mb-0">Exportar respaldo</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body">
            <p class="mb-3">Elige el formato de exportación:</p>
            <div class="d-grid gap-2">
                <button class="btn btn-primary" id="btn-confirmar-exportar-json"><i class="bi bi-filetype-json"></i> Exportar respaldo completo (.JSON)</button>
                <button class="btn btn-outline-primary" id="btn-confirmar-exportar-html"><i class="bi bi-filetype-html"></i> Exportar para navegadores (.HTML)</button>
            </div>
        </div>
    </div></div></div>

    <div class="modal fade" id="modalAuditoria" tabindex="-1"><div class="modal-dialog modal-lg"><div class="modal-content">
        <div class="modal-header"><h5 class="mb-0"><i class="bi bi-bar-chart"></i> Estadísticas y limpieza</h5><button type="button" class="btn-close" data-bs-dismiss="modal"></button></div>
        <div class="modal-body" id="contenido-auditoria"></div>
        <div class="modal-footer"><button class="btn btn-secondary" data-bs-dismiss="modal">Cerrar</button></div>
    </div></div></div>

    <div class="history-controls"><button class="history-btn" id="undo-btn" title="Deshacer (Ctrl+Z)"><i class="bi bi-arrow-counterclockwise"></i></button><button class="history-btn" id="redo-btn" title="Rehacer (Ctrl+Y)"><i class="bi bi-arrow-clockwise"></i></button></div>
    <button class="sombra btn btn-success btn-floating-add" id="btn-open-add-bookmark" data-bs-toggle="modal" data-bs-target="#modalBookmark" title="Nuevo marcador"><i class="bi bi-plus-lg"></i></button>
    <div class="theme-toggle" id="themeToggle" title="Cambiar tema"><i class="bi bi-moon-fill" id="themeIcon"></i></div>`);

    const vistaInicial = MODOS_VISTA_VALIDOS.includes(AppState.modoVista) ? AppState.modoVista : 'grid';
    $(`.btn-view-mode[data-view="${vistaInicial}"]`).addClass('active');
    $('#sort-mode-select').val(AppState.ordenActual);

    $('#btn-toggle-sidebar').on('click', () => {
        $('#sidebarWrapper').toggleClass('collapsed');
    });

    $('.btn-view-mode').on('click', function() {
        $('.btn-view-mode').removeClass('active');
        $(this).addClass('active');
        AppState.modoVista = $(this).data('view');
        localStorage.setItem('modoVista', AppState.modoVista);
        mostrarMarcadores();
    });

    $('#sort-mode-select').on('change', function() {
        AppState.ordenActual = $(this).val();
        localStorage.setItem('ordenActual', AppState.ordenActual);
        mostrarMarcadores();
    });

    $('#btn-guardar-bookmark').on('click', agregarMarcador);
    $('#btn-open-add-bookmark').on('click', () => {
        const preselected = (AppState.carpetaActual && AppState.carpetaActual !== 'favoritos') ? AppState.carpetaActual : '';
        $('#bookmark-folder').val(preselected);
        $('#bookmark-favorite-check').prop('checked', AppState.carpetaActual === 'favoritos');
    });
    $('#btn-nueva-carpeta').on('click', () => abrirModalNuevaCarpeta(''));
    $('#btn-guardar-carpeta').on('click', agregarCarpeta);
    $('#btn-actualizar-bookmark').on('click', actualizarMarcador);
    $('#btn-actualizar-carpeta').on('click', actualizarCarpeta);
    $('#btn-importar').on('click', () => $('#modalImportar').modal('show'));
    $('#btn-exportar').on('click', () => $('#modalExportar').modal('show'));
    $('#quick-backup-link').on('click', (e) => { e.preventDefault(); exportarMarcadoresJSON(); });
    $('#btn-confirmar-importar').on('click', importarMarcadores);
    $('#btn-confirmar-exportar-json').on('click', exportarMarcadoresJSON);
    $('#btn-confirmar-exportar-html').on('click', exportarMarcadoresHTML);
    $('#themeToggle').on('click', alternarTema);
    $('#btn-stats').on('click', mostrarModalAuditoria);
    $('#undo-btn').on('click', () => DataManager.deshacer());
    $('#redo-btn').on('click', () => DataManager.rehacer());
    $('#search-folder-filter').on('change', function() {
        AppState.carpetaActual = $(this).val() || null;
        actualizarListaCarpetas();
        mostrarMarcadores();
    });

    inicializarBusqueda();
    inicializarResizeSidebar();
}

$(document).ready(function() {
    cargarModuloMarcadores();
    inicializarTema();
    registrarEventosGlobales();
    DataManager.cargarDatos();

    AppState.carpetaActual = AppState.vistaPredeterminada === 'favoritos' ? 'favoritos' : null;

    actualizarListaCarpetas();
    mostrarMarcadores();
    verificarAvisoRespaldo();
});
