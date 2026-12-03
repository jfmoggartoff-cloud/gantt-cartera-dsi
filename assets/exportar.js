/* Exportación del Gantt a Excel (.xlsx) y PDF (A3 horizontal), con la vista y los filtros activos. */
const EXPORTAR = (() => {
  const LOGO = [
    ['#575756', 0, 'M102.113 241.099 L86.179 241.099 L86.179 194.187 L102.113 194.187 C127.249 194.187 134.634 195.997 134.634 217.967 C134.634 240.065 127.249 241.099 102.113 241.099 M102.503 187.855 C97.191 187.855 87.604 187.983 80.217 188.372 C79.312 188.372 78.923 188.63 78.923 189.534 L78.923 283.101 C78.923 284.005 79.312 284.264 80.217 284.264 L84.883 284.264 C85.789 284.264 86.179 284.005 86.179 283.101 L86.179 247.561 L102.503 247.561 C132.172 247.561 141.76 245.494 141.76 217.837 C141.76 190.568 132.172 187.855 102.503 187.855'],
    ['#575756', 0, 'M182.571 241.099 L166.636 241.099 L166.636 194.187 L182.571 194.187 C207.708 194.187 215.092 195.997 215.092 217.967 C215.092 240.065 207.708 241.099 182.571 241.099 M222.607 282.713 L199.934 246.916 C216.518 245.235 222.218 239.29 222.218 217.837 C222.218 190.568 212.631 187.855 182.961 187.855 C177.65 187.855 168.062 187.983 160.676 188.372 C159.77 188.372 159.379 188.63 159.379 189.534 L159.379 283.101 C159.379 284.005 159.77 284.264 160.676 284.264 L165.341 284.264 C166.247 284.264 166.636 284.005 166.636 283.101 L166.636 247.561 L192.031 247.561 L214.317 282.584 C215.092 283.747 215.609 284.264 217.295 284.264 L221.7 284.264 C222.867 284.264 223.126 283.489 222.607 282.713'],
    ['#575756', 0, 'M275.34 278.578 C250.075 278.578 245.151 269.274 245.151 236.577 C245.151 203.88 250.075 194.187 275.34 194.187 C300.604 194.187 305.528 203.88 305.528 236.577 C305.528 269.274 300.604 278.578 275.34 278.578 M275.34 187.855 C244.892 187.855 238.026 199.098 238.026 236.577 C238.026 274.055 244.892 284.911 275.34 284.911 C305.787 284.911 312.784 274.055 312.784 236.577 C312.784 199.098 305.787 187.855 275.34 187.855'],
    ['#575756', 1, 'M750.165 309.206 C748.869 309.206 748.221 309.852 748.221 311.145 L748.221 378.219 L704.3 313.213 C702.226 310.112 701.449 309.336 696.525 309.206 L685.772 309.206 C684.476 309.206 683.828 309.852 683.828 311.145 L683.828 406.006 C683.828 407.425 684.476 408.071 685.772 408.071 L698.599 408.071 C699.893 408.071 700.543 407.425 700.543 406.006 L700.543 335.571 L747.444 405.23 C748.998 407.554 750.424 408.071 752.886 408.071 L762.862 408.071 C764.156 408.071 764.805 407.425 764.805 406.006 L764.805 311.145 C764.805 309.852 764.156 309.206 762.862 309.206 Z M626.43 323.034 C646.643 323.034 650.401 331.306 650.401 358.832 C650.401 386.102 646.643 394.245 626.43 394.245 C606.219 394.245 602.591 386.102 602.591 358.832 C602.591 331.306 606.219 323.034 626.43 323.034 M626.43 308.56 C594.171 308.56 585.748 320.062 585.748 358.832 C585.748 397.345 594.171 408.718 626.43 408.718 C658.823 408.718 667.114 397.345 667.114 358.832 C667.114 320.062 658.823 308.56 626.43 308.56 M554.396 309.206 C553.099 309.206 552.451 309.852 552.451 311.145 L552.451 406.006 C552.451 407.425 553.099 408.071 554.396 408.071 L567.091 408.071 C568.388 408.071 569.037 407.425 569.037 406.006 L569.037 311.145 C569.037 309.852 568.388 309.206 567.091 309.206 Z M504.773 308.56 C484.171 308.56 469.791 312.567 469.791 331.952 L469.791 334.924 C469.791 347.332 473.029 355.086 483.524 358.963 L511.509 369.948 C518.895 372.919 521.097 376.409 521.097 382.354 L521.097 384.55 C521.097 391.4 516.303 394.245 506.716 394.245 L470.568 394.245 C469.143 394.245 468.494 394.889 468.494 396.311 L468.494 404.065 C468.494 405.487 469.011 406.133 470.309 406.391 C481.839 408.071 492.075 408.718 502.182 408.718 C522.523 408.718 537.81 404.584 537.81 385.196 L537.81 381.19 C537.81 368.655 533.665 361.934 521.485 357.023 L495.185 346.555 C488.317 343.712 486.503 340.481 486.503 335.053 L486.503 332.986 C486.503 326.137 491.298 323.034 501.016 323.034 L530.944 323.034 C532.239 323.034 532.888 322.259 532.888 320.838 L532.888 312.825 C532.888 311.662 532.369 311.015 530.814 310.757 C520.578 309.206 515.526 308.56 504.773 308.56 M416.799 323.034 C435.196 323.034 439.99 325.749 439.99 341.127 C439.99 356.894 435.196 358.446 416.799 358.446 L402.158 358.446 L402.158 323.034 Z M418.354 308.56 C409.414 308.56 397.754 308.819 387.389 309.594 C385.832 309.723 385.446 309.982 385.446 311.404 L385.446 406.133 C385.446 407.684 385.832 408.071 387.389 408.071 L400.215 408.071 C401.77 408.071 402.158 407.684 402.158 406.133 L402.158 371.757 L417.965 371.627 L439.343 405.23 C440.639 407.167 441.545 408.071 444.526 408.071 L456.575 408.071 C458.518 408.071 459.166 406.908 458.13 405.487 L436.234 370.592 C451.392 368.267 456.834 360.901 456.834 340.739 C456.834 314.505 447.118 308.56 418.354 308.56 M304.599 309.206 C303.302 309.206 302.655 309.852 302.655 311.145 L302.655 406.133 C302.655 407.425 303.302 408.071 304.599 408.071 L367.307 408.071 C368.601 408.071 369.379 407.425 369.379 406.133 L369.379 395.535 C369.379 394.245 368.601 393.599 367.307 393.599 L319.369 393.599 L319.369 366.717 L363.159 366.717 C364.456 366.717 365.102 366.07 365.102 364.778 L365.102 354.568 C365.102 353.276 364.456 352.63 363.159 352.63 L319.369 352.63 L319.369 323.681 L367.307 323.681 C368.601 323.681 369.379 323.034 369.379 321.742 L369.379 311.145 C369.379 309.852 368.601 309.206 367.307 309.206 Z M208.721 309.206 C207.297 309.206 206.779 309.594 207.166 311.273 L229.322 393.467 C233.08 407.167 235.023 408.718 248.498 408.718 C262.879 408.718 264.693 407.038 268.19 393.467 L289.699 311.273 C290.087 309.594 289.57 309.206 288.143 309.206 L274.929 309.206 C273.762 309.206 273.633 309.594 273.243 311.273 L252.902 389.461 C251.737 393.984 251.219 394.889 248.498 394.889 C246.294 394.889 245.906 393.984 244.611 389.461 L223.621 311.273 C223.233 309.594 223.103 309.206 221.938 309.206 Z M179.959 309.206 C178.664 309.206 178.016 309.852 178.016 311.145 L178.016 378.219 L134.093 313.213 C132.019 310.112 131.243 309.336 126.319 309.206 L115.567 309.206 C114.271 309.206 113.622 309.852 113.622 311.145 L113.622 406.006 C113.622 407.425 114.271 408.071 115.567 408.071 L128.392 408.071 C129.689 408.071 130.336 407.425 130.336 406.006 L130.336 335.571 L177.237 405.23 C178.793 407.554 180.217 408.071 182.68 408.071 L192.656 408.071 C193.951 408.071 194.599 407.425 194.599 406.006 L194.599 311.145 C194.599 309.852 193.951 309.206 192.656 309.206 Z M79.029 309.206 C77.733 309.206 77.086 309.852 77.086 311.145 L77.086 406.006 C77.086 407.425 77.733 408.071 79.029 408.071 L91.727 408.071 C93.022 408.071 93.67 407.425 93.67 406.006 L93.67 311.145 C93.67 309.852 93.022 309.206 91.727 309.206 Z'],
    ['#E1261D', 1, 'M726.216 186.558 L659.95 186.558 L593.558 283.599 L659.824 283.599 Z']
  ];
  const LOGO_VB = [77.085, 186.558, 687.719, 222.16];
  const logoSvg = cls => `<svg class="${cls}" viewBox="${LOGO_VB.join(' ')}" role="img" aria-label="PROINVERSIÓN">${LOGO.map(([c, eo, d]) => `<path fill="${c}"${eo ? ' fill-rule="evenodd"' : ''} d="${d}"/>`).join('')}</svg>`;

  const color = k => CARTERA.colorSector(k);
  function mezcla(hex, t) { // t = fracción de color (1 = puro)
    const h = hex.replace('#', ''), c = [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16));
    return c.map(v => Math.round(v * t + 255 * (1 - t)).toString(16).padStart(2, '0')).join('').toUpperCase();
  }
  const ymd = f => f.split('-').map(Number);
  const fmtF = f => { if (!f) return ''; const [y, m, d] = ymd(f); return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`; };
  const fmtM = v => (v == null ? '' : v.toLocaleString('es-PE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  const rotGrupo = g => `${g.k} · ${g.items.length} ${g.items.length === 1 ? 'proyecto' : 'proyectos'} · US$ ${fmtM(g.items.reduce((a, i) => a + (i.monto || 0), 0))} MM`;

  /* ---------------- Excel ---------------- */
  function excel(v) {
    const { y0, y1 } = v.rango, nq = (y1 - y0 + 1) * 4;
    const qi = f => { if (!f) return -1; const [y, m] = ymd(f); return (y - y0) * 4 + Math.floor((m - 1) / 3); };
    const FIJAS = ['N°', 'Proyecto', 'Sector', 'Director de proyecto', 'Iniciativa', 'Fase', 'Monto de proyecto (US$ MM)', 'Inicio de transacción (Convocatoria / DI)', 'Adjudicación directa (AD)', 'Adjudicación por concurso (AC)'];
    const F = FIJAS.length, nc = F + nq;
    const S = {
      tit: { bold: true, size: 16, color: 'C3261F' }, sub: { size: 10, color: '575756' }, ley: { size: 9, color: '575756', italic: true },
      th: { bold: true, size: 10, color: 'FFFFFF', fill: '575756', align: 'center', wrap: true, border: true },
      thy: { bold: true, size: 10, color: 'FFFFFF', fill: 'C3261F', align: 'center', border: true },
      txt: { size: 10, border: true, wrap: true }, txtc: { size: 10, border: true, align: 'center' },
      num: { size: 10, border: true, num: '0.0', align: 'right' }, vacio: { border: true },
      grp: { bold: true, size: 11, fill: 'E3E5E4', border: true }
    };
    const filas = [], altos = {}, combinar = [];
    filas[0] = [{ v: 'Cartera de proyectos – Gantt de transacción', s: S.tit }];
    filas[1] = [{ v: v.desc, s: S.sub }];
    filas[2] = [{ v: '◆ Inicio de transacción (Convocatoria o Declaratoria de Interés)   ● Adjudicación directa   ★ Adjudicación por concurso   ▲ Evento o nota DSI   · Celda coloreada: periodo en transacción', s: S.ley }];
    const h1 = [], h2 = [];
    FIJAS.forEach((t, c) => { h1[c] = { v: t, s: S.th }; h2[c] = { v: '', s: S.th }; combinar.push(`${XLSX_MIN.ref(4, c)}:${XLSX_MIN.ref(5, c)}`); });
    for (let y = y0; y <= y1; y++) {
      const c0 = F + (y - y0) * 4, st = String(y) === String(v.anio) ? S.thy : S.th;
      for (let k = 0; k < 4; k++) { h1[c0 + k] = { v: k ? '' : String(y), s: st }; h2[c0 + k] = { v: CARTERA.ROM[k], s: st }; }
      combinar.push(`${XLSX_MIN.ref(4, c0)}:${XLSX_MIN.ref(4, c0 + 3)}`);
    }
    filas[4] = h1; filas[5] = h2; altos[4] = 30; altos[5] = 18;
    let r = 6, n = 0;
    const porProy = {};
    v.notas.forEach(x => { (porProy[x.pid || '_gen'] = porProy[x.pid || '_gen'] || []).push(x); });
    function filaGantt(it, etiqueta) {
      const fila = [];
      const c = it ? color(it.macro) : '#9FA1A2', tinte = mezcla(c, 0.45);
      if (it) {
        n++;
        Object.assign(fila, [
          { v: n, s: S.txtc }, { v: it.nombre, s: S.txt }, { v: it.macro, s: S.txt },
          { v: it.director || 'Sin director asignado', s: S.txt }, { v: it.tipo + (it.modalidad && it.tipo !== 'Adenda' ? ` (${it.modalidad})` : ''), s: S.txt },
          { v: it.fase, s: S.txt }, { v: it.monto, s: S.num },
          { v: it.ini ? it.ini.l : '', s: S.txtc }, { v: it.ad ? it.ad.l : '', s: S.txtc }, { v: it.ac ? it.ac.l : '', s: S.txtc }]);
      } else {
        fila[1] = { v: etiqueta, s: { ...S.txt, bold: true } };
        for (let k = 0; k < F; k++) if (!fila[k]) fila[k] = { v: '', s: S.vacio };
      }
      const a = it ? qi(it.ini?.f || it.fin?.f) : -1, b = it ? qi(it.fin?.f || it.ini?.f) : -1;
      const marcas = {};
      const pon = (q, s) => { if (q >= 0 && q < nq) marcas[q] = (marcas[q] || '') + s; };
      if (it) { pon(qi(it.ini?.f), '◆'); pon(qi(it.ad?.f), '●'); pon(qi(it.ac?.f), '★'); }
      (porProy[it ? it.id : '_gen'] || []).forEach(x => pon(qi(x.fecha), '▲'));
      for (let q = 0; q < nq; q++) {
        const dentro = it && a >= 0 && q >= Math.min(a, b) && q <= Math.max(a, b);
        fila[F + q] = { v: marcas[q] || '', s: { size: 10, bold: true, align: 'center', border: true, fill: dentro ? tinte : (String(y0 + Math.floor(q / 4)) === String(v.anio) ? 'FBEAEA' : null), color: marcas[q] && /▲/.test(marcas[q]) && !dentro ? 'C3261F' : '161A1D' } };
      }
      return fila;
    }
    if ((porProy._gen || []).length) { filas[r++] = filaGantt(null, 'Agenda DSI (eventos generales)'); }
    v.grupos.forEach(g => {
      if (g.k) {
        const f = [];
        for (let c = 0; c < nc; c++) f[c] = { v: c === 1 ? rotGrupo(g) : '', s: S.grp };
        filas[r] = f; combinar.push(`${XLSX_MIN.ref(r, 1)}:${XLSX_MIN.ref(r, F - 1)}`); r++;
      }
      g.items.forEach(it => { filas[r++] = filaGantt(it); });
    });
    const anchos = [5, 42, 24, 30, 20, 14, 13, 16, 14, 14, ...Array(nq).fill(4.6)];

    const D = ['Cód. Vertix', 'Proyecto', 'Sección del Excel', 'Sector (Subsector en el Excel)', 'Modalidad', 'Iniciativa', 'Origen', 'Fase', 'Titular (EPTP)', 'Regiones', 'Director de proyecto', 'Dirección', 'Monto de inversión (US$ MM)', 'Monto de proyecto (US$ MM)', 'Convocatoria / DI (dato original)', 'AD (dato original)', 'AC (dato original)', 'Fecha de referencia inicio', 'Fecha de referencia adjudicación', 'Plazo de contrato (años)'];
    const datos = [D.map(t => ({ v: t, s: S.th }))];
    v.grupos.forEach(g => g.items.forEach(it => datos.push([
      it.cod, it.nombre, it.seccion, it.macro, it.modalidad, it.tipo, it.origen, it.fase, it.eptp, it.regiones,
      it.director || '', it.direccion || '', { v: it.minv, s: { num: '0.0' } }, { v: it.monto, s: { num: '0.0' } },
      it.convR, it.adR, it.acR, fmtF(it.ini?.f), fmtF(it.fin?.f), it.plazo || ''].map(x => (x && typeof x === 'object' ? x : { v: x ?? '' })))));

    const E = ['Fecha', 'Hasta', 'Tipo', 'Título', 'Proyecto', 'Lugar', 'Detalle'];
    const nombres = {};
    v.todos.forEach(it => { nombres[it.id] = it.nombre; });
    const ev = [E.map(t => ({ v: t, s: S.th }))];
    v.notas.slice().sort((a, b) => a.fecha.localeCompare(b.fecha)).forEach(x => ev.push([fmtF(x.fecha), fmtF(x.hasta), x.tipo, x.titulo, x.pid ? (nombres[x.pid] || '(proyecto ya no está en la cartera)') : 'General', x.lugar || '', x.detalle || ''].map(t => ({ v: t, s: { wrap: true, valign: 'top' } }))));

    return XLSX_MIN.crearLibro([
      { nombre: 'Gantt', filas, altos, combinar, anchos, fijar: { r: 6, c: 2 }, sinCuadricula: true },
      { nombre: 'Datos', filas: datos, anchos: [10, 44, 18, 26, 10, 10, 14, 14, 22, 30, 30, 28, 14, 14, 16, 12, 12, 14, 14, 10], fijar: { r: 1, c: 2 } },
      { nombre: 'Eventos y notas', filas: ev, anchos: [12, 12, 20, 36, 40, 20, 60], fijar: { r: 1 } }
    ]);
  }

  /* ---------------- PDF ---------------- */
  async function pdf(v) {
    const Wp = 1190.55, Hp = 841.89, M = 28;
    const doc = new PDF_MIN.Doc(Wp, Hp);
    const { y0, y1 } = v.rango, meses = (y1 - y0 + 1) * 12;
    const LX = M, CN = 238, CD = 132, CM = 50, TX = M + CN + CD + CM + 8, TW = Wp - M - TX;
    const ppm = TW / meses;
    const xf = f => { const [y, m, d] = ymd(f); return TX + ((y - y0) * 12 + (m - 1) + (d - 1) / new Date(y, m, 0).getDate()) * ppm; };
    const RH = 15.5, top0 = 118, bottom = Hp - 34;
    const notasDe = {};
    v.notas.forEach(x => { (notasDe[x.pid || '_gen'] = notasDe[x.pid || '_gen'] || []).push(x); });
    const ABR = v.abreviaturas;
    let pag = 0;
    function cabecera() {
      doc.pagina(); pag++;
      const esc = 30 / LOGO_VB[3];
      LOGO.forEach(([c, eo, d]) => doc.svg(d, c, M - LOGO_VB[0] * esc, 20 - LOGO_VB[1] * esc, esc, eo));
      const lx = M + LOGO_VB[2] * esc + 18;
      doc.texto(lx, 36, 'Cartera de proyectos – Gantt de transacción', { size: 17, bold: true, color: '#C3261F' });
      doc.texto(lx, 50, PDF_MIN.corta(v.desc, Wp - lx - M - 10, 8.5), { size: 8.5, color: '#575756' });
      // leyenda
      let x = M, y = 70;
      marca(doc, 'ini', x + 4, y - 3.5); doc.texto(x + 12, y, 'Inicio de transacción (Convocatoria / DI)', { size: 8 }); x += 180;
      marca(doc, 'ad', x + 4, y - 3.5); doc.texto(x + 12, y, 'Adjudicación directa', { size: 8 }); x += 100;
      marca(doc, 'ac', x + 4, y - 3.5); doc.texto(x + 12, y, 'Adjudicación por concurso', { size: 8 }); x += 125;
      doc.rect(x, y - 8, 14, 9, { fill: '#161A1D' }); doc.texto(x + 7, y - 1, 'EV', { size: 5.5, bold: true, color: '#FFFFFF', align: 'center' }); doc.texto(x + 18, y, 'Evento o nota DSI', { size: 8 }); x += 100;
      // sectores (tal como vienen en el Excel), en varias líneas si hace falta
      CARTERA.MACROS.filter(m => v.macrosUsados.includes(m.k)).forEach(m => {
        const w = 22 + PDF_MIN.ancho(m.k, 7.5);
        if (x + w > Wp - M) { x = M; y += 11; }
        doc.rect(x, y - 6.5, 12, 6.5, { fill: m.c }); doc.texto(x + 15, y, m.k, { size: 7.5 }); x += w;
      });
      // encabezado de tabla
      const hy = Math.max(88, y + 12);
      doc.rect(M, hy, Wp - 2 * M, 26, { fill: '#575756' });
      doc.texto(LX + 4, hy + 16, 'Proyecto', { size: 8, bold: true, color: '#FFFFFF' });
      doc.texto(LX + CN + 4, hy + 16, 'Director de proyecto', { size: 8, bold: true, color: '#FFFFFF' });
      doc.texto(LX + CN + CD + CM, hy + 11, 'US$ MM', { size: 7.5, bold: true, color: '#FFFFFF', align: 'right' });
      doc.texto(LX + CN + CD + CM, hy + 21, 'proyecto', { size: 6.5, color: '#FFFFFF', align: 'right' });
      for (let y = y0; y <= y1; y++) {
        const x0 = TX + (y - y0) * 12 * ppm, w = 12 * ppm;
        if (String(y) === String(v.anio)) doc.rect(x0, hy, w, 26, { fill: '#C3261F' });
        doc.texto(x0 + w / 2, hy + 11, String(y), { size: 8.5, bold: true, color: '#FFFFFF', align: 'center' });
        for (let k = 0; k < 4; k++) doc.texto(x0 + (k * 3 + 1.5) * ppm, hy + 22, CARTERA.ROM[k], { size: 6.5, color: '#FFFFFF', align: 'center' });
        if (y > y0) doc.linea(x0, hy, x0, hy + 26, { color: '#FFFFFF', lw: 0.8 });
      }
      doc.texto(M, Hp - 16, `Fuente: ${v.meta.archivo || 'Excel de cartera'} (hoja «${v.meta.hoja}»), cargado el ${v.meta.cargado}. Fechas en trimestre o año se ubican a mitad del periodo. Montos en millones de US$.`, { size: 7, color: '#575756' });
      doc.texto(Wp - M, Hp - 16, `Generado el ${fmtF(v.hoy)} · Página ${pag}`, { size: 7, color: '#575756', align: 'right' });
      return hy + 30;
    }
    function fondo(yA, yB) {
      for (let y = y0; y <= y1; y++) {
        const x0 = TX + (y - y0) * 12 * ppm;
        if (String(y) === String(v.anio)) doc.rect(x0, yA, 12 * ppm, yB - yA, { fill: '#FBEAEA' });
      }
      for (let mth = 0; mth <= meses; mth += 3) doc.linea(TX + mth * ppm, yA, TX + mth * ppm, yB, { color: mth % 12 ? '#E3E5E4' : '#B1A7A3', lw: mth % 12 ? 0.3 : 0.6 });
      const xh = xf(v.hoy);
      if (xh > TX && xh < TX + TW) { doc.linea(xh, yA, xh, yB, { color: '#E1261D', lw: 0.9 }); doc.texto(xh + 2, yA + 6, 'Hoy', { size: 6, bold: true, color: '#E1261D' }); }
    }
    function eventos(lista, y) {
      (lista || []).forEach(x => {
        const ex = xf(x.fecha);
        if (ex < TX || ex > TX + TW) return;
        if (x.hasta && x.hasta > x.fecha) doc.rect(ex, y + 2.2, Math.max(1, xf(x.hasta) - ex), 1.6, { fill: '#161A1D' });
        doc.rect(ex - 6, y + 0.8, 12, 6.6, { fill: '#161A1D' });
        doc.texto(ex, y + 6, ABR(x.tipo), { size: 5, bold: true, color: '#FFFFFF', align: 'center' });
      });
    }
    let y = cabecera(), yIni = y;
    const filas = [];
    if ((notasDe._gen || []).length) filas.push({ gen: true });
    v.grupos.forEach(g => { if (g.k) filas.push({ g }); g.items.forEach(it => filas.push({ it })); });
    // El fondo (cuadrícula, año resaltado, «Hoy») se inserta detrás de las filas al cerrar cada página
    let marcaInicio = doc.c.length;
    function insertarFondo() { const prev = doc.c; doc.c = []; fondo(yIni, y); const bg = doc.c; doc.c = prev; doc.c.splice(marcaInicio, 0, ...bg); }
    filas.forEach((f, i) => {
      if (y + RH > bottom) { insertarFondo(); y = cabecera(); yIni = y; marcaInicio = doc.c.length; }
      if (f.g) {
        doc.rect(M, y, Wp - 2 * M, RH, { fill: '#E3E5E4' });
        doc.rect(M, y, 4, RH, { fill: color(f.g.k) });
        doc.texto(LX + 8, y + 10.5, PDF_MIN.corta(rotGrupo(f.g), CN + CD + CM - 12, 8, true), { size: 8, bold: true });
        y += RH; return;
      }
      if (f.gen) {
        doc.texto(LX + 4, y + 10.5, 'Agenda DSI (eventos generales)', { size: 7.5, bold: true, color: '#C3261F' });
        eventos(notasDe._gen, y); doc.linea(M, y + RH, Wp - M, y + RH, { color: '#D3D3D3', lw: 0.3 }); y += RH; return;
      }
      const it = f.it, c = color(it.macro);
      doc.rect(LX, y + 3, 3, RH - 6, { fill: c });
      doc.texto(LX + 7, y + 10.5, PDF_MIN.corta(it.nombre, CN - 12, 7.5, true), { size: 7.5, bold: true });
      doc.texto(LX + CN + 4, y + 10.5, PDF_MIN.corta(it.director || 'Sin director asignado', CD - 8, 7), { size: 7, color: it.director ? '#161A1D' : '#9FA1A2' });
      doc.texto(LX + CN + CD + CM, y + 10.5, fmtM(it.monto), { size: 7.5, align: 'right' });
      const a = it.ini && xf(it.ini.f), b = it.fin && xf(it.fin.f), cy = y + RH / 2;
      if (a != null && b != null) doc.rect(Math.min(a, b), cy - 2.8, Math.max(1.5, Math.abs(b - a)), 5.6, { fill: c, stroke: mezclaHex(c, 0.6), lw: 0.4 });
      const etiq = [];
      if (it.ini) { marca(doc, 'ini', a, cy); etiq.push([a, 'l', it.ini.c]); }
      if (it.ad) marca(doc, 'ad', xf(it.ad.f), cy);
      if (it.ac) marca(doc, 'ac', xf(it.ac.f), cy);
      if (it.fin) etiq.push([b, 'r', (it.ad && it.ac ? `AD ${it.ad.c} · AC ${it.ac.c}` : it.fin.c)]);
      etiq.forEach(([x, lado, t]) => {
        if (lado === 'l') { const w = PDF_MIN.ancho(t, 6); doc.texto(x - 7 - w < TX ? x + 7 : x - 7, cy + 2.2, t, { size: 6, color: '#575756', align: x - 7 - w < TX ? 'left' : 'right' }); }
        else { const w = PDF_MIN.ancho(t, 6); const fuera = x + 7 + w > TX + TW; doc.texto(fuera ? x - 7 : x + 7, cy + 2.2, t, { size: 6, color: '#575756', align: fuera ? 'right' : 'left' }); }
      });
      eventos(notasDe[it.id], y);
      doc.linea(M, y + RH, Wp - M, y + RH, { color: '#E3E5E4', lw: 0.3 });
      y += RH;
    });
    insertarFondo();
    if (!filas.length) doc.texto(Wp / 2, top0 + 40, 'No hay proyectos con los filtros elegidos.', { size: 12, align: 'center', color: '#575756' });

    // Agenda de eventos
    const ag = v.notas.slice().sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (ag.length) {
      const nombres = {};
      v.todos.forEach(it => { nombres[it.id] = it.nombre; });
      let ya = Hp;
      const encAg = () => {
        doc.pagina(); pag++;
        const esc = 30 / LOGO_VB[3];
        LOGO.forEach(([c, eo, d]) => doc.svg(d, c, M - LOGO_VB[0] * esc, 20 - LOGO_VB[1] * esc, esc, eo));
        doc.texto(M + LOGO_VB[2] * esc + 18, 36, 'Agenda de promoción: eventos y notas', { size: 17, bold: true, color: '#C3261F' });
        doc.rect(M, 64, Wp - 2 * M, 18, { fill: '#575756' });
        [['Fecha', 0], ['Tipo', 110], ['Título', 230], ['Proyecto', 520], ['Lugar', 800], ['Detalle', 900]].forEach(([t, dx]) => doc.texto(M + 4 + dx, 76, t, { size: 8, bold: true, color: '#FFFFFF' }));
        doc.texto(Wp - M, Hp - 16, `Generado el ${fmtF(v.hoy)} · Página ${pag}`, { size: 7, color: '#575756', align: 'right' });
        return 84;
      };
      ya = encAg();
      ag.forEach(x => {
        if (ya + 16 > bottom) ya = encAg();
        const fecha = fmtF(x.fecha) + (x.hasta && x.hasta !== x.fecha ? ' – ' + fmtF(x.hasta) : '');
        doc.texto(M + 4, ya + 11, fecha, { size: 7.5 });
        doc.texto(M + 114, ya + 11, PDF_MIN.corta(x.tipo, 115, 7.5, true), { size: 7.5, bold: true });
        doc.texto(M + 234, ya + 11, PDF_MIN.corta(x.titulo, 280, 7.5), { size: 7.5 });
        doc.texto(M + 524, ya + 11, PDF_MIN.corta(x.pid ? (nombres[x.pid] || '(fuera de la cartera)') : 'General', 270, 7.5), { size: 7.5 });
        doc.texto(M + 804, ya + 11, PDF_MIN.corta(x.lugar || '', 92, 7.5), { size: 7.5 });
        doc.texto(M + 904, ya + 11, PDF_MIN.corta(x.detalle || '', Wp - 2 * M - 908, 7.5), { size: 7.5, color: '#575756' });
        doc.linea(M, ya + 16, Wp - M, ya + 16, { color: '#E3E5E4', lw: 0.3 });
        ya += 16;
      });
    }
    return doc.blob();
  }
  function mezclaHex(hex, t) { const h = hex.replace('#', ''); return '#' + [0, 2, 4].map(i => Math.round(parseInt(h.substr(i, 2), 16) * t).toString(16).padStart(2, '0')).join(''); }
  function marca(doc, tipo, x, y) {
    if (tipo === 'ini') doc.poligono([[x, y - 4.2], [x + 4.2, y], [x, y + 4.2], [x - 4.2, y]], { fill: '#161A1D', stroke: '#FFFFFF', lw: 0.7 });
    else if (tipo === 'ad') doc.circulo(x, y, 3.4, { fill: '#FFFFFF', stroke: '#C3261F', lw: 1.4 });
    else {
      const p = [];
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.2 : 5, a = -Math.PI / 2 + i * Math.PI / 5; p.push([x + r * Math.cos(a), y + r * Math.sin(a)]); }
      doc.poligono(p, { fill: '#C3261F', stroke: '#FFFFFF', lw: 0.5 });
    }
  }

  return { excel, pdf, logoSvg, color, mezcla, fmtM, fmtF };
})();
