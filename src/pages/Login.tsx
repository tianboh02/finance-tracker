import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { stagger } from '../lib/stagger'
import Icon from '../components/Icon'
import InAppBrowserNotice from '../components/InAppBrowserNotice'
import Logo from '../components/Logo'
import LoginShowcase, { FeatureGrid } from '../components/LoginShowcase'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string

type GoogleId = {
    initialize: (o: {
        client_id: string
        callback: (r: { credential: string }) => void
        nonce?: string
        use_fedcm_for_prompt?: boolean
    }) => void
    renderButton: (el: HTMLElement, o: Record<string, unknown>) => void
}
const gsi = () => (window as unknown as { google?: { accounts: { id: GoogleId } } }).google?.accounts.id

function loadGsi(): Promise<void> {
    return new Promise((resolve, reject) => {
        if (gsi()) return resolve()
        const s = document.createElement('script')
        s.src = 'https://accounts.google.com/gsi/client'
        s.async = true
        s.onload = () => resolve()
        s.onerror = () => reject(new Error('Could not load Google sign-in. Check your connection.'))
        document.head.appendChild(s)
    })
}

async function sha256Hex(text: string) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

function GoogleLogo() {
    return (
        <svg viewBox="0 0 48 48" className="h-5 w-5 shrink-0" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
    )
}

const PERKS = [
    'Budget, calendar and history in one place',
    'Trips with their own currency and itinerary',
    'Light and dark mode, on phone and desktop',
]

const FOOT = ['Money Outflow, Value & Record Analytics', 'Light and dark mode', 'Private to your account']
export default function Login() {
    const location = useLocation()
    const from = (location.state as { from?: string } | null)?.from ?? '/'
    const { user, loading } = useAuth()
    const btnRef = useRef<HTMLDivElement>(null)
    const scrollRef = useRef<HTMLDivElement>(null)
    const contentRef = useRef<HTMLDivElement>(null)
    const [error, setError] = useState('')
    const [signingIn, setSigningIn] = useState(false)
    const [more, setMore] = useState(false)

    const check = useCallback(() => {
        const el = scrollRef.current
        if (el) setMore(el.scrollHeight - el.scrollTop - el.clientHeight > 12)
    }, [])

    useEffect(() => {
        check()
        const ro = new ResizeObserver(check)
        if (contentRef.current) ro.observe(contentRef.current)
        window.addEventListener('resize', check)
        return () => {
            ro.disconnect()
            window.removeEventListener('resize', check)
        }
    }, [check, loading, user])

    useEffect(() => {
        if (loading || user) return
        let cancelled = false

            ; (async () => {
                try {
                    if (!CLIENT_ID) throw new Error('Missing VITE_GOOGLE_CLIENT_ID')
                    const raw = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))))
                    const hashed = await sha256Hex(raw)
                    await loadGsi()
                    const id = gsi()
                    if (cancelled || !id || !btnRef.current) return

                    id.initialize({
                        client_id: CLIENT_ID,
                        nonce: hashed,
                        use_fedcm_for_prompt: true,
                        callback: async ({ credential }) => {
                            setSigningIn(true)
                            setError('')
                            const { error } = await supabase.auth.signInWithIdToken({
                                provider: 'google',
                                token: credential,
                                nonce: raw,
                            })
                            if (error) {
                                setError(error.message)
                                setSigningIn(false)
                            }
                        },
                    })
                    id.renderButton(btnRef.current, {
                        type: 'standard',
                        theme: 'outline',
                        size: 'large',
                        shape: 'rectangular',
                        text: 'continue_with',
                        logo_alignment: 'left',
                        width: Math.min(400, Math.max(200, Math.round(btnRef.current.offsetWidth || 360))),
                    })
                } catch (e) {
                    if (!cancelled) setError((e as Error).message)
                }
            })()

        return () => {
            cancelled = true
        }
    }, [loading, user])

    if (!loading && user) return <Navigate to={from} replace />
    return (
        <div ref={scrollRef} onScroll={check} className="h-dvh overflow-y-auto">
            <div
                ref={contentRef}
                className="flex min-h-dvh flex-col lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]"
            >
                {/* Brand side: natural compact height on phone/tablet, full-height column on desktop */}
                <section
                    className="bg-hero flex flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-10 text-white sm:px-8 sm:pt-7 sm:pb-12 md:px-10 lg:px-10 lg:py-12 xl:px-16 xl:py-14 2xl:px-20"
                    style={{
                        backgroundImage: 'radial-gradient(rgba(255,255,255,0.07) 1px, transparent 1px)',
                        backgroundSize: '22px 22px',
                    }}
                >
                    <div
                        className="rise flex items-center justify-center gap-2.5 lg:justify-start lg:gap-3"
                        style={stagger(0)}
                    >
                        <Logo className="h-9 w-9 rounded-[22%] md:h-10 md:w-10 lg:h-11 lg:w-11" />
                        <span className="font-display text-lg font-semibold md:text-xl">Monovra</span>
                    </div>

                    <div className="mt-5 flex flex-col gap-5 sm:mt-6 sm:gap-6 lg:mt-0 lg:flex-1 lg:justify-center lg:gap-9 lg:py-10 [@media(max-height:700px)]:mt-3.5 [@media(max-height:700px)]:gap-3.5">
                        <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:max-w-3xl lg:text-left">
                            <h1
                                className="rise font-display text-[1.85rem] leading-[1.08] font-semibold sm:text-4xl md:text-5xl xl:text-6xl 2xl:text-7xl [@media(max-height:700px)]:text-[1.6rem]"
                                style={stagger(1)}
                            >
                                Know where your money goes.
                            </h1>
                            <p
                                className="rise mx-auto mt-2 max-w-sm text-sm text-white/75 sm:mt-3 sm:max-w-xl sm:text-base md:text-lg lg:mx-0 lg:mt-4 xl:text-xl [@media(max-height:700px)]:hidden"
                                style={stagger(2)}
                            >
                                Everyday spending and the trips in between, in one calm place.
                            </p>
                        </div>

                        {/* Phone (< sm): tabbed + swipeable showcase */}
                        <div className="rise sm:hidden" style={stagger(3)}>
                            <LoginShowcase />
                        </div>

                        {/* Tablet & Desktop (sm+): 2x2 feature grid */}
                        <div className="mx-auto hidden w-full max-w-3xl sm:block lg:mx-0 lg:max-w-4xl">
                            <FeatureGrid />
                        </div>
                    </div>

                    <ul className="mt-6 hidden flex-wrap justify-center gap-x-7 gap-y-2 text-xs text-white/60 md:flex md:text-sm lg:mt-0 lg:justify-start">
                        {FOOT.map((f) => (
                            <li key={f} className="flex items-center gap-2">
                                <Icon name="tick" className="h-4 w-4 text-[#9be0c4]" />
                                {f}
                            </li>
                        ))}
                    </ul>
                </section>

                {/* Sign-in side: fills remaining viewport cleanly on phone/tablet */}
                <section className="bg-app relative z-10 -mt-5 flex flex-1 flex-col justify-center rounded-t-3xl px-5 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8 sm:py-8 md:px-10 lg:mt-0 lg:flex-none lg:items-center lg:rounded-none lg:p-10 xl:p-12">
                    <div className="rise mx-auto w-full max-w-md sm:max-w-lg lg:max-w-md" style={stagger(4)}>
                        <div className="sm:bg-card sm:rounded-3xl sm:p-8 sm:shadow-sm lg:p-9">
                            <h2 className="font-display text-center text-2xl font-semibold sm:text-3xl lg:text-left lg:text-4xl">
                                Get started
                            </h2>
                            <p className="mx-auto mt-1.5 max-w-xs text-center text-sm text-slate-500 sm:mt-2 sm:max-w-md md:text-base lg:mx-0 lg:text-left">
                                Sign in with Google. It takes a few seconds, and there is nothing to set up.
                            </p>

                            <div className="group relative mx-auto mt-5 h-12 w-full max-w-[400px] sm:mt-6 lg:mx-0 lg:mt-7 lg:h-14">
                                <div className="bg-card pointer-events-none absolute inset-0 flex items-center justify-center gap-3 rounded-xl text-sm font-semibold text-slate-800 shadow-xs ring-1 ring-slate-200/80 transition group-hover:bg-slate-100 sm:bg-slate-100 sm:shadow-none sm:ring-0 sm:group-hover:bg-slate-200">
                                    <GoogleLogo />
                                    {signingIn ? 'Signing in…' : 'Continue with Google'}
                                </div>
                                <div
                                    ref={btnRef}
                                    className={`absolute inset-x-0 top-0 flex origin-top justify-center overflow-hidden opacity-0 ${signingIn ? 'pointer-events-none' : ''
                                        }`}
                                    style={{ transform: 'scaleY(1.4)' }}
                                />
                            </div>

                            {error && <p className="mt-3 text-center text-sm text-rose-600 lg:text-left">{error}</p>}
                            <InAppBrowserNotice />

                            <ul className="mx-auto mt-6 max-w-[400px] space-y-2.5 border-t border-slate-200 pt-5 sm:mt-7 sm:pt-6 lg:mx-0 lg:mt-8 lg:max-w-none lg:space-y-3">
                                {PERKS.map((p) => (
                                    <li key={p} className="flex items-center gap-3 text-sm text-slate-600">
                                        <span className="bg-accent-100 text-accent-700 flex h-5 w-5 shrink-0 items-center justify-center rounded-full">
                                            <Icon name="tick" className="h-3 w-3" />
                                        </span>
                                        {p}
                                    </li>
                                ))}
                            </ul>

                            <p className="mt-5 text-center text-xs text-slate-400 lg:mt-6">
                                Private to your account. We never see your password.
                            </p>
                        </div>
                    </div>
                </section>
            </div>

            {more && (
                <button
                    onClick={() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })}
                    aria-label="Scroll down to sign in"
                    className="fixed bottom-3 left-1/2 z-20 flex h-10 w-10 -translate-x-1/2 animate-bounce items-center justify-center rounded-full bg-white text-[#17372f] shadow-lg lg:hidden"
                >
                    <Icon name="back" className="h-5 w-5 -rotate-90" />
                </button>
            )}
        </div>
    )
}