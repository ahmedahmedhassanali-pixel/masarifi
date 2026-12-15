/* مصاريفي وأوبر — الشاشات */
const viewEl = document.getElementById('view');
const S = { draft:null, seg:null, editingDay:null, openVar:[], perSide:null, calY:null, calM:null, logY:null, logM:null, logFrom:'', logTo:'' };

const TITLES = { today:'اليوم', log:'اليوم', expenses:'المصاريف', maint:'الصيانة والزيوت',
                 result:'النتيجة', rates:'معدلات التكلفة', debts:'الديون', backup:'نسخ احتياطي' };

function go(h){ if (location.hash === h) render(); else location.hash = h; }
function toast(msg){
  const t = document.getElementById('toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._t); t._t = setTimeout(()=> { t.hidden = true; }, 2600);
}

/* ---------- قفل الشاشة اللي ورا أي منبثقة ---------- */
let _lockY = 0;
function syncSheetLock(){
  const open = !!document.querySelector('#app .drawer-wrap:not([hidden])') || !!document.querySelector('#drawer:not([hidden])');
  const locked = document.body.classList.contains('sheet-lock');
  if (open === locked) return;
  if (open) {
    _lockY = window.scrollY || window.pageYOffset || 0;
    document.body.style.top = (-_lockY) + 'px';
    document.body.classList.add('sheet-lock');
    document.documentElement.classList.add('sheet-lock');
  } else {
    document.body.classList.remove('sheet-lock');
    document.documentElement.classList.remove('sheet-lock');
    document.body.style.top = '';
    window.scrollTo(0, _lockY);
  }
}

function closeModal(){ const m = document.getElementById('modalWrap'); if (m) m.remove(); }
function modal(title, html, onSave, saveLabel){
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'modalWrap';
  wrap.innerHTML = `
    <div class="drawer-bg"></div>
    <div class="sheet">
      <div class="sheet-h">${esc(title)}</div>
      <div class="sheet-b">${html}</div>
      <div class="btn-row" style="margin-top:6px">
        <button class="btn" data-act="modalSave">${esc(saveLabel||'حفظ')}</button>
        <button class="btn ghost" data-act="closeModal">إلغاء</button>
      </div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
  wrap._onSave = onSave;
}
function confirmSheet(title, yes){
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'modalWrap';
  wrap.innerHTML = `
    <div class="drawer-bg"></div>
    <div class="sheet">
      <div class="sheet-h">${esc(title)}</div>
      <div class="btn-row" style="margin-top:6px">
        <button class="btn" data-act="modalSave" style="background:#C0392B">احذف</button>
        <button class="btn ghost" data-act="closeModal">إلغاء</button>
      </div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
  wrap._onSave = () => { closeModal(); yes(); };
}
function modalValues(w){ const o = {};
  w.querySelectorAll('[data-mk]').forEach(el => {
    const v = String(el.value == null ? '' : el.value).trim();
    o[el.dataset.mk] = (el.type === 'number' || el.inputMode === 'numeric' || el.inputMode === 'decimal') ? fixDigits(v, el.inputMode === 'numeric') : v;
  });
  return o; }

function statCard(k, v, cls, suffix){
  return `<div class="stat"><div class="k">${k}</div><div class="v ${cls||''}"><span class="num">${v}</span> <span class="egp">${suffix||'ج.م'}</span></div></div>`;
}

/* أيقونتين المصاريف: دوسة على أي واحدة تفتح بنودها */
const IC_FIXED = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>';
const IC_VAR = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6"/></svg>';
function expCard(kind, label, amount, count, icon){
  const on = S.seg === kind;
  return `<button class="exp-card ${on?'on':''}" data-act="seg" data-s="${kind}">
    <span class="exp-ic">${icon}</span>
    <span class="exp-t">${label}</span>
    <b class="num exp-v">${money(amount)}</b>
    <span class="exp-n">${count} بند</span>
    <span class="exp-chev ${on?'on':''}">▾</span>
  </button>`;
}

/* ================= router ================= */
let lastRoute = null;
function render(){
  ensureIds();
  migrateUncat();
  attachUncatToOilOnce();
  fuel25Once();
  removeBrakeOnce();
  pinUndatedPayments();
  pinUndatedVariable();
  const h = location.hash || '#/today';
  const parts = h.replace(/^#\//,'').split('/');
  const route = parts[0] || 'today';
  document.getElementById('barTitle').textContent = TITLES[route] || 'مصاريفي';
  viewEl.classList.toggle('day-screen', route === 'today' || route === 'log');
  const tabRoute = route;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.route === '#/' + tabRoute));
  const map = { today:viewDay, expenses:viewExpenses, maint:viewMaint,
                result:viewResult, rates:viewRates, debts:viewDebts, backup:viewBackup };
  const entering = route !== lastRoute;
  lastRoute = route;
  if (route === 'expenses') {
    if (parts[1] === 'fixed' || parts[1] === 'var') S.seg = parts[1];
    else if (entering) S.seg = null;
  }
  (map[route] || viewToday)();
  refreshExp();
  window.scrollTo(0,0);
}

/* ================= اليوم + السجل (السجل نافذة منبثقة) ================= */
function viewDay(){
  viewToday();
  S.seg = S.seg || 'fixed';
  viewEl.insertAdjacentHTML('beforeend', `
    <div class="rows-bottom">
    <button class="log-pill" data-act="openLog">
      <span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 6h4"/> <path d="M2 10h4"/> <path d="M2 14h4"/> <path d="M2 18h4"/> <rect width="16" height="20" x="4" y="2" rx="2"/> <path d="M9.5 8h5"/> <path d="M9.5 12H16"/> <path d="M9.5 16H14"/></svg></span>
      <span>السجل</span>
      <em>${logDays().length} يوم</em>
      <b>&#8249;</b>
    </button>
    <button class="log-pill exp-pill" data-act="openExp">
      <span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/> <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg></span>
      <span>المصاريف</span>
      <em class="num">${money(expPeriodTotal())} ج.م</em>
      <b>&#8249;</b>
    </button>
    </div>`);
}

/* ================= السجل (نافذة) ================= */
function logMonthDays(){
  return DB.days.filter(d => {
    const dt = new Date(d.date + 'T00:00:00');
    return !isNaN(dt) && dt.getFullYear() === S.logY && dt.getMonth() === S.logM;
  }).sort((a,b)=> a.date < b.date ? 1 : -1);
}
function logCalHTML(){
  return `
    <div class="cal-head">
      <button class="cal-nav" data-act="logPrev">‹</button>
      <b>${AR_MONTHS[S.logM]} ${S.logY}</b>
      <button class="cal-nav" data-act="logNext">›</button>
    </div>`;
}
function logDays(){
  const p = logPeriod();
  const today = todayISO();
  const ds = ((!p.from && !p.to) ? DB.days.slice()
    : DB.days.filter(d => (!p.from || d.date >= p.from) && (!p.to || d.date <= p.to)))
    .filter(d => d.date <= today);   /* النهاردة بيظهر في السجل زي أي يوم */
  return ds.sort((a,b)=> a.date < b.date ? 1 : -1);
}
function logRangeDays(){ return logDays(); }
/* الفترة واحدة لكل التطبيق: DB.settings.period */
function periodOpen(){ const r = monthRange(monthIdxNow()); return !r.to; }
function periodLabel(){
  const r = monthRange(monthIdxNow());
  return dmy(r.from) + ' \u2190 ' + (r.to ? dmy(r.to) : 'النهاردة');
}
function openMonthsSheet(){
  const ms = workMonths();
  saveDB({ noSnap:true });   /* أول شهر يتسجل من أول ما يفتح القايمة */
  const cur = monthIdxNow();
  const rows = ms.map((m,i)=>{
    const r = monthRange(i);
    return `<div class="ev-list" data-act="pickMonth" data-i="${i}">
      <div class="ev-n">${dmy(r.from)} \u2190 ${r.to ? dmy(r.to) : 'النهاردة'}</div>
      <div class="ev-d">${i === cur ? 'الحالي' : ''}</div>
      <div class="ev-c">${i === cur ? '\u2713' : '\u2039'}</div></div>`;
  }).reverse().join('') || `<div class="empty">مفيش شهور مسجلة</div>`;
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'modalWrap';
  wrap.innerHTML = `
    <div class="drawer-bg" data-act="closeModal"></div>
    <div class="sheet">
      <div class="sheet-h">شهر شغلي</div>
      <div class="sheet-b">
        <div class="field"><label>شهر شغلي بدأ يوم</label>
          <input class="input" type="date" data-monthstart value="${(ms[cur] && ms[cur].start) || todayISO()}"></div>
        <div class="glab" style="margin-top:16px">سجل الشهور</div>
        <div class="ev-wrap">${rows}</div>
      </div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
  syncSheetLock();
}
/* تغيير تاريخ بداية الشهر بيتطبق فورًا — من غير أي زرار */
function applyMonthStart(start){
  const ms = workMonths();
  const i = monthIdxNow();
  const cur = ms[i];
  let closed = null;
  if (cur && start === cur.start) { toast('الشهر بيبدأ من ' + dmy(start)); return; }
  if (cur && start < cur.start) {
    /* بداية أبكر: الشهر الحالي يبدأ من التاريخ الجديد، واللي قبله يقفل قبله بيوم */
    cur.start = start;
    if (i > 0) ms[i - 1].end = addDays(start, -1);
  } else {
    /* بداية بعد بداية الشهر الحالي: الشهر الحالي يقفل قبل التاريخ، وشهر جديد يبدأ منه */
    if (cur && !cur.end) { cur.end = addDays(start, -1); closed = { from: cur.start, to: cur.end }; }
    ms.push({ start: start, end: null });
  }
  ms.sort((a,b)=> String(a.start) < String(b.start) ? -1 : 1);
  DB.settings.months = ms;
  const ni = ms.findIndex(m => m.start === start);
  DB.settings.monthIdx = ni >= 0 ? ni : ms.length - 1;
  saveDB();
  render();
  if (closed) { monthClosedSheet(closed); return; }
  toast('الشهر بقى من ' + dmy(start));
  openMonthsSheet();
}
function logPeriod(){
  const r = monthRange(monthIdxNow());
  return { from: r.from || '', to: r.to || '' };
}
function loadLogRange(){
  const p = logPeriod();
  S.logFrom = p.from; S.logTo = p.to;
}
function saveLogRange(){
  if (!S.logFrom && !S.logTo) DB.settings.period = null;
  else DB.settings.period = { from: S.logFrom, to: S.logTo };
  saveDB();
}
function logRangeHTML(){
  return `<div class="range-row">
      <label class="rg"><span>من</span><input type="date" data-logrange="from" value="${esc(S.logFrom||'')}"></label>
      <label class="rg"><span>إلى</span><input type="date" data-logrange="to" value="${esc(S.logTo||'')}"></label>
    </div>`;
}
function logRowsHTML(){
  const days = logDays();
  const t = dayTotals(days);
  return `
    <div class="stats">
      ${statCard((logPeriod().from || logPeriod().to) ? 'كيلومترات الفترة' : 'كيلومترات السجل', money(t.km), '', 'كم')}
      ${statCard('أيام العمل', t.days, '', 'يوم')}
      ${statCard('إجمالي أوبر', money(t.uber))}
      ${statCard('صافي الربح', money(t.profit), 'green')}
    </div>
    ${DB.days.some(d => d.date === todayISO()) ? `<div class="muted small" style="margin:0 0 10px">النهاردة لسه مفتوح — أي تعديل عليه بيتحفظ على طول.</div>` : ''}
    <div class="log-head"><span class="t">الأيام</span><em>${days.length}</em></div>
    ${days.length ? '' : '<div class="empty">مفيش أيام</div>'}
    ${days.map(d => {
      const c = calcDay(d);
      return `<div class="day-row" data-act="editDay" data-date="${d.date}">
        <div class="d"><b class="num">${dmy(d.date)}</b><span>${dayName(d.date)}</span></div>
        <div class="b">
          <div class="t"><b class="num">${money(c.km)}</b> كم <i>·</i> أوبر <b class="num">${money(d.uber)}</b></div>
          <div class="s"><b class="num">${money(d.start)}</b> → <b class="num">${money(d.end)}</b></div>
          <div class="s">زيوت وصيانة <b class="num">${money(c.maintTotal)}</b></div>
          <div class="s">بنزين وغاز بعد الخصم <b class="num">${money(c.fuelCost)}</b></div>
        </div>
        <div class="p ${c.profit>=0?'pos':'neg'}"><span class="num">${money(c.profit)}</span></div>
        <button class="pen" data-act="editDay" data-date="${d.date}" aria-label="تعديل">
          <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10-10-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>
        </button>
        <button class="del" data-act="delDay" data-date="${d.date}">✕</button>
      </div>`;
    }).join('')}
    <div class="log-foot">
      <div class="between"><b>الإجمالي</b><b class="num" style="color:var(--paid)">${money(t.profit)} ج.م</b></div>
      <div class="between muted small" style="margin-top:4px"><span>أوبر ${money(t.uber)} − مصاريف ${money(t.cost)}</span>
        <span>${money(t.km)} كم</span></div>
    </div>`;
}

function openLog(){
  const old = document.getElementById('logSheet');
  if (old) old.remove();
  loadLogRange();
  if (S.logY == null) {
    const last = DB.days.map(d => d.date).sort().pop() || todayISO();
    const d = new Date(last + 'T00:00:00');
    if (!isNaN(d)) { S.logY = d.getFullYear(); S.logM = d.getMonth(); }
    else { S.logY = new Date().getFullYear(); S.logM = new Date().getMonth(); }
  }
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'logSheet';
  wrap.innerHTML = `
    <div class="drawer-bg"></div>
    <div class="sheet log-sheet">
      <div class="log-top">
        <div class="sheet-h">سجل الأيام</div>
        <button class="x" data-act="closeLog">✕</button>
      </div>
      <div class="log-body" id="logBody">${logRowsHTML()}</div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
}
function closeLog(){ const w = document.getElementById('logSheet'); if (w) w.remove(); }

/* أي شاشة منبثقة بتقفل اللي وراها خالص */
function syncSheetLock(){
  const any = !!document.querySelector('#app .drawer-wrap:not([hidden])') || !!document.querySelector('#drawer:not([hidden])');
  document.documentElement.classList.toggle('sheet-open', any);
  document.body.classList.toggle('sheet-open', any);
}
function watchSheets(){
  syncSheetLock();
  new MutationObserver(syncSheetLock).observe(document.body, { childList: true, subtree: true });
}
if (document.body) watchSheets(); else window.addEventListener('DOMContentLoaded', watchSheets);
function refreshLog(){ const b = document.getElementById('logBody'); if (b) b.innerHTML = logRowsHTML(); }
function openExp(){
  const old = document.getElementById('expSheet');
  if (old) old.remove();
  S.seg = S.seg || 'fixed';
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'expSheet';
  wrap.innerHTML = `
    <div class="drawer-bg"></div>
    <div class="sheet log-sheet exp-sheet">
      <div class="log-top">
        <div class="sheet-h">المصاريف</div>
        <button class="x" data-act="closeExp">✕</button>
      </div>
      <div class="log-body" id="expBody">${expensesHTML()}</div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
}
function closeExp(){ const w = document.getElementById('expSheet'); if (w) w.remove(); }
function refreshExp(){
  const b = document.getElementById('expBody');
  if (b) b.innerHTML = expensesHTML();
}

/* ================= تقويم الفترة ================= */
const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const AR_DOW = ['أحد','اثنين','ثلاثاء','أربعاء','خميس','جمعة','سبت'];
function isoOf(y, m, d){ return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); }
function calCells(y, m){
  const first = new Date(y, m, 1).getDay();
  const dim = new Date(y, m + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < first; i++) cells.push('');
  for (let d = 1; d <= dim; d++) cells.push(isoOf(y, m, d));
  while (cells.length % 7) cells.push('');
  return cells;
}
function calTo(dateStr){
  const d = new Date((dateStr || todayISO()) + 'T00:00:00');
  if (isNaN(d)) return;
  S.calY = d.getFullYear(); S.calM = d.getMonth();
}

/* ================= اختيار تاريخ الفترة ================= */
function openPeriodSheet(){
  const old = document.getElementById('periodSheet');
  if (old) old.remove();
  if (!S.perSide) S.perSide = 'from';
  const per = periodGet();
  if (S.calY == null) calTo(S.perSide === 'from' ? per.from : per.to);
  const rec = new Set(DB.days.map(d => d.date));
  const cells = calCells(S.calY, S.calM);
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'periodSheet';
  wrap.innerHTML = `
    <div class="drawer-bg"></div>
    <div class="sheet log-sheet per-sheet">
      <div class="log-top">
        <div class="sheet-h">الفترة</div>
        <button class="x" data-act="closePeriod">✕</button>
      </div>
      <div class="per-seg">
        <button class="per-chip ${S.perSide === 'from' ? 'on' : ''}" data-act="perSide" data-w="from">
          <span>من</span><b class="num">${(S.perPick ? S.perPick.from : (periodOpen() ? '' : DB.settings.period.from)) ? dmy(S.perPick ? S.perPick.from : DB.settings.period.from) : '\u2014'}</b>
        </button>
        <button class="per-chip ${S.perSide === 'to' ? 'on' : ''}" data-act="perSide" data-w="to">
          <span>إلى</span><b class="num">${(S.perPick ? S.perPick.to : (periodOpen() ? '' : DB.settings.period.to)) ? dmy(S.perPick ? S.perPick.to : DB.settings.period.to) : '\u2014'}</b>
        </button>
      </div>
      <div class="log-body">
        <div class="cal-head">
          <button class="cal-nav" data-act="calPrev">‹</button>
          <b>${AR_MONTHS[S.calM]} ${S.calY}</b>
          <button class="cal-nav" data-act="calNext">›</button>
        </div>
        <div class="cal-dow">${AR_DOW.map(w => `<span>${w}</span>`).join('')}</div>
        <div class="cal-grid">
          ${cells.map(c => c ? `<button class="cal-d ${c === per.from || c === per.to ? 'end' : ''} ${c >= per.from && c <= per.to ? 'in' : ''} ${rec.has(c) ? 'rec' : ''} ${c === todayISO() ? 'today' : ''}" data-act="calPick" data-date="${c}">${Number(c.slice(8))}</button>` : '<span class="cal-d"></span>').join('')}
        </div>
      </div>
      <div class="per-foot"><button class="btn ghost" data-act="periodAll">كل الأيام</button></div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
}
function closePeriodSheet(){ const w = document.getElementById('periodSheet'); if (w) w.remove(); }

/* ================= تاريخ المصروف المتغير (نافذة صغيرة) ================= */
function openExpDate(kind, id){
  const list = kind === 'fixed' ? DB.fixed : DB.variable;
  const it = list.find(x => x.id === id);
  if (!it) return;
  const old = document.getElementById('dateSheet');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'dateSheet';
  wrap.innerHTML = `
    <div class="drawer-bg"></div>
    <div class="sheet date-sheet">
      <div class="log-top">
        <div class="sheet-h">تاريخ المصروف</div>
        <button class="x" data-act="closeExpDate">✕</button>
      </div>
      <div class="ds-name">${esc(it.name)}</div>
      <input class="input" type="date" id="dsDate" value="${it.date || todayISO()}">
    </div>`;
  document.getElementById('app').appendChild(wrap);
  const inp = document.getElementById('dsDate');
  if (inp) inp.addEventListener('change', () => {
    it.date = inp.value; saveDB(); toast('اتحفظ ✓');
  });
}
function closeExpDate(){
  const w = document.getElementById('dateSheet'); if (w) w.remove();
  if (location.hash.indexOf('#/expenses') === 0 || location.hash.indexOf('#/result') === 0) render();
}
function refreshLog(){ const b = document.getElementById('logBody'); if (b) b.innerHTML = logRowsHTML(); }

/* ================= اليوم ================= */
/* آخر نهاية يوم مسجّلة قبل التاريخ ده. لو مفيش، فاضي */
function lastEndKm(beforeDate){
  const ref = beforeDate || todayISO();
  let best = null;
  DB.days.forEach(d => {
    if (!d || !d.date || d.date >= ref) return;
    if (d.end === '' || d.end == null || isNaN(Number(d.end))) return;
    if (!best || d.date > best.date) best = d;
  });
  return best ? best.end : '';
}
function addDays(iso, n){
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}
function blankDay(){
  const today = todayISO();
  const last = DB.days.slice().sort((a,b) => a.date < b.date ? 1 : -1)[0];
  if (!last) return { date: today, start:'', end:'', uber:'', gasPaid:'', _startAuto:false };
  /* لسه في نفس اليوم اللي اتسجل: يفتح ببياناته زي ما هي بدل ما يفتح يوم جديد فاضي */
  if (last.date >= today) {
    return { date:last.date, start:last.start, end:last.end, uber:last.uber, gasPaid:last.gasPaid, _startTouched:true };
  }
  const start = (last.end === '' || last.end == null) ? '' : last.end;
  return { date: today, start, end:'', uber:'', gasPaid:'', _startAuto: start !== '' };
}
function fmtOdo(v){
  if (v === '' || v == null) return '';
  const n = numv(v);
  return isNaN(n) ? String(v) : money(n);
}
/* تذكير النسخة الاحتياطية: مرة واحدة في اليوم بحد أقصى، ويختفي أول ما ينزّل نسخة */
let _remindShownToday = false;   /* ظهر في الجلسة دي */
function localDayOfStamp(v){
  if (!v) return '';
  const ms = new Date(v).getTime();
  if (!ms || isNaN(ms)) return '';
  const d = new Date(ms);
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
}
function backupReminderHTML(){
  const today = todayISO();
  /* نزّل نسخة النهاردة → يختفي على طول */
  if (localDayOfStamp(localStorage.getItem('masarifi.lastExcel') || '') === today) return '';
  /* قال «بعدين» النهاردة → يختفي لحد بكرة */
  if ((localStorage.getItem('masarifi.remindSnooze') || '') === today) return '';
  if (!_remindShownToday) {
    /* ظهر قبل كده النهاردة في فتحة تانية → مايتكررش */
    if ((localStorage.getItem('masarifi.remindDay') || '') === today) return '';
    try { localStorage.setItem('masarifi.remindDay', today); } catch(e){}
    _remindShownToday = true;
  }
  return `<div class="remind">
      <button class="remind-main" data-act="goBackup">
        <span class="ri">!</span>
        <span class="rt"><b>لسه ما نزّلتش نسخة النهاردة</b><i>نزّل نسخة الإكسل بإيدك</i></span>
        <span class="rc">\u2039</span>
      </button>
      <button class="remind-x" data-act="snoozeRemind" aria-label="بعدين">✕</button>
    </div>`;
}
/* أول ما يقفل شهر: نعرضله ينزّل نسخته */
function monthClosedSheet(rng){
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'modalWrap';
  wrap.innerHTML = `
    <div class="drawer-bg" data-act="closeModal"></div>
    <div class="sheet">
      <div class="sheet-h">قفلت شهر ${dmy(rng.from)} \u2190 ${dmy(rng.to)}</div>
      <div class="sheet-b">
        <div class="muted small" style="line-height:1.75">قبل ما تبدأ الشهر الجديد، نزّل نسخة إكسل للشهر اللي قفلته — التطبيق مش بيحفظ نسخ لوحده.</div>
      </div>
      <div class="btn-row" style="margin-top:6px">
        <button class="btn" data-act="exportClosed" data-from="${rng.from}" data-to="${rng.to}">تنزيل نسخة الشهر</button>
        <button class="btn ghost" data-act="closeModal">بعدين</button>
      </div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
}
function viewToday(){
  if (!S.draft) S.draft = blankDay();
  const d = S.draft;
  const c2 = calcDay(S.draft);
  const per = periodGet();
  viewEl.innerHTML = `
    ${backupReminderHTML()}
    <button class="log-pill period-pill" data-act="openMonths">
      <span class="ic"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="5.2" width="17" height="15.3" rx="2.6"/><path d="M3.5 10.2h17M8 3v3.4M16 3v3.4"/></svg></span>
      <span>الشهر</span>
      <em class="num">${periodLabel()}</em>
      <b>‹</b>
    </button>
    <div class="big-card day-hero">
      <div class="k">صافي ربح اليوم</div>
      <div class="v"><span class="num">${money(c2.profit)}</span> <span class="egp">ج.م</span></div>
      <div class="hero-grid">
        <div class="hc"><span>الفرق (كم)</span><b class="num" id="cKm">${money(c2.km)}</b></div>
        <div class="hc"><span>إجمالي أوبر</span><b class="num" id="cUber">${money(d.uber||0)}</b></div>
        <div class="hc"><span>بنزين وغاز</span><b class="num" id="cFuel">${money(c2.fuel)}</b></div>
        <div class="hc"><span>المتبقي من البنزين</span><b class="num" id="cLeft">${money(c2.fuelLeft)}</b></div>
        <div class="hc"><span>صيانة وزيوت</span><b class="num" id="cMaint">${money(c2.maintTotal)}</b></div>
        <div class="hc total"><span>إجمالي التكلفة</span><b class="num" id="cCost">${money(c2.cost)}</b></div>
      </div>
    </div>

    <div class="card">
      <div class="oline" data-act="odoSet" style="margin-bottom:12px">عداد العربية <b>${Math.max(odoFromLog(), carOdo()) ? money(Math.max(odoFromLog(), carOdo())) : '\u2014'}</b> <span class="cv">\u203a</span></div>
      <div class="date-row">
        <span class="lbl">التاريخ</span>
        <input class="input" type="date" value="${S.draft.date}" data-k="date">
      </div>
      <div class="grid2">
        <div class="field"><label>بداية اليوم (كم)</label>
          <input class="input" type="text" inputmode="numeric" value="${fmtOdo(S.draft.start)}" data-k="start" placeholder="0"></div>
        <div class="field"><label>نهاية اليوم (كم)</label>
          <input class="input" type="text" inputmode="numeric" value="${fmtOdo(S.draft.end)}" data-k="end" placeholder="0"></div>
      </div>
      <div class="grid2">
        <div class="field" style="margin-bottom:0"><label>إجمالي أوبر</label>
          <input class="input" type="text" inputmode="decimal" value="${S.draft.uber}" data-k="uber" placeholder="0"></div>
        <div class="field" style="margin-bottom:0"><label>غاز وبنزين مدفوع</label>
          <input class="input" type="text" inputmode="decimal" value="${S.draft.gasPaid}" data-k="gasPaid" placeholder="0"></div>
      </div>
      <button class="btn save-day" data-act="saveDay" style="margin-top:16px">حفظ اليوم</button>
    </div>

  `;
}

function refreshToday(){
  const d = S.draft, c = calcDay(d);
  const set = (id, v, color) => { const el = document.getElementById(id); if (!el) return; el.textContent = money(v); if (color) el.style.color = color; };
  set('cKm', c.km); set('cUber', Number(d.uber)||0); set('cFuel', c.fuel); set('cGas', c.gasPaid);
  set('cLeft', c.fuelLeft); set('cMaint', c.maintTotal);
  set('cCost', c.cost); set('cProfit', c.profit, c.profit >= 0 ? 'var(--paid)' : 'var(--red)');
  const big = document.querySelector('.big-card .v .num');
  if (big) big.textContent = money(c.profit);
}

function dayIsValid(d){
  return !!d && !!d.date && d.start !== '' && d.end !== '' && numv(d.end) > numv(d.start);
}
let _autoT = null;
function autosaveDay(){
  const d = S.draft;
  if (!dayIsValid(d)) return false;
  const rec = { date:d.date, start:numv(d.start), end:numv(d.end),
                uber:numv(d.uber)||0, gasPaid:numv(d.gasPaid)||0 };
  const i = DB.days.findIndex(x => x.date === d.date);
  const same = i >= 0 && JSON.stringify({ date:DB.days[i].date, start:DB.days[i].start, end:DB.days[i].end,
                    uber:DB.days[i].uber, gasPaid:DB.days[i].gasPaid }) === JSON.stringify(rec);
  if (same) return true;
  if (i >= 0) DB.days[i] = Object.assign({ id:DB.days[i].id }, rec);
  else DB.days.push(Object.assign({ id:uid('d') }, rec));
  DB.days.sort((a,b)=> a.date < b.date ? -1 : 1);
  rechainDays(d.date);
  const per = DB.settings.period;
  const outside = !!(per && per.from && per.to && (d.date < per.from || d.date > per.to));
  const ok = saveDB();
  let stored = null;
  try { stored = (JSON.parse(localStorage.getItem(KEY) || '{}').days || []).length; } catch(e){}
  const landed = (ok !== false) && (stored == null || stored === DB.days.length);
  if (!landed) return false;
  clearTimeout(_autoT);
  _autoT = setTimeout(()=> toast(outside ? 'اتحفظ ✓ · اليوم برّه الفترة' : 'اتحفظ ✓'), 550);
  return true;
}

/* ================= المصاريف ================= */
function expPeriodTotal(){
  const per = periodGet();
  const ranged = !!(per.from && per.to);   /* المصاريف بتتبع الشهر المختار في «اليوم» */
  return ranged ? (fixedIn(per.from, per.to) + varIn(per.from, per.to)) : (fixedTotal() + varTotal());
}
function expensesHTML(){
  const per = periodGet();
  const ranged = !!(per.from && per.to);   /* المصاريف بتتبع الشهر المختار في «اليوم» */
  const fx = ranged ? fixedIn(per.from, per.to) : fixedTotal();
  const vr = ranged ? varIn(per.from, per.to) : varTotal();
  const varRows = ranged ? DB.variable.filter(x => !x.date || (x.date >= per.from && x.date <= per.to)) : DB.variable;
  return `
    <div class="exp-cards">
      ${expCard('fixed', 'المصاريف الثابتة', fx, DB.fixed.length, IC_FIXED)}
      ${expCard('var', 'المصاريف المتغيرة', vr, DB.variable.length, IC_VAR)}
    </div>
    <div class="card" style="background:${'#FFF6F5'};border-color:#F6D2CE">
      <div class="between"><span style="font-weight:700">إجمالي مصاريف الفترة</span>
        <b class="num" style="font-size:22px;color:var(--red)">${money(fx+vr)} ج.م</b></div>
    </div>
    ${S.seg === 'fixed' ? `
      <div class="card">
        ${DB.fixed.length ? '' : '<div class="empty">مفيش بنود ثابتة</div>'}
        ${DB.fixed.map((f,i) => `
          <div class="item" data-act="editFixed" data-id="${f.id}">
            <button class="chk ${f.paid?'on':''}" data-act="toggleFixed" data-id="${f.id}" data-i="${i}">
              ${f.paid ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 13l4 4L19 7"/></svg>' : ''}
            </button>
            <div class="stack" style="flex:1">
              <div class="t">${esc(f.name)}</div>
              <div class="s">${f.paid ? 'مدفوع' : 'لسه'} · كل شهر</div>
            </div>
            <b class="num">${money(f.amount)}</b>
            <button class="iact" data-act="editFixed" data-id="${f.id}" aria-label="تعديل">${IC_EDIT}</button>
            <button class="del" data-act="delFixed" data-id="${f.id}" data-i="${i}">✕</button>
          </div>`).join('')}
        <div class="hr-soft"></div>
        <div class="between"><b>إجمالي الثابت</b><b class="num">${money(fx)} ج.م</b></div>
      </div>
      <button class="btn soft" data-act="addFixed">+ بند ثابت جديد</button>` : S.seg === 'var' ? `
      <div class="card">
        ${varRows.slice().sort((a,b)=> a.date < b.date ? 1 : -1).map(v => {
          const subs = Array.isArray(v.items) ? v.items : [];
          const total = varItemsTotal(v);
          const open = S.openVar.indexOf(v.id) >= 0;
          return `<div>
            <div class="item" data-act="toggleVar" data-id="${v.id}">
              <div class="avatar" style="background:#EDE9F8;color:#5B44A8">${esc((v.name||'?').slice(0,1))}</div>
              <div class="stack" style="flex:1">
                <div class="t">${esc(v.name)}${subs.length ? ` <span class="pill tiny-pill">${subs.length} بند</span>` : ''}</div>
                <div class="s"><button class="dchip ${v.date ? 'on' : ''}" data-act="expDate" data-kind="var" data-id="${v.id}"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3.5" y="5.2" width="17" height="15.3" rx="2.6"/><path d="M3.5 10.2h17M8 3v3.4M16 3v3.4"/></svg><span>${v.date ? dmy(v.date) + ' · ' + dayName(v.date) : 'بدون تاريخ'}</span></button></div>
              </div>
              <b class="num" style="color:${total?'var(--red)':'var(--muted)'}">${total ? money(total) : '—'}</b>
              <span class="chev ${open?'on':''}">▾</span>
              <button class="del" data-act="delVar" data-id="${v.id}">✕</button>
            </div>
            ${open ? `<div class="subs">
              ${subs.map(s => `<div class="sub" data-act="editSub" data-id="${v.id}" data-sid="${s.id}">
                <span class="sub-name">${esc(s.name)}</span>
                <b class="num">${money(s.amount)}</b>
                <button class="del" data-act="delSub" data-id="${v.id}" data-sid="${s.id}">✕</button>
              </div>`).join('')}
              <div class="sub-sum">
                <span class="sub-name">مبلغ البند</span><b class="num">${money(Number(v.amount)||0)}</b>
              </div>
              <div class="sub-sum" style="border-bottom:0">
                <span class="sub-name"><b>الإجمالي</b></span><b class="num" style="color:var(--red)">${money(total)}</b>
              </div>
              <div class="sub-actions">
                <button class="btn sm soft" data-act="addSub" data-id="${v.id}">+ بند</button>
                <button class="btn sm ghost" data-act="editVar" data-id="${v.id}">تعديل البند</button>
              </div>
            </div>` : ''}
          </div>`;
        }).join('')}
        <div class="hr-soft"></div>
        <div class="between"><b>إجمالي المتغير</b><b class="num">${money(vr)} ج.م</b></div>
      </div>
      <button class="btn soft" data-act="addVar">+ مصروف متغير</button>` : ''}`;
}
function viewExpenses(){
  const q = new URLSearchParams(location.search);
  if (q.get('tab')) S.seg = q.get('tab');
  viewEl.innerHTML = expensesHTML();
}

/* ================= الصيانة ================= */
/* ================= الصيانة ================= */
const MAINT_GROUPS = [
  { k:'maint', name:'الصيانة' },
  { k:'oils',  name:'الزيوت' }
];
const MAINT_ITEMS = [
  { k:'brake', name:'تيل فرامل', grp:'maint' },
  { k:'oil',   name:'زيت موتور', grp:'oils' },
  { k:'gear',  name:'زيت فتيس', grp:'oils' }
];
const MAINT_EVERY_DEF = { gear:{km:40000}, oil:{km:5000}, brake:{km:20000} };
/* بنود بيضيفها بنفسه: [{k:'c…', name:'…', grp:'maint'|'oils'}] */
function maintCustom(){ return ((DB.settings && DB.settings.maintItems) || []).filter(x => x && x.k && x.name); }
function maintItems(){
  const ov = (DB.settings && DB.settings.maintGrp) || {};
  const hid = (DB.settings && Array.isArray(DB.settings.maintHidden)) ? DB.settings.maintHidden : [];
  return MAINT_ITEMS.concat(maintCustom().map(x => ({ k:x.k, name:x.name, grp:(x.grp === 'oils' ? 'oils' : 'maint'), custom:true })))
    .filter(it => hid.indexOf(it.k) < 0)
    .map(it => Object.assign({}, it, { grp: ov[it.k] || it.grp }));
}
function grpName(k){ const g = MAINT_GROUPS.filter(x => x.k === k)[0]; return g ? g.name : ''; }
function maintEvery(){
  const d = (DB.settings && DB.settings.maintEvery) || {};
  const out = {};
  maintItems().forEach(it => { out[it.k] = Object.assign({}, MAINT_EVERY_DEF[it.k] || {km:0}, d[it.k] || {}); });
  return out;
}
/* عداد العربية الحالي = آخر «عداد النهاية» مسجل في السجل، أو الرقم اللي كتبه بإيده لو أكبر */
function odoFromLog(){
  const ds = (DB.days || []).filter(d => Number(d.end) > 0).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  return ds.length ? Number(ds[ds.length-1].end) : 0;
}
/* عدّاد الرحلة = (آخر «عداد النهاية» − فرق عدّاد العربية). لو مفيش فرق يبقى هو نفسه */
function carOffset(){ return Number((DB.settings && DB.settings.carOffset)) || 0; }
function odoNow(){ return Math.max(0, odoFromLog() - carOffset()); }
function maintLastGet(k){ const m = (DB.settings && DB.settings.maintLast) || {}; return m[k] || null; }
function maintLastSet(k, odo, date){
  if (!DB.settings.maintLast) DB.settings.maintLast = {};
  DB.settings.maintLast[k] = { odo: Number(odo) || 0, date: date || todayISO() };
}
function itemName(k){
  const nm = ((DB.settings && DB.settings.maintNames) || {})[k];
  if (nm) return nm;
  const it = maintItems().filter(x => x.k === k)[0];
  return it ? it.name : '';
}
function maintGrpKey(name){
  const n = String(name || '').trim();
  if (!n) return null;
  if (n === 'صيانة' || n === 'الصيانة') return 'maint';
  if (n === 'زيوت' || n === 'الزيوت') return 'oils';
  return null;
}
function maintItemKey(name){
  const n = String(name || '').trim();
  if (!n) return null;
  const byName = maintItems().filter(x => x.name === n)[0];
  if (byName) return byName.k;
  const byCustom = maintItems().filter(x => itemName(x.k) === n)[0];
  return byCustom ? byCustom.k : null;
}
/* المدفوع على بند واحد = مجموع الدفعات المسجلة عليه */
function itemPaid(k){
  const nm = itemName(k);
  let s = 0;
  (DB.maintenance || []).forEach(m => {
    const it = String(m.item || '').trim();
    if ((nm && it === nm) || (it && maintItemKey(it) === k)) s += Number(m.amount) || 0;
  });
  return s;
}
/* آخر تاريخ دفعة على بند أو على قسم (من غير المرحّل) */
function lastPayDate(k){
  let best = '';
  (DB.maintenance || []).forEach(m => {
    if (String(m.note || '') === 'مرحّل') return;
    const it = String(m.item || '').trim();
    if (!it) return;
    const ik = maintItemKey(it) || maintGrpKey(it);
    if (ik !== k) return;
    const d0 = String(m.date || '');
    if (d0 && d0 > best) best = d0;
  });
  return best;
}
/* تاريخ إضافة البند: آخر حركة على البند، أو تاريخ الإنشاء، أو أول دفعة مسجلة عليه */
function itemAddDate(k){
  const last = maintLastGet(k) || {};
  if (last.date) return String(last.date);
  const ad = ((DB.settings && DB.settings.maintAdded) || {})[k];
  if (ad) return String(ad);
  let first = '';
  (DB.maintenance || []).forEach(m => {
    if (String(m.note || '') === 'مرحّل') return;
    const it = String(m.item || '').trim();
    if (!it) return;
    if ((maintItemKey(it) || maintGrpKey(it)) !== k) return;
    const d0 = String(m.date || '');
    if (d0 && (!first || d0 < first)) first = d0;
  });
  return first;
}
/* مصناعية البند: مبلغ اختياري بيتضاف على مبلغ القطعة — صفر لو مش مكتوب */
function itemLabor(k){
  const v = Number(((DB.settings && DB.settings.maintLabor) || {})[k]);
  return isFinite(v) && v > 0 ? v : 0;
}
/* الشهر اللي فيه تاريخ معيّن (عشان الدفعة اللي بتاريخ قديم تتحسب على شهرها) */
function monthRangeForDate(d){
  const ms = workMonths();
  for (let i = 0; i < ms.length; i++){
    const r = monthRange(i); const from = r.from || ''; const to = r.to || todayISO();
    if (from && d >= from && d <= to) return { from, to };
  }
  return periodGet();
}
/* المدفوع على بند في شهر معيّن */
function maintPaidInFor(k, from, to){
  return maintPaymentsInFor(from, to).filter(p => p.key === k).reduce((a,p) => a + (Number(p.amount) || 0), 0);
}
/* مصناعية البند في الشهر المعروض (بتتحسب في شهر تاريخها بس) */
function itemLaborMonth(k){
  const per = periodGet();
  return (typeof maintLaborInFor === 'function') ? maintLaborInFor(k, per.from, per.to) : itemLabor(k);
}
function setItemAdded(k, d){
  if (!DB.settings.maintAdded) DB.settings.maintAdded = {};
  if (d) DB.settings.maintAdded[k] = d;
}
/* ملاحظة البند: من أحدث دفعة، أو ملاحظة محفوظة على البند نفسه */
function itemMemo(k){
  const rows = itemPayRows(k);
  for (const r of rows) if (r.memo) return r.memo;
  return String(((DB.settings && DB.settings.maintMemo) || {})[k] || '');
}
function dmyy(iso){
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d)) return iso;
  const dd = String(d.getDate()).padStart(2,'0'), mm = String(d.getMonth()+1).padStart(2,'0');
  return d.getFullYear() === new Date().getFullYear() ? `${dd}/${mm}` : `${dd}/${mm}/${String(d.getFullYear()).slice(2)}`;
}
function maintDue(){
  const trip = odoNow(), car = carOdo(), ev = maintEvery(), out = {};
  maintItems().forEach(it => {
    const last = maintLastGet(it.k);
    const km = (ev[it.k] && ev[it.k].km) || 0;
    const carAnchor = last ? (Number(last.car) || 0) : 0;
    const hasTrip = !!last && last.odo !== null && last.odo !== undefined && last.odo !== '' && !isNaN(Number(last.odo));
    const mode = (carAnchor > 0 && car > 0) ? 'car' : 'trip';
    const has = km > 0 && (mode === 'car' ? true : hasTrip);
    const o = { last, mode, km, none: !has, kmLeft:null, nextOdo:null, ratio:null, overdue:false,
      anchor: mode === 'car' ? carAnchor : (hasTrip ? (Number(last.odo) || 0) : 0) };
    if (has) {
      o.nextOdo = o.anchor + km;
      o.kmLeft = o.nextOdo - (mode === 'car' ? car : trip);
      o.ratio = o.kmLeft / km;
      o.overdue = o.kmLeft < 0;
    }
    out[it.k] = o;
  });
  return { kmNow: trip, carOdo: car, ev, out };
}
function dueText(o){
  if (o.kmLeft === null) return '';
  return o.kmLeft >= 0 ? `متبقي ${money(o.kmLeft)} كم` : `متأخر ${money(-o.kmLeft)} كم`;
}
function dueCls(o){
  if (o.overdue) return 'late';
  if (o.ratio === null) return 'none';
  if (o.ratio <= 0) return 'late';
  if (o.ratio < 0.2) return 'soon';
  return 'ok';
}
function maintEverySheet(){
  const ev = maintEvery();
  const rows = maintItems().map(it => {
    const km = (ev[it.k] && ev[it.k].km) || 0;
    return `<div class="ev-list" data-act="editMaintItem" data-k="${it.k}">
      <div class="ev-n">${esc(itemName(it.k))}</div>
      <div class="ev-d">${km ? 'كل ' + money(km) + ' كم' : '\u2014'}</div>
      <div class="ev-c">\u2039</div>
    </div>`;
  }).join('');
  return modal('مدة التغيير', `<div class="ev-wrap">${rows}
      <div class="ev-list" data-act="addMaintItem" style="border-bottom:0">
        <div class="ev-n" style="color:var(--green-dk)">+ بند جديد</div>
        <div class="ev-c">\u2039</div>
      </div></div>`);
}
function addMaintItemSheet(grp){
  const g0 = (grp === 'oils' ? 'oils' : 'maint');
  return modal('بند جديد', `
      <div class="field"><label>القسم</label><select class="input" data-mk="grp">
        ${MAINT_GROUPS.map(g => `<option value="${g.k}" ${g.k === g0 ? 'selected' : ''}>${g.name}</option>`).join('')}
      </select></div>
      <div class="field"><label>اسم الحاجة</label><input class="input" data-mk="name" placeholder="اكتب اسم الحاجة"></div>
      <div class="field"><label>المبلغ (بيتخصم من القسم)</label><input class="input" type="text" inputmode="decimal" data-mk="paid" placeholder="\u2014"></div>
      <div class="grid2">
        <div class="field"><label>آخر كم (اختياري)</label><input class="input" type="text" inputmode="numeric" data-mk="last" placeholder="\u2014"></div>
        <div class="field"><label>كل كم (اختياري)</label><input class="input" type="text" inputmode="numeric" data-mk="km" placeholder="\u2014"></div>
      </div>`, v => {
        const nm = String(v.name || '').trim();
        if (!nm) { toast('اكتب اسم الحاجة'); return false; }
        const km = Number(v.km) || 0;
        /* لو الاسم لبند أساسي كان اتمسح: نرجّعه بدل ما نعمل بند مكرر */
        const base = MAINT_ITEMS.filter(x => x.name === nm)[0];
        if (base && Array.isArray(DB.settings.maintHidden) && DB.settings.maintHidden.indexOf(base.k) >= 0) {
          DB.settings.maintHidden = DB.settings.maintHidden.filter(x => x !== base.k);
          if (km > 0) { if (!DB.settings.maintEvery) DB.settings.maintEvery = {}; DB.settings.maintEvery[base.k] = { km: km }; }
          const pd0 = numv(v.paid) || 0;
          if (pd0 > 0) DB.maintenance.push({ date: todayISO(), item: nm, amount: pd0, note: '' });
          saveDB(); toast('رجّعنا ' + nm + ' ✓'); render(); return;
        }
        const k = 'c' + uid('i').slice(1);
        if (!DB.settings.maintItems) DB.settings.maintItems = [];
        DB.settings.maintItems.push({ k:k, name:nm, grp:(v.grp === 'oils' ? 'oils' : 'maint') });
        if (!DB.settings.maintEvery) DB.settings.maintEvery = {};
        DB.settings.maintEvery[k] = { km:km };
        maintLastSet(k, 0, todayISO());
        setItemAdded(k, todayISO());
        const paid = numv(v.paid) || 0;
        if (paid > 0) DB.maintenance.push({ date: todayISO(), item: nm, amount: paid, note: '' });
        saveDB();
        toast(paid > 0 ? ('تمت الإضافة \u2713 \u00b7 دفعت ' + money(paid)) : 'تمت الإضافة \u2713');
        render();
      }, 'حفظ');
}
/* كل دفعات البند (بالتواريخ) — بتتعرض جوه شاشة البند بس */
function itemPayRows(k){
  const nm = itemName(k);
  return (DB.maintenance || []).filter(m => {
    if (String(m.note || '') === 'مرحّل') return false;
    const it = String(m.item || '').trim();
    return !!((nm && it === nm) || (it && maintItemKey(it) === k));
  }).slice().sort((a,b) => String(b.date || '').localeCompare(String(a.date || '')))
    .map(m => ({ date: String(m.date || ''), amount: Number(m.amount) || 0, note: String(m.note || ''), memo: String(m.memo || '') }));
}
function editMaintItemSheet(k){
  const it = { k:k, name:itemName(k) };
  const ev = maintEvery()[k] || { km:0 };
  const cur = maintItems().filter(x => x.k === k)[0] || {};
  return modal('بند الصيانة', `
      <div class="ev-list" data-act="addMaintItem" style="border-bottom:0;margin-bottom:6px">
        <div class="ev-n" style="color:var(--green-dk)">+ بند جديد</div>
        <div class="ev-c">\u2039</div>
      </div>
      <div class="field"><label>اسم الحاجة</label><input class="input" data-mk="name" value="${esc(it.name || '')}" placeholder="اكتب اسم الحاجة"></div>
      <div class="field"><label>كل كم</label><input class="input" type="text" inputmode="numeric" data-mk="km" value="${ev.km || ''}" placeholder="\u2014"></div>
      <div class="field"><label>القسم</label><select class="input" data-mk="grp">
        ${MAINT_GROUPS.map(g => `<option value="${g.k}" ${g.k === (cur.grp || 'maint') ? 'selected' : ''}>${g.name}</option>`).join('')}
      </select></div>
      <div class="grid2">
        <div class="field"><label>المبلغ (بيتخصم من القسم)</label><input class="input" type="text" inputmode="decimal" data-mk="paid" value="${itemPaidMonth(k) ? money(itemPaidMonth(k)) : ''}" placeholder="\u2014"></div>
        <div class="field"><label>مصناعية (اختياري)</label><input class="input" type="text" inputmode="decimal" data-mk="labor" value="${itemLabor(k) ? money(itemLabor(k)) : ''}" placeholder="\u2014"></div>
      </div>
      <div class="field"><label>التاريخ (مطلوب)</label><input class="input" type="date" data-mk="changeDate" value="" required></div>
      <div class="field"><label>ملاحظات (اختياري)</label><input class="input" data-mk="memo" value="${esc(itemMemo(k))}" placeholder="مثلاً: تيل أمامي"></div>
      ${(itemPayRows(k).length || itemLabor(k) > 0) ? `<div class="field"><label>سجل الصيانة على البند</label>
        <div class="paylist">${itemLabor(k) > 0 ? `<div class="payrow"><span>مصناعية${((DB.settings.maintLaborDate||{})[k]) ? ' · ' + dmy(DB.settings.maintLaborDate[k]) : ''}</span><b class="num">${money(itemLabor(k))}</b></div>` : ''}${itemPayRows(k).map(p => `<div class="payrow"><span>${p.date ? dmy(p.date) : (p.note === 'مرحّل' ? 'مرحّل' : 'تاريخ غير مسجل')}${p.memo ? `<i class="paynote">${esc(p.memo)}</i>` : ''}</span><b class="num">${money(p.amount)}</b></div>`).join('')}</div></div>` : ''}
      <button class="btn danger" type="button" data-act="delMaintItem" data-k="${k}" style="width:100%;margin:4px 0 12px">حذف البند</button>
      <div class="field" style="margin-bottom:0"><label>آخر تغيير على عدّاد العربية</label>
        <input class="input" type="text" inputmode="numeric" data-mk="car" value="${(maintLastGet(k) || {}).car ? Math.round(maintLastGet(k).car) : ''}" placeholder="\u2014"></div>`, v => {
        const km = Number(v.km) || 0;
        const oldNm = itemName(k);
        const prevKm = Number((maintEvery()[k] || {}).km) || 0;
        const o = {};
        maintItems().forEach(x => o[x.k] = maintEvery()[x.k]);
        o[k] = { km:km };
        DB.settings.maintEvery = o;
        if (!DB.settings.maintGrp) DB.settings.maintGrp = {};
        DB.settings.maintGrp[k] = (v.grp === 'oils' ? 'oils' : 'maint');
        if (!DB.settings.maintNames) DB.settings.maintNames = {};
        const base = MAINT_ITEMS.filter(x => x.k === k)[0];
        const nm = String(v.name || '').trim();
        if (nm && (!base || nm !== base.name)) DB.settings.maintNames[k] = nm; else delete DB.settings.maintNames[k];
        const cu = maintCustom().filter(x => x.k === k)[0];
        if (cu) { if (nm) cu.name = nm; cu.grp = DB.settings.maintGrp[k]; }
        /* الدفعات بتتحرك مع الاسم الجديد، والمبلغ اللي كتبه في «دفعت» يبقى هو المدفوع على البند */
        const newNm = itemName(k);
        if (oldNm && newNm && oldNm !== newNm) {
          (DB.maintenance || []).forEach(m => { if (String(m.item || '').trim() === oldNm) m.item = newNm; });
        }
        /* «دفعت» بيعدّل دفعات الشهر الحالي بس — دفعات الشهور التانية ما تتلمسش */
        /* التاريخ مطلوب: مفيش حفظ من غير تاريخ اختاره هو من التقويم */
        const chRaw = String(v.changeDate || '').trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(chRaw)) { toast('اختار التاريخ الأول'); return false; }
        const chDate = chRaw;
        if (!DB.settings.maintChange) DB.settings.maintChange = {};
        if (chDate) DB.settings.maintChange[k] = chDate; else delete DB.settings.maintChange[k];
        const chPer = chDate ? monthRangeForDate(chDate) : periodGet();
        const paidWas = maintPaidInFor(k, chPer.from, chPer.to);
        const paidIn = (v.paid === '' || v.paid == null) ? 0 : (numv(v.paid) || 0);
        const memoIn = String(v.memo || '').trim();
        /* مصناعية البند: مبلغ اختياري بيتضاف على القطعة — بتتشال لو خلّاها فاضية */
        if (!DB.settings.maintLabor) DB.settings.maintLabor = {};
        if (!DB.settings.maintLaborDate) DB.settings.maintLaborDate = {};
        const laborIn = (v.labor === '' || v.labor == null) ? 0 : (numv(v.labor) || 0);
        const laborWas = itemLabor(k);
        if (laborIn > 0) {
          DB.settings.maintLabor[k] = Math.round(laborIn * 100) / 100;
          /* تاريخ المصناعية = تاريخ كتابتها (بس لو المبلغ اتغيّر) */
          if (Math.round(laborIn * 100) !== Math.round(laborWas * 100) || !DB.settings.maintLaborDate[k]) {
            DB.settings.maintLaborDate[k] = todayISO();
          }
        } else {
          delete DB.settings.maintLabor[k];
          delete DB.settings.maintLaborDate[k];
        }
        const per = chPer;
        const ms0 = workMonths();
        const firstStart = ms0.length ? ms0[0].start : '';
        const mine = m => {
          const it = String(m.item || '').trim();
          return !!((newNm && it === newNm) || (it && maintItemKey(it) === k));
        };
        const inScope = m => {
          if (String(m.note || '') === 'مرحّل') return false;
          const d0 = String(m.date || '');
          if (!d0) return per.from === firstStart;
          return d0 >= per.from && d0 <= per.to;
        };
        if (Math.round(paidIn * 100) !== Math.round(paidWas * 100)) {
          const today = todayISO();
          const dt = chDate;
          /* بنعدّل الفرق بس — الدفعات القديمة وتواريخها ما تتلمسش */
          let delta = Math.round((paidIn - paidWas) * 100) / 100;
          if (delta > 0) {
            const row = { date: dt, item: newNm, amount: delta, note: '', memo: memoIn };
            /* من غير تاريخ: الدفعة تتنسَب للشهر الحالي من غير ما نكتب تاريخ */
            if (!dt) row.mstart = chPer.from || '';
            DB.maintenance.push(row);
          } else if (delta < 0) {
            let need = -delta;
            const rows = (DB.maintenance || []).filter(m => mine(m) && inScope(m))
              .slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
            for (const m of rows) {
              if (need <= 0.001) break;
              const amt = Number(m.amount) || 0;
              if (amt <= need + 0.001) {
                need = Math.round((need - amt) * 100) / 100;
                DB.maintenance = DB.maintenance.filter(x => x !== m);
              } else {
                m.amount = Math.round((amt - need) * 100) / 100;
                need = 0;
              }
            }
          }
        }
        /* الملاحظات: بتتحفظ مع أي تعديل (حتى لو المبلغ ما اتغيّرش)، ومكانها أحدث دفعة للبند في الشهر الحالي
           وإلا أحدث دفعة على البند في أي شهر، وإلا على البند نفسه — وملاحظة واحدة بس للبند */
        const allRows = (DB.maintenance || []).filter(m => mine(m) && String(m.note || '') !== 'مرحّل')
          .slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
        const memoRow = allRows.filter(inScope)[0] || allRows[0] || null;
        if (!DB.settings.maintMemo) DB.settings.maintMemo = {};
        if (memoRow) {
          allRows.forEach(m => { delete m.memo; });
          if (memoIn) memoRow.memo = memoIn;
          delete DB.settings.maintMemo[k];
        } else if (memoIn) {
          DB.settings.maintMemo[k] = memoIn;
        } else {
          delete DB.settings.maintMemo[k];
        }
        /* العد بيبدأ من عدّاد العربية الحالي أول مرة، أو لما يغيّر «كل كم» */
        const prev = maintLastGet(k) || {};
        const carA = Number(v.car) || 0;
        const next = { odo: (km !== prevKm) ? 0 : (Number(prev.odo) || 0), date: prev.date || todayISO() };
        if (carA > 0) next.car = carA;
        DB.settings.maintLast = DB.settings.maintLast || {};
        DB.settings.maintLast[k] = next;
        saveDB();
        const moneyChanged = Math.round(paidIn * 100) !== Math.round(paidWas * 100);
        if (moneyChanged) {
          const rem = Math.round(((Number(maintEstimate()[k]) || 0) - paidIn) * 100) / 100;
          toast('دفعت ' + money(paidIn) + (rem < 0 ? (' \u00b7 زيادة ' + money(-rem)) : (' \u00b7 المتبقي ' + money(rem))));
        } else {
          toast(carA > 0 ? ('كل ' + money(km) + ' كم \u00b7 من عدّاد العربية ' + money(carA) + ' كم')
                         : ('كل ' + money(km) + ' كم \u00b7 من عدّاد الرحلة'));
        }
        render();
      }, 'حفظ');
}
/* عداد العربية = نهاية آخر يوم مسجل؛ والرقم المكتوب يدويًا بديل بس لو مفيش أيام */
function carOdo(){ return odoFromLog() || Number((DB.settings && DB.settings.carOdo)) || 0; }
/* كل يوم يبدأ من نهاية اللي قبله بالترتيب */
function rechainDays(fromDate){
  const ds = DB.days.slice().sort((a,b) => String(a.date).localeCompare(String(b.date)));
  for (let i = 1; i < ds.length; i++) {
    const prev = ds[i-1], cur = ds[i];
    if (fromDate && cur.date < fromDate) continue;
    if (Number(prev.end) > 0 && Number(cur.start) > 0) cur.start = Number(prev.end);
  }
}
/* بيزح السجل كله على رقم واحد: آخر يوم نهايته x، وكل يوم بدايته = نهاية اللي قبله،
   ونفس كيلومترات كل يوم زي ما هي */
function alignLogTo(x){
  const ds = DB.days.filter(d => Number(d.end) > 0)
                     .sort((a,b) => String(a.date).localeCompare(String(b.date)));
  if (!ds.length) return false;
  const plan = [];
  let end = x;
  for (let i = ds.length - 1; i >= 0; i--) {
    const d = ds[i];
    const s0 = Number(d.start) || 0, e0 = Number(d.end) || 0;
    let km = (e0 > 0 && s0 > 0) ? (e0 - s0) : 0;
    if (km < 0) km = 0;
    plan.unshift({ d, start: end - km, end });
    end = end - km;
  }
  if (end < 0) return false;
  const oldLast = Number(ds[ds.length-1].end) || 0;
  plan.forEach(p => { p.d.start = p.start; p.d.end = p.end; });
  const delta = oldLast ? (x - oldLast) : 0;
  if (delta) {
    (DB.maintenance || []).forEach(m => { if (Number(m.odo) > 0) m.odo = Number(m.odo) + delta; });
    if (DB.settings.maintLast) Object.keys(DB.settings.maintLast).forEach(k => {
      const it = DB.settings.maintLast[k];
      if (it && Number(it.car) > 0) it.car = Number(it.car) + delta;
    });
    DB.settings.carOffset = carOffset() + delta;
  }
  DB.settings.carOdo = x;
  rechainDays();
  return true;
}
/* إصلاح مرة واحدة عند الفتح: لو آخر يوم مسجل مش 518,076 نعيد ترتيب السجل عليه */
function repairBadOdo(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.odoFixed) return false;
  const last = odoFromLog();
  if (!(last > 0)) return false;
  if (Math.round(last) === ODO_REAL) { DB.settings.odoFixed = true; saveDB({ noSnap:true }); return false; }
  if (!odoPlan().ok) return false;
  if (!alignLogTo(ODO_REAL)) return false;
  DB.settings.odoFixed = true;
  saveDB({ noSnap:true });
  return true;
}
/* عداد العربية دلوقتي: بيسجل القراية بس، ومش بيلمس الأيام المسجلة */
function odoSheet(){
  const cur = Math.max(odoFromLog(), carOdo());
  return modal('عداد العربية', `
      <div class="field"><label>عداد العربية دلوقتي (كم)</label>
        <input class="input" type="text" inputmode="numeric" data-mk="car" value="${cur ? money(cur) : ''}" placeholder="\u2014"></div>
      <div class="ev-list" data-act="odoAlign" style="border-bottom:0">
        <div class="ev-n" style="font-size:14.5px">ظبط السجل على العداد</div>
        <div class="ev-c">\u2039</div>
      </div>`,
      v => {
        const x = numv(v.car) || 0;
        if (!(x > 0)) { toast('اكتب العداد'); return false; }
        const lastEnd = odoFromLog();
        if (lastEnd > 0 && lastEnd < 50000 && !DB.settings.carAligned && x !== lastEnd) {
          if (!alignLogTo(x)) { toast('الرقم أصغر من المسجل'); return false; }
          DB.settings.carAligned = true;
        }
        DB.settings.carOdo = Math.max(x, odoFromLog());
        saveDB(); toast('عداد العربية ' + money(DB.settings.carOdo) + ' كم'); render();
      }, 'حفظ');
}
/* تعديل مقصود: بيزح الأيام المسجلة كلها عشان آخر يوم يبقى على الرقم ده */
function odoAlignSheet(){
  const lastEnd = odoFromLog();
  return modal('ظبط السجل على العداد', `
      <div class="field"><label>عداد العربية في آخر يوم مسجل (كم)</label>
        <input class="input" type="text" inputmode="numeric" data-mk="align" value="${lastEnd ? money(lastEnd) : ''}" placeholder="\u2014"></div>`,
      v => {
        const x = numv(v.align) || 0;
        if (!(x > 0)) { toast('اكتب العداد'); return false; }
        const lastEnd = odoFromLog();
        if (!lastEnd) { toast('مفيش أيام مسجلة'); return false; }
        if (!alignLogTo(x)) { toast('الرقم أصغر من المسجل'); return false; }
        DB.settings.carAligned = true;
        saveDB(); toast('السجل اتظبط على ' + money(x) + ' كم'); render();
      }, 'حفظ');
}
const ODO_REAL = 518076;
function needOdoFix(){
  if (!DB.settings) return false;
  if (DB.settings.odoFixed) return false;
  const last = odoFromLog();
  return last > 0 && Math.round(last) !== ODO_REAL;
}
function odoPlan(){
  const ds = DB.days.filter(d => Number(d.end) > 0)
                     .sort((a,b) => String(a.date).localeCompare(String(b.date)));
  if (!ds.length) return { ok:false, why:'مفيش أيام مسجلة' };
  let end = ODO_REAL, first = ODO_REAL, kmAll = 0;
  for (let i = ds.length - 1; i >= 0; i--) {
    const km = Number(ds[i].end) - Number(ds[i].start);
    if (!isFinite(km) || km < 0) return { ok:false, why:'فيه يوم مسافته مش مظبوطة' };
    kmAll += km; end -= km; first = end;
  }
  if (first < 0) return { ok:false, why:'الرقم أصغر من المسجل' };
  return { ok:true, first, last:ODO_REAL, km:kmAll, n:ds.length };
}
function fixOdoNow(){
  try {
    const plan = odoPlan();
    if (!plan.ok) { toast('مش هينفع: ' + plan.why); return; }
    if (!alignLogTo(ODO_REAL)) { toast('مش هينفع: السجل مش متظبط'); return; }
    DB.settings.odoFixed = true;
    DB.settings.carOdo = ODO_REAL;
    saveDB();
    toast('اتظبط: ' + money(plan.first) + ' → ' + money(plan.last));
    render();
  } catch(e) {
    toast('حصل خطأ: ' + (e && e.message ? e.message : 'مش معروف'));
  }
}
function fixOdoSheet(){
  const plan = odoPlan();
  if (!plan.ok) return modal('ظبط السجل', `<div class="empty">${esc(plan.why)}</div>`, null, 'تمام');
  return modal('ظبط السجل على ' + money(ODO_REAL), `
      <div class="between" style="padding:6px 0"><span class="muted small">أول يوم يبدأ</span><b class="num">${money(plan.first)}</b></div>
      <div class="between" style="padding:6px 0"><span class="muted small">آخر يوم ينتهي</span><b class="num">${money(plan.last)}</b></div>
      <div class="between" style="padding:6px 0"><span class="muted small">إجمالي الكم</span><b class="num">${money(plan.km)}</b></div>
      <div class="between" style="padding:6px 0"><span class="muted small">عدد الأيام</span><b class="num">${plan.n}</b></div>`,
    () => { fixOdoNow(); }, 'ظبط');
}
/* الدفعات اللي داخلة في حساب شهر معين — نفس قاعدة maintPaidFor بالظبط */
function maintPaymentsInFor(from, to){
  const months = workMonths();
  const firstStart = months.length ? months[0].start : '';
  const out = [];
  (DB.maintenance || []).forEach(m => {
    let dt = String(m.date || '');
    if (firstStart && (!dt || dt < firstStart)) dt = firstStart;
    if (!dt) { if (from && firstStart && from !== firstStart) return; }
    else if (from && (dt < from || (to && dt > to))) {
      let inAny = false;
      for (let i = 0; i < months.length; i++) {
        const rr = monthRange(i);
        if (!rr || !rr.from) continue;
        const end = rr.to || todayISO();
        if (dt >= rr.from && dt <= end) { inAny = true; break; }
      }
      if (inAny || !firstStart || from !== firstStart) return;
    }
    const k = maintItemKey(m.item) || maintGrpKey(m.item);
    if (!k) return;   /* مش على بند → مش بتتحسب */
    if (String(m.note || '') === 'مرحّل') return;   /* فلوس معاه مش مدفوعة */
    out.push({ key: k, name: String(m.item || '').trim(), amount: Number(m.amount) || 0, date: dt });
  });
  return out;
}
function maintPaymentsIn(){ const per = periodGet(); return maintPaymentsInFor(per.from, per.to); }
function isOilsItem(k){
  const it = maintItems().filter(x => x.k === k)[0];
  return !!(it && it.grp === 'oils');
}
/* مدفوع البند في الشهر الحالي بس — كل البنود بنفس القاعدة */
function itemPaidMonth(k){
  return maintPaymentsIn().filter(p => p.key === k).reduce((a,p) => a + (Number(p.amount) || 0), 0);
}
function grpOfItem(it){ return (it && it.grp === 'oils') ? 'oils' : 'maint'; }
/* صفوف الملخص لشهر معين: كل بند مرة واحدة باسمه ومبلغه */
function maintRowsFor(from, to){
  const est = maintEstimateFor(from, to);
  const pays = maintPaymentsInFor(from, to);
  const payFor = k => pays.filter(p => p.key === k).reduce((a,p) => a + (Number(p.amount) || 0), 0);
  const rows = [];
  MAINT_GROUPS.forEach(g => {
    maintItems().filter(it => grpOfItem(it) === g.k).forEach(it => {
      const e = Number(est[it.k]) || 0;
      const pd = payFor(it.k);
      /* مبلغ البند = التقديري، ولو مفيش تقدير يبقى اللي اتدفع فعلاً
         (والمدفوع ده مش تقدير — مبيزوّدش التقديري) */
      rows.push({ name: itemName(it.k), val: e > 0 ? e : pd, grp: g.k });
    });
    const gp = payFor(g.k);
    if (gp > 0) rows.push({ name: g.name, val: gp, grp: g.k });
  });
  return { est, pays, payFor, rows, others: pays.filter(p => p.key === 'other') };
}
/* سلسلة الشهور: التقديري = تقدير الشهر + اللي اترحّل من اللي فات
   المتبقي = التقديري − المدفوع (بالسالب لو دفع أكتر)
   والمتبقي هو اللي بيترحّل للشهر اللي بعده */
function maintChain(){
  const ms = workMonths();
  const out = [];
  let carry = 0;
  for (let i = 0; i < ms.length; i++){
    const r = monthRange(i);
    const from = r.from || '';
    const to = r.to || todayISO();
    const d = maintRowsFor(from, to);
    /* تقدير الشهر = كم الشهر × حصص الكيلو (مش مجموع أسعار البنود) */
    const ownTotal = Number(d.est.total) || 0;
    const paidTotal = Number(maintPaidFor(from, to).total) || 0;
    const est = ownTotal + carry;
    const rem = est - paidTotal;
    out.push({ i, from, to, est:d.est, pays:d.pays, rows:d.rows, others:d.others,
               km:Number(d.est.km)||0, perKm:Number(d.est.perKm)||0,
               ownTotal, carry, estTotal:est, paidTotal, rem });
    carry = rem;
  }
  return out;
}
function maintMonthNow(){
  const ch = maintChain();
  if (!ch.length) return null;
  return ch[monthIdxNow()] || ch[ch.length - 1];
}
/* مرحّل كل بند لوحده: متبقي البند في الشهر اللي فات بيتنقل ليه في الشهر الجديد
   (المرحّل عمره ما بيتحسب مدفوع — بيفضل في المتبقي بس) */
function maintItemChain(){
  const ms = workMonths();
  const out = [];
  let prev = {};
  for (let i = 0; i < ms.length; i++){
    const r = monthRange(i);
    const from = r.from || '', to = r.to || todayISO();
    const est = maintEstimateFor(from, to);
    const paid = maintPaidFor(from, to);
    const map = {};
    maintItems().forEach(it => {
      const own = Math.round((Number(est[it.k]) || 0) * 100) / 100;
      const pd = Math.round((Number(paid[it.k]) || 0) * 100) / 100;
      const carry = Number(prev[it.k]) || 0;
      map[it.k] = { carry, own, paid: pd, rem: Math.round((carry + own - pd) * 100) / 100 };
    });
    out.push({ i, map });
    prev = {};
    Object.keys(map).forEach(k => { prev[k] = map[k].rem; });
  }
  return out;
}
/* مرحّل البند في الشهر الحالي */
function itemCarryNow(k){
  const ch = maintItemChain();
  if (!ch.length) return 0;
  const cur = ch[monthIdxNow()] || ch[ch.length - 1];
  return (cur.map[k] || {}).carry || 0;
}
const IC_EDIT = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
const IC_TRASH = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>';
function viewMaint(){
  const mc = maintMonthNow() || { est:{}, pays:[], rows:[], others:[], ownTotal:0, carry:0, estTotal:0, paidTotal:0, rem:0 };
  const est = mc.est || {}, due = maintDue(), items = maintItems(), pays = mc.pays || [];
  const pctOf = o => {
    if (o.kmLeft == null || !o.km) return 0;
    return Math.max(0, Math.min(100, Math.round((o.km - o.kmLeft) / o.km * 100)));
  };
  const payFor = k => (mc.pays || []).filter(x => x.key === k).reduce((a,x) => a + (Number(x.amount) || 0), 0);
  const perKmOf = it => {
    const k = it.k;
    if (k === 'oil') return Number(DB.settings.oil) || 0;
    if (k === 'gear') return Number(DB.settings.gear) || 0;
    if (k === 'brake') return Number(DB.settings.maint) || 0;
    const r = (DB.settings.maintRate || {})[k];
    return Number(r) || 0;
  };
  const kmNow = Number(mc.km) || 0;
  const carryMap = (function(){
    const ch = maintItemChain();
    if (!ch.length) return {};
    const cur = ch[monthIdxNow()] || ch[ch.length - 1];
    return cur.map || {};
  })();
  const maintAllow = kmNow * (Number(DB.settings.maint) || 0);
  const maintPaidAll = items.filter(x => grpOfItem(x) === 'maint').reduce((a,x) => a + payFor(x.k), 0);
  const maintLeft0 = maintAllow - maintPaidAll;
  const itemCard = it => {
    const o = due.out[it.k] || {};
    const cls = (o.kmLeft == null) ? 'none' : dueCls(o);
    const big = (o.kmLeft == null)
      ? '\u2014'
      : `<span class="mc-w">${o.kmLeft >= 0 ? 'متبقي' : 'متأخر'}</span> <span class="num mc-n">${money(Math.abs(o.kmLeft))}</span> <small>كم</small>`;
    const at = (o.kmLeft == null || !o.km) ? '' : `<div class="mc-at">التغيير عند ${money(o.km)} كم</div>`;
    const pk = perKmOf(it);
    const pd = payFor(it.k);
    const payDate = lastPayDate(it.k);
    const addDate = itemAddDate(it.k);
    const dateVal = payDate || addDate;
    const dateLbl = payDate ? 'آخر تغيير' : 'تاريخ الإضافة';
    const memo = itemMemo(it.k);
    const lab = itemLaborMonth(it.k);
    const carryIn = (carryMap[it.k] || {}).carry || 0;
    const carryRow = carryIn > 0
      ? `<div class="mm-r carry"><span>مرحّل من الشهر السابق</span><b class="num">+${money(carryIn)}</b></div>` : '';
    const remRow = rv => `<div class="mm-r"><span>المتبقي</span><b class="num ${rv < 0 ? 'neg' : ''}">${rv < 0 ? '\u2212' + money(-rv) : money(rv)}</b></div>`;
    let moneyBlock;
    if (pk > 0) {
      const parts = kmNow * pk;
      const rem = carryIn + parts + lab - pd;
      moneyBlock = `<div class="mc-money">
        <div class="mm-r"><span>${(lab > 0 || carryIn > 0) ? 'القطعة' : 'الفعلي'} (${money(kmNow)} كم × ${money(pk)})</span><b class="num">${money(parts)}</b></div>
        ${lab > 0 ? `<div class="mm-r"><span>مصناعية</span><b class="num">${money(lab)}</b></div>` : ''}
        ${carryRow}
        <div class="mm-r"><span>المدفوع</span><b class="num pd">${money(pd)}</b></div>
        ${remRow(rem)}
      </div>`;
    } else {
      const rem = carryIn + lab - pd;
      moneyBlock = `<div class="mc-money">
        ${lab > 0 ? `<div class="mm-r"><span>مصناعية</span><b class="num">${money(lab)}</b></div>` : ''}
        ${carryRow}
        <div class="mm-r"><span>المدفوع</span><b class="num pd">${money(pd)}</b></div>
        ${(carryIn > 0 || lab > 0) ? remRow(rem) : ''}
      </div>`;
    }
    moneyBlock = moneyBlock.replace(/<\/div>$/, `<div class="mm-r"><span>${dateLbl}</span><b class="num">${dateVal ? dmyy(dateVal) : '<span class="nodate">تاريخ غير مسجل</span>'}</b></div></div>`);
    if (memo) moneyBlock += `<div class="mc-memo"><span>ملاحظات</span>${esc(memo)}</div>`;
    return `<div class="mcard ${cls}">
        <div class="mc-head">
          <div class="mc-nm">${esc(itemName(it.k))}</div>
          <div class="mc-acts">
            <button class="iact" data-act="editMaintItem" data-k="${it.k}" aria-label="تعديل">${IC_EDIT}</button>
          </div>
        </div>
        ${o.kmLeft == null ? '' : `<div class="mc-line"><div class="mc-big">${big}</div>${at}</div>
        <div class="mc-bar"><i class="${cls}" style="width:${pctOf(o)}%"></i></div>`}
        ${moneyBlock}
      </div>`;
  };
  const groupBlock = g => {
    const kids = items.filter(i => grpOfItem(i) === g.k);
    /* قسم الصيانة بيظهر دايماً حتى لو مفيش بنود ولا كم — الزيوت بس اللي بتختفي لو مفيش بنود */
    if (!kids.length && g.k !== 'maint') return '';
    const kmv2 = Number(mc.km) || 0;
    if (g.k === 'maint') {
      const rate = Number(DB.settings.maint) || 0;
      const sum = kmv2 * rate;
      const labAll = kids.reduce((a,x) => a + itemLaborMonth(x.k), 0);
      const paidAll = kids.reduce((a,x) => a + payFor(x.k), 0);
      const left = sum + labAll - paidAll;
      const pct = sum > 0 ? Math.max(0, Math.min(100, Math.round(paidAll / sum * 100))) : (paidAll > 0 ? 100 : 0);
      const subs = kids.map(x => {
        const lpx = lastPayDate(x.k);
        const dv = lpx || itemAddDate(x.k);
        const dl = lpx ? 'آخر تغيير' : 'تاريخ الإضافة';
        const mmx = itemMemo(x.k);
        const ck = carryMap[x.k] || {};
        const ownK = Math.round(((Number(ck.own) || 0)) * 100) / 100;
        const carryK = Number(ck.carry) || 0;
        const remK = Math.round((carryK + ownK - (payFor(x.k) || 0)) * 100) / 100;
        return `<div class="sub-r">
          <div class="sub-top">
            <span class="sub-n">${esc(itemName(x.k))}</span>
            <button class="iact sm" data-act="editMaintItem" data-k="${x.k}" aria-label="تعديل">${IC_EDIT}</button>
          </div>
          ${itemLaborMonth(x.k) > 0 ? `<div class="sub-amt"><span class="sub-lbl">مصناعية</span><b class="num">${money(itemLaborMonth(x.k))}</b></div>` : ''}
          ${carryK > 0 ? `<div class="sub-amt carry"><span class="sub-lbl">مرحّل من الشهر السابق</span><b class="num">+${money(carryK)}</b></div>` : ''}
          <div class="sub-amt"><span class="sub-lbl">المدفوع</span><b class="num pd">${payFor(x.k) > 0 ? money(payFor(x.k)) : '0'}</b></div>
          ${(ownK > 0 || carryK > 0) ? `<div class="sub-amt"><span class="sub-lbl">المتبقي</span><b class="num ${remK < 0 ? 'neg' : ''}">${remK < 0 ? '\u2212' + money(-remK) : money(remK)}</b></div>` : ''}
          <div class="sub-amt"><span class="sub-lbl">${dl}</span><b class="num sub-date">${dv ? dmyy(dv) : '<span class="nodate">تاريخ غير مسجل</span>'}</b></div>${mmx ? `<div class="sub-memo"><span class="sub-lbl">ملاحظات</span>${esc(mmx)}</div>` : ''}</div>`;
      }).join('');
      return `<div class="mcard none">
          <div class="mc-head"><div class="mc-nm">${esc(g.name)}</div></div>
          <div class="mc-bar"><i style="width:${pct}%"></i></div>
          <div class="mc-money mc-money-top">
            <div class="mm-r"><span>الفعلي (${money(kmv2)} كم × ${money(rate)} = ${money(sum)})</span><b class="num">${money(sum)}</b></div>
            ${labAll > 0 ? `<div class="mm-r"><span>مصناعية البنود</span><b class="num">${money(labAll)}</b></div>` : ''}
            <div class="mm-r"><span>المدفوع</span><b class="num pd">${money(paidAll)}</b></div>
            <div class="mm-r"><span>المتبقي</span><b class="num${left < 0 ? ' neg' : ''}">${left < 0 ? '\u2212' + money(-left) : money(left)}</b></div>
            ${lastPayDate(g.k) ? `<div class="mm-r"><span>آخر دفعة</span><b class="num">${dmyy(lastPayDate(g.k))}</b></div>` : ''}
          </div>
          <div class="mc-subs">${subs}</div>
        </div>`;
    }
    return `<div class="glab"><span>${esc(g.name)}</span></div>` + kids.map(itemCard).join('');
  };
  /* البنود بقت بالكيلومتر تحت — الملخص فيه الأرقام الكبيرة بس */
  const carry = Number(mc.carry) || 0;
  const allEst = Number(mc.estTotal) || 0;
  const allPaid = Number(mc.paidTotal) || 0;
  const allRem = Number(mc.rem) || 0;
  const neg = allRem < 0;
  const remTxt = neg ? ('\u2212' + money(Math.abs(allRem))) : money(allRem);
  const carryRow = carry
    ? `<div class="eq-row carry"><span>منه مرحّل من الشهر اللي فات</span><b class="num">${carry > 0 ? '+' : '\u2212'}${money(Math.abs(carry))}</b></div>`
    : '';
  const barPct = allEst > 0 ? Math.min(100, Math.round(allPaid / allEst * 100)) : (allPaid > 0 ? 100 : 0);
  const carryStrip = (Number(mc.carry) || 0)
    ? `<div class="carry-strip"><span>مرحّل من الشهر اللي فات</span><b class="num">${(Number(mc.carry) > 0 ? '+' : '\u2212') + money(Math.abs(Number(mc.carry)))}</b></div>`
    : '';
  viewEl.innerHTML = `
    <div class="madd"><button class="gadd top" data-act="addMaintItem" type="button" aria-label="بند جديد">+</button></div>
    ${carryStrip}
    <div class="mcards">${MAINT_GROUPS.map(groupBlock).join('')}</div>
`;
}

/* ================= النتيجة ================= */
function viewResult(){
  const per = periodGet();
  const r = reportRange(per.from, per.to), t = r.t;
  viewEl.innerHTML = `
    <div class="big-card">
      <div class="k">صافي ربح أوبر</div>
      <div class="v"><span class="num">${money(t.profit)}</span> <span style="font-size:16px;opacity:.8">ج.م</span></div>
      <div style="display:flex;gap:16px;margin-top:8px;font-size:13.5px;opacity:.9">
        <span>${t.days} يوم عمل</span><span>${money(t.km)} كم</span><span>${money(t.perKm)} ج.م/كم</span>
      </div>
    </div>
    <div class="big-card red">
      <div class="k">إجمالي المصاريف</div>
      <div class="v"><span class="num">${money(r.expenses)}</span> <span style="font-size:16px;opacity:.8">ج.م</span></div>
      <div style="display:flex;gap:16px;margin-top:8px;font-size:13.5px;opacity:.9">
        <button class="mini-chip" data-act="openExpSeg" data-seg="fixed">ثابتة ${money(r.fixed)} ‹</button><button class="mini-chip" data-act="openExpSeg" data-seg="var">متغيرة ${money(r.variable)} ‹</button>
      </div>
      <div class="tiny" style="margin-top:8px;opacity:.85">${r.months ? `الثابت ${r.months} مرة · يوم 1` : 'الثابت مش داخل الفترة'}${r.undated ? ` · ${r.undated} بند بدون تاريخ` : ''}</div>
    </div>
    <div class="card" style="background:${r.diff>=0?'#F3FBF6':'#FFF6F5'};border-color:${r.diff>=0?'#CFE9DA':'#F6D2CE'}">
      <div class="between">
        <div>
          <div class="muted small" style="font-weight:700">الفرق (الربح − المصاريف)</div>
          <div class="big-money" style="color:${r.diff>=0?'var(--paid)':'var(--red)'}"><span class="num">${money(r.diff)}</span> <span class="egp">ج.م</span></div>
        </div>
        <div class="stack" style="align-items:flex-end">
          <span class="muted tiny">ربح أوبر</span><b class="num" style="color:var(--paid)">${money(t.profit)}</b>
          <span class="muted tiny">المصاريف</span><b class="num" style="color:var(--red)">${money(r.expenses)}</b>
        </div>
      </div>
    </div>
    <div class="stats">
      ${statCard('إجمالي أوبر', money(t.uber))}
      ${statCard('إجمالي التكلفة', money(t.cost), 'red')}
      ${statCard('متوسط الربح/يوم', money(t.avgProfit), 'green')}
      ${statCard('متوسط الكيلومترات/يوم', money(t.avgKm), '', 'كم')}
    </div>
    <div class="card" style="margin-top:12px">
      <div class="between" style="margin-bottom:8px">
        <div style="font-weight:700">معدلات التكلفة للكيلو</div>
        <a class="tag" href="#/rates">تعديل</a>
      </div>
      <div class="calc">
        <div class="row"><span class="k">بنزين وغاز</span><span class="v num">${DB.settings.fuel}</span></div>
        <div class="row"><span class="k">صيانة</span><span class="v num">${DB.settings.maint}</span></div>
        <div class="row"><span class="k">زيت فتيس</span><span class="v num">${DB.settings.gear}</span></div>
        <div class="row"><span class="k">زيت موتور</span><span class="v num">${DB.settings.oil}</span></div>
      </div>
    </div>
    <div class="card">
      <div class="between" style="margin-bottom:6px">
        <div style="font-weight:700">الديون</div>
        <a class="tag" href="#/debts">التفاصيل</a>
      </div>
      <div class="between"><span class="muted">إجمالي المتبقي</span><b class="num" style="color:var(--red)">${money(debtsTotal())} ج.م</b></div>
    </div>`;
}

/* ================= المعدلات ================= */
function viewRates(){
  viewEl.innerHTML = `
    <a class="back" href="#/result">‹ رجوع للنتيجة</a>
    <div class="card">
      <div style="font-weight:700;margin-bottom:4px">معدلات التكلفة للكيلو (جنيه/كم)</div>
      <div class="rate-row"><span>بنزين وغاز</span><input type="text" inputmode="decimal" value="${DB.settings.fuel}" data-r="fuel"></div>
      <div class="rate-row"><span>صيانة</span><input type="text" inputmode="decimal" value="${DB.settings.maint}" data-r="maint"></div>
      <div class="rate-row"><span>زيت فتيس</span><input type="text" inputmode="decimal" value="${DB.settings.gear}" data-r="gear"></div>
      <div class="rate-row"><span>زيت موتور</span><input type="text" inputmode="decimal" value="${DB.settings.oil}" data-r="oil"></div>
    </div>
    <div class="card">
      <div style="font-weight:700;margin-bottom:6px">سعر البنزين القديم</div>
      <div class="rate-row"><span>قبل تاريخ</span><input type="date" value="${DB.settings.oldFuelUntil}" data-r="oldFuelUntil" style="width:150px"></div>
      <div class="rate-row"><span>السعر القديم (جنيه/كم)</span><input type="text" inputmode="decimal" value="${DB.settings.oldFuel}" data-r="oldFuel"></div>
    </div>
    <div class="card">
      <div class="between">
        <div>
          <div style="font-weight:700">صوت الحفظ</div>
          <div class="muted tiny" style="margin-top:2px">نغمة قصيرة أول ما تحفظ اليوم — وبتسكت لو التليفون على صامت</div>
        </div>
        <button class="switch ${soundOn() ? 'on' : ''}" data-act="toggleSound" aria-pressed="${soundOn()}"><i></i></button>
      </div>
    </div>
    <button class="btn" data-act="saveRates">حفظ المعدلات</button>`;
}

/* ================= الديون ================= */
function viewDebts(){
  viewEl.innerHTML = `
    <a class="back" href="#/result">‹ رجوع للنتيجة</a>
    <div class="card" style="background:#FFF6F5;border-color:#F6D2CE">
      <div class="muted small" style="font-weight:700">إجمالي المتبقي</div>
      <div class="big-money" style="color:var(--red)"><span class="num">${money(debtsTotal())}</span> <span class="egp">ج.م</span></div>
    </div>
    <div class="card">
      ${DB.debts.map(x => `
        <div class="item" data-act="editDebt" data-id="${x.id}">
          <div class="avatar red">${esc((x.name||'?').slice(0,1))}</div>
          <div class="stack" style="flex:1"><div class="t">${esc(x.name)}</div>
            <div class="s">${x.due ? 'موعد السداد: ' + esc(x.due) : 'بدون موعد'}</div></div>
          <b class="num">${money(x.amount)}</b>
          <button class="iact" data-act="editDebt" data-id="${x.id}" aria-label="تعديل">${IC_EDIT}</button>
          <button class="del" data-act="delDebt" data-id="${x.id}">✕</button>
        </div>`).join('')}
      ${DB.debts.length ? '' : '<div class="empty">مفيش ديون</div>'}
    </div>
    <button class="btn" data-act="addDebt">+ دين جديد</button>`;
}

/* ================= أحداث ================= */
/* خانة «شهر شغلي بدأ يوم»: أي تغيير بيتطبق على طول */
document.addEventListener('change', e => {
  const el = e.target;
  if (!el || !el.hasAttribute || !el.hasAttribute('data-monthstart')) return;
  const val = String(el.value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return;
  applyMonthStart(val);
});
document.addEventListener('input', e => {
  const k = e.target.dataset.k;
  if (!k || !S.draft) return;
  S.draft[k] = e.target.value;
  if (k === 'start') { S.draft._startTouched = true; refreshToday(); return; }
  if (k === 'date') {
    /* تاريخ ليه سجل محفوظ بيفتح للتعديل على طول */
    const rec = DB.days.find(x => x.date === S.draft.date);
    if (rec) {
      S.draft = { date:rec.date, start:rec.start, end:rec.end, uber:rec.uber, gasPaid:rec.gasPaid, _startTouched:true };
      render();
      return;
    }
    /* يوم لسه مفيش له سجل: بنفضّى الحقول، وبداية اليوم = نهاية اليوم اللي قبله */
    S.draft = { date:S.draft.date, start:'', end:'', uber:'', gasPaid:'', _startTouched:false, _startAuto:false };
    const auto = lastEndKm(S.draft.date);
    if (auto !== '') { S.draft.start = auto; S.draft._startAuto = true; }
    render();
    return;
  }
  refreshToday();
});

document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'closeModal') return closeModal();
  if (act === 'modalSave') {
    const w = document.getElementById('modalWrap');
    const keep = w && w._onSave ? w._onSave(modalValues(w)) : undefined;
    if (keep !== false) closeModal();
    return;
  }
  if (act === 'saveDay') {
    if (!S.draft.date) return toast('اختار التاريخ');
    if (!dayIsValid(S.draft)) return toast('كمّل بداية ونهاية اليوم');
    const savedDate = S.draft.date, savedEnd = numv(S.draft.end);
    const okSave = autosaveDay();
    if (okSave === false) return toast('مش قادر يحفظ — اعمل نسخة احتياطية');
    playSaveSound();
    refreshExp();
    /* لسه النهاردة: البيانات تفضل قدامه على نفس التاريخ وتتعدل، مفيش نقل للسجل */
    if (savedDate >= todayISO()) {
      S.draft = { date: savedDate, start: numv(S.draft.start), end: savedEnd,
                  uber: numv(S.draft.uber)||0, gasPaid: numv(S.draft.gasPaid)||0, _startTouched:true };
      const keepYSame = window.scrollY || 0;
      render();
      window.scrollTo(0, keepYSame);
      return toast('اتحفظ ✓ · لسه معاك لحد آخر اليوم');
    }
    const nd = addDays(savedDate, 1);
    const taken = DB.days.some(d => d.date === nd);
    S.draft = taken ? blankDay() : { date: nd, start: savedEnd, end:'', uber:'', gasPaid:'', _startAuto:true };
    const keepY = window.scrollY || 0;
    render();
    window.scrollTo(0, keepY);
    return toast('اتحفظ ✓');
  }
  if (act === 'dlMonthly') { downloadMonthly(el.dataset.i); return; }
  if (act === 'fixOdo') { fixOdoSheet(); return; }
  if (act === 'odoAlign') return odoAlignSheet();
  if (act === 'openExp') return openExp();
  if (act === 'openExpSeg') { S.seg = el.dataset.seg; return openExp(); }
  if (act === 'closeExp') return closeExp();
  if (act === 'openLog') return openLog();
  if (act === 'closeLog') return closeLog();
  if (act === 'seg') {
    const k = el.dataset.s;
    S.seg = (S.seg === k) ? null : k;
    if (/^#\/expenses\/.+/.test(location.hash)) history.replaceState(null, '', '#/expenses');
    return render();
  }
  if (act === 'toggleFixed') {
    const f = DB.fixed.find(x => x.id === el.dataset.id) || DB.fixed[Number(el.dataset.i)];
    if (f) { f.paid = !f.paid; saveDB(); toast(f.paid ? 'مدفوع ✓' : 'اتشال'); render(); }
    return;
  }
  if (act === 'addDebt') return modal('دين جديد', `
      <div class="field"><label>الاسم</label><input class="input" data-mk="name"></div>
      <div class="field"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount"></div>
      <div class="field" style="margin-bottom:0"><label>موعد السداد</label><input class="input" data-mk="due"></div>`,
      v => { if (!v.name) { toast('اكتب الاسم'); return false; }
        DB.debts.push({ id:uid('t'), name:v.name, amount:Number(v.amount)||0, due:v.due });
        saveDB(); toast('تمت الإضافة ✓'); render(); });
  if (act === 'editFixed') {
    const f = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f) return;
    return modal('تعديل بند', `
      <div class="field"><label>البند</label><input class="input" data-mk="name" value="${esc(f.name)}"></div>
      <div class="field" style="margin-bottom:0"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount" value="${esc(f.amount)}"></div>`,
      v => { if (!v.name) { toast('اكتب اسم البند'); return false; }
        f.name = v.name; f.amount = Number(v.amount)||0; saveDB(); toast('تم التعديل ✓'); render(); });
  }
  if (act === 'editVar') {
    const v0 = DB.variable.find(x => x.id === el.dataset.id);
    if (!v0) return;
    const subs = Array.isArray(v0.items) ? v0.items.length : 0;
    return modal('تعديل مصروف', `
      <div class="field"><label>البيان</label><input class="input" data-mk="name" value="${esc(v0.name)}"></div>
      <div class="grid2"><div class="field"><label>${subs ? 'مبلغ البند' : 'المبلغ'}</label><input class="input" type="text" inputmode="decimal" data-mk="amount" value="${esc(v0.amount)}"></div>
      <div class="field"><label>التاريخ</label><input class="input" type="date" data-mk="date" value="${esc(v0.date||'')}"></div></div>`,
      v => { if (!v.name) { toast('اكتب البيان'); return false; }
        v0.name = v.name;
        v0.amount = Number(v.amount)||0;
        v0.date = v.date || v0.date;
        saveDB(); toast('تم التعديل ✓'); render(); });
  }
  if (act === 'toggleVar') {
    const id = el.dataset.id;
    const i = S.openVar.indexOf(id);
    if (i >= 0) S.openVar.splice(i, 1); else S.openVar.push(id);
    return render();
  }
  if (act === 'addSub') {
    const v0 = DB.variable.find(x => x.id === el.dataset.id);
    if (!v0) return;
    return modal('بند جديد', `
      <div class="field"><label>البند</label><input class="input" data-mk="name"></div>
      <div class="field" style="margin-bottom:0"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount"></div>`,
      v => { if (!v.name) { toast('اكتب البند'); return false; }
        if (!Array.isArray(v0.items)) v0.items = [];
        v0.items.push({ id:uid('s'), name:v.name, amount:Number(v.amount)||0 });
        saveDB(); toast('تمت الإضافة ✓'); render(); });
  }
  if (act === 'editSub') {
    const v0 = DB.variable.find(x => x.id === el.dataset.id);
    const s0 = v0 && (v0.items || []).find(x => x.id === el.dataset.sid);
    if (!s0) return;
    return modal('تعديل بند', `
      <div class="field"><label>البند</label><input class="input" data-mk="name" value="${esc(s0.name)}"></div>
      <div class="field" style="margin-bottom:0"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount" value="${esc(s0.amount)}"></div>`,
      v => { if (!v.name) { toast('اكتب البند'); return false; }
        s0.name = v.name; s0.amount = Number(v.amount)||0;
        saveDB(); toast('تم التعديل ✓'); render(); });
  }
  if (act === 'delSub') return confirmSheet('احذف البند؟', () => {
    const v0 = DB.variable.find(x => x.id === el.dataset.id);
    if (!v0) return;
    v0.items = (v0.items || []).filter(x => x.id !== el.dataset.sid);
    saveDB(); toast('تم الحذف'); render(); });
  if (act === 'editDebt') {
    const t = DB.debts.find(x => x.id === el.dataset.id);
    if (!t) return;
    return modal('تعديل دين', `
      <div class="field"><label>الاسم</label><input class="input" data-mk="name" value="${esc(t.name)}"></div>
      <div class="field"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount" value="${esc(t.amount)}"></div>
      <div class="field" style="margin-bottom:0"><label>موعد السداد</label><input class="input" data-mk="due" value="${esc(t.due||'')}"></div>`,
      v => { if (!v.name) { toast('اكتب الاسم'); return false; }
        t.name = v.name; t.amount = Number(v.amount)||0; t.due = v.due;
        saveDB(); toast('تم التعديل ✓'); render(); });
  }
  if (act === 'delFixed') return confirmSheet('احذف البند؟', () => {
    DB.fixed = DB.fixed.filter(x => x.id !== el.dataset.id); saveDB(); toast('تم الحذف'); render(); });
  if (act === 'delVar') return confirmSheet('احذف المصروف؟', () => {
    DB.variable = DB.variable.filter(x => x.id !== el.dataset.id); saveDB(); toast('تم الحذف'); render(); });
  if (act === 'delDebt') return confirmSheet('احذف الدين؟', () => {
    DB.debts = DB.debts.filter(x => x.id !== el.dataset.id); saveDB(); toast('تم الحذف'); render(); });
  if (act === 'delDay') return confirmSheet('احذف اليوم؟', () => {
    const date = el.dataset.date;
    const gone = DB.days.find(x => x.date === date);
    DB.days = DB.days.filter(x => x.date !== date);
    /* عدّاد العربية ما يفضلش واقف على اليوم الممسوح */
    const last = DB.days.slice().sort((a,b) => String(a.date).localeCompare(String(b.date))).pop();
    const lastEnd = last ? (Number(last.end) || 0) : 0;
    const carOdoNow = Number(DB.settings.carOdo) || 0;
    if (gone && Number(gone.end) > 0 && carOdoNow > 0 && carOdoNow >= Number(gone.end)) DB.settings.carOdo = lastEnd;
    const savedOk = saveDB();
    /* الكارت يرجع فاضي بالكامل: التاريخ فاضي وهو يختاره، وأول ما يختار تتحط بداية اليوم من آخر يوم قبله */
    if (S.draft) S.draft = { date: '', start: '', end: '', uber: '', gasPaid: '', _startTouched: false, _startAuto: false };
    let stored = null;
    try { stored = (JSON.parse(localStorage.getItem(KEY) || '{}').days || []).length; } catch(e){}
    if (savedOk === false || (stored != null && stored !== DB.days.length)) {
      toast('مش قادر يحفط المسح—الذاكرة مليانة');
    } else {
      toast('تم الحذف');
    }
    refreshLog();
    render();
  });
  if (act === 'editDay') {
    const d = DB.days.find(x => x.date === el.dataset.date);
    if (!d) return;
    S.draft = { date:d.date, start:d.start, end:d.end, uber:d.uber, gasPaid:d.gasPaid, _startTouched:true };
    closeLog();
    if (location.hash === '#/today') render(); else go('#/today');
    return;
  }
  if (act === 'addFixed') return modal('بند ثابت جديد', `
      <div class="field"><label>البند</label><input class="input" data-mk="name"></div>
      <div class="field" style="margin-bottom:0"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount"></div>`,
      v => { if (!v.name) { toast('اكتب اسم البند'); return false; }
        DB.fixed.push({ id:uid('f'), name:v.name, amount:Number(v.amount)||0, paid:false });
        saveDB(); toast('تمت الإضافة ✓'); render(); });
  if (act === 'addVar') return modal('مصروف متغير', `
      <div class="field"><label>البيان</label><input class="input" data-mk="name"></div>
      <div class="grid2"><div class="field"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount"></div>
      <div class="field"><label>التاريخ</label><input class="input" type="date" data-mk="date" value="${todayISO()}"></div></div>`,
      v => { if (!v.name) { toast('اكتب البيان'); return false; }
        DB.variable.push({ id:uid('v'), date:v.date || todayISO(), name:v.name, amount:Number(v.amount)||0 });
        saveDB(); toast('تمت الإضافة ✓'); render(); });
  if (act === 'odoSet') return odoSheet();
  if (act === 'maintEvery') return maintEverySheet();
  if (act === 'editMaintItem') return editMaintItemSheet(el.dataset.k);
  if (act === 'delMaintItem') {
    const k = el.dataset.k, nm = itemName(k);
    const gone = (DB.maintenance || []).filter(m => {
      const it = String(m.item || '').trim();
      return !!((nm && it === nm) || (it && maintItemKey(it) === k));
    });
    const sum = gone.reduce((a,m) => a + (Number(m.amount) || 0), 0);
    return confirmSheet('احذف ' + nm + '؟' + (sum ? ' — دفعاته (' + money(sum) + ') هتفضل محسوبة كدفعات غير مصنفة' : ''), () => {
      const cu = maintCustom().filter(x => x.k === k)[0];
      if (cu) DB.settings.maintItems = (DB.settings.maintItems || []).filter(x => x.k !== k);
      else {
        if (!Array.isArray(DB.settings.maintHidden)) DB.settings.maintHidden = [];
        if (DB.settings.maintHidden.indexOf(k) < 0) DB.settings.maintHidden.push(k);
      }
      ['maintEvery','maintLast','maintNames','maintGrp','maintRate'].forEach(f => {
        if (DB.settings[f]) delete DB.settings[f][k];
      });
      saveDB(); toast('اتشال ' + nm); render();
    });
  }
  if (act === 'addMaintItem') return addMaintItemSheet(el.dataset.grp);
  if (act === 'openMonths') return openMonthsSheet();
  if (act === 'goBackup') return go('#/backup');
  if (act === 'snoozeRemind') {
    /* «بعدين» = يختفي لليوم ده بس، ويرجع بكرة */
    try { localStorage.setItem('masarifi.remindSnooze', todayISO()); } catch(e){}
    render(); return;
  }
  if (act === 'exportClosed') {
    const rng = { from: el.dataset.from, to: el.dataset.to };
    closeModal();
    return exportExcelNow(false, 'month', rng);
  }
  if (act === 'pickMonth') {
    DB.settings.monthIdx = Number(el.dataset.i) || 0;
    saveDB(); closeModal(); toast('الشهر: ' + periodLabel()); render(); return;
  }
  if (act === 'newMonth') {
    const inp = document.querySelector('#modalWrap [data-monthstart]');
    const start = (inp && inp.value) ? String(inp.value).trim() : todayISO();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) { toast('اختار التاريخ'); return; }
    closeModal();
    applyMonthStart(start);
    return;
  }
  if (act === 'logPrev' || act === 'logNext') {
    const step = act === 'logNext' ? 1 : -1;
    let m = S.logM + step, y = S.logY;
    if (m < 0) { m = 11; y -= 1; } else if (m > 11) { m = 0; y += 1; }
    S.logM = m; S.logY = y;
    return refreshLog();
  }
  if (act === 'logPick') {
    const d = DB.days.find(x => x.date === el.dataset.date);
    if (!d) return;
    S.draft = { date:d.date, start:d.start, end:d.end, uber:d.uber, gasPaid:d.gasPaid, _startTouched:true };
    closeLog();
    if (location.hash === '#/today') render(); else go('#/today');
    return;
  }
  if (act === 'openPeriod') { S.perSide = 'from'; S.calY = null; S.perPick = null; return openPeriodSheet(); }
  if (act === 'closePeriod') { S.calY = null; return closePeriodSheet(); }
  if (act === 'perSide') {
    S.perSide = el.dataset.w;
    const per = periodGet();
    calTo(S.perSide === 'from' ? per.from : per.to);
    return openPeriodSheet();
  }
  if (act === 'calPrev' || act === 'calNext') {
    const step = act === 'calNext' ? 1 : -1;
    let m = S.calM + step, y = S.calY;
    if (m < 0) { m = 11; y -= 1; } else if (m > 11) { m = 0; y += 1; }
    S.calM = m; S.calY = y;
    return openPeriodSheet();
  }
  if (act === 'calPick') {
    const w = S.perSide || 'from', date = el.dataset.date;
    if (!S.perPick) { const p = DB.settings.period; S.perPick = { from:(p && p.from) || '', to:(p && p.to) || '' }; }
    S.perPick[w] = date;
    if (S.perPick.from && S.perPick.to) {
      let from = S.perPick.from, to = S.perPick.to;
      if (from > to) { const t = from; from = to; to = t; }
      DB.settings.period = { from: from, to: to };
      S.perPick = null;
      saveDB(); S.calY = null; closePeriodSheet(); toast('اتحفظ ✓'); render(); return;
    }
    /* لسه ماختارش الطرف التاني: التطبيق فاضل مفتوح ومفيش تضييق */
    S.perSide = (w === 'from') ? 'to' : 'from';
    S.calY = null;
    return openPeriodSheet();
  }
  if (act === 'periodAll') {
    DB.settings.period = null; S.perSide = null; S.perPick = null; saveDB(); closePeriodSheet(); toast('الفترة مفتوحة ✓'); render(); return;
  }
  if (act === 'setPeriod') {
    const w = S.perSide || 'from', date = el.dataset.date;
    const per = periodGet();
    let from = per.from, to = per.to;
    if (w === 'from') { from = date; if (to && from > to) to = from; }
    else { to = date; if (from && to < from) from = to; }
    DB.settings.period = { from, to };
    saveDB(); closePeriodSheet(); toast('اتحفظ ✓'); render(); return;
  }
  if (act === 'expDate') return openExpDate(el.dataset.kind, el.dataset.id);
  if (act === 'closeExpDate') return closeExpDate();
  if (act === 'toggleSound') {
    DB.settings.sound = !soundOn();
    saveDB();
    if (DB.settings.sound) playSaveSound();
    render();
    return;
  }
  if (act === 'saveRates') {
    document.querySelectorAll('[data-r]').forEach(inp => {
      const k = inp.dataset.r;
      DB.settings[k] = k === 'oldFuelUntil' ? inp.value : (Number(inp.value) || 0);
    });
    saveDB(); toast('تم حفظ المعدلات ✓'); go('#/result'); return;
  }
});

const drawer = document.getElementById('drawer');
document.getElementById('menuBtn').addEventListener('click', () => {
  drawer.hidden = !drawer.hidden;
  if (!drawer.hidden && typeof paintStoreMeter === 'function') paintStoreMeter();
});
drawer.addEventListener('click', e => { if (e.target.closest('a') || e.target.closest('[data-close-drawer]')) drawer.hidden = true; });

function storageUsedKB(){
  let n = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      n += (k || '').length + (localStorage.getItem(k) || '').length;
    }
  } catch(e){}
  return Math.round(n * 2 / 1024);
}
function paintStoreMeter(){
  const el = document.getElementById('storeMeter');
  if (!el) return;
  const kb = storageUsedKB(), pct = Math.round(kb / (5 * 1024) * 100);
  el.textContent = '\u0627\u0644\u062a\u062eزين ' + pct + '%';
  el.className = 'drawer-store' + (pct >= 90 ? ' bad' : (pct >= 75 ? ' warn' : ''));
  if (pct >= 90) el.textContent = '\u0627لتخزين ' + pct + '% \u2014 \u0627عم\u0644 \u0646\u0633\u062e\u0629 \u0627\u062d\u062a\u064a\u0627\u0637\u064a\u0629';
}
function boot(){
  loadDB();
  try { if (typeof pruneMonthlyBlobs === 'function') pruneMonthlyBlobs(); } catch(e){}
  setTimeout(paintStoreMeter, 300);
  let odoAdjusted = false;
  try { odoAdjusted = repairBadOdo(); } catch(e){}
  if (odoAdjusted) setTimeout(() => toast('السجل اتظبط على ' + money(ODO_REAL) + ' كم'), 800);
  try {
    const fixedUp = typeof migrateVarItems === 'function' && migrateVarItems();
    if (fixedUp) {
      saveDB({ noSnap: true });
      const when = fixedUp[0].at ? new Date(fixedUp[0].at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '';
      setTimeout(() => toast('رجّعت مبلغ «' + fixedUp[0].name + '»: ' + money(fixedUp[0].amount) + (when ? ' من نسخة ' + when : '')), 900);
    }
  } catch(e){}
  /* تسجيل الservice worker بقى في index.html عشان يبدأ فورًا */
  window.addEventListener('hashchange', render);
  render();
  new MutationObserver(syncSheetLock).observe(document.getElementById('app'), { childList: true });
  new MutationObserver(syncSheetLock).observe(drawer, { attributes: true, attributeFilter: ['hidden'] });
  syncSheetLock();
  const q = new URLSearchParams(location.search);
  if (q.get('demo') === 'menu') drawer.hidden = false;
  /* مفيش نسخ تلقائية: التنزيل بإيده، والتطبيق بس بيفكّره */
  try { localStorage.removeItem('masarifi.daily.v1'); } catch(e){}
}
if (document.readyState === 'complete') boot(); else window.addEventListener('load', boot);
