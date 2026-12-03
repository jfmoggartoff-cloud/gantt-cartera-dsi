/* Lector y generador mínimo de .xlsx, sin librerías externas.
   Lee: ZIP (deflate con DecompressionStream del navegador) + XML de Office.
   Escribe: ZIP sin compresión + hojas con estilos (rellenos, negritas, celdas combinadas, paneles fijos). */
const XLSX_MIN = (() => {
  const td = new TextDecoder('utf-8'), te = new TextEncoder();
  const NS_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

  /* ---------- Lectura ---------- */
  async function inflateRaw(u8) {
    const s = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  function unzip(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(buf);
    let e = u8.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error('El archivo no es un Excel .xlsx válido.');
    const n = dv.getUint16(e + 10, true);
    let p = dv.getUint32(e + 16, true);
    const files = {};
    for (let i = 0; i < n; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
      const nl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true);
      const off = dv.getUint32(p + 42, true);
      const name = td.decode(u8.subarray(p + 46, p + 46 + nl));
      const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
      files[name] = { method, data: u8.subarray(start, start + csize) };
      p += 46 + nl + xl + cl;
    }
    return {
      names: Object.keys(files),
      async text(name) {
        const f = files[name];
        if (!f) return null;
        if (f.method === 0) return td.decode(f.data);
        if (f.method === 8) return td.decode(await inflateRaw(f.data));
        throw new Error('Compresión no soportada en ' + name);
      }
    };
  }
  const q = (el, tag) => Array.from(el.getElementsByTagNameNS('*', tag));
  const xml = s => new DOMParser().parseFromString(s, 'application/xml');
  function colIdx(ref) {
    let n = 0;
    for (const ch of ref) { const c = ch.charCodeAt(0); if (c < 65 || c > 90) break; n = n * 26 + (c - 64); }
    return n - 1;
  }

  async function leer(buf) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador no puede leer .xlsx (falta DecompressionStream). Use Edge o Chrome actualizados.');
    const z = unzip(buf);
    const wbTxt = await z.text('xl/workbook.xml');
    if (!wbTxt) throw new Error('El archivo no contiene un libro de Excel.');
    const wb = xml(wbTxt);
    const rels = {};
    q(xml(await z.text('xl/_rels/workbook.xml.rels') || '<r/>'), 'Relationship')
      .forEach(r => { rels[r.getAttribute('Id')] = r.getAttribute('Target'); });
    const ssTxt = await z.text('xl/sharedStrings.xml');
    const ss = ssTxt ? q(xml(ssTxt), 'si').map(si =>
      q(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')) : [];
    const hojas = q(wb, 'sheet').map(s => {
      const rid = s.getAttributeNS(NS_R, 'id') || s.getAttribute('r:id');
      let t = rels[rid] || '';
      t = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, '');
      return { nombre: s.getAttribute('name'), oculta: (s.getAttribute('state') || 'visible') !== 'visible', ruta: t };
    });
    const cache = {};
    async function filas(hoja) {
      if (cache[hoja.ruta]) return cache[hoja.ruta];
      const txt = await z.text(hoja.ruta);
      const out = [];
      if (txt) {
        let ri = -1;
        for (const row of q(xml(txt), 'row')) {
          const r = row.getAttribute('r');
          ri = r ? +r - 1 : ri + 1;
          const arr = [];
          let ci = -1;
          for (const c of q(row, 'c')) {
            const ref = c.getAttribute('r');
            ci = ref ? colIdx(ref) : ci + 1;
            const t = c.getAttribute('t'), vEl = q(c, 'v')[0];
            const v = vEl ? vEl.textContent : null;
            let val = null;
            if (t === 's') val = v != null ? ss[+v] : null;
            else if (t === 'inlineStr') val = q(c, 't').map(x => x.textContent).join('');
            else if (t === 'str' || t === 'e') val = v;
            else if (t === 'b') val = v === '1';
            else if (v != null && v !== '') val = parseFloat(v);
            if (val !== null && val !== '') arr[ci] = val;
          }
          out[ri] = arr;
        }
      }
      for (let i = 0; i < out.length; i++) if (!out[i]) out[i] = [];
      return (cache[hoja.ruta] = out);
    }
    return { hojas, filas };
  }

  /* ---------- Escritura ---------- */
  const crcT = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcT[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files, tipo) {
    const parts = [], cd = [];
    let off = 0;
    for (const f of files) {
      const name = te.encode(f.name), data = typeof f.data === 'string' ? te.encode(f.data) : f.data, crc = crc32(data);
      const lh = new Uint8Array(30 + name.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true);
      dv.setUint16(12, 0x21, true); dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true); dv.setUint16(26, name.length, true); lh.set(name, 30);
      const ch = new Uint8Array(46 + name.length), cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
      cv.setUint16(14, 0x21, true); cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, off, true); ch.set(name, 46);
      parts.push(lh, data); cd.push(ch); off += lh.length + data.length;
    }
    const size = cd.reduce((a, b) => a + b.length, 0), end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
    ev.setUint32(12, size, true); ev.setUint32(16, off, true);
    return new Blob([...parts, ...cd, end], { type: tipo || 'application/zip' });
  }
  const xe = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  function ref(r, c) { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = (c - m - 1) / 26; } return s + (r + 1); }

  /* Estilo de celda: {bold, size, color, fill, align, valign, wrap, border, num, italic} */
  function crearLibro(hojas) {
    const fonts = [], fills = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'],
      borders = ['<border><left/><right/><top/><bottom/><diagonal/></border>',
        '<border><left style="thin"><color rgb="FFD3D3D3"/></left><right style="thin"><color rgb="FFD3D3D3"/></right><top style="thin"><color rgb="FFD3D3D3"/></top><bottom style="thin"><color rgb="FFD3D3D3"/></bottom><diagonal/></border>'],
      xfs = [], xfKey = {};
    const idx = (arr, s) => { let i = arr.indexOf(s); if (i < 0) { arr.push(s); i = arr.length - 1; } return i; };
    const hex = c => 'FF' + String(c || '000000').replace('#', '').toUpperCase();
    function fontXml(st) {
      return `<font>${st.bold ? '<b/>' : ''}${st.italic ? '<i/>' : ''}<sz val="${st.size || 10}"/><color rgb="${hex(st.color || '161A1D')}"/><name val="Calibri"/><family val="2"/></font>`;
    }
    idx(fonts, fontXml({}));
    xfs.push('<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>');
    function estilo(st) {
      if (!st) return 0;
      const k = JSON.stringify(st);
      if (xfKey[k] != null) return xfKey[k];
      const f = idx(fonts, fontXml(st));
      const fi = st.fill ? idx(fills, `<fill><patternFill patternType="solid"><fgColor rgb="${hex(st.fill)}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
      const b = st.border ? 1 : 0, nf = st.num === '0.0' ? 164 : st.num === '0' ? 1 : 0;
      const al = `<alignment${st.align ? ` horizontal="${st.align}"` : ''} vertical="${st.valign || 'center'}"${st.wrap ? ' wrapText="1"' : ''}/>`;
      xfs.push(`<xf numFmtId="${nf}" fontId="${f}" fillId="${fi}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${al}</xf>`);
      return (xfKey[k] = xfs.length - 1);
    }
    const sheetsXml = hojas.map(h => {
      const rowsXml = h.filas.map((fila, r) => {
        if (!fila) return '';
        const alto = h.altos && h.altos[r] ? ` ht="${h.altos[r]}" customHeight="1"` : '';
        const cells = fila.map((cel, c) => {
          if (cel == null) return '';
          const o = typeof cel === 'object' ? cel : { v: cel };
          const s = estilo(o.s), at = `r="${ref(r, c)}"${s ? ` s="${s}"` : ''}`;
          if (o.v == null || o.v === '') return s ? `<c ${at}/>` : '';
          if (typeof o.v === 'number' && isFinite(o.v)) return `<c ${at}><v>${o.v}</v></c>`;
          return `<c ${at} t="inlineStr"><is><t xml:space="preserve">${xe(o.v)}</t></is></c>`;
        }).join('');
        return `<row r="${r + 1}"${alto}>${cells}</row>`;
      }).join('');
      const cols = (h.anchos || []).map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('');
      const fz = h.fijar;
      const pane = fz ? `<pane${fz.c ? ` xSplit="${fz.c}"` : ''}${fz.r ? ` ySplit="${fz.r}"` : ''} topLeftCell="${ref(fz.r || 0, fz.c || 0)}" activePane="${fz.r && fz.c ? 'bottomRight' : fz.r ? 'bottomLeft' : 'topRight'}" state="frozen"/>` : '';
      const merges = (h.combinar || []).length ? `<mergeCells count="${h.combinar.length}">${h.combinar.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '';
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${NS_R}"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"${h.sinCuadricula ? ' showGridLines="0"' : ''}>${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>${cols ? `<cols>${cols}</cols>` : ''}<sheetData>${rowsXml}</sheetData>${merges}<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="8" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
    });
    const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.0"/></numFmts><fonts count="${fonts.length}">${fonts.join('')}</fonts><fills count="${fills.length}">${fills.join('')}</fills><borders count="${borders.length}">${borders.join('')}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    const nombreHoja = s => xe(String(s).replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31));
    const files = [
      { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((h, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
      { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
      { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${NS_R}"><bookViews><workbookView/></bookViews><sheets>${hojas.map((h, i) => `<sheet name="${nombreHoja(h.nombre)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
      { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${hojas.map((h, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
      { name: 'xl/styles.xml', data: styles },
      ...sheetsXml.map((x, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: x }))
    ];
    return zip(files, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  }

  return { leer, crearLibro, ref };
})();
