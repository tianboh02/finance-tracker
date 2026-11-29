import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteExpense, saveExpense } from '../api/groups'
import { currencySymbol, formatCurrency, todayStr } from '../lib/format'
import {
    fromCents, isEvenSplit, MAX_NOTE, parseShareCents, splitEven, validateAmount, validateDate,
} from '../lib/split'
import type { GExpense, Group, Member } from '../types'
import Sheet from './Sheet'

type Mode = 'equal' | 'custom'
type Props = { group: Group; members: Member[]; meId?: string; initial?: GExpense; onClose: () => void }

const asText = (shares: Record<string, number>) =>
    Object.fromEntries(Object.entries(shares).map(([k, v]) => [k, v.toFixed(2)]))

export default function GroupExpenseForm({ group, members, meId, initial, onClose }: Props) {
    const qc = useQueryClient()
    const money = (cents: number) => formatCurrency(fromCents(cents), group.currency)
    const label = (m: Member) => (m.id === meId ? 'You' : m.name)

    const [amount, setAmount] = useState(initial ? initial.amount.toFixed(2) : '')
    const [note, setNote] = useState(initial?.note ?? '')
    const [date, setDate] = useState(initial?.date ?? todayStr())
    const [paidBy, setPaidBy] = useState(initial?.paid_by ?? meId ?? members[0]?.id ?? '')
    const [mode, setMode] = useState<Mode>(initial && !isEvenSplit(initial.shares) ? 'custom' : 'equal')
    const [picked, setPicked] = useState<Set<string>>(
        new Set(initial ? initial.shares.map((s) => s.member_id) : members.map((m) => m.id))
    )
    const [custom, setCustom] = useState<Record<string, string>>(
        Object.fromEntries((initial?.shares ?? []).map((s) => [s.member_id, s.share.toFixed(2)]))
    )
    const [error, setError] = useState('')

    const amt = validateAmount(amount)
    const totalC = amt.ok ? amt.cents : 0
    const ids = members.filter((m) => picked.has(m.id)).map((m) => m.id)
    const equalPreview = amt.ok && ids.length > 0 ? splitEven(totalC / 100, ids) : {}

    const parsed = members.map((m) => ({ m, c: parseShareCents(custom[m.id] ?? '') }))
    const invalid = new Set(parsed.filter((p) => p.c === null).map((p) => p.m.id))
    const assigned = parsed.reduce((s, p) => s + (p.c ?? 0), 0)
    const remaining = totalC - assigned

    const toCustom = () => {
        setCustom(asText(equalPreview))
        setMode('custom')
        setError('')
    }
    const toEqual = () => {
        const involved = parsed.filter((p) => (p.c ?? 0) > 0).map((p) => p.m.id)
        setPicked(new Set(involved.length ? involved : members.map((m) => m.id)))
        setMode('equal')
        setError('')
    }
    const fillRest = (id: string) => {
        const next = (parseShareCents(custom[id] ?? '') ?? 0) + remaining
        if (next >= 0) setCustom((c) => ({ ...c, [id]: fromCents(next).toFixed(2) }))
    }
    const resetEqual = () => {
        if (amt.ok) setCustom(asText(splitEven(totalC / 100, members.map((m) => m.id))))
    }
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
    const onFail = (e: Error) => {
        setError(e.message)
        qc.invalidateQueries({ queryKey: ['g', group.id] })
    }
    const save = useMutation({ mutationFn: saveExpense, onSuccess: done, onError: onFail })
    const del = useMutation({ mutationFn: deleteExpense, onSuccess: done, onError: onFail })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        if (amt.ok === false) return setError(amt.error)
        if (note.length > MAX_NOTE) return setError(`Note must be ${MAX_NOTE} characters or fewer`)
        if (!members.some((m) => m.id === paidBy)) return setError('Choose who paid')
        const dateError = validateDate(date)
        if (dateError) return setError(dateError)

        let shares: Record<string, number>
        if (mode === 'equal') {
            if (ids.length === 0) return setError('Choose at least one person to split with')
            shares = splitEven(amt.cents / 100, ids)
        } else {
            if (invalid.size > 0) return setError('Fix the highlighted amounts: digits with up to 2 decimals')
            if (remaining > 0) return setError(`${money(remaining)} is still unassigned`)
            if (remaining < 0) return setError(`The shares add up to ${money(-remaining)} more than the total`)
            shares = {}
            for (const p of parsed) if ((p.c ?? 0) > 0) shares[p.m.id] = fromCents(p.c as number)
            if (Object.keys(shares).length === 0) return setError('Give at least one person a share')
        }

        setError('')
        save.mutate({
            id: initial?.id,
            group_id: group.id,
            paid_by: paidBy,
            amount: amt.cents / 100,
            note: note.trim() || null,
            date,
            shares,
        })
    }

    const chip = (on: boolean) =>
        `rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-95 ${on ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
        }`
    const seg = (on: boolean) =>
        `flex-1 rounded-lg py-1.5 text-sm font-medium transition ${on ? 'bg-accent-600 text-white' : 'text-slate-500'}`

    return (
        <Sheet title={initial ? 'Edit expense' : 'Group expense'} subtitle={group.name} onClose={onClose} onSubmit={submit}>
            <div className="flex items-center rounded-xl bg-slate-100 px-4">
                <span className="font-display text-2xl text-slate-400">{currencySymbol(group.currency)}</span>
                <input
                    autoFocus
                    inputMode="decimal"
                    placeholder="0.00"
                    maxLength={14}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="font-display w-full bg-transparent py-3 pl-2 text-4xl font-semibold tabular-nums outline-none"
                />
            </div>

            <input
                placeholder="What was it for? (optional)"
                maxLength={MAX_NOTE}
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
                <p className="mb-1.5 text-xs font-medium text-slate-500">How to split</p>
                <div className="mb-3 flex gap-1 rounded-xl bg-slate-100 p-1">
                    <button type="button" className={seg(mode === 'equal')} onClick={toEqual}>Equally</button>
                    <button type="button" className={seg(mode === 'custom')} onClick={toCustom}>Custom amounts</button>
                </div>

                {mode === 'equal' ? (
                    <>
                        <div className="flex flex-wrap gap-2">
                            {members.map((m) => (
                                <button type="button" key={m.id} onClick={() => toggle(m.id)} className={chip(picked.has(m.id))}>
                                    {label(m)}
                                    {equalPreview[m.id] !== undefined && (
                                        <span className="ml-1.5 opacity-80">{formatCurrency(equalPreview[m.id], group.currency)}</span>
                                    )}
                                </button>
                            ))}
                        </div>
                        <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                            <span>Paying for someone else? Pick only the people it was for.</span>
                            <button type="button" onClick={() => setPicked(new Set(members.map((m) => m.id)))} className="shrink-0 font-medium text-accent-700">
                                Everyone
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <ul className="space-y-2">
                            {members.map((m) => (
                                <li key={m.id} className="flex items-center gap-2">
                                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{label(m)}</span>
                                    {amt.ok && remaining > 0 && (
                                        <button type="button" onClick={() => fillRest(m.id)} className="text-xs font-medium text-accent-700">
                                            Rest
                                        </button>
                                    )}
                                    <div
                                        className={`flex w-32 items-center rounded-xl bg-slate-100 px-3 ${invalid.has(m.id) ? 'ring-2 ring-rose-400' : ''
                                            }`}
                                    >
                                        <span className="text-sm text-slate-400">{currencySymbol(group.currency)}</span>
                                        <input
                                            inputMode="decimal"
                                            placeholder="0.00"
                                            maxLength={14}
                                            value={custom[m.id] ?? ''}
                                            onChange={(e) => setCustom((c) => ({ ...c, [m.id]: e.target.value }))}
                                            className="w-full bg-transparent py-2 pl-1.5 text-right text-sm tabular-nums outline-none"
                                        />
                                    </div>
                                </li>
                            ))}
                        </ul>

                        <div className="mt-3 flex items-center justify-between text-sm">
                            <button type="button" onClick={resetEqual} className="text-xs font-medium text-accent-700">
                                Reset to equal
                            </button>
                            {!amt.ok ? (
                                <span className="text-slate-400">Enter the total first</span>
                            ) : invalid.size > 0 ? (
                                <span className="text-rose-600">Check the highlighted amounts</span>
                            ) : remaining === 0 ? (
                                <span className="text-accent-700">All assigned ✓</span>
                            ) : remaining > 0 ? (
                                <span className="text-amber-600">{money(remaining)} left to assign</span>
                            ) : (
                                <span className="text-rose-600">Over by {money(-remaining)}</span>
                            )}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">Leave a box empty for anyone not involved.</p>
                    </>
                )}
            </div>

            <input
                type="date"
                min="2000-01-01"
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
                        onClick={() =>
                            confirm('Delete this expense? Payments already recorded stay as they are, and balances will adjust.') &&
                            del.mutate(initial.id)
                        }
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