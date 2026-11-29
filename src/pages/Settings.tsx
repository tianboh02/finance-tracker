import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { setMode, useTheme, type Mode } from '../lib/theme'
import { currentName } from '../lib/user'
import { stagger } from '../lib/stagger'
import Icon, { type IconName } from '../components/Icon'
import CurrencyPicker from '../components/CurrencyPicker'
import { useHomeCurrency } from '../lib/homeCurrency'
import { currencyName } from '../types'
import SwitchCurrency from '../components/SwitchCurrency'

const THEMES: { value: Mode; label: string; icon: IconName }[] = [
    { value: 'system', label: 'System', icon: 'monitor' },
    { value: 'light', label: 'Light', icon: 'sun' },
    { value: 'dark', label: 'Dark', icon: 'moon' },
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

    const card = 'bg-card rise rounded-2xl p-4'
    const initial = (currentName(user) || user?.email || '?').charAt(0).toUpperCase()

    const { code: homeCode } = useHomeCurrency()
    const [switchTo, setSwitchTo] = useState<string | null>(null)



    return (
        <div className="mx-auto max-w-xl space-y-4 p-4">
            <div className="rise flex items-center gap-3" style={stagger(0)}>
                <button
                    onClick={() => navigate('/')}
                    aria-label="Back"
                    className="bg-card flex h-10 w-10 items-center justify-center rounded-full lg:hidden"
                >
                    <Icon name="back" />
                </button>
                <h2 className="font-display text-2xl font-semibold">Settings</h2>
            </div>

            <form onSubmit={save} className={`${card} space-y-3`} style={stagger(1)}>
                <h3 className="text-sm font-semibold text-slate-500">Profile</h3>
                <label className="block text-xs text-slate-400">Display name</label>
                <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={40}
                    placeholder="Your name"
                    className="w-full rounded-xl bg-slate-100 px-4 py-3 outline-none"
                />
                {message && (
                    <p className={`text-sm ${message.ok ? 'text-accent-700' : 'text-rose-600'}`}>{message.text}</p>
                )}
                <button
                    type="submit"
                    disabled={saving || unchanged}
                    className="w-full rounded-xl bg-accent-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-40"
                >
                    {saving ? 'Saving…' : 'Save name'}
                </button>
            </form>

            <section className={card} style={stagger(2)}>
                <h3 className="mb-1 text-sm font-semibold text-slate-500">Main currency</h3>
                <p className="mb-3 text-xs text-slate-400">
                    Used for your budget and everyday spending. Currently {homeCode} · {currencyName(homeCode)}. Entries
                    you have already logged keep the currency they were logged in.
                </p>
                <CurrencyPicker value={homeCode} onChange={(c) => c !== homeCode && setSwitchTo(c)} />
            </section>

            <section className={card} style={stagger(2)}>
                <h3 className="mb-3 text-sm font-semibold text-slate-500">Appearance</h3>
                <div className="grid grid-cols-3 gap-2">
                    {THEMES.map((t) => (
                        <button
                            key={t.value}
                            onClick={() => setMode(t.value)}
                            className={`flex flex-col items-center gap-1.5 rounded-xl py-3 text-xs font-medium transition active:scale-95 ${mode === t.value ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
                                }`}
                        >
                            <Icon name={t.icon} />
                            {t.label}
                        </button>
                    ))}
                </div>
            </section>

            <section className={card} style={stagger(3)}>
                <h3 className="mb-3 text-sm font-semibold text-slate-500">Account</h3>
                <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-100 font-semibold text-accent-700">
                        {initial}
                    </div>
                    <div className="min-w-0">
                        <p className="truncate font-medium">{currentName(user) || 'Account'}</p>
                        <p className="truncate text-sm text-slate-500">{user?.email}</p>
                    </div>
                </div>
                <button
                    onClick={signOut}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 active:scale-[0.98]"
                >
                    <Icon name="logout" className="h-4 w-4" />
                    Sign out
                </button>
            </section>
            {switchTo && <SwitchCurrency from={homeCode} to={switchTo} onClose={() => setSwitchTo(null)} />}
        </div>
    )
}