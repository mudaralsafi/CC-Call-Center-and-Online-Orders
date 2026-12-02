self.addEventListener('push', (event) => {
  let update;
  try { update = event.data?.json(); }
  catch { return; }
  if (!update?.title || !/^\/orders\/[a-z0-9][a-z0-9_-]{0,39}$/i.test(update.path)) return;
  event.waitUntil(self.registration.showNotification(update.title, {
    body: update.body, tag: update.tag, icon: '/assets/logo-tight.png', data: { path: update.path },
  }));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data?.path;
  if (!/^\/orders\/[a-z0-9][a-z0-9_-]{0,39}$/i.test(path)) return;
  const url = new URL(path, self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const existing = windows.find((client) => client.url === url);
    if (existing) await existing.focus();
    else await self.clients.openWindow(url);
  })());
});
