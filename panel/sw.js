// عامل الخلفية: يستلم الإشعار واللوحة مسدودة، ويفتح صفحته. ما يخزن أي بيانات: الطلبات والزبائن ما تبقى بالجهاز
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
const page = (d) => {
  const id = encodeURIComponent(String(d.ref || ''));
  if (['order', 'status', 'cancel', 'drive'].includes(d.kind)) return `orders/?id=${id}`;
  if (d.kind === 'drill') return d.ref === 'drill' ? 'orders/?id=drill' : '';
  if (d.kind === 'quote') return `quotes/?id=${id}`;
  if (d.kind === 'ticket') return `support/?id=${id}`;
  if (d.kind === 'return') return `returns/?id=${id}`;
  if (d.kind === 'money') return 'money/';
  if (d.kind === 'join') return 'shops/';
  if (d.kind === 'stock') return `products/?id=${id}`;
  if (d.kind === 'guard') return d.ref === 'me' ? 'me/' : 'watch/';
  if (d.kind === 'review' || d.kind === 'reply') return 'reviews/';
  return '';
};
self.addEventListener('push', (e) => {
  let d = {};
  try {
    d = e.data.json();
  } catch {
    /* إشعار بلا بيانات */
  }
  e.waitUntil(
    self.registration.showNotification(String(d.title || 'لوحة ZIRU MALL').slice(0, 120), {
      body: String(d.body || '').slice(0, 200),
      icon: 'icon.png',
      badge: 'icon.png',
      lang: 'ar',
      dir: 'rtl',
      tag: `${d.kind || 'x'}-${d.ref || ''}`,
      data: page(d),
      requireInteraction: ['order', 'quote', 'drill'].includes(d.kind),
    }),
  );
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const to = new URL(e.notification.data || '', self.registration.scope).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (l) => {
      const w = l.find((c) => c.url.startsWith(self.registration.scope));
      if (w) {
        await w.focus();
        return w.navigate(to).catch(() => self.clients.openWindow(to));
      }
      return self.clients.openWindow(to);
    }),
  );
});
