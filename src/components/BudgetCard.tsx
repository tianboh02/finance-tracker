import { useState } from 'react'
import { format, getDaysInMonth, isSameMonth } from 'date-fns'
import { formatMoney } from '../lib/format'
import AnimatedMoney from './AnimatedMoney'
import HeroBar, { PaceNote } from './HeroBar'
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
    const pace = isCurrent ? (now.getDate() / daysInMonth) * 100 : null
    const onTrack = pct <= (pace ?? 100)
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
        <div className="rounded-2xl bg-hero p-5 text-white lg:p-6">
            <div className="flex items-center justify-between text-sm text-white/70">
                <span>{format(monthDate, 'MMMM yyyy')}</span>
                {!editing && (
                    <button onClick={startEdit} className="rounded-lg border border-white/25 px-3 py-1 text-xs font-medium">
                        {budget ? 'Edit budget' : 'Set budget'}
                    </button>
                )}
            </div>

            {editing ? (
                <div className="mt-4">
                    <div className="flex gap-2">
                        <input
                            autoFocus
                            inputMode="decimal"
                            placeholder="Monthly budget"
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            className="min-w-0 flex-1 rounded-xl bg-white/10 px-4 py-3 text-lg outline-none placeholder:text-white/40"
                        />
                        <button
                            onClick={save}
                            disabled={saving}
                            className="rounded-xl bg-white px-5 font-semibold text-[#17372f] disabled:opacity-60"
                        >
                            {saving ? '…' : 'Save'}
                        </button>
                        <button onClick={() => setEditing(false)} className="px-1 text-white/60">✕</button>
                    </div>
                    {error && <p className="mt-2 text-sm text-rose-200">{error}</p>}
                </div>
            ) : budget ? (
                <div>
                    <p className="mt-4 text-sm text-white/70">{left < 0 ? 'Over budget by' : 'Left this month'}</p>
                    <AnimatedMoney
                        value={Math.abs(left)}
                        className="font-display block text-5xl font-semibold tracking-tight tabular-nums"
                    />
                    <div className="mt-5">
                        <HeroBar pct={pct} pace={pace} over={left < 0} />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-white/70">
                        <span>Spent {formatMoney(spent)}</span>
                        {isCurrent && (
                            <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-white">
                                {left < 0 ? 'Over budget' : onTrack ? 'On track' : 'Ahead of pace'}
                            </span>
                        )}
                        <span>of {formatMoney(amount)}</span>
                    </div>
                    {isCurrent && <PaceNote />}
                    {carried && <p className="mt-2 text-xs text-white/50">Carried over from a previous month's budget</p>}
                </div>
            ) : (
                <p className="mt-4 text-white/80">Set a monthly budget to see how much you have left.</p>
            )}
        </div>
    )
}