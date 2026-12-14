/* مصاريفي وأوبر — البيانات والحسابات
   نسخة النشر: مفيش أي بيانات شخصية. كل الحقول فاضية وجاهزة لإدخال صاحب التطبيق. */
const KEY = 'masarifi.db.v1';

function uid(p){ return p + Math.random().toString(36).slice(2,8) + Date.now().toString(36).slice(-3); }

function seedDB(){
  return {
    v: 1,
    settings: {
      fuel: 2,            // بنزين وغاز — جنيه/كم (قيمة افتراضية، تظبطها من شاشة المعدلات)
      maint: 1,           // صيانة
      gear: 0.1,          // زيت فتيس
      oil: 0.3,           // زيت موتور
      oldFuel: 1.8,       // سعر البنزين القديم
      oldFuelUntil: '2026-12-10'
    },
    days: [],
    fixed: [],
    variable: [],
    maintenance: [],
    debts: []
  };
}

let DB = null;
function loadDB(){
  try {
    const raw = localStorage.getItem(KEY);
    DB = raw ? JSON.parse(raw) : seedDB();
    if (!DB || !Array.isArray(DB.days)) DB = seedDB();
  } catch(e){ DB = seedDB(); }
  return DB;
}
function saveDB(opts){
  opts = opts || {};
  if (!opts.noSnap && typeof pushSnapshot === 'function') pushSnapshot('تلقائي');
  const body = JSON.stringify(DB);
  try { localStorage.setItem(KEY, body); return true; }
  catch(e){
    /* المساحة اتملت: نفضّي أقدم النسخ ونحاول تاني */
    try {
      const SNAP = 'masarifi.snapshots.v1';
      const list = JSON.parse(localStorage.getItem(SNAP) || '[]');
      for (const keep of [4, 1, 0]) {
        try { localStorage.setItem(SNAP, JSON.stringify(list.slice(0, keep))); } catch(err){}
        try { localStorage.setItem(KEY, body); return true; } catch(err){}
      }
    } catch(err){}
    try { toast('الذاكرة مليانة — اعمل نسخة احتياطية'); } catch(err){}
    return false;
  }
}
/* الهجرة القديمة كانت بتشيل الدفعات اللي من غير بند وتزوّدها على التقديري —
   دلوقتي مبنمسحش أي دفعة: بترجع «دفعات غير مصنفة» والزيادة بتتصفّر. */
function migrateUncat(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migUncat === 2) return false;
  let changed = false;
  if (DB.settings.migUncat === 1) {
    const ex = DB.settings.maintExtra || {};
    const tot = (Number(ex.maint) || 0) + (Number(ex.gear) || 0) + (Number(ex.oil) || 0);
    if (tot > 0) {
      let firstStart = '';
      try { const ms = workMonths(); firstStart = ms.length ? ms[0].start : ''; } catch(e){}
      DB.maintenance = DB.maintenance || [];
      DB.maintenance.push({ id: uid('m'), date: firstStart || todayISO(), item: '', amount: tot, note: 'استرجاع' });
      changed = true;
    }
    DB.settings.maintExtra = { maint:0, gear:0, oil:0 };
  } else if (!DB.settings.maintExtra) {
    DB.settings.maintExtra = { maint:0, gear:0, oil:0 };
  }
  DB.settings.migUncat = 2;
  if (changed) { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){} }
  return changed;
}

/* استرجاع بنود ودفعات الصيانة من النسخ المحفوظة (بعد أي حذف/هجرة ضيّعت حاجة).
   مبيحذفش أي حاجة — بيضيف الناقص بس، وبياخد نسخة قبل ما يلمس. */
function restoreMaintFromSnapshots(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migRestoreMaint === 1) return false;
  let list = [];
  try { list = JSON.parse(localStorage.getItem('masarifi.snapshots.v1') || '[]'); } catch(e){ list = []; }
  let f0 = '';
  try { const ms0 = workMonths(); f0 = ms0.length ? ms0[0].start : ''; } catch(e){}
  const nd = d => String(d || '') || f0;   /* الدفعة بدون تاريخ = أول الشهر */
  const key = m => [nd(m && m.date), String(m && m.item || '').trim(), Math.round((Number(m && m.amount) || 0) * 100)].join('|');
  const have = {};
  (DB.maintenance || []).forEach(m => { have[key(m)] = 1; });
  let best = null, bestN = -1;
  (Array.isArray(list) ? list : []).forEach(s => {
    try {
      const b = JSON.parse(s.body);
      const n = (b.maintenance || []).length + (b.settings && b.settings.maintItems ? b.settings.maintItems.length : 0);
      if (n > bestN) { bestN = n; best = b; }
    } catch(e){}
  });
  DB.settings.migRestoreMaint = 1;
  if (!best) return false;
  const add = (best.maintenance || []).filter(m => m && !have[key(m)]);
  const bs = best.settings || {};
  const newItems = (Array.isArray(bs.maintItems) ? bs.maintItems : []).filter(x => x && x.k && x.name);
  const curItems = DB.settings.maintItems || [];
  const missItems = newItems.filter(x => !curItems.some(y => y.k === x.k));
  if (!add.length && !missItems.length) return false;
  if (typeof pushSnapshot === 'function') pushSnapshot('قبل استرجاع بنود الصيانة');
  if (add.length) {
    DB.maintenance = (DB.maintenance || []).concat(add.map(m => ({
      id: m.id || uid('m'), date: String(m.date || ''), item: String(m.item || ''),
      amount: Number(m.amount) || 0, note: String(m.note || '')
    })));
  }
  if (missItems.length) {
    DB.settings.maintItems = curItems.concat(missItems);
    if (bs.maintEvery) { DB.settings.maintEvery = DB.settings.maintEvery || {};
      missItems.forEach(x => { if (bs.maintEvery[x.k]) DB.settings.maintEvery[x.k] = bs.maintEvery[x.k]; }); }
    if (bs.maintRate) { DB.settings.maintRate = DB.settings.maintRate || {};
      missItems.forEach(x => { if (bs.maintRate[x.k] != null) DB.settings.maintRate[x.k] = bs.maintRate[x.k]; }); }
  }
  /* أي بند كان موجود في النسخة القديمة واتخفي → يظهر تاني */
  if (Array.isArray(DB.settings.maintHidden) && missItems.length) {
    DB.settings.maintHidden = DB.settings.maintHidden.filter(k => !missItems.some(x => x.k === k));
  }
  /* أي بند مخفي وليه دفعة موجودة → يظهر تاني */
  if (Array.isArray(DB.settings.maintHidden) && DB.settings.maintHidden.length) {
    const names = {};
    (DB.maintenance || []).forEach(m => { const n = String(m.item || '').trim(); if (n) names[n] = 1; });
    DB.settings.maintHidden = DB.settings.maintHidden.filter(k => {
      const base = (typeof MAINT_ITEMS !== 'undefined') ? MAINT_ITEMS.filter(x => x.k === k)[0] : null;
      const cu = ((DB.settings.maintItems) || []).filter(x => x && x.k === k)[0];
      const nm = ((DB.settings.maintNames || {})[k]) || (base ? base.name : '') || (cu ? cu.name : '');
      return !(nm && names[nm]);
    });
  }
  try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){}
  return true;
}

/* دفعة مسجلة من غير تاريخ: تتثبت على تاريخ أول شهر شغل وتتحفظ —
   عشان ما تقعش من الحساب لما الشهور تتغيّر */
function pinUndatedPayments(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migPinDate === 1) return false;
  let firstStart = '';
  try { const ms = workMonths(); firstStart = ms.length ? ms[0].start : ''; } catch(e){}
  if (!firstStart) return false;
  let changed = false;
  (DB.maintenance || []).forEach(m => {
    if (!m.date) { m.date = firstStart; changed = true; }
  });
  DB.settings.migPinDate = 1;
  try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){}
  return changed;
}

/* مصروف متغير من غير تاريخ: يتثبت على أول شهر شغل عشان ما يتكررش في كل شهر */
function pinUndatedVariable(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migPinVar === 1) return false;
  let firstStart = '';
  try { const ms = workMonths(); firstStart = ms.length ? ms[0].start : ''; } catch(e){}
  if (!firstStart) return false;
  let changed = false;
  (DB.variable || []).forEach(v => { if (!v.date) { v.date = firstStart; changed = true; } });
  DB.settings.migPinVar = 1;
  try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){}
  return changed;
}

/* كل سجل لازم يكون ليه id — بيانات ملف الاستعادة والشيت بتيجي من غير id */
function ensureIds(){
  let changed = false;
  ['days','fixed','variable','maintenance','debts'].forEach(k => {
    if (!Array.isArray(DB[k])) { DB[k] = []; changed = true; }
    DB[k].forEach(r => { if (!r.id) { r.id = uid(k.slice(0,1)); changed = true; } });
  });
  DB.variable.forEach(v => {
    if (Array.isArray(v.items)) {
      v.items.forEach(s => { if (!s.id) { s.id = uid('s'); changed = true; } });
    }
  });
  if (changed) { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){} }
  return changed;
}

/* ---------- الحسابات ---------- */
function rateFor(date){
  return (date && date < DB.settings.oldFuelUntil) ? DB.settings.oldFuel : DB.settings.fuel;
}
function calcDay(d){
  const has = d.start !== '' && d.start != null && d.end !== '' && d.end != null;
  const km = has ? (numv(d.end) - numv(d.start)) : 0;
  const fuel = km * rateFor(d.date);
  const gear = km * DB.settings.gear;
  const oil = km * DB.settings.oil;
  const maint = km * DB.settings.maint;
  const maintTotal = gear + oil + maint;
  const gasPaid = Number(d.gasPaid) || 0;
  const fuelCost = (d.date < DB.settings.oldFuelUntil) ? Math.max(fuel, gasPaid) : fuel;
  const cost = fuelCost + maintTotal;
  const profit = (Number(d.uber) || 0) - cost;
  return { km, fuel, fuelCost, gear, oil, maint, maintTotal, gasPaid, fuelLeft: fuel - gasPaid, cost, profit };
}

function dayTotals(days){
  const t = { km:0, uber:0, cost:0, profit:0, fuel:0, maintTotal:0, gasPaid:0, days:0 };
  days.forEach(d => {
    const c = calcDay(d);
    t.km += c.km; t.uber += Number(d.uber)||0; t.cost += c.cost; t.profit += c.profit;
    t.fuel += c.fuel; t.maintTotal += c.maintTotal; t.gasPaid += c.gasPaid;
    if ((Number(d.uber)||0) > 0) t.days += 1;
  });
  t.avgKm = t.days ? t.km / t.days : 0;
  t.avgProfit = t.days ? t.profit / t.days : 0;
  t.perKm = t.km ? t.profit / t.km : 0;
  return t;
}

function fixedTotal(){ return DB.fixed.reduce((a,f)=> a + (Number(f.amount)||0), 0); }
/* بند متغير ممكن يكون فيه بنود فرعية: المبلغ بيبقى مجموعها */
/* إجمالي البند = مبلغه هو + مجموع بنوده الفرعية (البنود زيادة عليه) */
function varItemsTotal(v){
  const base = Number(v && v.amount) || 0;
  const subs = (v && Array.isArray(v.items))
    ? v.items.reduce((a,s)=> a + (Number(s.amount)||0), 0) : 0;
  return base + subs;
}
function syncVarAmount(v){ return v; }

/* النسخة القديمة كانت بتستبدل مبلغ البند بمجموع بنوده؛ نرجّع المبلغ الأصلي من نسخة قديمة */
function migrateVarItems(){
  const legacy = DB.variable.filter(v => Array.isArray(v.items) && v.items.length &&
    Number(v.amount) === v.items.reduce((a,s)=> a + (Number(s.amount)||0), 0));
  if (!legacy.length) return false;
  let snaps = [];
  try { snaps = JSON.parse(localStorage.getItem(SNAP_KEY) || '[]'); } catch(e){}
  const done = [];
  legacy.forEach(v => {
    let found = null, when = '';
    for (const s of snaps) {
      try {
        const old = (JSON.parse(s.body).variable || []).find(x => x.id === v.id);
        if (old && !(old.items && old.items.length) && Number(old.amount) > 0) { found = Number(old.amount); when = s.at || ''; break; }
      } catch(e){}
    }
    v.amount = found == null ? 0 : found;
    if (found != null) done.push({ name: v.name, amount: found, at: when });
  });
  if (done.length) { try { localStorage.setItem('masarifi.recovered', JSON.stringify(done)); } catch(e){} }
  return done.length ? done : false;
}
function varTotal(){ return DB.variable.reduce((a,v)=> a + varItemsTotal(v), 0); }
function maintItemRate(k){
  const m = (DB.settings && DB.settings.maintRate) || {};
  if (m[k] !== undefined && m[k] !== null && m[k] !== '') return Number(m[k]) || 0;
  if (k === 'oil') return Number(DB.settings.oil) || 0;
  if (k === 'gear') return Number(DB.settings.gear) || 0;
  if (k === 'brake') return Number(DB.settings.maint) || 0;
  return 0;
}
function periodKmFor(from, to){
  if (from && to) return dayTotals(DB.days.filter(d => d.date >= from && d.date <= to)).km;
  return dayTotals(DB.days).km;
}
function periodKm(){ const p = periodGet(); return periodKmFor(p.from, p.to); }
function maintEstimateFor(from, to){
  const km = periodKmFor(from, to);
  const ex = DB.settings.maintExtra || {};
  const maint = km * DB.settings.maint + (Number(ex.maint) || 0);
  const gear = km * DB.settings.gear + (Number(ex.gear) || 0);
  const oil = km * DB.settings.oil + (Number(ex.oil) || 0);
  const out = { maint, gear, oil };
  const items = (typeof maintItems === 'function') ? maintItems() : [];
  items.forEach(it => {
    let v;
    if (it.k === 'brake') v = maint;
    else if (it.k === 'oil') v = oil;
    else if (it.k === 'gear') v = gear;
    else v = km * maintItemRate(it.k) + (Number(ex[it.k]) || 0);
    out[it.k] = v;
  });
  out.total = items.length ? items.reduce((a,it) => a + (Number(out[it.k]) || 0), 0) : (maint + gear + oil);
  return out;
}
function maintEstimate(){ const p = periodGet(); return maintEstimateFor(p.from, p.to); }
/* كل شهر مستقل: الدفعة بتتحسب على شهرها بس — مفيش دفعة بتتحسب مرتين.
   اللي يفضل آخر الشهر (أو الزيادة) بيتحسب في الشهر اللي بعده بالترحيل. */
function maintPaidFor(from, to){
  const out = { other:0, total:0 };
  const keyFor = (typeof maintItemKey === 'function') ? maintItemKey : function(){ return null; };
  const grpFor = (typeof maintGrpKey === 'function') ? maintGrpKey : function(){ return null; };
  const msAll = (typeof workMonths === 'function') ? workMonths() : [];
  const firstStart = msAll.length ? msAll[0].start : '';
  DB.maintenance.forEach(m => {
    let dt = String(m.date || '');
    /* دفعة من غير تاريخ، أو أقدم من أول شهر شغل: بتتحسب على أول شهر —
       كده ما تضيعش لما الشهور تتغيّر أو تندمج */
    if (firstStart && (!dt || dt < firstStart)) dt = firstStart;
    if (!dt) { if (from && firstStart && from !== firstStart) return; }
    else if (from && (dt < from || (to && dt > to))) {
      /* دفعة بره كل الشهور المسجلة: تتحسب على أول شهر بدل ما تختفي */
      let inAny = false;
      for (let i = 0; i < msAll.length; i++) {
        const rr = (typeof monthRange === 'function') ? monthRange(i) : null;
        if (!rr || !rr.from) continue;
        const end = rr.to || todayISO();
        if (dt >= rr.from && dt <= end) { inAny = true; break; }
      }
      if (inAny || !firstStart || from !== firstStart) return;
    }
    const a = Number(m.amount)||0;
    const key = keyFor(m.item) || grpFor(m.item);
    if (key) out[key] = (out[key]||0) + a; else out.other += a;
    out.total += a;
  });
  return out;
}
function maintPaid(){ const p = periodGet(); return maintPaidFor(p.from, p.to); }
function report(){
  const t = dayTotals(DB.days);
  const fx = fixedTotal(), vr = varTotal();
  const expenses = fx + vr;
  return { t, fixed:fx, variable:vr, expenses, diff: t.profit - expenses };
}
/* ---------- الفترة (من/إلى) ---------- */
function rangeBounds(){
  const ds = DB.days.map(d => d.date).filter(Boolean).sort();
  return { from: ds[0] || todayISO(), to: ds[ds.length - 1] || todayISO() };
}
/* الفترة المختارة بتتحفظ في DB.settings.period ومش بتتغير لوحدها */
/* شهور الشغل: البداية بتتحدد بالضغط على «بداية الشهر»، مش أول الشهر الميلادي */
function workMonths(){
  let ms = Array.isArray(DB.settings.months) ? DB.settings.months.slice() : [];
  /* نشيل أي شهر بدون تاريخ صالح، ونتأكد إن فيه شهر واحد على الأقل */
  ms = ms.filter(m => m && /^\d{4}-\d{2}-\d{2}$/.test(String(m.start || '')));
  if (!ms.length){
    const ds = (DB.days || []).map(d => d.date).filter(Boolean).sort();
    ms = [{ start: ds[0] || todayISO(), end: null }];
  }
  ms.sort((a,b)=> String(a.start) < String(b.start) ? -1 : 1);
  DB.settings.months = ms;
  return ms;
}
function monthRange(i){
  const ms = workMonths(); const m = ms[i];
  if (!m) return { from:null, to:null };
  const nx = ms[i+1];
  const to = m.end || (nx ? addDays(nx.start, -1) : null);
  return { from: m.start, to };
}
function monthIdxNow(){
  const ms = workMonths();
  let i = (DB.settings.monthIdx == null) ? ms.length - 1 : Number(DB.settings.monthIdx);
  if (!isFinite(i) || i < 0) i = 0;
  if (i > ms.length - 1) i = ms.length - 1;
  return i;
}
function periodGet(){ const r = monthRange(monthIdxNow()); return { from: r.from, to: r.to || todayISO() }; }
/* أول كل شهر داخل الفترة: البنود الثابتة بتتحسب مرة كل شهر يوم 1 */
function monthFirsts(from, to){
  const out = [];
  if (!from || !to) return out;
  const d = new Date(from + 'T00:00:00');
  if (isNaN(d)) return out;
  let y = d.getFullYear(), m = d.getMonth();
  for (let i = 0; i < 60; i++) {
    const iso = y + '-' + String(m + 1).padStart(2, '0') + '-01';
    if (iso > to) break;
    if (iso >= from) out.push(iso);
    m += 1; if (m > 11) { m = 0; y += 1; }
  }
  return out;
}
function fixedIn(from, to){ return fixedTotal() * monthFirsts(from, to).length; }
function varIn(from, to){
  const ms = workMonths();
  const firstStart = ms.length ? ms[0].start : '';
  return DB.variable.filter(v => {
    if (!v.date) return !from || from === firstStart;   /* بدون تاريخ: أول شهر بس */
    return (!from || v.date >= from) && (!to || v.date <= to);
  }).reduce((a, v) => a + varItemsTotal(v), 0);
}
function undatedCount(){ return DB.variable.filter(v => !v.date).length; }
function reportRange(from, to){
  const days = DB.days.filter(d => (!from || d.date >= from) && (!to || d.date <= to));
  const t = dayTotals(days);
  const fx = fixedIn(from, to), vr = varIn(from, to);
  const expenses = fx + vr;
  return { t, fixed: fx, variable: vr, expenses, diff: t.profit - expenses,
           count: days.length, from, to, undated: undatedCount(),
           months: monthFirsts(from, to).length };
}

function debtsTotal(){ return DB.debts.reduce((a,d)=> a + (Number(d.amount)||0), 0); }

/* ---------- تنسيق ---------- */
/* ---------- تنسيق ---------- */
const AR_DAYS = ['الأحد','الإتنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
/* أرقام عربي (٠١٢٣) وبفاصلة ألاف (٢٠.٠٠٠ / 20,000 / 20 000) → رقم عادي */
const AR_DIGITS = {'\u0660':'0','\u0661':'1','\u0662':'2','\u0663':'3','\u0664':'4','\u0665':'5','\u0666':'6','\u0667':'7','\u0668':'8','\u0669':'9',
  '\u06F0':'0','\u06F1':'1','\u06F2':'2','\u06F3':'3','\u06F4':'4','\u06F5':'5','\u06F6':'6','\u06F7':'7','\u06F8':'8','\u06F9':'9'};
function fixDigits(s, integer){
  let t = String(s == null ? '' : s)
    .replace(/[\u0660-\u0669\u06F0-\u06F9]/g, function(d){ return AR_DIGITS[d]; })
    .replace(/\u066B/g, '.')
    .replace(/[\u00A0\s]/g, '')
    .replace(/\u066C/g, ',');
  const hasComma = t.indexOf(',') >= 0, hasDot = t.indexOf('.') >= 0;
  if (hasComma && hasDot) {
    if (t.lastIndexOf(',') > t.lastIndexOf('.')) t = t.replace(/\./g, '').replace(/,/g, '.');
    else t = t.replace(/,/g, '');
  } else if (hasComma) {
    if (/^-?\d{1,3}(,\d{3})+$/.test(t)) t = t.replace(/,/g, '');
    else t = t.replace(/,/g, '.');
  } else if (hasDot) {
    if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) {
      const intLen = t.replace(/^-/, '').indexOf('.');
      if (integer || intLen >= 2 || /(\.[0-9]{3}){2,}$/.test(t)) t = t.replace(/\./g, '');
    }
  }
  return t;
}
function toNum(v, integer){ const n = Number(fixDigits(v, integer)); return isNaN(n) ? 0 : n; }
/* أي خانة أرقام: بنصلّح الأرقام وهي بتتكتب قبل ما أي كود يقراها */
document.addEventListener('input', function(e){
  const el = e.target;
  if (!el || !el.matches || !el.dataset) return;
  const numeric = el.type === 'number' || el.inputMode === 'numeric' || el.inputMode === 'decimal' || el.dataset.r !== undefined;
  if (!numeric) return;
  const integer = el.inputMode === 'numeric' || el.dataset.k === 'start' || el.dataset.k === 'end';
  const fixed = fixDigits(el.value, integer);
  if (fixed !== el.value) {
    el.value = fixed;
    try { el.setSelectionRange(fixed.length, fixed.length); } catch(err){}
  }
}, true);

/* رقم من نص فيه فاصلة أو أرقام عربية */
function numv(v){
  if (v === '' || v == null) return NaN;
  if (typeof v === 'number') return v;
  return Number(String(v).replace(/[,\u066C\u066B\s\u00A0]/g,'')
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0)-0x0660))
    .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0)-0x06F0)));
}
function money(n){
  const v = Math.round((Number(n)||0) * 100) / 100;
  return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
function dmy(iso){ const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? (iso||'') : `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}`; }
function dayName(iso){ const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? '' : AR_DAYS[d.getDay()]; }
function todayISO(){ const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
