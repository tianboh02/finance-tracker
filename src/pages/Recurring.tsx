import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import {
    FREQUENCY_LABEL, listRecurring, monthlyEquivalent, nextDue, runRecurring, setRecurringActive,
    type Recurring as Rule,
} from '../api/recurring'
import { formatCurrency, formatMoney, HOME_CURRENCY } from '../lib/format'
import { stagger } from '../lib/stagger'
import { categoryIcon } from '../types'
import Icon from '../components/Icon'
import RecurringForm from '../components/RecurringForm'

export default function Recurring() {
    const navigate = useNavigate()
    const qc = useQueryClient()
    const q = useQuery({ queryKey: ['recurring'], queryFn: listRecurring })
    const [form, setForm] = useState<{ open: boolean; item?: Rule }>({ open: false })
    const [error, setError] = useState('')

    const toggle = useMutation({
        mutationFn: async (r: Rule) => {
            await setRecurringActive(r.id, !r.active)
            if (!r.active) await runRecurring()
        },
        onSuccess: () => {
            setError('')
            for (const k of ['recurring', 'transactions', 'monthly', 'usuals']) qc.invalidateQueries({ queryKey: [k] })
        },
        onError: (e: Error) => setError(e.message),
    })

    const list = q.data ?? []
    const perMonth = list
        .filter((r) => r.active && r.currency === HOME_CURRENCY)
        .reduce((s, r) => s + monthlyEquivalent(r), 0)

    return (
        <div className="mx-auto max-w-xl space-y-4 p-4">
            <header className="rise flex items-center gap-3" style={stagger(0)}>
                <button
                    onClick={() => navigate(-1)}
                    aria-label="Back"
                    className="bg-card flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100"
                >
                    <Icon name="back" />
                </button>
                <h2 className="font-display flex-1 text-2xl font-semibold">Recurring</h2>
                <button onClick={() => setForm({ open: true })} className="btn btn-primary btn-sm">
                    New
                </button>
            </header>

            {error && <p className="text-sm text-rose-600">{error}</p>}
            {q.isLoading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
            {q.error && <p className="text-sm text-rose-600">{(q.error as Error).message}</p>}

            {list.length > 0 && (
                <div className="bg-card rise rounded-2xl p-4" style={stagger(1)}>
                    <p className="text-xs text-slate-400">Fixed costs, about</p>
                    <p className="font-display text-3xl font-semibold tabular-nums">
                        {formatMoney(perMonth)}
                        <span className="text-base font-normal text-slate-400"> / month</span>
                    </p>
                </div>
            )}

            {q.data && list.length === 0 && (
                <div className="bg-card rise rounded-2xl p-8 text-center" style={stagger(1)}>
                    <p className="text-3xl">🔁</p>
                    <p className="mt-2 font-semibold">No recurring expenses</p>
                    <p className="mt-1 text-sm text-slate-500">
                        Add rent, subscriptions or bills once, and they are logged for you every time they come due.
                    </p>
                    <button onClick={() => setForm({ open: true })} className="btn btn-primary mt-4">
                        Add the first one
                    </button>
                </div>
            )}

            <ul className="bg-card divide-y divide-slate-100 overflow-hidden rounded-2xl empty:hidden">
                {list.map((r, i) => {
                    const next = nextDue(r)
                    const status = !r.active
                        ? 'Paused'
                        : next
                            ? `Next ${format(next, 'EEE d MMM yyyy')}`
                            : 'Ended'
                    return (
                        <li key={r.id} className={`rise flex items-center gap-2 ${r.active ? '' : 'opacity-70'}`} style={stagger(i + 2)}>
                            <button
                                onClick={() => setForm({ open: true, item: r })}
                                className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50"
                            >
                                <span className="text-2xl">{categoryIcon(r.category)}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium">{r.note || r.category}</span>
                                    <span className="block text-xs text-slate-400">
                                        {FREQUENCY_LABEL[r.frequency]} · {status}
                                    </span>
                                </span>
                                <span className="font-semibold tabular-nums">{formatCurrency(r.amount, r.currency)}</span>
                            </button>
                            <button
                                onClick={() => toggle.mutate(r)}
                                disabled={toggle.isPending}
                                className="mr-3 shrink-0 text-xs font-semibold text-accent-700 disabled:opacity-50"
                            >
                                {r.active ? 'Pause' : 'Resume'}
                            </button>
                        </li>
                    )
                })}
            </ul>

            {form.open && <RecurringForm initial={form.item} onClose={() => setForm({ open: false })} />}
        </div>
    )
}