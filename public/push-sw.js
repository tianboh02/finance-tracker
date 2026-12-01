// Dedicated service worker for push notifications (separate from the PWA worker)
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
    let data = {}
    try {
        data = event.data ? event.data.json() : {}
    } catch {
        data = { body: event.data ? event.data.text() : '' }
    }
    const icon = new URL('../icon-192.png', self.registration.scope).href
    event.waitUntil(
        self.registration.showNotification(data.title || 'Monovra', {
            body: data.body || '',
            icon,
            badge: icon,
            data: { url: data.url || '' },
        })
    )
})

self.addEventListener('notificationclick', (event) => {
    event.notification.close()
    const url = event.notification.data && event.notification.data.url
    event.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windows) => {
            // Prefer a tab of this app that is already open
            for (const w of windows) {
                if (w.url.startsWith(self.location.origin) && 'focus' in w) return w.focus()
            }
            return url ? self.clients.openWindow(url) : undefined
        })
    )
})