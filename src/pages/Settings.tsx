import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { setMode, useTheme, type Mode } from '../lib/theme'
import { currentName } from '../lib/user'
import { stagger } from '../lib/stagger'

const THEMES: { value: Mode; label: string; icon: string }[] = [
    { value: 'system', label: 'System', icon: '🌓' },
    { value: 'light', label: 'Light', icon: '☀️' },
    { value: 'dark', label: 'Dark', icon: '🌙' },
]

export default function Settings() {
    const { user, signOut } = useAuth()
    const { mode } = useTheme()
    const navigate = useNavigate()

    const [name, setName] = useState(currentName(user))
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

    const unchanged = name.trim() === currentName(user)

    const save = async (e: React.FormEvent) => {
        e.preventDefault()
        const n = name.trim()
        if (!n) return setMessage({ ok: false, text: "Name can't be empty" })
        if (n.length > 40) return setMessage({ ok: false, text: 'Keep it under 40 characters' })
        setSaving(true)
        setMessage(null)
        const { error } = await supabase.auth.updateUser({ data: { display_name: n } })
        setSaving(false)
        setMessage(error ? { ok: false, text: error.message } : { ok: true, text: 'Name updated' })
    }

    const card = 'rise rounded-3xl bg-card p-4 shadow-sm'

    return (
        <div className="space-y-4 p-4">
            <div className="flex items-center gap-3">
                <button
                    onClick={() => navigate('/')}
                    aria-label="Back"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-card shadow-sm"
                >
                    ‹
                </button>
                <h2 className="text-xl font-bold">Settings</h2>
            </div>

            <form onSubmit={save} className={`${card} space-y-3`} style={stagger(0)}>
                <h3 className="text-sm font-semibold text-slate-500">Profile</h3>
                <label className="block text-xs text-slate-400">Display name</label>
                <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={40}
                    placeholder="Your name"
                    className="w-full rounded-2xl bg-slate-100 px-4 py-3 outline-none"
                />
                {message && (
                    <p className={`text-sm ${message.ok ? 'text-emerald-500' : 'text-rose-500'}`}>{message.text}</p>
                )}
                <button
                    type="submit"
                    disabled={saving || unchanged}
                    className="w-full rounded-2xl bg-indigo-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-40"
                >
                    {saving ? 'Saving…' : 'Save name'}
                </button>
            </form>

            <section className={card} style={stagger(1)}>
                <h3 className="mb-3 text-sm font-semibold text-slate-500">Appearance</h3>
                <div className="grid grid-cols-3 gap-2">
                    {THEMES.map((t) => (
                        <button
                            key={t.value}
                            onClick={() => setMode(t.value)}
                            className={`flex flex-col items-center gap-1 rounded-2xl py-3 text-xs font-medium transition active:scale-95 ${mode === t.value ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                                }`}
                        >
                            <span className="text-xl">{t.icon}</span>
                            {t.label}
                        </button>
                    ))}
                </div>
            </section>

            <section className={card} style={stagger(2)}>
                <h3 className="mb-1 text-sm font-semibold text-slate-500">Account</h3>
                <p className="mb-3 truncate text-sm text-slate-400">{user?.email}</p>
                <button
                    onClick={signOut}
                    className="w-full rounded-2xl border border-rose-300 py-3 font-semibold text-rose-500 transition active:scale-[0.98]"
                >
                    Sign out
                </button>
            </section>
        </div>
    )
}