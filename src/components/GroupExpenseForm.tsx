import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteExpense, saveExpense } from '../api/groups'
import { currencySymbol, formatCurrency, todayStr } from '../lib/format'
import { splitEven } from '../lib/split'
import type { GExpense, Group, Member } from '../types'
import Sheet from './Sheet'

type Props = { group: Group; members: Member[]; meId?: string; initial?: GExpense; onClose: () => void }

export default function GroupExpenseForm({ group, members, meId, initial, onClose }: Props) {
    const qc = useQueryClient()
    const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
    const [note, setNote] = useState(initial?.note ?? '')
    const [date, setDate] = useState(initial?.date ?? todayStr())
    const [paidBy, setPaidBy] = useState(initial?.paid_by ?? meId ?? members[0]?.id ?? '')
    const [picked, setPicked] = useState<Set<string>>(
        new Set(initial ? initial.shares.map((s) => s.member_id) : members.map((m) => m.id))
    )
    const [error, setError] = useState('')

    const n = parseFloat(amount)
    const ids = members.filter((m) => picked.has(m.id)).map((m) => m.id)
    const preview = n > 0 && ids.length > 0 ? splitEven(n, ids) : {}
    const label = (m: Member) => (m.id === meId ? 'You' : m.name)

    const toggle = (id: string) =>
        setPicked((p) => {
            const next = new Set(p)
            if (next.has(id)) next.delete(id)
            else next.add(id)
            return next
        })

    const done = () => {
        qc.invalidateQueries({ queryKey: ['g', group.id] })
        onClose()
    }
    const save = useMutation({ mutationFn: saveExpense, onSuccess: done, onError: (e: Error) => setError(e.message) })
    const del = useMutation({ mutationFn: deleteExpense, onSuccess: done, onError: (e: Error) => setError(e.message) })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!(n > 0)) return setError('Enter an amount above 0')
        if (!paidBy) return setError('Choose who paid')
        if (ids.length === 0) return setError('Choose at least one person to split with')
        if (!date) return setError('Pick a date')
        setError('')
        const amt = Math.round(n * 100) / 100
        save.mutate({
            id: initial?.id,
            group_id: group.id,
            paid_by: paidBy,
            amount: amt,
            note: note.trim() || null,
            date,
            shares: splitEven(amt, ids),
        })
    }

    const chip = (on: boolean) =>
        `rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-95 ${on ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
        }`

    return (
        <Sheet title={initial ? 'Edit expense' : 'Group expense'} subtitle={group.name} onClose={onClose} onSubmit={submit}>
            <div className="flex items-center rounded-xl bg-slate-100 px-4">
                <span className="font-display text-2xl text-slate-400">{currencySymbol(group.currency)}</span>
                <input
                    autoFocus
                    inputMode="decimal"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="font-display w-full bg-transparent py-3 pl-2 text-4xl font-semibold tabular-nums outline-none"
                />
            </div>

            <input
                placeholder="What was it for? (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl bg-slate-100 px-4 py-3 outline-none"
            />

            <div>
                <p className="mb-1.5 text-xs font-medium text-slate-500">Paid by</p>
                <div className="flex flex-wrap gap-2">
                    {members.map((m) => (
                        <button type="button" key={m.id} onClick={() => setPaidBy(m.id)} className={chip(paidBy === m.id)}>
                            {label(m)}
                        </button>
                    ))}
                </div>
            </div>

            <div>
                <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Split between</span>
                    <button
                        type="button"
                        onClick={() => setPicked(new Set(members.map((m) => m.id)))}
                        className="text-accent-700"
                    >
                        Everyone
                    </button>
                </div>
                <div className="flex flex-wrap gap-2">
                    {members.map((m) => (
                        <button type="button" key={m.id} onClick={() => toggle(m.id)} className={chip(picked.has(m.id))}>
                            {label(m)}
                            {preview[m.id] !== undefined && (
                                <span className="ml-1.5 opacity-80">{formatCurrency(preview[m.id], group.currency)}</span>
                            )}
                        </button>
                    ))}
                </div>
                <p className="mt-2 text-xs text-slate-400">
                    Paying for someone else? Pick only the people it was for.
                </p>
            </div>

            <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl bg-slate-100 px-4 py-3 outline-none"
            />

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <div className="flex gap-2">
                {initial && (
                    <button
                        type="button"
                        disabled={del.isPending}
                        onClick={() => confirm('Delete this expense?') && del.mutate(initial.id)}
                        className="rounded-xl border border-rose-300 px-4 py-3 font-semibold text-rose-600"
                    >
                        Delete
                    </button>
                )}
                <button
                    type="submit"
                    disabled={save.isPending}
                    className="flex-1 rounded-xl bg-accent-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
                >
                    {save.isPending ? 'Saving…' : 'Save'}
                </button>
            </div>
        </Sheet>
    )
}