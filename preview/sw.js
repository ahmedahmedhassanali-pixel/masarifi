/* معاينة: مفيش كاش ولا تحكم في الطلبات — بيسيب كل حاجة تروح للنت */
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () { /* passthrough */ });
