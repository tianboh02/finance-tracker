const KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
const BASE = import.meta.env.BASE_URL

// Push has its own registration, so it works in dev and does not touch the PWA worker
const SW_URL = `${BASE}push-sw.js`
const SW_SCOPE = `${BASE}push-scope/`

export const pushConfigured = !!KEY

export const pushSupported = () =>
    'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

export const isIOS = () =>
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export const isStandalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true

function keyBytes(b64: string) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4)
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
    const out = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
    return out
}

// Never leave the button spinning forever
function withTimeout<T>(p: Promise<T>, ms: number, message: string): Promise<T> {
    return new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error(message)), ms)
        p.then(
            (v) => {
                clearTimeout(t)
                resolve(v)
            },
            (e) => {
                clearTimeout(t)
                reject(e)
            }
        )
    })
}

function activated(reg: ServiceWorkerRegistration): Promise<ServiceWorkerRegistration> {
    return new Promise((resolve, reject) => {
        if (reg.active) return resolve(reg)
        const sw = reg.installing ?? reg.waiting
        if (!sw) return reject(new Error('The notification service could not start.'))
        const check = () => {
            if (sw.state === 'activated') resolve(reg)
            else if (sw.state === 'redundant') reject(new Error('The notification service could not start.'))
        }
        sw.addEventListener('statechange', check)
        check()
    })
}

async function register(): Promise<ServiceWorkerRegistration> {
    const reg = await navigator.serviceWorker.register(SW_URL, { scope: SW_SCOPE })
    return withTimeout(
        activated(reg),
        10_000,
        'The notification service did not start. Reload the page and try again.'
    )
}

export async function currentSubscription() {
    const reg = await navigator.serviceWorker.getRegistration(SW_SCOPE)
    return reg ? reg.pushManager.getSubscription() : null
}

export async function subscribeThisDevice() {
    if (!KEY) throw new Error('Push notifications are not set up yet.')
    if (Notification.permission === 'denied') {
        throw new Error('Notifications are blocked for this site. Allow them in your browser settings, then try again.')
    }
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') {
        throw new Error('Notifications were not allowed. Allow them when your browser asks, then try again.')
    }

    const reg = await register()
    const sub =
        (await reg.pushManager.getSubscription()) ??
        (await withTimeout(
            reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(KEY) }),
            15_000,
            'Your browser did not answer. Check your connection and try again.'
        ))

    const keys = sub.toJSON().keys
    if (!keys?.p256dh || !keys?.auth) throw new Error('This browser did not provide push keys.')
    return { endpoint: sub.endpoint, p256dh: keys.p256dh, auth: keys.auth }
}

// Returns the endpoint that was removed, so the server can forget it too
export async function unsubscribeThisDevice(): Promise<string | null> {
    const sub = await currentSubscription()
    if (!sub) return null
    const endpoint = sub.endpoint
    await sub.unsubscribe()
    return endpoint
}