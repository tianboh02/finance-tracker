import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import AnimatedMoney from '../components/AnimatedMoney'
import { stagger } from '../lib/stagger'

const FEATURES = [
    { icon: '🎯', title: 'Stay on budget', text: 'See what is left at a glance, with a pace marker.' },
    { icon: '⚡', title: 'Log in seconds', text: 'Presets and smart suggestions for your usual spends.' },
    { icon: '🗓️', title: 'Spot the pattern', text: 'A heatmap calendar shows your heavy-spend days.' },
]

function GoogleLogo() {
    return (
        <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
    )
}

export default function Login() {
    const { user, loading, signInWithGoogle } = useAuth()
    const [busy, setBusy] = useState(false)

    if (!loading && user) return <Navigate to="/" replace />

    const start = async () => {
        setBusy(true)
        await signInWithGoogle()
    }

    return (
        <div className="relative flex min-h-full overflow-hidden bg-[#0b0d14] text-white">
            <div className="anim-float pointer-events-none absolute -top-32 -left-24 h-96 w-96 rounded-full bg-[#6366f1]/40 blur-3xl" />
            <div
                className="anim-float pointer-events-none absolute top-1/3 -right-32 h-96 w-96 rounded-full bg-[#d946ef]/30 blur-3xl"
                style={{ animationDelay: '-4s' }}
            />
            <div
                className="anim-float pointer-events-none absolute -bottom-32 left-1/4 h-80 w-80 rounded-full bg-[#0ea5e9]/25 blur-3xl"
                style={{ animationDelay: '-7s' }}
            />

            <div className="relative mx-auto my-auto w-full max-w-sm px-6 py-10">
                <div className="rise flex items-center gap-3" style={stagger(0)}>
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6366f1] to-[#d946ef] shadow-lg shadow-[#6366f1]/40">
                        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round">
                            <path d="M5 20v-8M12 20V5M19 20v-5" />
                        </svg>
                    </div>
                    <span className="text-lg font-semibold tracking-tight">Finance Tracker</span>
                </div>

                <h1 className="rise mt-10 text-4xl leading-tight font-extrabold tracking-tight" style={stagger(1)}>
                    Know where your money goes,{' '}
                    <span className="bg-gradient-to-r from-[#a5b4fc] to-[#f0abfc] bg-clip-text text-transparent">
                        every day.
                    </span>
                </h1>
                <p className="rise mt-3 text-[#9aa1b8]" style={stagger(2)}>
                    A simple budget tracker that fits in your pocket.
                </p>

                <div
                    className="rise mt-8 rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur"
                    style={stagger(3)}
                >
                    <p className="text-xs text-[#9aa1b8]">Left this month</p>
                    <AnimatedMoney value={432.1} className="block text-3xl font-extrabold tabular-nums" />
                    <div className="mt-3 h-2 rounded-full bg-white/10">
                        <div className="anim-grow h-full w-[62%] rounded-full bg-gradient-to-r from-[#818cf8] to-[#e879f9]" />
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] text-[#9aa1b8]">
                        <span>Spent $267.90</span>
                        <span className="rounded-full bg-emerald-300/20 px-2 py-0.5 font-semibold text-emerald-200">
                            ✓ On track
                        </span>
                    </div>
                </div>

                <ul className="mt-8 space-y-4">
                    {FEATURES.map((f, i) => (
                        <li key={f.title} className="rise flex items-start gap-3" style={stagger(4 + i)}>
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-lg">
                                {f.icon}
                            </span>
                            <span>
                                <span className="block text-sm font-semibold">{f.title}</span>
                                <span className="block text-sm text-[#9aa1b8]">{f.text}</span>
                            </span>
                        </li>
                    ))}
                </ul>

                <div className="rise mt-10" style={stagger(7)}>
                    <button
                        onClick={start}
                        disabled={busy || loading}
                        className="flex w-full items-center justify-center gap-3 rounded-2xl bg-[#ffffff] py-3.5 font-semibold text-[#0f172a] shadow-lg shadow-black/30 transition active:scale-[0.98] disabled:opacity-70"
                    >
                        <GoogleLogo />
                        {busy ? 'Redirecting…' : 'Continue with Google'}
                    </button>
                    <p className="mt-4 text-center text-xs text-[#6b7280]">
                        Secure sign-in with Google. We never see your password.
                    </p>
                </div>
            </div>
        </div>
    )
}