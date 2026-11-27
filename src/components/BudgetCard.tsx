import { useState } from 'react'
import { format, getDaysInMonth, isSameMonth } from 'date-fns'
import { formatMoney } from '../lib/format'
import AnimatedMoney from './AnimatedMoney'

type Props = {
    monthDate: Date
    spent: number
    budget: { amount: number; from: string } | null
    onSave: (amount: number) => Promise<unknown>
}

export default function BudgetCard({ monthDate, spent, budget, onSave }: Props) {
    const [editing, setEditing] = useState(false)
    const [value, setValue] = useState('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    const now = new Date()
    const isCurrent = isSameMonth(monthDate, now)
    const amount = budget?.amount ?? 0
    const left = amount - spent
    const pct = amount > 0 ? Math.min(100, (spent / amount) * 100) : 0

    const daysInMonth = getDaysInMonth(monthDate)
    const pacePct = ((isCurrent ? now.getDate() : daysInMonth) / daysInMonth) * 100
    const onTrack = pct <= pacePct

    const carried = budget && budget.from.slice(0, 7) !== format(monthDate, 'yyyy-MM')

    const startEdit = () => {
        setValue(budget ? String(budget.amount) : '')
        setError('')
        setEditing(true)
    }
    const save = async () => {
        const n = parseFloat(value)
        if (!(n >= 0)) return setError('Enter a valid amount')
        setSaving(true)
        setError('')
        try {
            await onSave(n)
            setEditing(false)
        } catch (e) {
            setError((e as Error).message)
        } finally {
            setSaving(false)
        }
    }

    return (
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-5 text-white shadow-xl shadow-indigo-500/30">
            <div className="pointer-events-none absolute -top-16 -right-10 h-48 w-48 rounded-full bg-white/10 blur-2xl" />

            <div className="relative flex items-center justify-between text-sm text-white/80">
                <span className="font-medium"><AnimatedMoney value={Math.abs(left)} /></span>
                {!editing && (
                    <button onClick={startEdit} className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium backdrop-blur">
                        {budget ? 'Edit budget' : 'Set budget'}
                    </button>
                )}
            </div>

            {editing ? (
                <div className="relative mt-4">
                    <div className="flex gap-2">
                        <input
                            autoFocus
                            inputMode="decimal"
                            placeholder="Monthly budget"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            className="min-w-0 flex-1 rounded-2xl bg-white/15 px-4 py-3 text-lg outline-none placeholder:text-white/50"
                        />
                        <button
                            onClick={save}
                            disabled={saving}
                            className="rounded-2xl bg-white/95 px-5 font-semibold text-[#4338ca] disabled:opacity-60"
                        >
                            {saving ? '…' : 'Save'}
                        </button>
                        <button onClick={() => setEditing(false)} className="px-1 text-white/60">✕</button>
                    </div>
                    {error && <p className="mt-2 text-sm text-rose-200">{error}</p>}
                </div>
            ) : budget ? (
                <div className="relative">
                    <p className="mt-4 text-sm text-white/70">{left < 0 ? 'Over budget by' : 'Left this month'}</p>
                    <p className="text-5xl font-extrabold tracking-tight tabular-nums">{formatMoney(Math.abs(left))}</p>

                    <div className="relative mt-5 h-2.5 rounded-full bg-white/20">
                        <div
                            className={`anim-grow h-full rounded-full transition-[width] duration-700 ${left < 0 ? 'bg-rose-300' : 'bg-white'}`}
                            style={{ width: `${pct}%` }}
                        />
                        {isCurrent && (
                            <div
                                className="absolute -top-1 h-4.5 w-0.5 rounded bg-white/80"
                                style={{ left: `${pacePct}%` }}
                                title="Where you'd be at an even pace"
                            />
                        )}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-white/70">
                        <span>Spent {formatMoney(spent)}</span>
                        {isCurrent && (
                            <span
                                className={`rounded-full px-2.5 py-0.5 font-semibold ${left < 0 ? 'bg-rose-400/30' : onTrack ? 'bg-emerald-300/25' : 'bg-amber-300/25'
                                    }`}
                            >
                                {left < 0 ? 'Over budget' : onTrack ? '✓ On track' : '⚠ Ahead of pace'}
                            </span>
                        )}
                        <span>of {formatMoney(amount)}</span>
                    </div>
                    {carried && <p className="mt-2 text-xs text-white/50">Carried over from a previous month's budget</p>}
                </div>
            ) : (
                <p className="relative mt-4 text-white/80">Set a monthly budget to see how much you have left.</p>
            )}
        </div>
    )
}