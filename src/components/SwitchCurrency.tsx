import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { listTransactions } from '../api/transactions'
import { setBudget } from '../api/budgets'
import { currencySymbol, monthEnd, monthStart } from '../lib/format'
import { useHomeCurrency } from '../lib/homeCurrency'
import { currencyName } from '../types'
import Sheet from './Sheet'

type Props = { from: string; to: string; onClose: () => void }

export default function SwitchCurrency({ from, to, onClose }: Props) {
    const qc = useQueryClient()
    const { save } = useHomeCurrency()
    const now = new Date()
    const start = monthStart(now)

    const txs = useQuery({
        queryKey: ['transactions', start, monthEnd(now)],
        queryFn: () => listTransactions(start, monthEnd(now)),
    })
    const count = (txs.data ?? []).filter((t) => (t.currency ?? from) === from).length
    const required = count > 0

    const [budget, setBudgetValue] = useState('')
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState('')

    const submit = async (e: React.FormEvent) => {
        e.preventDefault()
        const n = budget.trim() === '' ? null : parseFloat(budget)
        if (required && !(n !== null && n >= 0)) {
            return setError(`Enter this month's budget in ${to} to continue`)
        }
        if (n !== null && !(n >= 0)) return setError('Enter a valid amount')
        setBusy(true)
        setError('')
        try {
            if (n !== null) {
                await setBudget(start, n, to)
                await qc.invalidateQueries({ queryKey: ['budgets'] })
            }
            const err = await save(to)
            if (err) throw new Error(err)
        } catch (e) {
            setError((e as Error).message)
            setBusy(false)
        }
    }

    return (
        <Sheet title={`Switch to ${to}`} subtitle={currencyName(to)} onClose={onClose} onSubmit={submit}>
            <p className="text-sm text-slate-600">
                Your {from} entries stay exactly as they are, in {from}. New entries and this month's budget will
                be in {to}.
            </p>

            {required && (
                <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-500">
                    This month has {count} {count === 1 ? 'entry' : 'entries'} in {from}. They will be listed but not
                    counted toward your {to} totals, so set a {to} budget for the rest of the month.
                </p>
            )}

            <div>
                <label className="mb-1 block text-xs font-medium text-slate-500">
                    This month's budget in {to} {required ? '' : '(optional)'}
                </label>
                <div className="flex items-center rounded-xl bg-slate-100 px-4">
                    <span className="text-slate-400">{currencySymbol(to)}</span>
                    <input
                        autoFocus
                        inputMode="decimal"
                        value={budget}
                        onChange={(e) => setBudgetValue(e.target.value)}
                        placeholder="0.00"
                        className="w-full bg-transparent py-3 pl-2 outline-none"
                    />
                </div>
            </div>

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <div className="flex gap-2">
                <button
                    type="button"
                    onClick={onClose}
                    className="rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-600"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={busy}
                    className="flex-1 rounded-xl bg-accent-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
                >
                    {busy ? 'Switching…' : `Switch to ${to}`}
                </button>
            </div>
        </Sheet>
    )
}