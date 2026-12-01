import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteExpense, saveExpense } from '../api/groups'
import { currencySymbol, formatCurrency, todayStr } from '../lib/format'
import {
    allocate, fromCents, isEvenSplit, MAX_NOTE, parseShareCents, parseWeight, titleName, validateAmount,
    validateDate,
} from '../lib/split'
import { useToast } from '../lib/toast'
import type { GExpense, Group, Member } from '../types'
import Sheet from './Sheet'

type Mode = 'equal' | 'shares' | 'custom'
type Result = { ok: true; cents: Record<string, number> } | { ok: false; error: string }
type Props = { group: Group; members: Member[]; meId?: string; initial?: GExpense; onClose: () => void }

const MODES: { value: Mode; label: string }[] = [
    { value: 'equal', label: 'Equally' },
    { value: 'shares', label: 'By shares' },
    { value: 'custom', label: 'Exact amounts' },
]

export default function GroupExpenseForm({ group, members, meId, initial, onClose }: Props) {
    const qc = useQueryClient()
    const toast = useToast()
    const money = (cents: number) => formatCurrency(fromCents(cents), group.currency)
    const sym = currencySymbol(group.currency)
    const label = (m: Member) => (m.id === meId ? 'You' : titleName(m.name))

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
    const [wts, setWts] = useState<Record<string, string>>({})
    const [error, setError] = useState('')

    const amt = validateAmount(amount)
    const totalC = amt.ok === true ? amt.cents : 0
    const ids = members.filter((m) => picked.has(m.id)).map((m) => m.id)

    // Exact amounts
    const parsedCustom = members.map((m) => ({ m, c: parseShareCents(custom[m.id] ?? '') }))
    const badCustom = new Set(parsedCustom.filter((p) => p.c === null).map((p) => p.m.id))
    const assigned = parsedCustom.reduce((s, p) => s + (p.c ?? 0), 0)
    const remaining = totalC - assigned
    const blanks = members.filter((m) => (custom[m.id] ?? '').trim() === '')
    const assignedPct = totalC > 0 ? Math.min(100, (assigned / totalC) * 100) : 0

    // Shares
    const badWeight = new Set(members.filter((m) => parseWeight(wts[m.id] ?? '') === null).map((m) => m.id))

    const compute = (m: Mode): Result => {
        if (amt.ok === false) return { ok: false, error: amt.error }

        if (m === 'equal') {
            if (ids.length === 0) return { ok: false, error: 'Choose at least one person to split with' }
            return { ok: true, cents: allocate(amt.cents, Object.fromEntries(ids.map((i) => [i, 1]))) }
        }

        if (m === 'custom') {
            if (badCustom.size > 0) return { ok: false, error: 'Fix the highlighted amounts: digits with up to 2 decimals' }
            const diff = amt.cents - assigned
            if (diff > 0) return { ok: false, error: `${money(diff)} is still unassigned` }
            if (diff < 0) return { ok: false, error: `The amounts add up to ${money(-diff)} more than the total` }
            const cents: Record<string, number> = {}
            for (const p of parsedCustom) if ((p.c ?? 0) > 0) cents[p.m.id] = p.c as number
            if (Object.keys(cents).length === 0) return { ok: false, error: 'Give at least one person an amount' }
            return { ok: true, cents }
        }

        const weights: Record<string, number> = {}
        for (const mem of members) {
            const v = parseWeight(wts[mem.id] ?? '')
            if (v === null) return { ok: false, error: 'Fix the highlighted values' }
            if (v > 0) weights[mem.id] = v
        }
        if (Object.keys(weights).length === 0) return { ok: false, error: 'Give at least one person a share' }
        return { ok: true, cents: allocate(amt.cents, weights) }
    }

    const live = compute(mode)

    const switchMode = (next: Mode) => {
        if (next === mode) return
        setError('')
        if (next === 'custom') {
            const cur = compute(mode)
            if (cur.ok === true) {
                setCustom(
                    Object.fromEntries(
                        members.map((m) => [m.id, cur.cents[m.id] ? fromCents(cur.cents[m.id]).toFixed(2) : ''])
                    )
                )
            }
        }
        if (next === 'shares' && Object.keys(wts).length === 0) {
            setWts(Object.fromEntries(members.map((m) => [m.id, picked.has(m.id) ? '1' : ''])))
        }
        setMode(next)
    }

    const resetEqual = () => {
        const all = members.map((m) => m.id)
        if (mode === 'shares') {
            setWts(Object.fromEntries(all.map((i) => [i, '1'])))
        } else if (amt.ok === true) {
            const even = allocate(amt.cents, Object.fromEntries(all.map((i) => [i, 1])))
            setCustom(Object.fromEntries(all.map((i) => [i, fromCents(even[i] ?? 0).toFixed(2)])))
        }
    }

    const fillRest = (id: string) => {
        const next = (parseShareCents(custom[id] ?? '') ?? 0) + remaining
        if (next >= 0) setCustom((c) => ({ ...c, [id]: fromCents(next).toFixed(2) }))
    }

    const splitRestEvenly = () => {
        if (remaining <= 0 || blanks.length === 0) return
        const part = allocate(remaining, Object.fromEntries(blanks.map((m) => [m.id, 1])))
        setCustom((c) => ({
            ...c,
            ...Object.fromEntries(blanks.map((m) => [m.id, fromCents(part[m.id] ?? 0).toFixed(2)])),
        }))
    }

    // Tidy "12" or "12,5" into "12.00" or "12.50" when leaving a box
    const tidyBlur = (id: string) => {
        const text = (custom[id] ?? '').trim()
        const c = parseShareCents(text)
        if (text !== '' && c !== null) setCustom((p) => ({ ...p, [id]: fromCents(c).toFixed(2) }))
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

    const del = useMutation({
        mutationFn: async (e: GExpense) => {
            await deleteExpense(e.id)
            return e
        },
        onSuccess: (e) => {
            done()
            toast.show('Expense deleted', {
                action: {
                    label: 'Undo',
                    run: async () => {
                        await saveExpense({
                            group_id: group.id,
                            paid_by: e.paid_by,
                            amount: e.amount,
                            note: e.note,
                            date: e.date,
                            shares: Object.fromEntries(e.shares.map((s) => [s.member_id, s.share])),
                        })
                        qc.invalidateQueries({ queryKey: ['g', group.id] })
                    },
                },
            })
        },
        onError: onFail,
    })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        if (amt.ok === false) return setError(amt.error)
        if (note.trim().length > MAX_NOTE) return setError(`Note must be ${MAX_NOTE} characters or fewer`)
        if (!members.some((m) => m.id === paidBy)) return setError('Choose who paid')
        const dateError = validateDate(date)
        if (dateError) return setError(dateError)

        const r = compute(mode)
        if (r.ok === false) return setError(r.error)
        const shares = Object.fromEntries(
            Object.entries(r.cents)
                .filter(([, c]) => c > 0)
                .map(([id, c]) => [id, fromCents(c)])
        )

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
        `flex-1 rounded-lg py-1.5 text-xs font-medium transition sm:text-sm ${on ? 'bg-accent-600 text-white' : 'text-slate-500'
        }`
    const link = 'font-medium text-accent-700 disabled:cursor-not-allowed disabled:opacity-40'

    const over = remaining < 0
    const full = totalC > 0 && remaining === 0

    return (
        <Sheet title={initial ? 'Edit expense' : 'New group expense'} subtitle={group.name} onClose={onClose} onSubmit={submit}>
            <div className="flex items-center rounded-xl bg-slate-100 px-4 focus-within:ring-2 focus-within:ring-accent-600/40">
                <span className="font-display text-2xl text-slate-400">{sym}</span>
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
                className="field"
            />

            <div>
                <p className="field-label">Paid by</p>
                <div className="flex flex-wrap gap-2">
                    {members.map((m) => (
                        <button type="button" key={m.id} onClick={() => setPaidBy(m.id)} className={chip(paidBy === m.id)}>
                            {label(m)}
                        </button>
                    ))}
                </div>
            </div>

            <div>
                <p className="field-label">How to split</p>
                <div className="mb-3 flex gap-1 rounded-xl bg-slate-100 p-1">
                    {MODES.map((m) => (
                        <button type="button" key={m.value} className={seg(mode === m.value)} onClick={() => switchMode(m.value)}>
                            {m.label}
                        </button>
                    ))}
                </div>

                {mode === 'equal' && (
                    <>
                        <div className="flex flex-wrap gap-2">
                            {members.map((m) => (
                                <button type="button" key={m.id} onClick={() => toggle(m.id)} className={chip(picked.has(m.id))}>
                                    {label(m)}
                                    {live.ok === true && live.cents[m.id] !== undefined && (
                                        <span className="ml-1.5 opacity-80">{money(live.cents[m.id])}</span>
                                    )}
                                </button>
                            ))}
                        </div>
                        <div className="mt-2 flex items-center justify-between gap-3 text-xs text-slate-400">
                            <span>Paying for someone else? Pick only the people it was for.</span>
                            <button
                                type="button"
                                onClick={() => setPicked(new Set(members.map((m) => m.id)))}
                                className="shrink-0 font-medium text-accent-700"
                            >
                                Everyone
                            </button>
                        </div>
                    </>
                )}

                {mode === 'shares' && (
                    <>
                        <ul className="space-y-2">
                            {members.map((m) => (
                                <li key={m.id} className="flex items-center gap-3">
                                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{label(m)}</span>
                                    {live.ok === true && live.cents[m.id] !== undefined && (
                                        <span className="text-xs tabular-nums text-slate-400">{money(live.cents[m.id])}</span>
                                    )}
                                    <div
                                        className={`flex w-24 items-center rounded-xl bg-slate-100 px-3 ${badWeight.has(m.id) ? 'ring-2 ring-rose-400' : 'focus-within:ring-2 focus-within:ring-accent-600/40'
                                            }`}
                                    >
                                        <input
                                            inputMode="decimal"
                                            placeholder="0"
                                            maxLength={8}
                                            value={wts[m.id] ?? ''}
                                            onChange={(e) => setWts((p) => ({ ...p, [m.id]: e.target.value }))}
                                            className="w-full bg-transparent py-2 text-right text-sm tabular-nums outline-none"
                                        />
                                        <span className="pl-1 text-sm text-slate-400">×</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                        <div className="mt-3 flex items-center justify-between text-xs">
                            <button type="button" onClick={resetEqual} className={link}>
                                Reset to equal
                            </button>
                            {badWeight.size > 0 ? (
                                <span className="text-rose-600">Check the highlighted values</span>
                            ) : (
                                <span className="text-slate-400">
                                    {members.reduce((s, m) => s + (parseWeight(wts[m.id] ?? '') ?? 0), 0)} shares in total
                                </span>
                            )}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-400">
                            Two shares pays double one share. Leave a box empty for anyone not involved.
                        </p>
                    </>
                )}

                {mode === 'custom' && (
                    <div className="space-y-3">
                        <div>
                            <div className="flex items-baseline justify-between gap-3 text-sm">
                                <span className="text-slate-500">
                                    {money(assigned)} of {amt.ok === true ? money(totalC) : '–'} assigned
                                </span>
                                {amt.ok === false ? (
                                    <span className="text-xs text-slate-400">Enter the total first</span>
                                ) : badCustom.size > 0 ? (
                                    <span className="text-xs font-medium text-rose-600">Check the highlighted amounts</span>
                                ) : full ? (
                                    <span className="text-xs font-medium text-accent-700">Fully assigned ✓</span>
                                ) : over ? (
                                    <span className="text-xs font-medium text-rose-600">Over by {money(-remaining)}</span>
                                ) : (
                                    <span className="text-xs font-medium text-amber-600">{money(remaining)} left</span>
                                )}
                            </div>
                            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                                <div
                                    className={`h-full rounded-full transition-[width] duration-300 ${over ? 'bg-rose-500' : full ? 'bg-accent-600' : 'bg-amber-400'
                                        }`}
                                    style={{ width: `${assignedPct}%` }}
                                />
                            </div>
                        </div>

                        <ul className="space-y-2.5">
                            {members.map((m) => {
                                const own = parseShareCents(custom[m.id] ?? '') ?? 0
                                const canRest = amt.ok === true && remaining !== 0 && own + remaining >= 0
                                return (
                                    <li key={m.id} className="flex items-center gap-3">
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-100 text-xs font-semibold text-accent-700">
                                            {label(m).charAt(0).toUpperCase()}
                                        </span>
                                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{label(m)}</span>
                                        {canRest && (
                                            <button type="button" onClick={() => fillRest(m.id)} className="text-xs font-medium text-accent-700">
                                                Rest
                                            </button>
                                        )}
                                        <div
                                            className={`flex w-32 items-center rounded-xl bg-slate-100 px-3 ${badCustom.has(m.id)
                                                    ? 'ring-2 ring-rose-400'
                                                    : 'focus-within:ring-2 focus-within:ring-accent-600/40'
                                                }`}
                                        >
                                            <span className="text-sm text-slate-400">{sym}</span>
                                            <input
                                                inputMode="decimal"
                                                placeholder="0.00"
                                                maxLength={14}
                                                value={custom[m.id] ?? ''}
                                                onChange={(e) => setCustom((c) => ({ ...c, [m.id]: e.target.value }))}
                                                onBlur={() => tidyBlur(m.id)}
                                                className="w-full bg-transparent py-2 pl-1.5 text-right text-sm tabular-nums outline-none"
                                            />
                                        </div>
                                    </li>
                                )
                            })}
                        </ul>

                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                            <button
                                type="button"
                                onClick={splitRestEvenly}
                                disabled={remaining <= 0 || blanks.length === 0}
                                className={link}
                            >
                                Split the rest equally
                            </button>
                            <button type="button" onClick={() => setCustom({})} className={link}>
                                Clear all
                            </button>
                            <button type="button" onClick={resetEqual} disabled={amt.ok === false} className={link}>
                                Reset to equal
                            </button>
                        </div>
                        <p className="text-xs text-slate-400">Leave a box empty for anyone not involved.</p>
                    </div>
                )}
            </div>

            <input
                type="date"
                min="2000-01-01"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="field"
            />

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <div className="flex gap-2">
                {initial && (
                    <button type="button" disabled={del.isPending} onClick={() => del.mutate(initial)} className="btn btn-danger">
                        Delete
                    </button>
                )}
                <button type="submit" disabled={save.isPending} className="btn btn-primary flex-1">
                    {save.isPending ? 'Saving…' : 'Save'}
                </button>
            </div>
        </Sheet>
    )
}