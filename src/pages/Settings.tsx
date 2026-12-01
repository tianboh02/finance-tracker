import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from '../lib/supabase'
import { setMode, useTheme, type Mode } from '../lib/theme'
import { currentName } from '../lib/user'
import { useHomeCurrency } from '../lib/homeCurrency'
import { MAX_NAME, validateName } from '../lib/validate'
import { stagger } from '../lib/stagger'
import { currencyName } from '../types'
import CurrencyPicker from '../components/CurrencyPicker'
import Icon, { type IconName } from '../components/Icon'
import NotificationSettings from '../components/NotificationSettings'
import SwitchCurrency from '../components/SwitchCurrency'

const THEMES: { value: Mode; label: string; icon: IconName }[] = [
    { value: 'system', label: 'System', icon: 'monitor' },
    { value: 'light', label: 'Light', icon: 'sun' },
    { value: 'dark', label: 'Dark', icon: 'moon' },
]

export default function Settings() {
    const { user, signOut } = useAuth()
    const { mode } = useTheme()
    const { code: homeCode } = useHomeCurrency()
    const navigate = useNavigate()

    const [name, setName] = useState(currentName(user))
    const [saving, setSaving] = useState(false)
    const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
    const [switchTo, setSwitchTo] = useState<string | null>(null)

    const [showDelete, setShowDelete] = useState(false)
    const [confirmText, setConfirmText] = useState('')
    const [deleting, setDeleting] = useState(false)
    const [deleteError, setDeleteError] = useState('')

    const unchanged = name.trim() === currentName(user)

    const save = async (e: React.FormEvent) => {
        e.preventDefault()
        const err = validateName(name, [], 'Name')
        if (err) return setMessage({ ok: false, text: err })
        setSaving(true)
        setMessage(null)
        const { error } = await supabase.auth.updateUser({ data: { display_name: name.trim() } })
        setSaving(false)
        setMessage(error ? { ok: false, text: error.message } : { ok: true, text: 'Name updated' })
    }

    const deleteAccount = async () => {
        setDeleting(true)
        setDeleteError('')
        const { error } = await supabase.rpc('delete_my_account')
        if (error) {
            setDeleteError(error.message)
            setDeleting(false)
            return
        }
        await supabase.auth.signOut({ scope: 'local' })
    }

    const card = 'bg-card rise rounded-2xl p-4'
    const initial = (currentName(user) || user?.email || '?').charAt(0).toUpperCase()

    return (
        <div className="mx-auto max-w-xl space-y-4 p-4">
            <div className="rise flex items-center gap-3" style={stagger(0)}>
                <button
                    onClick={() => navigate('/')}
                    aria-label="Back"
                    className="bg-card flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 lg:hidden"
                >
                    <Icon name="back" />
                </button>
                <h2 className="font-display text-2xl font-semibold">Settings</h2>
            </div>

            <form onSubmit={save} className={`${card} space-y-3`} style={stagger(1)}>
                <h3 className="text-sm font-semibold text-slate-500">Profile</h3>
                <div>
                    <label className="field-label">Display name</label>
                    <input
                        value={name}
                        maxLength={MAX_NAME}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="field"
                    />
                </div>
                {message && (
                    <p className={`text-sm ${message.ok ? 'text-accent-700' : 'text-rose-600'}`}>{message.text}</p>
                )}
                <button type="submit" disabled={saving || unchanged} className="btn btn-primary w-full">
                    {saving ? 'Saving…' : 'Save name'}
                </button>
            </form>

            <section className={card} style={stagger(2)}>
                <h3 className="mb-1 text-sm font-semibold text-slate-500">Main currency</h3>
                <p className="mb-3 text-xs text-slate-400">
                    Used for your budget and everyday spending. Currently {homeCode} · {currencyName(homeCode)}. Entries you
                    have already logged keep the currency they were logged in.
                </p>
                <CurrencyPicker value={homeCode} onChange={(c) => c !== homeCode && setSwitchTo(c)} />
            </section>

            <section className={card} style={stagger(3)}>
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

            <NotificationSettings />

            <section className={card} style={stagger(5)}>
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
                <button onClick={signOut} className="btn btn-secondary w-full">
                    <Icon name="logout" className="h-4 w-4" />
                    Sign out
                </button>
            </section>

            <section className={card} style={stagger(6)}>
                <h3 className="mb-1 text-sm font-semibold text-slate-500">Delete account</h3>
                <p className="mb-3 text-xs text-slate-400">
                    Permanently deletes your account, expenses, budgets, trips and friend connections. Groups you created
                    pass to another member. Your past group expenses stay for the others, with your name kept as a guest.
                    This cannot be undone.
                </p>

                {!showDelete ? (
                    <button onClick={() => setShowDelete(true)} className="btn btn-danger w-full">
                        Delete my account…
                    </button>
                ) : (
                    <div className="space-y-3">
                        <div>
                            <label className="field-label">Type DELETE to confirm</label>
                            <input
                                value={confirmText}
                                onChange={(e) => setConfirmText(e.target.value)}
                                autoCapitalize="characters"
                                autoComplete="off"
                                className="field"
                            />
                        </div>
                        {deleteError && <p className="text-sm text-rose-600">{deleteError}</p>}
                        <div className="flex gap-2">
                            <button
                                onClick={() => {
                                    setShowDelete(false)
                                    setConfirmText('')
                                    setDeleteError('')
                                }}
                                className="btn btn-secondary"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={deleteAccount}
                                disabled={deleting || confirmText.trim() !== 'DELETE'}
                                className="btn btn-danger flex-1"
                            >
                                {deleting ? 'Deleting…' : 'Delete everything'}
                            </button>
                        </div>
                    </div>
                )}
            </section>

            {switchTo && <SwitchCurrency from={homeCode} to={switchTo} onClose={() => setSwitchTo(null)} />}
        </div>
    )
}