/* مصاريفي وأوبر — الشاشات */
const viewEl = document.getElementById('view');
const S = { draft:null, seg:null, editingDay:null, openVar:[], perSide:null, calY:null, calM:null, logY:null, logM:null, logFrom:'', logTo:'', datePanel:false };

const TITLES = { today:'أوبر', log:'أوبر', expenses:'المصاريف', maint:'الصيانة والزيوت',
                 result:'النتيجة', rates:'معدلات التكلفة', debts:'الديون', backup:'نسخ احتياطي',
                 contacts:'الصنايعية وقطع الغيار', fuel:'البنزين والغاز' };

function go(h){
  if (location.hash === h) { render(); return; }
  /* كل شاشة بتاخد خطوة حقيقية في الهيستوري — فالرجوع بيرجّعك للشاشة اللي جيت منها.
     الرئيسية بتحل مكان الشاشة اللي جيت منها، فالرجوع من الرئيسية بيخرج من الأبلكيشن. */
  try {
    if (h === '#/result') { history.replaceState(null, '', h); render(); return; }
    history.pushState(null, '', h); render();
  }
  catch(e){ location.hash = h; }
}
/* اللينكات الداخلية بتتنقل بنفس الطريقة */
document.addEventListener('click', function(e){
  const a = e.target && e.target.closest ? e.target.closest('a[href^="#/"]') : null;
  if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault();
  go(a.getAttribute('href'));
}, true);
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

/* ===== زرار الرجوع: خطوة واحدة لكل شاشة، مش لكل حالة داخلية =====
   شيت مفتوح ← يتقفل · القايمة الجانبية ← تتقفل · جوه الثابتة/المتغيرة ← يرجع لصفحة المصاريف ·
   في أي تبويب تاني ← يرجع لليوم · في اليوم ← يخرج من التطبيق.
   عشان كده التنقل بين التبويبات بيستبدل نفس خطوة الهيستوري بدل ما يزوّد،
   وفيه خطوة واحدة محجوزة (guard) طول ما إحنا فوق اليوم. */
let BACK_ARMED = false;
let SELF_POP = 0;   /* الرجوع اللي إحنا عاملينه بنفسنا — مش لازم يقفل حاجة تانية */
function routeNow(){
  const h = (location.hash || '#/result').replace(/^#\//, '');
  return h.split('/')[0] || 'today';
}
function atRoot(){
  if (!drawer.hidden) return false;
  if (document.querySelector('#app .drawer-wrap:not(#drawer)')) return false;
  if (S.seg && routeNow() === 'expenses') return false;
  return routeNow() === 'result';
}
/* مفيش خطوة محجوزة في الهيستوري للشيتات. ضغطة الرجوع وهي فيه شيت بتقفل الشيتات كلها،
   وبعدها بنرجّع نفس الشاشة للهيستوري (absorbBack) عشان الضغطة ما تاكلش شاشة كاملة. */
/* مفيش أي خطوة زيادة في الهيستوري للشيتات — كل خطوة زيادة كانت بتخلي الرجوع يمشي شاشة شاشة.
   الشيت المفتوح بيتسجل عليه الشاشة اللي اتفتح منها (SHEET_SCREEN)، وأول رجوع بيقفل الشيتات
   كلها ويرجّع نفس الشاشة للهيستوري، فالضغطة ما بتاكلش شاشة والشاشات ما بتتكررش. */
let SHEET_SCREEN = '';
function armBack(){ BACK_ARMED = true; SHEET_SCREEN = location.hash || homeRoute(); }
function dropBackArm(){ BACK_ARMED = false; SHEET_SCREEN = ''; }
function absorbBack(){
  try { history.pushState(null, '', SHEET_SCREEN || location.hash || homeRoute()); } catch(e){}
  SHEET_SCREEN = '';
}
function syncBackGuard(){
  /* خطوة الهيستوري المحجوزة بقت للشيتات والدرج بس — الشاشات بقت بخطوات حقيقية */
  if (!document.querySelector('#app .drawer-wrap:not(#drawer)') && drawer.hidden) BACK_ARMED = false;
}
function sheetHistoryPush(){ armBack(); }
function sheetHistoryPop(){ dropBackArm(); }
/* الشيت اللي فوق بيرجّع الشيت اللي تحته لما تدوس رجوع أو ✕ — بدل ما ينطّ على شاشة المصاريف */
function setBackTo(fn){
  const w = document.getElementById('modalWrap');
  if (w && typeof fn === 'function') w._backTo = fn;
  return w;
}
function backToParent(){
  const m = document.getElementById('modalWrap');
  if (!m || typeof m._backTo !== 'function') return false;
  const fn = m._backTo;
  m.remove();
  if (typeof syncSheetLock === 'function') syncSheetLock();
  try { fn(); } catch(e){}
  return true;
}
/* كل الشيتات المفتوحة بتتقفل مرة واحدة — مش شيت ورا شيت */
function closeAllSheets(){
  const all = document.querySelectorAll('#app .drawer-wrap:not(#drawer)');
  if (!all.length) return false;
  expScrollSave();
  all.forEach(n => n.remove());
  if (typeof syncSheetLock === 'function') syncSheetLock();
  if (typeof syncBackGuard === 'function') syncBackGuard();
  return true;
}
function closeModal(fromBack, restore){
  const m = document.getElementById('modalWrap');
  if (!m) { if (!fromBack) dropBackArm(); return; }
  /* «إلغاء» على تأكيد حذف بيرجّع الشيت اللي تحته. أي شيت تاني: يتقفل هو وكل اللي فوقه */
  /* ✕ أو «إلغاء» في شيت فرعي بيرجّع اللي تحته (بنود المشتريات) */
  if (!restore && !m._confirm && backToParent()) return;
  const snap = restore ? (m._snap && m._snap.parent) : null;
  if (m._confirm && snap && !fromBack) {
    closeAllSheets();
    confirmSheet(snap.title, snap.confirmYes);
    const nw = document.getElementById('modalWrap');
    if (nw) nw._snap = snap;
    return;
  }
  closeAllSheets();
  if (!fromBack) dropBackArm();
  /* شاشة الثابتة اللي تحتها بترجع تفتح لوحدها بعد قفل شيت البند */
  if (!fromBack && S.expWasOpen && S.seg) setTimeout(() => { try { reopenExpSheet(); } catch(e){} }, 40);
}
/* استبدال شاشة بشاشة: بنشيل القديمة من غير history.back() عشان الـpopstate ميقفلش الجديدة */
function dropModalDom(){
  const m = document.getElementById('modalWrap');
  const had = !!m;
  if (m) m.remove();
  return had;
}
function closeTopSheet(){
  const all = document.querySelectorAll('#app .drawer-wrap:not(#drawer)');
  if (!all.length) return false;
  const last = all[all.length - 1];
  const id = last.id || '';
  if (id === 'modalWrap') { closeModal(true); return true; }
  last.remove();
  if (id === 'logSheet' && typeof render === 'function') render();
  if (id === 'expSheet' && typeof refreshExp === 'function') refreshExp();
  if (typeof syncSheetLock === 'function') syncSheetLock();
  syncBackGuard();
  return true;
}
window.addEventListener('popstate', function(){
  /* كل رجوع بيصفّي الشاشة على حالتها الحالية: الشيتات كلها تتقفل، والدرج يتقفل، وبعدها الشاشة اللي في اللينك.
     مفيش عدّاد «رجوع أنا عملته» — كان بيعلّق الزرار لو حصل رجوع من غير حدث. */
  if (SELF_POP > 0) SELF_POP--;
  BACK_ARMED = false;
  /* رجوع من شيت فرعي (إضافة مبلغ) بيرجّع بنود المشتريات مش شاشة المصاريف */
  if (backToParent()) { absorbBack(); return; }
  if (document.querySelector('#app .drawer-wrap:not(#drawer)')) { closeAllSheets(); absorbBack(); return; }
  if (!drawer.hidden) { closeDrawer(true); absorbBack(); return; }
  if (S.seg && routeNow() === 'expenses') S.seg = null;
  /* الهيستوري رجّع اللينك للشاشة اللي قبلها — نرسمها زي ما هي */
  render();
});
function modal(title, html, onSave, saveLabel, onDelete, headBtn){
  const prev = document.getElementById('modalWrap');
  const prevPushed = !!(prev && prev._pushed);
  const prevSnap = (prev && prev._snap) ? prev._snap : null;
  const hadSheet = dropModalDom();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap' + (headBtn ? ' head-btns' : ''); wrap.id = 'modalWrap';
  wrap.innerHTML = `
    <div class="drawer-bg"></div>
    <div class="sheet">
      <div class="sheet-h"><span>${esc(title)}</span>${headBtn || ''}<button class="sheet-x" data-act="closeModal" aria-label="قفل">✕</button></div>
      <div class="sheet-b">${html}</div>
      ${(onSave === false && !onDelete) ? '' : `<div class="btn-row" style="margin-top:6px">
        ${onSave === false ? '' : `<button class="btn" data-act="modalSave">${esc(saveLabel||'حفظ')}</button>`}
        ${onDelete ? `<button class="btn ghost del-btn" data-act="modalDelete">حذف</button>` : `<button class="btn ghost" data-act="closeModal">إلغاء</button>`}
      </div>`}
    </div>`;
  document.getElementById('app').appendChild(wrap);
  wrap._onSave = onSave;
  wrap._onDelete = onDelete || null;
  wrap._title = String(title || '');
  wrap._pushed = hadSheet ? prevPushed : true;
  /* بنحفظ الشيت اللي تحت بس لما يكون تأكيد حذف — عشان «إلغاء» يرجّعه. غير كده الشيتات بتتقفل كلها مرة واحدة */
  const keepParent = hadSheet && !!(prev && prev._confirm) ? prevSnap : null;
  wrap._snap = { title: String(title || ''), html, onSave, saveLabel, onDelete, headBtn, parent: keepParent };
  if (!hadSheet) sheetHistoryPush();
}
function confirmSheet(title, yes){
  const prev0 = document.getElementById('modalWrap');
  const prevSnap0 = (prev0 && prev0._snap) ? prev0._snap : null;
  const hadSheet = dropModalDom();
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
  wrap._confirm = true;
  wrap._snap = { title: String(title || ''), html: wrap.innerHTML, confirmYes: yes, parent: hadSheet ? prevSnap0 : null };
  if (!hadSheet) sheetHistoryPush();
}
/* شيت المشتريات: كل مرة بتنزل لوحدها بتاريخها */
function purchFolder(){
  const per = expPeriod(); const ranged = !!(per.from && per.to);
  const rows = (ranged ? DB.variable.filter(x => !x.date || (x.date >= per.from && x.date <= per.to)) : DB.variable)
    .filter(v => v.purch).slice().sort((a,b)=> (a.date||'') < (b.date||'') ? 1 : -1);
  const tot = Math.round(rows.reduce((a,v)=> a + (ranged ? varEntryIn(v, per.from, per.to) : varItemsTotal(v)), 0) * 100) / 100;
  return modal('المشتريات', `
    <div class="pg-sum"><span>الإجمالي</span><b class="num">${money(tot)} ج.م</b></div>
    <div class="pgrid" style="margin-top:10px">
      ${rows.map(v => {
        const tv = ranged ? varEntryIn(v, per.from, per.to) : varItemsTotal(v);
        const cnt = purchCount(v);
        return `<button class="pg-tile" data-act="purchSheet" data-id="${v.id}">
          <span class="pg-ic">${expIconSvg(v.icon || expIconKey(v.name, 'bag'), 22)}</span>
          <span class="pg-n">${esc(v.name)}</span>
          <b class="num pg-v${tv ? '' : ' z'}">${tv ? money(tv) : '\u2014'}</b>
          ${cnt > 1 ? `<em class="pg-c">${cnt} مرات</em>` : ''}
        </button>`;
      }).join('') || '<div class="empty">مفيش بنود مشتريات</div>'}
    </div>
    <div style="margin-top:12px"><button class="btn sm soft" data-act="addPurch">+ بند مشتريات</button></div>`, null, 'تمام');
}
/* المشتريات كلها في أيقونة واحدة: بنودها كلها في شيت واحد */
function purchItemsAll(){ return (DB.variable || []).filter(inPurchCard); }
function purchHolderItem(){
  const list = purchItemsAll();
  return list.filter(v => purchNameOf(v) === 'مشتريات')[0] || list[0] || null;
}
function purchRowsAll(){
  const out = [];
  purchItemsAll().forEach(v => {
    const amt = Number(v.amount) || 0;
    if (amt) out.push({ vid: v.id, sid: '', amount: amt, date: v.date || '' });
    (v.items || []).forEach(it => out.push({ vid: v.id, sid: it.id, amount: Number(it.amount) || 0, date: it.date || v.date || '' }));
  });
  return out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
/* آخر تاريخ دفع على بند مشتريات (أو تاريخ البند لو مفيش دفعات) */
function purchLastDate(v){
  if (!v) return '';
  const ds = (Array.isArray(v.items) ? v.items : []).map(x => x && x.date).filter(Boolean);
  if (v.date) ds.push(v.date);
  ds.sort();
  return ds.length ? ds[ds.length - 1] : '';
}
function purchGroupSheet(){
  const per = expPeriod();
  const list = purchItemsAll().slice().sort(varByOrd);
  const tot = Math.round(list.reduce((a, v) => a + varEntryIn(v, per.from, per.to), 0) * 100) / 100;
  const rows = list.map(v => {
    const amt = varEntryIn(v, per.from, per.to);
    const cnt = purchCount(v);
    /* كل سطر لازم يبان مختلف: التاريخ أول حاجة، وبعده عدد المرات لو أكتر من مرة */
    const dt = purchLastDate(v);
    const sub = [dt ? dmy(dt) : '', cnt > 1 ? cnt + ' مرات' : ''].filter(Boolean).join(' \u00b7 ');
    return `<div class="pg-row" data-act="purchSheet" data-id="${v.id}" data-from="grp">
      <span class="pg-mid"><span class="pg-d">${esc(purchNameOf(v))}</span>${sub ? `<span class="pg-s num">${sub}</span>` : ''}</span>
      <b class="num${amt ? '' : ' pg-v z'}">${amt ? money(amt) : '\u2014'}</b>
      <button class="pg-plus" data-act="addPurchAmount" data-id="${v.id}" data-back="grp" aria-label="أضف مبلغ">+</button>
    </div>`;
  }).join('');
  modal('المشتريات', `
    <div class="pg-sum"><span>إجمالي المشتريات</span><b class="num" data-purch-sum>${money(tot)} ج.م</b></div>
    <div class="pg-list">${rows || '<div class="empty">لسه مفيش مشتريات مسجلة</div>'}</div>
    <div class="fhint" style="margin:2px 4px 0">دوس «+» جنب أي بند تحط عليه مبلغ، وعلى اسم البند تشوف مراته وتعدّل.</div>`,
    false, '', null,
    `<button class="sheet-add" data-act="addPurchAmount" aria-label="مبلغ جديد">+</button>`);
  const mwG = document.getElementById('modalWrap');
  if (mwG) mwG._baseTotal = tot;
}

/* ================= v409: علاج شهري ================= */
function isMed(v){ return false; } /* v412: أحمد طلب إلغاء صندوق العلاج خالص — «علاج» بند عادي زي باقي البنود */
function medOf(v){
  if (!isMed(v)) return null;
  const m = v.med || {};
  const dur = Number(m.dur) > 0 ? Number(m.dur) : 30;
  const unit = m.unit === 'm' ? 'm' : 'd';
  const last = /^\d{4}-\d{2}-\d{2}$/.test(String(m.last || '')) ? String(m.last) : '';
  return { dur: dur, unit: unit, last: last };
}
function medDays(v){ const m = medOf(v); if (!m) return null; return m.unit === 'm' ? Math.round(Number(m.dur) * 30) : Math.round(Number(m.dur)); }
function medEnd(v){
  const m = medOf(v); if (!m || !m.last) return '';
  const d = new Date(m.last + 'T00:00:00'); if (isNaN(d)) return '';
  d.setDate(d.getDate() + medDays(v));
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function medLeft(v){
  const e = medEnd(v); if (!e) return null;
  const t = new Date(todayISO() + 'T00:00:00'), d = new Date(e + 'T00:00:00');
  return Math.round((d - t) / 86400000);
}
function medSub(v){
  const m = medOf(v); if (!m) return '';
  if (!m.last) return 'حدّد آخر دفعة';
  const n = medLeft(v);
  if (n === null) return 'حدّد آخر دفعة';
  if (n < 0) { const k = Math.abs(n); return 'خلص من ' + (k === 1 ? 'يوم' : k === 2 ? 'يومين' : k + ' أيام') + ' · اشتري تاني'; }
  if (n === 0) return 'هيخلص النهاردة · اشتري تاني';
  if (n === 1) return 'هيخلص بكرة · اشتري تاني';
  if (n === 2) return 'هيخلص بعد يومين · اشتري تاني';
  return 'باقي ' + n + ' يوم · بيخلص ' + dmy(medEnd(v));
}
function medBoxHTML(v){
  const m = medOf(v), end = medEnd(v);
  return `<div class="med-box">
    <div class="med-name"><s>اسم العلاج</s>
      <input class="input med-in" id="medName" type="text" autocomplete="off" value="${esc(String(v.name || ''))}" placeholder="اكتب اسم الدوا">
    </div>
    <div class="med-date"><s>تاريخ الشراء</s>
      <input class="input med-in med-date-in" id="medDate" type="date" value="${m.last || todayISO()}" max="${todayISO()}">
    </div>
    <div class="med-dur"><s>المدة (أيام)</s>
      <input class="input med-in med-dur-in" id="medDur" type="number" inputmode="numeric" min="1" max="3650" step="1" value="${medDays(v)}" placeholder="اكتب عدد الأيام">
    </div>
    <button class="btn ghost med-save" type="button" data-act="medSave" data-id="${esc(v.id)}">حفظ</button>
    <div class="med-line"><span>${esc(medSub(v))}</span>${end ? `<b class="num">${dmy(end)}</b>` : ''}</div>
    <button class="btn med-pay" type="button" data-act="medPaid" data-id="${esc(v.id)}">دفعت — ابدأ المدة من جديد</button>
  </div>`;
}
function medPay(v){
  if (!v) return;
  if (!v.med) v.med = { dur: 30, unit: 'd', last: '' };
  if (!(Number(v.med.dur) > 0)) v.med.dur = 30;
  if (v.med.unit !== 'm') v.med.unit = 'd';
  v.med.last = todayISO();
  saveDB();
  try { ntfSchedulePhone(); } catch(e){}
  render();
  try { refreshExp(); } catch(e){}
}

function purchSheet(id, fromList){
  const v0 = DB.variable.find(x => x.id === id);
  if (!v0) return;
  const isPurch = inPurchCard(v0);      /* المشتريات بس اللي ليها بنود فرعية — الباقي مبلغ واحد */
  if (!Array.isArray(v0.items)) v0.items = [];
  if (isPurch && Number(v0.amount)) {   /* المبلغ القديم يتحوّل مرة واحدة بتاريخه — مفيش فلوس بتضيع */
    v0.items.push({ id: uid('s'), name: v0.name, amount: Number(v0.amount), date: v0.date || todayISO() });
    v0.amount = 0; saveDB();
  }
  const rows = v0.items.slice().sort((a, b) => (a.date || '') < (b.date || '') ? 1 : -1);
  const tot = varEntryIn(v0, null, null);
  modal((v0.purch ? 'مشتريات · ' : '') + v0.name, `
    <div class="pg-sum"><span>الإجمالي</span><b class="num" data-purch-sum>${money(tot)} ج.م</b></div>
    <div class="pg-list">
      ${rows.length ? rows.map(it => `<div class="pg-row tap-row" data-act="editPurchEntry" data-id="${v0.id}" data-sid="${it.id}">
        <span class="pg-mid">${isPurch ? `<span class="pg-d">${esc(it.name || purchNameOf(v0) || 'مشتريات')}</span>` : ''}<span class="pg-s num">${it.date ? dmy(it.date) : 'بدون تاريخ'}</span></span>
        <b class="num">${money(it.amount)}</b>
      </div>`).join('') : (isPurch ? '<div class="empty">لسه مفيش مشتريات مسجلة</div>' : '')}
    </div>
    `,
    false, '',
    () => { DB.variable = DB.variable.filter(x => x.id !== v0.id); saveDB(); toast('تم الحذف'); render(); },
    `<button class="sheet-add" data-act="addPurchAmount" data-id="${v0.id}" data-back="sheet" aria-label="مبلغ جديد">+</button>`);
  const mw = document.getElementById('modalWrap');
  if (mw) mw._baseTotal = tot;   /* أساس الإجمالي عشان الكتابة تتحسب على طول */
  /* اتفتح من قايمة المشتريات؟ الرجوع بيرجّعه للقايمة مش للمصاريف */
  if (fromList !== undefined) S.purchFrom = !!fromList;
  if (S.purchFrom) setBackTo(() => purchGroupSheet());
  /* التعديل بالضغط على اسم البند من جوه الشيت — بدل علامة القلم */
  tapTitleToEdit(mw, 'editVar', v0.id);
}
/* شيت تعديل بند: «إلغاء» بتتشال (✕ فوق بتقفل)، وزرار المسح بينزل تحت جنب «حفظ» */
function dropCancelBtn(w, delLabel){
  const cancel = w && w.querySelector('.btn-row [data-act="closeModal"]');
  if (cancel) cancel.remove();
  const head = w && w.querySelector('.sheet-h [data-act="modalDelete"]');
  const row = w && w.querySelector('.btn-row');
  if (!head || !row) return;
  head.remove();
  const b = document.createElement('button');
  b.className = 'btn ghost del-btn';
  b.setAttribute('data-act', 'modalDelete');
  b.textContent = delLabel || 'مسح البند';
  row.appendChild(b);
}
function tapTitleToEdit(w, act, id){
  const t = w && w.querySelector('.sheet-h > span');
  if (!t) return;
  t.setAttribute('data-act', act);
  t.setAttribute('data-id', id);
  t.classList.add('sheet-title-tap');
}
function modalValues(w){ const o = {};
  w.querySelectorAll('[data-mk]').forEach(el => {
    const v = String(el.value == null ? '' : el.value).trim();
    if (el.classList && el.classList.contains('df-in')) { o[el.dataset.mk] = isoFromDMY(v) || el.dataset.iso || ''; return; }
    o[el.dataset.mk] = (el.type === 'number' || el.inputMode === 'numeric' || el.inputMode === 'decimal') ? fixDigits(v, el.inputMode === 'numeric') : v;
  });
  return o; }

function statCard(k, v, cls, suffix, cardCls){
  return `<div class="stat${cardCls ? ' ' + cardCls : ''}"><div class="k">${k}</div><div class="v ${cls||''}"><span class="num">${v}</span> <span class="egp">${suffix||'ج.م'}</span></div></div>`;
}

/* أيقونتين المصاريف: دوسة على أي واحدة تفتح بنودها */
const IC_FIXED = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>';
const IC_VAR = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6"/></svg>';
/* خانة تاريخ بصيغة يوم/شهر/سنة + زرار تقويم */
/* كل خانة تاريخ في التطبيق: بتتفتح تقويم بالضغط — مفيش كتابة بالكيبورد خالص */
function dateFieldHTML(mk, iso, attrs){
  const v = iso ? dmy(iso) : '';
  const a = attrs ? ' ' + attrs : '';
  return `<div class="dfield"><input class="input df-in" type="text" inputmode="none" autocomplete="off" readonly
    data-act="pickDate" role="button" ${mk ? `data-mk="${mk}"` : ''}${a} value="${esc(v)}" data-iso="${esc(iso || '')}" placeholder="اختار التاريخ">
    <button type="button" class="df-btn" data-act="pickDate" aria-label="اختار من التقويم">${IC_CAL}</button></div>`;
}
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

/* ================= ترتيب ثابت لمربعات المتغيرة ================= */
/* الترتيب كان بيتحرك مع وقت الدفع؛ بنثبّته مرة واحدة بالترتيب الظاهر دلوقتي، وبعد كده مبيتحركش */
function varOrderOnce(){
  if (!DB.settings) DB.settings = {};
  if (DB.settings.migVarOrd === 1) return false;
  const list = (DB.variable || []).slice();
  const sorted = list.slice().sort((a,b)=> (a.date||'') < (b.date||'') ? 1 : -1);
  sorted.forEach((v, i) => { if (v && v.ord == null) v.ord = i; });
  DB.settings.migVarOrd = 1;
  try { saveDB({ noSnap:true }); } catch(e){ try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e2){} }
  return true;
}
function nextVarOrd(){
  let m = -1;
  (DB.variable || []).forEach(v => { if (v && typeof v.ord === 'number' && v.ord > m) m = v.ord; });
  return m + 1;
}
function varByOrd(a, b){
  const ao = (a && typeof a.ord === 'number') ? a.ord : 1e6;
  const bo = (b && typeof b.ord === 'number') ? b.ord : 1e6;
  return ao - bo;
}

/* ================= router ================= */
let lastRoute = null;
function render(){
  ensureIds();
  migrateUncat();
  renameOilOnce();
  seedPurchOnce();
  seedPurchOnce2();
  attachUncatToOilOnce();
  fuel25Once();
  removeBrakeOnce();
  pinUndatedPayments();
  pinUndatedVariable();
  varOrderOnce();
  fixKindOnce();
  /* الشهر الميلادي هو حدود الحساب: أول ما الشهر يتغيّر نبدأ شهر جديد من صفر تلقائي */
  try { if (ensureCurMonth()) setTimeout(() => toast('شهر جديد: ' + monthLabel(periodGet().from) + ' — الأرقام بدأت من صفر'), 700); } catch(e){}
  if (!location.hash) { try { history.replaceState(null, '', homeRoute()); } catch(e){} }
  const h = location.hash || '#/result';
  const parts = h.replace(/^#\//,'').split('/');
  const route = parts[0] || 'result';
  document.getElementById('barTitle').textContent = TITLES[route] || 'مصاريفي';
  try { ntfSyncBadge(); } catch(e){}
  /* الشكل الجديد صفحة واحدة: مفيش شريط تابات سفلي في أي صفحة */
  try { const _ex = expVariant(); document.body.classList.toggle('sp-one', _ex === 'G' || _ex === 'H' || _ex === 'I'); } catch(e){}
  viewEl.classList.toggle('day-screen', route === 'today' || route === 'log');
  /* ارتفاع الهيدر الحقيقي (بيختلف مع النوتش) + قفل سكرول الصفحة في الرئيسية */
  try {
    const hd = document.querySelector('header.appbar');
    const hh = hd ? Math.round(hd.getBoundingClientRect().height) : 62;
    document.documentElement.style.setProperty('--hdr', (hh + 12) + 'px');
  } catch(e){}
  if (route !== 'expenses') S.datePanel = false;
  try {
    const lock = route === 'expenses' && !S.datePanel;
    document.documentElement.classList.toggle('exp-lock', lock);
    document.body.classList.toggle('exp-lock', lock);
  } catch(e){}
  const tabRoute = route;
  document.querySelectorAll('.drawer-item[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === tabRoute));
  const bbHome = document.querySelector('.bb-home'); if (bbHome) bbHome.classList.toggle('on', tabRoute === 'result');
  const bbTab = (tabRoute === 'log' ? 'today' : tabRoute);
  document.querySelectorAll('.bb-btn[data-bbtab]').forEach(b => b.classList.toggle('on', b.dataset.bbtab === bbTab));
  const map = { today:viewDay, expenses:viewExpenses, maint:viewMaint,
                result:viewResult, rates:viewRates, debts:viewDebts, backup:viewBackup,
                contacts:viewContacts, fuel:viewFuel };
  if (typeof updateDrawerPeriod === 'function') updateDrawerPeriod();
  const entering = route !== lastRoute;
  lastRoute = route;
  if (route === 'expenses') {
    if (parts[1] === 'fixed' || parts[1] === 'var') S.seg = parts[1];
    else if (entering) S.seg = null;   /* المصاريف مقفولة — هو اللي يفتح الثابتة أو المتغيرة */
  }
  (map[route] || viewToday)();
  refreshExp();
  /* شاشة المصاريف المفتوحة تفضل مفتوحة حتى لو حصل render جوه شيت جواها */
  try { if (S.expWasOpen && S.seg && !document.getElementById('expSheet')) openExp(true); } catch(e){}

  if (S.expAddOpen) { try { renderExpAdd(); } catch(e){} }
  if (entering) window.scrollTo(0,0);
  try { ntfSchedulePhone(); } catch(e){}
  syncBackGuard();
}

/* ================= اليوم + السجل (السجل نافذة منبثقة) ================= */
/* سجل أوبر بيظهر بس في الشهر الحالي المفتوح — الشهر المقفول يختفي منه خالص */
function logMonthOpen(){
  const ms = workMonths();
  const i = monthIdxNow();
  return i === ms.length - 1 && !monthRange(i).to;
}
function viewDay(){
  viewToday();
  if (!logMonthOpen()) return;
  viewEl.insertAdjacentHTML('beforeend', `
    <div class="card log-inline-card">
      <div class="log-body" id="logBody">${logRowsHTML(true)}</div>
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
  saveDB({ noSnap:true });
  const cur = monthIdxNow();
  const r = monthRange(cur);
  const m = ms[cur] || {};
  const last = ms.length - 1;
  const range = r.from ? (dmy(r.from) + ' \u2190 ' + (r.to ? dmy(r.to) : 'النهاردة')) : '\u2014';
  const hadSheetM = dropModalDom();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'modalWrap';
  wrap.innerHTML = `
    <div class="drawer-bg" data-act="closeModal"></div>
    <div class="sheet">
      <div class="sheet-h"><span>شهر شغلي</span><button class="sheet-x" data-act="closeModal" aria-label="قفل">✕</button></div>
      <div class="sheet-b">
        <div class="mon-row">
          <button class="cal-nav" data-act="monthStep" data-d="-1" aria-label="الشهر اللي فات"${cur <= 0 ? ' disabled' : ''}>‹</button>
          <div class="mon-mid tap-row" data-act="monthEdit">
            <div class="mon-name">${monthLabel(r.from || m.start)}</div>
            <div class="mon-range num">${range}</div>
          </div>
          <button class="cal-nav" data-act="monthStep" data-d="1" aria-label="الشهر اللي بعده"${cur >= last ? ' disabled' : ''}>›</button>
        </div>
        <div style="display:none">${dateFieldHTML('', m.start || todayISO(), `data-monthstart data-mi="${cur}"`)}</div>
      </div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
  syncSheetLock();
  if (!hadSheetM) sheetHistoryPush();
}
/* تغيير بداية شهر قديم (مقفول): لازم تفضل بين الشهر اللي قبله واللي بعده */
function setMonthStart(i, start){
  const ms = workMonths();
  const m = ms[i];
  if (!m) return;
  if (start === m.start) { toast('الشهر بيبدأ من ' + dmy(start)); openMonthsSheet(); return; }
  const prev = ms[i-1], next = ms[i+1];
  if (prev && start <= prev.start) { toast('التاريخ لازم يكون بعد ' + dmy(prev.start)); openMonthsSheet(); return; }
  if (next && start >= next.start) { toast('التاريخ لازم يكون قبل ' + dmy(next.start)); openMonthsSheet(); return; }
  m.start = start;
  ms.forEach((x,j) => { x.end = ms[j+1] ? addDays(ms[j+1].start, -1) : null; });
  DB.settings.months = ms;
  saveDB();
  render();
  toast('الشهر بقى من ' + dmy(start));
  openMonthsSheet();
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
      <label class="rg"><span>من</span>${dateFieldHTML('', S.logFrom || '', 'data-logrange="from"')}</label>
      <label class="rg"><span>إلى</span>${dateFieldHTML('', S.logTo || '', 'data-logrange="to"')}</label>
    </div>`;
}
/* متبقي فلوس الغاز والبنزين لحد يوم معيّن */
function fuelCreditAt(date){
  const p = fuelPaidGet();
  if (!p || !date || String(date) < p.from) return null;
  const spent = (DB.fuel || []).filter(f => {
    const d0 = String(f.date || '');
    return d0 >= p.from && d0 <= String(date);
  }).reduce((a, f) => a + (numv(f.amount) || 0), 0);
  return Math.round((numv(p.amount) - spent) * 100) / 100;
}
function logRowsHTML(all){
  const days = all ? DB.days.slice().sort((a,b)=> a.date < b.date ? 1 : -1) : logDays();
  const t = dayTotals(days);
  return `
    <div class="stats">
      ${statCard(all ? 'كيلومترات السجل' : ((logPeriod().from || logPeriod().to) ? 'كيلومترات الفترة' : 'كيلومترات السجل'), money(t.km), '', 'كم')}
      ${statCard('أيام العمل', t.days, '', 'يوم')}
      ${statCard('إجمالي أوبر', money(t.uber))}
      ${statCard('صافي الربح', money(t.profit), 'green', '', 'hero')}
    </div>
    <div class="log-head"><span class="t">الأيام</span><em>${days.length}</em></div>
    ${days.length ? '' : '<div class="empty">مفيش أيام</div>'}
    ${days.map(d => {
      const c = calcDay(d);
      const signCls = c.profit >= 0 ? 'pos-row' : 'neg-row';
      const fuelPaid = gasPaidOn(d.date) || 0;
      const fuelAllow = Math.round((Number(c.fuel) || 0) * 100) / 100;   /* بنزين وغاز حسب الكيلومترات */
      const fuelDiff = Math.round((fuelAllow - fuelPaid) * 100) / 100;   /* الباقي = المسموح − المدفوع */
      const leftCredit = fuelCreditAt(d.date);
      const leftDay = fuelLeftView(c.fuel, fuelPaid);
      const left = (leftCredit != null) ? leftCredit : leftDay.value;
      const leftLbl = (leftCredit != null) ? 'متبقي الغاز والبنزين' : leftDay.label;
      return `<div class="day-row ${signCls}" data-act="editDay" data-date="${d.date}">
        <div class="dr-top">
          <div class="d"><b class="num">${dmy(d.date)}</b><span>${dayName(d.date)}</span></div>
          <button class="show-chip" data-act="viewDay" data-date="${d.date}" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg><span>عرض</span></button>
          <button class="dr-del" data-act="delDay" data-date="${d.date}" type="button" aria-label="حذف اليوم"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 11v5M14 11v5"/></svg></button>
          <div class="p ${c.profit>=0?'pos':'neg'}"><em class="dr-p-l">صافي الربح</em><span class="pv"><b class="num">${money(c.profit)}</b><i>ج.م</i></span></div>
        </div>
        <div class="dr-grid">
          <span><i>الكيلومترات</i><b class="num">${money(c.km)} كم</b></span>
          <span><i>أوبر</i><b class="num">${money(d.uber)}</b></span>
          <span><i>زيوت وصيانة</i><b class="num">${money(c.maintTotal)}</b></span>
        </div>
        <div class="dr-sub dr-fuel">
          <span>بنزين وغاز <b class="num">${money(fuelAllow)}</b></span><i>·</i>
          <span>مدفوع <b class="num">${money(fuelPaid)}</b></span><i>·</i>
          <span class="dr-diff${fuelDiff < 0 ? ' neg' : ''}">الباقي <b class="num">${money(fuelDiff)}</b></span>
          <button class="fill-chip" type="button" data-act="fillForDay" data-date="${d.date}">${expIconSvg('fuel', 12)}<span>تفويلة</span></button>
        </div>
        <div class="dr-left${left < 0 ? ' neg' : ''}"><span>${leftLbl}</span><b class="num">${money(left)} ج.م</b></div>
      </div>`;
    }).join('')}
    <div class="log-foot">
      <div class="between"><b>الإجمالي</b><b class="num" style="color:var(--paid)">${money(t.profit)} ج.م</b></div>
      <div class="between muted small" style="margin-top:4px"><span>${money(t.km)} كم</span></div>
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
  sheetHistoryPush();
}
function closeLog(){ const w = document.getElementById('logSheet'); if (!w) return; w.remove(); sheetHistoryPop(); }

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

/* ================= v349: الثابتة — كارت الجمعية وكارت الباقة بالسلكتور ================= */
/* الباقة بتتعرف من الاسم (باقة / نت / انترنت / واي فاي / داتا)، وأي بند ممكن يتحدد نوعه من شيت التعديل */
/* الاسم بيدل على النوع بس لو بيقولها صريح: «باقة» أو «جمعية». أي اسم تاني (نت/انترنت/…) ميتخمنش — النوع بيتحدد بإيده */
const PKG_NAME_RE = /باق[ةه]/;
/* v409: «علاج شهري» — بند متغير بمدة وتنبيه قبل ما يخلص بيومين */
/* v410: أي بند فيه كلمة «علاج» يبقى علاج شهري (مش لازم مكتوب «شهري») */
const MED_NAME_RE = /علاج/;
function fixKind(f){
  const k = f && f.kind;
  if (k === 'jam' || k === 'pkg' || k === 'plain') return k;
  const nm = String((f && f.name) || '').trim();
  if (nm.indexOf('جمعية') >= 0 || nm.indexOf('جمعيه') >= 0) return 'jam';
  if (PKG_NAME_RE.test(nm)) return 'pkg';
  return 'plain';
}
/* النوع بيتثبت مرة واحدة من الاسم — بعد كده تغيير الاسم مينقلش البند من مكانه */
function fixKindOnce(){
  /* كل بند مالوش نوع متسجل: نثبتله نوعه من اسمه مرة واحدة وبعدها الاسم ملوش دعوة */
  let changed = false;
  (DB.fixed || []).forEach(f => {
    if (!f || f.kind) return;
    f.kind = fixKind(f);
    changed = true;
  });
  if (changed) { try { saveDB({ noSnap: true }); } catch(e){ try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch(e2){} } }
  return changed;
}
function fixJamList(){ return (DB.fixed || []).filter(f => fixKind(f) === 'jam'); }
function fixPkgList(){ return (DB.fixed || []).filter(f => fixKind(f) === 'pkg'); }
function fixPlainList(){ return (DB.fixed || []).filter(f => fixKind(f) === 'plain'); }
function fixPayDay(f){
  const d = Number(f && f.day);
  if (d >= 1 && d <= 31) return d;
  const n = Number(String((f && f.date) || '').slice(8, 10));
  return (n >= 1 && n <= 31) ? n : 1;
}
function fixNextPay(f){
  const day = fixPayDay(f);
  const t = todayISO();
  const y = Number(t.slice(0, 4)), m = Number(t.slice(5, 7)), d = Number(t.slice(8, 10));
  const dim = new Date(y, m, 0).getDate();
  const dd = Math.min(day, dim);
  if (d <= dd) return t.slice(0, 7) + '-' + String(dd).padStart(2, '0');
  const ny = (m === 12) ? y + 1 : y, nm = (m === 12) ? 1 : m + 1;
  const dim2 = new Date(ny, nm, 0).getDate();
  return ny + '-' + String(nm).padStart(2, '0') + '-' + String(Math.min(day, dim2)).padStart(2, '0');
}
function fixDayText(iso){
  const s = String(iso || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '\u2014';
  return Number(s.slice(8, 10)) + ' ' + (AR_MONTHS[Number(s.slice(5, 7)) - 1] || '');
}
/* شهور الجمعية من أول شهر قبض لحد شهر القبض (آخر شهر) */
/* ================= v355: البداية وعدد الشهور — والنهاية بتتحسب لوحدها ================= */
function monthsBetween(a, b){
  const ay = Number(String(a).slice(0,4)), am = Number(String(a).slice(5,7));
  const by = Number(String(b).slice(0,4)), bm = Number(String(b).slice(5,7));
  return (by * 12 + bm) - (ay * 12 + am);
}
function monthAdd(mk, n){
  let y = Number(String(mk).slice(0,4)), m = Number(String(mk).slice(5,7)) + Number(n || 0);
  while (m > 12) { m -= 12; y++; }
  while (m < 1) { m += 12; y--; }
  return y + '-' + String(m).padStart(2, '0');
}
function jamStart(f){
  const s = String((f && f.start) || '');
  if (/^\d{4}-\d{2}$/.test(s)) return s;
  /* أقدم شهر معروف: من المدفوع، أو شهور القبض، أو تاريخ البند */
  const marks = jamPayList(f).slice();
  if (Array.isArray(f && f.paidMonths)) f.paidMonths.forEach(mk => marks.push(String(mk)));
  const d = String((f && f.date) || '').slice(0, 7);
  if (/^\d{4}-\d{2}$/.test(d)) marks.push(d);
  marks.sort();
  const first = marks.filter(x => /^\d{4}-\d{2}$/.test(x))[0];
  return first || todayISO().slice(0, 7);
}
function jamMonthsCount(f){
  const n = Number(f && f.months);
  if (n >= 1 && n <= 60) return Math.round(n);
  const end = String(jamOf(f).end || '');
  if (/^\d{4}-\d{2}$/.test(end)) return Math.max(1, monthsBetween(jamStart(f), end) + 1);
  return 12;
}
function jamEndAuto(f){ return monthAdd(jamStart(f), jamMonthsCount(f) - 1); }
function monthsWord(n){
  n = Number(n) || 0;
  if (n === 1) return 'شهر';
  if (n === 2) return 'شهرين';
  if (n <= 10) return n + ' شهور';
  return n + ' شهر';
}
function jamHasAuto(f){ return /^\d{4}-\d{2}$/.test(String((f && f.start) || '')) && Number(f && f.months) >= 1; }

function jamRun(f){
  const j = jamOf(f);
  const end = /^\d{4}-\d{2}$/.test(String(j.end || '')) ? String(j.end) : '';
  const paidSet = Array.isArray(f && f.paidMonths) ? f.paidMonths : [];
  let startMk;
  let runEnd;
  if (jamHasAuto(f)) {
    /* البداية وعدد الشهور محدودين بإيده — النهاية بتتحسب منهم */
    startMk = jamStart(f);
    runEnd = jamEndAuto(f);
    const paysAuto = jamPayList(f);
    /* لو فيه شهر قبض قبل شهر البداية، الشريط يبدأ منه — عشان النجمة متغيبش */
    if (paysAuto.length && paysAuto[0] < startMk) startMk = paysAuto[0];
    const lastPayAuto = paysAuto.length ? paysAuto[paysAuto.length - 1] : '';
    if (lastPayAuto && lastPayAuto > runEnd) runEnd = lastPayAuto;
  } else {
    /* البداية: أقدم حاجة معروفة — تاريخ البند أو أقدم شهر مدفوع */
    const marks = paidSet.slice();
    if (f && f.date) marks.push(String(f.date).slice(0, 7));
    marks.sort();
    startMk = marks.filter(x => /^\d{4}-\d{2}$/.test(x))[0] || todayISO().slice(0, 7);
    const paysAll = jamPayList(f);
    const lastPay = paysAll.length ? paysAll[paysAll.length - 1] : '';
    runEnd = (end && lastPay) ? (end > lastPay ? end : lastPay) : (end || lastPay);
  }
  if (!runEnd) return { cells: [], paid: 0, end: '', startMk, paidSet };
  let y = Number(startMk.slice(0, 4)), m = Number(startMk.slice(5, 7));
  const ey = Number(runEnd.slice(0, 4)), em = Number(runEnd.slice(5, 7));
  const cells = [];
  while ((y * 12 + m) <= (ey * 12 + em) && cells.length < 24) {
    cells.push(y + '-' + String(m).padStart(2, '0'));
    m++; if (m > 12) { m = 1; y++; }
  }
  const paid = cells.filter(mk => paidSet.indexOf(mk) >= 0).length;
  return { cells, paid, end, startMk, paidSet };
}
/* الباقة: مدة (28/30) + آخر دفعة + تذكير — التنتهي محسوبة من آخر دفعة + المدة */
function pkgOf(f){ return (f && f.pkg && typeof f.pkg === 'object') ? f.pkg : {}; }
function pkgDur(f){ const d = Number(pkgOf(f).dur); return (d === 28 || d === 30) ? d : 30; }
function pkgLast(f){ const l = String(pkgOf(f).last || ''); return /^\d{4}-\d{2}-\d{2}$/.test(l) ? l : ''; }
function pkgEnd(f){
  const l = pkgLast(f);
  if (!l) return '';
  const d = new Date(l + 'T00:00:00');
  if (isNaN(d)) return '';
  d.setDate(d.getDate() + pkgDur(f));
  return isoOf(d.getFullYear(), d.getMonth(), d.getDate());
}
/* v355: قبل يوم / قبل يومين / يوم الخلاص — و«قبل 3 أيام» القديم بيتحول ليومين */
function pkgRem(f){
  const r = String(pkgOf(f).rem || '');
  if (r === 'd3') return 'd2';
  return (r === 'd1' || r === 'd2' || r === 'd0') ? r : 'd2';
}
function pkgDaysLeft(f){
  const e = pkgEnd(f);
  if (!e) return null;
  const a = new Date(todayISO() + 'T00:00:00'), b = new Date(e + 'T00:00:00');
  return Math.round((b - a) / 86400000);
}
function pkgStatus(f){
  const dl = pkgDaysLeft(f);
  if (dl === null) return { txt: 'حدّد آخر دفعة', cls: ' off' };
  if (dl < 0) return { txt: 'خلصت', cls: ' warn' };
  if (dl === 0) return { txt: 'هتخلص النهاردة', cls: ' warn' };
  if (dl === 1) return { txt: 'هتخلص بكرة', cls: ' warn' };
  if (dl <= 5) return { txt: 'هتخلص بعد ' + dl + ' أيام', cls: ' warn' };
  return { txt: 'باقي ' + dl + ' يوم', cls: '' };
}
function fxcSel(list, selId, kind){
  /* واحد بس: اسم البند سطر صغير — مفيش سلكتور على زرار واحد */
  if (list.length < 2) return `<div class="fxc-one">${esc((list[0] || {}).name || '')}</div>`;
  return `<div class="fxc-sw">${list.map(f => `<button type="button" class="${f.id === selId ? 'on' : ''}" data-act="fixSel" data-k="${kind}" data-id="${esc(f.id)}">${esc(f.name)}</button>`).join('')}</div>`;
}
function fxcJamBody(f){
  const ed = S.fixEdit === f.id; /* v370: التعديل بالقلم بس — الكارت المفتوح عرض */
  const run = jamRun(f);
  const day = fixPayDay(f);
  /* شهور القبض: ممكن أكتر من شهر — لو مفيش، بنعرض شهر النهاية */
  const pays = jamPayList(f);
  const paySet = pays.length ? pays : (run.end ? [run.end] : []);
  const nowMk = todayISO().slice(0, 7);
  let nearest = '';
  for (let i = 0; i < paySet.length; i++) if (paySet[i] >= nowMk) { nearest = paySet[i]; break; }
  if (!nearest && paySet.length) nearest = paySet[paySet.length - 1];
  const left = nearest ? jamLeftText(nearest) : '';
  /* الشهر الجاي = أول شهر مش مدفوع من الشهر الحالي — لو كله مدفوع، أول واحد مش مدفوع */
  let nextIdx = -1;
  run.cells.forEach((mk, i) => { if (nextIdx < 0 && mk >= nowMk && run.paidSet.indexOf(mk) < 0) nextIdx = i; });
  if (nextIdx < 0) run.cells.forEach((mk, i) => { if (nextIdx < 0 && run.paidSet.indexOf(mk) < 0) nextIdx = i; });
  const months = run.cells.map((mk, i) => {
    const isPay = paySet.indexOf(mk) >= 0;
    /* v363: 3 حالات بس — فات (✓) / عليه الدور / جاي. مفيش تحكم بالإيد */
    const isPast = mk < nowMk, isNow = mk === nowMk;
    const cls = isPast ? 'done' : (isNow ? 'now' : 'soon');
    /* v373: الرقم = شهر تقويمي حقيقي بالتسلسل من شهر البداية (٨، ٩، ١٠ …) */
    const lab = String(Number(mk.slice(5, 7)));
    const star = isPay ? '<i class="py">\u2605</i>' : '';
    const tick = isPast ? '<i class="tk">\u2713</i>' : '';
    return `<div class="${cls}">${lab}${star}${tick}</div>`;
  }).join('');
  /* v363: عدّاد المدفوع = الشهور اللي فاتت (مفيش تحكم بالإيد) */
  const paidCount = run.cells.filter(x => x < nowMk).length;
  const tag = fixedPaid(f, nowMk) ? paidTxt(f)
    : (run.cells.length ? (paidCount + ' من ' + run.cells.length + ' مدفوع') : 'حدّد الشهور');
  const chips = paySet.length
    ? paySet.map(mk => `<button class="fxc-p two" type="button" data-act="jamPick" data-id="${esc(f.id)}" data-which="pay">${jamMonthLabel(mk)}</button>`).join('')
    : `<button class="fxc-p two" type="button" data-act="jamPick" data-id="${esc(f.id)}" data-which="pay">اختار الشهر</button>`;
  const leftTxt = left ? (left === 'خلصت' ? ' · خلصت' : ' · باقي ' + left) : '';
  const more = nearest ? `<div class="fxc-more">أقرب قبض ${jamMonthLabel(nearest)}${leftTxt}</div>` : '';
  return `<div class="fxc-hd">
      <span class="fxc-ic">${expIconSvg(f.icon || expIconKey(f.name), 18)}</span>
      <b class="fxc-amt">${money(Number(f.amount) || 0)} <i>ج.م</i></b>
      <span class="fxc-tag${run.cells.length ? '' : ' off'}">${tag}</span>
      ${expEdBtn('editFixed', f.id)}
    </div>
    ${months ? `<div class="fxc-months${run.cells.length > 12 ? ' many' : ''}">${months}</div>` : ''}
    <div class="fxc-ln"><s>يوم الدفع</s><div class="ctl">${ed ? [1, 5, 10, 15, 25].map(d => `<button class="fxc-p${d === day ? ' on' : ''}" type="button" data-act="fixDay" data-id="${esc(f.id)}" data-d="${d}">${d}</button>`).join('') : `<b>${day}</b>`}</div></div>
    <div class="fxc-ln"><s>شهر القبض</s><div class="ctl">${ed ? chips : `<b>${paySet.length ? paySet.map(mk => jamMonthLabel(mk)).join(' \u00B7 ') : 'محددش'}</b>`}</div></div>
    ${more}
    <div class="fxc-ln"><s>هتنتهي</s><div class="ctl"><b class="g">${jamMonthLabel(run.end || jamEndAuto(f))}</b>${jamHasAuto(f) ? `<b>· ${monthsWord(jamMonthsCount(f))}</b>` : ''}</div></div>
    ${ed ? fixInlineHTML(f) : ''}
    <div class="fxc-ln"><s>الجاية</s><div class="ctl"><b>${fixDayText(fixNextPay(f))}</b></div></div>
    <button class="fxc-pay renew" type="button" data-act="jamRenew" data-id="${esc(f.id)}">جددت</button>`;
}
function fxcPkgBody(f){
  const ed = S.fixEdit === f.id; /* v370: التعديل بالقلم بس */
  const dur = pkgDur(f), last = pkgLast(f), end = pkgEnd(f), rem = pkgRem(f);
  const st = fixedPaid(f, paidMonthNow()) ? { txt: paidTxt(f), cls: ' ok' } : pkgLabelFor(f);
  const remOpts = [['d1', 'قبل يوم'], ['d2', 'قبل يومين'], ['d0', 'يوم الخلاص']];
  return `<div class="fxc-hd">
      <span class="fxc-ic">${expIconSvg(f.icon || expIconKey(f.name), 18)}</span>
      <b class="fxc-amt">${money(Number(f.amount) || 0)} <i>ج.م</i></b>
      <span class="fxc-tag${st.cls}">${st.txt}</span>
      ${expEdBtn('editFixed', f.id)}
    </div>
    <div class="fxc-ln"><s>المدة</s><div class="ctl">${ed ? `<div class="fxc-seg">${[28, 30].map(d => `<button type="button" class="${d === dur ? 'on' : ''}" data-act="pkgDur" data-id="${esc(f.id)}" data-d="${d}">${d} يوم</button>`).join('')}</div>` : `<b>${dur} يوم</b>`}</div></div>
    <div class="fxc-ln"><s>آخر دفعة</s><div class="ctl">${ed ? `<button class="fxc-p two" type="button" data-act="pkgLast" data-id="${esc(f.id)}">${last ? dmy(last) : 'اختار التاريخ'}</button>` : `<b>${last ? dmy(last) : 'محددش'}</b>`}</div></div>
    ${end ? `<div class="fxc-ln"><s>تنتهي</s><div class="ctl"><b class="g">${dmy(end)}</b></div></div>` : ''}
    <div class="fxc-ln"><s>التذكير</s><div class="ctl">${ed ? `<div class="fxc-seg">${remOpts.map(o => `<button type="button" class="${o[0] === rem ? 'on' : ''}" data-act="pkgRem" data-id="${esc(f.id)}" data-r="${o[0]}">${o[1]}</button>`).join('')}</div>` : `<b>${(remOpts.filter(o => o[0] === rem)[0] || remOpts[0])[1]}</b>`}</div></div>
    <button class="fxc-pay renew" type="button" data-act="pkgRenew" data-id="${esc(f.id)}">جددت</button>
    ${ed ? fixInlineHTML(f) : ''}`;
}
/* v367: الشكل (ب) — كروت مصغّرة اتنين في السطر، ودوسة على كارت تفتح تفاصيله تحتها */
/* v393: خانة التاريخ بتعرض يوم/شهر/سنة مهما كانت لغة الجهاز */
document.addEventListener('input', function(e){
  try {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('paym-date')) return;
    const b = el.parentNode ? el.parentNode.querySelector('.paym-datetxt') : null;
    if (b) b.textContent = dmy(el.value || todayISO());
  } catch(err) {}
}, true);
document.addEventListener('change', function(e){
  try {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('paym-date')) return;
    const b = el.parentNode ? el.parentNode.querySelector('.paym-datetxt') : null;
    if (b) b.textContent = dmy(el.value || todayISO());
  } catch(err) {}
}, true);
/* v393: «مدفوع ✓ · 26/12» — تاريخ التعليم جنب الكلمة */
/* v415: «مدفوع» بتتقرأ من نفس الشهر اللي بنحفظ فيه — شهر الشغل المفتوح، مش شهر التقويم */
function paidMonthNow(){
  const mk = String(monthKeyNow() || '');
  return /^\d{4}-\d{2}$/.test(mk) ? mk : todayISO().slice(0, 7);
}
function paidShort(iso){
  const s = String(iso || '');
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s.slice(8, 10) + '/' + s.slice(5, 7) : '';
}
function paidDateOf(f, mk){
  const m = mk || paidMonthNow();
  const d = (f && f.paidDates && f.paidDates[m]) ? String(f.paidDates[m]) : '';
  return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '';
}
function paidTxt(f){
  /* v394: على الكارت بنعرض ميعاد الانتهاء للباقة، وميعاد الدفع للبند العادي/الجمعية */
  if (fixKind(f) === 'pkg') {
    const e = pkgEnd(f);
    return 'مدفوع ✓' + (e ? ' · ينتهي ' + e.slice(8, 10) + '/' + e.slice(5, 7) : '');
  }
  return 'مدفوع ✓ · ميعاد الدفع ' + fixPayDay(f);
}
/* v392: ليبل الباقة — الدورة شغالة من تاريخ الدفع الفعلي ومش بتتصفر لما الشهر يتغير */
function pkgLabelFor(f){
  const dl = pkgDaysLeft(f);
  if (dl === null) return { txt: 'حدّد آخر دفعة', cls: ' off' };
  if (dl < 0) return { txt: 'خلصت', cls: ' warn' };
  if (dl === 0) return { txt: 'هتخلص النهاردة', cls: ' warn' };
  if (dl === 1) return { txt: 'هتخلص بكرة', cls: ' warn' };
  if (dl <= 5) return { txt: 'باقي ' + dl + ' أيام', cls: ' warn' };
  const e2 = pkgEnd(f);
  return { txt: 'مدفوع ✓' + (e2 ? ' · ينتهي ' + e2.slice(8, 10) + '/' + e2.slice(5, 7) : ''), cls: ' ok' };
}
function fixMiniStatus(f){
  const kd = fixKind(f);
  /* v392: أي بند متعلم مدفوع الشهر ده بيعرض «مدفوع ✓» — حتى الباقات (مش «هتخلص انهاردة») */
  if (fixedPaid(f, paidMonthNow())) return { txt: paidTxt(f), cls: ' ok' };
  if (kd === 'plain') return { txt: 'يوم الدفع ' + fixPayDay(f), cls: ' off' };
  if (kd === 'jam') {
    const run = jamRun(f);
    const nowMk = todayISO().slice(0, 7);
    const paidCount = run.cells.filter(x => x < nowMk).length;
    if (!run.cells.length) return { txt: 'حدّد الشهور', cls: ' off' };
    return { txt: paidCount + ' من ' + run.cells.length + ' مدفوع', cls: '' };
  }
  return pkgLabelFor(f);
}
/* v389: قلم واحد بس في هيدر «المصاريف» — أقلام البنود بتظهر في وضع التعديل */
function expEdBtn(act, id, cls){
  if (!S.expEdit) return '';
  return `<button class="fxc-ed${cls ? ' ' + cls : ''}" type="button" data-act="${act}" data-id="${esc(id || '')}" aria-label="تعديل">${IC_PENCIL}</button>`;
}
/* v391: دوسة على بند ثابت → قايمة «دفعته / لسه مدفعتهوش» */
function fixPayMenu(id){
  const f = (DB.fixed || []).filter(x => x.id === id)[0];
  if (!f) return;
  const mk = monthKeyNow();
  const paid = fixedPaid(f, mk);
  const pd = paidDateOf(f, mk);
  modal(f.name, `
    <button class="paym${paid ? ' on' : ''}" type="button" data-act="fixPaySet" data-id="${esc(f.id)}" data-on="1">
      <i class="paym-dot"></i><span>دفعته</span>
      <span class="paym-right">${paid && pd ? paidShort(pd) : ''}${paid ? '<b class="paym-tk">✓</b>' : ''}</span>
    </button>
    <div class="paym-daterow">
      <span>تاريخ الدفع</span>
      <label class="paym-datewrap">
        <b class="paym-datetxt">${dmy(pd || todayISO())}</b>
        <input class="paym-date" type="date" value="${pd || todayISO()}" max="${todayISO()}" aria-label="تاريخ الدفع">
      </label>
    </div>
    <button class="paym${paid ? '' : ' on'}" type="button" data-act="fixPaySet" data-id="${esc(f.id)}" data-on="0">
      <i class="paym-dot"></i><span>لسه مدفعتهوش</span>
      <span class="paym-right">${paid ? '' : '<b class="paym-tk">✓</b>'}</span>
    </button>
    ${(fixKind(f) === 'pkg' || fixKind(f) === 'jam') ? `<button class="fxc-pay renew" type="button" data-act="${fixKind(f) === 'pkg' ? 'pkgRenew' : 'jamRenew'}" data-id="${esc(f.id)}">جددت</button>` : ''}
  `, false, null, null);
  try { const w = document.getElementById('modalWrap'); if (w) w.classList.add('ntf-sheet'); } catch(e){}
}
function fixMiniCard(f){
  const kd = fixKind(f);
  const st = fixMiniStatus(f);
  const open = S.fixOpen === f.id;
  return `<div class="fxc-mini ${kd === 'jam' ? 'jam' : (kd === 'pkg' ? 'pkg' : 'pln')}${open ? ' on' : ''}" data-act="fixOpen" data-id="${esc(f.id)}" role="button">
      <div class="m-top"><span class="m-nm">${esc(f.name)}</span>
        ${expEdBtn('fixMiniEdit', f.id, 'm-ed')}</div>
      <b class="m-am num">${money(Number(f.amount) || 0)} <i>ج.م</i></b>
      <span class="m-st tag${st.cls || ''}">${(st.cls === ' ok' && st.txt.indexOf(' · ') > 0) ? (st.txt.split(' · ')[0] + '<i class="m-sub">' + st.txt.split(' · ')[1] + '</i>') : st.txt}</span>
    </div>`;
}
/* v368: تفاصيل البند العادي — بتفتح جوه الشاشة زي الجمعية والباقة */
function fxcPlnBody(f){
  const ed = S.fixEdit === f.id; /* v370: التعديل بالقلم بس */
  return `<div class="fxc-hd">
      <span class="fxc-ic">${expIconSvg(f.icon || expIconKey(f.name), 18)}</span>
      <b class="fxc-nm">${esc(f.name)}</b>
      <span class="fxc-amt2 num">${money(Number(f.amount) || 0)} <i>ج.م</i></span>
      ${expEdBtn('editFixed', f.id)}
    </div>
    <div class="fxc-ln"><s>يوم الدفع</s><div class="ctl">${ed ? [1, 5, 10, 15, 25].map(d => `<button class="fxc-p${d === fixPayDay(f) ? ' on' : ''}" type="button" data-act="fixDay" data-id="${esc(f.id)}" data-d="${d}">${d}</button>`).join('') : `<b>${fixPayDay(f)}</b>`}</div></div>
    <div class="fxc-ln"><s>الجاية</s><div class="ctl"><b>${fixDayText(fixNextPay(f))}</b></div></div>
    ${ed ? fixInlineHTML(f) : ''}`;
}
function expFixedCardsHTML(){
  const D = expData();
  const total = Number(D.fx) || 0;
  const jams = fixJamList(), pkgs = fixPkgList(), plain = fixPlainList();
  const jid = jams.some(f => f.id === S.jamSel) ? S.jamSel : (jams[0] ? jams[0].id : '');
  const pid = pkgs.some(f => f.id === S.pkgSel) ? S.pkgSel : (pkgs[0] ? pkgs[0].id : '');
  const all = (DB.fixed || []).filter(f => f && f.name);
  const op = all.filter(f => f.id === S.fixOpen)[0];
  return `<div class="fxc">
    <div class="fxc-sec"><b>الثابتة</b></div>
    ${all.length ? `<div class="fxc-grid three">${all.map(fixMiniCard).join('')}</div>` : '<div class="empty">مفيش بنود ثابتة</div>'}
    ${(() => {
      if (!op) return '';
      const kd = fixKind(op);
      const body = kd === 'jam' ? fxcJamBody(op) : (kd === 'pkg' ? fxcPkgBody(op) : fxcPlnBody(op));
      return `<div class="fxc-card">${body}</div>`;
    })()}
    <div class="fxc-tot"><span>إجمالي الثابتة</span><b class="num">${money(total)} <i>ج.م</i></b></div>
  </div>`;
}
/* آخر دفعة للباقة — تقويم زي باقي التطبيق */
function pkgLastSheet(id){
  const f = (DB.fixed || []).filter(x => x.id === id)[0];
  if (!f) return;
  const cur = pkgLast(f) || todayISO();
  return modal('آخر دفعة', `
    <div class="field"><label>تاريخ آخر دفعة</label>${dateFieldHTML('last', cur)}</div>
    <div class="field" style="margin-bottom:0"><label>المدة</label><div class="fxc-seg">${[28, 30].map(d => `<button type="button" class="${d === pkgDur(f) ? 'on' : ''}" data-act="pkgDur" data-id="${esc(f.id)}" data-d="${d}">${d} يوم</button>`).join('')}</div></div>`,
    v => {
      const iso = String(v.last || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) { toast('اختار التاريخ'); return false; }
      if (!f.pkg || typeof f.pkg !== 'object') f.pkg = {};
      f.pkg.last = iso;
      saveDB(); refreshExpKeep(); keepExpSoon(); toast('تمام');
    }, 'حفظ');
}
/* قفل أي مودال بيقفل كل الشيتات — بنرجّع شاشة الثابتة بعدها */
function keepExpSoon(){ setTimeout(() => { try { reopenExpSheet(); } catch(e){}; try { fitVxPanel(); } catch(e){} }, 40); setTimeout(() => { try { fitVxPanel(); } catch(e){} }, 220); }
/* v378: كارت المشتريات بيتظبط على المساحة الظاهرة — البنود بس اللي بتتحرك */
function fitVxPanel(){
  const c = document.querySelector('.vx-fix');
  if (!c) return;
  const body = document.getElementById('expBody');
  if (!body) return;
  const br = body.getBoundingClientRect(), cr = c.getBoundingClientRect();
  const off = cr.top - br.top;
  if (off > 14) body.scrollTop += (off - 10);
  const avail = body.clientHeight - 22;
  c.style.maxHeight = Math.max(200, Math.min(avail, window.innerHeight - 170)) + 'px';
}
function refreshExpKeep(){
  const b = document.getElementById('expBody');
  if (!b) return;
  const y = b.scrollTop;
  b.innerHTML = expSheetBodyHTML();
  b.scrollTop = y;
}

/* ===== v372: المتغيرة زي الثابتة — دوسة على البند عرض بس، والتعديل بالقلم ===== */
function varEntriesOf(v){
  if (!v) return [];
  const out = [];
  if (Number(v.amount)) out.push({ id: '', name: v.name, amount: Number(v.amount) || 0, date: v.date || '' });
  (v.items || []).forEach(it => out.push({ id: it.id, name: it.name || v.name, amount: Number(it.amount) || 0, date: it.date || v.date || '' }));
  return out.sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
/* v402: الرجوع من شيت إضافة المبلغ بيرجّع قايمة بنود المشتريات مش شاشة المصاريف */
function backToPurchList(){ S.varOpen = 'grp'; S.varEdit = ''; try { render(); } catch(e){} }
function varEditHTML(v){
  const subs = Array.isArray(v.items) ? v.items : [];
  const rows = subs.map(it => `<div class="vx-erow" data-sid="${esc(it.id)}">
      <input class="input vx-ei" data-f="name" value="${esc(it.name || '')}" placeholder="الاسم">
      <input class="input vx-ea" type="text" inputmode="decimal" data-f="amount" value="${esc(it.amount || '')}">
      <button class="vx-ed" type="button" data-act="varEntDel" data-id="${esc(v.id)}" data-sid="${esc(it.id)}" aria-label="حذف">✕</button>
    </div>`).join('');
  return `<div class="fxc-edit">
      <div class="fxc-edit-h"><b>تعديل البند</b><button type="button" class="fxc-x" data-act="varInlineClose" aria-label="قفل">✕</button></div>
      <div class="field"><label>الاسم</label><input class="input" data-mk="name" value="${esc(v.name)}"></div>
      <div class="field"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount" value="${esc(v.amount || '')}"></div>
      <div class="fxc-ln"><s>الإجمالي</s><div class="ctl"><b class="num g">${money(varEntryIn(v, null, null))} ج.م</b></div></div>
      ${rows ? `<div class="vx-list vx-elist">${rows}</div>` : ''}
      <div class="vx-addrow">
        <input class="input vx-ea" type="text" inputmode="decimal" data-varadd="${esc(v.id)}" placeholder="مبلغ تضيفه">
        <button class="fxc-p two" type="button" data-act="varEntAdd" data-id="${esc(v.id)}">أضف</button>
      </div>
      <div class="fxc-ln"><s>التذكير</s><div class="ctl">${remBell('v:' + v.id)}</div></div>
      <div class="btn-row" style="margin-top:10px">
        <button class="btn" type="button" data-act="varInlineSave" data-id="${esc(v.id)}">حفظ</button>
        <button class="btn ghost del-btn" type="button" data-act="varInlineDel" data-id="${esc(v.id)}">حذف</button>
      </div>
    </div>`;
}
function varMiniCard(it){
  const rid = it.act === 'purchGroup' ? 'grp' : (it.id || '');
  const open = S.varOpen === rid;
  /* v376: مفيش تاريخ على الكارت — بس عدد البنود أو علامة تذكير */
  let sub = '', medDue = false;
  if (it.act === 'purchGroup') { const n0 = purchItemsAll().length; sub = n0 + (n0 === 1 ? ' بند' : ' بنود'); }
  else {
    const v = (DB.variable || []).filter(x => x.id === it.id)[0];
    const n = (v && Array.isArray(v.items)) ? v.items.length : 0;
    const rem = (DB.reminders || {})['v:' + it.id];
    if (isMed(v)) { sub = medSub(v); const ml = medLeft(v); medDue = (ml !== null && ml <= 2); }
    else if (n > 1) sub = n + ' بنود';
    else if (rem && rem.on && rem.date) sub = 'تذكير';
  }
  return `<div class="fxc-mini var${open ? ' on' : ''}" data-act="varOpen" data-id="${esc(rid)}" role="button">
      <div class="m-top"><span class="m-nm">${esc(it.name)}</span>
        ${it.act === 'purchGroup' ? '' : expEdBtn('varEditOpen', it.id || '', 'm-ed')}</div>
      <b class="m-am num">${money(Number(it.amount) || 0)} <i>ج.م</i></b>
      ${sub ? `<span class="m-st ${medDue ? 'warn' : 'off'}">${esc(sub)}</span>` : ''}
    </div>`;
}
function varDetailsHTML(it){
  if (it.act === 'purchGroup') {
    const list = purchItemsAll().slice().sort(varByOrd);
    const rows = list.map(x => {
      const n = (x.items || []).length;
      return `<div class="vx-ent vx-ent-tap" data-act="varOpen" data-id="${esc(x.id)}">
        <s>${esc(purchNameOf(x))}</s>
        ${n > 1 ? `<em class="num">${n} بنود</em>` : ''}
        <b class="num">${money(varEntryIn(x, null, null))} <i>ج.م</i></b>
        <button class="vx-plus" type="button" data-act="purchAddAmt" data-id="${esc(x.id)}" aria-label="أضف مبلغ">+</button>
        ${expEdBtn('varEditOpen', x.id, 'vx-ed2')}
      </div>`;
    }).join('');
    /* v378: الكارت ثابت والبنود بس هي اللي بتتحرك جواه */
    return `<div class="vx-card vx-fix"><div class="vx-h"><b>المشتريات</b><span>${list.length} ${list.length === 1 ? 'بند' : 'بنود'}</span></div>
      <div class="vx-list vx-scroll">${rows || '<div class="empty">مفيش مشتريات</div>'}</div></div>`;
  }
  const id = it.id || '';
  const v = id ? (DB.variable || []).filter(x => x.id === id)[0] : null;
  if (!v) return '';
  const ed = S.varEdit === id;
  const ents = varEntriesOf(v);
  const rem = (DB.reminders || {})['v:' + id];
  const rows = [];
  rows.push(`<div class="fxc-ln"><s>المبلغ</s><div class="ctl"><b class="num">${money(varEntryIn(v, null, null))} ج.م</b></div></div>`);
  /* v379: «أضف مبلغ» ظاهر جوه البند على طول — إضافة مش تعديل */
  const addRow = `<div class="vx-addrow"><input class="input vx-ea" type="text" inputmode="decimal" data-varadd="${esc(v.id)}" placeholder="مبلغ تضيفه"><button class="fxc-p two" type="button" data-act="varEntAdd" data-id="${esc(v.id)}">أضف</button></div>`;
  if (rem && rem.on && rem.date) rows.push(`<div class="fxc-ln"><s>التذكير</s><div class="ctl"><b>${dmy(rem.date)}</b></div></div>`);
  /* v376: مفيش تاريخ ظاهر — لا في الكارت ولا هنا */
  const list = (v.items || []).length
    ? `<div class="vx-list">${ents.map(e => `<div class="vx-ent"><s>${esc(e.name || v.name)}</s><b class="num">${money(e.amount)} <i>ج.م</i></b></div>`).join('')}</div>`
    : '';
  /* v377: رأس الكارت بقلم — عشان البنود اللي جوه «المشتريات» تتعدل برضه */
  const head = `<div class="vx-hd"><b class="vx-nm">${esc(v.name)}</b>
      <button class="fxc-ed vx-ed2" type="button" data-act="varEditOpen" data-id="${esc(v.id)}" aria-label="تعديل">${IC_PENCIL}</button></div>`;
  /* v377: وقت التعديل بيبان الفورم بس — أبسط وأنضف */
  if (ed) return `<div class="fxc-card vx-card">${head}${varEditHTML(v)}</div>`;
  /* عرض: المبلغ + الإضافة + البنود */
  return `<div class="fxc-card vx-card">${head}${rows.join('')}${isMed(v) ? medBoxHTML(v) : ''}${addRow}${list}</div>`;

}
/* شيت المصاريف في الشكل الجديد (صفحة واحدة): تابات ثابتة/متغيرة وقايمة بنود */
function expSegSheetHTML(){
  const { D, fix, vr } = expItemsSorted();
  const seg = (S.seg === 'fixed') ? 'fixed' : 'var';
  if (seg === 'fixed') return expFixedCardsHTML();
  const rows = vr;
  const total = seg === 'fixed' ? (Number(D.fx) || 0) : (Number(D.vr) || 0);
  /* v375: المتغيرة بقت كروت صغيرة زي الثابتة — ٣ في السطر */
  const opId = S.varOpen || '';
  let op = rows.filter(it => (it.act === 'purchGroup' ? 'grp' : (it.id || '')) === opId)[0];
  if (!op && opId && opId !== 'grp') {
    const vv = (DB.variable || []).filter(x => x.id === opId)[0];
    if (vv) op = { act: 'purchSheet', id: vv.id, name: vv.name, amount: varEntryIn(vv, null, null), details: [] };
  }
  return `<div class="exS">
    <div class="exS-tot"><span>إجمالي المتغيرة</span><b class="num">${money(total)} <i>ج.م</i></b></div>
    ${rows.length ? `<div class="fxc-grid three">${rows.map(varMiniCard).join('')}</div>` : '<div class="empty">مفيش بنود</div>'}
    ${op ? varDetailsHTML(op) : ''}
    ${op ? '' : '<button class="exS-add" type="button" data-act="addVar">+ مصروف جديد</button>'}
  </div>`;
}
function expSheetBodyHTML(){
  const ex = expVariant();
  if (ex === 'G' || ex === 'H' || ex === 'I') return expSegSheetHTML();
  return expensesHTML();
}
function openExp(noPush){
  const old = document.getElementById('expSheet');
  if (old) old.remove();
  S.seg = S.seg || 'var';
  S.expWasOpen = true;
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'expSheet';
  wrap.innerHTML = `
    <div class="drawer-bg"></div>
    <div class="sheet log-sheet exp-sheet">
      <div class="log-top">
        <div class="sheet-h">المصاريف</div>
        <div class="lt-acts">
          <button class="exp-ed${S.expEdit ? ' on' : ''}" type="button" data-act="expEditToggle" aria-label="تعديل البنود">${IC_PENCIL}</button>
          <button class="x" data-act="closeExp">✕</button>
        </div>
      </div>
      <div class="log-body" id="expBody">${expSheetBodyHTML()}</div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
  if (!noPush) { S.expScroll = 0; sheetHistoryPush(); }
}
/* مكان التنزيل في شاشة المصاريف بيفضل زي ما هو */
function expScrollSave(){ const b = document.getElementById('expBody'); if (b) S.expScroll = b.scrollTop; }
function expScrollRestore(){ const b = document.getElementById('expBody'); if (b && typeof S.expScroll === 'number') b.scrollTop = S.expScroll; }
/* أي حفظ جوه شاشة الثابتة: الشاشة تفضل مفتوحة زي ما هي */
function reopenExpSheet(){ if (S.seg && !document.getElementById('expSheet')) { openExp(true); expScrollRestore(); } }
function closeExp(){ const w = document.getElementById('expSheet'); if (!w) return; S.expWasOpen = false; S.expScroll = 0; S.expEdit = false; w.remove(); sheetHistoryPop(); }
function refreshExp(){
  const b = document.getElementById('expBody');
  if (!b) return;
  /* من غير ما نرجّعه لأول الشاشة */
  const y = b.scrollTop;
  b.innerHTML = expSheetBodyHTML();
  b.scrollTop = y;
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
  sheetHistoryPush();
}
function closePeriodSheet(){ const w = document.getElementById('periodSheet'); if (!w) return; w.remove(); sheetHistoryPop(); }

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
      ${dateFieldHTML('', it.date || todayISO(), 'id="dsDate"')}
    </div>`;
  wrap._item = it;
  document.getElementById('app').appendChild(wrap);
  sheetHistoryPush();
}
/* ===== تقويم صغير لاختيار يوم في خانة التاريخ ===== */
let DATE_TARGET = null;
function openDatePick(input){
  DATE_TARGET = input || null;
  const iso = (input && input.dataset && input.dataset.iso) || todayISO();
  const base = isoFromDMY(iso) || todayISO();
  const dt = new Date(base + 'T00:00:00');
  S.dpY = dt.getFullYear(); S.dpM = dt.getMonth();
  const old = document.getElementById('datePick');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'datePick';
  document.getElementById('app').appendChild(wrap);
  paintDatePick();
  sheetHistoryPush();
}
function paintDatePick(){
  const wrap = document.getElementById('datePick');
  if (!wrap) return;
  const y = S.dpY, m = S.dpM;
  const sel = (DATE_TARGET && DATE_TARGET.dataset) ? (isoFromDMY(DATE_TARGET.value) || DATE_TARGET.dataset.iso || '') : '';
  const cells = calCells(y, m);
  wrap.innerHTML = `
    <div class="drawer-bg" data-act="dpClose"></div>
    <div class="sheet dp-sheet">
      <div class="log-top">
        <div class="sheet-h">اختار التاريخ</div>
        <button class="x" data-act="dpClose">✕</button>
      </div>
      <div class="cal-head">
        <button class="cal-nav" data-act="dpPrev">‹</button>
        <b>${AR_MONTHS[m]} ${y}</b>
        <button class="cal-nav" data-act="dpNext">›</button>
      </div>
      <div class="cal-dow">${AR_DOW.map(w => `<span>${w}</span>`).join('')}</div>
      <div class="cal-grid">
        ${cells.map(c => c ? `<button class="cal-d ${c === sel ? 'end in' : ''} ${c === todayISO() ? 'today' : ''}" data-act="dpPick" data-date="${c}">${Number(c.slice(8))}</button>` : '<span class="cal-d"></span>').join('')}
      </div>
      <div class="per-foot"><button class="btn ghost" data-act="dpToday">النهاردة</button></div>
    </div>`;
}
function closeDatePick(){
  const w = document.getElementById('datePick');
  if (!w) return;
  w.remove();
  sheetHistoryPop();
}
function dpSet(iso){
  const t = DATE_TARGET;
  if (t && iso) {
    t.value = dmy(iso);
    t.dataset.iso = iso;
    t.dispatchEvent(new Event('change', { bubbles: true }));
  }
  DATE_TARGET = null;
  closeDatePick();
}
function closeExpDate(){
  const w = document.getElementById('dateSheet'); if (!w) return; w.remove(); sheetHistoryPop();
  if (location.hash.indexOf('#/expenses') === 0 || location.hash.indexOf('#/result') === 0) render();
}
function refreshLog(){ const b = document.getElementById('logBody'); if (b) b.innerHTML = logRowsHTML(); }

/* ================= اليوم ================= */
/* آخر نهاية يوم مسجّلة قبل التاريخ ده. لو مفيش، فاضي */
/* عداد العربية في يوم معين: نهاية اليوم لو مسجل، وإلا نهاية آخر يوم قبله */
function odoAtDate(date){
  const d0 = String(date || '');
  if (!d0) return carOdo();
  const hit = (DB.days || []).filter(x => x && x.date === d0 && x.end !== '' && x.end != null)[0];
  if (hit) return Number(hit.end) || 0;
  const e0 = lastEndKm(d0);
  return e0 === '' ? carOdo() : (Number(e0) || 0);
}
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
  if (!last) return { date: today, start:'', end:'', uber:'', gasPaid:'', gasKm:'', _startAuto:false };
  /* لسه في نفس اليوم اللي اتسجل: يفتح ببياناته زي ما هي بدل ما يفتح يوم جديد فاضي */
  if (last.date >= today) {
    return { date:last.date, start:last.start, end:last.end, uber:last.uber, gasPaid:last.gasPaid, gasKm:last.gasKm || '', _startTouched:true };
  }
  const start = (last.end === '' || last.end == null) ? '' : last.end;
  return { date: today, start, end:'', uber:'', gasPaid:'', gasKm:'', _startAuto: start !== '' };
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
        <div class="muted small" style="line-height:1.75">نزّل نسخة إكسل للشهر اللي قفلته</div>
      </div>
      <div class="btn-row" style="margin-top:6px">
        <button class="btn" data-act="exportClosed" data-from="${rng.from}" data-to="${rng.to}">تنزيل نسخة الشهر</button>
        <button class="btn ghost" data-act="closeModal">بعدين</button>
      </div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
  sheetHistoryPush();
}
function daySheet(date){
  const d = DB.days.find(x => x.date === date);
  /* مفيش يوم مسجل بالتاريخ ده: بنفتح شيت فاضي وبنسجله أول ما يحفظ */
  const rec = d ? { date:d.date, start:d.start, end:d.end, uber:d.uber, gasPaid:d.gasPaid }
                : { date: date || todayISO(), start: '', end: '', uber: '', gasPaid: '' };
  const isNew = !d;
  return modal((isNew ? 'سجّل يوم ' : 'تعديل يوم ') + dmy(rec.date), `
    <div class="date-row"><span class="lbl">التاريخ</span>${dateFieldHTML('', rec.date, 'data-mk="date"')}</div>
    <div class="grid2">
      <div class="field"><label>بداية اليوم (كم)</label><input class="input" type="text" inputmode="numeric" value="${fmtOdo(rec.start)}" data-mk="start" placeholder="0"></div>
      <div class="field"><label>نهاية اليوم (كم)</label><input class="input" type="text" inputmode="numeric" value="${fmtOdo(rec.end)}" data-mk="end" placeholder="0"></div>
    </div>
    <div class="field" style="margin-bottom:0"><label>إجمالي أوبر</label><input class="input" type="text" inputmode="decimal" value="${rec.uber}" data-mk="uber" placeholder="0"></div>`,
    v => {
      const st = numv(v.start), en = numv(v.end);
      if (v.start === '' || v.end === '' || !(en > st)) { toast('كمّل بداية ونهاية اليوم'); return false; }
      const target = v.date || rec.date;
      if (isNew) {
        DB.days.push({ id: uid('d'), date: target, start: st, end: en, uber: numv(v.uber) || 0, gasPaid: 0 });
        DB.days.sort((a,b) => a.date < b.date ? -1 : 1);
        saveDB(); closeModal(); toast('اتسجل يوم ' + dmy(target) + ' ✓'); render();
        return;
      }
      const i = DB.days.findIndex(x => x.date === rec.date);
      if (i < 0) return;
      /* الغاز والبنزين بيتعدلوا من شيت التفويلة بس — بنسيب اللي متسجل زي ما هو */
      DB.days[i] = Object.assign({}, DB.days[i], { date: target, start: st, end: en, uber: numv(v.uber) || 0 });
      /* لو اللي اتعدل هو يوم النهاردة نفسه: بار اليوم يفضل مطابق — غير كده ملموسش */
      if (target === todayISO() && S.draft && S.draft.date === target) {
        S.draft = { date: target, start: st, end: en, uber: numv(v.uber) || 0, gasPaid: numv(rec.gasPaid) || 0, _startTouched: true };
      }
      saveDB(); render(); toast('اتحفظ ✓');
    }, 'حفظ',
    () => { confirmSheet('احذف يوم ' + dmy(rec.date) + '؟', () => { DB.days = DB.days.filter(x => x.date !== rec.date); saveDB(); render(); toast('اتشال'); }); });
}
/* ===== الغاز والبنزين: زرار لكل نوع + رصيد البنزين ===== */
const PETROL_POT_FROM = '2026-12-16';   /* رصيد البنزين بيبدأ من صفر يوم الأربع 16/12 */
const GAS_PICKS = [{ k: 'gas1', t: 'تفويلة ١' }, { k: 'gas2', t: 'تفويلة ٢' }, { k: 'petrol', t: 'بنزين' }];
const GAS_ICON = {
  gas1: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="6.5" width="11" height="14" rx="3.4"/><path d="M10 6.5V4.2h4v2.3"/><path d="M9.4 11.4h5.2"/></svg>',
  gas2: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="6.5" width="11" height="14" rx="3.4"/><path d="M10 6.5V4.2h4v2.3"/><path d="M9.4 11.4h5.2"/></svg>',
  petrol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V5.5A1.5 1.5 0 0 1 6.5 4h6A1.5 1.5 0 0 1 14 5.5V21"/><path d="M4 21h11"/><path d="M14 10h2.5a2 2 0 0 1 2 2v4.5a1.7 1.7 0 0 0 3.4 0V9.4L19 6.4"/><path d="M7.5 8.5h4"/></svg>'
};
function gasAmountOn(iso, kind, pend){
  if (pend && pend.date === iso && pend.kind === kind) return numv(pend.amount) || 0;
  const f = fuelFind(iso, kind);
  return f ? (numv(f.amount) || 0) : 0;
}
/* المدفوع غاز في اليوم = غاز ١ + غاز ٢. لو اليوم مالوش صفوف غاز بنستخدم المبلغ القديم gasPaid */
function gasPaidOn(iso, pend){
  const rows = (DB.fuel || []).filter(f => (f.date || '') === String(iso) && (fuelKindOf(f) === 'gas1' || fuelKindOf(f) === 'gas2'));
  const pendGas = pend && pend.date === iso && (pend.kind === 'gas1' || pend.kind === 'gas2');
  if (!rows.length && !pendGas) {
    const day = (DB.days || []).filter(x => x.date === iso)[0];
    const draftSame = (S.draft && S.draft.date === iso) ? numv(S.draft.gasPaid) : 0;
    return Math.round((draftSame || (day ? numv(day.gasPaid) : 0) || 0) * 100) / 100;
  }
  return Math.round((gasAmountOn(iso, 'gas1', pend) + gasAmountOn(iso, 'gas2', pend)) * 100) / 100;
}
/* رصيد البنزين: بيبدأ من صفر 16/12، كل يوم بيضيف باقي الغاز (المسموح − المدفوع) وبيتخصم منه تفويلات البنزين */
function petrolPot(upToIso, pend){
  const end = upToIso || todayISO();
  if (end < PETROL_POT_FROM) return 0;
  let pot = 0;
  const seen = {};
  (DB.days || []).forEach(dd => { if (dd.date >= PETROL_POT_FROM && dd.date <= end) seen[dd.date] = dd; });
  /* اليوم اللي لسه مش محفوظ مبيتحسبش في الرصيد — الرصيد بيتوارث من آخر يوم محفوظ */
  const draftSaved = !!(S.draft && (DB.days || []).some(dd => dd.date === S.draft.date));
  if (S.draft && draftSaved && S.draft.date >= PETROL_POT_FROM && S.draft.date <= end) seen[S.draft.date] = S.draft;
  Object.keys(seen).forEach(k => {
    const c = calcDay(seen[k]);
    pot += (numv(c.fuel) || 0) - gasPaidOn(k, pend);
  });
  let usedPend = false;
  (DB.fuel || []).forEach(f => {
    if (fuelKindOf(f) !== 'petrol') return;
    const d0 = String(f.date || '');
    if (d0 < PETROL_POT_FROM || d0 > end) return;
    if (pend && pend.kind === 'petrol' && pend.date === d0) {
      if (!usedPend) { pot -= numv(pend.amount) || 0; usedPend = true; }
      return;
    }
    pot -= numv(f.amount) || 0;
  });
  if (pend && pend.kind === 'petrol' && !usedPend && pend.date >= PETROL_POT_FROM && pend.date <= end) pot -= numv(pend.amount) || 0;
  return Math.round(pot * 100) / 100;
}
function gasDayForCalc(iso){
  if (S.draft && S.draft.date === iso) return S.draft;
  return (DB.days || []).filter(x => x.date === iso)[0] || { date: iso };
}
function gasFiguresHTML(iso, pend){
  const d0 = gasDayForCalc(iso);
  const c = calcDay({ date: iso, start: d0.start, end: d0.end, uber: d0.uber });
  const paid = gasPaidOn(iso, pend);
  /* شاشة اليوم بأرقام اليوم نفسه بس — الرصيد المتراكم مش بيتعرض هنا */
  const left = Math.round(((Number(c.fuel) || 0) - paid) * 100) / 100;
  return `<div class="gas-figs">
    <span class="gf"><i>تكلفة الغاز</i><b class="num" id="gFigCost">${money(c.fuel)}</b></span>
    <span class="gf"><i>المدفوع</i><b class="num" id="gFigPaid">${money(paid)}</b></span>
    <span class="gf"><i>الباقي</i><b class="num${left < 0 ? ' neg' : ''}" id="gFigLeft">${money(left)}</b></span>
  </div>`;
}
function gasBlockHTML(iso){
  const pick = S.fuelPick || '';
  const amt = gasAmountOn(iso, 'petrol');
  const cur = pick ? gasAmountOn(iso, pick) : 0;
  const field = pick ? `<div class="fp-open">
      <div class="fp-f"><label>المبلغ</label><input class="fp-in" id="fuelIn" type="text" inputmode="decimal" data-k="fuelAmount" value="${cur ? cur : ''}" placeholder="0"></div>
      <button class="fp-ok" data-act="fuelSave" type="button">تم</button>
    </div>` : '';
  return `<div class="gas-block"><div class="gb-title">بنزين</div><div class="gas-picks one">
      <button class="gp${pick === 'petrol' ? ' on' : ''}" data-act="fuelPick" data-kind="petrol" type="button">
        <span class="gp-ic">${GAS_ICON.petrol}</span>
        <span class="gp-n">بنزين</span>
        <b class="gp-v num" id="gv-petrol">${money(amt)}</b>
      </button>
    </div>${field}</div>`;
}
/* رقم التفويلة اللي قبلها وتاريخها — الحساب بيمشي منه */
function gasPrevHTML(iso, distTxt){
  const pv = fuelLastFill(iso);
  if (!pv) return `<div class="fp-prev" data-prevodo="0"><span class="fp-pl">مفيش تفويلة قبل كده</span></div>`;
  return `<div class="fp-prev" data-prevodo="${pv.odo}">
      <span class="fp-pl">آخر تفويلة</span>
      <b class="num fp-pv">${dmy(pv.date)} · ${money(pv.odo)} كم</b>
      <i class="fp-pd" id="fpDist">${distTxt || ''}</i>
    </div>`;
}
function paintGasFigures(){
  const iso = (S.draft && S.draft.date) || todayISO();
  const pend = (S.fuelPend && S.fuelPend.date === iso) ? S.fuelPend : null;
  const d0 = gasDayForCalc(iso);
  const c = calcDay({ date: iso, start: d0.start, end: d0.end, uber: d0.uber });
  const paid = gasPaidOn(iso, pend);
  const set = (id, txt, neg) => { const el = document.getElementById(id); if (!el) return; el.textContent = txt; if (neg !== undefined) el.classList.toggle('neg', !!neg); };
  set('gFigCost', money(c.fuel));
  set('gFigPaid', money(paid));
  const left = Math.round(((Number(c.fuel) || 0) - paid) * 100) / 100;
  set('gFigLeft', money(left), left < 0);
  if (pend) {
    const b = document.getElementById('gv-' + pend.kind);
    if (b) b.textContent = (numv(pend.amount) || 0) ? money(numv(pend.amount)) : '\u2014';
  }
}

function viewToday(){
  /* بعد نص الليل: الكارت اللي فوق يبدأ يوم جديد فاضي — إلا لو فاتح يوم من السجل بـ«عرض» */
  if (S.draft && S.draft.date && S.draft.date < todayISO() && !S.viewBack && !DB.days.some(x => x.date === todayISO())) S.draft = blankDay();
  if (!S.draft) S.draft = blankDay();
  /* لو خانة «غاز وبنزين مدفوع» فاضية واليوم محفوظ بمبلغ، بنعرضه بدل ما تبان فاضية */
  if (S.draft && !numv(S.draft.gasPaid)) {
    const rec0 = (DB.days || []).filter(x => x.date === S.draft.date)[0];
    if (rec0 && numv(rec0.gasPaid) > 0) S.draft.gasPaid = numv(rec0.gasPaid);
  }
  const d = S.draft;
  const c2 = calcDay(S.draft);
  const per = periodGet();
  viewEl.innerHTML = `
    ${backupReminderHTML()}
    ${S.viewBack ? `<div class="view-back"><button class="vb-back" data-act="viewBack" type="button"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg><span>رجوع</span></button><span class="vb-date num">${dmy(S.draft.date)} · ${dayName(S.draft.date)}</span><button class="vb-del" data-act="delDay" data-date="${S.draft.date}" type="button" aria-label="حذف اليوم"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 11v5M14 11v5"/></svg><span>حذف اليوم</span></button></div>` : ''}
    <div class="big-card day-hero">
      <div class="hero-top">
        <div class="hero-profit">
          <div class="k">صافي ربح اليوم</div>
          <div class="v"><span class="num">${money(c2.profit)}</span> <span class="egp">ج.م</span></div>
        </div>
        ${fuelRangeHTML()}
      </div>
      <div class="hero-grid">
        <div class="hc"><span>الكيلومترات</span><b class="num" id="cKm">${money(c2.km)}</b></div>
        <div class="hc"><span>إجمالي أوبر</span><b class="num" id="cUber">${money(d.uber||0)}</b></div>
        <div class="hc"><span>صيانة وزيوت</span><b class="num" id="cMaint">${money(c2.maintTotal)}</b></div>
      </div>
    </div>

    <div class="card">
      ${(!S.viewBack && S.draft.date && S.draft.date !== todayISO()) ? `<div class="day-other"><span>بتعدّل يوم <b class="num">${dmy(S.draft.date)}</b></span><button class="mini-chip" data-act="dayToday">النهاردة</button></div>` : ''}
      <div class="grid2">
        <div class="field"><label>بداية اليوم (كم)</label>
          <input class="input" type="text" inputmode="numeric" value="${fmtOdo(S.draft.start)}" data-k="start" placeholder="0"></div>
        <div class="field"><label>نهاية اليوم (كم)</label>
          <input class="input" type="text" inputmode="numeric" value="${fmtOdo(S.draft.end)}" data-k="end" placeholder="0"></div>
      </div>
      <div class="field" style="margin-bottom:0"><label>إجمالي أوبر</label>
        <input class="input" type="text" inputmode="decimal" value="${S.draft.uber}" data-k="uber" placeholder="0"></div>
      <button class="btn save-day" data-act="saveDay" style="margin-top:16px">حفظ اليوم</button>
    </div>

  `;
}

function refreshToday(){
  const d = S.draft, c = calcDay(d);
  const set = (id, v, color) => { const el = document.getElementById(id); if (!el) return; el.textContent = money(v); if (color) el.style.color = color; };
  set('cKm', c.km); set('cUber', Number(d.uber)||0); set('cFuel', c.fuel); set('cGas', c.gasPaid);
  const lv = fuelLeftView(c.fuel, c.gasPaid);
  set('cLeft', lv.value); set('cMaint', c.maintTotal);
  const lvL = document.getElementById('cLeftL'); if (lvL) lvL.textContent = lv.label;
  set('cCost', c.cost); set('cProfit', c.profit, c.profit >= 0 ? 'var(--paid)' : 'var(--red)');
  const big = document.querySelector('.big-card .v .num');
  if (big) big.textContent = money(c.profit);
  /* أرقام الغاز والبنزين بتتحدّث مع أي كتابة على طول */
  try { paintGasFigures(); } catch (e) {}
  /* شريط التفويلة بيتحدّث مع أي كتابة في عدّاد اليوم */
  try {
    const fsEl = document.querySelector('.fill-strip');
    if (fsEl) { const fh = fuelRangeHTML(); if (fh) fsEl.outerHTML = fh; else fsEl.remove(); }
  } catch (e) {}
}

function dayIsValid(d){
  return !!d && !!d.date && d.start !== '' && d.end !== '' && numv(d.end) > numv(d.start);
}
let _autoT = null;
function autosaveDay(){
  const d = S.draft;
  if (!dayIsValid(d)) return false;
  const rec = { date:d.date, start:numv(d.start), end:numv(d.end),
                uber:numv(d.uber)||0, gasPaid:numv(d.gasPaid)||0, gasKm:numv(d.gasKm)||0 };
  const i = DB.days.findIndex(x => x.date === d.date);
  const same = i >= 0 && JSON.stringify({ date:DB.days[i].date, start:DB.days[i].start, end:DB.days[i].end,
                    uber:DB.days[i].uber, gasPaid:DB.days[i].gasPaid, gasKm:DB.days[i].gasKm||0 }) === JSON.stringify(rec);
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


/* ================= أيقونات بنود المصاريف ================= */
const EXP_IC = {
  egg: '<path d="M4.2 12.6h15.6v5.6a1.6 1.6 0 0 1-1.6 1.6H5.8a1.6 1.6 0 0 1-1.6-1.6v-5.6Z"/><path d="M4.2 15.6h15.6"/><ellipse cx="9" cy="9.4" rx="2.4" ry="2.8"/><ellipse cx="15" cy="9.4" rx="2.4" ry="2.8"/>',
  milk: '<path d="M9.2 3h5.6v2.6l1.9 3v11.1a1.3 1.3 0 0 1-1.3 1.3H8.6a1.3 1.3 0 0 1-1.3-1.3V8.6l1.9-3V3Z"/><path d="M7.3 8.6h9.4"/><path d="M7.3 13h9.4"/>',
  yogurt: '<path d="M6.8 7.2h10.4l-1 11.6a1.6 1.6 0 0 1-1.6 1.5H9.4a1.6 1.6 0 0 1-1.6-1.5L6.8 7.2Z"/><path d="M5.6 7.2h12.8"/><path d="M9.4 11.6h5.2"/>',
  sweet: '<circle cx="12" cy="12" r="4.1"/><path d="M9.1 9.1 5.2 5.2M14.9 9.1l3.9-3.9M9.1 14.9l-3.9 3.9M14.9 14.9l3.9 3.9"/>',
  fruit: '<path d="M12 8.6c1.4-1.6 4.5-1.3 5.5 1.3 1 2.7-.4 6.9-2.4 8.5-1 .8-2.1.8-3.1 0-1 .8-2.1.8-3.1 0-2-1.6-3.4-5.8-2.4-8.5 1-2.6 4.1-2.9 5.5-1.3Z"/><path d="M12 8.6V6.4"/><path d="M12 6.4c.5-1.7 1.9-2.4 3.2-2.4"/>',
  seeds: '<path d="M4.2 11.4h15.6a7.8 7.8 0 0 1-15.6 0Z"/><circle cx="9.4" cy="8.2" r="1"/><circle cx="12.6" cy="6.8" r="1"/><circle cx="15.2" cy="8.4" r="1"/>',
  fuel: '<path d="M5 20V5.6A1.6 1.6 0 0 1 6.6 4h6.8A1.6 1.6 0 0 1 15 5.6V20"/><path d="M3.6 20h12.8"/><path d="M5 11.4h10"/><path d="M15 8.6h1.8a1.8 1.8 0 0 1 1.8 1.8v5.4a1.8 1.8 0 0 0 1.8 1.8"/>',
  wrench: '<path d="M14.6 6.4a3.5 3.5 0 0 1 4.9 4.9l-8.3 8.3a2 2 0 0 1-2.8-2.8l8.2-8.2"/><path d="M6.6 4.4 4.2 6.8l2.4 2.4 2.4-2.4-2.4-2.4Z"/>',
  bag: '<path d="M6.2 8h11.6l-1 11.6a1.4 1.4 0 0 1-1.4 1.3H8.6a1.4 1.4 0 0 1-1.4-1.3L6.2 8Z"/><path d="M9.2 8V6.6a2.8 2.8 0 0 1 5.6 0V8"/>',
  bread: '<path d="M3.4 13.2c0-2.7 3.8-4.8 8.6-4.8s8.6 2.1 8.6 4.8c0 2.7-3.8 4.6-8.6 4.6s-8.6-1.9-8.6-4.6Z"/><path d="M8.4 11.4l1.3 2.2M12 10.6l1.3 2.4M15.6 11.4l1.3 2.2"/>',
  sandwich: '<path d="M4 9.2c0-1.2 1-2.1 2.2-2.1h11.6c1.2 0 2.2.9 2.2 2.1v.9H4v-.9Z"/><path d="M4.4 12.3h15.2"/><path d="M4 14.6h16v1.6c0 1.2-1 2.1-2.2 2.1H6.2C5 18.3 4 17.4 4 16.2v-1.6Z"/>',
  receipt: '<path d="M6 3.4h12v17.2l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4V3.4Z"/><path d="M9 8h6M9 12h6"/>',
  home: '<path d="M4.2 10.4 12 4.2l7.8 6.2v8.4a1.4 1.4 0 0 1-1.4 1.4H5.6a1.4 1.4 0 0 1-1.4-1.4v-8.4Z"/>',
  bolt: '<path d="M13.2 3 6 13.2h4.4L10.8 21 18 10.8h-4.4L13.2 3Z"/>',
  phone: '<rect x="7" y="2.8" width="10" height="18.4" rx="2.2"/><path d="M10.6 18.6h2.8"/>',
  soap: '<rect x="4.4" y="9.4" width="15.2" height="9.4" rx="2.4"/><path d="M7.4 9.4V7.2a2 2 0 0 1 2-2h5.2a2 2 0 0 1 2 2v2.2"/><path d="M9.6 13.4h4.8"/>',
  cafe: '<path d="M4.6 8.6h12v6.2a4 4 0 0 1-4 4H8.6a4 4 0 0 1-4-4V8.6Z"/><path d="M16.6 10.2h1.8a2 2 0 0 1 0 4h-1.8"/><path d="M4.2 21h13.2"/><path d="M8 5.2c0-.8.7-1.2.7-2M11.6 5.2c0-.8.7-1.2.7-2"/>',
  car: '<path d="M4.4 15.4h15.2v2.4a1 1 0 0 1-1 1h-1.2a1 1 0 0 1-1-1v-.8H7.6v.8a1 1 0 0 1-1 1H5.4a1 1 0 0 1-1-1v-2.4Z"/><path d="M5.6 15.4 7.4 9a1.6 1.6 0 0 1 1.5-1.1h6.2A1.6 1.6 0 0 1 16.6 9l1.8 6.4"/><path d="M7 12.4h10"/>',
  gift: '<rect x="3.8" y="9.6" width="16.4" height="4" rx="1.2"/><path d="M5.4 13.6h13.2v6a1.4 1.4 0 0 1-1.4 1.4H6.8a1.4 1.4 0 0 1-1.4-1.4v-6Z"/><path d="M12 9.6v11.4"/><path d="M12 9.6C10.4 6.4 8.6 5 7.4 6.2c-1.2 1.2.2 3 4.6 3.4Z"/><path d="M12 9.6c1.6-3.2 3.4-4.6 4.6-3.4 1.2 1.2-.2 3-4.6 3.4Z"/>',
  candy: '<circle cx="12" cy="12" r="3.6"/><path d="M8.6 10 5 7.6v8.8L8.6 14M15.4 10 19 7.6v8.8L15.4 14"/>',
  pill: '<rect x="3.6" y="9" width="16.8" height="6" rx="3" transform="rotate(-40 12 12)"/><path d="M9.4 9.4l5.2 5.2"/>',
  cart: '<circle cx="9.6" cy="19.4" r="1.5"/><circle cx="17" cy="19.4" r="1.5"/><path d="M3.4 4.4h2.4l2.4 10.6h10l2-7.4H7"/>',
  water: '<path d="M12 3.4c3.2 3.6 5.4 6.2 5.4 9.2A5.4 5.4 0 0 1 6.6 12.6c0-3 2.2-5.6 5.4-9.2Z"/><path d="M9.8 13.4a2.2 2.2 0 0 0 2.2 2.2"/>',
  tea: '<path d="M5.4 8.4h9.2v5.4a3.6 3.6 0 0 1-3.6 3.6H9a3.6 3.6 0 0 1-3.6-3.6V8.4Z"/><path d="M14.6 9.6h1.6a1.8 1.8 0 0 1 0 3.6h-1.6"/><path d="M4.6 20.4h12"/>',
  meat: '<path d="M14.6 4.6a5 5 0 0 1 3.4 8.4l-5.6 5.6a4.4 4.4 0 0 1-6.2-6.2l5.6-5.6a5 5 0 0 1 2.8-2.2Z"/><circle cx="10.4" cy="13.6" r="1.6"/>',
  veg: '<path d="M12 20.4c-4.2 0-6.8-3-6.8-6.6 0-3.8 3-7.4 6.8-7.4s6.8 3.6 6.8 7.4c0 3.6-2.6 6.6-6.8 6.6Z"/><path d="M12 6.4V3.6"/>',
  baby: '<circle cx="12" cy="9.2" r="5.2"/><path d="M12 4c.5-1.5 1.9-1.9 2.5-1.1"/><circle cx="10.1" cy="9.1" r=".75" fill="currentColor" stroke="none"/><circle cx="13.9" cy="9.1" r=".75" fill="currentColor" stroke="none"/><path d="M10.3 11.5c1 .85 2.4.85 3.4 0"/><path d="M6.4 20.4c1.5-2.7 3.4-3.9 5.6-3.9s4.1 1.2 5.6 3.9"/>',
};
const EXP_ICON_PICK = ['cart','veg','fruit','meat','bread','sandwich','egg','milk','yogurt','sweet','candy','baby','seeds','water','tea','cafe','soap','pill','car','gift','home','bolt','phone','fuel','wrench','bag','receipt'];
/* ================= v355: تعديل البند كله من شاشة واحدة ================= */
/* v356: منتقي شهر عربي بدل منتقي المتصفح الإنجليزي */
function monthFieldHTML(id, val, ph, attrs){
  const v = /^\d{4}-\d{2}$/.test(String(val || '')) ? String(val) : '';
  const txt = v ? jamMonthLabel(v) : (ph || 'اختار الشهر');
  const a = attrs ? ' ' + attrs : '';
  return `<button type="button" class="input mkm" data-act="mkMonthOpen" data-for="${id}" id="${id}Btn" data-iso="${esc(v)}">`
    + `<span class="mkm-t">${esc(txt)}</span>${IC_CAL}</button>`
    + `<input type="hidden" id="${id}" value="${esc(v)}" data-iso="${esc(v)}"${a}>`;
}
let MONTH_TARGET = null;
function openMonthPick(input){
  MONTH_TARGET = input || null;
  const cur = (input && input.dataset && input.dataset.iso) || '';
  const base = /^\d{4}-\d{2}$/.test(cur) ? cur : todayISO().slice(0, 7);
  S.mpY = Number(base.slice(0, 4)); S.mpM = Number(base.slice(5, 7)) - 1;
  const old = document.getElementById('monthPick');
  if (old) old.remove();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'monthPick';
  document.getElementById('app').appendChild(wrap);
  paintMonthPick();
  sheetHistoryPush();
}
function paintMonthPick(){
  const wrap = document.getElementById('monthPick');
  if (!wrap) return;
  const y = S.mpY;
  const sel = (MONTH_TARGET && MONTH_TARGET.dataset && MONTH_TARGET.dataset.iso) || '';
  wrap.innerHTML = `
    <div class="drawer-bg" data-act="mpClose"></div>
    <div class="sheet mp-sheet">
      <div class="log-top">
        <div class="sheet-h">اختار الشهر</div>
        <button class="x" data-act="mpClose">✕</button>
      </div>
      <div class="cal-head">
        <button class="cal-nav" data-act="mpPrev">‹</button>
        <b class="num">${y}</b>
        <button class="cal-nav" data-act="mpNext">›</button>
      </div>
      <div class="mp-grid">
        ${AR_MONTHS.map((nm, i) => {
          const mk = y + '-' + ('0' + (i + 1)).slice(-2);
          return `<button type="button" class="mp-m ${sel === mk ? 'on' : ''}" data-act="mpPick" data-mk="${mk}">${nm}</button>`;
        }).join('')}
      </div>
    </div>`;
}
function closeMonthPick(){
  const w = document.getElementById('monthPick');
  if (!w) return;
  w.remove();
  sheetHistoryPop();
}
function mpSet(mk){
  const t = MONTH_TARGET;
  if (t && /^\d{4}-\d{2}$/.test(String(mk || ''))) {
    t.value = mk;
    t.dataset.iso = mk;
    const btn = document.getElementById(t.id + 'Btn');
    if (btn) {
      btn.dataset.iso = mk;
      const sp = btn.querySelector('.mkm-t');
      if (sp) sp.textContent = jamMonthLabel(mk);
    }
    t.dispatchEvent(new Event('input', { bubbles: true }));
    t.dispatchEvent(new Event('change', { bubbles: true }));
  }
  MONTH_TARGET = null;
  closeMonthPick();
}
function mkPayChipsHTML(list){
  if (!list.length) return '<span class="mk-none">مفيش شهور قبض</span>';
  return list.map(mk => `<span class="mk-chip"><b>${jamMonthLabel(mk)}</b><i data-act="mkPayDel" data-m="${esc(mk)}" role="button" aria-label="شيل">\u2715</i></span>`).join('');
}
function mkPayListNow(){
  const hid = document.getElementById('mkPay');
  return String(hid && hid.value || '').split(',').filter(x => /^\d{4}-\d{2}$/.test(x)).sort();
}
function mkPayPaint(){
  const box = document.getElementById('mkPays');
  if (box) box.innerHTML = mkPayChipsHTML(mkPayListNow());
  mkRecalc();
}
/* «هتنتهي» / «تنتهي» بتتحدث وهي بيغيّر البداية أو عدد الشهور أو آخر دفعة */
function mkRecalc(){
  const out = document.getElementById('mkEnd');
  if (!out) return;
  const st = document.getElementById('mkStart');
  const mo = document.getElementById('mkMonths');
  const last = document.querySelector('#modalWrap [data-mk="last"]');
  if (st && mo) {
    const sm = String(st.value || '');
    const n = Math.round(Number(String(mo.value || '').replace(/[^\d]/g, '')) || 0);
    out.textContent = (/^\d{4}-\d{2}$/.test(sm) && n >= 1) ? jamMonthLabel(monthAdd(sm, n - 1)) : 'حدّد البداية والشهور';
    return;
  }
  if (last) {
    const iso = String(last.dataset.iso || '') || isoFromDMY(String(last.value || ''));
    const durEl = document.getElementById('mkDur');
    const dur = (String(durEl && durEl.value) === '28') ? 28 : 30;
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      const d = new Date(iso + 'T00:00:00');
      d.setDate(d.getDate() + dur);
      out.textContent = dmy(isoOf(d.getFullYear(), d.getMonth(), d.getDate()));
    } else out.textContent = 'حدّد آخر دفعة';
  }
}
/* v361: تعديل البند جوه الشاشة نفسها — مفيش شاشة منبثقة */
function fixInlineHTML(f){
  return `<div class="fxc-edit">
      <div class="fxc-edit-h"><b>تعديل البند</b><button type="button" class="fxc-x" data-act="fixInlineClose" aria-label="قفل">✕</button></div>
      ${fixEditHTML(f)}
      <div class="btn-row" style="margin-top:10px">
        <button class="btn" type="button" data-act="fixInlineSave" data-id="${esc(f.id)}">حفظ</button>
        <button class="btn ghost del-btn" type="button" data-act="fixInlineDel" data-id="${esc(f.id)}">حذف</button>
      </div>
    </div>`;
}
function applyFixEdit(f, v){
  if (!v.name) { toast('اكتب اسم البند'); return false; }
  if (!f.kind) f.kind = fixKind(f);
  f.name = v.name;
  f.amount = Number(v.amount) || 0;
  if (v.icon) f.icon = v.icon;
  const k = fixKind(f);
  if (k === 'jam') {
    const st = /^\d{4}-\d{2}$/.test(String(v.start || '')) ? String(v.start) : jamStart(f);
    const n = Math.round(Number(v.months) || 0);
    if (!(n >= 1 && n <= 60)) { toast('اكتب عدد الشهور (1 لـ 60)'); return false; }
    f.start = st;
    f.months = n;
    f.day = Number(v.day) || fixPayDay(f);
    if (!f.jam || typeof f.jam !== 'object') f.jam = {};
    const pays = String(v.pay || '').split(',').filter(x => /^\d{4}-\d{2}$/.test(x)).sort();
    if (pays.length) f.jam.pay = pays; else delete f.jam.pay;
    f.jam.end = monthAdd(st, n - 1);
    if (!f.date) f.date = st + '-01';
  } else if (k === 'pkg') {
    if (!f.pkg || typeof f.pkg !== 'object') f.pkg = {};
    f.pkg.dur = (Number(v.dur) === 28) ? 28 : 30;
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(v.last || ''))) f.pkg.last = String(v.last);
    f.pkg.rem = (['d1', 'd2', 'd0'].indexOf(String(v.rem)) >= 0) ? String(v.rem) : 'd2';
  } else {
    f.day = Number(v.day) || fixPayDay(f);
    f.date = v.date || f.date;
  }
  return true;
}
function fixEditHTML(f){
  const kind = fixKind(f);
  const day = fixPayDay(f);
  const nameRow = `<div class="field"><label>الاسم</label><input class="input" data-mk="name" value="${esc(f.name)}"></div>`;
  const amtRow = `<div class="field"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount" value="${esc(f.amount)}"></div>`;
  const dayRow = `<div class="field"><label>يوم الدفع</label>
      <div class="fxc-seg">${[1, 5, 10, 15, 25].map(d => `<button type="button" class="${d === day ? 'on' : ''}" data-act="mkDay" data-d="${d}">${d}</button>`).join('')}</div>
      <input type="hidden" data-mk="day" id="mkDay" value="${day}"></div>`;
  let mid = '';
  if (kind === 'jam') {
    const st = jamStart(f), n = jamMonthsCount(f);
    mid = dayRow
      + `<div class="grid2"><div class="field"><label>شهر البداية</label>${monthFieldHTML('mkStart', st, 'اختار الشهر', 'data-mk="start"')}</div>`
      + `<div class="field"><label>عدد الشهور</label><input class="input" type="number" inputmode="numeric" min="1" max="60" data-mk="months" id="mkMonths" value="${n}"></div></div>`
      + `<div class="field"><label>هتنتهي</label><div class="mk-end" id="mkEnd">${jamMonthLabel(monthAdd(st, n - 1))}</div></div>`
      + `<div class="field"><label>شهور القبض</label>
           <div class="mk-pays" id="mkPays">${mkPayChipsHTML(jamPayList(f))}</div>
           <div class="mk-addrow">${monthFieldHTML('mkPayNew', '', 'اختار الشهر')}<button type="button" class="fxc-p two" data-act="mkPayAdd">أضف شهر</button></div>
           <input type="hidden" data-mk="pay" id="mkPay" value="${jamPayList(f).join(',')}">
         </div>`;
  } else if (kind === 'pkg') {
    const dur = pkgDur(f), rem = pkgRem(f), last = pkgLast(f);
    const endIso = pkgEnd(f);
    mid = `<div class="field"><label>المدة</label>
        <div class="fxc-seg">${[28, 30].map(d => `<button type="button" class="${d === dur ? 'on' : ''}" data-act="mkDur" data-d="${d}">${d} يوم</button>`).join('')}</div>
        <input type="hidden" data-mk="dur" id="mkDur" value="${dur}"></div>`
      + `<div class="field"><label>آخر دفعة</label>${dateFieldHTML('last', last || todayISO())}</div>`
      + `<div class="field"><label>تنتهي</label><div class="mk-end" id="mkEnd">${endIso ? dmy(endIso) : 'حدّد آخر دفعة'}</div></div>`
      + `<div class="field"><label>التذكير</label>
           <div class="fxc-seg">${[['d1', 'قبل يوم'], ['d2', 'قبل يومين'], ['d0', 'يوم الخلاص']].map(o => `<button type="button" class="${o[0] === rem ? 'on' : ''}" data-act="mkRem" data-r="${o[0]}">${o[1]}</button>`).join('')}</div>
           <input type="hidden" data-mk="rem" id="mkRem" value="${rem}"></div>`;
  } else {
    mid = dayRow + `<div class="field"><label>التاريخ</label>${dateFieldHTML('date', f.date || todayISO())}</div>`;
  }
  const kindRow = `<div class="field"><label>النوع</label><div class="fxc-seg">${[['plain', 'عادي'], ['jam', 'جمعية'], ['pkg', 'باقة']].map(o => `<button type="button" class="${fixKind(f) === o[0] ? 'on' : ''}" data-act="fixKindSet" data-id="${esc(f.id)}" data-k="${o[0]}">${o[1]}</button>`).join('')}</div></div>`;
  /* v366: اختيار الأيقونة اتشال — الأيقونة بتيجي من النوع/الاسم تلقائي */
  return nameRow + amtRow + mid + kindRow;
}
function iconPickHTML(cur){
  return `<div class="field"><label>الأيقونة</label>
    <div class="ipick">${EXP_ICON_PICK.map(k => `<button type="button" class="ipick-b ${cur===k?'on':''}" data-act="pickExpIcon" data-k="${k}" aria-label="${k}">${expIconSvg(k,18)}</button>`).join('')}</div>
    <input type="hidden" data-mk="icon" value="${esc(cur||'')}">
  </div>`;
}
function expIconKey(name, fallback){
  const n = String(name || '').trim();
  const rules = [
    [/بيض/, 'egg'], [/لبن|حليب/, 'milk'], [/زبادي|زبادى/, 'yogurt'],
    [/فينو|عيش|خبز|فطير/, 'bread'],
    [/ساندوتش|سندوتش|توست|برجر|برغر/, 'sandwich'],
    [/حلو|حلويات|سكر|شوكولات|بسكويت|كيك/, 'sweet'],
    [/فاكه|فاكهه|موز|تفاح|برتقا|عنب|مانجا/, 'fruit'],
    [/^لب$|مكسرات|بذور|سمسم|فول|عدس/, 'seeds'],
    [/بنزين|وقود|غاز|سولار/, 'fuel'],
    [/صيان|إصلاح|اصلاح|ورشة|ميكانيك|زيت/, 'wrench'],
    [/إيجار|ايجار|سكن/, 'home'],
    [/كهرب|فاتورة/, 'bolt'],
    [/موبايل|تليفون|شحن|نت|زين|فودافون|اتصالات|أورنج|اورنج/, 'phone'],
    [/مسحوق|صابون|منظف|كلور|معجون|شامبو/, 'soap'],
    [/كافي|كافيه|قهوة|كوفي|استراحة/, 'cafe'],
    [/خروج|نزهة|فسحة|مواصلات|تاكسي|توصيل|بنزين العربية/, 'car'],
    [/زيارة|عزومة|عزيمة|هدية|هدايا|مناسبة/, 'gift'],
    [/كندة|بونبون|شيبسي|سناكس|مكسرات/, 'candy'],
    [/علاج|دوا|دواء|دكتور|صيدلية|روشتة|تحاليل/, 'pill'],
    [/مشتريات البيت|بقالة|سوبر ماركت|سوبرماركت|هايبر|جملة/, 'cart'],
    [/مياه|مياه الشرب|مياه معدنية/, 'water'],
    [/شاي|شاى/, 'tea'],
    [/باق[ةه]/, 'phone'],
    [/لحمة|لحم|فراخ|دجاج|سمك|كفتة/, 'meat'],
    [/خضار|خضرة|طماطم|بطاطس|بصل/, 'veg']
  ];
  for (let i = 0; i < rules.length; i++) if (rules[i][0].test(n)) return rules[i][1];
  return fallback || 'receipt';
}
function expIconSvg(k, sz){
  const p = EXP_IC[k] || EXP_IC.receipt;
  return '<svg viewBox="0 0 24 24" width="' + (sz || 18) + '" height="' + (sz || 18) + '" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>';
}

/* ================= المصاريف ================= */
function expPeriodTotal(){
  const per = expPeriod();
  const ranged = !!(per.from && per.to);   /* المصاريف بتتبع الشهر المختار في «اليوم» */
  return ranged ? (fixedIn(per.from, per.to) + varIn(per.from, per.to)) : (fixedTotal() + varTotal());
}
function monthKeyNow(){ const p = expPeriod(); const d = (p && p.from) ? p.from : todayISO(); return String(d).slice(0,7); }
function fixedPaid(f, mk){
  const list = Array.isArray(f.paidMonths) ? f.paidMonths : null;
  if (list) return list.indexOf(mk) >= 0;
  /* بيانات قديمة من غير سجل شهور: «مدفوع» بتتحسب على شهر تاريخه بس — الشهر الجديد يبدأ غير مدفوع */
  if (!f.paid) return false;
  const d = String(f.paidDate || f.date || '').slice(0, 7);
  return d ? d === mk : false;
}
function setFixedPaid(f, mk, on, onDate){
  if (!Array.isArray(f.paidMonths)) f.paidMonths = [];
  /* v393: بنسجل تاريخ التعليم نفسه لكل شهر */
  if (!f.paidDates || typeof f.paidDates !== 'object') f.paidDates = {};
  if (on) {
    const pick = /^\d{4}-\d{2}-\d{2}$/.test(String(onDate || '')) ? String(onDate) : '';
    f.paidDates[mk] = pick || f.paidDates[mk] || todayISO();
  } else { delete f.paidDates[mk]; }
  const i = f.paidMonths.indexOf(mk);
  if (on && i < 0) f.paidMonths.push(mk);
  if (!on && i >= 0) f.paidMonths.splice(i, 1);
  /* v362: الشهور دايمًا بترتيبها الزمني الحقيقي (الأقدم الأول) */
  f.paidMonths = f.paidMonths.filter(x => /^\d{4}-\d{2}$/.test(String(x))).sort();
  f.paid = on;
  saveDB();
}
function fixedSheet(id){
  const f = DB.fixed.find(x => x.id === id);
  if (!f) return;
  const mk = monthKeyNow();
  const paid = fixedPaid(f, mk);
  const j = jamOf(f);
  const jamBlock = isJam(f) ? `
    <div class="jam-box">
      <div class="jam-cell jam-tap" data-act="jamPick" data-id="${f.id}" data-which="pay"><span>هقبض في</span><b class="num jam-pays">${jamPayText(f)}</b></div>
      <div class="jam-cell jam-tap" data-act="jamPick" data-id="${f.id}" data-which="end"><span>هتنتهي في</span><b class="num">${jamMonthLabel(j.end)}</b></div>
      ${jamLeftText(j.end) ? `<div class="jam-left"><span>فاضل</span><b>${jamLeftText(j.end)}</b></div>` : ''}
    </div>` : '';
  const pencil = `<button class="sheet-edit" type="button" data-act="editFixed" data-id="${esc(f.id)}" aria-label="تعديل">`
    + '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 6.5l4 4"/></svg></button>';
  const mwF = modal(f.name, `
    <div class="pg-sum"><span>المبلغ الشهري</span><b class="num">${money(f.amount)} ج.م</b></div>
    <div class="pg-sum" style="margin-top:8px"><span>الشهر</span><b>${AR_MONTHS[Number(mk.slice(5,7))-1]} ${mk.slice(0,4)}</b></div>
    ${jamBlock}
    <div style="margin-top:12px"><button class="btn sm ${paid ? 'ghost' : 'soft'}" data-act="fixedPayToggle" data-id="${f.id}">${paid ? 'رجّعه لسه' : 'علّمه مدفوع ✓'}</button></div>
    `,
    null, 'تمام',
    () => { confirmSheet('احذف بند ' + esc(f.name) + '؟', () => { DB.fixed = DB.fixed.filter(x => x.id !== f.id); saveDB(); render(); toast('اتشال'); }); },
    pencil);
  tapTitleToEdit(document.getElementById('modalWrap'), 'editFixed', f.id);
  return mwF;
}


/* ================= v308: الجمعية — هقبض إمتى وهتنتهي إمتى ================= */
function isJam(f){ return !!(f && String(f.name || '').indexOf('جمعية') >= 0); }
function jamOf(f){ return (f && f.jam && typeof f.jam === 'object') ? f.jam : {}; }
/* شهور القبض: واحدة أو أكتر — بنقبل القديم اللي كان شهر واحد */
function jamPayList(f){
  const j = jamOf(f);
  let arr = j.pay;
  if (typeof arr === 'string') arr = [arr];
  if (!Array.isArray(arr)) return [];
  const seen = {};
  return arr.map(x => String(x || '')).filter(x => /^\d{4}-\d{2}$/.test(x) && !seen[x] && (seen[x] = 1)).sort();
}
function jamPayText(f){
  const l = jamPayList(f);
  /* كل شهر في سطر لوحده — أوضح من الفصل بعلامة وسط الأرقام */
  return l.length ? l.map(jamMonthLabel).join('<br>') : '\u2014';
}
function jamMonthLabel(mk){
  const s = String(mk || '');
  if (!/^\d{4}-\d{2}$/.test(s)) return '\u2014';
  const m = Number(s.slice(5, 7));
  return (AR_MONTHS[m - 1] || '') + ' ' + s.slice(0, 4);
}
function jamMonthsLeft(mk){
  const s = String(mk || '');
  if (!/^\d{4}-\d{2}$/.test(s)) return null;
  const now = todayISO();
  const ny = Number(now.slice(0, 4)), nm = Number(now.slice(5, 7));
  const ey = Number(s.slice(0, 4)), em = Number(s.slice(5, 7));
  return (ey * 12 + em) - (ny * 12 + nm) + 1;
}
function jamPickSheet(id, which){
  const f = (DB.fixed || []).filter(x => x.id === id)[0];
  if (!f) return;
  const j = jamOf(f);
  const had = dropModalDom();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'modalWrap';
  if (which === 'pay') {
    /* القبض: ممكن شهر واحد أو أكتر — بنضيف شهر شهر ونشيل اللي مش عايزه */
    const list = jamPayList(f);
    const chips = list.length
      ? list.map(mk => `<span class="jam-chip"><b>${jamMonthLabel(mk)}</b><i data-act="jamDelPay" data-id="${esc(id)}" data-mk="${esc(mk)}" role="button" aria-label="شيل">✕</i></span>`).join('')
      : '<span class="jam-empty">—</span>';
    wrap.innerHTML = `
      <div class="drawer-bg" data-act="closeModal"></div>
      <div class="sheet">
        <div class="sheet-h"><span>هقبض في</span><span class="rem-name">${esc(f.name)}</span><button class="sheet-x" data-act="closeModal" aria-label="قفل">✕</button></div>
        <div class="sheet-b">
          <div class="jam-chips">${chips}</div>
          <div class="rem-fld rem-fld-m"><span>الشهر</span>${monthFieldHTML('jamMonth', '', 'اختار الشهر')}</div>
          <div class="btn-row" style="margin-top:12px">
            <button class="btn" data-act="jamAddPay" data-id="${esc(id)}">أضف</button>
            <button class="btn ghost" data-act="closeModal">تمام</button>
          </div>
        </div>
      </div>`;
  } else {
    const cur = j.end || '';
    wrap.innerHTML = `
      <div class="drawer-bg" data-act="closeModal"></div>
      <div class="sheet">
        <div class="sheet-h"><span>هتنتهي في</span><span class="rem-name">${esc(f.name)}</span><button class="sheet-x" data-act="closeModal" aria-label="قفل">✕</button></div>
        <div class="sheet-b">
          <div class="rem-fld rem-fld-m"><span>الشهر</span>${monthFieldHTML('jamMonth', cur, 'اختار الشهر')}</div>
          <div class="btn-row" style="margin-top:12px">
            <button class="btn" data-act="jamSave" data-id="${esc(id)}" data-which="end">حفظ</button>
            <button class="btn ghost" data-act="jamClear" data-id="${esc(id)}" data-which="end">مسح</button>
          </div>
        </div>
      </div>`;
  }
  document.getElementById('app').appendChild(wrap);
  if (!had) sheetHistoryPush();
}
function jamAddPay(id){
  const f = (DB.fixed || []).filter(x => x.id === id)[0];
  if (!f) return;
  const el = document.getElementById('jamMonth');
  const val = el ? String(el.value || '') : '';
  if (!/^\d{4}-\d{2}$/.test(val)) return toast('اختار الشهر');
  const list = jamPayList(f);
  if (list.indexOf(val) < 0) list.push(val);
  list.sort();
  if (!f.jam || typeof f.jam !== 'object') f.jam = {};
  f.jam.pay = list;
  saveDB(); render(); jamPickSheet(id, 'pay');
}
function jamDelPay(id, mk){
  const f = (DB.fixed || []).filter(x => x.id === id)[0];
  if (!f || !f.jam) return;
  f.jam.pay = jamPayList(f).filter(x => x !== mk);
  if (!f.jam.pay.length) delete f.jam.pay;
  saveDB(); render(); jamPickSheet(id, 'pay');
}
function jamSave(id, which){
  const f = (DB.fixed || []).filter(x => x.id === id)[0];
  if (!f) return;
  const el = document.getElementById('jamMonth');
  const val = el ? String(el.value || '') : '';
  if (!/^\d{4}-\d{2}$/.test(val)) return toast('اختار الشهر');
  if (!f.jam || typeof f.jam !== 'object') f.jam = {};
  if (which === 'end') f.jam.end = val; else f.jam.pay = val;
  saveDB(); closeModal(); render(); toast('تمام');
}
function jamClear(id, which){
  const f = (DB.fixed || []).filter(x => x.id === id)[0];
  if (!f || !f.jam) return closeModal();
  if (which === 'end') delete f.jam.end; else delete f.jam.pay;
  saveDB(); closeModal(); render(); toast('اتشال');
}
function jamLeftText(mk){
  const n = jamMonthsLeft(mk);
  if (n === null) return '';
  if (n < 1) return 'خلصت';
  if (n === 1) return 'شهر واحد';
  if (n === 2) return 'شهرين';
  return n + ' شهور';
}
function jamNextPay(f){
  const l = jamPayList(f);
  if (!l.length) return '';
  const now = todayISO().slice(0, 7);
  for (let i = 0; i < l.length; i++) if (l[i] >= now) return l[i];
  return l[l.length - 1];
}
/* سطر واحد لكل جمعية: الاسم + أقرب شهر قبض + فاضل كام شهر. التفاصيل في شيت البند نفسه */
function jamCardHTML(){
  const rows = (DB.fixed || []).filter(isJam);
  if (!rows.length) return '';
  const lines = rows.map(f => {
    const nx = jamNextPay(f);
    const left = jamLeftText(jamOf(f).end);
    const now = nx && nx === todayISO().slice(0, 7);
    return `<button class="jam-line" data-act="fixedSheet" data-id="${esc(f.id)}">
      <span class="jam-n">${esc(f.name)}</span>
      <span class="jam-meta"><b class="num${now ? ' now' : ''}">${nx ? jamMonthLabel(nx) : '\u2014'}</b>${left ? `<i>${left}</i>` : ''}</span>
    </button>`;
  }).join('');
  return `<div class="jam-card">${lines}</div>`;
}

/* ================= v307: تذكير لكل مصروف ================= */
const BELL_SVG = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 8-3 8h18s-3-1-3-8"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
function remAll(){ if (!DB.reminders || typeof DB.reminders !== 'object') DB.reminders = {}; return DB.reminders; }
function remKeyOf(kind, id){ return (kind === 'fix' ? 'f:' : 'v:') + id; }
function remName(key){
  const k = String(key || ''), id = k.slice(2);
  if (k.slice(0, 2) === 'f:') { const f = (DB.fixed || []).filter(x => x.id === id)[0]; return f ? String(f.name || '') : ''; }
  const v = (DB.variable || []).filter(x => x.id === id)[0]; return v ? String(v.name || '') : '';
}
function remAmt(key){
  const k = String(key || ''), id = k.slice(2);
  if (k.slice(0, 2) === 'f:') { const f = (DB.fixed || []).filter(x => x.id === id)[0]; return f ? Number(f.amount) || 0 : 0; }
  const v = (DB.variable || []).filter(x => x.id === id)[0]; return v ? Number(v.amount) || 0 : 0;
}
/* الوقت بيتكتب 09:00 والتاريخ 25/12 — أرقام بس، مفيش حروف عربي في الوضع الإنجليزي */
function remClock(t){ const s = String(t || '09:00').split(':'); return (s[0] || '09') + ':' + (s[1] || '00'); }
function remWhen(r){ if (!r || !r.date) return ''; const d = String(r.date).split('-'); return (d[2] || '') + '/' + (d[1] || '') + ' · ' + remClock(r.time); }
function remActive(){
  const all = remAll();
  return Object.keys(all).filter(k => all[k] && all[k].on && all[k].date)
    .sort((a, b) => String(all[a].date + ' ' + (all[a].time || '09:00')).localeCompare(String(all[b].date + ' ' + (all[b].time || '09:00'))));
}
function remMillis(r){
  try { const d = new Date(String(r.date) + 'T' + remClock(r.time) + ':00'); return isNaN(d.getTime()) ? 0 : d.getTime(); } catch(e){ return 0; }
}
function remBody(key){ const n = remName(key), a = remAmt(key); return n + (a ? ' · ' + money(a) + ' ج.م' : ''); }
/* المزامنة مع الموبايل: بنبعت القايمة كلها مرة واحدة، والموبايل يمسح القديم ويركّب الجديد — مفيش إشعار مكرر */
function remSyncNative(){
  try {
    if (!window.AndroidNotify || typeof window.AndroidNotify.sync !== 'function') return;
    /* سطر لكل تذكير: key|at|title|body — الموبايل يمسح القديم ويركّب ده */
    const lines = remActive().map(k => [k, remMillis(remAll()[k]), 'مصاريفي', remBody(k)].join('|'));
    window.AndroidNotify.sync(lines.join('\n'));
  } catch(e){}
}
function remBell(key){
  const r = remAll()[key], on = !!(r && r.on && r.date);
  return '<span class="rem-bell' + (on ? ' on' : '') + '" data-act="remindSheet" data-key="' + esc(key) + '" role="button" aria-label="تذكير" title="' + (on ? remWhen(r) : '') + '">' + BELL_SVG + '</span>';
}
function remindSheet(key){
  const nm = remName(key) || 'بند';
  const r = remAll()[key] || {};
  const had = dropModalDom();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap'; wrap.id = 'modalWrap';
  wrap.innerHTML = `
    <div class="drawer-bg" data-act="closeModal"></div>
    <div class="sheet">
      <div class="sheet-h"><span>تذكير</span><span class="rem-name">${esc(nm)}</span><button class="sheet-x" data-act="closeModal" aria-label="قفل">✕</button></div>
      <div class="sheet-b">
        <div class="rem-toggle">
          <span>التذكير</span>
          <button class="sw${r.on ? ' on' : ''}" type="button" data-act="remSwitch" aria-pressed="${r.on ? 'true' : 'false'}"><i></i></button>
        </div>
        <label class="rem-fld"><span>اليوم</span><input type="date" id="remDate" value="${esc(r.date || todayISO())}"></label>
        <label class="rem-fld"><span>الساعة</span><input type="time" id="remTime" value="${esc(r.time || '09:00')}"></label>
        <div class="btn-row" style="margin-top:12px">
          <button class="btn" data-act="remSave" data-key="${esc(key)}">حفظ</button>
          ${r.on ? `<button class="btn ghost" data-act="remClear" data-key="${esc(key)}">إلغاء التذكير</button>` : `<button class="btn ghost" data-act="closeModal">إلغاء</button>`}
        </div>
      </div>
    </div>`;
  document.getElementById('app').appendChild(wrap);
  if (!had) sheetHistoryPush();
}
function remSave(key){
  const sw = document.querySelector('[data-act="remSwitch"]');
  const on = sw ? sw.classList.contains('on') : true;
  const dEl = document.getElementById('remDate'), tEl = document.getElementById('remTime');
  const d = dEl ? String(dEl.value || '') : '';
  const t = tEl ? String(tEl.value || '09:00') : '09:00';
  if (!on) { delete remAll()[key]; saveDB(); closeModal(); remSyncNative(); render(); return toast('اتشال'); }
  if (!d) return toast('اختار اليوم');
  remAll()[key] = { on: true, date: d, time: t, set: todayISO() };
  saveDB(); closeModal(); remSyncNative(); render(); toast('تمام');
}
function remClear(key){
  delete remAll()[key]; saveDB(); closeModal(); remSyncNative(); render(); toast('اتشال');
}
function remCardHTML(){
  const ks = remActive();
  if (!ks.length) return '';
  const rows = ks.slice(0, 4).map(k => {
    const r = remAll()[k];
    return `<button class="rem-row" data-act="remindSheet" data-key="${esc(k)}"><span class="rem-row-n">${esc(remName(k))}</span><b class="rem-row-t num">${remWhen(r)}</b></button>`;
  }).join('');
  return `<div class="rem-card"><div class="rem-card-h"><span>تذكيرات</span><b class="num">${ks.length}</b></div>${rows}</div>`;
}

function expData(){
  const per = expPeriod();
  const ranged = !!(per.from && per.to);
  const fx = ranged ? fixedIn(per.from, per.to) : fixedTotal();
  const vr = ranged ? varIn(per.from, per.to) : varTotal();
  const varRows = DB.variable.slice().sort(varByOrd);
  const purchRows = varRows.filter(inPurchCard);
  const otherRows = varRows.filter(v => !inPurchCard(v));
  const vAmt = v => (ranged ? varEntryIn(v, per.from, per.to) : varItemsTotal(v));
  const purchTotal = Math.round(purchRows.reduce((a, v) => a + vAmt(v), 0) * 100) / 100;
  return { per, ranged, fx, vr, varRows, purchRows, otherRows, vAmt, purchTotal };
}
function homeRoute(){ try { const ex = expVariant(); return (ex === 'G' || ex === 'H' || ex === 'I') ? '#/expenses' : '#/result'; } catch(e){ return '#/result'; } }
try{document.documentElement.dataset.font=(new URLSearchParams(location.search).get('nofont')==='1')?'old':'new';}catch(e){}
try{document.documentElement.dataset.totc=(new URLSearchParams(location.search).get('totc')||'1');}catch(e){}
function expVariant(){ try { return (new URLSearchParams(location.search).get('ex') || 'G').toUpperCase(); } catch(e){ return 'G'; } }
function expensesHTML(){
  const ex = expVariant();
  try { document.body.classList.toggle('sp-one', ex === 'G' || ex === 'H' || ex === 'I'); } catch(e){}
  if (ex === 'B') return expensesB();
  if (ex === 'C') return expensesC();
  if (ex === 'D') return expensesD();
  if (ex === 'E') return expensesE();
  if (ex === 'F') return expensesF();
  if (ex === 'G') return expensesG();
  if (ex === 'H') return expensesH();
  if (ex === 'I') return expensesI();
  return expensesA();
}
/* بار النسبة بين الثابت والمتغير — تحت الإجمالي على طول */
function splitBarHTML(fx, vr){
  const tot = Number(fx || 0) + Number(vr || 0);
  const pv = tot ? Math.round((Number(vr) || 0) / tot * 100) : 0;
  const pf = tot ? 100 - pv : 0;
  return `<div class="split">
    <div class="split-track"><i class="split-f" style="width:${pf}%"></i><i class="split-v" style="width:${pv}%"></i></div>
    <div class="split-legend">
      <span><i class="dot-f"></i>الثابتة <b class="num">${money(fx)}</b><em class="num">${pf}%</em></span>
      <span><i class="dot-v"></i>المتغيرة <b class="num">${money(vr)}</b><em class="num">${pv}%</em></span>
    </div>
  </div>`;
}
/* ============ A: الشكل القديم اللي متعوّد عليه + كارت الجمعية المختصر ============ */
function expensesA(){
  const D = expData();
  const fx = D.fx, vr = D.vr, purchRows = D.purchRows, otherRows = D.otherRows, purchTotal = D.purchTotal, vAmt = D.vAmt;
  const varTile = v => {
    const tv = vAmt(v), cnt = purchCount(v);
    return `<button class="pg-tile" data-act="purchSheet" data-id="${v.id}">
      ${remBell(remKeyOf('var', v.id))}
      <span class="pg-ic">${expIconSvg(v.icon || expIconKey(v.name, v.purch ? 'cart' : 'receipt'), 22)}</span>
      <span class="pg-n">${esc(v.name)}</span>
      <b class="num pg-v${tv ? '' : ' z'}">${tv ? money(tv) : '\u2014'}</b>
      ${cnt > 1 ? `<em class="pg-c">${cnt} مرات</em>` : ''}
    </button>`;
  };
  return `
    <div class="exp-sum">
      <div class="exp-sum-top"><span class="exp-sum-l">إجمالي مصاريف الفترة</span><b class="num exp-sum-v">${money(fx+vr)} <span class="egp">ج.م</span></b></div>
      <div class="exp-mini">
        <div class="exp-mini-r"><span class="exp-mini-t">المتغيرة</span><b class="num">${money(vr)}</b><em>${DB.variable.length} بند</em></div>
        <div class="exp-mini-r"><span class="exp-mini-t">الثابتة</span><b class="num">${money(fx)}</b><em>${DB.fixed.length} بند</em></div>
      </div>
    </div>
    ${jamCardHTML()}
    ${remCardHTML()}

    <div class="exp-sec-h">المتغيرة</div>
    <div class="card">
      ${(purchRows.length || otherRows.length) ? `<div class="pgrid">
        ${purchRows.length ? `<button class="pg-tile purch-tile" data-act="purchGroup">
          <span class="pg-ic">${IC_CART}</span>
          <span class="pg-n">مشتريات</span>
          <b class="num pg-v${purchTotal ? '' : ' z'}">${purchTotal ? money(purchTotal) : '\u2014'}</b>
          ${purchRows.length > 1 ? `<em class="pg-c">${purchRows.length} بنود</em>` : ''}
        </button>` : ''}
        ${otherRows.map(varTile).join('')}
      </div>` : '<div class="empty">مفيش مصاريف متغيرة</div>'}
      <div class="hr-soft"></div>
      <div class="between"><b>إجمالي المتغير</b><b class="num">${money(vr)} ج.م</b></div>
    </div>

    <div class="exp-sec-h">الثابتة</div>
    <div class="card">
      ${DB.fixed.length ? `<div class="pgrid">${DB.fixed.map(f => {
        const paid = fixedPaid(f, monthKeyNow());
        return `<button class="pg-tile fx-tile${paid ? ' paid' : ''}" data-act="fixedSheet" data-id="${f.id}">
          ${remBell(remKeyOf('fix', f.id))}
          <span class="pg-ic fx-ic">${expIconSvg(f.icon || expIconKey(f.name), 22)}${paid ? '<i class="fx-chk"><svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></i>' : ''}</span>
          <span class="pg-n">${esc(f.name)}</span>
          <b class="num pg-v">${money(f.amount)}</b>
          <em class="pg-c fx-st">${paid ? 'مدفوع' : 'لسه'}</em>
        </button>`;
      }).join('')}</div>` : '<div class="empty">مفيش بنود ثابتة</div>'}
      <div class="hr-soft"></div>
      <div class="between"><b>إجمالي الثابت</b><b class="num">${money(fx)} ج.م</b></div>
    </div>`;
}
/* ============ B: هادي — سطر إجمالي واحد + بطاقات واسعة بعمودين ============ */
function expensesB(){
  const D = expData();
  const fx = D.fx, vr = D.vr, purchRows = D.purchRows, otherRows = D.otherRows, purchTotal = D.purchTotal, vAmt = D.vAmt;
  const tile = (id, act, name, amount, icon, extra, paid) => `<button class="exB-tile${paid ? ' paid' : ''}" data-act="${act}" data-id="${id}">
      ${remBell(remKeyOf(act === 'fixedSheet' ? 'fix' : 'var', id))}
      <span class="exB-ic">${icon}</span>
      <span class="exB-n">${esc(name)}</span>
      <b class="num exB-v${amount ? '' : ' z'}">${amount ? money(amount) : '\u2014'}</b>
      ${extra ? `<em class="exB-c">${extra}</em>` : ''}
    </button>`;
  return `<div class="exB">
    <div class="exB-sum">
      <span class="exB-sum-l">إجمالي مصاريف الفترة</span>
      <b class="num exB-sum-v">${money(fx+vr)} <i>ج.م</i></b>
      ${splitBarHTML(fx, vr)}
    </div>
    ${jamCardHTML()}
    ${remCardHTML()}
    <div class="exB-h">المتغيرة</div>
    <div class="exB-grid">
      ${purchRows.length ? tile('', 'purchGroup', 'مشتريات', purchTotal, IC_CART, purchRows.length > 1 ? purchRows.length + ' بنود' : '') : ''}
      ${otherRows.map(v => tile(v.id, 'purchSheet', v.name, vAmt(v), expIconSvg(v.icon || expIconKey(v.name, 'receipt'), 20), purchCount(v) > 1 ? purchCount(v) + ' مرات' : '')).join('')}
      ${(!purchRows.length && !otherRows.length) ? '<div class="empty">مفيش مصاريف متغيرة</div>' : ''}
    </div>
    <div class="exB-total"><span>إجمالي المتغير</span><b class="num">${money(vr)} <i>ج.م</i></b></div>
    <div class="exB-h">الثابتة</div>
    <div class="exB-grid">
      ${DB.fixed.map(f => tile(f.id, 'fixedSheet', f.name, f.amount, expIconSvg(f.icon || expIconKey(f.name), 20), fixedPaid(f, monthKeyNow()) ? 'مدفوع' : 'لسه', fixedPaid(f, monthKeyNow()))).join('')}
      ${!DB.fixed.length ? '<div class="empty">مفيش بنود ثابتة</div>' : ''}
    </div>
    <div class="exB-total"><span>إجمالي الثابت</span><b class="num">${money(fx)} <i>ج.م</i></b></div>
  </div>`;
}
/* ============ C: دفتر — كل حاجة في ورقة واحدة سطر سطر ============ */
function expensesC(){
  const D = expData();
  const fx = D.fx, vr = D.vr, purchRows = D.purchRows, otherRows = D.otherRows, purchTotal = D.purchTotal, vAmt = D.vAmt;
  const row = (act, id, kind, name, amount, icon, sub) => `<button class="exC-row" data-act="${act}" data-id="${id}">
      ${remBell(remKeyOf(kind, id))}
      <span class="exC-ic">${icon}</span>
      <span class="exC-n">${esc(name)}${sub ? `<em>${sub}</em>` : ''}</span>
      <b class="num exC-v${amount ? '' : ' z'}">${amount ? money(amount) : '\u2014'}</b>
    </button>`;
  const jams = (DB.fixed || []).filter(isJam);
  return `<div class="exC">
    <div class="exC-top">
      <span>إجمالي مصاريف الفترة</span>
      <b class="num">${money(fx+vr)} <i>ج.م</i></b>
      ${splitBarHTML(fx, vr)}
    </div>
    ${remCardHTML()}
    <div class="exC-sheet">
      ${jams.length ? `<div class="exC-sec">الجمعية</div>${jams.map(f => {
        const nx = jamNextPay(f), left = jamLeftText(jamOf(f).end);
        return `<button class="exC-row" data-act="fixedSheet" data-id="${esc(f.id)}">
          <span class="exC-ic">${expIconSvg(f.icon || expIconKey(f.name), 20)}</span>
          <span class="exC-n">${esc(f.name)}<em>${nx ? jamMonthLabel(nx) : '\u2014'}${left ? ' · ' + left : ''}</em></span>
          <b class="num exC-v">${money(f.amount)}</b>
        </button>`;
      }).join('')}` : ''}
      <div class="exC-sec">المتغيرة</div>
      ${purchRows.length ? row('purchGroup', '', 'var', 'مشتريات', purchTotal, IC_CART, purchRows.length > 1 ? purchRows.length + ' بنود' : '') : ''}
      ${otherRows.map(v => row('purchSheet', v.id, 'var', v.name, vAmt(v), expIconSvg(v.icon || expIconKey(v.name, 'receipt'), 20), purchCount(v) > 1 ? purchCount(v) + ' مرات' : '')).join('')}
      ${(!purchRows.length && !otherRows.length) ? '<div class="empty">مفيش مصاريف متغيرة</div>' : ''}
      <div class="exC-sub"><span>إجمالي المتغير</span><b class="num">${money(vr)} ج.م</b></div>
      <div class="exC-sec">الثابتة</div>
      ${DB.fixed.filter(f => !isJam(f)).map(f => row('fixedSheet', f.id, 'fix', f.name, f.amount, expIconSvg(f.icon || expIconKey(f.name), 20), fixedPaid(f, monthKeyNow()) ? 'مدفوع' : 'لسه')).join('')}
      ${!DB.fixed.filter(f => !isJam(f)).length ? '<div class="empty">مفيش بنود ثابتة</div>' : ''}
      <div class="exC-sub"><span>إجمالي الثابت</span><b class="num">${money(fx)} ج.م</b></div>
    </div>
  </div>`;
}

/* ============ D: دونات + ترتيب بالأكبر ============ */
function donutHTML(fx, vr, size){
  const f0 = Number(fx) || 0, v0 = Number(vr) || 0, tot = f0 + v0;
  const R = 64, C = 2 * Math.PI * R;
  const pf = tot ? f0 / tot * C : 0, pv = tot ? v0 / tot * C : 0;
  return `<svg class="exD-donut" viewBox="0 0 160 160" width="${size||178}" height="${size||178}" aria-hidden="true">
    <circle cx="80" cy="80" r="${R}" fill="none" stroke="#E9F1ED" stroke-width="17"/>
    ${pf ? `<circle cx="80" cy="80" r="${R}" fill="none" stroke="#136F54" stroke-width="17" stroke-dasharray="${pf.toFixed(2)} ${(C - pf).toFixed(2)}" transform="rotate(-90 80 80)"/>` : ''}
    ${pv ? `<circle cx="80" cy="80" r="${R}" fill="none" stroke="#8FD3B8" stroke-width="17" stroke-dasharray="${pv.toFixed(2)} ${(C - pv).toFixed(2)}" stroke-dashoffset="${(-pf).toFixed(2)}" transform="rotate(-90 80 80)"/>` : ''}
    <text class="exD-cv" x="80" y="84" text-anchor="middle">${money(tot)}</text>
    <text class="exD-cl" x="80" y="104" text-anchor="middle">ج.م</text>
  </svg>`;
}
function jamSub(f){
  const nx = jamNextPay(f), left = jamLeftText(jamOf(f).end);
  return (nx ? jamMonthLabel(nx) : '') + (left ? ' · ' + left : '');
}
function expensesD(){
  const D = expData();
  const fx = D.fx, vr = D.vr, purchRows = D.purchRows, otherRows = D.otherRows, purchTotal = D.purchTotal, vAmt = D.vAmt;
  const tot = (Number(fx) || 0) + (Number(vr) || 0);
  const pf = tot ? Math.round((Number(fx) || 0) / tot * 100) : 0;
  const rowHTML = it => {
    const pc = tot ? Math.round(it.amount / tot * 100) : 0;
    return `<button class="exD-row" data-act="${it.act}" data-id="${esc(it.id || '')}">
      <span class="exD-top">
        <span class="exD-ic${it.kind === 'fix' ? ' f' : ''}">${it.icon}</span>
        <span class="exD-n">${esc(it.name)}${it.sub ? `<em>${it.sub}</em>` : ''}</span>
        <b class="num exD-v${it.amount ? '' : ' z'}">${it.amount ? money(it.amount) : '\u2014'}</b>
        <span class="exD-bell">${it.bell ? remBell(it.bell) : ''}</span>
      </span>
      <span class="exD-bar"><i class="trk"><b class="${it.kind === 'fix' ? 'f' : 'v'}" style="width:${pc}%"></b></i><em class="num">${pc}%</em></span>
    </button>`;
  };
  const fixItems = DB.fixed.map(f => ({ act: 'fixedSheet', id: f.id, kind: 'fix', name: f.name, amount: Number(f.amount) || 0,
    icon: expIconSvg(f.icon || expIconKey(f.name), 20),
    sub: isJam(f) ? jamSub(f) : (fixedPaid(f, monthKeyNow()) ? 'مدفوع' : 'لسه'),
    bell: remKeyOf('fix', f.id) })).sort((a, b) => b.amount - a.amount);
  const varItems = [];
  if (purchRows.length) varItems.push({ act: 'purchGroup', id: '', kind: 'var', name: 'مشتريات', amount: purchTotal, icon: IC_CART,
    sub: purchRows.length > 1 ? purchRows.length + ' بنود' : '', bell: '' });
  otherRows.forEach(v => varItems.push({ act: 'purchSheet', id: v.id, kind: 'var', name: v.name, amount: vAmt(v),
    icon: expIconSvg(v.icon || expIconKey(v.name, 'receipt'), 20), sub: purchCount(v) > 1 ? purchCount(v) + ' مرات' : '',
    bell: remKeyOf('var', v.id) }));
  varItems.sort((a, b) => b.amount - a.amount);
  const acc = (title, cls, total, pct, n, body) => `<details class="exD-acc">
      <summary class="exD-sum">
        <i class="exD-dot ${cls}"></i>
        <span class="exD-acc-t">${title}<em>${n} ${n === 1 ? 'بند' : 'بنود'} · <b class="num">${pct}%</b></em></span>
        <b class="num exD-acc-v">${money(total)} <i>ج.م</i></b>
        <svg class="exD-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
      </summary>
      <div class="exD-acc-b">${body}</div>
    </details>`;
  return `<div class="exD">
    <div class="exD-hero"><span>إجمالي مصاريف الفترة</span>${donutHTML(fx, vr)}</div>
    ${remCardHTML()}
    ${acc('المتغيرة', 'v', vr, 100 - pf, varItems.length, varItems.length ? varItems.map(rowHTML).join('') : '<div class="empty">مفيش مصاريف متغيرة</div>')}
    ${acc('الثابتة', 'f', fx, pf, fixItems.length, fixItems.length ? fixItems.map(rowHTML).join('') : '<div class="empty">مفيش بنود ثابتة</div>')}
  </div>`;
}
/* ============ E: تابات وقايمة واسعة ============ */
function expensesE(){
  const D = expData();
  const fx = D.fx, vr = D.vr, purchRows = D.purchRows, otherRows = D.otherRows, purchTotal = D.purchTotal, vAmt = D.vAmt;
  const row = (act, id, name, amount, icon, sub, bell) => `<button class="exE-row" data-act="${act}" data-id="${esc(id || '')}">
      ${bell ? remBell(bell) : ''}
      <span class="exE-ic">${icon}</span>
      <span class="exE-n">${esc(name)}${sub ? `<em>${sub}</em>` : ''}</span>
      <b class="num exE-v${amount ? '' : ' z'}">${amount ? money(amount) : '\u2014'}</b>
    </button>`;
  const varRowsHTML = [
    purchRows.length ? row('purchGroup', '', 'مشتريات', purchTotal, IC_CART, purchRows.length > 1 ? purchRows.length + ' بنود' : '', '') : '',
    otherRows.map(v => row('purchSheet', v.id, v.name, vAmt(v), expIconSvg(v.icon || expIconKey(v.name, 'receipt'), 20), purchCount(v) > 1 ? purchCount(v) + ' مرات' : '', remKeyOf('var', v.id))).join('')
  ].join('');
  const fixRowsHTML = DB.fixed.map(f => row('fixedSheet', f.id, f.name, Number(f.amount) || 0, expIconSvg(f.icon || expIconKey(f.name), 20),
    isJam(f) ? jamSub(f) : (fixedPaid(f, monthKeyNow()) ? 'مدفوع' : 'لسه'), remKeyOf('fix', f.id))).join('');
  return `<div class="exE">
    <div class="exE-top">
      <span>إجمالي مصاريف الفترة</span>
      <b class="num exE-tot">${money(fx + vr)} <i>ج.م</i></b>
      <div class="exE-mini"><span>الثابتة <b class="num">${money(fx)}</b></span><i></i><span>المتغيرة <b class="num">${money(vr)}</b></span></div>
    </div>
    ${remCardHTML()}
    <input type="radio" name="exEtab" id="exEt1" checked><input type="radio" name="exEtab" id="exEt2"><input type="radio" name="exEtab" id="exEt3">
    <div class="exE-tabs"><label for="exEt1">الكل</label><label for="exEt2">المتغيرة</label><label for="exEt3">الثابتة</label></div>
    <div class="exE-pane p1">${fixRowsHTML}${varRowsHTML}${(!DB.fixed.length && !otherRows.length && !purchRows.length) ? '<div class="empty">مفيش بنود</div>' : ''}</div>
    <div class="exE-pane p2">${varRowsHTML || '<div class="empty">مفيش مصاريف متغيرة</div>'}</div>
    <div class="exE-pane p3">${fixRowsHTML || '<div class="empty">مفيش بنود ثابتة</div>'}</div>
  </div>`;
}
/* ============ F: أظرف — كل قسم ظرف، وكل بند شريط من الظرف ============ */
function expensesF(){
  const D = expData();
  const fx = D.fx, vr = D.vr, purchRows = D.purchRows, otherRows = D.otherRows, purchTotal = D.purchTotal, vAmt = D.vAmt;
  const env = (title, total, inner, base) => `<div class="exF-env">
      <div class="exF-head"><span>${title}</span><b class="num">${money(total)} <i>ج.م</i></b></div>
      <div class="exF-body">${inner}</div>
    </div>`;
  const varLines = [
    purchRows.length ? `<button class="exF-row" data-act="purchGroup"><span class="exF-top"><span class="exF-ic">${IC_CART}</span><span class="exF-n">مشتريات${purchRows.length > 1 ? `<em>${purchRows.length} بنود</em>` : ''}</span><b class="num exF-v">${money(purchTotal)}</b></span><span class="exF-bar"><i style="width:${vr ? Math.round(purchTotal / vr * 100) : 0}%"></i></span></button>` : '',
    ...otherRows.map(v => `<button class="exF-row" data-act="purchSheet" data-id="${esc(v.id)}">
      ${remBell(remKeyOf('var', v.id))}
      <span class="exF-top"><span class="exF-ic">${expIconSvg(v.icon || expIconKey(v.name, 'receipt'), 19)}</span><span class="exF-n">${esc(v.name)}${purchCount(v) > 1 ? `<em>${purchCount(v)} مرات</em>` : ''}</span><b class="num exF-v${vAmt(v) ? '' : ' z'}">${vAmt(v) ? money(vAmt(v)) : '\u2014'}</b></span>
      <span class="exF-bar"><i style="width:${vr ? Math.round(vAmt(v) / vr * 100) : 0}%"></i></span>
    </button>`)
  ].join('');
  const fixLines = DB.fixed.map(f => `<button class="exF-row" data-act="fixedSheet" data-id="${esc(f.id)}">
      ${remBell(remKeyOf('fix', f.id))}
      <span class="exF-top"><span class="exF-ic">${expIconSvg(f.icon || expIconKey(f.name), 19)}</span><span class="exF-n">${esc(f.name)}<em>${isJam(f) ? jamSub(f) : (fixedPaid(f, monthKeyNow()) ? 'مدفوع' : 'لسه')}</em></span><b class="num exF-v">${money(f.amount)}</b></span>
      <span class="exF-bar"><i style="width:${fx ? Math.round((Number(f.amount) || 0) / fx * 100) : 0}%"></i></span>
    </button>`).join('');
  return `<div class="exF">
    <div class="exF-hero">
      <span>إجمالي مصاريف الفترة</span>
      <b class="num">${money(fx + vr)} <i>ج.م</i></b>
    </div>
    ${remCardHTML()}
    ${env('الثابتة', fx, fixLines || '<div class="empty">مفيش بنود ثابتة</div>')}
    ${env('المتغيرة', vr, varLines || '<div class="empty">مفيش مصاريف متغيرة</div>')}
  </div>`;
}

/* ============ v308: صفحة واحدة بدون تابات — G / H / I ============ */
function uberToday(){
  const rec = (DB.days || []).filter(x => x.date === todayISO())[0] || blankDay();
  const c = calcDay(rec);
  return { rec, c, profit: c.profit, km: c.km, uber: Number(rec.uber) || 0 };
}
function expItemsSorted(){
  const D = expData();
  const tot = (Number(D.fx) || 0) + (Number(D.vr) || 0);
  const mkNow = monthKeyNow();
  const monName = AR_MONTHS[Math.max(0, Number(String(mkNow).slice(5, 7)) - 1)] || '';
  const mk = (act, id, kind, name, amount, icon, sub, bell, status, details) =>
    ({ act, id, kind, name, amount, icon, sub, bell, status: status || '', details: details || [] });
  const fix = DB.fixed.map(f => {
    const j = isJam(f);
    const paid = fixedPaid(f, mkNow);
    const rem = (DB.reminders || {})['f:' + f.id];
    const det = [];
    if (j) {
      const nx = jamNextPay(f);
      if (nx) det.push('أقرب قبض ' + jamMonthLabel(nx));
      const lf = jamLeftText(jamOf(f).end);
      if (lf) det.push(lf);
    } else det.push(monName);
    if (rem && rem.on && rem.date) det.push('تذكير ' + dmy(rem.date));
    return mk('fixedSheet', f.id, 'fix', f.name, Number(f.amount) || 0,
      expIconSvg(f.icon || expIconKey(f.name), 20),
      j ? jamSub(f) : (paid ? 'مدفوع' : 'لسه'),
      remKeyOf('fix', f.id),
      j ? '' : (paid ? 'مدفوع' : 'لسه'),
      det);
  }).sort((a, b) => b.amount - a.amount);
  const vr = [];
  if (D.purchRows.length) {
    const lastDate = D.purchRows.map(x => x.date).filter(Boolean).sort().pop();
    const det = [];
    if (D.purchRows.length > 1) det.push(D.purchRows.length + ' بنود');
    if (lastDate) det.push('آخر مرة ' + dmy(lastDate));
    vr.push(mk('purchGroup', '', 'var', 'مشتريات', D.purchTotal, IC_CART,
      D.purchRows.length > 1 ? D.purchRows.length + ' بنود' : '', '', '', det));
  }
  D.otherRows.forEach(v => {
    const cnt = purchCount(v);
    const rem = (DB.reminders || {})['v:' + v.id];
    const det = [];
    if (cnt > 1) det.push(cnt + ' مرات');
    if (v.date) det.push(dmy(v.date));
    if (rem && rem.on && rem.date) det.push('تذكير ' + dmy(rem.date));
    vr.push(mk('purchSheet', v.id, 'var', v.name, D.vAmt(v),
      expIconSvg(v.icon || expIconKey(v.name, 'receipt'), 20),
      cnt > 1 ? cnt + ' مرات' : '', remKeyOf('var', v.id), '', det));
  });
  vr.sort((a, b) => b.amount - a.amount);
  return { D, tot, fix, vr };
}
function oneRow(it, tot){
  const pc = tot ? Math.round(it.amount / tot * 100) : 0;
  return `<button class="one-row" data-act="${it.act}" data-id="${esc(it.id || '')}">
      <span class="one-ic">${it.icon}</span>
      <span class="one-n">${esc(it.name)}${it.sub ? `<em>${it.sub}</em>` : ''}</span>
      <b class="num one-v${it.amount ? '' : ' z'}">${it.amount ? money(it.amount) : '\u2014'}</b>
      <span class="one-bell">${it.bell ? remBell(it.bell) : ''}</span>
    </button>`;
}
function oneAcc(cls, title, sub, value, body, extra){
  return `<details class="one-acc ${cls}">
      <summary class="one-sum">
        <i class="one-dot"></i>
        <span class="one-t">${title}${sub ? `<em>${sub}</em>` : ''}</span>
        <b class="num one-accv">${value}</b>
        <svg class="one-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
      </summary>
      <div class="one-body">${body}${extra || ''}</div>
    </details>`;
}
/* G: رئيسية واحدة — الحلقة يمين، وجوّاها صافي الربح والمتبقي، وتحتها الثابتة يمين والمتغيرة شمال */
function ringHero(fx, vr, profit, left){
  const f0 = Number(fx) || 0, v0 = Number(vr) || 0, tot = f0 + v0;
  /* v350: دايرة أكبر وبار أتخن */
  const R = 60, C = 2 * Math.PI * R, SW = 19;
  const pf = tot ? f0 / tot * C : 0, pv = tot ? v0 / tot * C : 0;
  const lc = left < 0 ? '#D0342C' : '#136F54';
  return `<span class="exG-wrap"><svg class="exG-svg" viewBox="0 0 160 160" width="172" height="172" aria-hidden="true">
    <circle cx="80" cy="80" r="${R}" fill="none" stroke="#E9F1ED" stroke-width="${SW}"/>
    ${pf ? `<circle cx="80" cy="80" r="${R}" fill="none" stroke="#136F54" stroke-width="${SW}" stroke-dasharray="${pf.toFixed(2)} ${(C - pf).toFixed(2)}" transform="rotate(-90 80 80)"/>` : ''}
    ${pv ? `<circle cx="80" cy="80" r="${R}" fill="none" stroke="#8FD3B8" stroke-width="${SW}" stroke-dasharray="${pv.toFixed(2)} ${(C - pv).toFixed(2)}" stroke-dashoffset="${(-pf).toFixed(2)}" transform="rotate(-90 80 80)"/>` : ''}
  </svg>
  <div class="exG-center">
    <span class="exG-cl">صافي ربح الفترة</span>
    <b class="num exG-cp">${money(profit)}</b>
    <span class="exG-cl">المتبقي</span>
    <b class="num exG-cr" style="color:${lc}">${money(left)}</b>
  </div>`;
}
function fillLineHTML(){
  const st = fuelRangeState();
  if (!st) {
    const typed = fuelFillDays().filter(x => x.typed && x.odo);
    const lastNum = typed.length ? typed[typed.length - 1].odo : 0;
    return `<div class="exG-fill"><span>عداد التفويلة</span><b class="num">${money(lastNum)} <i>كم</i></b></div>`;
  }
  const expected = st.expected || 100;
  const left = Math.round((expected - st.km) * 10) / 10;
  const pct = Math.max(0, Math.min(100, Math.round(st.km / expected * 100)));
  const neg = left < 0;
  const num = neg ? '\u2212' + money(Math.abs(left)) : money(left);
  return `<div class="exG-fill${neg ? ' neg' : ''}"><span>فاضل للتفويلة</span><b class="num">${num} <i>كم</i></b><em class="exG-fillbar"><i style="width:${pct}%"></i></em></div>`;
}

/* ================= v386: تنبيهات — باقة هتخلص / ميعاد دفع بند ثابت ================= */
function ntfShift(iso, days){
  const p = String(iso || '').split('-');
  if (p.length !== 3) return '';
  const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  if (isNaN(d)) return '';
  d.setDate(d.getDate() + Number(days || 0));
  return isoOf(d.getFullYear(), d.getMonth(), d.getDate());
}
function ntfAt(iso, hour){
  const p = String(iso || '').split('-');
  if (p.length !== 3) return 0;
  const d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]), Number(hour) || 9, 0, 0, 0);
  const t = d.getTime();
  return isNaN(t) ? 0 : t;
}
/* كل التنبيهات اللي على الشاشة — مرتبة: المتأخر الأول وبعده اللي النهاردة */
function ntfDaysWord(n){
  const k = Number(n) || 0;
  if (k === 1) return 'يوم';
  if (k === 2) return 'يومين';
  if (k >= 3 && k <= 10) return 'أيام';
  return 'يوم';
}
function ntfPrevMk(mk){
  const s = String(mk || '');
  if (!/^\d{4}-\d{2}$/.test(s)) return '';
  let y = Number(s.slice(0, 4)), m = Number(s.slice(5, 7)) - 1;
  if (m < 1) { m = 12; y -= 1; }
  return y + '-' + String(m).padStart(2, '0');
}
function ntfStartMk(f){
  const d = String((f && f.date) || '').slice(0, 7);
  if (/^\d{4}-\d{2}$/.test(d)) return d;
  const pm = Array.isArray(f && f.paidMonths) ? f.paidMonths : [];
  return pm.length ? String(pm[0]) : '';
}
function ntfAlerts(){
  const out = [];
  const mk = monthKeyNow();
  const dnum = Number(todayISO().slice(8, 10));
  (DB.fixed || []).forEach(f => {
    const kd = fixKind(f);
    const amt = Number(f.amount) || 0;
    if (kd === 'pkg') {
      const dl0 = pkgDaysLeft(f);
      /* v393: الباقة بتتشال من التنبيهات بس لو متعلمة «دفعته» الشهر ده صراحةً ودورتها لسه مريحة (>5 أيام) */
      const paidNow = Array.isArray(f.paidMonths) && f.paidMonths.indexOf(mk) >= 0;
      if (paidNow && dl0 !== null && dl0 > 5) return;
      const dl = pkgDaysLeft(f);
      if (dl === null) return;
      let txt = '', lvl = 'amber', ord = 2;
      if (dl < 0) { txt = 'الباقة خلصت — جددها'; lvl = 'red'; ord = 0; }
      else if (dl === 0) { txt = 'الباقة بتخلص النهاردة'; lvl = 'red'; ord = 1; }
      else if (dl === 1) { txt = 'الباقة بتخلص بكرة'; lvl = 'amber'; }
      else if (dl <= 5) { txt = 'الباقة بتخلص بعد ' + (dl === 2 ? 'يومين' : dl + ' أيام'); lvl = 'amber'; }
      else return;
      const pEnd = pkgEnd(f);
      out.push({ key: 'pkg:' + f.id, id: f.id, kind: 'pkg', name: f.name, amt: amt, txt: txt, lvl: lvl, ord: ord,
                 due: /^\d{4}-\d{2}-\d{2}$/.test(pEnd) ? pEnd : todayISO() });
      return;
    }
    if (fixedPaid(f, mk)) return;
    /* v389: شهر فات ومش متعلم مدفوع — التنبيه يفضل لحد ما يدوس «علّمها مدفوعة» */
    const day = fixPayDay(f);
    const dim = new Date(Number(mk.slice(0, 4)), Number(mk.slice(5, 7)), 0).getDate();
    const dueCur = mk + '-' + String(Math.min(day, dim)).padStart(2, '0');
    const prevMk = ntfPrevMk(mk);
    const startMk = ntfStartMk(f);
    const paidMks = Array.isArray(f.paidMonths) ? f.paidMonths : [];
    /* «فات شهر» للبند اللي استخدم فيه «علّمها مدفوعة» مرة على الأقل وبعدها عدّى شهر من غير دفع */
    if (prevMk && paidMks.length && prevMk >= paidMks[0] && (!startMk || prevMk >= startMk) && !fixedPaid(f, prevMk)) {
      const dimP = new Date(Number(prevMk.slice(0, 4)), Number(prevMk.slice(5, 7)), 0).getDate();
      out.push({ key: 'fxp:' + f.id, id: f.id, kind: kd, mk: prevMk, name: f.name, amt: amt,
                 txt: 'فات شهر — ' + (AR_MONTHS[Number(prevMk.slice(5, 7)) - 1] || prevMk) + ' مش مدفوع', lvl: 'red', ord: 0,
                 due: prevMk + '-' + String(Math.min(day, dimP)).padStart(2, '0') });
      return;
    }
    const diff = day - dnum;
    let txt = '', lvl = '', ord = 3;
    if (diff === 0) { txt = 'القسط النهاردة (يوم ' + day + ')'; lvl = 'red'; ord = 1; }
    else if (diff === 1) { txt = 'القسط بكرة (يوم ' + day + ')'; lvl = 'amber'; ord = 2; }
    else if (diff < 0) { const late = -diff; txt = 'فات ' + (late === 1 ? 'يوم' : late === 2 ? 'يومين' : late + ' ' + ntfDaysWord(late)) + ' — يوم الدفع ' + day; lvl = 'red'; ord = 1; }
    else return;
    out.push({ key: 'fx:' + f.id, id: f.id, kind: kd, mk: mk, name: f.name, amt: amt, txt: txt, lvl: lvl, ord: ord, due: dueCur });
  });
  /* v409: العلاج الشهري في التنبيهات */
  (DB.variable || []).forEach(v => {
    if (!isMed(v)) return;
    const e = medEnd(v); if (!e) return;
    const dl = medLeft(v); if (dl === null || dl > 2) return;
    let txt = '', lvl = 'amber', ord = 2;
    if (dl < 0) { const k = Math.abs(dl); txt = 'خلص من ' + (k === 1 ? 'يوم' : k === 2 ? 'يومين' : k + ' أيام') + ' — اشتري تاني'; lvl = 'red'; ord = 0; }
    else if (dl === 0) { txt = 'هيخلص النهاردة — اشتري تاني'; lvl = 'red'; ord = 1; }
    else if (dl === 1) { txt = 'هيخلص بكرة — اشتري تاني'; }
    else { txt = 'هيخلص بعد يومين — اشتري تاني'; }
    out.push({ key: 'med:' + v.id, id: v.id, kind: 'med', name: String(v.name || 'علاج شهري'), amt: varEntryIn(v, null, null), txt: txt, lvl: lvl, ord: ord, due: e });
  });
  /* v415: الزيوت اللي قربت تتغير — ماتور وفتيس بنفس المنطق (أقل من 1000 كم) */
  try {
    const dueO = maintDue();
    maintItems().forEach(it => {
      if (grpOfItem(it) !== 'oils') return;
      const o = dueO.out[it.k] || {};
      if (o.kmLeft === null || o.kmLeft === undefined) return;
      if (o.kmLeft >= 1000) return;
      const over = o.kmLeft < 0;
      out.push({ key: 'mnt:' + it.k, id: it.k, kind: 'mnt', name: itemName(it.k), amt: 0,
        txt: over ? ('عدّيت ' + money(-o.kmLeft) + ' كم') : ('فاضل ' + money(o.kmLeft) + ' كم'),
        lvl: over ? 'red' : 'amber', ord: over ? 0 : 2, due: todayISO() });
    });
  } catch(e){}
  /* v389: الترتيب بميعاد الدفع — الأقدم فات الأول، وبعده النهاردة، وبعده الجاي */
  out.sort((a, b) => (String(a.due) < String(b.due) ? -1 : String(a.due) > String(b.due) ? 1 : 0) || (b.amt - a.amt));
  return out;
}
function ntfGroups(){
  const al = ntfAlerts();
  const isOil = a => a.kind === 'mnt';
  return { pkg: al.filter(a => a.kind === 'pkg'), med: al.filter(a => a.kind === 'med'),
           oil: al.filter(isOil),
           fx: al.filter(a => a.kind !== 'pkg' && a.kind !== 'med' && !isOil(a)), all: al };
}
/* v390: حالة إشعارات الموبايل + تحذير أحمر لو مش شغالة */
function ntfState(){
  try {
    if (window.AndroidNotify && window.AndroidNotify.state) {
      const s = window.AndroidNotify.state();
      if (s) return JSON.parse(s);
    }
  } catch(e){}
  return null;
}
function ntfWarnList(){
  const st = ntfState();
  if (!st) return [];
  const out = [];
  if (!st.perm || !st.notif) out.push({ t: 'الإشعارات مقفولة للتطبيق — مش هيوصلك أي تنبيه على الموبايل', act: 'ntfAsk', b: 'فعّل الإشعارات' });
  else if (st.channel === 0) out.push({ t: 'قناة إشعارات مصاريفي متقفلة — مش هيوصلك تنبيه', act: 'ntfOpenSettings', b: 'افتح الإعدادات' });
  if (!st.exact) out.push({ t: 'المنبهات والتذكيرات مش مسموحة — التنبيه ممكن يتأخر', act: 'ntfOpenAlarm', b: 'اسمح بالمنبهات' });
  if (st.selftest === 'failed') out.push({ t: 'جرّبنا نبعت إشعار ومجاش — الإشعارات مش بتوصل', act: 'ntfOpenSettings', b: 'افتح الإعدادات' });
  return out;
}
function ntfWarnHTML(){
  const ws = ntfWarnList();
  if (!ws.length) return '';
  return ws.map(w => `<div class="ntf-warn"><span class="ntf-warn-ic">!</span><span class="ntf-warn-t">${esc(w.t)}</span><button class="ntf-warn-b" type="button" data-act="${w.act}">${w.b}</button></div>`).join('');
}
/* v388: الجرس بيفتح كل التنبيهات في بانل بينزل تحته، ودوسة تانية تقفله */
function ntfPanelHTML(){
  const g = ntfGroups();
  const row = (a, act, label) => `<div class="ntf-srow" data-act="ntfOpenItem" data-id="${esc(a.id)}" role="button">
      <i class="ntf-dot ${a.lvl}"></i>
      <span class="ntf-n">${esc(a.name)}<em>${esc(a.txt)}</em></span>
      <b class="num ntf-v">${a.amt ? money(a.amt) : ''}</b>
      <button class="ntf-act" type="button" data-act="${act}" data-id="${esc(a.id)}"${a.mk ? ` data-mk="${esc(a.mk)}"` : ''}>${label}</button>
    </div>`;
  const sec = (t, arr, act, label) => arr.length
    ? `<div class="ntf-grp">${t}</div>` + arr.map(a => row(a, act, label)).join('')
    : '';
  return `<div class="drawer-wrap ntf-wrap" id="ntfPanel">
    <div class="ntf-panel">
      <div class="ntf-panel-h">
        <span>التنبيهات</span>${g.all.length ? `<b class="num">${g.all.length}</b>` : ''}
        <button class="sheet-x" type="button" data-act="ntfClose" aria-label="قفل">✕</button>
      </div>
      <div class="ntf-panel-b">
        ${ntfWarnHTML()}
        ${sec('الباقات اللي هتخلص', g.pkg, 'ntfOpen', 'افتح الباقة')}
        ${sec('العلاج الشهري', g.med, 'ntfMedPaid', 'دفعت')}
        ${sec('الزيوت اللي قربت تتغير', g.oil, 'ntfOil', 'غيرته')}
        ${sec('ميعاد دفع كل بند', g.fx, 'ntfPaid', 'علّمها مدفوعة')}
        ${g.all.length ? '' : '<div class="ntf-empty">مفيش تنبيهات دلوقتي</div>'}
      </div>
    </div>
  </div>`;
}
function ntfOpenPanel(){
  if (!ntfAlerts().length && !ntfWarnList().length) { toast('مفيش تنبيهات'); return; }
  ntfClosePanel();
  try { document.getElementById('app').insertAdjacentHTML('beforeend', ntfPanelHTML()); } catch(e){ return; }
  const b = document.getElementById('ntfBtn'); if (b) b.classList.add('on');
}
function ntfClosePanel(){
  const p = document.getElementById('ntfPanel');
  if (p) p.remove();
  const b = document.getElementById('ntfBtn'); if (b) b.classList.remove('on');
}
function ntfToggle(){
  if (document.getElementById('ntfPanel')) { ntfClosePanel(); return; }
  ntfOpenPanel();
}
/* الجرس في الهيدر: رقم التنبيهات */
function ntfSyncBadge(){
  const b = document.getElementById('ntfBadge');
  if (!b) return;
  let n = 0;
  try { n = ntfAlerts().length; } catch(e) { n = 0; }
  if (n > 0) { b.textContent = String(n); b.hidden = false; } else { b.hidden = true; }
}
/* v415: الزيوت — إشعار لما المتبقي يقل عن 1000 كم، وبعدها كل 500 كم (ماتور وفتيس) */
function oilNtfPhone(push){
  try {
    const dueO = maintDue();
    const seen = (DB.settings.oilNtfSeen && typeof DB.settings.oilNtfSeen === 'object') ? DB.settings.oilNtfSeen : (DB.settings.oilNtfSeen = {});
    let changed = false;
    maintItems().forEach(it => {
      if (grpOfItem(it) !== 'oils') return;
      const o = dueO.out[it.k] || {};
      if (o.kmLeft === null || o.kmLeft === undefined) return;
      if (o.kmLeft >= 1000) { if (seen[it.k] !== undefined) { delete seen[it.k]; changed = true; } return; }
      const bucket = Math.floor(o.kmLeft / 500);   /* 1000→1، 500→1؟ لا: 999→1، 499→0، سالب→-1… */
      if (seen[it.k] === bucket) return;
      seen[it.k] = bucket;
      changed = true;
      push('oil-' + it.k + '-' + bucket, 'غيّر ' + itemName(it.k),
        (o.kmLeft >= 0 ? ('فاضل ' + money(o.kmLeft) + ' كم') : ('عدّيت ' + money(-o.kmLeft) + ' كم')),
        Date.now() + 120000);
    });
    if (changed) { try { saveDB({ noSnap: true }); } catch(e){} }
  } catch(e){}
}
/* إشعارات الموبايل: ميعاد كل واحد بالساعة — الأبلكيشن بيحوّلها لـAlarmManager */
function ntfPhoneList(){
  const out = [];
  const now = Date.now();
  const mk = monthKeyNow();
  const push = (id, title, body, at) => { if (at && at > now + 60000) out.push({ id: id, title: title, body: body, at: at }); };
  oilNtfPhone(push);
  (DB.fixed || []).forEach(f => {
    const kd = fixKind(f);
    const amt = Number(f.amount) || 0;
    const nm = String(f.name || '');
    const amtTxt = money(amt) + ' ج.م';
    if (kd === 'pkg') {
      const dl1 = pkgDaysLeft(f);
      const paidNow1 = Array.isArray(f.paidMonths) && f.paidMonths.indexOf(mk) >= 0;
      if (paidNow1 && dl1 !== null && dl1 > 5) return;
      const end = pkgEnd(f);
      if (!end) return;
      const rem = pkgRem(f);
      const days = rem === 'd2' ? 2 : (rem === 'd1' ? 1 : 0);
      const iso = ntfShift(end, -days);
      const when = days === 0 ? 'النهاردة' : (days === 1 ? 'بكرة' : 'بعد يومين');
      push('pkg-' + f.id, nm, 'الباقة بتخلص ' + when + ' — ' + amtTxt, ntfAt(iso, 9));
      return;
    }
    if (fixedPaid(f, mk)) return;
    const nx = fixNextPay(f);
    push('fx-' + f.id, nm, 'القسط مستحق النهاردة — ' + amtTxt, ntfAt(nx, 9));
    push('fxb-' + f.id, nm, 'القسط بكرة — ' + amtTxt, ntfAt(ntfShift(nx, -1), 20));
  });
  /* v409: العلاج الشهري — تنبيه قبل ما يخلص بيومين الساعة 9 */
  (DB.variable || []).forEach(v => {
    if (!isMed(v)) return;
    const e = medEnd(v); if (!e) return;
    const a = varEntryIn(v, null, null);
    const amtTxt2 = a ? ' — ' + money(a) + ' ج.م' : '';
    push('med-' + v.id, String(v.name || 'علاج شهري'), 'هيخلص بعد يومين' + amtTxt2, ntfAt(ntfShift(e, -2), 9));
  });
  return out;
}
let __ntfT = null;
function ntfSchedulePhone(){
  if (!(window.AndroidNotify && window.AndroidNotify.setAlerts)) return;
  if (__ntfT) clearTimeout(__ntfT);
  __ntfT = setTimeout(function(){
    __ntfT = null;
    try { window.AndroidNotify.setAlerts(JSON.stringify(ntfPhoneList())); } catch(e){}
  }, 1200);
}
function ntfJump(){ ntfToggle(); }
try {
  document.addEventListener('DOMContentLoaded', function(){
    const b = document.getElementById('ntfBtn');
    if (b) b.addEventListener('click', ntfJump);
  });
  if (document.readyState !== 'loading') {
    const b = document.getElementById('ntfBtn');
    if (b && !b._ntfBound) { b._ntfBound = 1; b.addEventListener('click', ntfJump); }
  }
} catch(e) {}

/* v406: لوحة الشهر — بتفتح تحت بادج التاريخ في نفس الشاشة (مش نافذة منبثقة ومش صفحة) */
function datePanelHTML(){
  const ms = workMonths();
  const cur = monthIdxNow();
  const per = periodGet();
  const t = todayISO();
  const endTxt = (per.to && String(per.to) < t) ? dmy(per.to) : 'النهاردة';
  const rows = ms.map((m, i) => ({ i, start: String(m.start || '') })).reverse().map(o => {
    const nm = o.i === cur ? 'الشهر الحالي' : ('شهر ' + monthLabel(o.start).replace(/\s+\d{4}$/, ''));
    return `<button type="button" class="dp-row${o.i === cur ? ' on' : ''}" data-act="pickMonth" data-i="${o.i}">
      <span>${nm}</span><b class="num">${dmy(o.start)}</b></button>`;
  }).join('');
  return `<div class="exG-dp">
    <div class="dp-h">الشهر الحالي</div>
    <div class="dp-range">من ${dmy(per.from)} لحد ${endTxt}</div>
    <button type="button" class="dp-new" data-act="newMonth">ابدأ شهر جديد</button>
    <div class="dp-h">الشهور السابقة</div>
    <div class="dp-list">${rows}</div>
  </div>`;
}
/* بدء شهر جديد: الشهر الحالي يقفل قبل النهاردة، وشهر جديد يبدأ من صفر — والقديم بيفضل في القائمة */
function datePanelNewMonth(){
  const ms = workMonths();
  const last = ms[ms.length - 1];   /* الشهر الجديد بيبدأ بعد آخر شهر — مهما كان الشهر المفتوح */
  const start = todayISO();
  if (last && start <= String(last.start)) { toast('الشهر بيبدأ من ' + dmy(last.start)); return; }
  if (last && !last.end) last.end = addDays(start, -1);
  ms.push({ start: start, end: null });
  ms.sort((a, b) => String(a.start) < String(b.start) ? -1 : 1);
  DB.settings.months = ms;
  DB.settings.monthIdx = ms.findIndex(m => String(m.start) === start);
  if (!(DB.settings.monthIdx >= 0)) DB.settings.monthIdx = ms.length - 1;
  saveDB();
  S.datePanel = false;
  render();
  toast('شهر جديد من ' + dmy(start) + ' — الأرقام بدأت من صفر');
}
function expensesG(){
  const { D, tot, fix, vr } = expItemsSorted();
  const u = uberToday();
  const per = periodGet();          /* شهر أوبر */
  const eper = expPeriod();         /* شهر المصاريف الميلادي */
  const r = reportRange(per.from, per.to, eper.from, eper.to);
  const profit = Number(r.t.profit) || 0;
  const left = profit - tot;
  const perEnd = monthRange(monthIdxNow()).to;
  return `<div class="exG${(S.dayDate || S.expAddOpen) ? ' dayf-open' : ''}${S.datePanel ? ' dp-open' : ''}">
    <div class="exG-hero">
      <div class="exG-pills">
        <span class="exG-kpill">الأيام <b class="num">${money(r.count)}</b> · الكيلومترات <b class="num">${money(r.t.km)}</b> كم</span>
        <button type="button" class="exG-dpill${S.datePanel ? ' on' : ''}" data-act="datePanel" aria-expanded="${S.datePanel ? 'true' : 'false'}" aria-label="شهر الشغل">
          <span class="dp-l">${perEnd ? dmy(perEnd) : 'النهاردة'} \u2190</span>
          <b class="dp-d num">${dmy(per.from)}</b>
        </button>
      </div>
      ${S.datePanel ? datePanelHTML() : ''}
      <div class="exG-top">
        <div class="exG-ringcol">
          <div class="exG-ring" role="img" aria-label="صافي ربح الفترة والمتبقي">${ringHero(D.fx, D.vr, profit, left)}</div>
        </div>
        <div class="exG-left">
          <div class="exG-side tot">
            <i class="one-dot"></i><span>إجمالي المصاريف</span><b class="num">${money(tot)}</b><em class="num">100%</em>
          </div>
          <div class="exG-side f" data-act="openExpSeg" data-seg="fixed" role="button" tabindex="0">
            <i class="one-dot"></i><span>الثابتة</span><b class="num">${money(D.fx)}</b><em class="num">${tot ? Math.round((Number(D.fx) || 0) / tot * 100) : 0}%</em>
          </div>
          <div class="exG-side v" data-act="openExpSeg" data-seg="var" role="button" tabindex="0">
            <i class="one-dot"></i><span>المتغيرة</span><b class="num">${money(D.vr)}</b><em class="num">${tot ? 100 - Math.round((Number(D.fx) || 0) / tot * 100) : 0}%</em>
          </div>
          <div class="exG-mbar" data-act="goMaint" role="button" tabindex="0">
            <span class="mbar-ic">${IC_WRENCH}</span>
            <span class="mbar-t">الصيانة والزيوت</span>
            <em class="mbar-c">\u2039</em>
          </div>
        </div>
      </div>
      ${dayHeroHTML()}
      ${dayFormHTML()}
      ${expAddPanelHTML()}
      ${uberLogHTML()}
    </div>
  </div>`;
}
/* كارت أوبر القديم بكل تفاصيله — نفس شاشة أوبر في v307 */
function dayHeroHTML(){
  const today = todayISO();
  const iso = S.heroDate || today;
  const other = iso !== today;
  const rec = (DB.days || []).filter(x => x.date === iso)[0];
  const draft = rec ? { id: rec.id, date: rec.date, start: rec.start, end: rec.end, uber: rec.uber, gasPaid: numv(rec.gasPaid) || 0 }
    : (iso === today ? blankDay() : { date: iso, start: '', end: '', uber: '', gasPaid: 0 });
  S.draft = draft;
  const c2 = calcDay(draft);
  return `<div class="big-card day-hero${other ? ' other' : ''}">
      <div class="hero-top">
        <div class="hero-profit">
          <div class="k">صافي ربح ${other ? `<b class="num">${iso.slice(8)}/${iso.slice(5, 7)}</b>` : 'اليوم'} <button class="exG-uadd hero-add" type="button" data-act="dayForm" data-date="${iso}" aria-label="سجّل يوم أوبر">+</button></div>
          <div class="v"><span class="num" id="hProfit">${money(c2.profit)}</span> <span class="egp">ج.م</span></div>
        </div>
        ${fillStripHTML(iso)}
      </div>
      <div class="hero-grid">
        <div class="hc"><span>الكيلومترات</span><b class="num" id="hKm">${money(c2.km)}</b></div>
        <div class="hc"><span>إجمالي أوبر</span><b class="num" id="hUber">${money(draft.uber || 0)}</b></div>
        <div class="hc"><span>صيانة وزيوت</span><b class="num" id="hMaint">${money(c2.maintTotal)}</b></div>
      </div>
      ${gasFiguresHTML(iso)}
    </div>`;
}
/* شريط التفويلة في كارت أوبر: الضغط عليه بيفتح تعديل التفويلات */
function fillStripHTML(iso){
  return fuelRangeHTML().replace('<div class="fill-strip', '<div id="hFill" data-act="fillEdit" data-date="' + (iso || todayISO()) + '" class="fill-strip');
}
/* تسجيل اليوم تحت كارت أوبر في نفس الصفحة — النتيجة بتتحدّث وهو بيكتب */
function dayFormHTML(){
  if (!S.dayDate) return '';
  const rec = (DB.days || []).filter(x => x.date === S.dayDate)[0];
  const d = S.dayDraft || (rec ? { start: rec.start, end: rec.end, uber: rec.uber } : { start: lastEndKm(S.dayDate), end: '', uber: '' });
  const c = calcDay({ date: S.dayDate, start: d.start, end: d.end, uber: d.uber });
  const paid = gasPaidOn(S.dayDate);
  const left = Math.round(((Number(c.fuel) || 0) - paid) * 100) / 100;
  return `<div class="dayf">
    <div class="dayf-h">
      <span>${rec ? 'تعديل يوم ' : 'سجّل يوم '}<b class="num">${dmy(S.dayDate)}</b></span>
      <button class="dayf-x" type="button" data-act="dayFormClose" aria-label="قفل">✕</button>
    </div>
    <div class="dayf-g">
      <label class="dayf-f"><span>بداية اليوم (كم)</span><input class="input" type="text" inputmode="numeric" id="dfStart" value="${fmtOdo(d.start)}" placeholder="0"></label>
      <label class="dayf-f"><span>نهاية اليوم (كم)</span><input class="input" type="text" inputmode="numeric" id="dfEnd" value="${fmtOdo(d.end)}" placeholder="0"></label>
    </div>
    <label class="dayf-f"><span>إجمالي أوبر</span><input class="input" type="text" inputmode="decimal" id="dfUber" value="${d.uber}" placeholder="0"></label>

    <div class="dayf-b">
      <button class="btn" type="button" data-act="dayFormSave">حفظ</button>
      <button class="btn ghost" type="button" data-act="dayFormClose">إلغاء</button>
    </div>
  </div>`;
}
function dayFormLive(){
  if (!S.dayDate) return;
  const gv = id => { const e = document.getElementById(id); return e ? e.value : ''; };
  const d = { start: gv('dfStart'), end: gv('dfEnd'), uber: gv('dfUber') };
  S.dayDraft = d;
  const c = calcDay({ date: S.dayDate, start: d.start, end: d.end, uber: d.uber });
  const paid = gasPaidOn(S.dayDate);
  const left = Math.round(((Number(c.fuel) || 0) - paid) * 100) / 100;
  const put = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  put('dfProfit', money(c.profit)); put('dfKm', money(c.km)); put('dfFuel', money(c.fuel)); put('dfLeft', money(left));
  const pl = document.getElementById('dfProfit'); if (pl) pl.classList.toggle('neg', c.profit < 0);
  const ll = document.getElementById('dfLeft'); if (ll) ll.classList.toggle('neg', left < 0);
  /* الكارت فوق بيعرض نفس اليوم — يتحدّث معاه */
  if (S.dayDate === (S.heroDate || todayISO())) {
    S.draft = { date: S.dayDate, start: d.start, end: d.end, uber: d.uber, gasPaid: paid };
    put('hProfit', money(c.profit)); put('hKm', money(c.km)); put('hUber', money(d.uber || 0)); put('hMaint', money(c.maintTotal));
    const hf = document.getElementById('hFill');
    if (hf) hf.outerHTML = fillStripHTML(S.heroDate || todayISO());
    const gc = document.getElementById('gFigCost'); if (gc) gc.textContent = money(c.fuel);
    const gl = document.getElementById('gFigLeft'); if (gl) { gl.textContent = money(left); gl.classList.toggle('neg', left < 0); }
  }
}
const LOG_EYE = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
/* سجل أوبر: أيامه على الرئيسية نفسها — العين بتفتح اليوم في مكانه من غير أي صفحة تانية */
function uberLogHTML(){
  const days = (DB.days || []).filter(d => d && d.date).slice().sort((a,b)=> a.date < b.date ? 1 : -1);
  const shown = S.heroDate || todayISO();
  const rows = !S.logOpen ? '' : (days.length ? days.map(d => {
    const c = calcDay(d);
    const on = d.date === shown;
    /* v385: صف السجل بقى div عشان جوّاه زرار حذف اليوم (زرار جوه زرار مش صحيح) */
    return `<div class="exG-lrow${on ? ' on' : ''}" data-act="heroDay" data-date="${d.date}" role="button" tabindex="0">
        <span class="exG-ld"><b>${dmy(d.date)}</b><em>${dayName(d.date)}</em></span>
        <span class="exG-lp ${c.profit >= 0 ? 'pos' : 'neg'}"><i>صافي الربح</i><b class="num">${money(c.profit)}</b></span>
        <button class="exG-ldel" data-act="delDay" data-date="${d.date}" type="button" aria-label="حذف اليوم"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M6 6l1 14h10l1-14"/><path d="M10 11v5M14 11v5"/></svg></button>
        <span class="exG-leye${on ? ' on' : ''}">${LOG_EYE}</span>
      </div>`;
  }).join('') : '<div class="empty">مفيش أيام</div>');
  return `<div class="exG-days${S.logOpen ? ' open' : ''}">
      <button class="exG-days-h" type="button" data-act="logToggle" aria-expanded="${S.logOpen ? 'true' : 'false'}">
        <span>سجل أوبر</span>
        <svg class="one-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      ${S.logOpen ? `<div class="exG-days-list">${rows}</div>` : ''}
    </div>`;
}
function jamCountText(){
  const n = (DB.fixed || []).filter(isJam).length;
  return n ? n + (n === 1 ? ' جمعية' : ' جمعيات') : '';
}
function jamNextText(){
  const rows = (DB.fixed || []).filter(isJam);
  if (!rows.length) return '\u2014';
  const nx = rows.map(f => jamNextPay(f)).filter(Boolean).sort()[0];
  return nx ? jamMonthLabel(nx) : '\u2014';
}
/* H: أوبر فوق ككارت كبير، وتحته المصاريف بحلقة صغيرة، وزر لاصق تحت */
function expensesH(){
  const { D, tot, fix, vr } = expItemsSorted();
  const u = uberToday();
  const pf = tot ? Math.round((Number(D.fx) || 0) / tot * 100) : 0;
  return `<div class="exH">
    <div class="exH-uber">
      <div class="exH-uber-h"><span>أوبر · النهاردة</span><a href="#/today">افتح</a></div>
      <b class="num exH-uber-v">${money(u.profit)} <i>ج.م</i></b>
      <div class="exH-uber-r"><span>صافي الربح</span><i>·</i><span>${money(u.km)} كم</span><i>·</i><span>أوبر ${money(u.uber)}</span></div>
    </div>
    <div class="exH-sum">
      <div class="exH-ring">${donutHTML(D.fx, D.vr, 104)}</div>
      <div class="exH-sum-l">
        <span>إجمالي المصاريف</span>
        <b class="num">${money(tot)} <i>ج.م</i></b>
        <em>ثابتة <b class="num">${pf}%</b> · متغيرة <b class="num">${100 - pf}%</b></em>
      </div>
    </div>
    ${oneAcc('v', 'المتغيرة', vr.length + ' بنود · <b class="num">' + (100 - pf) + '%</b>', money(D.vr) + ' <i>ج.م</i>', vr.length ? vr.map(it => oneRow(it, tot)).join('') : '<div class="empty">مفيش مصاريف متغيرة</div>')}
    ${oneAcc('f', 'الثابتة', fix.length + ' بنود · <b class="num">' + pf + '%</b>', money(D.fx) + ' <i>ج.م</i>', fix.length ? fix.map(it => oneRow(it, tot)).join('') : '<div class="empty">مفيش بنود ثابتة</div>')}
    ${oneAcc('j', 'الجمعية', jamCountText() + (jamCountText() ? ' · أقرب قبض' : ''), jamNextText(), jamCardHTML())}
    <button class="exH-add" data-act="addVar"><span class="exH-add-i">+</span><span>سجّل مصروف</span></button>
  </div>`;
}
/* I: بيان مسطّح — شريط علوي بحلقة صغيرة وزر إضافة مربع، وتحته سطور */
function expensesI(){
  const { D, tot, fix, vr } = expItemsSorted();
  const u = uberToday();
  const pf = tot ? Math.round((Number(D.fx) || 0) / tot * 100) : 0;
  return `<div class="exI">
    <div class="exI-top">
      <div class="exI-ring">${donutHTML(D.fx, D.vr, 78)}</div>
      <div class="exI-tl"><span>إجمالي المصاريف</span><b class="num">${money(tot)} <i>ج.م</i></b></div>
      <button class="exI-add" data-act="addVar" aria-label="إضافة مصروف">+</button>
    </div>
    <div class="exI-bar"><i class="f" style="width:${pf}%"></i><i class="v" style="width:${100 - pf}%"></i></div>
    <div class="exI-list">
      ${oneAcc('u', 'أوبر', 'صافي ربح النهاردة', money(u.profit) + ' <i>ج.م</i>',
        `<div class="one-kv"><div><span>الكيلومترات</span><b class="num">${money(u.km)}</b></div><div><span>إجمالي أوبر</span><b class="num">${money(u.uber)}</b></div></div>
         <a class="one-link" href="#/today"><span>افتح شاشة أوبر</span><i>‹</i></a>`)}
      ${oneAcc('j', 'الجمعية', jamCountText() + (jamCountText() ? ' · أقرب قبض' : ''), jamNextText(), jamCardHTML())}
      ${oneAcc('v', 'المتغيرة', vr.length + ' بنود', money(D.vr) + ' <i>ج.م</i>', vr.length ? vr.map(it => oneRow(it, tot)).join('') : '<div class="empty">مفيش مصاريف متغيرة</div>')}
      ${oneAcc('f', 'الثابتة', fix.length + ' بنود', money(D.fx) + ' <i>ج.م</i>', fix.length ? fix.map(it => oneRow(it, tot)).join('') : '<div class="empty">مفيش بنود ثابتة</div>')}
    </div>
  </div>`;
}
/* ================= إضافة مصروف: اختار من بنودك أو بند جديد ================= */
/* البنزين والغاز ليهم مسارهم في التفويلة — مش بيظهروا في قايمة إضافة مصروف */
function isFuelName(name){
  const t = String(name || '').replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim();
  if (!t) return false;
  if (t.indexOf('بنزين') >= 0) return true;
  if (t.indexOf('غاز') >= 0) {
    /* أنبوبة/غاز البيت مش بنزين العربية */
    if (/بوتاجاز|أنبوبة|انبوبة|منزل|البيت|مطبخ/.test(t)) return false;
    return true;
  }
  return false;
}
function expNameList(){
  const out = [], seen = {};
  (DB.variable || []).slice().sort(varByOrd).forEach(v => {
    if (!v || v.purch) return;
    const n = String(v.name || '').trim();
    if (!n || seen[n] || isFuelName(n)) return;
    seen[n] = 1;
    out.push({ n, icon: v.icon || expIconKey(n), kind:'var', id: v.id });
  });
  (DB.fixed || []).forEach(f => {
    const n = String(f.name || '').trim();
    if (!n || seen[n] || isFuelName(n)) return;
    seen[n] = 1;
    out.push({ n, icon: f.icon || expIconKey(n), kind:'fix', id:f.id });
  });
  return out;
}
function expAddSheet(only){
  /* شاشة الإضافة بقت في نفس الصفحة (مش منبثقة) */
  S.expAdd = { step:1, name:'', icon:'', kind: only === 'fixed' ? 'fix' : 'var', id:'', only: only || '' };
  S.expAddOpen = true;
  S.dayDate = null; S.dayDraft = null;
  /* لو قايمة المصاريف مفتوحة، بنقفلها عشان شاشة الإضافة تبان في الصفحة */
  const sx = document.getElementById('expSheet');
  if (sx) { sx.remove(); if (typeof syncSheetLock === 'function') syncSheetLock(); if (typeof syncBackGuard === 'function') syncBackGuard(); }
  render();
}
function expAddPanelHTML(){
  if (!S.expAddOpen) return '';
  const st = S.expAdd || {};
  const title = st.only === 'fixed' ? 'علم على مصروف ثابت' : st.only === 'var' ? 'مصروف متغير' : 'إضافة مصروف';
  return `<div class="dayf expadd-inline">
    <div class="dayf-h"><span>${title}</span><button class="dayf-x" type="button" data-act="expAddClose" aria-label="قفل">✕</button></div>
    <div class="expadd-body" id="expAddBody"></div>
  </div>`;
}
function renderExpAdd(){
  const b = document.getElementById('expAddBody');
  if (!b) return;
  const st = S.expAdd || (S.expAdd = { step:1 });
  if (st.step === 2) {
    b.innerHTML = `
      <div class="qa-sel"><span class="qa-ic">${expIconSvg(st.icon || expIconKey(st.name), 20)}</span><b>${esc(st.name)}</b></div>
      <div class="field"><label>المبلغ</label><input class="input" id="expAddAmt" type="text" inputmode="decimal"></div>
      <div class="btn-row" style="margin-top:2px">
        <button class="btn" data-act="expSave2">حفظ</button>
        <button class="btn ghost" data-act="expBack">‹ تغيير البند</button>
      </div>`;
    return;
  }
  if (st.step === 3) {
    const k = st.kind || 'var';
    b.innerHTML = `
      <div class="field"><label>نوع المصروف</label>
        <div class="kind-pick">
          <button type="button" class="kp${k === 'var' ? ' on' : ''}" data-act="expKind" data-k="var">مصروف متغير</button>
          <button type="button" class="kp${k === 'fix' ? ' on' : ''}" data-act="expKind" data-k="fix">بند ثابت</button>
        </div>
      </div>
      <div class="field"><label>اسم البند</label><input class="input" id="expAddName" value="${esc(st.name || '')}"></div>
      <div class="btn-row" style="margin-top:2px">
        <button class="btn" data-act="expNewNext">التالي</button>
        <button class="btn ghost" data-act="expBack">‹ رجوع</button>
      </div>`;
    return;
  }
  const list = expNameList();
  const only = st.only || '';
  const vars = list.filter(x => x.kind === 'var' && only !== 'fixed'), fixes = list.filter(x => x.kind === 'fix' && only !== 'var');
  const D = expData();
  const editing = st.mode === 'edit';
  const tile = x => {
    let done = false, amt = 0, status = '';
    if (x.kind === 'fix' && x.id) {
      const f = (DB.fixed || []).filter(y => y.id === x.id)[0];
      done = !!(f && fixedPaid(f, monthKeyNow()));
      amt = f ? (Number(f.amount) || 0) : 0;
      status = done ? 'مدفوع' : 'لسه';
    } else {
      const v = (DB.variable || []).filter(y => !y.purch && String(y.name || '').trim() === x.n)[0];
      amt = v ? D.vAmt(v) : 0;
    }
    const act = editing ? (x.kind === 'fix' ? 'fixedSheet' : 'purchSheet') : 'expPick';
    return `<button class="qa-t${done ? ' done' : ''}" data-act="${act}" data-kind="${x.kind}" data-n="${esc(x.n)}"${x.id ? ` data-id="${x.id}"` : ''}>
      <span class="qa-ic">${expIconSvg(x.icon, 20)}</span><span class="qa-n">${esc(x.n)}</span>
      <span class="qa-v"><b class="num">${amt ? money(amt) : '0'}</b><i>ج.م</i></span>
      ${status ? `<span class="qa-st ${done ? 'ok' : 'due'}">${status}</span>` : ''}
      ${done ? '<span class="qa-done">✓</span>' : ''}</button>`;
  };
  b.innerHTML = `
    ${editing ? '<div class="qa-edit-h">دوس على البند اللي عايز تعدله</div>' : ''}
    ${vars.length ? `<div class="qa-h">المتغيرة</div><div class="qa-grid">${vars.map(tile).join('')}</div>` : ''}
    ${fixes.length ? `<div class="qa-h">الثابتة</div><div class="qa-grid">${fixes.map(tile).join('')}</div>` : ''}
    ${(!vars.length && !fixes.length) ? '<div class="empty">مفيش بنود محفوظة</div>' : ''}
    ${editing
      ? '<button class="btn ghost" style="margin-top:14px" data-act="expPickMode" data-m="add">خلاص</button>'
      : `<button class="btn soft" style="margin-top:14px" data-act="expNew">+ بند جديد</button>
         ${(vars.length || fixes.length) ? '<button class="btn ghost" style="margin-top:8px" data-act="expPickMode" data-m="edit">تعديل بند موجود</button>' : ''}`}`;
}
function expAddPick(kind, name, id){
  const st = S.expAdd || (S.expAdd = {});
  if (kind === 'fix' && id) {
    const f = (DB.fixed || []).filter(x => x.id === id)[0];
    if (f) {
      const mk = monthKeyNow();
      const wasPaid = fixedPaid(f, mk);
      /* علامة ✓ بالتبديل: تدوس يتعلم مدفوع، وتدوس تاني تتمسح ويرجع «لسه» */
      setFixedPaid(f, mk, !wasPaid);
      render();
      if (document.getElementById('expSheet')) refreshExp();
      renderExpAdd();
      toast(esc(f.name) + (wasPaid ? ' رجع لسه' : ' مدفوع ✓'));
      return;
    }
  }
  st.step = 2; st.kind = kind; st.name = name; st.id = id || '';
  st.icon = (expNameList().filter(x => x.n === name && x.kind === kind)[0] || {}).icon || expIconKey(name);
  renderExpAdd();
}
function expAddNewNext(){
  const inp = document.getElementById('expAddName');
  const nm = inp ? String(inp.value || '').trim() : '';
  if (!nm) { toast('اكتب اسم البند'); if (inp) inp.focus(); return; }
  const hid = document.querySelector('#modalWrap [data-mk="icon"]') || document.querySelector('[data-mk="icon"]');
  const st = S.expAdd || (S.expAdd = {});
  st.name = nm; st.kind = st.kind || 'var'; st.id = '';
  st.icon = (hid && hid.value) ? hid.value : expIconKey(nm);
  st.step = 2;
  renderExpAdd();
}
function expAddSave(){
  const st = S.expAdd || {};
  const inp = document.getElementById('expAddAmt');
  const amt = Number(String(inp ? inp.value : '').replace(/[^\d.]/g, '')) || 0;
  if (!amt) { toast('اكتب المبلغ'); if (inp) inp.focus(); return; }
  if (st.kind === 'fix') {
    DB.fixed.push({ id:uid('f'), name: st.name, amount: amt, paid:false, date: todayISO(), icon: st.icon || expIconKey(st.name) });
  } else {
    DB.variable.push({ id:uid('v'), date: todayISO(), name: st.name, amount: amt, icon: st.icon || expIconKey(st.name), ord: nextVarOrd() });
  }
  saveDB();
  S.expAddOpen = false; S.expAdd = null;
  toast('تمت الإضافة ✓');
  render();
}
function viewExpenses(){
  const q = new URLSearchParams(location.search);
  if (q.get('tab')) S.seg = q.get('tab');
  /* الإضافة بقت بعلامة + صغيرة جنب عنوان كل قسم */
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
  { k:'oil',   name:'زيت ماتور', grp:'oils' },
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
/* v395: آخر قراءة عداد مسجلة — الأحدث بين آخر بند صيانة وآخر يوم في السجل */
function lastOdoReading(){
  let best = null;
  const ds = (DB.days || []).filter(d => Number(d.end) > 0).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  if (ds.length) { const d = ds[ds.length-1]; best = { odo: Number(d.end) || 0, date: String(d.date || ''), src:'log' }; }
  const ml = (DB.settings && DB.settings.maintLast) || {};
  Object.keys(ml).forEach(k => {
    const r = ml[k] || {};
    const o = Number(r.odo) || 0;
    if (!(o > 0)) return;
    const dt = String(r.date || '');
    if (!best || dt > best.date || (dt === best.date && o > best.odo)) best = { odo: o, date: dt, src:'maint' };
  });
  return best;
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
  const per = expPeriod();
  return (typeof maintLaborInFor === 'function') ? maintLaborInFor(k, per.from, per.to) : itemLabor(k);
}
/* سعر القطعة اللي بيكتبه في البند (إجباري في الشاشة) */
function itemPrice(k){
  const v = Number(((DB.settings && DB.settings.maintPrice) || {})[k]);
  return isFinite(v) && v > 0 ? v : 0;
}
function setItemAdded(k, d){
  if (!DB.settings.maintAdded) DB.settings.maintAdded = {};
  if (d) DB.settings.maintAdded[k] = d;
}
/* ================= الصنايعية وقطع الغيار ================= */
function contactsOf(kind){
  if (!DB.contacts) DB.contacts = { mech: [], parts: [] };
  if (!Array.isArray(DB.contacts[kind])) DB.contacts[kind] = [];
  return DB.contacts[kind];
}
/* مفتاح الرقم للمقارنة: 01001234567 = +20 100 123 4567 = 00201001234567 */
function normPhone(p){
  let d = String(p || '').replace(/[^\d+]/g, '').replace(/^\+/, '');
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.length === 12 && d.indexOf('20') === 0) d = '0' + d.slice(2);
  else if (d.length === 10 && d.indexOf('1') === 0) d = '0' + d;
  return d;
}
/* كل أرقام جهة الاتصال (بيدعم القديم اللي كان رقم واحد) ومن غير تكرار */
function contactPhones(c){
  if (!c) return [];
  const out = [];
  const push = p => {
    const t = String(p || '').trim();
    if (!t) return;
    const k = normPhone(t);
    if (!k) return;
    if (out.some(x => normPhone(x) === k)) return;
    out.push(t);
  };
  if (Array.isArray(c.phones)) c.phones.forEach(push);
  push(c.phone);
  return out;
}
function setContactPhones(c, arr){
  const list = [];
  (arr || []).forEach(p => {
    const t = String(p || '').trim();
    if (!t) return;
    const k = normPhone(t);
    if (!k) return;
    if (list.some(x => normPhone(x) === k)) return;
    list.push(t);
  });
  c.phones = list;
  c.phone = list[0] || '';
}
/* رقم واتساب دولي: 01xxxxxxxxx → 201xxxxxxxxx */
function waLink(p){
  let d = String(p || '').replace(/[^0-9+]/g, '').replace(/^\+/, '');
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.length === 11 && d.indexOf('0') === 0) d = '20' + d.slice(1);
  else if (d.length === 10 && d.indexOf('1') === 0) d = '20' + d;
  return 'https://wa.me/' + d;
}
const IC_WA = '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 1.8a8.2 8.2 0 1 1-4.2 15.2l-.4-.2-3 .8.8-2.9-.2-.4A8.2 8.2 0 0 1 12 3.8Z"/><path d="M9.3 7.4c-.2 0-.5.1-.7.4-.3.3-.8.9-.8 1.9s.8 2 1 2.2c.1.1 1.5 2.4 3.7 3.3 1.9.7 2.2.6 2.6.6.5 0 1.4-.6 1.6-1.2.2-.6.2-1 .1-1.1-.1-.1-.2-.2-.5-.3l-1.6-.8c-.2-.1-.4-.1-.6.1l-.6.8c-.1.1-.3.2-.5.1-.3-.1-1-.4-1.9-1.2-.7-.6-1.1-1.3-1.2-1.5-.1-.2 0-.3.1-.4l.4-.5c.1-.2.1-.3 0-.5l-.7-1.6c-.1-.3-.3-.3-.4-.3Z"/></svg>';

const IC_CALL = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z"/></svg>';/* القايمة المجمّعة: صنايعية + تجار قطع غيار، وكل واحد معروف نوعه */

const IC_CHEV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';function allContacts(){
  return contactsOf('mech').map(x => ({ id:x.id, name:x.name, phone:(contactPhones(x)[0] || ''), kind:'mech' }))
    .concat(contactsOf('parts').map(x => ({ id:x.id, name:x.name, phone:(contactPhones(x)[0] || ''), kind:'parts' })));
}
function contactById(id){ return allContacts().filter(x => x.id === id)[0] || null; }
/* خانة اختيار من الكونتاكتس: بتفتح ليستة جواها صنايعية وقطع غيار */
function contactPickerHTML(mk, selId, label, only, compact){
  const cur = selId ? contactById(selId) : null;
  const one = (id, name, kind) => `<button type="button" class="pick-row" data-act="pickContact" data-target="${mk}" data-id="${esc(id)}" data-name="${esc(name)}"><span class="pr-nm">${esc(name)}</span>${kind ? `<span class="pr-type ${kind === 'parts' ? 'tr' : 'mn'}">${kind === 'parts' ? 'تاجر' : 'صانيعي'}</span>` : ''}</button>`;
  const block = (list, lab, kind) => list.length ? `<div class="pick-lab">${lab}</div>` + list.map(c => one(c.id, c.name, kind)).join('') : '';
  const cls = compact ? 'field mbar pick' : 'field';
  const lab = compact ? `<span class="mbar-l">${label}</span>` : `<label>${label} <span class="fopt">اختياري</span></label>`;
  return `<div class="${cls}">${lab}
    <input type="hidden" data-mk="${mk}" value="${cur ? esc(cur.id) : ''}">
    <button type="button" class="pick-field" data-act="togglePick" data-target="${mk}"><span class="pf-val">${cur ? esc(cur.name) : 'بدون'}</span><span class="pf-ar"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#8A9AA3" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></span></button>
    <div class="pick-list" id="pick-${mk}" style="display:none">
      ${one('', 'بدون', '')}
      ${only === 'parts' ? '' : block(contactsOf('mech'), 'صنايعية', 'mech')}
      ${only === 'mech' ? '' : block(contactsOf('parts'), only === 'parts' ? 'تجار' : 'قطع غيار', 'parts')}
    </div>
  </div>`;
}
function contactOptions(sel){
  const opt = (list, lab) => list.length
    ? `<optgroup label="${lab}">` + list.map(m => `<option value="${esc(m.id)}"${m.id === sel ? ' selected' : ''}>${esc(m.name)}${m.phone ? ' — ' + esc(m.phone) : ''}</option>`).join('') + '</optgroup>'
    : '';
  return '<option value="">بدون</option>' + opt(contactsOf('mech'), 'صنايعية') + opt(contactsOf('parts'), 'قطع غيار');
}
function mechOf(k){
  const id = ((DB.settings && DB.settings.maintMech) || {})[k];
  return id ? contactById(id) : null;
}
function srcOf(k){
  const id = ((DB.settings && DB.settings.maintSrc) || {})[k];
  return id ? contactById(id) : null;
}
function viewContacts(){
  const sec = (kind, title) => {
    const list = contactsOf(kind);
    const rows = list.map(c => `
      <div class="c-row tap-row" data-act="editContact" data-kind="${kind}" data-id="${c.id}">
        <div class="c-av">${esc((c.name || '?').slice(0, 1))}</div>
        <div class="c-mid">
          <div class="c-nm">${esc(c.name)} <span class="c-type">${kind === 'parts' ? 'تاجر' : 'صانيعي'}</span></div>
          ${(contactPhones(c).length ? contactPhones(c) : ['']).map(p => p ? `<div class="c-line">
            <a class="c-ph num" href="tel:${esc(p)}">${esc(p)}</a>
            <a class="c-call" href="tel:${esc(p)}" aria-label="اتصال" title="اتصال">${IC_CALL}</a>
            <a class="c-wa" href="${waLink(p)}" aria-label="واتساب" title="واتساب">${IC_WA}</a>
          </div>` : `<div class="c-line"><span class="c-ph muted">بدون رقم</span></div>`).join('')}
        </div>
      </div>`).join('');
    return `<div class="card">
      <div class="between" style="margin-bottom:8px">
        <div style="font-weight:800">${title} <span class="muted tiny">${list.length}</span></div>
        <button class="mini-chip" data-act="addContact" data-kind="${kind}">+ جديد</button>
      </div>
      ${rows || '<div class="empty">مفيش أسماء</div>'}
    </div>`;
  };
  viewEl.innerHTML = `<a class="back" href="#/maint">‹ رجوع للصيانة والزيوت</a>` + sec('mech', 'الصنايعية') + sec('parts', 'قطع الغيار');
}
/* دفتر تليفونات الموبايل: كروم أندرويد عنده Contact Picker، والأبلكيشن عنده الجسر الأصلي */
function contactsPickerSupported(){
  return !!(window.ContactsManager && navigator.contacts && typeof navigator.contacts.select === 'function');
}
function nativeContactPick(){
  return !!(window.AndroidSave && typeof window.AndroidSave.pickContact === 'function');
}
function fillContactFields(nm, ph){
  const nEl = document.querySelector('#modalWrap [data-mk="name"]');
  if (nEl && nm) nEl.value = nm;
  const list = (Array.isArray(ph) ? ph : (ph ? [ph] : [])).map(x => String(x || '').trim()).filter(Boolean);
  const slots = () => [...document.querySelectorAll('#phoneBox input[data-mk]')];
  const seen = slots().map(i => normPhone(i.value)).filter(Boolean);
  list.forEach(p => {
    const k = normPhone(p);
    if (!k || seen.indexOf(k) >= 0) return;   /* نفس الرقم متسجلش مرتين */
    seen.push(k);
    let el = slots().filter(i => !String(i.value || '').trim())[0];
    if (!el) { addPhoneRow(); el = slots().filter(i => !String(i.value || '').trim())[0]; }
    if (el) el.value = p;
  });
}
/* نص ملزوق زي «عم صابر\n+20 100 123 4567» أو «01012345678 - عم صابر» */
function parseContactText(t){
  let s = String(t || '').replace(/\u00a0/g, ' ').trim();
  if (!s) return { name:'', phone:'' };
  const m = s.match(/(\+?\d[\d\s\-()]{5,}\d)/);
  let phone = '', name = s;
  if (m) {
    phone = m[1].replace(/[^\d+]/g, '');
    name = (s.slice(0, m.index) + ' ' + s.slice(m.index + m[1].length));
  }
  name = name.replace(/[\r\n\t]+/g, ' ').replace(/[,;:|•·\-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (/^\+?\d[\d\s]*$/.test(name)) name = '';
  return { name:name, phone:phone };
}
function phoneFieldHTML(i, val){
  const mk = (i === 0) ? 'phone' : ('phone' + (i + 1));
  const lab = (i === 0) ? 'رقم التليفون' : ('رقم ' + (i + 1));
  return `<div class="field"><label>${lab}</label><input class="input num-in" type="tel" data-mk="${mk}" value="${esc(val || '')}"></div>`;
}
function addPhoneRow(){
  const box = document.getElementById('phoneBox');
  if (!box) return;
  const n = box.querySelectorAll('input[data-mk]').length;
  if (n >= 5) { toast('الحد 5 أرقام'); return; }
  box.insertAdjacentHTML('beforeend', phoneFieldHTML(n, ''));
  const last = box.querySelectorAll('input[data-mk]')[n];
  if (last) last.focus();
}
function contactSheet(kind, id){
  const list = contactsOf(kind);
  const cur = id ? list.filter(x => x.id === id)[0] : null;
  const what = (kind === 'parts') ? 'محل قطع غيار' : 'صانيعي';
  return modal((cur ? 'تعديل ' : '') + what, `
      ${(nativeContactPick() || contactsPickerSupported()) ? `<button type="button" class="btn ghost" data-act="pickFromPhone" style="width:100%;margin-bottom:8px">من الأرقام</button>` : ''}
      <button type="button" class="drawer-ver" data-act="pasteContact" style="width:100%;margin:0 0 10px;text-align:center;font-size:13.5px;color:var(--green)">أو الصق الرقم من دفتر التليفونات</button>
      <div class="field" id="pasteWrap" style="display:none">
        <label>الصق الاسم والرقم</label>
        <textarea class="input" data-mk="paste" rows="2"></textarea>
        <button type="button" class="mini-chip" data-act="pasteApply" style="margin-top:8px">تم</button>
      </div>
      <div class="field"><label>الاسم</label><input class="input" data-mk="name" value="${esc(cur ? cur.name : '')}"></div>
      <div id="phoneBox">${(() => {
        const phs = cur ? contactPhones(cur) : [];
        const n = Math.max(1, phs.length);
        let out = '';
        for (let i = 0; i < n; i++) out += phoneFieldHTML(i, phs[i] || '');
        return out;
      })()}</div>
      <button type="button" class="mini-chip" data-act="addPhoneRow" style="margin:-2px 4px 10px">+ رقم تاني</button>`, v => {
        const nm = String(v.name || '').trim();
        const phonesIn = [...document.querySelectorAll('#phoneBox input[data-mk]')].map(i => String(i.value || '').trim()).filter(Boolean);
        if (!nm) { toast('اكتب الاسم'); return false; }
        if (!phonesIn.length) { toast('اكتب الرقم'); return false; }
        const nmKey = nm.replace(/\s+/g, ' ').trim();
        const same = list.filter(x => String(x.name || '').replace(/\s+/g, ' ').trim() === nmKey);
        if (cur) {
          cur.name = nm;
          setContactPhones(cur, phonesIn);
          delete cur.note;
          /* لو فيه نسخة تانية بنفس الاسم: أرقامها تتنقل عليه وتتشال */
          same.forEach(o => { if (o !== cur) { setContactPhones(cur, contactPhones(cur).concat(contactPhones(o))); DB.contacts[kind] = contactsOf(kind).filter(x => x !== o); } });
        } else if (same.length) {
          /* نفس الاسم موجود: بنضمّ الأرقام عليه بدل ما نعمل نسخة مكررة */
          const one = same[0];
          one.name = nm;
          setContactPhones(one, contactPhones(one).concat(phonesIn));
          same.slice(1).forEach(o => { setContactPhones(one, contactPhones(one).concat(contactPhones(o))); DB.contacts[kind] = contactsOf(kind).filter(x => x !== o); });
        } else { const nc = { id: uid('p'), name: nm }; setContactPhones(nc, phonesIn); list.push(nc); }
        saveDB(); render(); toast('اتحفظ ✓');
      }, 'حفظ',
      cur ? () => { DB.contacts[kind] = contactsOf(kind).filter(x => x.id !== cur.id); saveDB(); render(); toast('اتحذف'); } : null);
}
/* قطع البند المجمّع (بند واحد فيه أكتر من قطعة) */
function itemParts(k){
  const cu = maintCustom().filter(x => x.k === k)[0];
  const arr = (cu && Array.isArray(cu.parts)) ? cu.parts.filter(Boolean) : [];
  return arr.length > 1 ? arr : [];
}
function partsLine(k){
  const ps = itemParts(k);
  if (!ps.length) return '';
  return `<div class="mc-parts">${ps.map(p => `<span>${partIcon(p,12)}${esc(p)}</span>`).join('')}</div>`;
}
/* سعر فلتر الزيت: خانة اختيارية جوه بند زيت الماتور — صفر لو مش مكتوبة */
function oilFilterAmt(k){
  const v = Number(((DB.settings && DB.settings.oilFilter) || {})[k || 'oil']);
  return isFinite(v) && v > 0 ? v : 0;
}
function oilFilterMonth(k){
  const per = expPeriod();
  return (typeof maintFilterInFor === 'function') ? maintFilterInFor(k || 'oil', per.from, per.to) : oilFilterAmt(k);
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
    } else if (km > 0) {
      /* مفيش نقطة بداية مسجلة: نعدّ من العداد الحالي */
      const cur = mode === 'car' ? car : trip;
      o.anchor = cur;
      o.nextOdo = cur + km;
      o.kmLeft = km;
      o.ratio = 1;
      o.overdue = false;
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
  const lastRd = lastOdoReading();
  return modal('بند صيانة جديد', `
      <div class="fsec">
        <div class="fsec-h">البيانات الأساسية</div>
        <div class="field"><label>المجموعة</label>
          <div class="parts grp">
            ${PART_GROUPS.map(g => `<button type="button" class="part" data-act="pickGrp" data-g="${g.g}">${partIcon(g.parts[0],16)}<span>${g.g}</span></button>`).join('')}
            <button type="button" class="part" data-act="pickGrp" data-g="__other">${msIcon('add',16)}<span>قطعة تانية</span></button>
          </div>
        </div>
        <div class="field" id="grpPartsWrap" style="display:none"><label>قطع المجموعة <span class="fopt">اختار واحدة أو أكتر</span></label>
          <div class="parts" id="grpParts"></div>
          <div class="addp-wrap" id="addPartWrap" style="display:none">
            <input class="input" id="newPartName" type="text" value="" placeholder="اسم القطعة">
            <button type="button" class="mini-chip" data-act="addPartConfirm">أضف</button>
          </div>
        </div>
        <div class="field" id="bundleNameWrap" style="display:none"><label>اسم البند</label><input class="input" data-mk="bname" value="" data-auto="1"></div>
        <div class="field" id="otherNameWrap" style="display:none"><label>اسم القطعة</label><input class="input" data-mk="name" value=""></div>
        <input type="hidden" data-mk="part" value="">
        <div class="frow2">
          ${contactPickerHTML('src', '', 'التاجر', 'parts')}
          <div class="field"><label>سعر القطعة</label><input class="input num-in" type="text" inputmode="decimal" data-mk="price" placeholder="0"></div>
        </div>
        <div class="frow2">
          ${contactPickerHTML('mech', '', 'الصانيعي', 'mech')}
          <div class="field"><label>مصناعية</label><input class="input num-in" type="text" inputmode="decimal" data-mk="labor" placeholder="0"></div>
        </div>
      </div>
      <div class="fsec">
        <div class="fsec-h">عداد الكيلومتر <span class="fopt">اختياري</span></div>
        <div class="grid2">
          <div class="field"><label>آخر كم</label><input class="input num-in" type="text" inputmode="numeric" data-mk="last" value="${lastRd ? Math.round(lastRd.odo) : ''}" placeholder="\u2014"></div>
          <div class="field"><label>كل كم</label><input class="input num-in" type="text" inputmode="numeric" data-mk="km" placeholder="\u2014"></div>
        </div>
        ${lastRd ? `<div class="fhint" style="margin:2px 4px 0">آخر قراءة مسجلة${lastRd.date ? ' \u00b7 ' + dmyy(lastRd.date) : ''} \u2014 عدّلها لو مشيت مسافة</div>` : ''}
      </div>
      <div class="fsec">
        <div class="fsec-h">التاريخ والملاحظات</div>
        <div class="field"><label>التاريخ</label>${dateFieldHTML('changeDate', todayISO())}
          <div class="fhint" style="margin:4px 4px 0">بيتسجل أوتوماتيك بتاريخ النهاردة — عدّله لو حابب</div></div>
        <div class="field" style="margin-bottom:0"><label>ملاحظات <span class="fopt">اختياري</span></label><input class="input" data-mk="memo" placeholder=""></div>
      </div>`, v => {
        const sel = String(v.part || '').split('|').map(x => x.trim()).filter(Boolean);
        let nm = '', partsSel = [];
        if (sel.length > 1) { partsSel = sel.slice(); nm = String(v.bname || '').trim() || sel.join(' + '); }
        else if (sel.length === 1) { nm = String(v.bname || '').trim() || sel[0]; }
        else { nm = String(v.name || '').trim(); }
        if (!nm) { toast('اختار القطعة'); return false; }
        const priceNew = (v.price === '' || v.price == null) ? 0 : (numv(v.price) || 0);
        if (!(priceNew > 0)) { toast('اكتب سعر القطعة'); return false; }
        const laborRawNew = String(v.labor == null ? '' : v.labor).trim();
        if (!laborRawNew) { toast('اكتب المصناعية'); return false; }
        const laborNew = numv(laborRawNew) || 0;
        /* v395: التاريخ بيتسجل لوحده (النهاردة افتراضي) وبيتعدل من التقويم */
        const chRawNew = String(v.changeDate || '').trim() || todayISO();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(chRawNew)) { toast('اختار التاريخ الأول'); return false; }
        const km = Number(v.km) || 0;
        /* لو الاسم لبند أساسي كان اتمسح: نرجّعه بدل ما نعمل بند مكرر */
        const base = MAINT_ITEMS.filter(x => x.name === nm)[0];
        if (base && Array.isArray(DB.settings.maintHidden) && DB.settings.maintHidden.indexOf(base.k) >= 0) {
          DB.settings.maintHidden = DB.settings.maintHidden.filter(x => x !== base.k);
          if (km > 0) { if (!DB.settings.maintEvery) DB.settings.maintEvery = {}; DB.settings.maintEvery[base.k] = { km: km }; }
          if (v.mech) { if (!DB.settings.maintMech) DB.settings.maintMech = {}; DB.settings.maintMech[base.k] = v.mech; }
          if (v.src) { if (!DB.settings.maintSrc) DB.settings.maintSrc = {}; DB.settings.maintSrc[base.k] = v.src; }
          const pd0 = Math.round((priceNew + laborNew) * 100) / 100;
          if (pd0 > 0) DB.maintenance.push({ date: chRawNew, item: nm, amount: pd0, note: '', memo: String(v.memo || '').trim() });
          saveDB(); toast('رجّعنا ' + nm + ' ✓'); render(); return;
        }
        const k = 'c' + uid('i').slice(1);
        if (!DB.settings.maintItems) DB.settings.maintItems = [];
        /* البنود الجديدة في قسم الصيانة بس — الزيوت بنودها ثابتة */
        DB.settings.maintItems.push({ k:k, name:nm, grp:'maint', parts:partsSel });
        if (v.mech) { if (!DB.settings.maintMech) DB.settings.maintMech = {}; DB.settings.maintMech[k] = v.mech; }
        if (v.src) { if (!DB.settings.maintSrc) DB.settings.maintSrc = {}; DB.settings.maintSrc[k] = v.src; }
        if (!DB.settings.maintEvery) DB.settings.maintEvery = {};
        DB.settings.maintEvery[k] = { km:km };
        /* v395: العداد اللي في الخانة هو اللي بيتحفظ (متعبّي بآخر قراءة، وبيتعدل لو مشى مسافة) */
        const lastRawNew = String(v.last == null ? '' : v.last).trim();
        const lastValNew = lastRawNew ? (Number(lastRawNew.replace(/[^0-9.]/g, '')) || 0) : odoNow();
        maintLastSet(k, lastValNew > 0 ? lastValNew : odoNow(), chRawNew);
        setItemAdded(k, chRawNew);
        if (!DB.settings.maintPrice) DB.settings.maintPrice = {};
        DB.settings.maintPrice[k] = Math.round(priceNew * 100) / 100;
        if (!DB.settings.maintLabor) DB.settings.maintLabor = {};
        DB.settings.maintLabor[k] = Math.round(laborNew * 100) / 100;
        if (!DB.settings.maintLaborDate) DB.settings.maintLaborDate = {};
        DB.settings.maintLaborDate[k] = chRawNew;
        if (!DB.settings.maintChange) DB.settings.maintChange = {};
        DB.settings.maintChange[k] = chRawNew;
        const paid = Math.round((priceNew + laborNew) * 100) / 100;
        const memoNew = String(v.memo || '').trim();
        if (paid > 0) DB.maintenance.push({ date: chRawNew, item: nm, amount: paid, note: '', memo: memoNew });
        saveDB();
        toast('تمت الإضافة \u2713 \u00b7 ' + money(paid));
        render();
      }, 'حفظ');
}
/* v401: «غيرت زيت» — شيت بسيط: تمن الزيت + تمن الفلتر (+ مصناعية اختياري) وخلاص.
   العداد بيبدأ من القراءة الحالية، التاريخ النهاردة، والفلوس بتتصفر وتبدأ من أول وجديد. */
function oilChangeSheet(k){
  const nm = itemName(k) || 'زيت';
  const odo = Math.round(odoNow());
  const today = todayISO();
  const extra = `<details class="fold"><summary>تفاصيل زيادة (اختياري)</summary>
      <div class="frow2">
        ${contactPickerHTML('src', ((DB.settings.maintSrc || {})[k]) || '', 'التاجر', 'parts', true)}
        ${contactPickerHTML('mech', ((DB.settings.maintMech || {})[k]) || '', 'الصنايعي', 'mech', true)}
      </div>
      <div class="field" style="margin-bottom:0"><label>ملاحظات <span class="fopt">اختياري</span></label><input class="input" data-mk="memo" value="${esc(itemMemo(k))}" placeholder=""></div>
    </details>`;
  return modal('غيرت ' + nm, `
      <div class="fsec">
        <div class="field"><label>تمن الزيت</label><input class="input num-in" type="text" inputmode="decimal" data-mk="price" placeholder="0"></div>
        <div class="field"><label>تمن الفلتر <span class="fopt">اكتب 0 لو مش غيّرته</span></label><input class="input num-in" type="text" inputmode="decimal" data-mk="filter" placeholder="0"></div>
        <div class="field"><label>مصناعية <span class="fopt">اختياري</span></label><input class="input num-in" type="text" inputmode="decimal" data-mk="labor" placeholder="0"></div>
        <div class="ochg-info">العداد: <b class="num">${money(odo)} كم</b> · التاريخ: <b class="num">${dmy(today)}</b></div>
        ${extra}
      </div>`, v => {
        const price = numv(v.price) || 0;
        if (!(price > 0)) { toast('اكتب تمن الزيت'); return false; }
        const filt = Math.max(0, numv(v.filter) || 0);
        const labor = Math.max(0, numv(v.labor) || 0);
        const total = Math.round((price + filt + labor) * 100) / 100;
        if (!DB.settings.maintPrice) DB.settings.maintPrice = {};
        DB.settings.maintPrice[k] = Math.round(price * 100) / 100;
        if (!DB.settings.oilFilter) DB.settings.oilFilter = {};
        if (!DB.settings.oilFilterDate) DB.settings.oilFilterDate = {};
        if (filt > 0) { DB.settings.oilFilter[k] = Math.round(filt * 100) / 100; DB.settings.oilFilterDate[k] = today; }
        else { delete DB.settings.oilFilter[k]; delete DB.settings.oilFilterDate[k]; }
        if (!DB.settings.maintLabor) DB.settings.maintLabor = {};
        if (!DB.settings.maintLaborDate) DB.settings.maintLaborDate = {};
        if (labor > 0) { DB.settings.maintLabor[k] = Math.round(labor * 100) / 100; DB.settings.maintLaborDate[k] = today; }
        else { delete DB.settings.maintLabor[k]; delete DB.settings.maintLaborDate[k]; }
        if (!DB.settings.maintChange) DB.settings.maintChange = {};
        DB.settings.maintChange[k] = today;
        /* العداد بيبدأ عدّ من جديد من القراءة الحالية */
        DB.settings.maintLast = DB.settings.maintLast || {};
        const prev = maintLastGet(k) || {};
        const next = { odo: odoNow(), date: today };
        if (prev.car) next.car = prev.car;
        DB.settings.maintLast[k] = next;
        /* الفلوس بتتصفر: احتياطي البند يبدأ من صفر من الشهر ده */
        if (!DB.settings.maintReset) DB.settings.maintReset = {};
        DB.settings.maintReset[k] = today;
        /* الدفعة بتتسجل في سجل الصيانة بتاريخ النهاردة */
        const memoIn = String(v.memo || '').trim();
        if (total > 0) DB.maintenance.push({ date: today, item: nm, amount: total, note: '', memo: memoIn });
        if (v.mech) { if (!DB.settings.maintMech) DB.settings.maintMech = {}; DB.settings.maintMech[k] = v.mech; }
        if (v.src) { if (!DB.settings.maintSrc) DB.settings.maintSrc = {}; DB.settings.maintSrc[k] = v.src; }
        saveDB();
        toast('اتسجلت ' + money(total) + ' ج.م \u2713');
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
  /* العدادات اللي تتقرا في الشاشة */
  const _o = (maintDue().out[k] || {});
  const _due = maintDue();
  const sheetOdo = {
    cur: Math.round(_o.mode === 'car' ? _due.carOdo : _due.kmNow),
    next: _o.nextOdo == null ? null : Math.round(_o.nextOdo)
  };
  return modal('بند الصيانة', `
      <div class="ev-list" data-act="addMaintItem" style="border-bottom:0;margin-bottom:6px">
        <div class="ev-n" style="color:var(--green-dk)">+ بند جديد</div>
        <div class="ev-c">\u2039</div>
      </div>
      <div class="field"><label>اسم القطعة</label><input class="input" data-mk="name" value="${esc(it.name || '')}" placeholder=""></div>
      ${(() => {
        const ps = itemParts(k);
        if (!ps.length) return '';
        const gp = PART_GROUPS.filter(g => g.parts.indexOf(ps[0]) >= 0)[0];
        if (!gp) return '';
        return `<div class="field"><label>قطع البند <span class="fopt">${esc(gp.g)}</span></label>
          <div class="parts" id="grpParts" data-g="${esc(gp.g)}">${partsGridHTML(gp.g, ps)}</div>
          <div class="addp-wrap" id="addPartWrap" style="display:none">
            <input class="input" id="newPartName" type="text" value="" placeholder="اسم القطعة">
            <button type="button" class="mini-chip" data-act="addPartConfirm">أضف</button>
          </div>
          <input type="hidden" data-mk="part" value="${esc(ps.join('|'))}">
        </div>`;
      })()}
      <div class="field"><label>كل كم</label><input class="input" type="text" inputmode="numeric" data-mk="km" value="${ev.km || ''}" placeholder="\u2014"></div>

      <div class="mbar-row">
        ${contactPickerHTML('src', ((DB.settings.maintSrc || {})[k]) || '', 'التاجر', 'parts', true)}
        <div class="mbar"><span class="mbar-l">سعر القطعة</span><input class="input" type="text" inputmode="decimal" data-mk="price" value="${itemPrice(k) ? moneyExact(itemPrice(k)) : ''}" placeholder="0"></div>
      </div>
      ${k === 'oil' ? `<div class="field"><label>سعر فلتر الزيت (اختياري)</label><input class="input" type="text" inputmode="decimal" data-mk="filter" value="${oilFilterAmt(k) ? moneyExact(oilFilterAmt(k)) : ''}" placeholder="\u2014"></div>
` : ''}
      <div class="mbar-row">
        ${contactPickerHTML('mech', ((DB.settings.maintMech || {})[k]) || '', 'الصنايعي', 'mech', true)}
        <div class="mbar"><span class="mbar-l">مصناعية</span><input class="input" type="text" inputmode="decimal" data-mk="labor" value="${itemLabor(k) ? moneyExact(itemLabor(k)) : ''}" placeholder="0"></div>
      </div>
      <div class="field"><label>عداد الكيلومتر (اختياري)</label>
        <div class="odobox">العداد الحالي ${money(sheetOdo.cur)} كم · القادم للتغيير ${sheetOdo.next == null ? '\u2014' : money(sheetOdo.next) + ' كم'}</div>
        <input class="input" style="margin-top:8px" type="text" inputmode="numeric" data-mk="car" value="${(maintLastGet(k) || {}).car ? Math.round(maintLastGet(k).car) : ''}" placeholder="قراءة العداد عند التغيير (اختياري)"></div>
      ${isOilsItem(k)
        ? `<div class="field"><label>التاريخ</label>${dateFieldHTML('changeDate', todayISO())}<div class="fhint" style="margin:4px 4px 0">بيتسجل أوتوماتيك بتاريخ النهاردة \u2014 عدّله لو حابب</div></div>`
        : `<div class="field"><label>التاريخ</label><input class="input locked" readonly value="${dmy(todayISO())}"><div class="fhint" style="margin:4px 4px 0">بيتسجل أوتوماتيك بتاريخ النهاردة</div></div>`}
      <div class="field"><label>ملاحظات (اختياري)</label><input class="input" data-mk="memo" value="${esc(itemMemo(k))}" placeholder=""></div>
      ${(itemPayRows(k).length || itemLabor(k) > 0 || oilFilterAmt(k) > 0) ? `<div class="field"><label>سجل الصيانة على البند</label>
        <div class="paylist">${itemLabor(k) > 0 ? `<div class="payrow"><span>مصناعية${((DB.settings.maintLaborDate||{})[k]) ? ' · ' + dmy(DB.settings.maintLaborDate[k]) : ''}</span><b class="num">${money(itemLabor(k))}</b></div>` : ''}${oilFilterAmt(k) > 0 ? `<div class="payrow"><span>فلتر زيت${((DB.settings.oilFilterDate||{})[k]) ? ' · ' + dmy(DB.settings.oilFilterDate[k]) : ''}</span><b class="num">${money(oilFilterAmt(k))}</b></div>` : ''}${itemPayRows(k).map(p => `<div class="payrow"><span>${p.date ? dmy(p.date) : (p.note === 'مرحّل' ? 'مرحّل' : 'تاريخ غير مسجل')}${p.memo ? `<i class="paynote">${esc(p.memo)}</i>` : ''}</span><b class="num">${money(p.amount)}</b></div>`).join('')}</div></div>` : ''}
      <button class="btn danger" type="button" data-act="delMaintItem" data-k="${k}" style="width:100%;margin:4px 0 12px">حذف البند</button>`, v => {
        const km = Number(v.km) || 0;
        const oldNm = itemName(k);
        const prevKm = Number((maintEvery()[k] || {}).km) || 0;
        const o = {};
        maintItems().forEach(x => o[x.k] = maintEvery()[x.k]);
        o[k] = { km:km };
        DB.settings.maintEvery = o;
        if (!DB.settings.maintGrp) DB.settings.maintGrp = {};
        /* مفيش تغيير قسم من الشاشة: البند بيفضل في قسمه زي ما هو */
        const curGrp0 = (maintItems().filter(x => x.k === k)[0] || {}).grp;
        DB.settings.maintGrp[k] = (v.grp === 'oils') ? 'oils' : (v.grp === 'maint' ? 'maint' : (curGrp0 === 'oils' ? 'oils' : 'maint'));
        if (!DB.settings.maintNames) DB.settings.maintNames = {};
        const base = MAINT_ITEMS.filter(x => x.k === k)[0];
        const nm = String(v.name || '').trim();
        if (nm && (!base || nm !== base.name)) DB.settings.maintNames[k] = nm; else delete DB.settings.maintNames[k];
        const cu = maintCustom().filter(x => x.k === k)[0];
        if (cu) {
          if (nm) cu.name = nm;
          cu.grp = DB.settings.maintGrp[k];
          /* قطع البند المجمّع: لو نزّل لقطعة واحدة بس يبقى بند عادي */
          if (v.part !== undefined) {
            const selE = String(v.part || '').split('|').map(x => x.trim()).filter(Boolean);
            if (selE.length > 1) cu.parts = selE.slice();
            else delete cu.parts;
          }
        }
        /* الدفعات بتتحرك مع الاسم الجديد، والمبلغ اللي كتبه في «دفعت» يبقى هو المدفوع على البند */
        const newNm = itemName(k);
        if (oldNm && newNm && oldNm !== newNm) {
          (DB.maintenance || []).forEach(m => { if (String(m.item || '').trim() === oldNm) m.item = newNm; });
        }
        /* «دفعت» بيعدّل دفعات الشهر الحالي بس — دفعات الشهور التانية ما تتلمسش */
        /* التاريخ مطلوب: مفيش حفظ من غير تاريخ اختاره هو من التقويم */
        const chRaw = isOilsItem(k) ? String(v.changeDate || '').trim() : todayISO();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(chRaw)) { toast('اختار التاريخ الأول'); return false; }
        const chDate = chRaw;
        if (!DB.settings.maintChange) DB.settings.maintChange = {};
        if (chDate) DB.settings.maintChange[k] = chDate; else delete DB.settings.maintChange[k];
        const chPer = chDate ? monthRangeForDate(chDate) : expPeriod();
        /* سعر القطعة والمصناعية إجباريين */
        const priceIn = (v.price === '' || v.price == null) ? 0 : (numv(v.price) || 0);
        if (!(priceIn > 0)) { toast('اكتب سعر القطعة'); return false; }
        const laborRaw = String(v.labor == null ? '' : v.labor).trim();
        if (!laborRaw) { toast('اكتب المصناعية'); return false; }
        const laborIn0 = numv(laborRaw) || 0;
        /* فلتر الزيت: خانة اختيارية جوه بند زيت الماتور — بتتجمع على تكلفة تغيير الزيت */
        const filtIn0 = (k === 'oil') ? (numv(v.filter) || 0) : 0;
        if (k === 'oil') {
          if (!DB.settings.oilFilter) DB.settings.oilFilter = {};
          if (!DB.settings.oilFilterDate) DB.settings.oilFilterDate = {};
          const filtWas0 = oilFilterAmt(k);
          if (filtIn0 > 0) {
            DB.settings.oilFilter[k] = Math.round(filtIn0 * 100) / 100;
            if (Math.round(filtIn0 * 100) !== Math.round(filtWas0 * 100) || !DB.settings.oilFilterDate[k]) {
              DB.settings.oilFilterDate[k] = todayISO();
            }
          } else {
            delete DB.settings.oilFilter[k];
            delete DB.settings.oilFilterDate[k];
          }
        }
        /* المدفوع على البند = سعر القطعة + المصناعية + فلتر الزيت */
        const paidIn = Math.round((priceIn + laborIn0 + filtIn0) * 100) / 100;
        const paidWas = maintPaidInFor(k, chPer.from, chPer.to);
        const memoIn = String(v.memo || '').trim();
        /* مصناعية البند: مبلغ اختياري بيتضاف على القطعة — بتتشال لو خلّاها فاضية */
        if (!DB.settings.maintPrice) DB.settings.maintPrice = {};
        DB.settings.maintPrice[k] = Math.round(priceIn * 100) / 100;
        if (!DB.settings.maintLabor) DB.settings.maintLabor = {};
        if (!DB.settings.maintLaborDate) DB.settings.maintLaborDate = {};
        const laborIn = laborIn0;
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
        /* التاجر اللي جبت منه القطع + الصانيعي اللي عمل الشغل (اختياري) */
        if (!DB.settings.maintMech) DB.settings.maintMech = {};
        if (v.mech) DB.settings.maintMech[k] = v.mech; else delete DB.settings.maintMech[k];
        if (!DB.settings.maintSrc) DB.settings.maintSrc = {};
        if (v.src) DB.settings.maintSrc[k] = v.src; else delete DB.settings.maintSrc[k];
        /* العد بيبدأ من عدّاد العربية الحالي أول مرة، أو لما يغيّر «كل كم» */
        const prev = maintLastGet(k) || {};
        const carA = Number(v.car) || 0;
        const curTrip = odoNow();
        const next = { odo: (km !== prevKm) ? curTrip : (prev.odo != null && prev.odo !== '' ? Number(prev.odo) : curTrip), date: prev.date || todayISO() };
        if (carA > 0) next.car = carA;
        DB.settings.maintLast = DB.settings.maintLast || {};
        DB.settings.maintLast[k] = next;
        saveDB();
        const moneyChanged = Math.round(paidIn * 100) !== Math.round(paidWas * 100);
        if (moneyChanged) {
          toast('اتسجل مدفوع \u2713 ' + money(paidIn));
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
    if (String(m.note || '') === 'مرحّل') return;   /* فلوس معاه مش مدفوعة */
    const k = maintItemKey(m.item) || maintGrpKey(m.item);
    /* اللي مش على بند ولا على قسم بيتسجل 'other' — بيظهر في «دفعات غير مصنفة» */
    out.push({ key: k || 'other', name: String(m.item || '').trim(), amount: Number(m.amount) || 0, date: dt });
  });
  return out;
}
function maintPaymentsIn(){ const per = expPeriod(); return maintPaymentsInFor(per.from, per.to); }
function isOilsItem(k){
  const it = maintItems().filter(x => x.k === k)[0];
  return !!(it && it.grp === 'oils');
}
/* مدفوع البند في الشهر الحالي بس — كل البنود بنفس القاعدة */
function itemPaidMonth(k){
  return maintPaymentsIn().filter(p => p.key === k).reduce((a,p) => a + (Number(p.amount) || 0), 0);
}
function grpOfItem(it){ return (it && it.grp === 'oils') ? 'oils' : 'maint'; }
/* آخر تاريخ لكل بند صيانة (قطعة، يوم صيانة، أو دفعة) — عشان الترتيب يبقى بالأحدث */
function maintLastDate(k){
  let best = '';
  const cu = maintCustom().filter(x => x.k === k)[0];
  ((cu && Array.isArray(cu.parts)) ? cu.parts : []).forEach(p => {
    const d = (p && typeof p === 'object') ? p.date : '';
    if (d && d > best) best = d;
  });
  const ch = (DB.settings.maintChange || {})[k] || '';
  if (ch > best) best = ch;
  const lb = (DB.settings.maintLaborDate || {})[k] || '';
  if (lb > best) best = lb;
  (DB.maintenance || []).forEach(m => { if (m && m.k === k && m.date && m.date > best) best = m.date; });
  return best;
}
function sortMaintNewest(list){
  return list.slice().sort((a, b) => {
    const da = maintLastDate(a.k), db = maintLastDate(b.k);
    if (!da && !db) return 0;
    if (!da) return 1;
    if (!db) return -1;
    return da < db ? 1 : da > db ? -1 : 0;
  });
}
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
      /* v401: لو البند اتغيّر («غيرت زيت») — احتياطيه بيبدأ من صفر من الشهر اللي فيه التغيير */
      const rset = String(((DB.settings && DB.settings.maintReset) || {})[it.k] || '');
      const settled = !!rset && rset >= from && rset <= to;
      map[it.k] = { carry, own, paid: pd, rem: settled ? 0 : Math.round((carry + own - pd) * 100) / 100 };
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



/* أيقونات القطع: SVG مرسوم بشكل القطعة + أيقونات Material للزيوت والصيانة */
const MS_PATH = {"power": "M460-200h40v-74l140-140v-186H320v186l140 140v74Zm-80 40v-80L263-357q-11-11-17-25.5t-6-30.5v-187q0-33 23.5-56.5T320-680h40l-40 40v-160q0-17 11.5-28.5T360-840q17 0 28.5 11.5T400-800v120h160v-120q0-17 11.5-28.5T600-840q17 0 28.5 11.5T640-800v160l-40-40h40q33 0 56.5 23.5T720-600v187q0 16-6 30.5T697-357L580-240v80q0 17-11.5 28.5T540-120H420q-17 0-28.5-11.5T380-160Zm100-240Z", "battery_full": "M320-80q-17 0-28.5-11.5T280-120v-640q0-17 11.5-28.5T320-800h80v-40q0-17 11.5-28.5T440-880h80q17 0 28.5 11.5T560-840v40h80q17 0 28.5 11.5T680-760v640q0 17-11.5 28.5T640-80H320Z", "autorenew": "M240-478q0 16 2 31.5t7 30.5q5 17-1 32.5T227-361q-16 8-31.5 1.5T175-383q-8-23-11.5-47t-3.5-48q0-134 93-228t227-94h7l-36-36q-11-11-11-28t11-28q11-11 28-11t28 11l104 104q12 12 12 28t-12 28L507-628q-11 11-28 11t-28-11q-11-11-11-28t11-28l36-36h-7q-100 0-170 70.5T240-478Zm480-4q0-16-2-31.5t-7-30.5q-5-17 1-32.5t21-22.5q16-8 31.5-1.5T785-577q8 23 11.5 47t3.5 48q0 134-93 228t-227 94h-7l36 36q11 11 11 28t-11 28q-11 11-28 11t-28-11L349-172q-12-12-12-28t12-28l104-104q11-11 28-11t28 11q11 11 11 28t-11 28l-36 36h7q100 0 170-70.5T720-482Z", "album": "M480-300q75 0 127.5-52.5T660-480q0-75-52.5-127.5T480-660q-75 0-127.5 52.5T300-480q0 75 52.5 127.5T480-300Zm0-140q-17 0-28.5-11.5T440-480q0-17 11.5-28.5T480-520q17 0 28.5 11.5T520-480q0 17-11.5 28.5T480-440Zm0 360q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z", "filter_alt": "M440-160q-17 0-28.5-11.5T400-200v-240L168-736q-15-20-4.5-42t36.5-22h560q26 0 36.5 22t-4.5 42L560-440v240q0 17-11.5 28.5T520-160h-80Zm40-308 198-252H282l198 252Zm0 0Z", "air": "M460-160q-32 0-59.5-16T356-220q-11-20-.5-40t32.5-20q13 0 23 8t18 18q5 7 13.5 10.5T460-240q17 0 28.5-11.5T500-280q0-17-11.5-28.5T460-320H120q-17 0-28.5-11.5T80-360q0-17 11.5-28.5T120-400h340q50 0 85 35t35 85q0 50-35 85t-85 35ZM120-560q-17 0-28.5-11.5T80-600q0-17 11.5-28.5T120-640h500q25 0 42.5-17.5T680-700q0-25-17.5-42.5T620-760q-16 0-30 7.5T568-731q-7 12-17 21.5t-24 9.5q-20 0-32.5-15t-6.5-32q14-42 50.5-67.5T620-840q58 0 99 41t41 99q0 58-41 99t-99 41H120Zm678 308q-20 9-39-2.5T740-288q0-14 9.5-23.5T771-328q14-8 21.5-22t7.5-30q0-25-17.5-42.5T740-440H120q-17 0-28.5-11.5T80-480q0-17 11.5-28.5T120-520h620q58 0 99 41t41 99q0 42-22 76.5T798-252Z", "bolt": "m422-232 207-248H469l29-227-185 267h139l-30 208Zm-62-128H236q-24 0-35.5-21.5T203-423l299-430q10-14 26-19.5t33 .5q17 6 25 21t6 32l-32 259h155q26 0 36.5 23t-6.5 43L416-100q-11 13-27 17t-31-3q-15-7-23.5-21.5T328-139l32-221Zm111-110Z", "compress": "M200-400q-17 0-28.5-11.5T160-440q0-17 11.5-28.5T200-480h560q17 0 28.5 11.5T800-440q0 17-11.5 28.5T760-400H200Zm0-120q-17 0-28.5-11.5T160-560q0-17 11.5-28.5T200-600h560q17 0 28.5 11.5T800-560q0 17-11.5 28.5T760-520H200ZM480-80q-17 0-28.5-11.5T440-120v-88l-36 36q-11 11-28 11t-28-11q-11-11-11-28t11-28l104-104q6-6 13-8.5t15-2.5q8 0 15 2.5t13 8.5l104 104q11 11 11.5 27.5T612-172q-11 11-27.5 11.5T556-171l-36-35v86q0 17-11.5 28.5T480-80Zm0-577q-8 0-15-2.5t-13-8.5L348-772q-11-11-11-28t11-28q11-11 28-11t28 11l36 36v-88q0-17 11.5-28.5T480-920q17 0 28.5 11.5T520-880v88l36-36q11-11 28-11t28 11q11 11 11 28t-11 28L508-668q-6 6-13 8.5t-15 2.5Z", "device_thermostat": "M480-80q-83 0-141.5-58.5T280-280q0-48 21-89.5t59-70.5v-320q0-50 35-85t85-35q50 0 85 35t35 85v320q38 29 59 70.5t21 89.5q0 83-58.5 141.5T480-80Zm-40-440h80v-40h-40v-40h40v-80h-40v-40h40v-40q0-17-11.5-28.5T480-800q-17 0-28.5 11.5T440-760v240Z", "local_gas_station": "M160-160v-600q0-33 23.5-56.5T240-840h240q33 0 56.5 23.5T560-760v280h40q33 0 56.5 23.5T680-400v180q0 17 11.5 28.5T720-180q17 0 28.5-11.5T760-220v-288q-9 5-19 6.5t-21 1.5q-42 0-71-29t-29-71q0-32 17.5-57.5T684-694l-63-63q-9-9-9-21t9-21q8-8 20.5-8.5T663-800l127 124q15 15 22.5 35t7.5 41v380q0 42-29 71t-71 29q-42 0-71-29t-29-71v-200h-60v260q0 17-11.5 28.5T520-120H200q-17 0-28.5-11.5T160-160Zm80-400h240v-200H240v200Zm480 0q17 0 28.5-11.5T760-600q0-17-11.5-28.5T720-640q-17 0-28.5 11.5T680-600q0 17 11.5 28.5T720-560ZM240-200h240v-280H240v280Zm240 0H240h240Z", "ac_unit": "M440-246 337-145q-11 11-27.5 11T282-146q-12-11-12-27.5t12-28.5l158-158v-80h-80L201-281q-11 11-27.5 11T145-282q-11-11-11-27.5t11-27.5l101-103H119q-17 0-28-11.5T80-480q0-17 11.5-28.5T120-520h126L145-622q-11-11-11-27.5t12-28.5q11-11 27.5-11t28.5 11l158 158h80v-80L281-758q-11-11-11-27.5t12-28.5q11-11 27.5-11t27.5 11l103 100v-126q0-17 11.5-28.5T480-880q17 0 28.5 11.5T520-840v126l102-100q11-11 27.5-11t28.5 11q11 12 11 28.5T678-758L520-600v80h80l158-158q11-11 27.5-11t28.5 12q11 11 11 27.5T814-622L714-520h126q17 0 28.5 11.5T880-480q0 17-11.5 28.5T840-440H714l100 103q11 11 11 27.5T814-282q-12 12-28.5 12T758-282L600-440h-80v80l158 159q11 11 11 27.5T677-145q-11 11-27.5 11T622-145L520-246v127q0 17-11.5 28T480-80q-17 0-28.5-11.5T440-120v-126Z", "build": "M360-360q-100 0-170-70t-70-170q0-20 3-40t11-38q5-10 12.5-15t16.5-7q9-2 18.5.5T199-689l105 105 72-72-105-105q-8-8-10.5-17.5T260-797q2-9 7-16.5t15-12.5q18-8 38-11t40-3q100 0 170 70t70 170q0 23-4 43.5T584-516l202 200q29 29 29 71t-29 71q-29 29-71 29t-71-30L444-376q-20 8-40.5 12t-43.5 4Zm0-80q26 0 52-8t47-25l243 243q5 5 13.5 4.5T729-231q5-5 5-13.5t-5-13.5L486-500q18-20 26-46.5t8-53.5q0-60-38.5-104.5T386-758l74 74q12 12 12 28t-12 28L332-500q-12 12-28 12t-28-12l-74-74q9 57 53.5 95.5T360-440Zm109-51Z", "oil_barrel": "M160-120q-17 0-28.5-11.5T120-160q0-17 11.5-28.5T160-200h40v-240h-40q-17 0-28.5-11.5T120-480q0-17 11.5-28.5T160-520h40v-240h-40q-17 0-28.5-11.5T120-800q0-17 11.5-28.5T160-840h640q17 0 28.5 11.5T840-800q0 17-11.5 28.5T800-760h-40v240h40q17 0 28.5 11.5T840-480q0 17-11.5 28.5T800-440h-40v240h40q17 0 28.5 11.5T840-160q0 17-11.5 28.5T800-120H160Zm120-80h400v-240q-17 0-28.5-11.5T640-480q0-17 11.5-28.5T680-520v-240H280v240q17 0 28.5 11.5T320-480q0 17-11.5 28.5T280-440v240Zm200-120q50 0 85-34.5t35-83.5q0-20-4.5-34T577-505l-67-79q-12-14-30.5-14T449-584l-66 78q-14 19-18.5 33.5T360-438q0 49 35 83.5t85 34.5ZM280-200v-560 560Z", "settings": "M433-80q-27 0-46.5-18T363-142l-9-66q-13-5-24.5-12T307-235l-62 26q-25 11-50 2t-39-32l-47-82q-14-23-8-49t27-43l53-40q-1-7-1-13.5v-27q0-6.5 1-13.5l-53-40q-21-17-27-43t8-49l47-82q14-23 39-32t50 2l62 26q11-8 23-15t24-12l9-66q4-26 23.5-44t46.5-18h94q27 0 46.5 18t23.5 44l9 66q13 5 24.5 12t22.5 15l62-26q25-11 50-2t39 32l47 82q14 23 8 49t-27 43l-53 40q1 7 1 13.5v27q0 6.5-2 13.5l53 40q21 17 27 43t-8 49l-48 82q-14 23-39 32t-50-2l-60-26q-11 8-23 15t-24 12l-9 66q-4 26-23.5 44T527-80h-94Zm7-80h79l14-106q31-8 57.5-23.5T639-327l99 41 39-68-86-65q5-14 7-29.5t2-31.5q0-16-2-31.5t-7-29.5l86-65-39-68-99 42q-22-23-48.5-38.5T533-694l-13-106h-79l-14 106q-31 8-57.5 23.5T321-633l-99-41-39 68 86 64q-5 15-7 30t-2 32q0 16 2 31t7 30l-86 65 39 68 99-42q22 23 48.5 38.5T427-266l13 106Zm42-180q58 0 99-41t41-99q0-58-41-99t-99-41q-59 0-99.5 41T342-480q0 58 40.5 99t99.5 41Zm-2-140Z", "handyman": "M754-81q-8 0-15-2.5T726-92L522-296q-6-6-8.5-13t-2.5-15q0-8 2.5-15t8.5-13l85-85q6-6 13-8.5t15-2.5q8 0 15 2.5t13 8.5l204 204q6 6 8.5 13t2.5 15q0 8-2.5 15t-8.5 13l-85 85q-6 6-13 8.5T754-81Zm0-95 29-29-147-147-29 29 147 147ZM205-80q-8 0-15.5-3T176-92l-84-84q-6-6-9-13.5T80-205q0-8 3-15t9-13l212-212h85l34-34-165-165h-57L80-765l113-113 121 121v57l165 165 116-116-43-43 56-56H495l-28-28 142-142 28 28v113l56-56 142 142q17 17 26 38.5t9 45.5q0 24-9 46t-26 39l-85-85-56 56-42-42-207 207v84L233-92q-6 6-13 9t-15 3Zm0-96 170-170v-29h-29L176-205l29 29Zm0 0-29-29 15 14 14 15Zm549 0 29-29-29 29Z", "add": "M440-440H240q-17 0-28.5-11.5T200-480q0-17 11.5-28.5T240-520h200v-200q0-17 11.5-28.5T480-760q17 0 28.5 11.5T520-720v200h200q17 0 28.5 11.5T760-480q0 17-11.5 28.5T720-440H520v200q0 17-11.5 28.5T480-200q-17 0-28.5-11.5T440-240v-200Z"};
function msIcon(n, sz){ return '<svg viewBox="0 -960 960 960" width="' + (sz||15) + '" height="' + (sz||15) + '" fill="currentColor"><path d="' + (MS_PATH[n] || MS_PATH.build) + '"/></svg>'; }
const PART_DRAW = {
  'موبينة': '<path d="M10.2 2.2h3.6v1.8h-3.6z"/><path d="M8.6 4h6.8v2.8H8.6z"/><rect x="9.6" y="6.8" width="4.8" height="5.6" rx="1.2"/><path d="M9.6 8.6h4.8M9.6 10.4h4.8"/><path d="M11 12.4v2.4h2v-2.4"/><path d="M10.2 14.8h3.6v2.6h-3.6z"/><path d="M12 6.8V5.2"/>',
  'بطارية': '<rect x="2.6" y="7.4" width="18.8" height="12.2" rx="2.2"/><path d="M6.4 7.4V5h3.2v2.4M14.4 7.4V5h3.2v2.4"/><path d="M6.2 12.4h3.2M7.8 10.8v3.2"/><path d="M14.6 12.4h3.2"/>',
  'بوجيهات': '<path d="M10.2 2.2h3.6v1.8h-3.6z"/><path d="M9 4h6v2.6H9z"/><path d="M10.6 6.6h2.8v5.4h-2.8z"/><path d="M9.4 8.4h5.2M9.4 10.2h5.2"/><path d="M11.2 12v3.2h1.6"/><path d="M12 15.2v2.2"/>',
  'تيل فرامل': '<path d="M4.6 9.4a9.4 9.4 0 0 1 14.8 0"/><path d="M4.6 9.4v3.2a2 2 0 0 0 2 2h10.8a2 2 0 0 0 2-2V9.4"/><path d="M6.6 9.4h10.8"/>',
  'فلتر زيت': '<rect x="6.6" y="7" width="10.8" height="12.4" rx="1.8"/><path d="M8.6 9.6v7.2M11 9.6v7.2M13.4 9.6v7.2"/><path d="M9.6 7V4.6h4.8V7"/><circle cx="12" cy="5.8" r="1.1"/>',
  'فلتر هوا': '<rect x="2.8" y="7.6" width="18.4" height="9" rx="1.8"/><path d="M6.2 7.6v9M9.2 7.6v9M12.2 7.6v9M15.2 7.6v9M18.2 7.6v9"/>',
  'رادياتير': '<rect x="3.8" y="4.4" width="16.4" height="15.2" rx="2"/><path d="M3.8 8h16.4M3.8 16h16.4"/><path d="M8 8v8M12 8v8M16 8v8"/>',
  'سيور': '<path d="M6.6 8.2h10.8a3.6 3.6 0 0 1 3.6 3.6v.4a3.6 3.6 0 0 1-3.6 3.6H6.6A3.6 3.6 0 0 1 3 12.2v-.4a3.6 3.6 0 0 1 3.6-3.6z"/><path d="M7.4 10.6v3M11 10.6v3M14.6 10.6v3"/>',
  'مساعدين': '<path d="M12 2.6v3.2"/><rect x="9.6" y="5.8" width="4.8" height="4.2" rx="1"/><path d="M7.8 11.4l8.4 1.6M7.8 14l8.4-1.6M7.8 16.6l8.4 1.4"/><rect x="9.6" y="18" width="4.8" height="3.4" rx="1"/>',
  'طرمبة بنزين': '<rect x="4.6" y="8.4" width="9.4" height="11.8" rx="2"/><path d="M14 12.6h2.8a2 2 0 0 0 2-2V7.4"/><path d="M7.2 8.4V6h4.2v2.4"/><path d="M7.4 12.4h3.8M7.4 15.4h3.8"/>',
  'كمبروسر تكييف': '<circle cx="12" cy="12.4" r="7.2"/><circle cx="12" cy="12.4" r="2.4"/><path d="M12 5.2v2.4M12 17.2v2.4M4.8 12.4h2.4M16.8 12.4h2.4"/><path d="M9.6 9.8l1.6 1.6M14.4 15l-1.6-1.6M14.4 9.8l-1.6 1.6M9.6 15l1.6-1.6"/>',
  'مقصات': '<path d="M5.4 16.6h7.4a3.2 3.2 0 0 0 3.2-3.2V9.2"/><circle cx="5.4" cy="16.6" r="1.9"/><circle cx="16" cy="7.2" r="1.9"/><path d="M9 14.4h3.4"/>',
  'بوش': '<circle cx="12" cy="12" r="6.6"/><circle cx="12" cy="12" r="2.7"/>',
  'بيض طرف': '<path d="M3 12h8.4"/><circle cx="15.4" cy="12" r="3.6"/><path d="M11.8 8.6v6.8"/>',
  'كبالن': '<rect x="3.4" y="9.4" width="5.4" height="5.2" rx="1.2"/><path d="M8.8 10.6c1.7 0 1.7 2.8 3.4 2.8M8.8 13.4c1.7 0 1.7-2.8 3.4-2.8"/><circle cx="17.6" cy="12" r="2.8"/><path d="M12.2 12h2.6"/>',
  'سكاترا': '<rect x="3.2" y="10.2" width="17.6" height="3.6" rx="1.4"/><path d="M8 10.2v3.6M12 10.2v3.6M16 10.2v3.6"/>',
  'جلب': '<circle cx="12" cy="12" r="6.4"/><circle cx="12" cy="12" r="2.4"/><path d="M12 5.6v2M12 16.4v2"/>',
  'ديسك فرامل': '<circle cx="11" cy="12" r="7.2"/><circle cx="11" cy="12" r="2.6"/><path d="M11 4.8v2M11 17.2v2M3.8 12h2M16.2 12h2"/><path d="M17.6 7.4h3.2a1 1 0 0 1 1 1v3.2a1 1 0 0 1-1 1h-3.2z"/>'
};
function drawIcon(inner, sz){
  return '<svg viewBox="0 0 24 24" width="' + (sz||15) + '" height="' + (sz||15) + '" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>';
}
/* مجموعات القطع: تختار المجموعة الأول، وبعدين قطعة أو أكتر من جواها */
const PART_GROUPS = [
  { g:'عفشة',      parts:['مساعدين','مقصات','بوش','بيض طرف','كبالن','سكاترا','جلب'] },
  { g:'موتور',     parts:['موبينة','بوجيهات','سيور','فلتر هوا','رادياتير','طرمبة بنزين'] },
  { g:'فرامل',     parts:['تيل فرامل','ديسك فرامل'] },
  { g:'كهربا وتكييف', parts:['بطارية','كمبروسر تكييف'] }
];
/* القطع الجاهزة وأيقوناتها */
const PART_LIST = PART_GROUPS.reduce((a,g) => a.concat(g.parts.map(n => [n,n])), []);
/* قطع زوّدها هو بنفسه في أي مجموعة — بتتحفظ وتفضل في القايمة */
function partExtras(){ return (DB.settings && DB.settings.partExtra) || {}; }
function groupParts(g){
  const base = (PART_GROUPS.filter(x => x.g === g)[0] || { parts: [] }).parts.slice();
  const ex = partExtras()[g] || [];
  ex.forEach(n => { const t = String(n || '').trim(); if (t && base.indexOf(t) < 0) base.push(t); });
  return base;
}
function partsGridHTML(g, sel){
  const on = sel || [];
  return groupParts(g).map(n => `<button type="button" class="part${on.indexOf(n) >= 0 ? ' on' : ''}" data-act="pickPart" data-name="${esc(n)}">${partIcon(n,16)}<span>${esc(n)}</span></button>`).join('')
    + `<button type="button" class="part addp" data-act="addPartCustom">${msIcon('add',16)}<span>إضافة قطعة</span></button>`;
}
/* أيقونة أي قطعة: المرسومة الأول، وبعدين أيقونة اختارها هو لقطعة من عنده، وإلا أيقونة عامة */
function iconSpec(spec, sz){
  const sp = String(spec || '');
  if (sp.indexOf('d:') === 0) { const n = sp.slice(2); return PART_DRAW[n] ? drawIcon(PART_DRAW[n], sz) : msIcon('build', sz); }
  if (sp.indexOf('m:') === 0) return msIcon(sp.slice(2), sz);
  return msIcon('build', sz);
}
function partIcon(name, sz){
  const n = String(name || '').trim();
  if (PART_DRAW[n]) return drawIcon(PART_DRAW[n], sz);
  const spec = ((DB.settings && DB.settings.partIconSpec) || {})[n];
  if (spec) return iconSpec(spec, sz);
  return msIcon('build', sz);
}
/* أيقونات يقدر يختارها لأي قطعة بيضيفها بنفسه */
const PICK_ICONS = [
  ['d:مساعدين','مساعدين'], ['d:مقصات','مقصات'], ['d:بوش','بوش'], ['d:بيض طرف','بيض طرف'],
  ['d:كبالن','كبالن'], ['d:سكاترا','سكاترا'], ['d:جلب','جلب'], ['d:موبينة','موبينة'],
  ['d:بطارية','بطارية'], ['d:بوجيهات','بوجيهات'], ['d:تيل فرامل','تيل فرامل'], ['d:ديسك فرامل','ديسك فرامل'],
  ['d:فلتر هوا','فلتر هوا'], ['d:رادياتير','رادياتير'], ['d:سيور','سيور'], ['d:طرمبة بنزين','طرمبة بنزين'],
  ['d:كمبروسر تكييف','كمبروسر'], ['m:oil_barrel','زيت'], ['m:settings','ترس'], ['m:power','كهربا'],
  ['m:bolt','شرارة'], ['m:filter_alt','فلتر'], ['m:air','هوا'], ['m:device_thermostat','حرارة'],
  ['m:ac_unit','تكييف'], ['m:local_gas_station','بنزين'], ['m:handyman','عدة'], ['m:build','عامة']
];
const IC_OIL = msIcon('oil_barrel');
const IC_GEAR = msIcon('settings');
const IC_WRENCH = msIcon('handyman');
const IC_PART = msIcon('build');
function itemIcon(k){
  if (k === 'oil') return msIcon('oil_barrel');
  if (k === 'gear') return msIcon('settings');
  if (k === 'brake') return partIcon('تيل فرامل');
  const ps = itemParts(k);
  if (ps.length) return partIcon(ps[0]);
  return partIcon(itemName(k));
}
const IC_CAL = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5.2" width="17" height="15.3" rx="2.6"/><path d="M3.5 10.2h17M8 3v3.4M16 3v3.4"/></svg>';
const IC_EDIT = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
const IC_CART = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.4 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L21.5 7H6"/></svg>';
const IC_PENCIL = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const IC_TRASH = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v5M14 11v5"/></svg>';
/* الكروت مقفولة افتراضياً: بندوس على الكارت يتفتح، وبندوس تاني يتقفل */
function cardOpen(id){ return !!(S.openCards && S.openCards[id]); }
function toggleCard(id){ if (!S.openCards) S.openCards = {}; S.openCards[id] = !S.openCards[id]; render(); }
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
    const payDate = lastPayDate(it.k);
    const addDate = itemAddDate(it.k);
    const dateVal = payDate || addDate;
    /* الليبل ثابت «آخر تغيير» — ولو مفيش تاريخ مكتوب «تاريخ غير مسجل» */
    const dateLbl = 'يوم الصيانة';
    const memo = itemMemo(it.k);
    const lab = itemLaborMonth(it.k);
    const filt = (it.k === 'oil') ? oilFilterMonth(it.k) : 0;
    /* كل الأرقام من سلسلة الشهر: حصة البند (قطعة + مصناعية) − المدفوع + المرحّل،
       فمجموع متبقي البنود بيساوي متبقي القسم بالظبط */
    const ck = carryMap[it.k] || {};
    const own = Math.round((Number(ck.own) || 0) * 100) / 100;
    const pd = Math.round((Number(ck.paid) || 0) * 100) / 100;
    const carryIn = Math.round((Number(ck.carry) || 0) * 100) / 100;
    const rem = Math.round((Number(ck.rem) || 0) * 100) / 100;
    const parts = Math.round((own - lab - filt) * 100) / 100;
    const carryRow = carryIn > 0
      ? `<div class="mm-r carry note"><span>مرحّل من الشهر السابق</span><b class="num">+${money(carryIn)}</b></div>` : '';
    const remRow = rv => `<div class="mm-r"><span>المتبقي</span><b class="num ${rv < 0 ? 'neg' : ''}">${rv < 0 ? '\u2212' + money(-rv) : money(rv)}</b></div>`;
    const partsLbl = (pk > 0 && !(lab > 0 || filt > 0 || carryIn > 0)) ? 'الفعلي' : 'حصة الكيلومتر';
    const itTotal = Math.round((itemPrice(it.k) + lab + filt) * 100) / 100;
    const itOdo = (maintLastGet(it.k) || {}).car ? Number(maintLastGet(it.k).car) : odoAtDate(dateVal);
    let moneyBlock = `<div class="mc-money">
        <div class="mm-r"><span>الإجمالي</span><b class="num">${money(itTotal)}</b></div>
        ${parts > 0 ? `<div class="mm-r"><span>${partsLbl}</span><b class="num">${money(parts)}</b></div>` : ''}
        ${lab > 0 ? `<div class="mm-r"><span>مصناعية</span><b class="num">${money(lab)}</b></div>` : ''}
        ${filt > 0 ? `<div class="mm-r"><span>فلتر زيت</span><b class="num">${money(filt)}</b></div>` : ''}
        ${carryRow}
      </div>`;
    moneyBlock = moneyBlock.replace(/<\/div>$/, `<div class="mm-r"><span>العداد وقت الصيانة</span><b class="num">${money(Math.round(itOdo))} كم</b></div><div class="mm-r"><span>${dateLbl}</span><b class="num">${dateVal ? dmyy(dateVal) : '<span class="nodate">تاريخ غير مسجل</span>'}</b></div></div>`);
    if (memo) moneyBlock += `<div class="mc-memo"><span>ملاحظات</span>${esc(memo)}</div>`;
    /* v396: مبلغ البار = متبقي احتياطي البند من نفس سلسلة البرنامج (كم × المعدل − المدفوع) */
    const ckRes = carryMap[it.k] || {};
    const resMoney = Math.round(((Number(ckRes.rem) || 0)) * 100) / 100;
    const srcC = srcOf(it.k);
    if (srcC) moneyBlock += `<div class="mc-memo"><span>التاجر</span>${esc(srcC.name)}</div>`;
    const mchC = mechOf(it.k);
    if (mchC) moneyBlock += `<div class="mc-memo"><span>الصانيعي</span>${esc(mchC.name)}</div>`;
    /* الرقم الوحيد على السطر المقفول = الكيلومتر المتبقي للتغيير */
    const hdrKm = (o.kmLeft == null)
      ? '\u2014'
      : ((o.kmLeft < 0 ? '\u2212' : '') + money(Math.round(Math.abs(o.kmLeft))) + ' كم');
    return `<div class="mcard oil-card ${cls}${cardOpen(it.k) ? '' : ' collapsed'}">
        <div class="mc-head" data-act="toggleCard" data-k="${it.k}">
          <div class="mc-nmwrap" data-act="editMaintItem" data-k="${it.k}"><div class="mc-nm"><span class="mc-ic">${itemIcon(it.k)}</span><span class="mc-nmtxt">${esc(itemName(it.k))}</span><b class="num mc-amt${resMoney < 0 ? ' neg' : ''}">${resMoney < 0 ? '\u2212' + money(-resMoney) : money(resMoney)}<i>ج.م</i></b></div>${partsLine(it.k)}</div>
          <span class="mc-lbl">المتبقي</span><b class="num sub-pr">${hdrKm}</b>
          <div class="mc-acts">
            <span class="mc-chev">${IC_CHEV}</span>
          </div>
        </div>
        <button class="oil-chg" type="button" data-act="oilChange" data-k="${it.k}">غيرت زيت</button>
        <div class="mc-body">
        ${o.kmLeft == null ? '' : `<div class="mc-line"><div class="mc-big">${big}</div>${at}</div>
        <div class="mc-bar"><i class="${cls}" style="width:${pctOf(o)}%"></i></div>`}
        ${moneyBlock}
        </div>
      </div>`;
  };
  const groupBlock = g => {
    const kids = sortMaintNewest(items.filter(i => grpOfItem(i) === g.k));   /* الأحدث فوق */
    /* قسم الصيانة بيظهر دايماً حتى لو مفيش بنود ولا كم — الزيوت بس اللي بتختفي لو مفيش بنود */
    if (!kids.length && g.k !== 'maint') return '';
    const kmv2 = Number(mc.km) || 0;
    if (g.k === 'maint') {
      const rate = Number(DB.settings.maint) || 0;
      const sum = kmv2 * rate;
      const labAll = kids.reduce((a,x) => a + itemLaborMonth(x.k), 0);
      const paidAll = kids.reduce((a,x) => a + payFor(x.k), 0);
      /* متبقي القسم = مجموع متبقي بنوده بالظبط (نفس أرقام السلسلة) */
      const kidsRem = Math.round(kids.reduce((a,x) => a + (Number((carryMap[x.k]||{}).rem) || 0), 0) * 100) / 100;
      /* الفعلي المعروض = مجموع حصص البنود (عشان السطور تطلع صح مهما كانت معدلات البنود) */
      const kidsParts = Math.round((kids.reduce((a,x) => a + (Number((carryMap[x.k]||{}).own) || 0), 0) - labAll) * 100) / 100;
      /* كارت القسم: الإجمالي = كم الشهر × معدل الصيانة، المدفوع = مجموع اللي اتدفع على البنود،
         والمتبقي = الإجمالي − المدفوع */
      const spentItems = Math.round(paidAll * 100) / 100;
      const effShown = Math.round((sum - spentItems) * 100) / 100;
      const kidsCarry = Math.round(kids.reduce((a,x) => a + (Number((carryMap[x.k]||{}).carry) || 0), 0) * 100) / 100;
      const kidsPaid = Math.round(kids.reduce((a,x) => a + (Number((carryMap[x.k]||{}).paid) || 0), 0) * 100) / 100;
      const grpPaid = Math.round((paidAll - kidsPaid) * 100) / 100;
      /* دفعات الشهر اللي على اسم القسم نفسه أو على اسم بند مش موجود — سطر عشان متبقاش مختفية */
      const paysCard = Array.isArray(mc.pays) ? mc.pays : [];
      const orphans = Math.round(paysCard
        .filter(p => p.key === 'maint' || p.key === 'other')
        .reduce((a,p) => a + (Number(p.amount) || 0), 0) * 100) / 100;
      /* المتبقي = الفعلي + المرحّل − (المدفوع + دفعات غير مصنفة) */
      const left = Math.round((kidsRem - orphans) * 100) / 100;
      const pct = (kidsParts + labAll) > 0 ? Math.max(0, Math.min(100, Math.round(paidAll / (kidsParts + labAll) * 100))) : (paidAll > 0 ? 100 : 0);
      /* آخر دفعة على القسم = أحدث دفعة على القسم نفسه أو على أي بند من بنوده */
      const grpLast = (function(){
        let best = lastPayDate(g.k);
        kids.forEach(x => { const d0 = lastPayDate(x.k); if (d0 > best) best = d0; });
        return best;
      })();
      const subs = kids.map(x => {
        const lpx = lastPayDate(x.k);
        const dv = lpx || itemAddDate(x.k);
        const dl = 'آخر تغيير';
        const mmx = itemMemo(x.k);
        const ck = carryMap[x.k] || {};
        const ownK = Math.round(((Number(ck.own) || 0)) * 100) / 100;
        const carryK = Math.round((Number(ck.carry) || 0) * 100) / 100;
        const paidK = Math.round((Number(ck.paid) || 0) * 100) / 100;
        const remK = Math.round((Number(ck.rem) || 0) * 100) / 100;
        const odoAt = Math.round(((maintLastGet(x.k) || {}).car ? Number(maintLastGet(x.k).car) : odoAtDate(dv)));
        return `<div class="sub-r">
          <div class="sub-top">
            <span class="sub-n" data-act="editMaintItem" data-k="${x.k}"><span class="mc-ic">${itemIcon(x.k)}</span>${esc(itemName(x.k))}</span>
          </div>${partsLine(x.k)}
          <div class="sub-amt"><span class="sub-lbl">سعر القطعة</span><b class="num">${itemPrice(x.k) > 0 ? money(itemPrice(x.k)) : '\u2014'}</b></div>
          <div class="sub-amt"><span class="sub-lbl">مصناعية</span><b class="num">${itemLaborMonth(x.k) > 0 ? money(itemLaborMonth(x.k)) : '\u2014'}</b></div>
          ${(x.k === 'oil' && oilFilterMonth(x.k) > 0) ? `<div class="sub-amt"><span class="sub-lbl">فلتر زيت</span><b class="num">${money(oilFilterMonth(x.k))}</b></div>` : ''}
          <div class="sub-amt"><span class="sub-lbl">الإجمالي</span><b class="num">${money(Math.round((itemPrice(x.k) + itemLaborMonth(x.k) + (x.k === 'oil' ? oilFilterMonth(x.k) : 0)) * 100) / 100)}</b></div>
          <div class="sub-amt"><span class="sub-lbl">العداد وقت الصيانة</span><b class="num">${money(odoAt)} كم</b></div>
          <div class="sub-amt"><span class="sub-lbl">يوم الصيانة</span><b class="num sub-date">${dv ? dmyy(dv) : '<span class="nodate">تاريخ غير مسجل</span>'}</b></div>
          <div class="sub-amt"><span class="sub-lbl">العداد القادم للتغيير</span><b class="num">${(due.out[x.k] || {}).nextOdo == null ? '\u2014' : money(Math.round(due.out[x.k].nextOdo)) + ' كم'}</b></div>
          ${srcOf(x.k) ? `<div class="sub-amt"><span class="sub-lbl">التاجر</span><b class="num">${esc(srcOf(x.k).name)}</b></div>` : ''}
          ${mechOf(x.k) ? `<div class="sub-amt"><span class="sub-lbl">الصانيعي</span><b class="num">${esc(mechOf(x.k).name)}</b></div>` : ''}
          ${mmx ? `<div class="sub-amt"><span class="sub-lbl">ملاحظات</span><b class="num">${esc(mmx)}</b></div>` : ''}
        </div>`;
      }).join('');
      return `<div class="mcard none${cardOpen(g.k) ? '' : ' collapsed'}">
          <div class="mc-head" data-act="toggleCard" data-k="${g.k}"><div class="mc-nm"><span class="mc-ic">${IC_WRENCH}</span>${esc(g.name)}</div><span class="mc-lbl">المتبقي</span><b class="num sub-pr">${effShown < 0 ? '\u2212' + money(-effShown) : money(effShown)}</b><div class="mc-acts"><span class="mc-chev">${IC_CHEV}</span></div></div>
          <div class="mc-body">
          <div class="mc-money mc-money-top">
            <div class="mm-r kpi hero"><span>الإجمالي</span><b class="num">${money(Math.round(sum * 100) / 100)}</b></div>
            <div class="mm-r"><span>المدفوع</span><b class="num pd">${money(spentItems)}</b></div>
            <div class="mm-r"><span>المتبقي</span><b class="num${effShown < 0 ? ' neg' : ''}">${effShown < 0 ? '\u2212' + money(-effShown) : money(effShown)}</b></div>
            ${kidsCarry > 0 ? `<div class="mm-r carry note"><span>مرحّل من الشهر السابق</span><b class="num">+${money(kidsCarry)}</b></div>` : ''}
          </div>
          </div>
        </div>
        <div class="mc-subs mitems${cardOpen(g.k) ? '' : ' collapsed'}">${subs}</div>`;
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
    <a class="mcontacts" href="#/contacts"><span>الصنايعية وقطع الغيار</span><em>‹</em></a>
`;
}

/* ================= النتيجة ================= */
/* نسخ صفحة النتيجة: ١ = كل بند في كارت لوحده · ٢ = كارت ملخص واحد متدرج · ٣ (الافتراضي) = كارت واحد من الربح للفرق بشريط نسب */
const RES_VARIANT = (function(){ const v = (new URLSearchParams(location.search)).get('res'); return v === '1' ? 1 : (v === '2' ? 2 : 3); })();
function viewResult(){
  const per = periodGet();          /* شهر أوبر */
  const eper = expPeriod();         /* شهر المصاريف الميلادي */
  const r = reportRange(per.from, per.to, eper.from, eper.to), t = r.t;
  const diffCls = r.diff >= 0 ? 'pos' : 'neg';
  const hero = `
    <div class="res-hero res-hero-solo">
      <div class="res-hero-top"><div class="res-hero-l">صافي ربح أوبر</div><div class="res-hero-mo">${monthLabel(per.from)}</div></div>
      <div class="res-hero-v"><span class="num">${money(t.profit)}</span><i>ج.م</i></div>
    </div>`;
  const rowFixed = `<button class="res-row res-row-btn" data-act="openExpSeg" data-seg="fixed"><span>المصاريف الثابتة</span><b class="num">${money(r.fixed)}</b></button>`;
  const rowVar = `<button class="res-row res-row-btn" data-act="openExpSeg" data-seg="var"><span>المصاريف المتغيرة</span><b class="num">${money(r.variable)}</b></button>`;
  const rowDiff = `<div class="res-row res-diff ${diffCls}"><span>الفرق</span><b class="num ${diffCls}">${money(r.diff)}</b></div>`;
  const expTotal = (Number(r.fixed) || 0) + (Number(r.variable) || 0);
  const pctF = expTotal > 0 ? Math.round((Number(r.fixed) || 0) / expTotal * 100) : 0;
  const pctV = expTotal > 0 ? 100 - pctF : 0;
  const mixBar = `
      <div class="res-mix">
        <div class="res-mix-bar"><i class="fx" style="width:${pctF}%"></i><i class="vr" style="width:${pctV}%"></i></div>
        <div class="res-mix-lg"><span><i class="fx"></i>الثابتة <bdi>${pctF}%</bdi></span><span><i class="vr"></i>المتغيرة <bdi>${pctV}%</bdi></span></div>
      </div>`;
  const summary = RES_VARIANT === 1
    ? `<div class="card res-one">${rowFixed}</div>
       <div class="card res-one">${rowVar}</div>
       <div class="card res-one">${rowDiff}</div>`
    : RES_VARIANT === 3
    ? `<div class="res-sum res-flow">
        <div class="res-flow-h">من الربح للفرق</div>
        ${rowFixed}
        ${rowVar}
        ${mixBar}
        <div class="res-sep"></div>
        <div class="res-row res-total"><span>المجموع</span><b class="num">${money(expTotal)}</b></div>
        <div class="res-sep"></div>
        ${rowDiff}
      </div>`
    : `<div class="res-sum">${rowFixed}<div class="res-sep"></div>${rowVar}<div class="res-sep"></div>${rowDiff}</div>`;
  const details = RES_VARIANT === 3
    ? `<div class="res-sum res-strip">
        <div class="res-line"><span>أيام العمل</span><b class="num">${t.days}</b><em>·</em><span>الكيلومترات</span><b class="num">${money(t.km)}</b><em>·</em><span>ج.م/كم</span><b class="num">${money(t.perKm)}</b></div>
        <div class="res-sep"></div>
        <div class="res-line"><span>متوسط الربح/يوم</span><b class="num">${money(t.avgProfit)}</b><em>·</em><span>متوسط الكيلومترات/يوم</span><b class="num">${money(t.avgKm)} كم</b></div>
      </div>`
    : `<div class="res-sum">
      <div class="res-rates uber-rates">
        <div><span>أيام العمل</span><b class="num">${t.days}</b></div>
        <div><span>الكيلومترات</span><b class="num">${money(t.km)}</b></div>
        <div><span>ج.م/كم</span><b class="num">${money(t.perKm)}</b></div>
      </div>
      <div class="res-sep"></div>
      <div class="res-two">
        <div><span>متوسط الربح/يوم</span><b class="num">${money(t.avgProfit)}</b></div>
        <div><span>متوسط الكيلومترات/يوم</span><b class="num">${money(t.avgKm)} كم</b></div>
      </div>
    </div>`;
  const info = RES_VARIANT === 3
    ? `<div class="res-mini">
        <a class="res-link" href="#/rates"><span>معدلات التكلفة</span><b class="num">صيانة ${DB.settings.maint} · فتيس ${DB.settings.gear} · ماتور ${DB.settings.oil}</b><i>‹</i></a>
        <div class="res-sep"></div>
        <a class="res-link" href="#/debts"><span>الديون</span><b class="num">${money(debtsTotal())} ج.م</b><i>‹</i></a>
      </div>`
    : `<div class="res-info">
      <div class="res-info-h"><span>معدلات التكلفة للكيلو</span><a class="tag" href="#/rates">تعديل</a></div>
      <div class="res-rates">
        <div><span>صيانة</span><b class="num">${DB.settings.maint}</b></div>
        <div><span>فتيس</span><b class="num">${DB.settings.gear}</b></div>
        <div><span>ماتور</span><b class="num">${DB.settings.oil}</b></div>
      </div>
      <div class="res-sep"></div>
      <a class="res-link" href="#/debts"><span>الديون</span><b class="num">${money(debtsTotal())} ج.م</b><i>‹</i></a>
    </div>`;
  viewEl.innerHTML = `
    ${hero}
    ${summary}
    ${details}
    ${info}`;
}


/* ================= تفويلة الغاز: عداد العربية والمسافة ================= */
/* التفويلة الواحدة = كل تفويلات اليوم (غاز ١/غاز ٢)، والعداد بيتسجل عليها */
const FUEL_RANGE0 = 100;            /* المتوقع قبل ما يبقى عنده بيانات: ١٠٠ كم */
/* v416: مسافة التفويلة من الفلوس — الفلوس ÷ سعر اللتر × كم للتر */
const FUEL_PRICE0 = 15.5;
const FUEL_KML0 = 10;
function fuelPriceNow(){ const v = Number(DB.settings.fuelPrice); return v > 0 ? v : FUEL_PRICE0; }
function fuelKmLNow(){ const v = Number(DB.settings.fuelKmL); return v > 0 ? v : FUEL_KML0; }
function fuelExpectedKm(total){
  const t = Number(total) || 0;
  if (t <= 0) return FUEL_RANGE0;
  return Math.max(1, Math.round(t / fuelPriceNow() * fuelKmLNow()));
}
function fuelOdoOf(f){ const v = numv(f && f.odo); return (v > 0) ? v : 0; }
/* عدّاد العربية في تاريخ معيّن من سجل الأيام — للتفويلات القديمة اللي اتسجلت قبل الخانة دي */
function fuelOdoGuess(date){
  const hit = (DB.days || []).filter(x => x && x.date === date && Number(x.end) > 0)[0];
  if (hit) return Number(hit.end);
  const e = lastEndKm(date);
  return e === '' ? 0 : (Number(e) || 0);
}
/* كل تفويلة (يوم) بعدادها وإجماليها، مرتبة بالتاريخ */
function fuelFillDays(){
  const by = {};
  (DB.fuel || []).forEach(f => {
    const d = String(f.date || ''); if (!d) return;
    if (!by[d]) by[d] = { date: d, odo: 0, typed: false, total: 0 };
    by[d].total += Number(f.amount) || 0;
    const o = fuelOdoOf(f);
    /* رقم اليوم = آخر قراءة اتكتبت فيه، سواء كانت على غاز ١ أو غاز ٢ */
    if (o > by[d].odo) { by[d].odo = o; by[d].typed = true; }
  });
  return Object.keys(by).sort().map(k => {
    const r = by[k];
    if (!r.odo) r.odo = fuelOdoGuess(r.date);
    return r;
  });
}
/* آخر تفويلة قبل تاريخ معيّن (أو آخر تفويلة مسجلة لو مفيش تاريخ) */
function fuelLastFill(beforeDate){
  const ds = fuelFillDays().filter(x => x.typed && x.odo && (!beforeDate || x.date < beforeDate));
  return ds.length ? ds[ds.length - 1] : null;
}
/* المسافة اللي اتمشيت على التفويلة دي = عداد التفويلة اللي بعدها − عدّادها */
function fuelFillDistance(fill){
  if (!fill || !fill.odo) return 0;
  const next = fuelFillDays().filter(x => x.odo && x.date > fill.date)[0];
  return next ? Math.max(0, Math.round(next.odo - fill.odo)) : 0;
}
/* المتوقع = متوسط المسافات بين تفويلاته؛ وأول مرة ١٠٠ كم */
function fuelExpected(){
  const ds = fuelFillDays().filter(x => x.odo);
  const gaps = [];
  for (let i = 1; i < ds.length; i++) {
    const g = ds[i].odo - ds[i-1].odo;
    if (g > 0 && g < 800) gaps.push(g);
  }
  if (!gaps.length) return FUEL_RANGE0;
  return Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
}
/* عدّاد العربية دلوقتي: نهاية يوم النهاردة لو محفوظة، وإلا آخر قراءة في السجل */
function fuelOdoNow(){
  const t = todayISO();
  const d = (DB.days || []).filter(x => x.date === t)[0];
  if (d && Number(d.end) > 0) return Number(d.end);
  if (S.draft && S.draft.date === t && numv(S.draft.end) > 0) return numv(S.draft.end);
  return odoFromLog();
}
/* v414: آخر قراءة كيلومتر محفوظة — قراءة نفس يوم التفويلة لو موجودة، وإلا أحدث قراءة في السجل */
function lastSavedOdo(iso){
  const d = (DB.days || []).filter(x => x && x.date === iso && numv(x.end) > 0)[0];
  if (d) return Math.round(numv(d.end));
  if (S.draft && S.draft.date === iso) {
    const dv = Math.round(numv(S.draft.end)) || 0;
    if (dv > 0) return dv;
  }
  const ds = (DB.days || []).filter(x => x && Number(x.end) > 0).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  return ds.length ? Math.round(Number(ds[ds.length - 1].end)) || 0 : 0;
}
/* التفويلة بعدادها لوحدها: الرقم اللي بيتكتب عند كل تفويلة، مالوش علاقة بعداد أوبر ولا بسجل الأيام */
/* عدّاد العربية: آخر قراءة مسجلة في السجل بعد آخر تفويلة */
function fuelOdoSince(last){
  let best = 0;
  (DB.days || []).forEach(d => {
    if (!d || d.date < last.date) return;
    const v = numv(d.end);
    if (v > best) best = v;
  });
  if (S.draft && S.draft.date >= last.date) {
    const v = numv(S.draft.end);
    if (v > best) best = v;
  }
  return best;
}
function fuelRangeState(){
  const last = fuelLastFill('');
  if (!last) return null;
  const now = fuelOdoSince(last);
  if (!now) return null;
  const km = Math.max(0, Math.round(now - last.odo));
  /* v416: المتوقع بيتحسب من فلوس آخر تفويلة (÷ سعر اللتر × كم للتر) */
  return { last: last, now: now, km: km, expected: fuelExpectedKm(last.total) };
}
/* الشريط اللي في كارت أوبر: فاضل كام كم للتفويلة، واللون بيقول حالته */
function fuelRangeHTML(){
  const st = fuelRangeState();
  /* الزرار: «فولت» أول مرة، «فولت +» تاني مرة، وبعد التانية يرجع «فولت» */
  const isoBtn = (S.draft && S.draft.date) || todayISO();
  const fillsToday = (DB.fuel || []).filter(f => String(f.date || '') === isoBtn).length;
  const btn = '<button class="fs-add" type="button" data-act="fillNow">' + (fillsToday === 1 ? 'فولت +' : 'فولت') + '</button>';
  /* لسه مفيش مسافة محسوبة: بنعرض آخر رقم اتكتب، والزرار موجود دايماً */
  if (!st) {
    const typed = fuelFillDays().filter(x => x.typed && x.odo);
    const lastNum = typed.length ? typed[typed.length - 1].odo : 0;
    return `<div class="fill-strip none">
      <div class="fs-mid">
        <span class="fs-lbl">عداد التفويلة</span>
        <span class="fs-val"><b class="num">${lastNum ? money(lastNum) : '\u2014'}</b>${lastNum ? '<i>كم</i>' : ''}</span>
      </div>
      <div class="fs-bar-row"><span class="fs-bar"><i style="width:0%"></i></span>${btn}</div>
    </div>`;
  }
  const expected = st.expected || 100;
  const left = Math.round((expected - st.km) * 10) / 10;      /* بالسالب لو عدّى المتوقع */
  const pct = Math.max(0, Math.min(100, Math.round(st.km / expected * 100)));
  const kind = left < 0 ? 'over' : (left <= 20 ? 'low' : 'ok');
  const num = left < 0 ? '\u2212' + money(Math.abs(left)) : money(left);
  /* v382: الرقم الكبير = المستهلك من آخر تفويلة، وقراءة آخر تفويلة بخط صغير جوه البار */
  return `<div class="fill-strip ${kind}">
      <div class="fs-mid">
        <span class="fs-lbl">مشيت من آخر تفويلة</span>
        <span class="fs-val"><b class="num">${money(st.km)}</b><i>كم</i></span>
      </div>
      <div class="fs-since">آخر تفويلة <b class="num">${money(st.last.odo)}</b> كم</div>
      <div class="fs-bar-row">
        <span class="fs-bar"><i style="width:${pct}%"></i></span>
        ${btn}
      </div>
    </div>`;
}

/* المسافة بتتحسب وانت بتكتب رقم العداد */
function paintFillDist(val){
  const box = document.querySelector('.fp-prev'), out = document.getElementById('fpDist');
  if (!box || !out) return;
  const prev = Number(box.getAttribute('data-prevodo')) || 0;
  const v = Math.round(numv(val)) || 0;
  out.textContent = (prev && v > prev) ? ('المسافة ' + money(v - prev) + ' كم') : '';
}
/* «تفويلة» من الشريط اللي فوق: المبلغ بس — والعداد بياخده لوحده من آخر رقم في اليوم */
function fillQuickModal(isoIn){
  const iso = isoIn || (S.draft && S.draft.date) || todayISO();
  const g1 = fuelFind(iso, 'gas1'), g2 = fuelFind(iso, 'gas2');
  const prev = fuelLastFill(iso);
  /* v414: العداد بياخد آخر قراءة كيلومتر محفوظة أوتوماتيك — مفيش خانة كتابة.
     لو مفيش أي قراءة محفوظة خالص، التفويلة تتسجل بالفلوس بس والشريط يفضل زي ما هو. */
  const auto = lastSavedOdo(iso);
  const dist = (prev && auto > prev.odo) ? Math.round(auto - prev.odo) : 0;
  return modal('تفويلة', `
      ${gasPrevHTML(iso, dist ? ('المسافة ' + money(dist) + ' كم') : '')}
      <div class="fp-h">المدفوع (ج.م)</div>
      <div class="gas-picks inp">
        <label class="gp"><span class="gp-ic">${GAS_ICON.gas1}</span><span class="gp-n">تفويلة ١</span>
          <input class="gp-num num" type="text" inputmode="decimal" data-mk="qg1" value="${g1 ? esc(g1.amount) : ''}" placeholder="0"><span class="gp-u">ج.م</span></label>
        <label class="gp"><span class="gp-ic">${GAS_ICON.gas2}</span><span class="gp-n">تفويلة ٢</span>
          <input class="gp-num num" type="text" inputmode="decimal" data-mk="qg2" value="${g2 ? esc(g2.amount) : ''}" placeholder="0"><span class="gp-u">ج.م</span></label>
      </div>
      ${auto ? `<div class="fp-odo"><span class="fp-ol">آخر قراءة كيلومتر</span><b class="num">${money(auto)} كم</b></div>` : ''}`,
      v => {
        const a1 = Number(v.qg1) || 0, a2 = Number(v.qg2) || 0;
        if (!a1 && !a2) { toast('اكتب مبلغ التفويلة'); return false; }
        /* مفيش اختراع أرقام: القراءة بتتحفظ زي ما هي، ولو أقل من التفويلة اللي قبلها بنسيب التفويلة بالفلوس بس */
        let odo = Math.round(auto) || 0;
        if (prev && odo && odo < prev.odo) odo = 0;
        /* عدّاد كل صف بيفضل زي ما هو لو مبلغه مااتغيرش — كل تفويلة ليها رقمها */
        const keep1 = (g1 && (Number(g1.amount) || 0) === a1) ? fuelOdoOf(g1) : 0;
        const keep2 = (g2 && (Number(g2.amount) || 0) === a2) ? fuelOdoOf(g2) : 0;
        ['gas1', 'gas2'].forEach(k => {
          const ex = fuelFind(iso, k);
          if (ex) { fuelDayApply(iso, -(Number(ex.amount) || 0)); DB.fuel = (DB.fuel || []).filter(x => x.id !== ex.id); }
        });
        const put = (k, amt, keep) => {
          const o = keep || odo;
          const row = { id: uid('fl'), date: iso, amount: amt, kind: k };
          if (o > 0) row.odo = o;
          DB.fuel.push(row);
        };
        if (a1 > 0) put('gas1', a1, keep1);
        if (a2 > 0) put('gas2', a2, keep2);
        fuelDayApply(iso, a1 + a2);
        saveDB(); render();
        toast('اتسجلت \u2713');
      }, 'تم');
}
/* كارت «آخر تفويلة» اللي جوه شيت التفويلة — بيتغيّر مع التاريخ */
function fuelPrevHTML(iso){
  const prev = fuelLastFill(iso);
  if (!prev) return '';
  const prevDist = fuelFillDistance(prev);
  return `<div class="card prevfill">
      <div class="between"><b style="font-size:14.5px">آخر تفويلة</b><span class="tiny" style="font-weight:800;color:#5F7A70">${dayName(prev.date)} ${dmy(prev.date)}</span></div>
      <div class="pg">
        <div><span class="k">العداد</span><b class="v num">${money(prev.odo)} كم</b></div>
        <div><span class="k">المسافة</span><b class="v num">${prevDist ? money(prevDist) + ' كم' : '\u2014'}</b></div>
        <div><span class="k">المبلغ</span><b class="v num">${money(prev.total)} ج.م</b></div>
      </div>
    </div>`;
}
function refreshFuelPrev(iso){
  const box = document.getElementById('fuelPrevBox');
  const pv = document.getElementById('fuelPreview');
  if (!box) return;
  const prev = fuelLastFill(iso);
  box.innerHTML = fuelPrevHTML(iso);
  if (pv) pv.dataset.prevodo = prev ? prev.odo : 0;
  try { paintFuelPreview(); } catch (e) {}
}

/* ================= البنزين والغاز (سجل التفويلات) ================= */
function fuelFills(){
  const list = (DB.fuel || []).slice();
  list.sort((a,b)=>{
    const da = String(a.date || ''), db2 = String(b.date || '');
    if (da !== db2) return da < db2 ? -1 : 1;
    return (Number(a.odo) || 0) - (Number(b.odo) || 0);
  });
  return list;
}
/* التفويلات: الإجمالي والبنود بس — الكيلومترات بقت يوم بيوم في سجل الأيام */
/* فلوس الغاز والبنزين: المبلغ اللي دفعه، وكل تفويلة بتتخصم منه */
function fuelPaidGet(){
  const p = (DB.settings && DB.settings.fuelPaid) || null;
  if (!p) return null;
  const amt = numv(p.amount);                 /* بيتقري حتى لو متسجل بأرقام عربية أو بفاصلة */
  return (amt > 0) ? { amount: amt, from: p.from || '' } : null;
}
function fuelSpentFrom(from){
  return Math.round((DB.fuel || []).filter(f => !from || String(f.date || '') >= from)
    .reduce((a, f) => a + (numv(f.amount) || 0), 0) * 100) / 100;
}
function fuelCreditLeft(){
  const p = fuelPaidGet();
  if (!p) return null;
  return Math.round((Number(p.amount) - fuelSpentFrom(p.from)) * 100) / 100;
}
function fuelStats(){
  const list = fuelFills();
  let totalAmount = 0;
  const rows = list.map(f => {
    const amt = Number(f.amount) || 0;
    totalAmount += amt;
    return { f, amt };
  });
  return { rows, totalAmount, count: list.length };
}
/* التفويلة بتتضاف أوتوماتيك على «غاز وبنزين مدفوع» بتاع نفس اليوم (ممكن بالسالب للتراجع) */
function fuelDayApply(iso, amount){
  if (!iso || !amount) return 'none';
  const i = (DB.days || []).findIndex(d => d.date === iso);
  if (i >= 0) {
    DB.days[i].gasPaid = Math.max(0, (Number(DB.days[i].gasPaid) || 0) + amount);
    /* لو نفس اليوم مفتوح في الكارت، نحدّثه هو كمان عشان مايتكتبش رقم قديم فوق الجديد */
    if (S.draft && S.draft.date === iso) S.draft.gasPaid = DB.days[i].gasPaid;
    return 'day';
  }
  if (S.draft && (S.draft.date === iso || (!S.draft.date && iso === todayISO()))) {
    S.draft.gasPaid = Math.max(0, (Number(S.draft.gasPaid) || 0) + amount);
    if (!S.draft.date) S.draft.date = iso;
    return 'draft';
  }
  return 'none';
}
/* ٣ خانات لكل يوم: غاز ١ · غاز ٢ · بنزين — كلها اختيارية */
const FUEL_KINDS = [{ k:'gas1', t:'تفويلة ١' }, { k:'gas2', t:'تفويلة ٢' }];
function fuelKindLabel(k){
  if ((k || '') === 'petrol') return 'بنزين';   /* تفويلات قديمة مسجلة قبل ما البنزين يتشال */
  const f = FUEL_KINDS.filter(x => x.k === (k || 'gas1'))[0];
  return f ? f.t : 'تفويلة ١';
}
function fuelKindOf(f){ return f && f.kind ? f.kind : 'gas1'; }
function fuelFind(date, kind){
  return (DB.fuel || []).filter(f => (f.date || '') === date && fuelKindOf(f) === kind)[0] || null;
}
/* كل تفويلات يوم واحد — بأي نوع (غاز ١/غاز ٢/بنزين القديم) */
function fuelDayFills(date){
  return (DB.fuel || []).filter(f => (f.date || '') === String(date || ''));
}
function fuelDayTotal(date){
  return Math.round(fuelDayFills(date).reduce((a, f) => a + (numv(f.amount) || 0), 0) * 100) / 100;
}
function fuelTodayCount(iso){
  return (DB.fuel || []).filter(f => (f.date || '') === iso).length;
}
function fuelFirstEmptyKind(iso){
  const empty = FUEL_KINDS.filter(x => !fuelFind(iso, x.k))[0];
  return empty ? empty.k : 'gas2';
}
function fuelChipsHTML(iso, kindNow){
  return FUEL_KINDS.map(x => {
    const ex = fuelFind(iso, x.k);
    return `<button class="fchip${x.k === kindNow ? ' on' : ''}" data-act="fuelKind" data-k="${x.k}" data-date="${iso}">${x.t}${ex ? `<i>${money(ex.amount)}</i>` : ''}</button>`;
  }).join('');
}
function paintFuelPreview(){
  const box = document.getElementById('fuelPreview');
  if (!box) return;
  const a1 = document.querySelector('#modalWrap [data-mk="gas1"]');
  const a2 = document.querySelector('#modalWrap [data-mk="gas2"]');
  if (!a1 || !a2) return;
  const legacy = Number(box.dataset.legacy) || 0;   /* تفويلة قديمة مسجلة باسم «بنزين» */
  const tot = (Number(a1.value) || 0) + (Number(a2.value) || 0) + legacy;
  const odoEl = document.querySelector('#modalWrap [data-mk="odo"]');
  const prevOdo = Number(box.dataset.prevodo) || 0;
  const odo = odoEl ? Math.round(numv(odoEl.value)) || 0 : 0;
  const dist = (odo && prevOdo && odo >= prevOdo) ? Math.round(odo - prevOdo) : 0;
  box.innerHTML = '<div class="fprev-r"><span>إجمالي التفويلة</span><b class="num" id="fuelTot">' + money(tot) + ' ج.م</b></div>'
    + '<div class="fprev-r"><span>المسافة من آخر تفويلة</span><b class="num" id="fuelDist">' + (dist ? money(dist) + ' كم' : '\u2014') + '</b></div>'
    + (legacy ? '<div class="fhint" style="margin:2px 4px 0">منهم ' + money(legacy) + ' ج.م مسجلين قبل كده كـ«بنزين» — بيتحسبوا مع التفويلة.</div>' : '');
}
function fuelModal(kind, fill, isoIn){
  const iso = fill ? (fill.date || todayISO()) : (isoIn || ((S.draft && S.draft.date) ? S.draft.date : todayISO()));
  const g1 = fuelFind(iso, 'gas1'), g2 = fuelFind(iso, 'gas2');
  const legacyFills = fuelDayFills(iso).filter(f => fuelKindOf(f) === 'petrol');
  const legacyTot = Math.round(legacyFills.reduce((a, f) => a + (Number(f.amount) || 0), 0) * 100) / 100;
  const existingAny = !!(g1 || g2 || legacyFills.length);
  const prev = fuelLastFill(iso);
  const odoWas = (g1 && fuelOdoOf(g1)) || (g2 && fuelOdoOf(g2)) || 0;
  return modal(existingAny ? 'تعديل التفويلة' : 'تفويلة جديدة', `
      <div id="fuelPrevBox">${fuelPrevHTML(iso)}</div>
      <div class="field"><label>التاريخ</label>${dateFieldHTML('date', iso, 'readonly data-act="pickDate"')}</div>
      <div class="field"><label>عداد التفويلة (كم)</label><input class="input num" type="text" inputmode="numeric" data-mk="odo" value="${odoWas ? money(odoWas) : ''}" placeholder="0"></div>
      <div class="frow2">
        <div class="field"><label>تفويلة ١ (ج.م)</label><input class="input" type="text" inputmode="decimal" data-mk="gas1" value="${g1 ? esc(g1.amount) : ''}" placeholder="0"></div>
        <div class="field"><label>تفويلة ٢ (ج.م)</label><input class="input" type="text" inputmode="decimal" data-mk="gas2" value="${g2 ? esc(g2.amount) : ''}" placeholder="0"></div>
      </div>
      <div class="fprev" id="fuelPreview" data-legacy="${legacyTot}" data-prevodo="${prev ? prev.odo : 0}">
        <div class="fprev-r"><span>إجمالي التفويلة</span><b class="num" id="fuelTot">${money((g1 ? Number(g1.amount) || 0 : 0) + (g2 ? Number(g2.amount) || 0 : 0) + legacyTot)} ج.م</b></div>
        <div class="fprev-r"><span>المسافة من آخر تفويلة</span><b class="num" id="fuelDist">\u2014</b></div>
      </div>`,
      v => {
        const date = v.date || todayISO();
        const amt1 = Number(v.gas1) || 0, amt2 = Number(v.gas2) || 0;
        const odo = Math.round(numv(v.odo)) || 0;
        if (!amt1 && !amt2) { toast('اكتب مبلغ التفويلة'); return false; }
        const pv = fuelLastFill(date);
        if (odo && pv && odo < pv.odo) { toast('العداد أقل من التفويلة اللي قبلها'); return false; }
        const nx = fuelFillDays().filter(x => x.odo && x.date > date)[0];
        if (odo && nx && odo > nx.odo) { toast('العداد أكبر من التفويلة اللي بعدها'); return false; }
        const oldDate = fill ? (fill.date || '') : '';
        /* لو التاريخ اتغيّر: نشيل القديم الأول */
        if (oldDate && oldDate !== date) {
          ['gas1', 'gas2'].forEach(k => {
            const ex = fuelFind(oldDate, k);
            if (ex) { fuelDayApply(oldDate, -(Number(ex.amount) || 0)); DB.fuel = (DB.fuel || []).filter(x => x.id !== ex.id); }
          });
        }
        const put = (k, amt) => {
          const ex = fuelFind(date, k);
          if (ex) {
            if (amt > 0) { fuelDayApply(date, amt - (Number(ex.amount) || 0)); ex.amount = amt; ex.kind = k; ex.odo = odo; }
            else { fuelDayApply(date, -(Number(ex.amount) || 0)); DB.fuel = (DB.fuel || []).filter(x => x.id !== ex.id); }
          } else if (amt > 0) {
            DB.fuel.push({ id: uid('fl'), amount: amt, date: date, kind: k, odo: odo });
            fuelDayApply(date, amt);
          }
        };
        put('gas1', amt1); put('gas2', amt2);
        /* لو التاريخ لسه مفيش له غاز ٢ والعداد اتكتب، بنحطه على اللي موجود */
        if (odo) fuelDayFills(date).forEach(f => { f.odo = odo; });
        saveDB(); render(); toast('اتسجلت ✓');
      }, existingAny ? 'حفظ' : 'أضف',
      existingAny ? () => {
        ['gas1', 'gas2'].forEach(k => {
          const ex = fuelFind(iso, k);
          if (ex) { fuelDayApply(iso, -(Number(ex.amount) || 0)); DB.fuel = (DB.fuel || []).filter(x => x.id !== ex.id); }
        });
        legacyFills.forEach(ex => { fuelDayApply(iso, -(Number(ex.amount) || 0)); DB.fuel = (DB.fuel || []).filter(x => x.id !== ex.id); });
        saveDB(); render(); toast('اتمسحت');
      } : null);
}

function viewFuel(){
  const st = fuelStats();
  const byDay = {};
  st.rows.forEach(r => {
    const k = r.f.date || '';
    if (!byDay[k]) byDay[k] = { date: k, total: 0, rows: [] };
    byDay[k].total += r.amt;
    byDay[k].rows.push(r);
  });
  const order = { gas1: 0, gas2: 1, petrol: 2 };
  const days = Object.keys(byDay).sort((a,b)=> a < b ? 1 : -1).map(k => byDay[k]);
  const fp = fuelPaidGet(), fLeft = fuelCreditLeft(), fSpent = fp ? fuelSpentFrom(fp.from) : 0;
  viewEl.innerHTML = `
    <a class="back" href="#/today">‹ رجوع لأوبر</a>
    <div class="card fuel-credit">
      <div class="fc-top"><span>فلوس الغاز والبنزين</span><button class="mini-chip" data-act="setFuelPaid">${fp ? 'تعديل' : 'حدد المبلغ'}</button></div>
      ${fp ? `
        <div class="fc-r"><span>دفعت</span><b class="num">${money(fp.amount)} ج.م</b></div>
        <div class="fc-r"><span>اتصرف على التفويلات${fp.from ? ' من ' + dmy(fp.from) : ''}</span><b class="num">${money(fSpent)} ج.م</b></div>
        <div class="fc-r hero"><span>المتبقي</span><b class="num${fLeft < 0 ? ' neg' : ''}">${money(fLeft)} ج.م</b></div>`
      : `<div class="fhint" style="margin:2px 2px 0">اكتب المبلغ اللي دفعته للغاز والبنزين، وكل تفويلة بتتخصم منه وتشوف الباقي.</div>`}
    </div>
    <div class="stats one">
      ${statCard('إجمالي المدفوع', money(st.totalAmount))}
    </div>
    <div class="card">
      <div class="between" style="margin-bottom:6px"><b>التفويلات</b><span class="muted small">${days.length} ${days.length === 1 ? 'تفويلة' : 'تفويلة'} في ${days.length === 1 ? 'يوم' : 'أيام'}</span></div>
      ${days.length ? days.map(d => `
        <div class="fl-day">
          <div class="fl-day-h"><b>تفويلة</b><span class="num">${d.date ? dmy(d.date) : 'بدون تاريخ'}</span><span>${d.date ? dayName(d.date) : ''}</span><em class="num">${money(d.total)} ج.م</em></div>
          ${d.rows.slice().sort((a,b)=> (order[fuelKindOf(a.f)] || 0) - (order[fuelKindOf(b.f)] || 0)).map(r => `
            <div class="fl-row" data-act="editFuel" data-id="${r.f.id}">
              <div class="fl-main">
                <span class="fl-k">${fuelKindLabel(fuelKindOf(r.f))}</span>
                <b class="num fl-a">${money(r.amt)}</b>
              </div>
            </div>`).join('')}
        </div>`).join('') : '<div class="empty">لسه مفيش تفويلات</div>'}
    </div>
    <button class="btn" data-act="addFuel">+ تفويلة جديدة</button>`;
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
      <div class="rate-row"><span>زيت ماتور</span><input type="text" inputmode="decimal" value="${DB.settings.oil}" data-r="oil"></div>
    </div>
    <div class="card">
      <div style="font-weight:700;margin-bottom:4px">التفويلة</div>
      <div class="rate-row"><span>سعر اللتر (ج.م)</span><input type="text" inputmode="decimal" value="${fuelPriceNow()}" data-r="fuelPrice"></div>
      <div class="rate-row"><span>كم للتر</span><input type="text" inputmode="decimal" value="${fuelKmLNow()}" data-r="fuelKmL"></div>
    </div>
    <div class="card">
      <div style="font-weight:700;margin-bottom:6px">سعر البنزين القديم</div>
      <div class="rate-row"><span>قبل تاريخ</span>${dateFieldHTML('', DB.settings.oldFuelUntil, 'data-r="oldFuelUntil"')}</div>
      <div class="rate-row"><span>السعر القديم (جنيه/كم)</span><input type="text" inputmode="decimal" value="${DB.settings.oldFuel}" data-r="oldFuel"></div>
    </div>
    <button class="btn" data-act="saveRates">حفظ المعدلات</button>`;
}

/* ================= الديون ================= */
function viewDebts(){
  viewEl.innerHTML = `
    <a class="back" href="#/result">‹ رجوع للنتيجة</a>
    <div class="card tone-danger">
      <div class="muted small" style="font-weight:700">إجمالي المتبقي</div>
      <div class="big-money" style="color:var(--red)"><span class="num">${money(debtsTotal())}</span> <span class="egp">ج.م</span></div>
    </div>
    <div class="card">
      ${DB.debts.map(x => `
        <div class="item" data-act="editDebt" data-id="${x.id}">
          <div class="avatar red">${esc((x.name||'?').slice(0,1))}</div>
          <div class="stack" style="flex:1"><div class="t">${esc(x.name)}</div>
            <div class="s">${(Number(x.paid) || 0) > 0 ? 'دفعت ' + money(Number(x.paid) || 0) + ' من ' + money(Number(x.amount) || 0) : (x.due ? 'موعد السداد: ' + esc(x.due) : 'بدون موعد')}</div></div>
          <b class="num">${money(debtRemaining(x))}</b>
        </div>`).join('')}
      ${DB.debts.length ? '' : '<div class="empty">مفيش ديون</div>'}
    </div>
    <button class="btn" data-act="addDebt">+ دين جديد</button>`;
}

/* ================= أحداث ================= */
/* خانة «شهر شغلي بدأ يوم»: أي تغيير بيتطبق على طول */
document.addEventListener('change', e => {
  const el = e.target;
  if (!el || !el.hasAttribute) return;
  /* خانات التاريخ بصيغة يوم/شهر/سنة */
  if (el.classList && el.classList.contains('df-in')) {
    const iso = isoFromDMY(el.value);
    el.dataset.iso = iso || '';
    if (iso) el.value = dmy(iso); else if (el.value.trim()) el.value = el.dataset.iso ? dmy(el.dataset.iso) : '';
    if (el.hasAttribute('data-monthstart')) { if (iso) { const mi = el.dataset.mi; if (mi != null && mi !== '' && Number(mi) < workMonths().length - 1) setMonthStart(Number(mi), iso); else applyMonthStart(iso); } return; }
    if (el.dataset && el.dataset.mk === 'last') { mkRecalc(); return; }
    if (el.id === 'dsDate') {
      const sh = document.getElementById('dateSheet');
      const it = sh && sh._item;
      if (it && iso) { it.date = iso; saveDB(); toast('اتحفظ ✓'); }
      return;
    }
    if (el.dataset.mk === 'date' && document.getElementById('fuelPrevBox')) refreshFuelPrev(iso || '');
    if (el.dataset.mk === 'date' && document.querySelector('#fuelForm .fchips')) {
      const chips = document.querySelector('#fuelForm .fchips');
      const on = document.querySelector('#fuelForm .fchip.on');
      const k = on ? on.dataset.k : 'gas1';
      if (iso) chips.innerHTML = fuelChipsHTML(iso, k);
      return;
    }
    if (el.hasAttribute('data-logrange')) {
      const w = el.dataset.logrange;
      if (w === 'from') S.logFrom = iso || ''; else S.logTo = iso || '';
      saveLogRange();
      if (location.hash.indexOf('#/expenses') === 0 || location.hash.indexOf('#/result') === 0) render(); else refreshLog();
      return;
    }
    if (el.hasAttribute('data-k') && el.dataset.k === 'date' && iso && S.draft && S.draft.date === iso) {
      const rec = DB.days.find(x => x.date === iso);
      if (rec) S.draft = { date:rec.date, start:rec.start, end:rec.end, uber:rec.uber, gasPaid:rec.gasPaid, gasKm:rec.gasKm || '', _startTouched:true };
      else {
        S.draft = { date:iso, start:'', end:'', uber:'', gasPaid:'', _startTouched:false, _startAuto:false };
        const auto = lastEndKm(iso);
        if (auto !== '') { S.draft.start = auto; S.draft._startAuto = true; }
      }
      render();
      return;
    }
    return;
  }
  if (!el.hasAttribute('data-monthstart')) return;
  const val = String(el.value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return;
  applyMonthStart(val);
});
document.addEventListener('input', e => {
  /* اسم البند المجمّع: لو كتبه بنفسه منسيبش النظام يغيّره عليه */
  if (e.target && e.target.dataset && e.target.dataset.mk === 'bname') e.target.dataset.auto = '0';
  const k = e.target.dataset.k;
  if (!k || !S.draft) return;
  if (k === 'fuelAmount') {
    S.fuelPend = { date: S.draft.date || todayISO(), kind: S.fuelPick || 'gas1', amount: e.target.value, odo: (S.fuelPend && S.fuelPend.odo) || '' };
    paintGasFigures();
    return;
  }
  if (k === 'fuelOdo') {
    S.fuelPend = { date: S.draft.date || todayISO(), kind: S.fuelPick || 'gas1', amount: (S.fuelPend && S.fuelPend.amount) || '', odo: e.target.value };
    paintFillDist(e.target.value);
    return;
  }
  if (k === 'date' && e.target.classList && e.target.classList.contains('df-in')) {
    const iso = isoFromDMY(e.target.value);
    if (iso) S.draft.date = iso;
    return;
  }
  S.draft[k] = e.target.value;
  if (k === 'start') { S.draft._startTouched = true; refreshToday(); return; }
  if (k === 'date') {
    /* تاريخ ليه سجل محفوظ بيفتح للتعديل على طول */
    const rec = DB.days.find(x => x.date === S.draft.date);
    if (rec) {
      S.draft = { date:rec.date, start:rec.start, end:rec.end, uber:rec.uber, gasPaid:rec.gasPaid, gasKm:rec.gasKm || '', _startTouched:true };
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

document.addEventListener('input', function(e){
  const t0 = e.target;
  if (!t0 || !t0.closest) return;
  if (t0.id === 'mkStart' || t0.id === 'mkMonths') { mkRecalc(); return; }
  if (t0.id === 'dfStart' || t0.id === 'dfEnd' || t0.id === 'dfUber') { dayFormLive(); return; }
  if (t0.closest('#modalWrap') && document.getElementById('fuelPreview')) paintFuelPreview();
  /* المبلغ اللي بيكتبه في «مبلغ جديد» بيتحسب في الإجمالي فورًا — مش بعد ما يحفظ */
  if (t0.dataset && t0.dataset.mk === 'amount' && t0.closest('#modalWrap')) {
    const w = document.getElementById('modalWrap');
    const el = w && w.querySelector('[data-purch-sum]');
    if (el && w._baseTotal != null) {
      const typed = Number(String(t0.value || '').replace(/[^\d.]/g, '')) || 0;
      el.textContent = money(Math.round((w._baseTotal + typed) * 100) / 100) + ' ج.م';
    }
  }
});
/* v391: ضغطة مطولة على بند ثابت = تفاصيله (التعديل والحذف من جواه) */
let __lpT = null, __lpFired = false;
document.addEventListener('pointerdown', function(e){
  try {
    const el = e.target && e.target.closest ? e.target.closest('[data-act="fixOpen"]') : null;
    if (!el) return;
    if (e.target.closest('[data-act="fixMiniEdit"]')) return;
    const id = el.dataset.id;
    __lpFired = false;
    clearTimeout(__lpT);
    __lpT = setTimeout(function(){
      __lpFired = true;
      S.fixOpen = (S.fixOpen === id) ? '' : id;
      S.fixEdit = '';
      render(); keepExpSoon();
    }, 550);
  } catch(err) {}
}, true);
document.addEventListener('pointerup', function(){
  clearTimeout(__lpT);
  if (__lpFired) setTimeout(function(){ __lpFired = false; }, 350);
}, true);
document.addEventListener('pointercancel', function(){ clearTimeout(__lpT); }, true);
document.addEventListener('pointermove', function(){ clearTimeout(__lpT); }, true);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  if (act === 'jamAddPay') { jamAddPay(el.dataset.id); return reopenExpSheet(); }
  if (act === 'jamDelPay') { jamDelPay(el.dataset.id, el.dataset.mk); return reopenExpSheet(); }
  if (act === 'jamPick') return jamPickSheet(el.dataset.id, el.dataset.which);
  if (act === 'jamSave') { jamSave(el.dataset.id, el.dataset.which); return reopenExpSheet(); }
  if (act === 'jamClear') { jamClear(el.dataset.id, el.dataset.which); return reopenExpSheet(); }
  if (act === 'remindSheet') return remindSheet(el.dataset.key);
  if (act === 'remSwitch') { el.classList.toggle('on'); el.setAttribute('aria-pressed', el.classList.contains('on') ? 'true' : 'false'); return; }
  if (act === 'remSave') return remSave(el.dataset.key);
  if (act === 'remClear') return remClear(el.dataset.key);
  if (act === 'closeModal') return closeModal(false, true);
  if (act === 'modalDelete') {
    const w = document.getElementById('modalWrap');
    const del = w && w._onDelete;
    if (!del) return;
    const nm = (w && w._delMsg) ? String(w._delMsg) : ((w && w._title) ? String(w._title).replace(/^مشتريات · /, '') : '');
    return confirmSheet(nm ? 'احذف «' + nm + '»؟' : 'احذف البند ده؟', () => { closeModal(); del(); });
  }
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
    refreshExp();
    /* فاتح يوم من السجل بـ«عرض»: يفضل على نفس اليوم بعد الحفظ */
    if (S.viewBack) {
      S.draft = { date: savedDate, start: numv(S.draft.start), end: savedEnd,
                  uber: numv(S.draft.uber) || 0, gasPaid: numv(S.draft.gasPaid) || 0, _startTouched: true };
      const yView = window.scrollY || 0;
      render();
      window.scrollTo(0, yView);
      return toast('اتحفظ ✓');
    }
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
  if (act === 'closeLog') return closeLog();
  if (act === 'seg') {
    const k = el.dataset.s;
    S.seg = (S.seg === k) ? null : k;
    if (/^#\/expenses\/.+/.test(location.hash)) history.replaceState(null, '', '#/expenses');
    if (document.getElementById('expSheet')) { S.seg = k; return refreshExp(); }
    return render();
  }
  if (act === 'toggleFixed') {
    const f = DB.fixed.find(x => x.id === el.dataset.id) || DB.fixed[Number(el.dataset.i)];
    if (f) { const mk = monthKeyNow(); const on = !fixedPaid(f, mk); setFixedPaid(f, mk, on); toast(on ? 'مدفوع ✓' : 'اتشال'); render(); }
    return;
  }
  if (act === 'fixSel') {
    if (el.dataset.k === 'jam') S.jamSel = el.dataset.id; else S.pkgSel = el.dataset.id;
    return refreshExpKeep();
  }
  if (act === 'fixDay') {
    const f = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f) return;
    f.day = Number(el.dataset.d) || 1;
    saveDB(); return refreshExpKeep();
  }
  if (act === 'pkgDur') {
    const f = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f) return;
    if (!f.pkg || typeof f.pkg !== 'object') f.pkg = {};
    f.pkg.dur = (Number(el.dataset.d) === 28) ? 28 : 30;
    saveDB(); return refreshExpKeep();
  }
  if (act === 'pkgLast') return pkgLastSheet(el.dataset.id);
  if (act === 'pkgRem') {
    const f = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f) return;
    if (!f.pkg || typeof f.pkg !== 'object') f.pkg = {};
    f.pkg.rem = el.dataset.r || 'd3';
    saveDB(); return refreshExpKeep();
  }
  if (act === 'fixKindSet') {
    const f = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f) return;
    f.kind = el.dataset.k || 'plain';
    saveDB(); closeModal(); refreshExpKeep(); render(); reopenExpSheet(); keepExpSoon(); toast('تمام');
    return;
  }
  if (act === 'jamTogglePaid') {
    const f = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f) return;
    const mk = el.dataset.mk;
    if (!/^\d{4}-\d{2}$/.test(String(mk || ''))) return;
    setFixedPaid(f, mk, !fixedPaid(f, mk));
    render();
    return;
  }
  if (act === 'expEditToggle') {
    S.expEdit = !S.expEdit;
    expScrollSave();
    openExp(true);
    expScrollRestore();
    return;
  }
  if (act === 'ntfOpenSettings') {
    try { if (window.AndroidNotify && window.AndroidNotify.openSettings) window.AndroidNotify.openSettings(); } catch(e){}
    return;
  }
  if (act === 'ntfOpenAlarm') {
    try { if (window.AndroidNotify && window.AndroidNotify.openAlarmSettings) window.AndroidNotify.openAlarmSettings(); } catch(e){}
    return;
  }
  if (act === 'ntfAsk') {
    try { if (window.AndroidNotify && window.AndroidNotify.ask) { window.AndroidNotify.ask(); return; } } catch(e){}
    try { if (window.AndroidNotify && window.AndroidNotify.openSettings) window.AndroidNotify.openSettings(); } catch(e){}
    return;
  }
  if (act === 'medPaid') {
    const v0 = (DB.variable || []).find(x => x.id === el.dataset.id);
    if (!v0) return;
    medPay(v0); toast('تمام — المدة بدأت من جديد'); return;
  }
  if (act === 'ntfMedPaid') {
    const v1 = (DB.variable || []).find(x => x.id === el.dataset.id);
    if (!v1) return;
    medPay(v1); toast('تمام — المدة بدأت من جديد');
    if (ntfAlerts().length) ntfOpenPanel(); else ntfClosePanel();
    return;
  }
  if (act === 'medSave') {
    const v3 = (DB.variable || []).find(x => x.id === el.dataset.id);
    if (!v3) return;
    const nmIn = document.getElementById('medName');
    const dtIn = document.getElementById('medDate');
    const duIn = document.getElementById('medDur');
    const nm = nmIn ? String(nmIn.value || '').trim() : '';
    if (!nm) { toast('اكتب اسم العلاج'); return; }
    const n = Math.round(Number(String(duIn ? duIn.value : '').replace(/[^0-9]/g, '')));
    if (!(n > 0)) { toast('اكتب عدد الأيام'); return; }
    const dt = (dtIn && /^\d{4}-\d{2}-\d{2}$/.test(String(dtIn.value || ''))) ? String(dtIn.value) : todayISO();
    v3.name = nm;
    if (!v3.med) v3.med = { dur: 30, unit: 'd', last: '' };
    v3.med.dur = Math.min(3650, n);
    v3.med.unit = 'd';
    v3.med.last = dt;
    saveDB(); try { ntfSchedulePhone(); } catch(e){}
    render(); try { refreshExp(); } catch(e){}
    toast('اتحفظ');
    return;
  }
  if (act === 'ntfClose') { ntfClosePanel(); return; }
  if (act === 'ntfOpenItem') {
    const id2 = el.dataset.id;
    ntfClosePanel();
    setTimeout(function(){ try { fixedSheet(id2); } catch(e){} }, 60);
    return;
  }
  if (act === 'ntfOil') {
    ntfClosePanel();
    return oilChangeSheet(el.dataset.id);
  }
  if (act === 'ntfOpen') {
    const id = el.dataset.id;
    ntfClosePanel();
    setTimeout(function(){ try { fixedSheet(id); } catch(e){} }, 60);
    return;
  }
  if (act === 'ntfPaid') {
    const f = (DB.fixed || []).find(x => x.id === el.dataset.id);
    if (!f) return;
    const mkPay = (el.dataset.mk && /^\d{4}-\d{2}$/.test(el.dataset.mk)) ? el.dataset.mk : monthKeyNow();
    setFixedPaid(f, mkPay, true);
    toast('مدفوع ✓');
    render();
    if (ntfAlerts().length) ntfOpenPanel(); else ntfClosePanel();
    return;
  }
  if (act === 'fixedSheet') return fixedSheet(el.dataset.id);
  if (act === 'fixedPayToggle') {
    const f = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f) return;
    const mk = monthKeyNow(); const on = !fixedPaid(f, mk);
    setFixedPaid(f, mk, on); toast(on ? 'مدفوع ✓' : 'رجّعه لسه'); render();
    return fixedSheet(f.id);
  }
  if (act === 'fuelPick') {
    const k = el.dataset.kind || '';
    S.fuelPick = (S.fuelPick === k) ? '' : k;
    S.fuelPend = null;
    const y = window.scrollY || 0;
    render();
    window.scrollTo(0, y);
    return;
  }
  if (act === 'fuelSave') {
    const iso = (S.draft && S.draft.date) || todayISO();
    const k = S.fuelPick;
    if (!k) return;
    const inp = document.getElementById('fuelIn');
    const oin = document.getElementById('odoIn');
    const amt = numv(inp ? inp.value : 0) || 0;
    const odo = Math.round(numv(oin ? oin.value : 0)) || 0;
    /* صف واحد لكل نوع في اليوم — بيتستبدل مش بيتكرر */
    const oldOdo = fuelDayFills(iso).map(f => fuelOdoOf(f)).filter(v => v > 0)[0] || 0;
    DB.fuel = (DB.fuel || []).filter(f => !((f.date || '') === iso && fuelKindOf(f) === k));
    if (amt > 0) DB.fuel.push({ id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), date: iso, amount: amt, kind: k, odo: odo || oldOdo });
    else if (odo && odo !== oldOdo) DB.fuel.forEach(f => { if ((f.date || '') === iso && fuelKindOf(f) === k) f.odo = odo; });
    saveDB();
    S.fuelPick = '';
    S.fuelPend = null;
    const y = window.scrollY || 0;
    render();
    window.scrollTo(0, y);
    toast(amt > 0 ? 'اتسجل \u2713' : 'اتشال');
    return;
  }
  if (act === 'fuelDay') {
    const iso = el.dataset.date || ((S.draft && S.draft.date) ? S.draft.date : todayISO());
    const any = fuelFind(iso, 'gas1') || fuelFind(iso, 'gas2');
    return fuelModal('gas1', any || null, iso);
  }
  if (act === 'fuelSlot') {
    const iso = (S.draft && S.draft.date) ? S.draft.date : todayISO();
    return fuelModal(el.dataset.k, null, iso);
  }
  if (act === 'fillEdit') {
    return fillQuickModal(el.dataset.date || (S.draft && S.draft.date) || todayISO());
  }
  if (act === 'fillNow') {
    /* «فولت»: بيسجّل العداد اللي مكتوب دلوقتي ويبدأ العد من جديد */
    const iso = (S.draft && S.draft.date) || todayISO();
    const now = Math.round(numv(S.draft && S.draft.end)) || 0;
    if (!now) return fillQuickModal(iso);
    const last = fuelLastFill('');
    if (last && now < last.odo) { toast('العداد أقل من التفويلة اللي قبلها'); return; }
    const g1 = fuelFind(iso, 'gas1'), g2 = fuelFind(iso, 'gas2');
    /* لو اليوم فيه مبلغ غاز قديم متسجل كرقم في اليوم نفسه، بننقله للتفويلة عشان «المدفوع» مايتصفرش */
    const day = (DB.days || []).filter(x => x.date === iso)[0];
    const legacy = day ? (Number(day.gasPaid) || 0) : (S.draft ? numv(S.draft.gasPaid) || 0 : 0);
    if (g2) { g2.odo = now; }
    else if (g1 && fuelOdoOf(g1) && fuelOdoOf(g1) !== now) DB.fuel.push({ id: uid('fl'), date: iso, amount: 0, kind: 'gas2', odo: now });
    else if (g1) { g1.odo = now; }
    else DB.fuel.push({ id: uid('fl'), date: iso, amount: legacy, kind: 'gas1', odo: now });
    saveDB(); render();
    toast('فولت \u2713 · بدأ العد من ' + money(now));
    /* بيفتح شيت التفويلة على طول عشان يكتب المدفوع في نفس الشاشة */
    return fillQuickModal(iso);
  }
  if (act === 'fillToday') return fillQuickModal((S.draft && S.draft.date) || todayISO());
  if (act === 'fillForDay') return fuelModal(null, null, el.dataset.date || todayISO());
  if (act === 'fuelNew' || act === 'addFuel') {
    const iso = (S.draft && S.draft.date) ? S.draft.date : todayISO();
    return fuelModal(fuelFirstEmptyKind(iso), null, iso);
  }
  if (act === 'fuelKind') return fuelModal(el.dataset.k, null, el.dataset.date);
  if (act === 'editFuel') {
    const f = (DB.fuel || []).find(x => x.id === el.dataset.id);
    if (!f) return;
    return fuelModal(fuelKindOf(f), f, f.date || todayISO());
  }
  if (act === 'delFuel') return confirmSheet('احذف التفويلة؟', () => {
    const f = (DB.fuel || []).find(x => x.id === el.dataset.id);
    if (f) fuelDayApply(f.date, -f.amount);
    DB.fuel = (DB.fuel || []).filter(x => x.id !== el.dataset.id);
    saveDB(); render(); toast('اتمسحت'); });
  if (act === 'addDebt') return modal('دين جديد', `
      <div class="field"><label>الاسم</label><input class="input" data-mk="name"></div>
      <div class="grid2"><div class="field"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount"></div>
      <div class="field"><label>المدفوع منه</label><input class="input" type="text" inputmode="decimal" data-mk="paid" value="0"></div></div>
      <div class="field" style="margin-bottom:0"><label>موعد السداد</label><input class="input" data-mk="due"></div>`,
      v => { if (!v.name) { toast('اكتب الاسم'); return false; }
        DB.debts.push({ id:uid('t'), name:v.name, amount:Number(v.amount)||0, paid:Number(v.paid)||0, due:v.due });
        saveDB(); toast('تمت الإضافة ✓'); render(); });
  if (act === 'editFixed') {
    /* v361: بنفتح التعديل جوه الكارت نفسه — من غير شيت جديد */
    const id0 = el.dataset.id;
    S.fixEdit = (S.fixEdit === id0) ? '' : id0;
    try { closeModal(); } catch (e) {}
    render();
    keepExpSoon();
    try { if (S.fixEdit) setTimeout(() => { const p = document.querySelector('.fxc-edit'); if (p) p.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 120); } catch (e) {}
    return;
  }
  if (act === 'varOpen') {
    /* v372: دوسة على البند = عرض بس */
    const r0 = el.dataset.id || '';
    S.varOpen = (S.varOpen === r0) ? '' : r0;
    S.varEdit = '';
    render(); keepExpSoon();
    return;
  }
  if (act === 'varEditOpen') {
    const r0 = el.dataset.id || '';
    S.varOpen = r0;
    S.varEdit = (S.varEdit === r0) ? '' : r0;
    render(); keepExpSoon();
    return;
  }
  if (act === 'varInlineClose') { S.varEdit = ''; render(); keepExpSoon(); return; }
  if (act === 'varInlineSave') {
    const v0 = (DB.variable || []).find(x => x.id === el.dataset.id);
    if (!v0) return;
    const box = el.closest('.vx-card') || document.getElementById('app');
    const val = modalValues(box);
    if (!val.name) { toast('اكتب الاسم'); return; }
    v0.name = val.name;
    v0.amount = Number(val.amount) || 0;
    /* v376: البنود الفرعية بتتحفظ من نفس الشاشة */
    box.querySelectorAll('.vx-erow').forEach(r0 => {
      const ent = (v0.items || []).filter(x => x.id === r0.dataset.sid)[0];
      if (!ent) return;
      const nm = r0.querySelector('[data-f="name"]');
      const am = r0.querySelector('[data-f="amount"]');
      if (nm) ent.name = String(nm.value || '').trim() || ent.name;
      if (am) ent.amount = Number(String(am.value || '').replace(/[^\d.]/g, '')) || 0;
    });
    S.varEdit = '';
    saveDB(); toast('تم التعديل ✓'); render(); keepExpSoon();
    return;
  }
  if (act === 'varEntAdd') {
    /* v376: «أضف مبلغ» بيشتغل على كل بند — بضيف بند فرعي جديد */
    const v0 = (DB.variable || []).find(x => x.id === el.dataset.id);
    if (!v0) return;
    const box = el.closest('.vx-card') || document.getElementById('app');
    const inp = box.querySelector('[data-varadd]');
    const amt = Number(String((inp && inp.value) || '').replace(/[^\d.]/g, '')) || 0;
    if (!amt) { toast('اكتب المبلغ'); return; }
    if (!Array.isArray(v0.items)) v0.items = [];
    v0.items.push({ id: uid('s'), name: v0.name, amount: amt, date: todayISO() });
    saveDB();
    toast('اتضاف ' + money(amt) + ' · الإجمالي ' + money(varEntryIn(v0, null, null)));
    render(); keepExpSoon();
    return;
  }
  if (act === 'varEntDel') {
    const v0 = (DB.variable || []).find(x => x.id === el.dataset.id);
    if (!v0) return;
    v0.items = (v0.items || []).filter(x => x.id !== el.dataset.sid);
    saveDB(); toast('اتحذف'); render(); keepExpSoon();
    return;
  }
  if (act === 'varInlineDel') {
    DB.variable = (DB.variable || []).filter(x => x.id !== el.dataset.id);
    S.varEdit = ''; S.varOpen = '';
    saveDB(); toast('تم الحذف'); render(); keepExpSoon();
    return;
  }
  if (act === 'varPurch') return purchSheet(el.dataset.id);
  if (act === 'purchAddAmt') {
    /* «+» جنب بند فرعي في المشتريات: شيت مبلغ صغير، والرجوع بيرجّع البنود */
    const v0 = (DB.variable || []).find(x => x.id === el.dataset.id);
    if (!v0) return;
    const nm = purchNameOf(v0) || 'مشتريات';
    modal('مبلغ جديد · ' + nm, `
      <div class="field" style="margin-bottom:0"><label>المبلغ (ج.م)</label><input class="input" type="text" inputmode="decimal" data-mk="amount" placeholder="0"></div>`,
      v => {
        const amt = Number(String(v.amount || '').replace(/[^\d.]/g, '')) || 0;
        if (!amt) { toast('اكتب المبلغ'); return false; }
        if (!Array.isArray(v0.items)) v0.items = [];
        v0.items.push({ id: uid('s'), name: nm, amount: amt, date: todayISO() });
        v0.date = todayISO();
        saveDB(); toast('اتضاف ' + money(amt) + ' · الإجمالي ' + money(varEntryIn(v0, null, null)));
        return;
      }, 'أضف');
    setBackTo(backToPurchList);
    return;
  }
  if (act === 'fixOpen') {
    if (__lpFired) { __lpFired = false; return; }
    return fixPayMenu(el.dataset.id);
  }
  if (act === 'fixDetails') {
    const id0 = el.dataset.id;
    S.fixOpen = (S.fixOpen === id0) ? '' : id0;
    S.fixEdit = '';
    render(); keepExpSoon();
    return;
  }
  if (act === 'fixPaySet') {
    const f0 = (DB.fixed || []).filter(x => x.id === el.dataset.id)[0];
    if (!f0) return;
    const on = el.dataset.on === '1';
    const mk0 = monthKeyNow();
    const wasPaid = fixedPaid(f0, mk0);
    const inp = document.querySelector('#modalWrap .paym-date');
    let pickISO = inp ? String(inp.value || '') : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pickISO) || pickISO > todayISO()) pickISO = todayISO();
    /* v392: الباقة — «دفعته» بتحرّك آخر دفعة/بداية الدورة على النهاردة، والعدّاد يتحسب من جديد */
    if (fixKind(f0) === 'pkg') {
      if (!f0.pkg || typeof f0.pkg !== 'object') f0.pkg = {};
      if (on && !wasPaid) {
        /* v410: ما نمسحش تاريخ قديم متسجل قبل كده */
        if (typeof f0.pkg._prevLast !== 'string') f0.pkg._prevLast = String(f0.pkg.last || '');
        f0.pkg.last = pickISO;
      } else if (on && wasPaid) {
        f0.pkg.last = pickISO;
      } else if (!on && wasPaid) {
        if (typeof f0.pkg._prevLast === 'string') {
          f0.pkg.last = f0.pkg._prevLast;
          delete f0.pkg._prevLast;
        }
      }
    }
    setFixedPaid(f0, mk0, on, pickISO);
    toast(on ? 'مدفوع ✓' : 'لسه مدفوعة');
    closeModal();
    render();
    keepExpSoon();
    return;
  }
  if (act === 'fixMiniEdit') {
    S.fixOpen = el.dataset.id;
    S.fixEdit = el.dataset.id;
    render(); keepExpSoon();
    try { setTimeout(() => { const p0 = document.querySelector('.fxc-edit'); if (p0) p0.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 140); } catch (e) {}
    return;
  }
  if (act === 'pkgRenew') {
    /* v417: «جددت» ظاهر دايمًا — دفعة جديدة من النهاردة، والمبلغ في شهر المصاريف الميلادي */
    const f0 = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f0) return;
    if (!f0.pkg || typeof f0.pkg !== 'object') f0.pkg = {};
    if (typeof f0.pkg._prevLast !== 'string') f0.pkg._prevLast = String(f0.pkg.last || '');
    f0.pkg.last = todayISO();
    setFixedPaid(f0, monthKeyNow(), true, todayISO());
    try { closeModal(); } catch(e){}
    saveDB(); toast('اتجددت ✓ · تبدأ من ' + dmy(todayISO())); render(); keepExpSoon();
    return;
  }
  if (act === 'jamRenew') {
    /* v417: «جددت» على الجمعية = دفعة الشهر ده */
    const f0 = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f0) return;
    setFixedPaid(f0, monthKeyNow(), true, todayISO());
    try { closeModal(); } catch(e){}
    saveDB(); toast('اتجددت ✓'); render(); keepExpSoon();
    return;
  }
  if (act === 'pkgPaidNow') {
    /* v364: دفعت — آخر دفعة تبقى النهاردة، والعد يبدأ من المدة المحددة. مفيش أي مصروف ولا خصم */
    const f0 = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f0) return;
    if (!f0.pkg || typeof f0.pkg !== 'object') f0.pkg = {};
    /* v410: التاريخ القديم يتسجل مرة واحدة بس — دوسة «دفعت» تانية ما تمسحوش، عشان «مدفعتش» ترجع صح */
    const wasPaidP = fixedPaid(f0, monthKeyNow());
    if (!wasPaidP && typeof f0.pkg._prevLast !== 'string') f0.pkg._prevLast = String(f0.pkg.last || '');
    f0.pkg.last = todayISO();
    setFixedPaid(f0, monthKeyNow(), true);
    saveDB(); toast('تم ✓'); render(); keepExpSoon();
    return;
  }
  if (act === 'fixInlineClose') { S.fixEdit = ''; render(); keepExpSoon(); return; }
  if (act === 'fixInlineSave') {
    const f = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f) return;
    const card = el.closest('.fxc-card') || document.getElementById('app');
    const v = modalValues(card);
    if (!applyFixEdit(f, v)) return;
    S.fixEdit = '';
    saveDB(); toast('تم التعديل ✓'); render(); keepExpSoon();
    return;
  }
  if (act === 'fixInlineDel') {
    const id1 = el.dataset.id;
    DB.fixed = DB.fixed.filter(x => x.id !== id1);
    S.fixEdit = '';
    saveDB(); toast('تم الحذف'); render(); keepExpSoon();
    return;
  }
  if (act === 'editFixedOld') {
    const f = DB.fixed.find(x => x.id === el.dataset.id);
    if (!f) return;
    const mwE = modal('تعديل بند', fixEditHTML(f),
      v => {
        if (!v.name) { toast('اكتب اسم البند'); return false; }
        /* النوع يتثبت قبل تغيير الاسم — عشان الباقة تفضل باقة والجمعية تفضل جمعية */
        if (!f.kind) f.kind = fixKind(f);
        f.name = v.name;
        f.amount = Number(v.amount) || 0;
        if (v.icon) f.icon = v.icon;
        const k = fixKind(f);
        if (k === 'jam') {
          const st = /^\d{4}-\d{2}$/.test(String(v.start || '')) ? String(v.start) : jamStart(f);
          const n = Math.round(Number(v.months) || 0);
          if (!(n >= 1 && n <= 60)) { toast('اكتب عدد الشهور (1 لـ 60)'); return false; }
          f.start = st;
          f.months = n;
          f.day = Number(v.day) || fixPayDay(f);
          if (!f.jam || typeof f.jam !== 'object') f.jam = {};
          const pays = String(v.pay || '').split(',').filter(x => /^\d{4}-\d{2}$/.test(x)).sort();
          if (pays.length) f.jam.pay = pays; else delete f.jam.pay;
          f.jam.end = monthAdd(st, n - 1);
          if (!f.date) f.date = st + '-01';
        } else if (k === 'pkg') {
          if (!f.pkg || typeof f.pkg !== 'object') f.pkg = {};
          f.pkg.dur = (Number(v.dur) === 28) ? 28 : 30;
          if (/^\d{4}-\d{2}-\d{2}$/.test(String(v.last || ''))) f.pkg.last = String(v.last);
          f.pkg.rem = (['d1', 'd2', 'd0'].indexOf(String(v.rem)) >= 0) ? String(v.rem) : 'd2';
        } else {
          f.day = Number(v.day) || fixPayDay(f);
          f.date = v.date || f.date;
        }
        saveDB(); toast('تم التعديل ✓'); render(); reopenExpSheet(); keepExpSoon();
      },
      'حفظ',
      () => { DB.fixed = DB.fixed.filter(x => x.id !== f.id); saveDB(); toast('تم الحذف'); render(); reopenExpSheet(); keepExpSoon(); });
    dropCancelBtn(document.getElementById('modalWrap'));
    return mwE;
  }
  if (act === 'mkDay' || act === 'mkDur' || act === 'mkRem') {
    const grp = el.parentNode;
    const hid = document.getElementById(act === 'mkDay' ? 'mkDay' : (act === 'mkDur' ? 'mkDur' : 'mkRem'));
    if (act === 'mkDay') { if (hid) hid.value = el.dataset.d; }
    if (act === 'mkDur') { if (hid) hid.value = el.dataset.d; }
    if (act === 'mkRem') { if (hid) hid.value = el.dataset.r; }
    if (grp) [].forEach.call(grp.children, b => b.classList.toggle('on', b === el));
    mkRecalc();
    return;
  }
  if (act === 'mkPayAdd') {
    const hid = document.getElementById('mkPay');
    const inp = document.getElementById('mkPayNew');
    const val = inp ? String(inp.value || '') : '';
    if (!/^\d{4}-\d{2}$/.test(val)) return toast('اختار الشهر');
    const list = String(hid && hid.value || '').split(',').filter(x => /^\d{4}-\d{2}$/.test(x));
    if (list.indexOf(val) < 0) list.push(val);
    list.sort();
    if (hid) hid.value = list.join(',');
    if (inp) {
      inp.value = ''; inp.dataset.iso = '';
      const b = document.getElementById('mkPayNewBtn');
      if (b) { b.dataset.iso = ''; const sp = b.querySelector('.mkm-t'); if (sp) sp.textContent = 'اختار الشهر'; }
    }
    mkPayPaint();
    return;
  }
  if (act === 'mkPayDel') {
    const hid = document.getElementById('mkPay');
    const mk = el.dataset.m;
    const list = String(hid && hid.value || '').split(',').filter(x => /^\d{4}-\d{2}$/.test(x) && x !== mk);
    if (hid) hid.value = list.join(',');
    mkPayPaint();
    return;
  }
  if (act === 'editVar') {
    const v0 = DB.variable.find(x => x.id === el.dataset.id);
    if (!v0) return;
    const subs = Array.isArray(v0.items) ? v0.items.length : 0;
    const mwV = modal(v0.purch ? 'تعديل مشتريات' : 'تعديل مصروف', `
      <div class="field"><label>البيان</label><input class="input" data-mk="name" value="${esc(v0.name)}"></div>
      <div class="field"><label>${subs ? 'مبلغ البند' : 'المبلغ'}</label><input class="input" type="text" inputmode="decimal" data-mk="amount" value="${esc(v0.amount)}"></div>`,
      v => { if (!v.name) { toast('اكتب البيان'); return false; }
        v0.name = v.name;
        v0.amount = Number(v.amount)||0;
        if (v.icon) v0.icon = v.icon;
        v0.date = todayISO();
        saveDB(); toast('تم التعديل ✓'); render(); },
      'حفظ',
      () => { DB.variable = DB.variable.filter(x => x.id !== v0.id); saveDB(); toast('تم الحذف'); render(); });
    dropCancelBtn(document.getElementById('modalWrap'));
    return mwV;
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
    const mwE = modal('تعديل بند', `
      <div class="field"><label>البند</label><input class="input" data-mk="name" value="${esc(s0.name)}"></div>
      <div class="field" style="margin-bottom:0"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount" value="${esc(s0.amount)}"></div>`,
      v => { if (!v.name) { toast('اكتب البند'); return false; }
        s0.name = v.name; s0.amount = Number(v.amount)||0;
        saveDB(); toast('تم التعديل ✓'); render(); },
      'حفظ',
      () => { v0.items = (v0.items || []).filter(x => x.id !== s0.id); saveDB(); toast('تم الحذف'); render(); });
    const wEn = document.getElementById('modalWrap');
    if (wEn) wEn._delMsg = (String(s0.name || '').trim() || 'المبلغ') + ' · ' + money(s0.amount);
    dropCancelBtn(wEn, 'حذف');
    return mwEn;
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
      <div class="grid2"><div class="field"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount" value="${esc(t.amount)}"></div>
      <div class="field"><label>المدفوع منه</label><input class="input" type="text" inputmode="decimal" data-mk="paid" value="${esc(Number(t.paid) || 0)}"></div></div>
      <div class="field" style="margin-bottom:0"><label>موعد السداد</label><input class="input" data-mk="due" value="${esc(t.due||'')}"></div>`,
      v => { if (!v.name) { toast('اكتب الاسم'); return false; }
        t.name = v.name; t.amount = Number(v.amount)||0; t.paid = Number(v.paid)||0; t.due = v.due;
        saveDB(); toast('تم التعديل ✓'); render(); },
      'حفظ',
      () => { DB.debts = DB.debts.filter(x => x.id !== t.id); saveDB(); toast('تم الحذف'); render(); });
  }
  if (act === 'delFixed') return confirmSheet('احذف البند؟', () => {
    DB.fixed = DB.fixed.filter(x => x.id !== el.dataset.id); saveDB(); toast('تم الحذف'); render(); });
  if (act === 'delVar') return confirmSheet(el.dataset.purch ? 'احذف بند المشتريات؟' : 'احذف المصروف؟', () => {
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
    /* لو اليوم ده كان مفتوح من «عرض» في السجل نرجّع الشاشة لليوم الحالي */
    if (S.viewBack) { S.viewBack = null; S.draft = blankDay(); }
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
    return daySheet(el.dataset.date);
  }
  if (act === 'dayForm') {
    const iso = el.dataset.date || todayISO();
    if (S.dayDate === iso) { S.dayDate = null; S.dayDraft = null; render(); return; }
    S.dayDate = iso;
    S.expAddOpen = false; S.expAdd = null;
    const rec = (DB.days || []).filter(x => x.date === iso)[0];
    S.dayDraft = rec ? { start: rec.start, end: rec.end, uber: rec.uber } : { start: lastEndKm(iso), end: '', uber: '' };
    render();
    /* v381: مفيش فوكس تلقائي — الكيبورد بيفتح بس لما يدوس على خانة */
    return;
  }
  if (act === 'dayFormClose') {
    S.dayDate = null; S.dayDraft = null; render(); return;
  }
  if (act === 'dayFormSave') {
    const iso = S.dayDate;
    if (!iso) return;
    const gv = id => { const e = document.getElementById(id); return e ? e.value : ''; };
    const st = numv(gv('dfStart')), en = numv(gv('dfEnd'));
    if (!st || !en || !(en > st)) { toast('كمّل بداية ونهاية اليوم'); return; }
    const uber = numv(gv('dfUber')) || 0;
    const rec = (DB.days || []).filter(x => x.date === iso)[0];
    if (rec) {
      /* الغاز والبنزين من شيت التفويلة بس — بنسيب اللي متسجل زي ما هو */
      DB.days[DB.days.findIndex(x => x.date === iso)] = Object.assign({}, rec, { start: st, end: en, uber: uber });
      toast('اتحفظ ✓');
    } else {
      DB.days.push({ id: uid('d'), date: iso, start: st, end: en, uber: uber, gasPaid: 0 });
      DB.days.sort((a,b) => a.date < b.date ? -1 : 1);
      toast('اتسجل يوم ' + dmy(iso) + ' ✓');
    }
    saveDB();
    S.dayDate = null; S.dayDraft = null;
    render();
    return;
  }
  if (act === 'logToggle') {
    S.logOpen = !S.logOpen;
    if (!S.logOpen) S.logDay = null;
    render();
    return;
  }
  if (act === 'heroDay') {
    const iso = el.dataset.date || todayISO();
    /* العين بالتبديل: نفس اليوم المفتوح تتضغط تاني → ترجع للنهاردة */
    S.heroDate = (iso === todayISO() || S.heroDate === iso) ? null : iso;
    S.dayDate = null; S.dayDraft = null;
    render();
    return;
  }
  if (act === 'heroToday') {
    S.heroDate = null;
    S.dayDate = null; S.dayDraft = null;
    render();
    return;
  }
  if (act === 'viewDay') {
    const iso = el.dataset.date;
    const rec = (DB.days || []).filter(x => x.date === iso)[0];
    S.draft = rec
      ? { id: rec.id, date: rec.date, start: rec.start, end: rec.end, uber: rec.uber, gasPaid: numv(rec.gasPaid) || 0 }
      : { date: iso, start: '', end: '', uber: '', gasPaid: '' };
    S.fuelPick = ''; S.fuelPend = null; S.viewBack = iso;
    render();
    window.scrollTo(0, 0);
    return;
  }
  if (act === 'viewBack') {
    S.draft = blankDay(); S.viewBack = null; S.fuelPick = ''; S.fuelPend = null;
    render();
    setTimeout(() => { const x = document.querySelector('.log-inline-card'); if (x) window.scrollTo(0, x.offsetTop - 70); }, 80);
    return;
  }
  if (act === 'addFixed') return modal('بند ثابت جديد', `
      <div class="field"><label>البند</label><input class="input" data-mk="name"></div>
      <div class="grid2"><div class="field"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount"></div>
      <div class="field"><label>التاريخ</label>${dateFieldHTML('date', todayISO())}</div></div>`,
      v => { if (!v.name) { toast('اكتب اسم البند'); return false; }
        DB.fixed.push({ id:uid('f'), name:v.name, amount:Number(v.amount)||0, paid:false, date:v.date || todayISO(), kind:fixKind({ name:v.name }) });
        saveDB(); toast('تمت الإضافة ✓'); render(); });
  if (act === 'togglePurch') { S.purchOpen = !S.purchOpen; return render(); }
  if (act === 'purchFolder') return purchFolder();
  if (act === 'purchSheet') return purchSheet(el.dataset.id, el.dataset.from === 'grp');
  if (act === 'purchGroupEdit') return purchSheet(el.dataset.id, true);
  if (act === 'purchGroup') return purchGroupSheet();
  if (act === 'addPurchAmount') {
    const vId = el.dataset.id || '';
    const back = el.dataset.back || '';
    const v0 = vId ? DB.variable.find(x => x.id === vId) : null;
    /* أي مصروف متغير غير المشتريات: «+» بتضيف مبلغ على البند نفسه — مفيش بنود فرعية ولا اسم */
    if (v0 && !inPurchCard(v0)) {
      return modal('مبلغ جديد', `
        <div class="field" style="margin-bottom:0"><label>المبلغ (ج.م)</label><input class="input" type="text" inputmode="decimal" data-mk="amount" placeholder="0"></div>`,
        v => {
          const amt = Number(String(v.amount || '').replace(/[^\d.]/g, '')) || 0;
          if (!amt) { toast('اكتب المبلغ'); return false; }
          v0.amount = Math.round(((Number(v0.amount) || 0) + amt) * 100) / 100;
          v0.date = todayISO();
          saveDB(); render(); toast('اتضاف \u2713');
          purchSheet(v0.id);
          return false;
        }, 'أضف');
    }
    return modal('مبلغ جديد', `
      <div class="field"><label>المبلغ (ج.م)</label><input class="input" type="text" inputmode="decimal" data-mk="amount" placeholder="0"></div>
      <div class="field" style="margin-bottom:0"><label>الاسم (اختياري)</label><input class="input" data-mk="name" placeholder="${esc(v0 ? purchNameOf(v0) : 'مشتريات')}"></div>`,
      v => {
        const amt = Number(String(v.amount || '').replace(/[^\d.]/g, '')) || 0;
        if (!amt) { toast('اكتب المبلغ'); return false; }
        const nm = String(v.name || '').trim();
        if (v0) {
          if (!Array.isArray(v0.items)) v0.items = [];
          v0.items.push({ id: uid('s'), name: nm || v0.name, amount: amt, date: todayISO() });
          v0.date = todayISO();
        } else {
          let h = purchHolderItem();
          if (!h) { h = { id: uid('v'), name: 'مشتريات', purch: true, amount: 0, ord: nextVarOrd(), date: todayISO(), items: [] }; DB.variable.push(h); }
          if (!Array.isArray(h.items)) h.items = [];
          h.items.push({ id: uid('s'), name: nm || purchNameOf(h) || 'مشتريات', amount: amt, date: todayISO() });
          h.date = todayISO();
        }
        saveDB(); toast('تمت الإضافة ✓'); render();
        if (v0 && back === 'sheet') purchSheet(v0.id);
        else if (v0 && back === 'grp') purchGroupSheet();
        else if (v0) purchSheet(v0.id);
        else purchGroupSheet();
        return false;
      }, 'أضف');
  }
  if (act === 'delPurchGroupItem') {
    const v0 = DB.variable.find(x => x.id === el.dataset.vid);
    if (!v0) return;
    const sum = varItemsTotal(v0);
    return confirmSheet('احذف «' + esc(purchNameOf(v0)) + '»' + (sum ? ' (' + money(sum) + ')' : '') + '؟', () => {
      DB.variable = DB.variable.filter(x => x.id !== v0.id); saveDB(); toast('اتمسح'); render();
      purchGroupSheet();
    });
  }
  if (act === 'editPurchEntry') {
    const v0 = DB.variable.find(x => x.id === el.dataset.id);
    const s0 = v0 && (v0.items || []).find(x => x.id === el.dataset.sid);
    if (!s0) return;
    const mwEn = modal('تعديل مشتريات', `
      <div class="field"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount" value="${esc(s0.amount)}"></div>
      ${inPurchCard(v0) ? `<div class="field"><label>الاسم</label><input class="input" data-mk="name" value="${esc(s0.name || purchNameOf(v0) || 'مشتريات')}"></div>` : ''}
      <div class="field" style="margin-bottom:0"><label>التاريخ</label>${dateFieldHTML('date', s0.date || todayISO())}</div>`,
      v => { s0.amount = Number(v.amount) || 0; s0.name = String(v.name || '').trim() || s0.name; if (v.date) s0.date = v.date; saveDB(); toast('تم التعديل ✓'); render();
        setTimeout(() => purchSheet(v0.id, S.purchFrom), 40); return false; },
      'حفظ',
      () => { v0.items = (v0.items || []).filter(x => x.id !== s0.id); saveDB(); toast('تم الحذف'); render(); });
    const wEn = document.getElementById('modalWrap');
    if (wEn) wEn._delMsg = (String(s0.name || '').trim() || 'المبلغ') + ' · ' + money(s0.amount);
    dropCancelBtn(wEn, 'حذف');
    return mwEn;
  }
  if (act === 'delPurchEntry') {
    const v0 = DB.variable.find(x => x.id === el.dataset.id);
    const s0 = v0 && (v0.items || []).find(x => x.id === el.dataset.sid);
    if (!s0) return;
    return confirmSheet('احذف المشترى ده (' + money(s0.amount) + ')؟', () => {
      v0.items = (v0.items || []).filter(x => x.id !== s0.id); saveDB(); toast('تم الحذف'); render();
    });
  }
  if (act === 'addPurch') return modal('بند مشتريات', `
      <div class="field" style="margin-bottom:0"><label>المبلغ</label><input class="input" type="text" inputmode="decimal" data-mk="amount" placeholder="0"></div>`,
      v => { const amt = Number(v.amount) || 0;
        if (!amt) { toast('اكتب المبلغ'); return false; }
        DB.variable.push({ id:uid('v'), date: todayISO(), name:'مشتريات', amount:amt, purch:true, ord: nextVarOrd() });
        saveDB(); toast('تمت الإضافة ✓'); render(); });
  if (act === 'pickExpIcon') {
    const w = el.closest('.sheet'); if (!w) return;
    w.querySelectorAll('.ipick-b').forEach(b => b.classList.toggle('on', b === el));
    const hid = w.querySelector('[data-mk="icon"]'); if (hid) hid.value = el.dataset.k;
    return;
  }
  if (act === 'home') {
    /* v403: كلمة «مصاريفي» فوق = زرار بيرجّع للصفحة الرئيسية من أي شاشة */
    try { closeAllSheets(); } catch(e){}
    try { if (!drawer.hidden) closeDrawer(true); } catch(e){}
    return go(homeRoute());
  }
  if (act === 'goToday') return go('#/today');
  if (act === 'goExpenses') return go('#/expenses');
  if (act === 'goMaint') return go('#/maint');
  if (act === 'oilChange') return oilChangeSheet(el.dataset.k);
  if (act === 'goResult') return go('#/result');
  if (act === 'addVar') return expAddSheet(el.dataset.only || '');
  if (act === 'expAddClose') { S.expAddOpen = false; S.expAdd = null; render(); return; }
  if (act === 'expPick') return expAddPick(el.dataset.kind, el.dataset.n, el.dataset.id || '');
  if (act === 'expNew') { S.expAdd = { step:3, name:'', icon:'', kind:'var', id:'' }; return renderExpAdd(); }
  if (act === 'expPickMode') {
    const st = S.expAdd || (S.expAdd = { step: 1 });
    st.mode = el.dataset.m === 'edit' ? 'edit' : '';
    return renderExpAdd();
  }
  if (act === 'expKind') {
    const k = el.dataset.k === 'fix' ? 'fix' : 'var';
    const nm = document.getElementById('expAddName');
    if (S.expAdd) { S.expAdd.kind = k; if (nm) S.expAdd.name = String(nm.value || ''); }
    return renderExpAdd();
  }
  if (act === 'expBack') { if (S.expAdd) S.expAdd.step = 1; return renderExpAdd(); }
  if (act === 'expNewNext') return expAddNewNext();
  if (act === 'expSave2') return expAddSave();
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
    return confirmSheet('احذف ' + nm + '؟' + (sum ? ' — دفعاته (' + money(sum) + ') هتفضل محفوظة' : ''), () => {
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
  if (act === 'pickGrp') {
    /* المرحلة الأولى: المجموعة — بتفضّي أي اختيار قديم وتوري قطع المجموعة الجديدة */
    const g = el.dataset.g || '';
    const box = document.querySelector('#modalWrap .parts.grp');
    if (box) [...box.querySelectorAll('.part')].forEach(b => b.classList.toggle('on', b === el));
    const wrap = document.getElementById('grpPartsWrap');
    const host = document.getElementById('grpParts');
    const hid = document.querySelector('#modalWrap [data-mk="part"]');
    const wrapOther = document.getElementById('otherNameWrap');
    const wrapName = document.getElementById('bundleNameWrap');
    const nameIn = document.querySelector('#modalWrap [data-mk="bname"]');
    if (hid) hid.value = '';
    if (g === '__other') {
      if (wrap) wrap.style.display = 'none';
      if (host) host.innerHTML = '';
      if (wrapName) wrapName.style.display = 'none';
      if (wrapOther) wrapOther.style.display = '';
      return;
    }
    const grp = PART_GROUPS.filter(x => x.g === g)[0];
    if (!grp) return;
    if (host) { host.innerHTML = partsGridHTML(g); host.dataset.g = g; }
    const addW = document.getElementById('addPartWrap');
    if (addW) addW.style.display = 'none';
    if (wrap) wrap.style.display = '';
    if (wrapOther) wrapOther.style.display = 'none';
    if (nameIn) { nameIn.value = ''; nameIn.dataset.auto = '1'; nameIn.dataset.g = g; }
    if (wrapName) wrapName.style.display = 'none';
    return;
  }
  if (act === 'togglePick') {
    const t = el.dataset.target;
    document.querySelectorAll('#modalWrap .pick-list').forEach(l => { if (l.id !== 'pick-' + t) l.style.display = 'none'; });
    const l = document.getElementById('pick-' + t);
    if (l) l.style.display = (l.style.display === 'none' || !l.style.display) ? '' : 'none';
    return;
  }
  if (act === 'pickContact') {
    const t = el.dataset.target;
    const hid = document.querySelector('#modalWrap [data-mk="' + t + '"]');
    if (hid) hid.value = el.dataset.id || '';
    const v = document.querySelector('#modalWrap .pick-field[data-target="' + t + '"] .pf-val');
    if (v) v.textContent = el.dataset.name || 'بدون';
    const l = document.getElementById('pick-' + t);
    if (l) l.style.display = 'none';
    return;
  }
  if (act === 'toggleCard') { toggleCard(el.dataset.k); return; }
  if (act === 'addPhoneRow') { addPhoneRow(); return; }
  if (act === 'pasteContact') {
    const w = document.getElementById('pasteWrap');
    if (w) w.style.display = (w.style.display === 'none' || !w.style.display) ? '' : 'none';
    return;
  }
  if (act === 'pasteApply') {
    const t = document.querySelector('#modalWrap [data-mk="paste"]');
    const pc = parseContactText(t ? t.value : '');
    if (!pc.name && !pc.phone) { toast('مفيش رقم في اللي لزقته'); return; }
    fillContactFields(pc.name, pc.phone);
    const w = document.getElementById('pasteWrap');
    if (w) w.style.display = 'none';
    toast('اتملأ ✓');
    return;
  }
  if (act === 'pickFromPhone') {
    /* 1) جوه الأبلكيشن: دفتر تليفونات أندرويد عن طريق الجسر */
    if (nativeContactPick()) {
      window.__andContact = function(nm, ph) {
        fillContactFields(nm, ph);
        if (nm || ph) toast('اتملأ من الأرقام ✓');
      };
      try { window.AndroidSave.pickContact(); } catch (e) { toast('استخدم «الصق الرقم»'); }
      return;
    }
    /* 2) كروم أندرويد: Contact Picker — النداء جوه نفس لحظة الضغط */
    if (contactsPickerSupported()) {
      let pr = null;
      try { pr = navigator.contacts.select(['name', 'tel'], { multiple: false }); } catch (e) { pr = null; }
      if (pr && typeof pr.then === 'function') {
        pr.then(function(sel) {
          if (!sel || !sel.length) return;
          const c = sel[0] || {};
          const nm = (c.name && c.name[0]) ? String(c.name[0]) : '';
          const ph = (c.tel && c.tel[0]) ? String(c.tel[0]) : '';
          fillContactFields(nm, ph);
          if (nm || ph) toast('اتملأ من الأرقام ✓');
        }, function() { toast('استخدم «الصق الرقم»'); });
        return;
      }
    }
    toast('استخدم «الصق الرقم»');
    return;
  }
  if (act === 'addContact') return contactSheet(el.dataset.kind || 'mech');
  if (act === 'editContact') return contactSheet(el.dataset.kind || 'mech', el.dataset.id);
  if (act === 'delContact') {
    const kind = el.dataset.kind || 'mech';
    const id = el.dataset.id;
    const cur = contactsOf(kind).filter(x => x.id === id)[0];
    return confirmSheet('تحذف ' + (cur ? cur.name : 'الاسم') + '؟', () => {
      DB.contacts[kind] = contactsOf(kind).filter(x => x.id !== id);
      saveDB(); render(); toast('اتحذف');
    });
  }
  if (act === 'addPartCustom') {
    const w = document.getElementById('addPartWrap');
    if (!w) return;
    w.style.display = (w.style.display === 'none' || !w.style.display) ? 'flex' : 'none';
    const inp = document.getElementById('newPartName');
    if (inp && w.style.display === 'flex') { inp.value = ''; setTimeout(() => { try { inp.focus(); } catch (e) {} }, 60); }
    return;
  }
  if (act === 'addPartConfirm') {
    const host = document.getElementById('grpParts');
    const inp = document.getElementById('newPartName');
    const nm = String((inp && inp.value) || '').trim();
    if (!nm) { toast('اكتب اسم القطعة'); return; }
    const g = (host && host.dataset.g) || '';
    if (!g) return;
    const already = groupParts(g).indexOf(nm) >= 0;
    if (!already) {
      if (!DB.settings.partExtra) DB.settings.partExtra = {};
      if (!Array.isArray(DB.settings.partExtra[g])) DB.settings.partExtra[g] = [];
      DB.settings.partExtra[g].push(nm);
      /* أيقونة القطعة: لو الاسم مطابق لقطعة موجودة بتاخد أيقونتها، وإلا أيقونة عامة */
      saveDB();
    }
    /* نعيد رسم القطع والمختار القديم بيفضل مختار + القطعة الجديدة */
    const sel = host ? [...host.querySelectorAll('.part.on')].map(b => b.dataset.name) : [];
    if (sel.indexOf(nm) < 0) sel.push(nm);
    if (host) host.innerHTML = partsGridHTML(g, sel);
    const hid = document.querySelector('#modalWrap [data-mk="part"]');
    if (hid) hid.value = sel.join('|');
    const nameIn = document.querySelector('#modalWrap [data-mk="bname"]');
    const wrapName = document.getElementById('bundleNameWrap');
    if (nameIn) {
      const gname = nameIn.dataset.g || g;
      if (nameIn.dataset.auto !== '0') nameIn.value = (sel.length > 1) ? gname : (sel[0] || '');
    }
    if (wrapName) wrapName.style.display = sel.length ? '' : 'none';
    const w = document.getElementById('addPartWrap');
    if (w) w.style.display = 'none';
    toast('اتضافت ' + nm + ' ✓');
    return;
  }
  if (act === 'pickPart') {
    /* المرحلة التانية: قطعة أو أكتر من نفس المجموعة — كل دوسة بتزوّد أو تشيل */
    const host = document.getElementById('grpParts');
    const wrapName = document.getElementById('bundleNameWrap');
    const nameIn = document.querySelector('#modalWrap [data-mk="bname"]');
    const hid = document.querySelector('#modalWrap [data-mk="part"]');
    el.classList.toggle('on');
    const sel = host ? [...host.querySelectorAll('.part.on')].map(b => b.dataset.name) : [];
    if (hid) hid.value = sel.join('|');
    if (nameIn) {
      const gname = nameIn.dataset.g || '';
      if (!sel.length) { nameIn.value = ''; nameIn.dataset.auto = '1'; }
      else if (nameIn.dataset.auto !== '0') nameIn.value = (sel.length > 1) ? gname : sel[0];
    }
    if (wrapName) wrapName.style.display = sel.length ? '' : 'none';
    return;
  }
  if (act === 'openMonths') {
    if (typeof drawer !== 'undefined' && drawer && !drawer.hidden) closeDrawer(true);
    return openMonthsSheet();
  }
  if (act === 'setFuelPaid') {
    const p0 = fuelPaidGet() || {};
    return modal('فلوس الغاز والبنزين', `
      <div class="field"><label>المبلغ اللي دفعته (ج.م)</label><input class="input" type="text" inputmode="decimal" data-mk="fpaid" value="${p0.amount ? esc(p0.amount) : ''}" placeholder="0"></div>
      <div class="field"><label>بتحسب من يوم</label>${dateFieldHTML('', p0.from || todayISO(), 'data-mk="ffrom"')}</div>
      <div class="fhint" style="margin:2px 4px 0">كل تفويلة من اليوم ده بتتخصم من المبلغ، وتشوف الباقي في شاشة البنزين والغاز وفي كارت أوبر.</div>`,
      v => {
        const amt = Number(String(v.fpaid || '').replace(/[^\d.]/g, '')) || 0;
        const from = isoFromDMY(v.ffrom) || p0.from || todayISO();
        if (!amt) { toast('اكتب المبلغ'); return false; }
        DB.settings.fuelPaid = { amount: amt, from };
        saveDB(); toast('اتحفظ ✓'); render();
        if (routeNow() !== 'fuel') go('#/fuel');
        return false;
      }, 'احفظ');
  }
  if (act === 'dayToday') { S.draft = blankDay(); render(); return; }
  if (act === 'toggleTheme') { return; } /* v306: مفيش وضع غامق */
    if (act === 'toggleLang') { toggleLang(); return; }
  if (act === 'goBackup') return go('#/backup');
  if (act === 'verCheck') return verCheck(true);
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
  if (act === 'datePanel') { S.datePanel = !S.datePanel; render(); return; }
  if (act === 'newMonth') { datePanelNewMonth(); return; }
  if (act === 'pickMonth') {
    const i = Number(el.dataset.i);
    const ms = workMonths();
    if (!(i >= 0 && i < ms.length)) return;
    DB.settings.monthIdx = i;
    saveDB({ noSnap:true });
    S.datePanel = false;
    render();
    toast(i === ms.length - 1 ? 'الشهر الحالي' : 'فتحنا ' + monthLabel(ms[i].start));
    return;
  }
  if (act === 'monthStep') {
    const ms = workMonths();
    const i = monthIdxNow() + (Number(el.dataset.d) || 0);
    if (i < 0 || i > ms.length - 1) return;
    DB.settings.monthIdx = i;
    saveDB({ noSnap:true });
    render();
    return openMonthsSheet();
  }
  if (act === 'monthEdit') {
    const inp = document.querySelector('#modalWrap .df-in[data-monthstart]');
    return openDatePick(inp);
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
  if (act === 'pickDate') {
    const inp = el.parentNode ? el.parentNode.querySelector('.df-in') : null;
    return openDatePick(inp);
  }
  if (act === 'mkMonthOpen') {
    const inp = document.getElementById(el.dataset.for);
    return openMonthPick(inp);
  }
  if (act === 'mpClose') return closeMonthPick();
  if (act === 'mpPrev') { S.mpY = Number(S.mpY) - 1; return paintMonthPick(); }
  if (act === 'mpNext') { S.mpY = Number(S.mpY) + 1; return paintMonthPick(); }
  if (act === 'mpPick') return mpSet(el.dataset.mk);
  if (act === 'dpClose') return closeDatePick();
  if (act === 'dpPrev') { S.dpM--; if (S.dpM < 0) { S.dpM = 11; S.dpY--; } return paintDatePick(); }
  if (act === 'dpNext') { S.dpM++; if (S.dpM > 11) { S.dpM = 0; S.dpY++; } return paintDatePick(); }
  if (act === 'dpToday') return dpSet(todayISO());
  if (act === 'dpPick') return dpSet(el.dataset.date);
  if (act === 'saveRates') {
    document.querySelectorAll('[data-r]').forEach(inp => {
      const k = inp.dataset.r;
      DB.settings[k] = k === 'oldFuelUntil' ? (isoFromDMY(inp.value) || '') : (Number(inp.value) || 0);
    });
    saveDB(); toast('تم حفظ المعدلات ✓'); go('#/result'); return;
  }
});

const drawer = document.getElementById('drawer');
/* القايمة الجانبية: بنفتحها بالمية% من غير أي اعتماد على [hidden] لوحده */
function updateDrawerPeriod(){
  const el = document.getElementById('drawerPeriod');
  if (el) el.textContent = periodLabel();
}
/* ===== v306: ثيم فاتح دايمًا — الوضع الغامق اتشال بالكامل ===== */
function currentTheme(){ return 'light'; }
function applyTheme(){
  document.documentElement.setAttribute('data-theme', 'light');
  try { localStorage.removeItem('masarifi.theme'); } catch(e){}
  var mt = document.querySelector('meta[name="theme-color"]');
  if (mt) mt.setAttribute('content', '#136F54');
}
function toggleTheme(){ /* اتشال: مفيش وضع غامق */ }
function openDrawer(){
  try { applyTheme(currentTheme()); } catch(e){}
  try { initI18n(); } catch(e){}
  updateDrawerPeriod();
  if (!drawer.hidden && drawer.style.display !== 'none') return;
  drawer.hidden = false;
  drawer.style.display = 'block';
  drawer.classList.add('dopen');
  if (typeof paintStoreMeter === 'function') paintStoreMeter();
  try { verCheck(false); } catch(e){}
  armBack();
  if (typeof syncSheetLock === 'function') syncSheetLock();
}
function closeDrawer(fromBack){
  if (drawer.hidden) return;
  drawer.hidden = true;
  drawer.style.display = 'none';
  drawer.classList.remove('dopen');
  if (typeof syncSheetLock === 'function') syncSheetLock();
  if (!fromBack) dropBackArm();
}
/* زرار الهامبرجر: بنمسكه في مرحلة الالتقاط قبل أي حاجة تانية */
document.addEventListener('click', function(e){
  const b = e.target && e.target.closest ? e.target.closest('#menuBtn') : null;
  if (!b) return;
  e.preventDefault(); e.stopPropagation();
  if (drawer.hidden) openDrawer(); else closeDrawer();
}, true);
/* بند في القايمة: بنقفل القايمة من غير history.back عشان ما نلغيش الانتقال اللي البند بيعمله */
drawer.addEventListener('click', e => {
  if (e.target.closest('a')) { closeDrawer(true); return; }
  if (e.target.closest('[data-close-drawer]')) closeDrawer();
});

/* فحص التحديث: شريط تقدّم، المتبقي، وحالة واضحة في الآخر */
function updUI(state, pct, chip, note){
  const card = document.getElementById('updCard');
  if (!card) return;
  card.className = 'drawer-upd' + (state === 'ok' ? ' ok' : (state === 'err' ? ' err' : ''));
  const bar = document.getElementById('updBar');
  if (bar) bar.style.width = Math.max(0, Math.min(100, Math.round(pct))) + '%';
  const ch = document.getElementById('updChip');
  if (ch && chip) ch.textContent = chip;
  const nt = document.getElementById('updNote');
  if (nt && note != null) nt.textContent = note;
}
function verCheck(manual){
  const cur = (document.querySelector('meta[name="build"]') || {}).content || '';
  updUI('busy', 6, 'بيفحص', 'بيفحص النسخة…');
  const started = Date.now();
  /* الضغط بالإيد: بنمسح أي كاش قديم الأول عشان الجلب يبقى من النت مش من نسخة مخزّنة */
  if (manual) {
    try {
      if (window.caches && caches.keys) caches.keys().then(ks => Promise.all(ks.map(k => caches.delete(k)))).catch(() => {});
    } catch (e) {}
  }
  return fetch('version.json?t=' + Date.now(), { cache: 'no-store' })
    .then(r => r.json())
    .then(j => {
      const live = (j && j.build) || '';
      if (!live){
        updUI('err', 0, 'مش عارف', 'معرفتش أتأكد — جرّب تاني');
        if (manual) toast('معرفتش أتأكد من النسخة');
        return 'unknown';
      }
      if (live === cur){
        updUI('busy', 100, 'بيفحص', 'بيفحص إن مفيش حاجة جديدة…');
        try { navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.update().catch(() => {}))); } catch(e){}
        setTimeout(() => updUI('ok', 100, 'تمام ✓', 'التطبيق على آخر نسخة · ' + cur), Math.max(500, 700 - (Date.now() - started)));
        if (manual) toast('التطبيق على آخر نسخة ✓ ' + cur);
        return 'same';
      }
      /* فيه نسخة جديدة: بننزّل ملفاتها ونعدّ التقدّم بالملفات */
      const files = ['index.html', 'b/' + live + '/styles.css', 'b/' + live + '/core.js', 'b/' + live + '/views.js',
                     'b/' + live + '/backup.js', 'b/' + live + '/hisxlsx.js', 'fonts/cairo-var-ar.woff2', 'fonts/cairo-var-lat.woff2'];
      const total = files.length;
      let done = 0, bytes = 0;
      const t0 = Date.now();
      const paint = () => {
        const pct = 12 + (done / total) * 80;
        const el = (Date.now() - t0) / 1000;
        const avg = done ? el / done : 0;
        const left = Math.max(1, Math.ceil(avg * (total - done)));
        const kb = Math.round(bytes / 1024);
        updUI('busy', pct, 'بينزّل', 'نزّل ' + done + ' من ' + total + (kb ? ' · ' + kb + ' ك.ب' : '') + ' · فاضل حوالي ' + left + ' ث');
      };
      paint();
      const one = f => fetch(f + '?u=' + Date.now(), { cache: 'reload' })
        .then(r => { if (!r.ok) throw new Error(f); return r.blob(); })
        .then(bl => { bytes += (bl && bl.size) || 0; done++; paint(); });
      return files.reduce((chain, f) => chain.then(() => one(f).catch(() => { done++; paint(); })), Promise.resolve())
        .then(() => {
          updUI('busy', 95, 'بيركّب', 'خلص التنزيل — بيركّب التحديث');
          return new Promise(res => setTimeout(res, 700));
        })
        .then(() => {
          updUI('ok', 100, 'تم ✓', 'التحديث اكتمل — التطبيق هيفتح على ' + live);
          return new Promise(res => setTimeout(res, 1100));
        })
        .then(() => {
          if (typeof window.masarifiCheckUpdate === 'function') return window.masarifiCheckUpdate(true);
          /* جوه التطبيق مفيش service worker: بنفتح index.html بلينك جديد يمنع أي نسخة مخزّنة */
          location.replace('index.html?u=' + Date.now());
        })
        .then(() => 'newer');
    })
    .catch(() => {
      updUI('err', 0, 'محتاج نت', 'محتاج نت عشان يفحص التحديث');
      if (manual) toast('محتاج نت عشان أتأكد من النسخة');
      return 'offline';
    });
}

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
      const when = fixedUp[0].at ? new Date(fixedUp[0].at).toLocaleTimeString((typeof currentLang==='function'&&currentLang()==='en')?'en-GB':'ar-EG', { hour: '2-digit', minute: '2-digit' }) : '';
      setTimeout(() => toast('رجّعت مبلغ «' + fixedUp[0].name + '»: ' + money(fixedUp[0].amount) + (when ? ' من نسخة ' + when : '')), 900);
    }
  } catch(e){}
  try { repairMonthsOnce(); } catch(e){}
  /* تسجيل الservice worker بقى في index.html عشان يبدأ فورًا */
  /* أي تغيير في الهاش من برّه (لينك مباشر/اختبار) بيعيد ضبط خطوة الرجوع */
  window.addEventListener('hashchange', function(){ BACK_ARMED = false; render(); });
  /* الرئيسية هي النتيجة: أي شاشة قديمة محفوظة في اللينك من آخر مرة تتشال وقت الفتح */
  try { if (location.hash && location.hash !== homeRoute()) history.replaceState(null, '', homeRoute()); } catch(e){}
  /* خطوة احتياطية واحدة وقت الفتح: عشان الرجوع والشيت مفتوح يقفل الشيت بدل ما يخرج من التطبيق.
     الشيتات نفسها مش بتضيف أي خطوة، فالشاشات ما بتتكررش في الهيستوري. */
  try { if (!history.state || !history.state.appRoot) history.pushState({ appRoot:1 }, '', homeRoute()); } catch(e){}
  render();
  /* شاشة الفتح بتتشال أول ما التطبيق يرسم — باللوجو مش بشاشة بيضا */
  try { if (window.__appReady) requestAnimationFrame(function(){ window.__appReady(); }); } catch(e){}
  /* رجوع للتطبيق بعد غياب طويل = فتحة جديدة على النتيجة (من غير ما نلمس شيت مفتوح) */
  let _hidAt = 0;
  document.addEventListener('visibilitychange', function(){
    if (document.hidden) { _hidAt = Date.now(); return; }
    if (!_hidAt || Date.now() - _hidAt < 30 * 60 * 1000) return;
    _hidAt = 0;
    if (!drawer.hidden) return;
    if (document.querySelector('#app .drawer-wrap:not(#drawer)')) return;
    if (routeNow() === 'result' || routeNow() === 'expenses') return;
    try { history.replaceState(null, '', homeRoute()); } catch(e){}
    render(); syncBackGuard();
  });
  new MutationObserver(syncSheetLock).observe(document.getElementById('app'), { childList: true });
  new MutationObserver(syncSheetLock).observe(drawer, { attributes: true, attributeFilter: ['hidden'] });
  syncSheetLock();
  const q = new URLSearchParams(location.search);
  /* ثيم واحد بس: فاتح */
  document.documentElement.classList.add('theme-b');
  try { applyTheme(currentTheme()); } catch(e){}
  if (q.get('demo') === 'menu') drawer.hidden = false;
  /* مفيش نسخ تلقائية: التنزيل بإيده، والتطبيق بس بيفكّره */
  try { localStorage.removeItem('masarifi.daily.v1'); } catch(e){}
  try { remSyncNative(); } catch(e){}
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
/* v300: ترجمة فورية بعد كل رسم */
try {
  var _origRender = render;
  render = function(){ var r = _origRender.apply(this, arguments); try { if (window.__i18nSync) window.__i18nSync(); } catch(e){} return r; };
} catch(e){}

