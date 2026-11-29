import { useState } from 'react'
import { useHomeCurrency } from '../lib/homeCurrency'
import CurrencyPicker from './CurrencyPicker'
import Logo from './Logo'

export default function CurrencyGate({ children }: { children: React.ReactNode }) {
    const { chosen, code, save } = useHomeCurrency()
    const [value, setValue] = useState(code)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    if (chosen) return <>{children}</>

    const submit = async (e: React.FormEvent) => {
        e.preventDefault()
        setBusy(true)
        setError('')
        const err = await save(value)
        if (err) {
            setError(err)
            setBusy(false)
        }
    }

    return (
        <div className="flex min-h-dvh items-center justify-center bg-app p-6">
            <form onSubmit={submit} className="anim-page bg-card w-full max-w-sm space-y-5 rounded-2xl p-6">
                <Logo className="h-12 w-12 rounded-[22%]" />
                <div>
                    <h1 className="font-display text-2xl font-semibold">Choose your main currency</h1>
                    <p className="mt-1.5 text-sm text-slate-500">
                        Your budget and everyday spending use this. Trips can use other currencies. You can change it
                        later in Settings.
                    </p>
                </div>
                <CurrencyPicker value={value} onChange={setValue} />
                {error && <p className="text-sm text-rose-600">{error}</p>}
                <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-xl bg-accent-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
                >
                    {busy ? 'Saving…' : 'Continue'}
                </button>
            </form>
        </div>
    )
}