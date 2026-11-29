import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { subDays } from 'date-fns'
import { deleteTransaction, saveTransaction, suggestedUsuals } from '../api/transactions'
import { addPreset, listPresets } from '../api/presets'
import { deleteTripExpense, getTrip, saveTripExpense } from '../api/trips'
import { currencySymbol, formatCurrency, formatMoney, HOME_CURRENCY, todayStr, toDateStr } from '../lib/format'
import { CATEGORIES, categoryIcon, usualKey, type Transaction, type TransactionInput } from '../types'
import Sheet from './Sheet'

type Props = { initial?: Transaction; defaultDate?: string; tripId?: string; onClose: () => void }
type Chip = { id: string; label: string; amount: number | null; category: string; note: string | null; pinned: boolean }

export default function AddTransaction({ initial, defaultDate, tripId, onClose }: Props) {
    const qc = useQueryClient()
    const navigate = useNavigate()
    const amountRef = useRef<HTMLInputElement>(null)
    const personal = !tripId

    const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
    const [category, setCategory] = useState(initial?.category ?? 'Food')
    const [note, setNote] = useState(initial?.note ?? '')
    const [date, setDate] = useState(initial?.date ?? defaultDate ?? todayStr())
    const [asPreset, setAsPreset] = useState(false)
    const [isPrivate, setIsPrivate] = useState(initial?.is_private ?? false)
    const [error, setError] = useState('')

    const trip = useQuery({ queryKey: ['trip', tripId], queryFn: () => getTrip(tripId!), enabled: !!tripId })
    const presets = useQuery({
        queryKey: ['presets', HOME_CURRENCY],
        queryFn: listPresets,
        enabled: !initial && personal,
    })
    const usuals = useQuery({
        queryKey: ['usuals', HOME_CURRENCY],
        queryFn: suggestedUsuals,
        enabled: !initial && personal,
    })

    const code = personal ? (initial?.currency ?? HOME_CURRENCY) : (trip.data?.currency ?? '')
    const n = parseFloat(amount)
    const homeEquivalent =
        trip.data?.rate && n > 0 ? formatCurrency(n / trip.data.rate, trip.data.home_currency) : null

    const pinned = new Set((presets.data ?? []).map((p) => usualKey(p.category, p.note, p.amount)))
    const chips: Chip[] = personal
        ? [
            ...(presets.data ?? []).map((p) => ({
                id: p.id, label: p.name, amount: p.amount, category: p.category, note: p.note, pinned: true,
            })),
            ...(usuals.data ?? [])
                .filter((u) => !pinned.has(u.key))
                .slice(0, 5)
                .map((u) => ({
                    id: u.key, label: u.name, amount: u.amount as number | null, category: u.category, note: u.note, pinned: false,
                })),
        ]
        : []

    const apply = (c: Chip) => {
        setCategory(c.category)
        setNote(c.note ?? '')
        if (c.amount !== null) setAmount(String(c.amount))
        else {
            setAmount('')
            amountRef.current?.focus()
        }
    }

    const done = () => {
        for (const k of ['transactions', 'monthly', 'presets', 'usuals', 'trip-expenses', 'trip-totals']) {
            qc.invalidateQueries({ queryKey: [k] })
        }
        onClose()
    }

    const save = useMutation({
        mutationFn: async ({ fields, asPreset }: { fields: TransactionInput; asPreset: boolean }) => {
            if (tripId) return saveTripExpense({ ...fields, trip_id: tripId })
            await saveTransaction(fields)
            if (asPreset) {
                await addPreset({
                    name: fields.note || fields.category,
                    amount: fields.amount,
                    category: fields.category,
                    note: fields.note,
                    currency: fields.currency,
                })
            }
        },
        onSuccess: done,
        onError: (e: Error) => setError(e.message),
    })
    const del = useMutation({
        mutationFn: (id: string) => (tripId ? deleteTripExpense(id) : deleteTransaction(id)),
        onSuccess: done,
        onError: (e: Error) => setError(e.message),
    })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!(n > 0)) return setError('Enter an amount above 0')
        if (!date) return setError('Pick a date')
        save.mutate({
            fields: {
                id: initial?.id,
                amount: Math.round(n * 100) / 100,
                category,
                note: note.trim() || null,
                date,
                ...(personal ? { currency: initial?.currency ?? HOME_CURRENCY, is_private: isPrivate } : {}),
            },
            asPreset: asPreset && !initial && personal,
        })
    }

    const yesterday = toDateStr(subDays(new Date(), 1))
    const chip = (active: boolean) =>
        `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${active ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
        }`

    const title = initial ? 'Edit expense' : personal ? 'New expense' : 'New trip expense'
    const subtitle = trip.data ? `${trip.data.flag} ${trip.data.name} · ${trip.data.currency}` : undefined

    return (
        <Sheet title={title} subtitle={subtitle} onClose={onClose} onSubmit={submit}>
            {!initial && personal && (
                <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-400">
                        <span>Quick add</span>
                        <button
                            type="button"
                            onClick={() => {
                                onClose()
                                navigate('/presets')
                            }}
                            className="text-accent-700"
                        >
                            Manage presets
                        </button>
                    </div>
                    {chips.length > 0 ? (
                        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
                            {chips.map((c) => (
                                <button
                                    type="button"
                                    key={c.id}
                                    onClick={() => apply(c)}
                                    className={`shrink-0 rounded-xl px-3 py-2 text-left text-sm active:scale-95 ${c.pinned ? 'bg-accent-50 text-accent-900' : 'border border-dashed border-slate-300 text-slate-600'
                                        }`}
                                >
                                    {c.pinned ? '★ ' : ''}
                                    {categoryIcon(c.category)} {c.label}
                                    <span className="ml-1.5 font-semibold">{c.amount !== null ? formatMoney(c.amount) : ''}</span>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-slate-400">Presets and your frequent items will show up here.</p>
                    )}
                </div>
            )}

            <div>
                <div className="flex items-center rounded-xl bg-slate-100 px-4">
                    <span className="font-display text-2xl text-slate-400">{currencySymbol(code)}</span>
                    <input
                        ref={amountRef}
                        autoFocus
                        inputMode="decimal"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="font-display w-full bg-transparent py-3 pl-2 text-4xl font-semibold tabular-nums outline-none"
                    />
                </div>
                {homeEquivalent && <p className="mt-1.5 px-1 text-xs text-slate-400">≈ {homeEquivalent}</p>}
            </div>

            <div className="grid grid-cols-4 gap-2">
                {CATEGORIES.map((c) => (
                    <button
                        type="button"
                        key={c.name}
                        onClick={() => setCategory(c.name)}
                        className={`flex flex-col items-center gap-1 rounded-xl py-2.5 text-[11px] font-medium transition active:scale-95 ${category === c.name ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                    >
                        <span className="text-xl">{c.icon}</span>
                        {c.name}
                    </button>
                ))}
            </div>

            <input
                placeholder="Note (optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl bg-slate-100 px-4 py-3 outline-none"
            />

            <div className="flex items-center gap-2">
                <button type="button" onClick={() => setDate(todayStr())} className={chip(date === todayStr())}>Today</button>
                <button type="button" onClick={() => setDate(yesterday)} className={chip(date === yesterday)}>Yesterday</button>
                <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="min-w-0 flex-1 rounded-xl bg-slate-100 px-3 py-1.5 text-sm outline-none"
                />
            </div>

            {personal && (
                <div className="space-y-2">
                    {!initial && (
                        <label className="flex items-center gap-2 text-sm text-slate-500">
                            <input
                                type="checkbox"
                                checked={asPreset}
                                onChange={(e) => setAsPreset(e.target.checked)}
                                className="h-4 w-4 accent-[var(--color-accent-600)]"
                            />
                            Also save as a preset
                        </label>
                    )}
                    <label className="flex items-start gap-2 text-sm text-slate-500">
                        <input
                            type="checkbox"
                            checked={isPrivate}
                            onChange={(e) => setIsPrivate(e.target.checked)}
                            className="mt-0.5 h-4 w-4 accent-[var(--color-accent-600)]"
                        />
                        <span>
                            Private
                            <span className="block text-xs text-slate-400">
                                Hidden from friends who can see your spending, including their totals.
                            </span>
                        </span>
                    </label>
                </div>
            )}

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
            {tripId && trip.data && (
                <p className="text-center text-xs text-slate-400">
                    Trip amounts count toward this trip, not your monthly budget.
                </p>
            )}
        </Sheet>
    )
}