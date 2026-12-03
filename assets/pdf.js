/* Generador PDF vectorial mínimo (Helvetica estándar, codificación WinAnsi). Sin librerías.
   Coordenadas en puntos, con origen arriba a la izquierda. */
const PDF_MIN = (() => {
  const W = [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
  const ESP = { '–': 0x96, '—': 0x97, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '…': 0x85, '€': 0x80 };
  const base = c => c.normalize('NFD').replace(/[̀-ͯ]/g, '');
  function ancho(s, size, bold) {
    let w = 0;
    for (const ch of String(s)) {
      const b = base(ch), code = b.charCodeAt(0);
      w += (code >= 32 && code <= 126 ? W[code - 32] : ch === '—' ? 1000 : 556);
    }
    return w * size / 1000 * (bold ? 1.06 : 1);
  }
  function corta(s, max, size, bold) {
    s = String(s ?? '');
    if (ancho(s, size, bold) <= max) return s;
    while (s.length > 1 && ancho(s + '…', size, bold) > max) s = s.slice(0, -1);
    return s.trimEnd() + '…';
  }
  function bytes(s) { // a cadena latin1 (un byte por carácter) con escapes PDF
    let o = '';
    for (const ch of String(s)) {
      let c = ch.charCodeAt(0);
      if (ESP[ch]) c = ESP[ch];
      else if (c > 255) { const b = base(ch).charCodeAt(0); c = b < 256 ? b : 63; }
      if (c === 40 || c === 41 || c === 92) o += '\\' + String.fromCharCode(c);
      else if (c < 32) o += ' ';
      else o += String.fromCharCode(c);
    }
    return o;
  }
  const rgb = h => { h = String(h || '#000').replace('#', ''); return [0, 2, 4].map(i => (parseInt(h.substr(i, 2), 16) / 255).toFixed(3)).join(' '); };
  const n = v => (Math.round(v * 100) / 100).toString();

  class Doc {
    constructor(w, h) { this.w = w; this.h = h; this.pags = []; }
    pagina() { this.c = []; this.pags.push(this.c); return this; }
    Y(y) { return this.h - y; }
    rect(x, y, w, h, o = {}) {
      const op = o.fill && o.stroke ? 'B' : o.fill ? 'f' : 'S';
      this.c.push(`q ${o.fill ? rgb(o.fill) + ' rg ' : ''}${o.stroke ? rgb(o.stroke) + ' RG ' + n(o.lw || 0.5) + ' w ' : ''}${n(x)} ${n(this.Y(y + h))} ${n(w)} ${n(h)} re ${op} Q`);
    }
    linea(x1, y1, x2, y2, o = {}) {
      this.c.push(`q ${rgb(o.color || '#000')} RG ${n(o.lw || 0.5)} w ${o.dash ? `[${o.dash.join(' ')}] 0 d ` : ''}${n(x1)} ${n(this.Y(y1))} m ${n(x2)} ${n(this.Y(y2))} l S Q`);
    }
    poligono(pts, o = {}) {
      const d = pts.map((p, i) => `${n(p[0])} ${n(this.Y(p[1]))} ${i ? 'l' : 'm'}`).join(' ');
      const op = o.fill && o.stroke ? 'b' : o.fill ? 'f' : 's';
      this.c.push(`q ${o.fill ? rgb(o.fill) + ' rg ' : ''}${o.stroke ? rgb(o.stroke) + ' RG ' + n(o.lw || 0.5) + ' w ' : ''}${d} h ${op} Q`);
    }
    circulo(cx, cy, r, o = {}) {
      const k = 0.5523 * r, Y = this.Y(cy);
      const d = `${n(cx + r)} ${n(Y)} m ${n(cx + r)} ${n(Y + k)} ${n(cx + k)} ${n(Y + r)} ${n(cx)} ${n(Y + r)} c ${n(cx - k)} ${n(Y + r)} ${n(cx - r)} ${n(Y + k)} ${n(cx - r)} ${n(Y)} c ${n(cx - r)} ${n(Y - k)} ${n(cx - k)} ${n(Y - r)} ${n(cx)} ${n(Y - r)} c ${n(cx + k)} ${n(Y - r)} ${n(cx + r)} ${n(Y - k)} ${n(cx + r)} ${n(Y)} c`;
      const op = o.fill && o.stroke ? 'b' : o.fill ? 'f' : 's';
      this.c.push(`q ${o.fill ? rgb(o.fill) + ' rg ' : ''}${o.stroke ? rgb(o.stroke) + ' RG ' + n(o.lw || 0.5) + ' w ' : ''}${d} h ${op} Q`);
    }
    texto(x, y, s, o = {}) { // y = línea base
      const size = o.size || 8, bold = !!o.bold;
      let tx = x;
      if (o.align === 'right') tx = x - ancho(s, size, bold);
      else if (o.align === 'center') tx = x - ancho(s, size, bold) / 2;
      this.c.push(`BT ${rgb(o.color || '#161A1D')} rg /${bold ? 'F2' : 'F1'} ${n(size)} Tf ${n(tx)} ${n(this.Y(y))} Td (${bytes(s)}) Tj ET`);
    }
    /* Ruta SVG absoluta (M L C Z) escalada: usada para el logotipo */
    svg(d, fill, tx, ty, esc, evenodd) {
      const t = d.match(/[MLCZ]|-?\d*\.?\d+/g);
      let o = '', i = 0;
      const P = () => { const x = tx + (+t[i++]) * esc, y = ty + (+t[i++]) * esc; return `${n(x)} ${n(this.Y(y))}`; };
      while (i < t.length) {
        const c = t[i++];
        if (c === 'M') o += P() + ' m ';
        else if (c === 'L') o += P() + ' l ';
        else if (c === 'C') o += P() + ' ' + P() + ' ' + P() + ' c ';
        else if (c === 'Z') o += 'h ';
      }
      this.c.push(`q ${rgb(fill)} rg ${o}${evenodd ? 'f*' : 'f'} Q`);
    }
    async blob() {
      const enc = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
      const comprimir = async u8 => {
        if (typeof CompressionStream === 'undefined') return null;
        const s = new Blob([u8]).stream().pipeThrough(new CompressionStream('deflate'));
        return new Uint8Array(await new Response(s).arrayBuffer());
      };
      const objs = [];
      const np = this.pags.length, primera = 5;
      objs[1] = enc('<< /Type /Catalog /Pages 2 0 R >>');
      objs[2] = enc(`<< /Type /Pages /Count ${np} /Kids [${this.pags.map((_, i) => `${primera + i * 2} 0 R`).join(' ')}] >>`);
      objs[3] = enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      objs[4] = enc('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      for (let i = 0; i < np; i++) {
        const pid = primera + i * 2, cid = pid + 1;
        objs[pid] = enc(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${n(this.w)} ${n(this.h)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${cid} 0 R >>`);
        const raw = enc(this.pags[i].join('\n')), z = await comprimir(raw);
        const data = z || raw;
        const head = enc(`<< /Length ${data.length}${z ? ' /Filter /FlateDecode' : ''} >>\nstream\n`), tail = enc('\nendstream');
        const u = new Uint8Array(head.length + data.length + tail.length);
        u.set(head); u.set(data, head.length); u.set(tail, head.length + data.length);
        objs[cid] = u;
      }
      const partes = [enc('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')];
      let off = partes[0].length;
      const xref = [];
      for (let i = 1; i < objs.length; i++) {
        const h = enc(`${i} 0 obj\n`), f = enc('\nendobj\n');
        xref[i] = off;
        partes.push(h, objs[i], f);
        off += h.length + objs[i].length + f.length;
      }
      const tabla = `xref\n0 ${objs.length}\n0000000000 65535 f \n` + xref.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('');
      partes.push(enc(tabla + `trailer\n<< /Size ${objs.length} /Root 1 0 R >>\nstartxref\n${off}\n%%EOF`));
      return new Blob(partes, { type: 'application/pdf' });
    }
  }
  return { Doc, ancho, corta };
})();
