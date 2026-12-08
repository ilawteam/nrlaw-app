// ملف الإشعارات فقط — لا يحفظ أي بيانات على الجهاز
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'مكتب المحامية نادية الرويعي', {
    body: d.body || '', icon: 'icons/icon-192.png?v=4', badge: 'icons/icon-192.png?v=4', tag: d.tag || undefined, lang: 'ar', dir: 'rtl', data: { url: d.url || './' }
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if ('focus' in c) { c.postMessage({ type: 'open', url }); try { await c.focus(); } catch (_) {} return; }
    }
    return self.clients.openWindow(url);
  })());
});
