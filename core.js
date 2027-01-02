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
      oil: 0.3,           // زيت ماتور
      oldFuel: 1.8,       // سعر البنزين القديم
      oldFuelUntil: '2026-12-10'
    },
    days: [],
    fixed: [],
    variable: [],
    maintenance: [],
    debts: [],
    fuel: []
  };
}

let DB = null;
function loadDB(){
  try {
    const raw = localStorage.getItem(KEY);
    DB = raw ? JSON.parse(raw) : seedDB();
    if (!DB || !Array.isArray(DB.days)) DB = seedDB();
    if (!Array.isArray(DB.fuel)) DB.fuel = [];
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
  /* مبنمسحش ومبنضيفش أي دفعة. الهجرة القديمة بتتقفل وخلاص. */
  DB.settings.migUncat = 2;
  return false;
}

/* مرة واحدة: بنود «المشتريات» اللي طلبها أحمد — تتضاف مرة واحدة لو مش موجودة */
function seedPurchOnce(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migPurch === 1) return false;
  const names = ['بيض','لبن','لب','حاجة حلوة','زبادي','فاكهة','فينو','ساندوتشات'];
  if (!Array.isArray(DB.variable)) DB.variable = [];
  const have = DB.variable.filter(v => v.purch).map(v => String(v.name || '').trim());
  names.forEach(nm => {
    if (have.indexOf(nm) >= 0) return;
    DB.variable.push({ id: uid('v'), date: '', name: nm, amount: 0, purch: true });
  });
  DB.settings.migPurch = 1;
  try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){}
  return true;
}

/* مرة واحدة: ضيف «فينو» و«ساندوتشات» للمشتريات للمستخدمين اللي عندهم البنود القديمة */
/* بنود كارت «المشتريات» — بالاسم (طلب أحمد) */
const PURCH_NAMES = ['لبن','بيض','فينو','فاكهة','حاجة حلوة','زبادي','لب','ساندوتشات'];
const PURCH_ALIAS = ['مشتريات','المشتريات'];
function purchNameOf(v){ return String((v && v.name) || '').trim(); }
function inPurchCard(v){
  const n = purchNameOf(v);
  return PURCH_NAMES.indexOf(n) >= 0 || PURCH_ALIAS.indexOf(n) >= 0;
}
function seedPurchOnce2(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migPurch2 === 1) return false;
  if (!Array.isArray(DB.variable)) DB.variable = [];
  const have = DB.variable.filter(v => v.purch).map(v => String(v.name || '').trim());
  ['فينو','ساندوتشات'].forEach(nm => {
    if (have.indexOf(nm) >= 0) return;
    DB.variable.push({ id: uid('v'), date: '', name: nm, amount: 0, purch: true });
  });
  DB.settings.migPurch2 = 1;
  try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){}
  return true;
}

/* مرة واحدة: «زيت موتور» بقى «زيت ماتور» — الدفعات القديمة بتتحدث مع الاسم الجديد */
function renameOilOnce(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migOilName === 1) return false;
  let n = 0;
  (DB.maintenance || []).forEach(m => {
    if (String(m.item || '').trim() === 'زيت موتور') { m.item = 'زيت ماتور'; n++; }
  });
  const mn = DB.settings.maintNames || {};
  Object.keys(mn).forEach(k => { if (String(mn[k] || '').trim() === 'زيت موتور') mn[k] = 'زيت ماتور'; });
  DB.settings.migOilName = 1;
  if (n) { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){} }
  return n > 0;
}

/* مرة واحدة: أي دفعة مش على بند = فلوس زيت مترحّلة → تتكتب على «زيت موتور» بعلامة «مرحّل» */
function attachUncatToOilOnce(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migUncatOil === 1) return false;
  const oilName = (typeof itemName === 'function' ? itemName('oil') : '') || 'زيت ماتور';
  let n = 0;
  (DB.maintenance || []).forEach(m => {
    const it = String(m.item || '').trim();
    const known = it && ((typeof maintItemKey === 'function' && maintItemKey(it)) || (typeof maintGrpKey === 'function' && maintGrpKey(it)));
    if (!known) { m.item = oilName; m.date = ''; m.note = 'مرحّل'; n++; }
  });
  DB.settings.migUncatOil = 1;
  if (n) { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){} }
  return n > 0;
}

/* مرة واحدة: سعر البنزين بقى 2.5 جنيه/كم */
function fuel25Once(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migFuel25 === 1) return false;
  DB.settings.fuel = 2.5;
  DB.settings.migFuel25 = 1;
  try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e){}
  return true;
}

/* مرة واحدة: شيل «تيل فرامل» من حسابه — هو مسحه بنفسه */
function removeBrakeOnce(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migNoBrake === 1) return false;
  const names = ['تيل فرامل'];
  const alt = ((DB.settings.maintNames || {})['brake']) || '';
  if (alt) names.push(alt);
  DB.maintenance = (DB.maintenance || []).filter(m => names.indexOf(String(m.item || '').trim()) < 0);
  if (!Array.isArray(DB.settings.maintHidden)) DB.settings.maintHidden = [];
  if (DB.settings.maintHidden.indexOf('brake') < 0) DB.settings.maintHidden.push('brake');
  DB.settings.migNoBrake = 1;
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
  /* المتبقي = تكلفة البنزين − اللي دفعه؛ لو الناتج سالب يبقى ده «رصيد في التنك» (دفع زيادة) */
  return { km, fuel, fuelCost, gear, oil, maint, maintTotal, gasPaid, fuelLeft: fuel - gasPaid, cost, profit };
}

/* عرض المتبقي: موجب = لسه عليه، سالب = رصيد في التنك (بيتعرض بالموجب مع اسم تاني) */
function fuelLeftView(fuel, gasPaid){
  const v = (Number(fuel) || 0) - (Number(gasPaid) || 0);
  return v < 0 ? { label:'رصيد في التنك', value: Math.abs(v) } : { label:'المتبقي من البنزين', value: v };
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
/* المشتريات: كل مرة بتنزل لوحدها بتاريخها، والإجمالي بيتحسب بالفترة */
function purchCount(v){
  const subs = (v && Array.isArray(v.items)) ? v.items.length : 0;
  return subs + ((v && Number(v.amount)) ? 1 : 0);
}
function varEntryIn(v, from, to){
  const inR = d => (!d) ? true : ((!from || d >= from) && (!to || d <= to));
  let s = 0;
  if (Number(v && v.amount) && inR(v && v.date)) s += Number(v.amount) || 0;
  ((v && Array.isArray(v.items)) ? v.items : []).forEach(it => {
    if (inR(it.date || (v && v.date))) s += Number(it.amount) || 0;
  });
  return s;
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
/* مصناعية البند في شهر معين: بتتحسب في شهر تاريخها بس.
   من غير تاريخ = الشهر الحالي. وأقدم من أول شهر = أول شهر (زي الدفعات). */
function maintLaborInFor(k, from, to){
  const amt = Number(((DB.settings && DB.settings.maintLabor) || {})[k]) || 0;
  if (!(amt > 0)) return 0;
  const d = String(((DB.settings && DB.settings.maintLaborDate) || {})[k] || '');
  const ms = (typeof workMonths === 'function') ? workMonths() : [];
  const first = ms.length ? ms[0].start : '';
  const end = to || todayISO();
  if (!d) return (from ? (from <= end) : true) ? amt : 0;
  if (first && d < first) return (!from || from === first) ? amt : 0;
  if (!from) return d <= end ? amt : 0;
  return (d >= from && d <= end) ? amt : 0;
}
/* سعر فلتر الزيت (اختياري): بيتحسب جوه بند زيت الماتور — نفس منطق المصناعية */
function maintFilterInFor(k, from, to){
  const amt = Number(((DB.settings && DB.settings.oilFilter) || {})[k]) || 0;
  if (!(amt > 0)) return 0;
  const d = String(((DB.settings && DB.settings.oilFilterDate) || {})[k] || '');
  const ms = (typeof workMonths === 'function') ? workMonths() : [];
  const first = ms.length ? ms[0].start : '';
  const end = to || todayISO();
  if (!d) return (from ? (from <= end) : true) ? amt : 0;
  if (first && d < first) return (!from || from === first) ? amt : 0;
  if (!from) return d <= end ? amt : 0;
  return (d >= from && d <= end) ? amt : 0;
}
function maintEstimateFor(from, to){
  const km = periodKmFor(from, to);
  const ex = DB.settings.maintExtra || {};
  const maint = km * DB.settings.maint + (Number(ex.maint) || 0);
  const gear = km * DB.settings.gear + (Number(ex.gear) || 0);
  const oil = km * DB.settings.oil + (Number(ex.oil) || 0);
  const out = { maint, gear, oil };
  const items = (typeof maintItems === 'function') ? maintItems() : [];
  /* حصة كل بند من إعانة قسمه: البند اللي ليه معدل خاص بياخد كم × معدله،
     والباقي من إعانة القسم بيتوزّع على البنود اللي ملهاش معدل (عشان متطلعش صفر ولا سالبة) */
  const rMaint = Number(DB.settings.maint) || 0, rOil = Number(DB.settings.oil) || 0, rGear = Number(DB.settings.gear) || 0;
  const rateOf = it => it.k === 'brake' ? rMaint : it.k === 'oil' ? rOil : it.k === 'gear' ? rGear : (maintItemRate(it.k) || 0);
  const grpAllow = { maint: maint, oils: gear + oil };
  const byGrp = { maint: [], oils: [] };
  items.forEach(it => { (it.grp === 'oils' ? byGrp.oils : byGrp.maint).push(it); });
  ['maint', 'oils'].forEach(g => {
    const list = byGrp[g];
    if (!list.length) return;
    let fixed = 0; const free = [];
    list.forEach(it => { const r = rateOf(it); if (r > 0) fixed += km * r; else free.push(it); });
    const rest = Math.max(0, grpAllow[g] - fixed);
    list.forEach(it => {
      const r = rateOf(it);
      let own;
      if (r > 0) own = km * r + (Number(ex[it.k]) || 0);
      else if (rest > 0) own = rest / free.length;
      else {
        /* مفيش باقي: نقسّم الإعانة بالتناسب (المعدل، أو 1 للبند اللي ملهوش معدل) */
        const wSum = list.reduce((a, x) => a + (rateOf(x) > 0 ? rateOf(x) : 1), 0);
        own = wSum > 0 ? grpAllow[g] * ((r > 0 ? r : 1) / wSum) : 0;
      }
      /* المصناعية بتتضاف على مبلغ البند في الشهر اللي اتكتبت فيه بس (بعد كده بتفضل في المرحّل) */
      out[it.k] = Math.round((own + maintLaborInFor(it.k, from, to) + maintFilterInFor(it.k, from, to)) * 100) / 100;
    });
  });
  /* التقديري = كم الشهر × حصص الكيلو (صيانة 1.00 + موتور 0.40 + فتيس 0.10)
     — مش مجموع أسعار البنود */
  out.km = km;
  out.perKm = (Number(DB.settings.maint) || 0) + (Number(DB.settings.gear) || 0) + (Number(DB.settings.oil) || 0);
  /* المصناعية بتتضاف على إجمالي الشهر كمان عشان الإجمالي يفضل = مجموع البنود */
  let laborAll = 0, filtAll = 0;
  items.forEach(it => { laborAll += maintLaborInFor(it.k, from, to); filtAll += maintFilterInFor(it.k, from, to); });
  out.labor = Math.round(laborAll * 100) / 100;
  out.filter = Math.round(filtAll * 100) / 100;
  out.total = Math.round((km * out.perKm + laborAll + filtAll) * 100) / 100;
  return out;
}
function maintEstimate(){ const p = expPeriod(); return maintEstimateFor(p.from, p.to); }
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
    /* دفعة من غير تاريخ بس متسجلة على شهر معيّن: بتتحسب على الشهر ده */
    if (!dt && m.mstart) dt = String(m.mstart);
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
    /* «مرحّل» = فلوس معاه مش مدفوعة — بتظهر في المتبقي بس */
    if (String(m.note || '') === 'مرحّل') return;
    /* اللي مش على بند ولا قسم بيتحسب 'other' — بيدخل في المدفوع وفي «دفعات غير مصنفة» */
    const key = keyFor(m.item) || grpFor(m.item) || 'other';
    out[key] = (out[key]||0) + a;
    out.total += a;
  });
  return out;
}
function maintPaid(){ const p = expPeriod(); return maintPaidFor(p.from, p.to); }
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
/* تنضيف لمرة واحدة لسجل الشهور. المشكلة كانت:
   - نفس الشهر بيتسجل أكتر من مرة (سطور مكررة)
   - شهر مدته يوم أو يومين من محاولات اختيار بداية الشهر
   - شهر «١ من الشهر الميلادي» بيتزود لوحده لما الشهر الميلادي يتغير، فيقص الشهر اللي بدأه بإيده
   بنلم كل ده في شهر واحد صح، من غير ما نلمس أي يوم أو مبلغ أو بند. */
function repairMonthsOnce(){
  const KEY = 'monthsRepair1';
  const ms0 = Array.isArray(DB.settings.months) ? DB.settings.months : [];
  if (DB.settings[KEY] && ms0.length) return false;
  const days = (a,b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 86400000);
  let ms = ms0.filter(m => m && /^\d{4}-\d{2}-\d{2}$/.test(String(m.start || '')));
  let changed = false;
  ms.sort((a,b)=> String(a.start) < String(b.start) ? -1 : 1);
  /* ١) نفس البداية بالظبط = مكرر */
  const seen = {};
  ms = ms.filter(m => { if (seen[m.start]) { changed = true; return false; } seen[m.start] = 1; return true; });
  /* ٢) شهر بيبدأ أول الشهر الميلادي واللي قبله بدأ قبله بأيام قليلة = شهر اتزود لوحده بالغلط */
  for (let i = 1; i < ms.length; i++){
    const prev = ms[i-1], m = ms[i];
    if (String(m.start).slice(8,10) === '01' && days(prev.start, m.start) > 0 && days(prev.start, m.start) <= 7){
      ms.splice(i,1); i--; changed = true;
    }
  }
  /* ٣) شهر مدته ٣ أيام أو أقل مش الأخير = أثر محاولات، بيدخل في اللي بعده */
  for (let i = 0; i < ms.length - 1; i++){
    const nx = ms[i+1], sp = days(ms[i].start, nx.start);
    if (sp > 0 && sp <= 3){ ms.splice(i,1); i--; changed = true; }
  }
  /* ٤) نهاية كل شهر = اليوم اللي قبل بداية اللي بعده، والأخير مفتوح */
  ms.forEach((m,i) => { const e = ms[i+1] ? addDays(ms[i+1].start, -1) : null; if (m.end !== e) { m.end = e; changed = true; } });
  if (!ms.length) return false;
  DB.settings.months = ms;
  if (DB.settings.monthIdx == null || DB.settings.monthIdx > ms.length - 1) DB.settings.monthIdx = ms.length - 1;
  DB.settings[KEY] = 1;
  saveDB({ noSnap: true });
  return changed;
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
/* اسم الشهر بالعربي من تاريخ ISO */
function monthLabel(iso){ const m = Number(String(iso || '').slice(5,7)); const y = String(iso || '').slice(0,4);
  return (m >= 1 && m <= 12 ? AR_MONTHS[m-1] : '') + (y ? ' ' + y : ''); }
/* أول يوم في الشهر الميلادي اللي فيه تاريخ معيّن */
function monthStartOf(iso){ return String(iso || todayISO()).slice(0,8) + '01'; }
/* الشهر الميلادي الحالي: لو دخلنا شهر جديد نضيف شهر شغل جديد ونقف عليه، والأرقام كلها تبدأ من صفر
   القديم مايتلمسش — بيفضل في قايمة «الشهر» زي ما هو */
function ensureCurMonth(){
  const ms = workMonths();
  const t = todayISO();
  if (!ms.length) return false;
  let added = false;
  /* v420: الشهر بيقفل لوحده أول حد في الشهر الميلادي الجديد، واللي بعده (الاتنين) بيبدأ من صفر.
     لو التطبيق اتفتح بعد يوم الحد بأيام، بيتلم كل اللي فات شهر ورا شهر. */
  for (let guard = 0; guard < 60; guard++){
    const last = ms[ms.length - 1];
    const end = uberMonthEnd(last.start);
    if (!(t > end)) break;
    const st = addDays(end, 1);
    if (ms.some(m => String(m.start || '') === st)) break;
    if (!last.end) last.end = end;
    ms.push({ start: st, end: null });
    DB.settings.months = ms;
    added = true;
  }
  if (added) {
    DB.settings.monthIdx = ms.length - 1;
    saveDB({ noSnap: true });
  }
  if (DB.settings.monthIdx == null) DB.settings.monthIdx = ms.length - 1;
  return added;
}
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
/* عدد شهور الشغل اللي بتتقاطع مع الفترة: الثابت بيتحسب مرة لكل شهر شغل مهما كانت بدايته */
function workMonthsIn(from, to){
  const ms = workMonths();
  if (!from || !to) return ms.length ? 1 : 0;
  let n = 0;
  for (let i = 0; i < ms.length; i++){
    const r = monthRange(i);
    const s0 = r.from || ms[i].start;
    const e0 = r.to || todayISO();
    if (e0 >= from && s0 <= to) n++;
  }
  return n;
}
/* v417: عدد الشهور الميلادية في الفترة (شهر المصاريف دايمًا شهر ميلادي واحد) */
function calMonthsIn(from, to){
  if (!from || !to) return 1;
  const a = Number(String(from).slice(0,4)) * 12 + Number(String(from).slice(5,7));
  const b = Number(String(to).slice(0,4)) * 12 + Number(String(to).slice(5,7));
  return Math.max(1, b - a + 1);
}
/* v420: قاعدة شهر أوبر — بيخلص أول يوم حد (الأحد) في الشهر الميلادي اللي بعد شهر بدايته،
   والشهر الجديد بيبدأ الاتنين اللي بعده. مثال: ديسمبر ٢٠٢٦ يخلص الأحد ٣ يناير ٢٠٢٧، وينتهي عند ٤ يناير. */
function firstSundayOfMonth(iso){
  const y = Number(String(iso).slice(0,4)), m = Number(String(iso).slice(5,7));
  const dow = new Date(y, m - 1, 1).getDay();   /* 0 = الأحد */
  const day = 1 + ((7 - dow) % 7);
  return y + '-' + String(m).padStart(2,'0') + '-' + String(day).padStart(2,'0');
}
function uberMonthEnd(startISO){
  const y = Number(String(startISO).slice(0,4)), m = Number(String(startISO).slice(5,7));
  const ny = (m === 12) ? y + 1 : y, nm = (m === 12) ? 1 : m + 1;
  return firstSundayOfMonth(ny + '-' + String(nm).padStart(2,'0') + '-01');
}
function uberNextStart(startISO){ return addDays(uberMonthEnd(startISO), 1); }
/* v417: شهر المصاريف = الشهر الميلادي (يوم ١ لآخر يوم) — شهر أوبر لسه بإيده */
function monthEndOf(iso){
  const y = Number(String(iso).slice(0,4)), m = Number(String(iso).slice(5,7));
  const dim = new Date(y, m, 0).getDate();
  return String(iso).slice(0,8) + String(dim).padStart(2, '0');
}
function expPeriod(){
  /* الشهر الحالي = الشهر الميلادي بتاع النهاردة. الشهور القديمة = الشهر الميلادي بتاع بدايتها */
  const ms = workMonths();
  const i = monthIdxNow();
  const isLast = (i === ms.length - 1) || !ms.length;
  const r = monthRange(i);
  const ref = isLast ? todayISO() : ((r && r.from) ? r.from : todayISO());
  const from = monthStartOf(ref);
  return { from: from, to: monthEndOf(from) };
}
function fixedIn(from, to){ return fixedTotal() * calMonthsIn(from, to); }
function varIn(from, to){
  const ms = workMonths();
  const firstStart = ms.length ? ms[0].start : '';
  const firstCal = firstStart ? monthStartOf(firstStart) : '';
  return DB.variable.reduce((a, v) => {
    const dated = !!(v.date) || ((v.items || []).some(it => it.date));
    /* v417: بدون تاريخ → أول شهر ميلادي بس */
    if (!dated) return a + ((!from || monthStartOf(from) === firstCal) ? varItemsTotal(v) : 0);
    return a + varEntryIn(v, from, to);
  }, 0);
}
function undatedCount(){ return DB.variable.filter(v => !v.date).length; }
function reportRange(from, to, eFrom, eTo){
  const days = DB.days.filter(d => (!from || d.date >= from) && (!to || d.date <= to));
  const t = dayTotals(days);
  /* v417: أرقام أوبر من فترة أوبر، والمصاريف من شهر المصاريف الميلادي */
  const eF = (eFrom === undefined || eFrom === null) ? from : eFrom;
  const eT = (eTo === undefined || eTo === null) ? to : eTo;
  const fx = fixedIn(eF, eT), vr = varIn(eF, eT);
  const expenses = fx + vr;
  return { t, fixed: fx, variable: vr, expenses, diff: t.profit - expenses,
           count: days.length, from, to, undated: undatedCount(),
           months: workMonthsIn(from, to) };
}

/* المتبقي في الدين = المبلغ − اللي اتدفع منه */
function debtRemaining(d){ return Math.round(((Number(d && d.amount) || 0) - (Number(d && d.paid) || 0)) * 100) / 100; }
function debtsTotal(){ return DB.debts.reduce((a,d)=> a + debtRemaining(d), 0); }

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
  /* v399: العرض بالجنيه الصحيح — مفيش قروش على الشاشة (الحسابات جوه البرنامج زي ما هي) */
  const v = Math.round(Number(n)||0);
  return v.toLocaleString('en-US');
}
/* نفس التنسيق القديم بالقروش — للخانات اللي بيتكتب فيها رقم (عشان القيمة متتغيرش) */
function moneyExact(n){
  const v = Math.round((Number(n)||0) * 100) / 100;
  return v.toLocaleString('en-US', { maximumFractionDigits: 2 });
}
/* كل التواريخ في التطبيق يوم/شهر/سنة */
function dmy(iso){ const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? (iso||'') : `${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}/${d.getFullYear()}`; }
/* تحويل اللي بيكتبه (يوم/شهر/سنة) لتاريخ داخلي yyyy-mm-dd */
function isoFromDMY(s){
  const raw = String(s == null ? '' : s).trim();
  if (!raw) return '';
  const ok = (y, m, d) => {
    if (!(y >= 1900 && y <= 2200) || !(m >= 1 && m <= 12) || !(d >= 1 && d <= 31)) return '';
    const dt = new Date(y, m - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) return '';
    return y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  };
  let m = raw.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/);
  if (m) return ok(+m[1], +m[2], +m[3]);
  const parts = raw.split(/[^\d]+/).filter(Boolean);
  if (parts.length === 3) {
    let y = +parts[2];
    if (parts[2].length === 2) y = 2000 + y;
    return ok(y, +parts[1], +parts[0]);
  }
  if (parts.length === 1 && parts[0].length === 8) return ok(+parts[0].slice(4), +parts[0].slice(2, 4), +parts[0].slice(0, 2));
  return '';
}
function dayName(iso){ const d = new Date(iso + 'T00:00:00'); return isNaN(d) ? '' : AR_DAYS[d.getDay()]; }
function todayISO(){ const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

