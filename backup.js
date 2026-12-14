/* مصاريفي وأوبر — نسخة احتياطية + استعادة + تصدير Excel + نسخة يومية */
const SNAP_KEY = 'masarifi.snapshots.v1';
const DAILY_KEY = 'masarifi.daily.v1';
const MAX_SNAPS = 8;

/* ---------- نسخ تلقائية داخل الجهاز ---------- */
function readSnaps(){
  try { return JSON.parse(localStorage.getItem(SNAP_KEY) || '[]'); } catch(e){ return []; }
}
function pushSnapshot(reason){
  try {
    const list = readSnaps();
    const body = JSON.stringify(DB);
    if (list[0] && list[0].body === body) return;
    list.unshift({ at: new Date().toISOString(), reason: reason || 'تلقائي', body });
    try { localStorage.setItem(SNAP_KEY, JSON.stringify(list.slice(0, MAX_SNAPS))); }
    catch(e2) { localStorage.setItem(SNAP_KEY, JSON.stringify(list.slice(0, 2))); }
  } catch(e){ /* مساحة ممتلئة: النسخة اليدوية لسه شغالة */ }
}

/* ---------- نسخة احتياطية كاملة ---------- */
function backupPayload(){
  return {
    app: 'masarifi', format: 1, exportedAt: new Date().toISOString(),
    counts: { days: DB.days.length, fixed: DB.fixed.length, variable: DB.variable.length,
              maintenance: DB.maintenance.length, debts: DB.debts.length },
    data: DB
  };
}
function backupText(){ return JSON.stringify(backupPayload(), null, 2); }
function backupFileName(){
  const d = new Date();
  return `masarifi-backup-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.json`;
}
function validateBackup(obj){
  if (!obj || typeof obj !== 'object') return 'الملف مش صالح';
  if (obj.app && obj.app !== 'masarifi') return 'الملف ده مش نسخة من تطبيق مصاريفي وأوبر';
  const d = obj.data || obj;
  if (!Array.isArray(d.days) || !Array.isArray(d.fixed) || !Array.isArray(d.variable))
    return 'النسخة ناقصة (مفيش أيام أو مصاريف)';
  return null;
}
function applyRestore(obj){
  const d = obj.data || obj;
  pushSnapshot('قبل الاستعادة');
  DB = {
    v: 1,
    settings: Object.assign({}, DB.settings, d.settings || {}),
    days: d.days || [], fixed: d.fixed || [], variable: d.variable || [],
    maintenance: d.maintenance || [], debts: d.debts || []
  };
  delete DB.settings.migUncat;
  if (typeof S !== 'undefined') S.draft = null;
  saveDB({ noSnap: true });
}
function downloadBackup(){
  const blob = new Blob([backupText()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = backupFileName();
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=> URL.revokeObjectURL(url), 4000);
  localStorage.setItem('masarifi.lastBackup', new Date().toISOString());
  toast('تم تنزيل ملف النسخة ✓');
  render();
}
async function shareBackup(){
  const name = backupFileName();
  try {
    const file = new File([backupText()], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: 'نسخة احتياطية — مصاريفي وأوبر' });
      localStorage.setItem('masarifi.lastBackup', new Date().toISOString());
      toast('تم إرسال الملف ✓'); render(); return;
    }
  } catch(e){ /* المستخدم قفل المشاركة */ }
  downloadBackup();
}
function restoreFromText(text){
  let obj;
  try { obj = JSON.parse(text); } catch(e){ return toast('الملف مش JSON صالح'); }
  const err = validateBackup(obj);
  if (err) return toast(err);
  applyRestore(obj);
  toast(`تمت الاستعادة: ${DB.days.length} يوم و ${DB.fixed.length} بند ثابت`);
  go('#/log');
}

/* ---------- Excel ---------- */
function buildWorkbook(){
  const t = dayTotals(DB.days);
  const r = report();
  const est = maintEstimate(), paid = maintPaid();
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };

  const sum = [
    ['مصاريفي وأوبر — الملخص', ''],
    ['تاريخ التصدير', new Date().toLocaleString('ar-EG')],
    ['', ''],
    ['كيلومترات الفترة', t.km],
    ['أيام العمل', t.days],
    ['إجمالي أوبر', t.uber],
    ['إجمالي التكلفة', t.cost],
    ['صافي ربح أوبر', t.profit],
    ['متوسط الربح في اليوم', Math.round(t.avgProfit * 100) / 100],
    ['متوسط الربح للكيلو', Math.round(t.perKm * 100) / 100],
    ['', ''],
    ['المصاريف الثابتة', r.fixed],
    ['المصاريف المتغيرة', r.variable],
    ['إجمالي المصاريف', r.expenses],
    ['الفرق (الربح − المصاريف)', r.diff],
    ['', ''],
    ['إجمالي الديون', debtsTotal()],
    ['', ''],
    ['معدلات التكلفة للكيلو', ''],
    ['بنزين وغاز', DB.settings.fuel],
    ['صيانة', DB.settings.maint],
    ['زيت فتيس', DB.settings.gear],
    ['زيت موتور', DB.settings.oil],
    ['سعر البنزين القديم', DB.settings.oldFuel],
    ['القديم ينطبق قبل', DB.settings.oldFuelUntil]
  ];
  const ws1 = XLSX.utils.aoa_to_sheet(sum);
  ws1['!cols'] = [{ wch: 26 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, ws1, 'الملخص');

  const dayRows = [['التاريخ','اليوم','بداية اليوم (كم)','نهاية اليوم (كم)','الفرق (كم)','إجمالي أوبر','غاز وبنزين مدفوع','بنزين محسوب','المتبقي من البنزين','صيانة وزيوت','إجمالي المصاريف','صافي الربح']];
  DB.days.slice().sort((a,b)=> a.date < b.date ? -1 : 1).forEach(d => {
    const c = calcDay(d);
    dayRows.push([d.date, dayName(d.date), d.start, d.end, c.km, Number(d.uber)||0, c.gasPaid,
      Math.round(c.fuel*100)/100, Math.round(c.fuelLeft*100)/100, Math.round(c.maintTotal*100)/100,
      Math.round(c.cost*100)/100, Math.round(c.profit*100)/100]);
  });
  dayRows.push(['الإجمالي','', '', '', t.km, t.uber, Math.round(t.gasPaid*100)/100, Math.round(t.fuel*100)/100,
    Math.round((t.fuel - t.gasPaid)*100)/100, Math.round(t.maintTotal*100)/100, Math.round(t.cost*100)/100, Math.round(t.profit*100)/100]);
  const ws2 = XLSX.utils.aoa_to_sheet(dayRows);
  ws2['!cols'] = [{wch:12},{wch:10},{wch:16},{wch:16},{wch:11},{wch:13},{wch:16},{wch:13},{wch:18},{wch:13},{wch:15},{wch:12}];
  XLSX.utils.book_append_sheet(wb, ws2, 'أيام العمل');

  const fxRows = [['البند','المبلغ','مدفوع؟']];
  DB.fixed.forEach(f => fxRows.push([f.name, Number(f.amount)||0, f.paid ? 'مدفوع' : 'لسه']));
  fxRows.push(['إجمالي الثابت', fixedTotal(), '']);
  const ws3 = XLSX.utils.aoa_to_sheet(fxRows);
  ws3['!cols'] = [{wch:26},{wch:12},{wch:10}];
  XLSX.utils.book_append_sheet(wb, ws3, 'المصاريف الثابتة');

  const vrRows = [['التاريخ','البند','المبلغ','عدد البنود']];
  DB.variable.slice().sort((a,b)=> a.date < b.date ? -1 : 1).forEach(v => {
    const n = Array.isArray(v.items) ? v.items.length : 0;
    vrRows.push([v.date || '', v.name, varItemsTotal(v), n || '']);
  });
  vrRows.push(['إجمالي المتغير','', varTotal(), '']);
  const ws4 = XLSX.utils.aoa_to_sheet(vrRows);
  ws4['!cols'] = [{wch:12},{wch:28},{wch:12},{wch:11}];
  XLSX.utils.book_append_sheet(wb, ws4, 'المصاريف المتغيرة');

  const detailed = DB.variable.filter(v => Array.isArray(v.items) && v.items.length)
    .sort((a,b)=> a.date < b.date ? -1 : 1);
  const vdRows = [['البند','التاريخ','البند الفرعي','المبلغ']];
  detailed.forEach(v => {
    v.items.forEach(s => vdRows.push([v.name, v.date || '', s.name, Number(s.amount)||0]));
    vdRows.push([v.name, v.date || '', 'إجمالي البند', varItemsTotal(v)]);
  });
  vdRows.push(['إجمالي المفصل','', '', detailed.reduce((a,v)=> a + varItemsTotal(v), 0)]);
  const wsVd = XLSX.utils.aoa_to_sheet(vdRows);
  wsVd['!cols'] = [{wch:24},{wch:12},{wch:24},{wch:12}];
  XLSX.utils.book_append_sheet(wb, wsVd, 'تفصيل المشتريات');

  const mtRows = [['التاريخ','البند','المبلغ','ملاحظات']];
  DB.maintenance.forEach(m => mtRows.push([m.date || '', m.item || 'غير مصنف', Number(m.amount)||0, m.note || '']));
  mtRows.push(['','', '', '']);
  mtRows.push(['ملخص الصيانة والزيوت','التقديري','المدفوع','المتبقي']);
  mtRows.push(['صيانة', Math.round(est.maint*100)/100, Math.round((paid.maint||0)*100)/100, Math.round((est.maint-(paid.maint||0))*100)/100]);
  mtRows.push(['زيت فتيس', Math.round(est.gear*100)/100, Math.round((paid.gear||0)*100)/100, Math.round((est.gear-(paid.gear||0))*100)/100]);
  mtRows.push(['زيت موتور', Math.round(est.oil*100)/100, Math.round((paid.oil||0)*100)/100, Math.round((est.oil-(paid.oil||0))*100)/100]);
  mtRows.push(['الإجمالي', Math.round(est.total*100)/100, Math.round(paid.total*100)/100, Math.round((est.total-paid.total)*100)/100]);
  const ws5 = XLSX.utils.aoa_to_sheet(mtRows);
  ws5['!cols'] = [{wch:24},{wch:16},{wch:12},{wch:26}];
  XLSX.utils.book_append_sheet(wb, ws5, 'الصيانة');

  const dbRows = [['الاسم','المبلغ','موعد السداد']];
  DB.debts.forEach(x => dbRows.push([x.name, Number(x.amount)||0, x.due || '']));
  dbRows.push(['إجمالي المتبقي', debtsTotal(), '']);
  const ws6 = XLSX.utils.aoa_to_sheet(dbRows);
  ws6['!cols'] = [{wch:22},{wch:14},{wch:16}];
  XLSX.utils.book_append_sheet(wb, ws6, 'الديون');

  return wb;
}
function xlsxName(){
  const d = new Date();
  return `masarifi-${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}.xlsx`;
}
/* ---------- ملف الإكسل: نسخة من ملفه هو نفسه ---------- */
let HIS_TPL = null;
async function hisTemplate(){
  if (!HIS_TPL) {
    const res = await fetch('template.xlsx', { cache: 'force-cache' });
    if (!res.ok) throw new Error('template ' + res.status);
    HIS_TPL = await res.arrayBuffer();
  }
  return HIS_TPL;
}
async function hisBlob(){
  if (typeof HIS === 'undefined') throw new Error('no exporter');
  return HIS.build(DB, await hisTemplate());
}
function saveBlob(blob, name){
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 6000);
}
/* داتا الشهر المختار بس: نفس قاعدة الشاشات — الصيانة على شهرها، والزيوت بتترحّل */
function dbForPeriod(from, to){
  if (!from || !to) return DB;
  const months = workMonths();
  const firstStart = months.length ? months[0].start : from;
  const days = DB.days.filter(d => d.date >= from && d.date <= to);
  const variable = DB.variable.filter(v => !v.date || (v.date >= from && v.date <= to));
  const maintenance = DB.maintenance.filter(m => {
    const dt = String(m.date || '');
    const k = maintItemKey(m.item) || maintGrpKey(m.item);
    const it = k ? maintItems().filter(x => x.k === k)[0] : null;
    const isOils = k === 'oils' || !!(it && it.grp === 'oils');
    if (isOils) return true;                                  /* الزيوت مالهاش شهر */
    if (!dt) return from === firstStart;                      /* بدون تاريخ: أول شهر */
    if (dt < firstStart) return from === firstStart;          /* أقدم من أول شهر */
    return dt >= from && dt <= to;
  });
  return Object.assign({}, DB, { days: days, variable: variable, maintenance: maintenance });
}
/* تنفيذ دالة والتطبيق شايف داتا محددة (للتصدير) */
function withDB(tmp, fn){ const saved = DB; DB = tmp; try { return fn(); } finally { DB = saved; } }
function xlsxNameMonth(){
  const per = periodGet();
  return 'masarifi-' + (per.from || todayISO()) + '_' + (per.to || todayISO()) + '.xlsx';
}
async function exportExcelNow(quiet, scope){
  scope = scope || 'all';
  const per = periodGet();
  const tmp = (scope === 'month') ? dbForPeriod(per.from, per.to) : DB;
  const name = (scope === 'month') ? xlsxNameMonth() : xlsxName();
  try {
    const r = await HIS.build(tmp, await hisTemplate());
    saveBlob(r.blob, name);
    localStorage.setItem('masarifi.lastExcel', new Date().toISOString());
    if (!quiet) toast(r.notes && r.notes.length ? 'تم التصدير — ' + r.notes.join('، ') : 'تم تصدير ملف Excel ✓');
    if (location.hash.startsWith('#/backup')) render();
  } catch (e) {
    if (typeof XLSX !== 'undefined') {
      withDB(tmp, () => XLSX.writeFile(buildWorkbook(), name));
      localStorage.setItem('masarifi.lastExcel', new Date().toISOString());
      if (!quiet) toast('تم تصدير ملف Excel ✓');
      if (location.hash.startsWith('#/backup')) render();
    }
    else if (!quiet) toast('Excel محتاج نت مرة واحدة');
  }
}
function xlsxBase64(){ return XLSX.write(buildWorkbook(), { bookType:'xlsx', type:'base64' }); }
async function hisBase64(){
  const r = await hisBlob();
  return await new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result).split(',')[1]);
    fr.onerror = rej;
    fr.readAsDataURL(r.blob);
  });
}
function b64ToBlob(b64){
  const bin = atob(b64), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
async function shareExcel(scope){
  scope = scope || 'all';
  const per = periodGet();
  const tmp = (scope === 'month') ? dbForPeriod(per.from, per.to) : DB;
  const name = (scope === 'month') ? xlsxNameMonth() : xlsxName();
  try {
    const r = await HIS.build(tmp, await hisTemplate());
    const file = new File([r.blob], name, { type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    if (navigator.canShare && navigator.canShare({ files:[file] })) {
      await navigator.share({ files:[file], title:'مصاريفي وأوبر — Excel' });
      toast('تم الإرسال ✓'); return;
    }
  } catch(e){ /* المستخدم قفل المشاركة */ }
  return exportExcelNow(false, scope);
}

/* ---------- النسخة اليومية ---------- */
function dailyState(){
  try { return JSON.parse(localStorage.getItem(DAILY_KEY) || 'null') || { on: true, last:'', items: [] }; }
  catch(e){ return { on: true, last:'', items: [] }; }
}
function saveDailyState(s){ try { localStorage.setItem(DAILY_KEY, JSON.stringify(s)); } catch(e){ toast('مساحة التخزين مليانة'); } }
async function runDailyCopy(silent){
  const s = dailyState();
  let b64 = '';
  try { b64 = await hisBase64(); } catch(e){ try { b64 = xlsxBase64(); } catch(e2){} }
  try {
    s.items.unshift({ at: new Date().toISOString(), b64 });
    s.items = s.items.slice(0, 5);
    s.last = new Date().toISOString();
    saveDailyState(s);
  } catch(e){ /* الملف هينزل على أي حال */ }
  if (!silent) await exportExcelNow();
  return s;
}
async function maybeDailyCopy(){
  const s = dailyState();
  if (!s.on) return;
  const last = s.last ? new Date(s.last).getTime() : 0;
  if (Date.now() - last < 24 * 3600 * 1000) return;
  await runDailyCopy(true);
  try { await exportExcelNow(true); } catch(e){}
}
function downloadDaily(i){
  const s = dailyState(), it = s.items[Number(i)];
  if (!it) return;
  const url = URL.createObjectURL(b64ToBlob(it.b64));
  const a = document.createElement('a');
  a.href = url; a.download = `masarifi-${it.at.slice(0,10)}.xlsx`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=> URL.revokeObjectURL(url), 4000);
  toast('تم تنزيل النسخة ✓');
}

/* ---------- نسخة الشهر الأوتوماتيك (يوم 1) ---------- */
const MONTHLY_KEY = 'masarifi.monthly.v1';
function monthlyState(){
  try { const s = JSON.parse(localStorage.getItem(MONTHLY_KEY) || 'null'); return (s && Array.isArray(s.items)) ? s : { items: [] }; }
  catch(e){ return { items: [] }; }
}
function saveMonthlyState(s){ try { localStorage.setItem(MONTHLY_KEY, JSON.stringify(s)); return true; } catch(e){ return false; } }
function ymNow(){ const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0'); }
async function maybeMonthlyBackup(forceDay){
  const day = forceDay || new Date().getDate();
  if (day !== 1) return false;
  const ym = ymNow(), s = monthlyState();
  if (s.items.some(it => it.ym === ym)) return false;
  let b64 = '';
  try { b64 = await hisBase64(); } catch(e){ try { b64 = xlsxBase64(); } catch(e2){ return false; } }
  /* الملف بيتنزل على الموبايل ومش بيتخزن جوه المتصفح */
  try {
    const url = URL.createObjectURL(b64ToBlob(b64));
    const a = document.createElement('a');
    a.href = url; a.download = 'masarifi-' + ym + '.xlsx';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=> URL.revokeObjectURL(url), 4000);
  } catch(e){}
  s.items.unshift({ ym: ym, at: new Date().toISOString(), kb: Math.round(b64.length * 0.75 / 1024) });
  s.items = s.items.slice(0, 6);
  return saveMonthlyState(s);
}
/* تنضيف مرة واحدة: أي نسخة شهر مخزنة جوه المتصفح بتتشال */
function pruneMonthlyBlobs(){
  const s = monthlyState();
  let changed = false;
  s.items.forEach(it => { if (it && it.b64) { delete it.b64; changed = true; } });
  if (changed) saveMonthlyState(s);
  return changed;
}
function downloadMonthly(i){
  const s = monthlyState(), it = s.items[Number(i) || 0];
  if (!it) return;
  if (!it.b64) return toast('النسخة دي اتنزلت وقتها على الموبايل');
  const url = URL.createObjectURL(b64ToBlob(it.b64));
  const a = document.createElement('a');
  a.href = url; a.download = 'masarifi-' + it.ym + '.xlsx';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=> URL.revokeObjectURL(url), 4000);
  toast('اتنزلت نسخة الشهر ✓');
}
/* ---------- شاشة النسخ الاحتياطي ---------- */
function whenStr(iso){
  if (!iso) return 'لسه ما اتعملتش';
  const d = new Date(iso), diff = (Date.now() - d.getTime()) / 60000;
  if (diff < 1) return 'دلوقتي';
  if (diff < 60) return `من ${Math.round(diff)} دقيقة`;
  if (diff < 1440) return `من ${Math.round(diff/60)} ساعة`;
  return `${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`;
}
function viewBackup(){
  const snaps = readSnaps(), dl = dailyState(), p = backupPayload(), per = periodGet();
  let rec = [];
  try { rec = JSON.parse(localStorage.getItem('masarifi.recovered') || '[]'); } catch(e){}
  viewEl.innerHTML = `
    <a class="back" href="#/result">‹ رجوع</a>
    ${rec.length ? `<div class="card" style="background:#F3FBF6;border-color:#CFE9DA">
      <div style="font-weight:700;margin-bottom:6px">مبالغ اترجعت لوحدها</div>
      ${rec.map(r => `<div class="between" style="padding:3px 0"><span>${esc(r.name)}${r.at ? ' <span class="muted tiny">من نسخة ' + whenStr(r.at) + '</span>' : ''}</span><b class="num">${money(r.amount)}</b></div>`).join('')}
    </div>` : ''}
    <div class="card">
      <div style="font-weight:800;font-size:18px;margin-bottom:4px">نسخة Excel تقراها في أي وقت</div>
      <div class="between" style="margin-top:10px"><span class="muted small">آخر تصدير</span><b class="small">${whenStr(localStorage.getItem('masarifi.lastExcel')||'')}</b></div>
      <div class="exp2">
        <div class="exp2-row">
          <div class="exp2-lbl">الشهر المختار<div class="exp2-sub">${dmy(per.from)} \u2190 ${per.to ? dmy(per.to) : 'النهاردة'}</div></div>
          <button class="btn sm" data-act="exportMonth">تصدير</button>
          <button class="btn sm soft" data-act="shareMonth">واتساب</button>
        </div>
        <div class="exp2-row">
          <div class="exp2-lbl">كل الشهور<div class="exp2-sub">${DB.days.length ? DB.days.length + ' يوم · ' + dmy(rangeBounds().from) + ' \u2190 ' + dmy(rangeBounds().to) : 'مفيش أيام مسجلة'}</div></div>
          <button class="btn sm" data-act="exportAll">تصدير</button>
          <button class="btn sm soft" data-act="shareAll">واتساب</button>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="between">
        <div>
          <div style="font-weight:800;font-size:18px">نسخة يومية تلقائية</div>
        </div>
        <button class="switch ${dl.on?'on':''}" data-act="toggleDaily"><i></i></button>
      </div>
      <div class="between" style="margin-top:10px"><span class="muted small">آخر نسخة يومية</span><b class="small">${whenStr(dl.last)}</b></div>
      ${dl.items.length ? dl.items.map((it,i) => `
        <div class="item">
          <div class="avatar" style="font-size:12px">XLS</div>
          <div class="stack" style="flex:1"><div class="t" style="font-size:15px">${it.at.slice(0,10)}</div><div class="s">محفوظة جوا التطبيق</div></div>
          <button class="btn sm soft" data-act="dlDaily" data-i="${i}">تنزيل</button>
        </div>`).join('') : `<div class="empty">لسه مفيش نسخة يومية</div>`}
    </div>

    <div class="card">
      <div style="font-weight:800;font-size:18px;margin-bottom:4px">نسخة الشهر (إكسيل)</div>
      ${monthlyState().items.length ? monthlyState().items.map((it,i) => `
        <div class="item">
          <div class="avatar" style="font-size:12px">XLS</div>
          <div class="stack" style="flex:1"><div class="t" style="font-size:15px">شهر ${Number(it.ym.slice(5,7))}</div><div class="s">${whenStr(it.at)}</div></div>
          <button class="btn sm soft" data-act="dlMonthly" data-i="${i}">تنزيل</button>
        </div>`).join('') : `<div class="empty">بتتعمل لوحدها أول يوم في الشهر</div>`}
    </div>

    <div class="card">
      <div style="font-weight:800;font-size:18px;margin-bottom:4px">نسخة احتياطية كاملة</div>
      <div class="between" style="margin-top:10px"><span class="muted small">آخر نسخة</span><b class="small">${whenStr(localStorage.getItem('masarifi.lastBackup')||'')}</b></div>
      <div class="between" style="margin-top:6px"><span class="muted small">الملف فيه</span>
        <b class="small">${p.counts.days} يوم · ${p.counts.fixed} ثابت · ${p.counts.variable} متغير · ${p.counts.maintenance} صيانة · ${p.counts.debts} دين</b></div>
      <button class="btn" data-act="backupDownload" style="margin-top:12px">تنزيل ملف النسخة</button>
      <button class="btn soft" data-act="backupShare" style="margin-top:10px">إرسال الملف على واتساب / مشاركة</button>
    </div>

    <div class="card">
      <div style="font-weight:800;font-size:18px;margin-bottom:4px">استعادة من ملف</div>
      <input type="file" id="restoreFile" accept=".json,application/json" hidden>
      <button class="btn ghost" data-act="pickRestore" style="margin-top:12px">اختار ملف واستعيد</button>
    </div>

    <div class="card">
      <div class="between" style="margin-bottom:6px">
        <div style="font-weight:800;font-size:18px">نسخ تلقائية</div>
        <span class="pill green">${snaps.length} نسخة</span>
      </div>
      ${snaps.length ? snaps.slice(0,5).map((s,i) => `
        <div class="item">
          <div class="avatar" style="background:#EEF2F5;color:#5A6B75">↺</div>
          <div class="stack" style="flex:1">
            <div class="t" style="font-size:15px">${new Date(s.at).toLocaleString('ar-EG',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})}</div>
            <div class="s">${esc(s.reason)}</div>
          </div>
          <button class="btn sm soft" data-act="restoreSnap" data-i="${i}">استرجاع</button>
        </div>`).join('') : `<div class="empty">لسه مفيش نسخ تلقائية</div>`}
    </div>`;
}

/* ---------- أحداث الشاشة ---------- */
document.addEventListener('change', e => {
  if (e.target.id === 'restoreFile' && e.target.files && e.target.files[0]) {
    const r = new FileReader();
    r.onload = () => restoreFromText(String(r.result));
    r.readAsText(e.target.files[0]);
  }
});
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'exportMonth') return exportExcelNow(false, 'month');
  if (act === 'exportAll' || act === 'exportExcel') return exportExcelNow(false, 'all');
  if (act === 'shareMonth') return shareExcel('month');
  if (act === 'shareAll' || act === 'shareExcel') return shareExcel('all');
  if (act === 'backupDownload') return downloadBackup();
  if (act === 'backupShare') return shareBackup();
  if (act === 'pickRestore') return document.getElementById('restoreFile').click();
  if (act === 'dlDaily') return downloadDaily(Number(el.dataset.i));
  if (act === 'toggleDaily') {
    const s = dailyState(); s.on = !s.on; saveDailyState(s);
    toast(s.on ? 'النسخة اليومية شغالة ✓' : 'النسخة اليومية اتوقفت');
    return render();
  }
  if (act === 'restoreSnap') {
    const s = readSnaps()[Number(el.dataset.i)];
    if (!s) return;
    if (!confirm('ترجع للنسخة دي؟ الوضع الحالي هيتحفظ نسخة قبل الرجوع.')) return;
    pushSnapshot('قبل الرجوع لنسخة');
    try { DB = JSON.parse(s.body); } catch(err) { return toast('النسخة تالفة'); }
    saveDB({ noSnap: true }); toast('تم الرجوع للنسخة ✓'); go('#/log'); return;
  }
});
