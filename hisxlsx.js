/* مصاريفي وأوبر — تصدير ملف الإكسل بتاع صاحب التطبيق نفسه.
   بناخد نسخة الملف الأصلية (template.xlsx) وبنسيب الصيغ والتنسيق والقوايم المنسدلة زي ما هي،
   وبنكتب بس الخلايا اللي هو بيكتبها بإيده: الأيام، الصيانة، الثابت، المتغير، الديون، والتواريخ. */
(function (root) {
  const SHEETS = ['xl/worksheets/sheet1.xml', 'xl/worksheets/sheet2.xml', 'xl/worksheets/sheet3.xml'];
  const HIS_MAP = ["C2:64,G2:64,A15:57,C15:57,E15:57,G15:57,A23:13,B23:14,C23:15,D23:15,F23:15,A24:13,B24:14,C24:15,D24:15,F24:15,A25:13,B25:14,C25:15,D25:15,F25:15,A26:13,B26:14,C26:15,D26:15,F26:15,A27:13,B27:14,C27:15,D27:15,F27:15,A28:13,B28:14,C28:15,D28:15,F28:15,A29:13,B29:14,C29:15,D29:15,F29:15,A30:13,B30:14,C30:15,D30:15,F30:15,A31:13,B31:14,C31:15,D31:15,F31:15,O31:,A32:13,B32:14,C32:15,D32:15,F32:15,A33:13,B33:14,C33:15,D33:15,F33:15,A34:13,B34:14,C34:15,D34:15,F34:15,A35:13,B35:14,C35:15,D35:15,F35:15,A36:13,B36:14,C36:15,D36:15,F36:15,A37:13,B37:14,C37:15,D37:15,F37:15,A38:13,B38:14,C38:15,D38:15,F38:15,A39:13,B39:14,C39:15,D39:15,F39:15,A40:13,B40:14,C40:15,D40:15,F40:15,A41:13,B41:14,C41:15,D41:15,F41:15,A42:13,B42:14,C42:15,D42:15,F42:15,A43:13,B43:14,C43:15,D43:15,F43:15,A44:13,B44:14,C44:15,D44:15,F44:15,A45:13,B45:14,C45:15,D45:15,F45:15,A46:13,B46:14,C46:15,D46:15,F46:15,A47:13,B47:14,C47:15,D47:15,F47:15,A48:13,B48:14,C48:15,D48:15,F48:15,A49:13,B49:14,C49:15,D49:15,F49:15,A50:13,B50:14,C50:15,D50:15,F50:15,A51:13,B51:14,C51:15,D51:15,F51:15,A52:13,B52:14,C52:15,D52:15,F52:15,A53:13,B53:14,C53:15,D53:15,F53:15,A58:40,B58:55,D58:39,E58:38,A59:40,B59:55,D59:39,E59:38,A60:40,B60:55,D60:39,E60:38,A61:40,B61:55,D61:39,E61:38,A62:40,B62:55,D62:39,E62:38,A63:40,B63:55,D63:39,E63:38,A64:40,B64:55,D64:39,E64:38,A65:40,B65:55,D65:39,E65:38,A66:40,B66:55,D66:39,E66:38,A67:40,B67:55,D67:39,E67:38,A68:40,B68:55,D68:39,E68:38,A69:40,B69:55,D69:39,E69:38,A70:40,B70:55,D70:39,E70:38,A71:40,B71:55,D71:39,E71:38,A72:40,B72:55,D72:39,E72:38", "A17:18,B17:16,C17:23,A18:24,B18:17,C18:25,A19:18,B19:16,C19:23,A20:24,B20:17,C20:25,A21:18,B21:16,C21:23,A22:24,B22:17,C22:25,A23:18,B23:16,C23:23,A24:24,B24:17,C24:25,A25:18,B25:16,C25:23,A26:24,B26:17,C26:25,A27:18,B27:16,C27:23,A32:26,B32:24,C32:14,A33:26,B33:18,C33:14,A34:26,B34:24,C34:14,A35:26,B35:18,C35:14,A36:26,B36:24,C36:14,A37:26,B37:18,C37:14,A38:26,B38:24,C38:14,A39:26,B39:18,C39:14,A40:26,B40:24,C40:14,A45:18,B45:16,C45:23,A46:24,B46:17,C46:25,A47:18,B47:16,C47:23", "A2:27,A3:27,A4:27,A5:27,A6:27,A7:27,A8:27,A9:27,A10:27,A11:27,A12:27,A13:27,A14:27,A15:27,A16:27,A17:27,A18:27,A19:27,A20:27,A21:27,A22:27,A23:27,A24:27,A25:27,A26:27,A27:27,A28:27,A29:27,A30:27,A31:27,A32:27,A33:27,A34:27,A35:27,A36:27,A37:27,A38:27,A39:27,A40:27,A41:27,A42:27,A43:27,A44:27,A45:27,A46:27,A47:27,A48:27,A49:27,A50:27,C2:27,C3:27,C4:27,C5:27,C6:27,C7:27,C8:27,C9:27,C10:27,C11:27,C12:27,C13:27,C14:27,C15:27,C16:27,C17:27,C18:27,C19:27,C20:27,C21:27,C22:27,C23:27,C24:27,C25:27,C26:27,C27:27,C28:27,C29:27,C30:27,C31:27,C32:27,C33:27,C34:27,C35:27,C36:27,C37:27,C38:27,C39:27,C40:27,C41:27,C42:27,C43:27,C44:27,C45:27,C46:27,C47:27,C48:27,C49:27,C50:27,C51:27,C52:27,C53:27,C54:27,C55:27,C56:27,C57:27,C58:27,C59:27,C60:27,C61:27,C62:27,C63:27,C64:27"];

  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(u8) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function parseMap(str) {
    const out = {};
    if (!str) return out;
    str.split(',').forEach(p => {
      if (!p) return;
      const i = p.indexOf(':');
      out[p.slice(0, i)] = p.slice(i + 1);
    });
    return out;
  }

  async function inflateRaw(u8) {
    if (typeof DecompressionStream === 'undefined') throw new Error('no DecompressionStream');
    const ds = new DecompressionStream('deflate-raw');
    const stream = new Blob([u8]).stream().pipeThrough(ds);
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  function u16(v, o, a) { a[o] = v & 255; a[o + 1] = (v >>> 8) & 255; }
  function u32(v, o, a) { a[o] = v & 255; a[o + 1] = (v >>> 8) & 255; a[o + 2] = (v >>> 16) & 255; a[o + 3] = (v >>> 24) & 255; }

  async function unzip(buf) {
    const u8 = new Uint8Array(buf);
    const dv = new DataView(u8.buffer);
    let eocd = -1;
    for (let i = u8.length - 22; i >= 0 && i > u8.length - 66000; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('bad zip');
    const count = dv.getUint16(eocd + 10, true);
    let p = dv.getUint32(eocd + 16, true);
    const entries = [];
    for (let i = 0; i < count; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('bad central dir');
      const method = dv.getUint16(p + 10, true);
      const csize = dv.getUint32(p + 20, true);
      const nameLen = dv.getUint16(p + 28, true);
      const extraLen = dv.getUint16(p + 30, true);
      const commentLen = dv.getUint16(p + 32, true);
      const lho = dv.getUint32(p + 42, true);
      const name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nameLen));
      const lNameLen = dv.getUint16(lho + 26, true);
      const lExtraLen = dv.getUint16(lho + 28, true);
      const start = lho + 30 + lNameLen + lExtraLen;
      const raw = u8.subarray(start, start + csize);
      entries.push({ name, method, raw });
      p += 46 + nameLen + extraLen + commentLen;
    }
    for (const e of entries) e.data = e.method === 8 ? await inflateRaw(e.raw) : e.raw;
    return entries;
  }

  function zipStore(entries) {
    const enc = new TextEncoder();
    const parts = [];
    const central = [];
    let offset = 0;
    for (const e of entries) {
      const name = enc.encode(e.name);
      const crc = crc32(e.data);
      const lh = new Uint8Array(30 + name.length);
      u32(0x04034b50, 0, lh); u16(20, 4, lh); u16(0, 6, lh); u16(0, 8, lh);
      u16(0, 10, lh); u16(0, 12, lh); u32(crc, 14, lh);
      u32(e.data.length, 18, lh); u32(e.data.length, 22, lh);
      u16(name.length, 26, lh); u16(0, 28, lh);
      lh.set(name, 30);
      parts.push(lh, e.data);
      const cd = new Uint8Array(46 + name.length);
      u32(0x02014b50, 0, cd); u16(20, 4, cd); u16(20, 6, cd); u16(0, 8, cd); u16(0, 10, cd);
      u16(0, 12, cd); u16(0, 14, cd); u32(crc, 16, cd);
      u32(e.data.length, 20, cd); u32(e.data.length, 24, cd);
      u16(name.length, 28, cd); u16(0, 30, cd); u16(0, 32, cd); u16(0, 34, cd);
      u16(0, 36, cd); u32(0, 38, cd); u32(offset, 42, cd);
      cd.set(name, 46);
      central.push(cd);
      offset += lh.length + e.data.length;
    }
    const cdSize = central.reduce((a, c) => a + c.length, 0);
    const eocd = new Uint8Array(22);
    u32(0x06054b50, 0, eocd); u16(0, 4, eocd); u16(0, 6, eocd);
    u16(entries.length, 8, eocd); u16(entries.length, 10, eocd);
    u32(cdSize, 12, eocd); u32(offset, 16, eocd); u16(0, 20, eocd);
    return new Blob([...parts, ...central, eocd], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  function serial(iso) {
    if (!iso) return null;
    const d = Date.parse(iso + 'T00:00:00Z');
    if (isNaN(d)) return null;
    return Math.round((d - Date.UTC(1899, 11, 30)) / 86400000);
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  }
  function cell(ref, style, val, asFormula) {
    const s = style ? ' s="' + style + '"' : '';
    if (val === null || val === undefined || val === '') return '<c r="' + ref + '"' + s + '/>';
    if (asFormula) return '<c r="' + ref + '"' + s + '><f>' + esc(val) + '</f></c>';
    if (typeof val === 'number' && isFinite(val)) return '<c r="' + ref + '"' + s + '><v>' + val + '</v></c>';
    return '<c r="' + ref + '"' + s + ' t="inlineStr"><is><t xml:space="preserve">' + esc(val) + '</t></is></c>';
  }

  function varItemsTotalOf(v) {
    const base = Number(v && v.amount) || 0;
    const subs = (v && Array.isArray(v.items)) ? v.items.reduce((a, s) => a + (Number(s.amount) || 0), 0) : 0;
    return base + subs;
  }

  /* db: {days, fixed, variable, maintenance, debts, settings} */
  async function build(db, templateBuf) {
    const entries = await unzip(templateBuf);
    const sheets = {};
    SHEETS.forEach((n, i) => {
      const e = entries.find(x => x.name === n);
      sheets[i] = { entry: e, xml: new TextDecoder().decode(e.data), map: parseMap(HIS_MAP[i]) };
    });
    const notes = [];

    function put(sh, ref, val, asFormula) {
      const st = sheets[sh].map[ref];
      const re = new RegExp('<c r="' + ref + '"(?: s="[0-9]*")?/>');
      const xml = sheets[sh].xml;
      if (!re.test(xml)) { notes.push('missing ' + ref); return; }
      sheets[sh].xml = xml.replace(re, () => cell(ref, st, val, asFormula));
    }

    /* ---- لوحة أوبر ---- */
    const days = (db.days || []).slice().sort((a, b) => a.date < b.date ? -1 : 1);
    const CAP_DAYS = 31, CAP_MAINT = 15, CAP_FIXED = 11, CAP_VAR = 9, CAP_DEBT = 3;
    if (days.length > CAP_DAYS) notes.push('أيام أكتر من ' + CAP_DAYS);
    days.slice(0, CAP_DAYS).forEach((d, i) => {
      const r = 23 + i;
      put(0, 'A' + r, serial(d.date));
      put(0, 'B' + r, d.start === '' || d.start == null ? null : Number(d.start));
      put(0, 'C' + r, d.end === '' || d.end == null ? null : Number(d.end));
      put(0, 'D' + r, Number(d.uber) || 0);
      put(0, 'F' + r, Number(d.gasPaid) || 0);
    });
    if (days.length) {
      put(0, 'C2', serial(days[0].date));
      put(0, 'G2', serial(days[days.length - 1].date));
    }
    const st = db.settings || {};
    put(0, 'A15', Number(st.fuel) || 0);
    put(0, 'C15', Number(st.maint) || 0);
    put(0, 'E15', Number(st.gear) || 0);
    put(0, 'G15', Number(st.oil) || 0);

    const maint = (db.maintenance || []).slice(0, CAP_MAINT);
    if ((db.maintenance || []).length > CAP_MAINT) notes.push('صيانة أكتر من ' + CAP_MAINT);
    maint.forEach((m, i) => {
      const r = 58 + i;
      put(0, 'A' + r, serial(m.date));
      put(0, 'B' + r, m.item || 'غيره');
      put(0, 'D' + r, Number(m.amount) || 0);
      put(0, 'E' + r, m.memo || m.note || '');
    });

    /* ---- لوحة التقرير ---- */
    const fixed = (db.fixed || []).slice(0, CAP_FIXED);
    if ((db.fixed || []).length > CAP_FIXED) notes.push('ثابت أكتر من ' + CAP_FIXED);
    fixed.forEach((f, i) => {
      const r = 17 + i;
      put(1, 'A' + r, f.name || '');
      put(1, 'B' + r, Number(f.amount) || 0);
      put(1, 'C' + r, f.paid ? '√' : '×');
    });

    const vars = (db.variable || []).slice().sort((a, b) => (a.date || '') < (b.date || '') ? -1 : 1);
    if (vars.length > CAP_VAR) notes.push('متغير أكتر من ' + CAP_VAR);
    vars.slice(0, CAP_VAR).forEach((v, i) => {
      const r = 32 + i;
      put(1, 'A' + r, serial(v.date));
      put(1, 'B' + r, v.name || '');
      const items = Array.isArray(v.items) ? v.items : [];
      const base = Number(v.amount) || 0;
      if (items.length) {
        const parts = [base].concat(items.map(x => Number(x.amount) || 0)).filter(x => x !== 0);
        put(1, 'C' + r, parts.length ? parts.join('+') : 0, true);   // =600+100 زي أسلوبه
        if (parts.length) {                                          /* القيمة المحسوبة جوه الخلية كمان */
          const vsum = parts.reduce((a, b) => a + b, 0);
          const rr = new RegExp('(<c r="C' + r + '"[^>]*>)(<f>[^<]*</f>)(</c>)');
          const mm = sheets[1].xml.match(rr);
          if (mm) sheets[1].xml = sheets[1].xml.replace(rr, () => mm[1] + mm[2] + '<v>' + (Math.round(vsum * 1e6) / 1e6) + '</v>' + mm[3]);
        }
      } else {
        put(1, 'C' + r, base === 0 ? null : base);
      }
    });

    const debts = (db.debts || []).slice(0, CAP_DEBT);
    if ((db.debts || []).length > CAP_DEBT) notes.push('ديون أكتر من ' + CAP_DEBT);
    debts.forEach((x, i) => {
      const r = 45 + i;
      put(1, 'A' + r, x.name || '');
      const amt = Number(x.amount) || 0;
      put(1, 'B' + r, amt === 0 ? null : amt);
      put(1, 'C' + r, x.due || '');
    });

    /* ---- قايمة التواريخ ---- */
    const first = days.length ? days[0].date : new Date().toISOString().slice(0, 10);
    const y0 = Number(first.slice(0, 4));
    for (let i = 0; i < 24; i++) {
      const m = new Date(Date.UTC(y0, i, 1));
      const startIso = m.toISOString().slice(0, 10);
      const endIso = new Date(Date.UTC(y0, i + 1, 0)).toISOString().slice(0, 10);
      put(2, 'A' + (2 + i * 2), serial(startIso));
      put(2, 'A' + (3 + i * 2), serial(endIso));
    }
    const d0 = Date.parse(first + 'T00:00:00Z') - 15 * 86400000;
    for (let i = 0; i < 63; i++) {
      put(2, 'C' + (2 + i), Math.round((d0 + i * 86400000 - Date.UTC(1899, 11, 30)) / 86400000));
    }

    /* ---- نتيجة كل صيغة تتكتب جواها كمان، عشان الأرقام تبان في أي برنامج قبل ما يعيد الحساب ---- */
    const R = v => Math.round(v * 1e6) / 1e6;
    const OLD_FROM = '2026-12-10', OLD_RATE = 2.1;   /* نفس الثوابت اللي في صيغ ملفه */
    const fuelNew = Number(st.fuel) || 0;
    const maintRate = Number(st.maint) || 0, gearRate = Number(st.gear) || 0, oilRate = Number(st.oil) || 0;
    const dRows = [];
    days.slice(0, CAP_DAYS).forEach((d, i) => {
      const start = d.start === '' || d.start == null ? null : Number(d.start);
      const end = d.end === '' || d.end == null ? null : Number(d.end);
      const uber = Number(d.uber) || 0, gasPaid = Number(d.gasPaid) || 0;
      const km = (start == null || end == null) ? null : end - start;
      const gear = km == null ? null : km * gearRate;
      const oil = km == null ? null : km * oilRate;
      const maint = km == null ? null : km * maintRate;
      const maintTot = km == null ? null : gear + oil + maint;
      const fuelRate = d.date < OLD_FROM ? OLD_RATE : fuelNew;
      const fuelCost = km == null ? null : km * fuelRate;
      const fuelLeft = (fuelCost == null) ? null : fuelCost - gasPaid;
      const cost = km == null ? null : (d.date < OLD_FROM ? Math.max(fuelCost, gasPaid) : fuelCost) + maintTot;
      const profit = cost == null ? null : uber - cost;
      dRows.push({ r: 23 + i, km, gear, oil, maint, maintTot, fuelCost, fuelLeft, cost, profit, uber, gasPaid });
    });
    function putCalc(sh, ref, val) {
      const xml = sheets[sh].xml;
      const re = new RegExp('(<c r="' + ref + '"[^>]*>)(<f>[^<]*</f>)(<v\\s*/>|<v>[^<]*</v>)?(</c>)');
      const m = xml.match(re);
      if (!m) { notes.push('no formula ' + ref); return; }
      let open = m[1].replace(/ t="[^"]*"/, '');
      let body;
      if (typeof val === 'string') { open = open.replace(/>$/, ' t="str">'); body = '<v>' + esc(val) + '</v>'; }
      else if (val == null) { return; }
      else body = '<v>' + R(val) + '</v>';
      sheets[sh].xml = xml.replace(re, () => open + m[2] + body + m[4]);
    }
    const sum = (arr, k) => arr.reduce((a, x) => a + (x[k] == null ? 0 : x[k]), 0);
    dRows.forEach(x => {
      if (x.km == null) return;
      putCalc(0, 'E' + x.r, x.km); putCalc(0, 'G' + x.r, x.fuelLeft); putCalc(0, 'H' + x.r, x.maintTot);
      putCalc(0, 'I' + x.r, x.gear); putCalc(0, 'J' + x.r, x.oil); putCalc(0, 'K' + x.r, x.cost);
      putCalc(0, 'L' + x.r, x.profit); putCalc(0, 'M' + x.r, x.maint); putCalc(0, 'N' + x.r, x.fuelCost);
    });
    const totKm = sum(dRows, 'km'), totUber = sum(dRows, 'uber'), totGas = sum(dRows, 'gasPaid');
    const totGear = sum(dRows, 'gear'), totOil = sum(dRows, 'oil'), totMaint = sum(dRows, 'maint');
    const totFuelLeft = sum(dRows, 'fuelLeft'), totCost = sum(dRows, 'cost'), totProfit = sum(dRows, 'profit');
    const workDays = dRows.filter(x => x.uber > 0).length;
    if (days.length) {
      putCalc(0, 'N1', serial(days[0].date)); putCalc(0, 'N2', serial(days[days.length - 1].date)); putCalc(0, 'N3', 0);
    }
    putCalc(0, 'A5', totKm); putCalc(0, 'C5', workDays);
    putCalc(0, 'E5', workDays ? totKm / workDays : 0); putCalc(0, 'G5', workDays ? totProfit / workDays : 0);
    putCalc(0, 'A8', totMaint); putCalc(0, 'C8', totGear); putCalc(0, 'E8', totOil);
    putCalc(0, 'G9', totMaint + totGear + totOil);
    putCalc(0, 'A12', totCost); putCalc(0, 'G12', totProfit);
    putCalc(0, 'D12', totKm ? totProfit / totKm : 0);
    putCalc(0, 'A20', totMaint); putCalc(0, 'C20', totGear); putCalc(0, 'E20', totOil);
    putCalc(0, 'G20', totGear + totOil + totMaint);
    putCalc(0, 'D54', totUber); putCalc(0, 'E54', totKm); putCalc(0, 'F54', totGas);
    putCalc(0, 'G54', totFuelLeft); putCalc(0, 'H54', totMaint + totGear + totOil);
    putCalc(0, 'I54', totGear); putCalc(0, 'J54', totOil); putCalc(0, 'K54', totCost); putCalc(0, 'L54', totProfit);
    const paidM = k => (db.maintenance || []).slice(0, CAP_MAINT).filter(m => (m.item || '') === k).reduce((a, m) => a + (Number(m.amount) || 0), 0);
    putCalc(0, 'C76', totMaint); putCalc(0, 'D76', paidM('صيانة')); putCalc(0, 'E76', totMaint - paidM('صيانة'));
    putCalc(0, 'C77', totGear); putCalc(0, 'D77', paidM('زيت فتيس')); putCalc(0, 'E77', totGear - paidM('زيت فتيس'));
    putCalc(0, 'C78', totOil); putCalc(0, 'D78', paidM('زيت ماتور')); putCalc(0, 'E78', totOil - paidM('زيت ماتور'));
    putCalc(0, 'C79', totMaint + totGear + totOil);
    putCalc(0, 'D79', paidM('صيانة') + paidM('زيت فتيس') + paidM('زيت ماتور'));
    putCalc(0, 'E79', (totMaint + totGear + totOil) - (paidM('صيانة') + paidM('زيت فتيس') + paidM('زيت ماتور')));

    const fixedSum = fixed.reduce((a, f) => a + (Number(f.amount) || 0), 0);
    const varSum = vars.slice(0, CAP_VAR).reduce((a, v) => a + varItemsTotalOf(v), 0);
    const debtSum = debts.reduce((a, x) => a + (Number(x.amount) || 0), 0);
    putCalc(1, 'B28', fixedSum); putCalc(1, 'B6', fixedSum); putCalc(1, 'B7', varSum);
    putCalc(1, 'B8', fixedSum + varSum); putCalc(1, 'C41', varSum); putCalc(1, 'B48', debtSum);
    putCalc(1, 'D6', workDays); putCalc(1, 'D7', totKm); putCalc(1, 'D8', totUber);
    putCalc(1, 'D9', totCost); putCalc(1, 'D10', totProfit);
    putCalc(1, 'D11', workDays ? totProfit / workDays : 0); putCalc(1, 'D12', totKm ? totProfit / totKm : 0);
    putCalc(1, 'B11', totProfit); putCalc(1, 'B12', fixedSum + varSum); putCalc(1, 'B13', totProfit - (fixedSum + varSum));
    putCalc(1, 'G4', fixedSum); putCalc(1, 'G5', varSum); putCalc(1, 'G6', totCost); putCalc(1, 'G7', totProfit);

    const dd = iso => { const p = String(iso || '').split('-'); return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : ''; };
    if (days.length) putCalc(1, 'A2', 'من ' + dd(days[0].date) + ' إلى ' + dd(days[days.length - 1].date));
    for (let i = 0; i < 63; i++) {
      const t = new Date(d0 + i * 86400000);
      putCalc(2, 'E' + (2 + i), dd(t.toISOString().slice(0, 10)));
    }

    entries.forEach((e, i) => {
      const idx = SHEETS.indexOf(e.name);
      if (idx >= 0) e.data = new TextEncoder().encode(sheets[idx].xml);
    });
    return { blob: zipStore(entries), notes };
  }

  root.HIS = { build, unzip };
})(typeof window !== 'undefined' ? window : globalThis);
