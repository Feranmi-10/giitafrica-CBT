// ============================================
// 🔔 SERVICE WORKER — Push Notifications
// Feranmi Quiz CBT Platform
// ============================================

self.addEventListener('push', function(event) {
  var data = { title: '🔔 New Notification', body: 'You have a new update!', icon: 'logo.png' };
  
  if (event.data) {
    try { data = event.data.json(); } catch(e) {
      data.body = event.data.text();
    }
  }

  var options = {
    body: data.body || 'You have a new notification',
    icon: data.icon || 'logo.png',
    badge: 'logo.png',
    vibrate: [200, 100, 200],
    tag: data.tag || 'notification-' + Date.now(),
    data: { url: data.url || '/' },
    actions: [
      { action: 'open', title: '📖 View' },
      { action: 'close', title: '✕ Dismiss' }
    ]
  };

  event.waitUntil(
    self.registration.showNotification(data.title || '🔔 Notification', options)
  );
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  
  if (event.action === 'close') return;
  
  var url = event.notification.data && event.notification.data.url ? event.notification.data.url : '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
      for (var i = 0; i < clientList.length; i++) {
        if (clientList[i].url.indexOf(url) !== -1 && 'focus' in clientList[i]) {
          return clientList[i].focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(url);
      }
    })
  );
});
