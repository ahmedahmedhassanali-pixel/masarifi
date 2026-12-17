/* قراءة عداد رقمي (7-segment) من صورة — شغل محلي بالكامل، مفيش أي خدمة خارجية ولا نت.
   الفكرة: الصورة بتتحول رمادي، بيتحدد الجزء المضيء/الغامق اللي فيه الأرقام،
   بعدها بنقسّمه أعمدة لأرقام، وكل رقم بنشوف أنهي شرايح (a..g) منوّرة ونطلع الرقم. */
(function(global){
  'use strict';

  function toGray(data, w, h){
    const g = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < data.length; i += 4, j++) {
      g[j] = (data[i] * 0.299 + data[i+1] * 0.587 + data[i+2] * 0.114) | 0;
    }
    return g;
  }

  /* عتبة أوتسو */
  function otsu(gray){
    const hist = new Array(256).fill(0);
    for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
    const total = gray.length;
    let sum = 0;
    for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sumB = 0, wB = 0, best = 0, thr = 128;
    for (let t = 0; t < 256; t++) {
      wB += hist[t];
      if (!wB) continue;
      const wF = total - wB;
      if (!wF) break;
      sumB += t * hist[t];
      const mB = sumB / wB, mF = (sum - sumB) / wF;
      const between = wB * wF * (mB - mF) * (mB - mF);
      if (between > best) { best = between; thr = t; }
    }
    return thr;
  }

  /* مربع أكبر كتلة "مضيئة" (بعد العتبة) — ده اللي بيمثل الأرقام */
  function findBlock(mask, w, h){
    let minX = w, minY = h, maxX = -1, maxY = -1, count = 0;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (mask[y * w + x]) {
          count++;
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    if (count < 40 || maxX < 0) return null;
    return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, count: count };
  }

  /* تقسيم الأعمدة لأرقام: نلاقي أعمدة فيها بكسلات منوّرة ونقطع عند الفراغات */
  function splitDigits(mask, w, box){
    const colOn = new Array(w).fill(0);
    for (let y = box.y; y < box.y + box.h; y++) {
      for (let x = box.x; x < box.x + box.w; x++) {
        if (mask[y * w + x]) colOn[x]++;
      }
    }
    const rows = box.h;
    const minCol = Math.max(2, Math.round(rows * 0.06));
    const runs = [];
    let start = -1;
    for (let x = box.x; x < box.x + box.w; x++) {
      const on = colOn[x] >= minCol;
      if (on && start < 0) start = x;
      if ((!on || x === box.x + box.w - 1) && start >= 0) {
        const end = on ? x : x - 1;
        if (end - start + 1 >= Math.max(3, Math.round(rows * 0.10))) runs.push({ x: start, w: end - start + 1 });
        start = -1;
      }
    }
    return runs;
  }

  const SEG = {
    a: [0.22, 0.05, 0.78, 0.16],
    b: [0.72, 0.12, 0.92, 0.45],
    c: [0.72, 0.55, 0.92, 0.88],
    d: [0.22, 0.84, 0.78, 0.95],
    e: [0.08, 0.55, 0.28, 0.88],
    f: [0.08, 0.12, 0.28, 0.45],
    g: [0.22, 0.45, 0.78, 0.56]
  };
  const MAP = {
    'abcdef': '0', 'bc': '1', 'abdeg': '2', 'abcdg': '3', 'bcfg': '4',
    'acdfg': '5', 'acdefg': '6', 'abc': '7', 'abcdefg': '8', 'abcdfg': '9'
  };

  /* حدود الرقم نفسه جوه العمود اللي اتقسم */
  function digitBox(mask, w, r, box){
    let minX = 1e9, minY = 1e9, maxX = -1, maxY = -1;
    for (let y = box.y; y < box.y + box.h; y++) {
      for (let x = r.x; x < r.x + r.w; x++) {
        if (mask[y * w + x]) {
          if (x < minX) minX = x; if (x > maxX) maxX = x;
          if (y < minY) minY = y; if (y > maxY) maxY = y;
        }
      }
    }
    if (maxX < 0) return null;
    return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
  }

  function readDigit(mask, w, dx, dw, box){
    const on = {};
    Object.keys(SEG).forEach(function(k){
      const s = SEG[k];
      const x0 = dx + Math.round(s[0] * dw), x1 = dx + Math.round(s[2] * dw);
      const y0 = box.y + Math.round(s[1] * box.h), y1 = box.y + Math.round(s[3] * box.h);
      let lit = 0, tot = 0;
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          if (x < 0 || y < 0 || x >= w) continue;
          tot++;
          if (mask[y * w + x]) lit++;
        }
      }
      on[k] = tot > 0 && (lit / tot) >= 0.42;
    });
    const key = Object.keys(on).filter(function(k){ return on[k]; }).sort().join('');
    return MAP[key] || null;
  }

  /* بياخد ImageData وبيرجّع {text, ok} — text نص الأرقام اللي اتقرت */
  function readFromImageData(img, opts){
    opts = opts || {};
    const w = img.width, h = img.height;
    const gray = toGray(img.data, w, h);
    const thr = otsu(gray);
    const out = [];
    for (let pass = 0; pass < 2; pass++) {
      /* pass 0: الأرقام غامقة على أرضية فاتحة — pass 1: مضيئة على غامقة */
      const mask = new Uint8Array(w * h);
      for (let i = 0; i < gray.length; i++) mask[i] = pass === 0 ? (gray[i] < thr ? 1 : 0) : (gray[i] >= thr ? 1 : 0);
      const box = findBlock(mask, w, h);
      if (!box) continue;
      if (box.w < 30 || box.h < 12) continue;
      const runs = splitDigits(mask, w, box);
      if (runs.length < 3 || runs.length > 9) continue;
      let text = '';
      let bad = 0;
      runs.forEach(function(r){
        const gb = digitBox(mask, w, r, box);
        if (!gb) { bad++; text += '?'; return; }
        /* عمود رفيع جدًا = الرقم 1 (شريحتين على اليمين بس) */
        if (gb.w / gb.h < 0.34) { text += '1'; return; }
        const d = readDigit(mask, w, gb.x, gb.w, gb);
        if (d == null) { bad++; text += '?'; } else text += d;
      });
      out.push({ text: text, bad: bad, digits: runs.length, polarity: pass === 0 ? 'dark' : 'light' });
    }
    out.sort(function(a, b){ return (a.bad - b.bad) || (b.digits - a.digits); });
    if (!out.length) return { ok: false, text: '' };
    return { ok: out[0].bad === 0, text: out[0].text, candidates: out };
  }

  global.OCR7 = { readFromImageData: readFromImageData, readDigit: readDigit };
})(typeof window !== 'undefined' ? window : this);
