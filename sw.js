/* مصاريفي وأوبر — service worker */
const CACHE = 'masarifi-v366';
const CORE = ['./', 'index.html', 'b/v366/styles.css', 'b/v366/i18n.js', 'b/v366/core.js', 'b/v366/views.js', 'b/v366/backup.js', 'b/v366/hisxlsx.js', 'template.xlsx', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'icons/splash-mark.png',
  'fonts/cairo-var-ar.woff2', 'fonts/cairo-var-lat.woff2'];
const HEAVY = ['xlsx.full.min.js'];

const OFFLINE_HTML = '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1"><title>مصاريفي وأوبر</title>'
  + '<body style="font-family:system-ui;background:#EDF1F5;margin:0;display:grid;place-items:center;height:100vh">'
  + '<div style="text-align:center;padding:24px"><div style="font-size:20px;font-weight:700;color:#136F54">مصاريفي وأوبر</div>'
  + '<div style="margin-top:10px;color:#4A5568">افتح التطبيق مرة والنت شغال</div></div></body></html>';

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    /* الأساسي لازم ينجح كله، والملف الكبير (Excel) لو فشل مش بيوقف التسطيب */
    await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
    await c.addAll(HEAVY.map(u => new Request(u, { cache: 'reload' }))).catch(() => {});
    await self.skipWaiting();
  })());
});

self.addEventListener('message', e => {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  /* v366: أي فتحة فيها ?u= (بعد تحديث) لازم تيجي من الشبكة — الكاش بيلف ويرجّع نسخة قديمة */
  if (req.mode === 'navigate' && url.searchParams.has('u')) {
    e.respondWith((async () => {
      try {
        const res = await fetch(new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }));
        if (res && res.ok) {
          const c = await caches.open(CACHE);
          c.put('index.html', res.clone()).catch(() => {});
        }
        return res;
      } catch (err) {
        const c = await caches.open(CACHE);
        const hit = await c.match('index.html', { ignoreSearch: true });
        if (hit) return hit;
        return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
      }
    })());
    return;
  }
  /* فتح التطبيق: الأول الشبكة (عشان التحديثات توصل فورًا)، ولو مفيش نت من الكاش */
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE);
      const cached = (await c.match('index.html', { ignoreSearch: true }))
        || (await c.match('./', { ignoreSearch: true }));
      const net = fetch(new Request(req.url, { cache: 'no-store', credentials: 'same-origin' }))
        .then(res => { if (res && res.ok) c.put('index.html', res.clone()).catch(() => {}); return res; })
        .catch(() => null);
      /* الفتحة من الكاش على طول (مفيش انتظار نت = مفيش شاشة بيضا)، والتحديث بينزل في الخلفية
         ولو في نسخة جديدة الأبلكيشن بيعمل تحديث لوحده من version.json */
      if (cached) {
        /* لو النت رجّع بسرعة نستخدمه (أحدث صفحة)، ولو بطّأ نفتح من الكاش على طول */
        const quick = await Promise.race([net, new Promise(r => setTimeout(() => r('__slow__'), 1200))]);
        if (quick && quick !== '__slow__') return quick;
        net.catch(() => {});
        return cached;
      }
      const res = await net;
      if (res) return res;
      return new Response(OFFLINE_HTML, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    })());
    return;
  }

  /* باقي الملفات: الشبكة الأول (عشان التحديث يوصل من أول فتحة)، ولو مفيش نت من الكاش */
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const res = await fetch(new Request(req.url, { cache: 'no-cache', credentials: 'same-origin' }));
      if (res && res.ok && res.type === 'basic') c.put(req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      return new Response('', { status: 504, statusText: 'offline' });
    }
  })());
});
