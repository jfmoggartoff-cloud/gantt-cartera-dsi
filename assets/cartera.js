/* Interpreta el Excel de cartera tal como lo entrega el área de origen.
   - Busca la hoja de cartera por sus encabezados (no por posición ni por nombre exacto).
   - Recorre los bloques por año («Cartera de proyectos 2027», «Adendas», filas de «Total»).
   - Ignora filtros y filas ocultas: lee el valor de cada celda.
   - Cruza el director de proyecto desde la hoja «Reporte» por nombre del proyecto. */
const CARTERA = (() => {
  /* Sectores: se usan tal como vienen en la columna «Subsector» del Excel, sin agruparlos.
     Cada sector conocido tiene un color fijo (tonos de los colores sectoriales del Manual, pág. 44);
     uno nuevo toma un color de la paleta de reserva. MACROS se rellena con los sectores de la cartera cargada. */
  const COLORES = {
    vial: '#00AC69', ferroviario: '#007A4D', puertos: '#26A69A', aeropuertos: '#8BC34A', viasnavegables: '#00838F', telefericos: '#9E9D24',
    aguaysaneamiento: '#0070B7', irrigacion: '#004A7C',
    salud: '#73B1D8', educacion: '#5C6BC0',
    transmisionelectrica: '#F1CB00', generacionelectrica: '#E58A00', distribucionelectrica: '#B8860B', hidrocarburos: '#8D6E63',
    mineria: '#575756', telecomunicaciones: '#A05195',
    inmuebles: '#755C83', inmueblescomerciales: '#BA68C8', inmueblesresidenciales: '#9575CD', inmueblesindustrialesylogisticos: '#4A3B57'
  };
  const RESERVA = ['#3F51B5', '#00897B', '#6D4C41', '#AD1457', '#558B2F', '#F57F17', '#455A64', '#7E57C2', '#0097A7', '#827717'];
  const MACROS = [];
  function colorSector(s) {
    const k = clave(s);
    if (COLORES[k]) return COLORES[k];
    if (!k || k === 'sinsector') return '#9FA1A2';
    let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return RESERVA[h % RESERVA.length];
  }
  function sectores(items) {
    MACROS.length = 0;
    [...new Set(items.map(i => i.macro))].sort((a, b) => a.localeCompare(b, 'es')).forEach(k => MACROS.push({ k, c: colorSector(k) }));
    return MACROS;
  }
  const MODALIDADES = {
    IEA: 'Iniciativa Estatal Autofinanciada', IEC: 'Iniciativa Estatal Cofinanciada',
    IPA: 'Iniciativa Privada Autofinanciada', IPC: 'Iniciativa Privada Cofinanciada',
    IEPA: 'Iniciativa Estatal de Proyectos en Activos', IPPA: 'Iniciativa Privada de Proyectos en Activos',
    ADENDA: 'Adenda a contrato vigente'
  };
  const ROM = ['I', 'II', 'III', 'IV'];

  const limpia = s => String(s ?? '').replace(/[​-‍﻿]/g, '').replace(/\s+/g, ' ').trim();
  const norm = s => limpia(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const clave = s => norm(s).replace(/[^a-z0-9]/g, '');
  const p2 = n => String(n).padStart(2, '0');

  // El sector es el texto de la columna «Subsector» del Excel, sin agrupar.
  const macroDe = sub => limpia(sub) || 'Sin sector';

  /* Hito: {f:'AAAA-MM-DD' fecha de referencia, p:'d'|'q'|'s'|'y', l:'II Trim. 2027', c:'II Trim. 27', r:dato original} */
  function hito(v) {
    if (v == null || v === '') return null;
    const mk = (y, m, d, p, l, c, r) => ({ f: `${y}-${p2(m)}-${p2(d)}`, p, l, c, r: limpia(r) });
    if (typeof v === 'number') {
      if (v >= 1990 && v <= 2100 && Number.isInteger(v)) return mk(v, 7, 1, 'y', String(v), String(v), v);
      if (v > 20000 && v < 80000) {
        const d = new Date(Math.round((v - 25569) * 864e5));
        const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, dd = d.getUTCDate();
        const l = `${p2(dd)}/${p2(m)}/${y}`;
        return mk(y, m, dd, 'd', l, l, l);
      }
      return { r: String(v), x: true };
    }
    const s = limpia(v);
    if (!s || /^[-–—.]+$/.test(s) || /^(n\.?\s*d\.?|por definir|pd)$/i.test(s)) return null;
    const yy = t => (t.length === 2 ? 2000 + +t : +t);
    let m = s.match(/^(IV|III|II|I)\s*\.?\s*T(?:rim(?:estre)?)?\.?\s*(\d{2}|\d{4})$/i) || s.match(/^(IV|III|II|I)\s+trim(?:estre)?\.?\s+(?:del?\s+)?(\d{4})$/i);
    if (m) {
      const qn = ROM.indexOf(m[1].toUpperCase()), y = yy(m[2]);
      return mk(y, qn * 3 + 2, 15, 'q', `${ROM[qn]} Trim. ${y}`, `${ROM[qn]} Trim. ${String(y).slice(2)}`, s);
    }
    m = s.match(/^([1-4])\s*T\.?\s*(\d{2}|\d{4})$/i) || s.match(/^T([1-4])\s*[-.\s]?\s*(\d{2}|\d{4})$/i);
    if (m) {
      const qn = +m[1] - 1, y = yy(m[2]);
      return mk(y, qn * 3 + 2, 15, 'q', `${ROM[qn]} Trim. ${y}`, `${ROM[qn]} Trim. ${String(y).slice(2)}`, s);
    }
    m = s.match(/^(II|I)\s*\.?\s*S(?:em(?:estre)?)?\.?\s*(\d{2}|\d{4})$/i);
    if (m) {
      const sn = m[1].toUpperCase() === 'I' ? 0 : 1, y = yy(m[2]);
      return mk(y, sn ? 10 : 4, 1, 's', `${sn ? 'II' : 'I'} Sem. ${y}`, `${sn ? 'II' : 'I'} Sem. ${String(y).slice(2)}`, s);
    }
    m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2}|\d{4})$/);
    if (m) {
      const y = yy(m[3]), l = `${p2(m[1])}/${p2(m[2])}/${y}`;
      return mk(y, +m[2], +m[1], 'd', l, l, s);
    }
    m = s.match(/^(\d{4})$/);
    if (m) return mk(+m[1], 7, 1, 'y', m[1], m[1], s);
    return { r: s, x: true };
  }
  const ok = h => (h && h.f ? h : null);

  const COLS = [
    ['num', k => k === 'num' || k === 'n' || k === 'nro' || k === 'item'],
    ['cod', k => k.startsWith('cod')],
    ['nombre', k => ['proyectos', 'proyecto', 'adendas', 'adenda', 'proyectosyadendas', 'nombredelproyecto', 'nombrecortodelproyectoppt'].includes(k)],
    ['minv', k => k.startsWith('montodeinversion') || k === 'capex'],
    ['mproy', k => k.startsWith('montodeproyecto') || k === 'montoproyecto'],
    ['subsector', k => k === 'subsector' || k === 'sector'],
    ['conv', k => k.startsWith('convocatoria') || k === 'di' || k.startsWith('declaratoria') || k.startsWith('declaraciondeinteres')],
    ['ad', k => k === 'ad' || k.startsWith('adjudicaciondirecta')],
    ['ac', k => k === 'ac' || k.startsWith('adjudicacionporconcurso') || k.startsWith('adjudicacionconcurso')],
    ['modalidad', k => k === 'modalidad'],
    ['origen', k => k === 'origen'],
    ['fase', k => k === 'fase'],
    ['eptp', k => k === 'eptp' || k.startsWith('titular')],
    ['regiones', k => k.startsWith('region')]
  ];
  function mapaEncabezado(fila) {
    const m = {};
    let n = 0;
    fila.forEach((v, i) => {
      if (typeof v !== 'string') return;
      const k = clave(v);
      for (const [nom, t] of COLS) if (m[nom] == null && t(k)) { m[nom] = i; n++; if (nom === 'nombre') m._adendas = k.startsWith('adenda'); break; }
    });
    // La hoja de cartera del área siempre trae «Subsector» y «Convocatoria/DI»; los bloques de adendas no traen esta última
    const valido = m.nombre != null && m.subsector != null && (m.ac != null || m.ad != null) && n >= 5 && (m.conv != null || m._adendas);
    return valido ? m : null;
  }

  function leerCartera(filas) {
    const items = [], avisos = [];
    let mapa = null, base = null, seccion = '', enAdendas = false;
    filas.forEach((fila, r) => {
      const enc = mapaEncabezado(fila);
      if (enc) {
        if (!enc._adendas) base = enc;
        mapa = Object.assign({}, base || {}, enc);
        enAdendas = !!enc._adendas;
        return;
      }
      const tit = fila.find(v => typeof v === 'string' && /^\s*cartera de proyectos/i.test(v));
      if (tit && !mapa?.nombre) { seccion = limpia(tit).replace(/^cartera de proyectos\s*/i, ''); return; }
      if (tit) { seccion = limpia(tit).replace(/^cartera de proyectos\s*/i, ''); mapa = null; return; }
      if (!mapa) return;
      const g = k => (mapa[k] != null ? fila[mapa[k]] : null);
      const nombre = limpia(g('nombre'));
      if (!nombre || /^total/i.test(nombre)) return;
      const modalidad = limpia(g('modalidad'));
      const esAdenda = enAdendas || /^adenda/i.test(modalidad);
      const sub = limpia(g('subsector')) || 'Sin subsector';
      const num = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : null; };
      const conv = hito(g('conv')), ad = hito(g('ad')), ac = hito(g('ac'));
      [['Convocatoria/DI', conv], ['AD', ad], ['AC', ac]].forEach(([n, h]) => { if (h && h.x) avisos.push(`Fila ${r + 1} · ${nombre}: no se entendió la fecha ${n} «${h.r}».`); });
      const mu = modalidad.toUpperCase();
      const tipo = esAdenda ? 'Adenda' : /^IP/.test(mu) ? 'Privada' : /^IE/.test(mu) ? 'Estatal' : 'Otro';
      const ini = ok(conv), fAd = ok(ad), fAc = ok(ac);
      let fin = fAc || fAd;
      if (fAc && fAd && fAd.f > fAc.f) fin = fAd;
      const cod = g('cod') != null ? limpia(g('cod')) : '';
      items.push({
        id: cod ? 'v' + clave(cod) : 'n-' + clave(nombre).slice(0, 60),
        cod, nombre, seccion, fila: r + 1,
        num: num(g('num')),
        minv: num(g('minv')), monto: num(g('mproy')) ?? num(g('minv')) ?? 0,
        subsector: sub, macro: macroDe(sub),
        modalidad: modalidad || (esAdenda ? 'Adenda' : ''), tipo,
        activos: /PA$/.test(mu) && mu.length === 4,
        origen: limpia(g('origen')), fase: limpia(g('fase')) || (esAdenda ? 'Adenda' : ''),
        eptp: limpia(g('eptp')), regiones: limpia(g('regiones')),
        convR: conv ? conv.r : '', adR: ad ? ad.r : '', acR: ac ? ac.r : '',
        ini, ad: fAd, ac: fAc, fin
      });
    });
    // Identificadores únicos aunque el código se repita
    const vistos = {};
    items.forEach(it => { if (vistos[it.id]) it.id += '-' + (++vistos[it.id]); else vistos[it.id] = 1; });
    return { items, avisos };
  }

  /* ---------- Hoja «Reporte» (director de proyecto) ---------- */
  const COLS_REP = [
    ['corto', k => k === 'nombrecorto'], ['nombre', k => k === 'nombre'],
    ['director', k => k.startsWith('directordeproyecto')], ['direccion', k => k === 'direccion'],
    ['titular', k => k.startsWith('titular')], ['ambito', k => k.startsWith('ambito')],
    ['tipoProy', k => k === 'tipoproyecto'], ['iniciativa', k => k.startsWith('tipodeiniciativa')],
    ['plazo', k => k.startsWith('anosdecontrato') || k.startsWith('plazo')], ['anioAdj', k => k.startsWith('anodeadjudicacion')]
  ];
  function leerReporte(filas) {
    let m = null;
    const out = [];
    for (const fila of filas) {
      if (!m) {
        const t = {};
        fila.forEach((v, i) => { if (typeof v !== 'string') return; const k = clave(v); for (const [n, f] of COLS_REP) if (t[n] == null && f(k)) { t[n] = i; break; } });
        if (t.director != null && (t.corto != null || t.nombre != null)) m = t;
        continue;
      }
      const g = k => (m[k] != null ? limpia(fila[m[k]]) : '');
      if (!g('corto') && !g('nombre')) continue;
      out.push({ corto: g('corto'), nombre: g('nombre'), director: g('director'), direccion: g('direccion'), titular: g('titular'), ambito: g('ambito'), tipoProy: g('tipoProy'), iniciativa: g('iniciativa'), plazo: g('plazo') });
    }
    return out;
  }

  const STOP = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'en', 'a', 'al', 'para', 'por', 'con', 'proyecto', 'nuevo', 'nueva', 'servicio', 'servicios']);
  const tok = s => new Set(norm(s).split(/[^a-z0-9]+/).filter(w => w && !STOP.has(w)));
  function puntaje(a, b) {
    if (!a.size || !b.size) return [0, 0];
    let i = 0;
    a.forEach(w => { if (b.has(w)) i++; });
    return [i / Math.min(a.size, b.size), i / (a.size + b.size - i)];
  }
  function cruzar(items, rep) {
    const R = rep.map(r => ({ r, tc: tok(r.corto), tn: tok(r.nombre) }));
    let cruzados = 0;
    items.forEach(it => {
      const t = tok(it.nombre);
      const sc = R.map(x => {
        const a = puntaje(t, x.tc), b = puntaje(t, x.tn);
        return { x, base: Math.max(a[0], b[0] * 0.98), jac: Math.max(a[1], b[1]) };
      }).filter(s => s.base >= 0.8);
      if (!sc.length) return;
      const top = Math.max(...sc.map(s => s.base));
      let cands = sc.filter(s => Math.abs(s.base - top) < 1e-9);
      const ni = norm(it.nombre);
      const grupo = cands.length > 1 && cands.every(s => norm(s.x.r.nombre).startsWith(ni) || norm(s.x.r.corto).startsWith(ni));
      if (!grupo) cands = [cands.sort((a, b) => b.jac - a.jac)[0]];
      const r0 = cands[0].x.r, uniq = a => [...new Set(a.filter(Boolean))];
      it.director = uniq(cands.map(s => s.x.r.director)).join(' / ');
      it.direccion = uniq(cands.map(s => s.x.r.direccion)).join(' / ');
      it.titular = r0.titular; it.ambito = uniq(cands.map(s => s.x.r.ambito)).join(', ');
      it.plazo = r0.plazo && r0.plazo !== '0' ? r0.plazo : '';
      it.nombreLargo = grupo ? '' : r0.nombre;
      it.tipoProy = r0.tipoProy;
      it.cruce = top >= 0.97 ? 'exacto' : 'aproximado';
      if (grupo) it.componentes = cands.map(s => s.x.r.corto);
      cruzados++;
    });
    return cruzados;
  }

  /* ---------- Libro completo ---------- */
  async function interpretar(buf, archivo) {
    const wb = await XLSX_MIN.leer(buf);
    const nombresHojas = wb.hojas.map(h => h.nombre);
    if (nombresHojas.includes('Gantt') && nombresHojas.includes('Datos') && nombresHojas.includes('Eventos y notas')) {
      throw new Error('Este archivo es una exportación de esta misma herramienta («Exportar Excel»), no el Excel de cartera del área. Cargue el archivo original, por ejemplo «2026.11.05 Cartera ProInversión 2026 - 2030.xlsx».');
    }
    const puntajeHoja = h => (h.oculta ? 0 : 10) + (/cartera\s*final/i.test(h.nombre) ? 5 : 0) + (/2030/.test(h.nombre) ? 2 : 0) - (/\(/.test(h.nombre) ? 4 : 0);
    const orden = wb.hojas.slice().sort((a, b) => puntajeHoja(b) - puntajeHoja(a));
    let hoja = null, res = null;
    for (const h of orden) {
      if (/reporte/i.test(h.nombre)) continue;
      const r = leerCartera(await wb.filas(h));
      if (r.items.length >= 5) { hoja = h; res = r; break; }
    }
    if (!res) throw new Error('No se encontró una hoja con la cartera. Se esperaban columnas como «Proyectos», «Subsector», «Convocatoria/DI», «AD» y «AC».');
    let hojaRep = wb.hojas.find(h => /reporte/i.test(h.nombre)), rep = [];
    if (hojaRep) rep = leerReporte(await wb.filas(hojaRep));
    if (!rep.length) {
      for (const h of wb.hojas) { if (h === hoja) continue; const r = leerReporte(await wb.filas(h)); if (r.length) { hojaRep = h; rep = r; break; } }
    }
    const cruzados = rep.length ? cruzar(res.items, rep) : 0;
    const d = new Date();
    return {
      meta: {
        archivo: archivo || '', hoja: hoja.nombre, hojaOculta: hoja.oculta, hojaReporte: rep.length ? hojaRep.nombre : '',
        cargado: `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}`,
        total: res.items.length, adendas: res.items.filter(i => i.tipo === 'Adenda').length,
        conDirector: cruzados, avisos: res.avisos.slice(0, 40), version: 1
      },
      items: res.items
    };
  }

  return { interpretar, MACROS, MODALIDADES, macroDe, colorSector, sectores, hito, norm, limpia, ROM };
})();
