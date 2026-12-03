/* Gantt de cartera DSI · interfaz */
{
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const hoyD = new Date();
const HOY = `${hoyD.getFullYear()}-${p2(hoyD.getMonth() + 1)}-${p2(hoyD.getDate())}`;
const ANIO_ACT = hoyD.getFullYear();
const ROM = CARTERA.ROM;
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const TIPOS_EV = [
  { k: 'Lanzamiento', a: 'LZ' }, { k: 'Market sounding', a: 'MS' }, { k: 'Rueda de negocios', a: 'RN' },
  { k: 'Roadshow', a: 'RS' }, { k: 'Reuniones bilaterales', a: 'RB' }, { k: 'Viaje de promoción', a: 'VP' }, { k: 'Otro', a: 'EV' }];
const abrev = t => (TIPOS_EV.find(x => x.k === t) || { a: 'EV' }).a;
const ZOOM = [7, 9, 11, 14, 18, 24, 32, 44, 64, 90];
const MES_DESDE = 44; // desde esta escala (px por mes) la regla muestra meses
const { fmtM, fmtF, color } = EXPORTAR;
const SIN_DIR = 'Sin director asignado';

const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento local */ } }
};
const S = Object.assign({
  anio: String(hoyD.getMonth() >= 9 ? ANIO_ACT + 1 : ANIO_ACT), orden: 'inicio', sect: [], sub: false, dir: '', tipo: '', fase: '',
  adendas: true, q: '', vista: 'gantt', ppm: innerWidth < 700 ? 9 : 14, col: []
}, LS.get('gantt-ui') || {}, { q: '' });

let DATA = null, ITEMS = [], NOTAS = [], AJ = { directores: {} }, R = { y0: 2025, y1: 2030 };
const PERM = { cartera: true, notas: true };
const NOMBRES = {};

/* ---------- Utilidades ---------- */
function titulo(s) {
  const men = new Set(['de', 'del', 'la', 'las', 'los', 'y']);
  return String(s || '').toLowerCase().split(' / ').map(p => p.split(' ').map((w, i) => (i && men.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ')).join(' / ');
}
function dirCorto(s) {
  if (!s) return '';
  return titulo(s).split(' / ').map(n => { const w = n.split(' ').filter(x => !['de', 'del', 'la', 'las', 'los', 'y'].includes(x)); return w.length >= 3 ? `${w[0]} ${w[w.length - 2]}` : w.join(' '); }).join(' / ');
}
function X(f) {
  const [y, m, d] = f.split('-').map(Number);
  return ((y - R.y0) * 12 + (m - 1) + (d - 1) / new Date(y, m, 0).getDate()) * S.ppm;
}
function fechaEn(px) {
  const mt = Math.max(0, Math.min((R.y1 - R.y0 + 1) * 12 - 0.01, px / S.ppm));
  const y = R.y0 + Math.floor(mt / 12), m = Math.floor(mt % 12) + 1, dim = new Date(y, m, 0).getDate();
  return `${y}-${p2(m)}-${p2(1 + Math.floor((mt % 1) * dim))}`;
}
const enAnio = (f, Y) => !!f && (Y === 'todos' || f.startsWith(Y + '-'));
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 4200); }
const tipoLargo = it => it.tipo === 'Adenda' ? 'Adenda' : `${it.tipo === 'Privada' ? 'Iniciativa privada' : it.tipo === 'Estatal' ? 'Iniciativa estatal' : 'Iniciativa'}${it.modalidad ? ' · ' + it.modalidad : ''}${it.activos ? ' (Proyectos en Activos)' : ''}`;
const pref = it => (it.tipo === 'Privada' ? 'DI ' : it.tipo === 'Adenda' ? '' : 'Conv. ');

/* ---------- Almacenamiento: base de datos del artifact o, sin ella, este navegador ---------- */
const Store = {
  db: null, user: null, uid: null,
  async init() {
    const C = window.claude;
    if (C && typeof C.use === 'function') {
      try { this.db = await C.use('db'); } catch (e) { this.db = null; }
      try { this.user = await C.use('user'); } catch (e) { this.user = null; }
      if (this.user) {
        try { this.uid = await this.user.id(); } catch (e) { /* sin id */ }
        try { if ((await this.user.canEdit()) === false) PERM.cartera = false; } catch (e) { /* sin dato */ }
        try { if ((await this.user.can('data.write')) === false) { PERM.notas = false; PERM.cartera = false; } } catch (e) { /* sin dato */ }
      }
    }
    return !!this.db;
  },
  base: null,
  async escuchar() {
    if (!this.db) {
      // Sin base del artifact (GitHub Pages o prueba local): la base publicada es datos/cartera.js;
      // lo cargado o anotado en este navegador se superpone hasta que se publique una base nueva.
      const B = this.base = await cargarBase();
      const loc = LS.get('gantt-cartera'), bc = B && B.cartera;
      const usarLocal = loc && (!bc || String((loc.meta || {}).cargado || '') > String((bc.meta || {}).cargado || ''));
      alAjustes(ajustesLocales()); alNotas(notasLocales()); alCartera(usarLocal ? loc : bc || null);
      return;
    }
    let listo = false;
    const t = setTimeout(() => { if (!listo) $('#fuente').textContent = 'No se pudo conectar con la base de datos todavía; los datos pueden estar desactualizados.'; }, 10000);
    this.db.doc('cartera/actual').onSnapshot(s => { if (!s.metadata.fromCache) { listo = true; clearTimeout(t); } alCartera(s.exists ? s.data() : null, !listo); }, e => { clearTimeout(t); errorDb(e); });
    this.db.collection('notas').onSnapshot(qs => alNotas(qs.docs.map(d => Object.assign({}, d.data(), { id: d.id }))), errorDb);
    this.db.doc('ajustes/directores').onSnapshot(s => alAjustes(s.exists ? s.data() : null), errorDb);
  },
  async guardarCartera(nuevo) {
    if (!this.db) { const prev = LS.get('gantt-cartera'); if (prev) LS.set('gantt-cartera-anterior', prev); LS.set('gantt-cartera', nuevo); alCartera(nuevo); return; }
    if (DATA) await this.db.doc('cartera/anterior').set(JSON.parse(JSON.stringify(DATA)));
    await this.db.doc('cartera/actual').set(nuevo);
  },
  async guardarNota(n) {
    const id = n.id || 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const d = Object.assign({}, n); delete d.id;
    if (!this.db) { const l = (LS.get('gantt-notas') || []).filter(x => x.id !== id); l.push(Object.assign(d, { id })); LS.set('gantt-notas', l); alNotas(notasLocales()); return; }
    await this.db.collection('notas').doc(id).set(d);
  },
  async borrarNota(id) {
    if (!this.db) {
      LS.set('gantt-notas', (LS.get('gantt-notas') || []).filter(x => x.id !== id));
      LS.set('gantt-notas-borradas', [...new Set((LS.get('gantt-notas-borradas') || []).concat(id))]);
      alNotas(notasLocales()); return;
    }
    await this.db.collection('notas').doc(id).delete();
  },
  async guardarAjustes(a) {
    if (!this.db) { LS.set('gantt-ajustes', a); alAjustes(ajustesLocales()); return; }
    await this.db.doc('ajustes/directores').set(a);
  }
};
function cargarBase() {
  return new Promise(res => {
    const s = document.createElement('script');
    s.src = 'datos/cartera.js?v=' + Date.now();
    s.onload = () => res(window.CARTERA_BASE || null);
    s.onerror = () => res(null);
    document.head.append(s);
  });
}
function notasLocales() {
  const B = Store.base, borradas = new Set(LS.get('gantt-notas-borradas') || []), m = new Map();
  ((B && B.notas) || []).forEach(n => { if (n && !borradas.has(n.id)) m.set(n.id, n); });
  (LS.get('gantt-notas') || []).forEach(n => { if (n) m.set(n.id, n); });
  return [...m.values()];
}
function ajustesLocales() {
  const B = Store.base;
  return { directores: Object.assign({}, B && B.ajustes && B.ajustes.directores, (LS.get('gantt-ajustes') || {}).directores) };
}
function errorDb(e) { if (e && e.code !== 'revoked') toast('No se pudo leer la base de datos (' + (e.code || 'error') + ').'); }
function errorEscritura(e) {
  const c = e && e.code;
  if (c === 'invalid_argument') return 'No tiene permiso para guardar cambios en esta herramienta. Pida acceso de colaborador o editor.';
  if (c === 'quota_exceeded') return 'La base de datos llegó a su límite. Elimine notas antiguas e intente de nuevo.';
  return 'No se pudo guardar (' + (c || e?.message || 'error') + '). Intente de nuevo.';
}

/* ---------- Datos ---------- */
function alCartera(d) { DATA = d && Array.isArray(d.items) ? d : null; preparar(); render(true); }
function alNotas(l) {
  NOTAS = (l || []).filter(n => n && n.fecha);
  const ids = [...new Set(NOTAS.map(n => n.autor).filter(a => a && !(a in NOMBRES)))];
  if (ids.length && Store.user && Store.user.profiles) {
    Store.user.profiles(ids).then(ps => { ids.forEach(i => { NOMBRES[i] = (ps && ps[i] && ps[i].name) || ''; }); renderAgenda(filtrar()); }).catch(() => {});
  }
  render();
}
function alAjustes(a) { AJ = a && a.directores ? a : { directores: {} }; preparar(); render(); }

function preparar() {
  if (!DATA) { ITEMS = []; return; }
  ITEMS = DATA.items.map(it => {
    const m = AJ.directores[it.id];
    // Sector = columna «Subsector» del Excel, sin agrupar (también corrige datos guardados con la agrupación anterior)
    return Object.assign({}, it, { macro: CARTERA.macroDe(it.subsector) }, m ? { director: m, dirManual: true } : {});
  });
  CARTERA.sectores(ITEMS);
  S.sub = false;
  S.sect = S.sect.filter(k => CARTERA.MACROS.some(m => m.k === k));
  const ys = ITEMS.flatMap(i => [i.ini && i.ini.f, i.fin && i.fin.f]).filter(Boolean).map(f => +f.slice(0, 4));
  R.y0 = Math.max(ANIO_ACT - 3, Math.min(ANIO_ACT, ...ys));
  R.y1 = Math.max(2030, ...ys);
  // Años
  const anios = ['todos']; for (let y = ANIO_ACT; y <= R.y1; y++) anios.push(String(y));
  if (!anios.includes(S.anio)) S.anio = 'todos';
  $('#sAnio').innerHTML = anios.map(a => `<button type="button" data-a="${a}" aria-pressed="${a === S.anio}">${a === 'todos' ? 'Todos' : a}</button>`).join('');
  // Directores y fases
  const dirs = [...new Set(ITEMS.flatMap(i => (i.director ? i.director.split(' / ') : [])))].sort((a, b) => a.localeCompare(b, 'es'));
  $('#sDir').innerHTML = `<option value="">Todos</option>${dirs.map(d => `<option value="${esc(d)}">${esc(titulo(d))}</option>`).join('')}<option value="${SIN_DIR}">${SIN_DIR}</option>`;
  $('#sDir').value = S.dir;
  const fases = [...new Set(ITEMS.map(i => i.fase).filter(Boolean))].sort();
  $('#sFase').innerHTML = `<option value="">Todas</option>${fases.map(f => `<option>${esc(f)}</option>`).join('')}`;
  $('#sFase').value = S.fase;
  $('#cSect').innerHTML = CARTERA.MACROS.map(m => `<button type="button" class="chip" style="--c:${m.c}" data-s="${esc(m.k)}" aria-pressed="${S.sect.includes(m.k)}"><i></i>${esc(m.k)}</button>`).join('');
}

function rango(it) {
  const s = it.ini ? it.ini.f : it.fin ? it.fin.f : null, e = it.fin ? it.fin.f : s;
  return s ? (s <= e ? [s, e] : [e, s]) : null;
}
function filtrar() {
  const Y = S.anio, q = CARTERA.norm(S.q);
  return ITEMS.filter(it => {
    if (!S.adendas && it.tipo === 'Adenda') return false;
    if (S.sect.length && !S.sect.includes(it.macro)) return false;
    if (S.dir && (S.dir === SIN_DIR ? !!it.director : !(it.director || '').split(' / ').includes(S.dir))) return false;
    if (S.tipo && it.tipo !== S.tipo) return false;
    if (S.fase && it.fase !== S.fase) return false;
    if (q && !CARTERA.norm([it.nombre, it.nombreLargo, it.subsector, it.regiones, it.eptp, it.titular, it.director, it.cod].join(' ')).includes(q)) return false;
    if (Y !== 'todos') { const r = rango(it); if (!r || r[1] < Y + '-01-01' || r[0] > Y + '-12-31') return false; }
    return true;
  });
}
function agrupar(lista, orden = S.orden) {
  const k = it => (it.ini ? it.ini.f : it.fin ? it.fin.f : '9999');
  const porIni = (a, b) => k(a).localeCompare(k(b)) || (a.fin ? a.fin.f : '9999').localeCompare(b.fin ? b.fin.f : '9999') || a.nombre.localeCompare(b.nombre, 'es');
  const porFin = (a, b) => (a.fin ? a.fin.f : '9999').localeCompare(b.fin ? b.fin.f : '9999') || porIni(a, b);
  const porMonto = (a, b) => (b.monto || 0) - (a.monto || 0) || porIni(a, b);
  const sector = it => it.macro;
  let grupo = null, cmp = porIni, ordGr = null;
  const suma = g => g.items.reduce((a, i) => a + (i.monto || 0), 0);
  const ordMacro = (a, b) => { const ia = CARTERA.MACROS.findIndex(m => m.k === a.k), ib = CARTERA.MACROS.findIndex(m => m.k === b.k); return ia - ib || a.k.localeCompare(b.k, 'es'); };
  switch (orden) {
    case 'adj': cmp = porFin; break;
    case 'monto': cmp = porMonto; break;
    case 'sector': grupo = sector; cmp = porIni; ordGr = ordMacro; break;
    case 'sector-monto': grupo = sector; cmp = porMonto; ordGr = (a, b) => suma(b) - suma(a); break;
    case 'director': grupo = it => (it.director ? titulo(it.director) : SIN_DIR); cmp = porIni; ordGr = (a, b) => (a.k === SIN_DIR) - (b.k === SIN_DIR) || a.k.localeCompare(b.k, 'es'); break;
  }
  if (!grupo) return [{ k: null, items: lista.slice().sort(cmp) }];
  const m = new Map();
  lista.forEach(it => { const g = grupo(it); if (!m.has(g)) m.set(g, []); m.get(g).push(it); });
  return [...m].map(([g, items]) => ({ k: g, macro: orden === 'director' ? null : g, items: items.sort(cmp) })).sort(ordGr);
}
const colorGrupo = g => (g.macro ? color(g.macro) : g.items[0] && S.orden !== 'director' ? color(g.items[0].macro) : '#575756');
function notasDe(pid) { return NOTAS.filter(n => (n.pid || '') === pid).sort((a, b) => a.fecha.localeCompare(b.fecha)); }

/* ---------- Render ---------- */
let primerRender = true;
function render(desplazar) {
  if (!DATA) { renderVacio(); return; }
  const lista = filtrar(), grupos = agrupar(lista);
  renderFuente();
  renderKpis(lista);
  renderLeyenda(lista);
  $('#gwrap').hidden = S.vista !== 'gantt'; $('#pista').hidden = S.vista !== 'gantt'; $('#zoom').hidden = S.vista !== 'gantt';
  $('#lista').hidden = S.vista !== 'lista';
  if (S.vista === 'gantt') renderGantt(grupos); else renderLista(grupos);
  renderTri(lista);
  renderAgenda(lista);
  renderControles();
  LS.set('gantt-ui', Object.assign({}, S, { q: '' }));
  if ((desplazar || primerRender) && S.vista === 'gantt') { primerRender = false; centrar(); }
}
function centrar() {
  const w = $('#gwrap'), lw = $('#gantt .gl') ? $('#gantt .gl').offsetWidth : 0;
  const objetivo = S.anio === 'todos' ? X(HOY) - 3 * S.ppm : X(S.anio + '-01-01') - 2 * S.ppm;
  const visible = w.clientWidth - lw;
  w.scrollLeft = Math.max(0, S.anio === 'todos' ? objetivo - visible * 0.15 : objetivo - Math.max(0, (visible - 12 * S.ppm) / 2.5));
}
function renderVacio() {
  $('#kpis').innerHTML = ''; $('#leyenda').innerHTML = ''; $('#tri').innerHTML = ''; $('#agenda').innerHTML = '';
  $('#fuente').textContent = 'Aún no se ha cargado la cartera.';
  $('#gantt').innerHTML = `<div class="vacio"><h2>Cargue el Excel de cartera</h2><p>Use «Actualizar con nuevo Excel» y elija el archivo tal como lo envía el área (por ejemplo, «Cartera ProInversión 2026 - 2030.xlsx»).${PERM.cartera ? '' : '<br>Solo quien edita esta herramienta puede cargar la cartera.'}</p></div>`;
  $('#lista').innerHTML = '';
}
function renderFuente() {
  const m = DATA.meta || {};
  $('#fuente').innerHTML = `Fuente: <b>${esc(m.archivo || 'Excel de cartera')}</b> · hoja «${esc(m.hoja)}» · actualizado el ${esc(fmtF((m.cargado || '').slice(0, 10)))} ${esc((m.cargado || '').slice(11))} · ${m.total} registros, ${m.conDirector} con director identificado`;
  $('#pie').innerHTML = `Montos en millones de US$ (monto de proyecto: CAPEX + OPEX). ${Store.db ? 'Las notas y eventos se guardan en la base compartida de esta herramienta.' : Store.base ? 'Datos publicados: los cambios y notas nuevas se guardan solo en este navegador hasta que se publique una nueva base de datos («Descargar base de datos»).' : 'Modo local: las notas se guardan solo en este navegador.'}`;
  $('#bCargar').hidden = !PERM.cartera;
  $('#bBase').hidden = !!Store.db;
  $('#bNota').disabled = !PERM.notas;
}
function renderKpis(l) {
  const Y = S.anio, per = Y === 'todos' ? `${ANIO_ACT}–${R.y1}` : Y;
  const proys = l.filter(i => i.tipo !== 'Adenda'), ads = l.length - proys.length;
  const est = proys.filter(i => i.tipo === 'Estatal').length, pri = proys.filter(i => i.tipo === 'Privada').length;
  const monto = l.reduce((a, i) => a + (i.monto || 0), 0);
  const ini = l.filter(i => enAnio(i.ini && i.ini.f, Y));
  const adj = l.filter(i => enAnio(i.fin && i.fin.f, Y));
  const ids = new Set(l.map(i => i.id));
  const ev = NOTAS.filter(n => (Y === 'todos' ? n.fecha >= ANIO_ACT + '' : enAnio(n.fecha, Y)) && (!n.pid || ids.has(n.pid))).length;
  const k = (v, t, cls = '') => `<div class="kpi ${cls}"><span class="v">${v}</span><span class="l">${t}</span></div>`;
  $('#kpis').innerHTML =
    k(`${proys.length}${ads ? ` <small>+ ${ads} adendas</small>` : ''}`, `${Y === 'todos' ? 'Proyectos en cartera' : 'Proyectos en transacción durante ' + Y} · ${est} estatales, ${pri} privados`) +
    k(`US$ ${fmtM(monto / 1000)} <small>mil MM</small>`, 'Monto de proyecto (CAPEX + OPEX)') +
    k(ini.length, `Inician transacción en ${per} · US$ ${fmtM(ini.reduce((a, i) => a + (i.monto || 0), 0))} MM`) +
    k(adj.length, `Adjudicaciones previstas en ${per} · US$ ${fmtM(adj.reduce((a, i) => a + (i.monto || 0), 0))} MM`, 'r') +
    k(ev, `Eventos y notas de promoción en ${per}`);
}
function renderLeyenda(l) {
  const usados = new Set(l.map(i => i.macro));
  $('#leyenda').innerHTML = CARTERA.MACROS.filter(m => usados.has(m.k)).map(m => `<span><i class="s" style="--c:${m.c}"></i>${esc(m.k)}</span>`).join('') +
    `<span><i class="ms ini" style="position:relative;top:auto;margin:0"></i>Inicio de transacción (Convocatoria / DI)</span><span><i class="ms ad" style="position:relative;top:auto;margin:0"></i>Adjudicación directa</span><span><i class="ms ac" style="position:relative;top:auto;margin:0"></i>Adjudicación por concurso</span><span><b class="ev" style="position:relative;top:auto;margin:0">RS</b>Evento DSI</span>`;
}
function tipTexto(it) {
  return [it.nombre, tipoLargo(it), `Inicio de transacción: ${it.ini ? it.ini.l : 'sin fecha'}`, it.ad ? `Adjudicación directa: ${it.ad.l}` : '', it.ac ? `Adjudicación por concurso: ${it.ac.l}` : '',
    `Director: ${it.director ? titulo(it.director) : SIN_DIR}`, `Monto de proyecto: US$ ${fmtM(it.monto)} MM`, `Fase: ${it.fase || '—'}`].filter(Boolean).join('\n');
}
function eventosFila(pid) {
  return notasDe(pid).map(n => {
    const x = X(n.fecha);
    const r = n.hasta && n.hasta > n.fecha ? `<i class="ev-r" style="left:${x}px;width:${Math.max(2, X(n.hasta) - x)}px"></i>` : '';
    return `${r}<button type="button" class="ev" data-nota="${esc(n.id)}" style="left:${x}px" data-tip="${esc(`${n.tipo}: ${n.titulo}\n${fmtF(n.fecha)}${n.hasta && n.hasta !== n.fecha ? ' – ' + fmtF(n.hasta) : ''}${n.lugar ? ' · ' + n.lugar : ''}`)}" aria-label="${esc(n.tipo + ': ' + n.titulo)}">${esc(abrev(n.tipo))}</button>`;
  }).join('');
}
function filaGantt(it) {
  const c = color(it.macro), a = it.ini ? X(it.ini.f) : null, b = it.fin ? X(it.fin.f) : null, tip = esc(tipTexto(it));
  let t = '';
  if (a != null && b != null) t += `<i class="bar" style="left:${Math.min(a, b)}px;width:${Math.max(4, Math.abs(b - a))}px;--c:${c}" data-tip="${tip}"></i>`;
  if (it.ini) t += `<i class="ms ini" style="left:${a}px" data-tip="${tip}"></i><span class="lb${it.ini.p === 'd' ? ' ex' : ''}" style="right:calc(100% - ${a - 12}px)">${esc(pref(it) + it.ini.c)}</span>`;
  if (it.ad) t += `<i class="ms ad" style="left:${X(it.ad.f)}px" data-tip="${tip}"></i>`;
  if (it.ac) t += `<i class="ms ac" style="left:${X(it.ac.f)}px" data-tip="${tip}"></i>`;
  if (it.fin) {
    const lab = it.ad && it.ac ? `AD ${it.ad.c} · AC ${it.ac.c}` : `${it.ad ? 'AD' : 'AC'} ${it.fin.c}`;
    t += `<span class="lb${it.fin.p === 'd' ? ' ex' : ''}" style="left:${b + 13}px">${esc(lab)}</span>`;
  }
  t += eventosFila(it.id);
  const dir = it.director ? esc(dirCorto(it.director)) : `<span class="sd">${SIN_DIR}</span>`;
  return `<div class="gr"><div class="gl" style="--c:${c}"><button class="nm" type="button" data-ficha="${esc(it.id)}" title="${esc(it.nombre)}">${esc(it.nombre)}</button><div class="mt">${esc(it.subsector)} · ${dir} · <b>US$ ${fmtM(it.monto)} MM</b></div></div><div class="gt" data-pid="${esc(it.id)}">${t}</div></div>`;
}
function renderGantt(grupos) {
  const g = $('#gantt'), meses = (R.y1 - R.y0 + 1) * 12, tw = meses * S.ppm;
  g.style.setProperty('--tw', tw + 150 + 'px');
  const porMes = S.ppm >= MES_DESDE;
  g.style.setProperty('--q', (porMes ? S.ppm : 3 * S.ppm) + 'px');
  g.style.setProperty('--y', 12 * S.ppm + 'px');
  let h = '<div class="gh"><div class="gl">Proyecto · sector · director · monto</div><div class="gt">';
  for (let y = R.y0; y <= R.y1; y++) {
    const on = String(y) === S.anio;
    h += `<div class="yr${on ? ' on' : ''}" style="left:${(y - R.y0) * 12 * S.ppm}px;width:${12 * S.ppm}px">${y}</div>`;
    if (porMes) {
      for (let k = 0; k < 12; k++) h += `<div class="qt${on ? ' on' : ''}${k % 3 ? '' : ' qs'}" style="left:${((y - R.y0) * 12 + k) * S.ppm}px;width:${S.ppm}px" title="${MESES[k]} de ${y} · ${ROM[Math.floor(k / 3)]} Trim.">${k % 3 ? '' : `<b>${ROM[k / 3]}</b>`}${MESES[k].slice(0, 3)}</div>`;
    } else {
      for (let k = 0; k < 4; k++) h += `<div class="qt${on ? ' on' : ''}" style="left:${((y - R.y0) * 12 + k * 3) * S.ppm}px;width:${3 * S.ppm}px">${3 * S.ppm >= 54 ? ROM[k] + ' Trim.' : ROM[k]}</div>`;
    }
  }
  h += '</div></div><div class="gb">';
  if (S.anio !== 'todos') h += `<div class="capa anio" style="left:calc(var(--lw) + ${(+S.anio - R.y0) * 12 * S.ppm}px);width:${12 * S.ppm}px"></div>`;
  h += `<div class="capa grid" style="left:var(--lw);width:${tw}px"></div><div class="capa grid y" style="left:var(--lw);width:${tw}px"></div>`;
  const xh = X(HOY);
  if (xh >= 0 && xh <= tw) h += `<div class="capa hoy" style="left:calc(var(--lw) + ${xh}px)"><span>Hoy</span></div>`;
  h += `<div class="gr gen"><div class="gl" style="--c:var(--rojo)"><span class="nm">Agenda DSI</span><div class="mt">Eventos generales, sin proyecto asociado</div></div><div class="gt" data-pid="">${eventosFila('')}</div></div>`;
  let n = 0;
  grupos.forEach(gr => {
    if (gr.k) {
      const col = S.col.includes(gr.k), suma = gr.items.reduce((a, i) => a + (i.monto || 0), 0);
      h += `<div class="gg${col ? ' col' : ''}"><button class="gl" type="button" data-grupo="${esc(gr.k)}" style="--c:${colorGrupo(gr)}" aria-expanded="${!col}"><i></i><span>${esc(gr.k)}</span><small>${gr.items.length} · US$ ${fmtM(suma)} MM</small></button></div>`;
      if (col) return;
    }
    gr.items.forEach(it => { h += filaGantt(it); n++; });
  });
  if (!grupos.some(x => x.items.length)) h += `<div class="vacio"><h2>No hay proyectos para esta vista</h2><p>Ningún proyecto entra ni está en transacción con los filtros elegidos. Pruebe con otro año o limpie los filtros.</p></div>`;
  g.innerHTML = h + '</div>';
}
function hitosLista(it) {
  const li = (cls, et, h, raw) => `<li><i class="ms ${cls}"></i><span>${et}: <b>${h ? esc(h.l) : raw ? `«${esc(raw)}» (sin interpretar)` : '—'}</b></span></li>`;
  return `<ul class="hitos">${li('ini', it.tipo === 'Privada' ? 'Declaratoria de Interés' : 'Convocatoria', it.ini, it.convR)}${it.ad || it.adR ? li('ad', 'Adjudicación directa', it.ad, it.adR) : ''}${li('ac', 'Adjudicación por concurso', it.ac, it.acR)}</ul>`;
}
function renderLista(grupos) {
  let h = '';
  grupos.forEach(gr => {
    if (gr.k) h += `<h3 style="--c:${colorGrupo(gr)}"><i></i>${esc(gr.k)} <small>${gr.items.length} · US$ ${fmtM(gr.items.reduce((a, i) => a + (i.monto || 0), 0))} MM</small></h3>`;
    gr.items.forEach(it => {
      const nn = notasDe(it.id).length;
      h += `<button type="button" class="card" style="--c:${color(it.macro)}" data-ficha="${esc(it.id)}"><h4>${esc(it.nombre)}</h4><div class="mt">${esc(it.subsector)} · ${esc(it.tipo)} · <b>US$ ${fmtM(it.monto)} MM</b><br>${it.director ? esc(titulo(it.director)) : `<span class="sd">${SIN_DIR}</span>`}${nn ? ` · ${nn} ${nn === 1 ? 'evento' : 'eventos'}` : ''}</div>${hitosLista(it)}</button>`;
    });
  });
  $('#lista').innerHTML = h || '<div class="vacio"><h2>No hay proyectos para esta vista</h2><p>Pruebe con otro año o limpie los filtros.</p></div>';
}
function renderTri(l) {
  const Y = S.anio, box = $('#tri');
  const ent = (it, t, h) => `<li><button type="button" data-ficha="${esc(it.id)}"><i class="ms ${t}"></i><span>${esc(it.nombre)} <small style="color:var(--ink2)">${t === 'ini' ? (it.tipo === 'Privada' ? 'DI' : 'Conv.') : t.toUpperCase()} · ${esc(h.l)}</small></span></button></li>`;
  if (Y === 'todos') {
    $('#tTri').textContent = 'Hitos por año';
    $('#pTri').textContent = 'Inicios de transacción y adjudicaciones previstas en cada año, con los filtros activos. Elija un año para ver el detalle por trimestre.';
    box.className = 'tri cinco';
    let h = '';
    for (let y = ANIO_ACT; y <= Math.min(R.y1, ANIO_ACT + 4); y++) {
      const ys = String(y), ini = l.filter(i => enAnio(i.ini && i.ini.f, ys)), adj = l.filter(i => enAnio(i.fin && i.fin.f, ys));
      h += `<div class="tq"><h3>${y}</h3><ul><li><button type="button" data-anio="${y}"><i class="ms ini"></i><span><b>${ini.length}</b> inician transacción</span></button></li><li><button type="button" data-anio="${y}"><i class="ms ac"></i><span><b>${adj.length}</b> adjudicaciones · US$ ${fmtM(adj.reduce((a, i) => a + (i.monto || 0), 0))} MM</span></button></li></ul></div>`;
    }
    box.innerHTML = h;
    return;
  }
  $('#tTri').textContent = `Hitos por trimestre · ${Y}`;
  $('#pTri').textContent = 'Inicios de transacción (◆) y adjudicaciones (● directa, ★ por concurso) previstas en el año elegido.';
  const cols = [[], [], [], []], anual = [];
  l.forEach(it => [['ini', it.ini], ['ad', it.ad], ['ac', it.ac]].forEach(([t, h]) => {
    if (!h || !enAnio(h.f, Y)) return;
    if (h.p === 'y' || h.p === 's') anual.push([it, t, h]);
    else cols[Math.floor((+h.f.slice(5, 7) - 1) / 3)].push([it, t, h]);
  }));
  const lista = arr => arr.length ? `<ul>${arr.sort((a, b) => a[2].f.localeCompare(b[2].f)).map(e => ent(...e)).join('')}</ul>` : '<p class="nada">Sin hitos en este periodo.</p>';
  box.className = anual.length ? 'tri cinco' : 'tri';
  box.innerHTML = cols.map((c, i) => `<div class="tq"><h3>${ROM[i]} Trim. ${Y}<small>${c.length} hitos</small></h3>${lista(c)}</div>`).join('') +
    (anual.length ? `<div class="tq"><h3>Solo año ${Y}<small>sin trimestre definido</small></h3>${lista(anual)}</div>` : '');
}
function renderAgenda(l) {
  if (!DATA) return;
  const Y = S.anio, ids = new Set(l.map(i => i.id)), nombre = {};
  ITEMS.forEach(i => { nombre[i.id] = i.nombre; });
  const ns = NOTAS.filter(n => (Y === 'todos' ? true : enAnio(n.fecha, Y) || (n.hasta && n.fecha <= Y + '-12-31' && n.hasta >= Y + '-01-01')) && (!n.pid || ids.has(n.pid) || !nombre[n.pid]))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  $('#pAgenda').textContent = `Lanzamientos, market sounding, ruedas de negocios, roadshows, reuniones bilaterales y viajes de promoción${Y === 'todos' ? '' : ' de ' + Y}. ${Store.db ? 'Todo el equipo ve los mismos registros.' : 'En modo local, los registros quedan solo en este navegador.'}`;
  if (!ns.length) { $('#agenda').innerHTML = `<p class="nada" style="color:var(--ink2)">Aún no hay eventos registrados${Y === 'todos' ? '' : ' para ' + Y}. Use «+ Evento o nota» o haga clic en la línea de tiempo del proyecto.</p>`; return; }
  const meses = new Map();
  ns.forEach(n => { const k = n.fecha.slice(0, 7); if (!meses.has(k)) meses.set(k, []); meses.get(k).push(n); });
  $('#agenda').innerHTML = [...meses].map(([k, arr]) => `<div class="mes"><h3>${MESES[+k.slice(5) - 1]} de ${k.slice(0, 4)}</h3>${arr.map(n => `<div class="nota"><span class="f">${esc(fmtF(n.fecha).slice(0, 5))}${n.hasta && n.hasta !== n.fecha ? ' – ' + esc(fmtF(n.hasta).slice(0, 5)) : ''}</span><div><span class="t">${esc(n.tipo)}</span><b>${esc(n.titulo)}</b>${n.pid ? `<span class="p">${nombre[n.pid] ? `<button type="button" class="lnk" style="min-height:0;padding:0;text-align:left" data-ficha="${esc(n.pid)}">${esc(nombre[n.pid])}</button>` : '(proyecto que ya no está en la cartera)'}${n.lugar ? ' · ' + esc(n.lugar) : ''}</span>` : `<span class="p">General${n.lugar ? ' · ' + esc(n.lugar) : ''}</span>`}${n.detalle ? `<span class="d">${esc(n.detalle)}</span>` : ''}${n.autor && NOMBRES[n.autor] ? `<span class="p">Registrado por ${esc(NOMBRES[n.autor])}</span>` : ''}</div><button type="button" class="btn" data-nota="${esc(n.id)}">${PERM.notas ? 'Editar' : 'Ver'}</button></div>`).join('')}</div>`).join('');
}
function renderControles() {
  document.querySelectorAll('#sAnio button').forEach(b => b.setAttribute('aria-pressed', b.dataset.a === S.anio));
  document.querySelectorAll('#sVista button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.vista));
  document.querySelectorAll('#cSect .chip').forEach(b => b.setAttribute('aria-pressed', S.sect.includes(b.dataset.s)));
  $('#sOrden').value = S.orden; $('#kAdendas').checked = S.adendas; $('#sTipo').value = S.tipo;
  $('#sDir').value = S.dir; $('#sFase').value = S.fase;
  const n = (S.sect.length ? 1 : 0) + !!S.dir + !!S.tipo + !!S.fase + !S.adendas + !!S.q;
  $('#nFiltros').textContent = n ? n : '';
}

/* ---------- Ficha del proyecto ---------- */
function hitoCaja(cls, et, h, raw) {
  return `<div><span><i class="ms ${cls}"></i>${et}</span><b>${h ? esc(h.l) : raw ? `«${esc(raw)}»` : '—'}</b>${h && h.p !== 'd' ? `<span>Dato del Excel: «${esc(h.r)}»</span>` : h ? '<span>Fecha exacta</span>' : raw ? '<span>No se pudo interpretar</span>' : '<span>Sin dato en el Excel</span>'}</div>`;
}
function abrirFicha(id) {
  const it = ITEMS.find(i => i.id === id);
  if (!it) return;
  const c = color(it.macro), d = $('#dFicha'), ns = notasDe(it.id);
  const kv = (k, v) => (v || v === 0 ? `<dt>${k}</dt><dd>${v}</dd>` : '');
  const dirs = [...new Set(ITEMS.flatMap(i => (i.director ? i.director.split(' / ') : [])))].sort((a, b) => a.localeCompare(b, 'es'));
  d.innerHTML = `<div class="dh"><h2 id="fichaTit">${esc(it.nombre)}${it.nombreLargo && it.nombreLargo !== it.nombre ? `<span class="sub">${esc(it.nombreLargo)}</span>` : ''}</h2><button type="button" class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <div class="db">
    <div class="tags"><span class="tag" style="--c:${c}"><i></i>${esc(it.macro)}</span><span class="tag">${esc(tipoLargo(it))}</span>${it.fase ? `<span class="tag">Fase: ${esc(it.fase)}</span>` : ''}${it.origen ? `<span class="tag">${esc(it.origen)}</span>` : ''}</div>
    <div class="lin">${hitoCaja('ini', it.tipo === 'Privada' ? 'Declaratoria de Interés' : 'Convocatoria', it.ini, it.convR)}${hitoCaja('ad', 'Adjudicación directa', it.ad, it.adR)}${hitoCaja('ac', 'Adjudicación por concurso', it.ac, it.acR)}</div>
    <dl class="kv">
      <dt>Director de proyecto</dt><dd id="fDir">${it.director ? esc(titulo(it.director)) : `<span class="sd">${SIN_DIR}</span>`}${it.dirManual ? ' <small style="color:var(--ink2)">(asignado en esta herramienta)</small>' : it.cruce === 'aproximado' ? ' <small style="color:var(--ink2)">(cruce aproximado por nombre)</small>' : ''}${PERM.cartera ? ` <button type="button" class="lnk" id="bDir" style="min-height:0">Cambiar</button>` : ''}</dd>
      ${kv('Dirección', esc(titulo(it.direccion || '')))}
      ${kv('Titular (EPTP)', esc(it.eptp || it.titular))}
      ${kv('Regiones', esc(it.regiones))}
      ${kv('Monto de proyecto', `US$ ${fmtM(it.monto)} MM <small style="color:var(--ink2)">(CAPEX + OPEX)</small>`)}
      ${kv('Monto de inversión', it.minv != null ? `US$ ${fmtM(it.minv)} MM` : '')}
      ${kv('Plazo del contrato', it.plazo ? esc(it.plazo) + ' años' : '')}
      ${kv('Componentes', it.componentes ? esc(it.componentes.join(' · ')) : it.num > 1 ? `Agrupa ${it.num} proyectos` : '')}
      ${kv('Código Vertix', esc(it.cod))}
      ${kv('Origen en el Excel', `Bloque «${esc(it.seccion)}», fila ${it.fila}`)}
    </dl>
    <h3 style="margin:0 0 6px;font-size:17px">Eventos y notas de este proyecto</h3>
    ${ns.length ? ns.map(n => `<div class="nota"><span class="f">${esc(fmtF(n.fecha))}</span><div><span class="t">${esc(n.tipo)}</span><b>${esc(n.titulo)}</b>${n.lugar ? `<span class="p">${esc(n.lugar)}</span>` : ''}${n.detalle ? `<span class="d">${esc(n.detalle)}</span>` : ''}</div><button type="button" class="btn" data-nota="${esc(n.id)}">${PERM.notas ? 'Editar' : 'Ver'}</button></div>`).join('') : '<p style="color:var(--ink2);margin:0">Aún no hay eventos ni notas.</p>'}
  </div>
  <div class="df"><button type="button" class="btn" data-cerrar>Cerrar</button>${PERM.notas ? `<button type="button" class="btn pri" id="bNotaFicha">+ Evento o nota</button>` : ''}</div>`;
  d.querySelectorAll('[data-cerrar]').forEach(b => b.onclick = () => d.close());
  const bn = d.querySelector('#bNotaFicha');
  if (bn) bn.onclick = () => { d.close(); abrirNota({ pid: it.id, fecha: HOY > (it.ini ? it.ini.f : '') ? HOY : it.ini.f }); };
  const bd = d.querySelector('#bDir');
  if (bd) bd.onclick = () => {
    $('#fDir').innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:6px"><input type="text" id="tDir" list="lDir" value="${esc(it.director || '')}" style="flex:1 1 220px" aria-label="Director de proyecto"><datalist id="lDir">${dirs.map(x => `<option value="${esc(x)}">`).join('')}</datalist><button type="button" class="btn pri" id="gDir">Guardar</button>${it.dirManual ? '<button type="button" class="btn" id="rDir">Volver al dato del Excel</button>' : ''}</div>`;
    const guardar = async v => {
      const a = { directores: Object.assign({}, AJ.directores) };
      if (v) a.directores[it.id] = v; else delete a.directores[it.id];
      try { await Store.guardarAjustes(a); toast('Director actualizado.'); d.close(); } catch (e) { toast(errorEscritura(e)); }
    };
    $('#gDir').onclick = () => guardar(CARTERA.limpia($('#tDir').value).toUpperCase());
    if ($('#rDir')) $('#rDir').onclick = () => guardar('');
  };
  d.showModal();
}

/* ---------- Eventos y notas ---------- */
function abrirNota(n) {
  n = n || {};
  const d = $('#dNota'), existe = !!n.id, soloVer = !PERM.notas;
  const proys = ITEMS.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  d.innerHTML = `<form method="dialog" id="fNota"><div class="dh"><h2 id="notaTit">${existe ? (soloVer ? 'Evento o nota' : 'Editar evento o nota') : 'Nuevo evento o nota'}<span class="sub">Lanzamiento, market sounding, rueda de negocios, roadshow, reuniones bilaterales, viaje de promoción u otra nota.</span></h2><button type="button" class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <div class="db"><div class="form">
    <label>Tipo<select id="nTipo">${TIPOS_EV.map(t => `<option${t.k === (n.tipo || 'Lanzamiento') ? ' selected' : ''}>${esc(t.k)}</option>`).join('')}</select></label>
    <label>Proyecto<select id="nPid"><option value="">General (sin proyecto)</option>${proys.map(p => `<option value="${esc(p.id)}"${p.id === n.pid ? ' selected' : ''}>${esc(p.nombre)}</option>`).join('')}</select></label>
    <label>Fecha<input type="date" id="nFecha" required value="${esc(n.fecha || HOY)}"></label>
    <label>Hasta (opcional)<input type="date" id="nHasta" value="${esc(n.hasta || '')}"></label>
    <label class="w">Título<input type="text" id="nTitulo" required maxlength="140" value="${esc(n.titulo || '')}" placeholder="Ej.: Roadshow en Madrid y Londres"></label>
    <label class="w">Lugar<input type="text" id="nLugar" maxlength="120" value="${esc(n.lugar || '')}" placeholder="Ciudad, país o sede"></label>
    <label class="w">Detalle<textarea id="nDetalle" maxlength="2000" placeholder="Objetivo, inversionistas invitados, responsables, pendientes…">${esc(n.detalle || '')}</textarea></label>
    <p id="nErr" class="aviso err w" hidden></p>
  </div></div>
  <div class="df">${existe && !soloVer ? '<button type="button" class="btn" id="nBorrar" style="margin-right:auto">Eliminar</button>' : ''}<button type="button" class="btn" data-cerrar>${soloVer ? 'Cerrar' : 'Cancelar'}</button>${soloVer ? '' : '<button type="submit" class="btn pri">Guardar</button>'}</div></form>`;
  if (soloVer) d.querySelectorAll('input,select,textarea').forEach(x => { x.disabled = true; });
  d.querySelectorAll('[data-cerrar]').forEach(b => b.onclick = () => d.close());
  const err = t => { const p = $('#nErr'); p.textContent = t; p.hidden = !t; };
  $('#fNota').onsubmit = async e => {
    e.preventDefault();
    const fecha = $('#nFecha').value, hasta = $('#nHasta').value, tit = CARTERA.limpia($('#nTitulo').value);
    if (!fecha) return err('Indique la fecha.');
    if (!tit) return err('Escriba un título.');
    if (hasta && hasta < fecha) return err('La fecha «Hasta» no puede ser anterior a la fecha de inicio.');
    const d2 = new Date(), ahora = `${HOY} ${p2(d2.getHours())}:${p2(d2.getMinutes())}`;
    const obj = { id: n.id, tipo: $('#nTipo').value, pid: $('#nPid').value, fecha, hasta: hasta || '', titulo: tit, lugar: CARTERA.limpia($('#nLugar').value), detalle: $('#nDetalle').value.trim(), autor: n.autor || Store.uid || '', creado: n.creado || ahora, editado: ahora };
    const btn = d.querySelector('[type=submit]'); btn.disabled = true;
    try { await Store.guardarNota(obj); d.close(); toast('Evento guardado.'); } catch (x) { err(errorEscritura(x)); btn.disabled = false; }
  };
  const bb = $('#nBorrar');
  if (bb) bb.onclick = async () => {
    if (bb.dataset.ok !== '1') { bb.dataset.ok = '1'; bb.textContent = '¿Eliminar? Confirme'; bb.style.borderColor = 'var(--rojo)'; bb.style.color = 'var(--rojo)'; return; }
    try { await Store.borrarNota(n.id); d.close(); toast('Evento eliminado.'); } catch (x) { err(errorEscritura(x)); }
  };
  d.showModal();
}

/* ---------- Carga de un nuevo Excel ---------- */
function diferencias(a, b) {
  const A = new Map(a.map(i => [i.id, i])), B = new Map(b.map(i => [i.id, i]));
  const nuevos = b.filter(i => !A.has(i.id)), retirados = a.filter(i => !B.has(i.id)), cambios = [];
  b.forEach(i => {
    const o = A.get(i.id); if (!o) return;
    const ch = [];
    [['ini', 'Inicio'], ['ad', 'AD'], ['ac', 'AC']].forEach(([k, n]) => { const x = o[k] ? o[k].l : '—', y = i[k] ? i[k].l : '—'; if (x !== y) ch.push(`${n}: ${x} → ${y}`); });
    if (Math.abs((o.monto || 0) - (i.monto || 0)) > 0.05) ch.push(`Monto: ${fmtM(o.monto)} → ${fmtM(i.monto)}`);
    if ((o.fase || '') !== (i.fase || '')) ch.push(`Fase: ${o.fase || '—'} → ${i.fase || '—'}`);
    if (ch.length) cambios.push({ i, ch });
  });
  return { nuevos, retirados, cambios };
}
async function procesarArchivo(nombre, buf) {
  const d = $('#dCarga');
  const marco = (cuerpo, pie) => { d.innerHTML = `<div class="dh"><h2 id="cargaTit">Actualizar la cartera<span class="sub">${esc(nombre)}</span></h2><button type="button" class="x" data-cerrar aria-label="Cerrar">×</button></div><div class="db">${cuerpo}</div><div class="df">${pie}</div>`; d.querySelectorAll('[data-cerrar]').forEach(b => b.onclick = () => d.close()); };
  marco('<p>Leyendo el archivo…</p>', '');
  if (!d.open) d.showModal();
  let nuevo;
  try { nuevo = await CARTERA.interpretar(buf, nombre); } catch (e) {
    marco(`<p class="aviso err">${esc(e.message || 'No se pudo leer el archivo.')}</p><p>Verifique que sea el Excel de cartera en formato .xlsx (no .xls ni PDF).</p>`, '<button type="button" class="btn" data-cerrar>Cerrar</button>');
    return;
  }
  const m = nuevo.meta, dif = DATA ? diferencias(DATA.items, nuevo.items) : null;
  const sinDir = nuevo.items.filter(i => !i.director);
  const conIni = nuevo.items.filter(i => i.ini).length;
  const alertas = [
    !conIni ? 'Ningún proyecto tiene fecha de inicio de transacción (Convocatoria / DI). Revise que sea el Excel de cartera del área.' : '',
    !m.conDirector ? 'No se identificó ningún director de proyecto: el archivo no tiene la hoja «Reporte».' : ''].filter(Boolean);
  const huerfanas = dif ? NOTAS.filter(n => n.pid && dif.retirados.some(r => r.id === n.pid)).length : 0;
  const lst = (arr, f) => `<ul class="cambios">${arr.slice(0, 60).map(x => `<li>${f(x)}</li>`).join('')}${arr.length > 60 ? `<li>… y ${arr.length - 60} más</li>` : ''}</ul>`;
  marco(`
    ${alertas.map(a => `<p class="aviso err">${esc(a)}</p>`).join('')}
    <p class="aviso">Se leyó la hoja <b>«${esc(m.hoja)}»</b>${m.hojaOculta ? ' (oculta)' : ''}: <b>${m.total - m.adendas}</b> proyectos y <b>${m.adendas}</b> adendas. Director identificado en <b>${m.conDirector}</b> de ${m.total} registros${m.hojaReporte ? ` (hoja «${esc(m.hojaReporte)}»)` : ' (no se encontró la hoja «Reporte»)'}.</p>
    ${m.avisos.length ? `<h3 style="font-size:15px;margin:14px 0 0">Fechas que no se pudieron interpretar</h3>${lst(m.avisos, esc)}` : ''}
    ${dif ? `<h3 style="font-size:15px;margin:14px 0 0">Cambios frente a la versión actual</h3>
      <p style="margin:4px 0">${dif.nuevos.length} nuevos · ${dif.retirados.length} retirados · ${dif.cambios.length} con cambios de fecha, monto o fase.</p>
      ${dif.nuevos.length ? `<b>Nuevos</b>${lst(dif.nuevos, i => esc(i.nombre))}` : ''}
      ${dif.retirados.length ? `<b>Retirados</b>${lst(dif.retirados, i => esc(i.nombre))}` : ''}
      ${dif.cambios.length ? `<b>Cambios</b>${lst(dif.cambios, c => `<b>${esc(c.i.nombre)}</b>: ${esc(c.ch.join(' · '))}`)}` : ''}
      ${huerfanas ? `<p class="aviso err">${huerfanas} eventos o notas están asociados a proyectos retirados. Se conservan y aparecerán como «proyecto que ya no está en la cartera».</p>` : ''}` : ''}
    ${sinDir.length ? `<h3 style="font-size:15px;margin:14px 0 0">Sin director identificado (${sinDir.length})</h3><p style="margin:4px 0;color:var(--ink2);font-size:13px">Puede asignarlo desde la ficha de cada proyecto.</p>${lst(sinDir, i => esc(i.nombre))}` : ''}`,
    `<button type="button" class="btn" data-cerrar>Cancelar</button><button type="button" class="btn pri" id="bPublicar">Publicar esta versión</button>`);
  $('#bPublicar').onclick = async () => {
    const b = $('#bPublicar'); b.disabled = true; b.textContent = 'Guardando…';
    try { await Store.guardarCartera(nuevo); d.close(); toast(`Cartera actualizada: ${m.total} registros.`); } catch (e) { b.disabled = false; b.textContent = 'Publicar esta versión'; toast(errorEscritura(e)); }
  };
}

/* ---------- Exportaciones ---------- */
function vistaExport(orden = S.orden) {
  const l = filtrar();
  const conDir = it => Object.assign({}, it, { director: it.director ? titulo(it.director) : '', direccion: titulo(it.direccion || '') });
  const grupos = agrupar(l, orden).map(g => ({ k: g.k, items: g.items.map(conDir) }));
  const ids = new Set(l.map(i => i.id));
  const ordenTxt = orden === S.orden ? $('#sOrden').selectedOptions[0].textContent.toLowerCase() : 'por sector y fecha de inicio de transacción';
  const filtros = [S.sect.length ? 'Sector: ' + S.sect.join(', ') : '', S.dir ? 'Director: ' + titulo(S.dir) : '', S.tipo ? 'Iniciativa: ' + S.tipo : '', S.fase ? 'Fase: ' + S.fase : '', S.adendas ? '' : 'Sin adendas', S.q ? `Búsqueda: «${S.q}»` : ''].filter(Boolean);
  const monto = l.reduce((a, i) => a + (i.monto || 0), 0);
  const desc = `${S.anio === 'todos' ? 'Toda la cartera' : 'Proyectos en transacción durante ' + S.anio} · ${l.length} registros · US$ ${fmtM(monto)} MM · Orden: ${ordenTxt}${filtros.length ? ' · ' + filtros.join(' · ') : ''}`;
  const notas = NOTAS.filter(n => (S.anio === 'todos' || enAnio(n.fecha, S.anio) || (n.hasta && n.fecha <= S.anio + '-12-31' && n.hasta >= S.anio + '-01-01')) && (!n.pid || ids.has(n.pid)));
  return { grupos, todos: ITEMS, rango: R, anio: S.anio, desc, notas, meta: DATA.meta, hoy: HOY, abreviaturas: abrev, macrosUsados: [...new Set(l.map(i => i.macro))] };
}
async function descargar(nombre, blob) {
  let dl = null;
  if (window.claude && typeof window.claude.use === 'function') { try { dl = await window.claude.use('downloads'); } catch (e) { dl = null; } }
  if (dl) {
    try { await dl.save({ filename: nombre, data: blob }); toast('Archivo listo: ' + nombre); } catch (e) {
      if (e && e.code === 'declined') return;
      toast(e && e.code === 'host_unavailable' ? 'Esta app no puede guardar archivos. Abra la herramienta en un navegador o computadora.' : 'No se pudo descargar (' + (e && e.code || 'error') + ').');
    }
    return;
  }
  if (window.claude) { toast('Las descargas no están disponibles en esta vista.'); return; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = nombre; document.body.append(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
const nombreArchivo = ext => `Gantt cartera ${S.anio === 'todos' ? ANIO_ACT + '-' + R.y1 : S.anio} - ${HOY}.${ext}`;

/* ---------- Eventos de la interfaz ---------- */
$('#logo').innerHTML = EXPORTAR.logoSvg('logo');
$('#sAnio').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; S.anio = b.dataset.a; render(true); });
$('#sVista').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; S.vista = b.dataset.v; render(true); });
$('#sOrden').onchange = e => { S.orden = e.target.value; S.col = []; render(); };
$('#cSect').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; const k = b.dataset.s; S.sect = S.sect.includes(k) ? S.sect.filter(x => x !== k) : S.sect.concat(k); render(); });
$('#kAdendas').onchange = e => { S.adendas = e.target.checked; render(); };
$('#sDir').onchange = e => { S.dir = e.target.value; render(); };
$('#sTipo').onchange = e => { S.tipo = e.target.value; render(); };
$('#sFase').onchange = e => { S.fase = e.target.value; render(); };
let tb;
$('#tBusca').addEventListener('input', e => { clearTimeout(tb); tb = setTimeout(() => { S.q = e.target.value; render(); }, 180); });
$('#bLimpiar').onclick = () => { Object.assign(S, { sect: [], sub: false, dir: '', tipo: '', fase: '', adendas: true, q: '' }); $('#tBusca').value = ''; render(); };
$('#zoom').addEventListener('click', e => {
  const b = e.target.closest('[data-z]'); if (!b) return;
  const i = ZOOM.findIndex(z => z >= S.ppm), j = Math.max(0, Math.min(ZOOM.length - 1, (i < 0 ? ZOOM.length - 1 : i) + +b.dataset.z));
  S.ppm = ZOOM[j]; render(true);
  toast(`Escala ${j + 1} de ${ZOOM.length}${S.ppm >= MES_DESDE ? ' · vista por meses' : ' · vista por trimestres'}`);
});
document.addEventListener('click', e => {
  const t = e.target;
  const nb = t.closest('[data-nota]');
  if (nb) { const n = NOTAS.find(x => x.id === nb.dataset.nota); if (n) { if ($('#dFicha').open) $('#dFicha').close(); abrirNota(n); } return; }
  const an = t.closest('[data-anio]');
  if (an) { S.anio = an.dataset.anio; render(true); $('#ctrl').scrollIntoView({ block: 'start' }); return; }
  const gb = t.closest('[data-grupo]');
  if (gb) { const k = gb.dataset.grupo; S.col = S.col.includes(k) ? S.col.filter(x => x !== k) : S.col.concat(k); render(); return; }
  const fb = t.closest('[data-ficha]');
  if (fb) { abrirFicha(fb.dataset.ficha); return; }
  if (t.closest('#gantt .bar, #gantt .ms')) { const g = t.closest('.gt'); if (g && g.dataset.pid) abrirFicha(g.dataset.pid); return; }
  const tr = t.closest('#gantt .gt[data-pid]');
  if (tr) {
    if (!PERM.notas) { toast('Solo los colaboradores pueden registrar eventos.'); return; }
    abrirNota({ pid: tr.dataset.pid, fecha: fechaEn(e.clientX - tr.getBoundingClientRect().left) });
  }
});
$('#bNota').onclick = () => abrirNota({ pid: '', fecha: HOY });
$('#bCargar').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#fArchivo').click(); } });
$('#fArchivo').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  if (!/\.xlsx$/i.test(f.name)) { toast('Elija un archivo .xlsx.'); return; }
  procesarArchivo(f.name, await f.arrayBuffer());
});
$('#bXlsx').onclick = async () => {
  if (!DATA) return toast('Primero cargue la cartera.');
  try { await descargar(nombreArchivo('xlsx'), EXPORTAR.excel(vistaExport('sector'))); } catch (e) { toast('No se pudo generar el Excel: ' + e.message); }
};
$('#bBase').onclick = async () => {
  if (!DATA) return toast('Primero cargue la cartera.');
  const base = { version: 1, generado: new Date().toISOString(), cartera: DATA, notas: notasLocales(), ajustes: ajustesLocales() };
  const txt = '/* Base de datos del Gantt de cartera DSI. Generada con «Descargar base de datos».\n   Para publicarla, reemplace datos/cartera.js en el repositorio. */\nwindow.CARTERA_BASE = ' + JSON.stringify(base) + ';\n';
  await descargar('cartera.js', new Blob([txt], { type: 'text/javascript' }));
  toast('Suba «cartera.js» a la carpeta datos/ del repositorio, reemplazando el anterior.');
};
$('#bPdf').onclick = async () => {
  if (!DATA) return toast('Primero cargue la cartera.');
  const b = $('#bPdf'); b.disabled = true;
  try { await descargar(nombreArchivo('pdf'), await EXPORTAR.pdf(vistaExport())); } catch (e) { toast('No se pudo generar el PDF: ' + e.message); }
  b.disabled = false;
};
// Tooltip
const tip = $('#tip');
document.addEventListener('pointerover', e => {
  const el = e.target.closest && e.target.closest('[data-tip]');
  if (!el || e.pointerType === 'touch') { tip.hidden = true; return; }
  tip.textContent = el.dataset.tip; tip.hidden = false;
});
document.addEventListener('pointermove', e => {
  if (tip.hidden) return;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.min(innerWidth - w - 8, e.clientX + 14) + 'px';
  tip.style.top = (e.clientY + 16 + h > innerHeight ? e.clientY - h - 10 : e.clientY + 16) + 'px';
});
document.addEventListener('scroll', () => { tip.hidden = true; }, true);

/* ---------- Inicio ---------- */
(async () => {
  const conDb = await Store.init();
  await Store.escuchar();
  // Solo en pruebas locales (sin base de datos): ?fuente=ruta.xlsx abre la carga con ese archivo
  const fuente = new URLSearchParams(location.search).get('fuente');
  if (!conDb && fuente && /^[\w\-./ %]+\.xlsx$/i.test(fuente)) {
    try { const r = await fetch(fuente); if (r.ok) procesarArchivo(decodeURIComponent(fuente.split('/').pop()), await r.arrayBuffer()); } catch (e) { /* sin archivo de prueba */ }
  }
})();
}
