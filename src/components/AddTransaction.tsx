import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { subDays } from 'date-fns'
import { deleteTransaction, saveTransaction, suggestedUsuals } from '../api/transactions'
import { addPreset, listPresets } from '../api/presets'
import { createRecurring, runRecurring, type Frequency } from '../api/recurring'
import { deleteTripExpense, getTrip, saveTripExpense } from '../api/trips'
import { currencySymbol, formatCurrency, formatMoney, HOME_CURRENCY, todayStr, toDateStr } from '../lib/format'
import { useToast } from '../lib/toast'
import { MAX_NOTE, validateAmount, validateDate } from '../lib/validate'
import { CATEGORIES, categoryIcon, usualKey, type Transaction, type TransactionInput } from '../types'
import Sheet from './Sheet'

type Props = { initial?: Transaction; defaultDate?: string; tripId?: string; onClose: () => void }
type Chip = { id: string; label: string; amount: number | null; category: string; note: string | null; pinned: boolean }
type Repeat = 'none' | Frequency

const REPEATS: { value: Repeat; label: string }[] = [
    { value: 'none', label: 'One-off' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'yearly', label: 'Yearly' },
]

const REFRESH_KEYS = [
    'transactions', 'monthly', 'presets', 'usuals', 'recurring', 'trip-expenses', 'trip-totals',
]

const LAST_KEY = 'lastCategory'
const lastCategory = () => {
    try {
        const v = localStorage.getItem(LAST_KEY)
        return CATEGORIES.some((c) => c.name === v) ? (v as string) : 'Food'
    } catch {
        return 'Food'
    }
}
const rememberCategory = (c: string) => {
    try {
        localStorage.setItem(LAST_KEY, c)
    } catch {
        // storage unavailable: the default just won't be remembered
    }
}

export default function AddTransaction({ initial, defaultDate, tripId, onClose }: Props) {
    const qc = useQueryClient()
    const navigate = useNavigate()
    const toast = useToast()
    const amountRef = useRef<HTMLInputElement>(null)
    const personal = !tripId

    const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
    const [category, setCategory] = useState(initial?.category ?? lastCategory())
    const [note, setNote] = useState(initial?.note ?? '')
    const [date, setDate] = useState(initial?.date ?? defaultDate ?? todayStr())
    const [repeat, setRepeat] = useState<Repeat>('none')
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
    const parsed = validateAmount(amount)
    const n = parsed.ok ? parsed.cents / 100 : 0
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

    const refreshAll = () => {
        for (const k of REFRESH_KEYS) qc.invalidateQueries({ queryKey: [k] })
    }

    const done = () => {
        refreshAll()
        onClose()
    }

    const save = useMutation({
        mutationFn: async ({
            fields, asPreset, repeat,
        }: { fields: TransactionInput; asPreset: boolean; repeat: Repeat }) => {
            if (tripId) return saveTripExpense({ ...fields, trip_id: tripId })
            if (repeat !== 'none') {
                // The rule adds this expense (and later ones) itself
                await createRecurring({
                    amount: fields.amount,
                    category: fields.category,
                    note: fields.note,
                    is_private: fields.is_private ?? false,
                    frequency: repeat,
                    start_date: fields.date,
                    end_date: null,
                })
                await runRecurring()
            } else {
                await saveTransaction(fields)
            }
            if (asPreset) {
                await addPreset({
                    name: (fields.note || fields.category).slice(0, 40),
                    amount: fields.amount,
                    category: fields.category,
                    note: fields.note,
                    currency: fields.currency,
                })
            }
        },
        onSuccess: (_d, vars) => {
            if (!initial) rememberCategory(category)
            if (vars.repeat !== 'none') toast.show(`Repeats ${vars.repeat}. Manage it under Recurring.`)
            done()
        },
        onError: (e: Error) => setError(e.message),
    })

    const restore = async (t: Transaction) => {
        if (tripId) {
            await saveTripExpense({ amount: t.amount, category: t.category, note: t.note, date: t.date, trip_id: tripId })
        } else {
            await saveTransaction({
                amount: t.amount,
                category: t.category,
                note: t.note,
                date: t.date,
                currency: t.currency ?? HOME_CURRENCY,
                is_private: t.is_private ?? false,
            })
        }
    }

    const del = useMutation({
        mutationFn: async (t: Transaction) => {
            await (tripId ? deleteTripExpense(t.id) : deleteTransaction(t.id))
            return t
        },
        onSuccess: (t) => {
            done()
            toast.show('Expense deleted', {
                action: {
                    label: 'Undo',
                    run: async () => {
                        await restore(t)
                        refreshAll()
                    },
                },
            })
        },
        onError: (e: Error) => setError(e.message),
    })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        const a = validateAmount(amount)
        if (a.ok === false) return setError(a.error)
        if (note.trim().length > MAX_NOTE) return setError(`Note must be ${MAX_NOTE} characters or fewer`)
        const dateError = validateDate(date)
        if (dateError) return setError(dateError)
        if (repeat !== 'none' && date < toDateStr(subDays(new Date(), 366))) {
            return setError('A repeating expense can start at most a year back')
        }
        setError('')
        save.mutate({
            fields: {
                id: initial?.id,
                amount: a.cents / 100,
                category,
                note: note.trim() || null,
                date,
                ...(personal ? { currency: initial?.currency ?? HOME_CURRENCY, is_private: isPrivate } : {}),
            },
            asPreset: asPreset && !initial && personal,
            repeat: initial || !personal ? 'none' : repeat,
        })
    }

    const yesterday = toDateStr(subDays(new Date(), 1))
    const chip = (active: boolean) =>
        `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-95 ${active ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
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
                <div className="flex items-center rounded-xl bg-slate-100 px-4 focus-within:ring-2 focus-within:ring-accent-600/40">
                    <span className="font-display text-2xl text-slate-400">{currencySymbol(code)}</span>
                    <input
                        ref={amountRef}
                        autoFocus
                        inputMode="decimal"
                        placeholder="0.00"
                        maxLength={14}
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
                maxLength={MAX_NOTE}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="field"
            />

            <div className="flex items-center gap-2">
                <button type="button" onClick={() => setDate(todayStr())} className={chip(date === todayStr())}>Today</button>
                <button type="button" onClick={() => setDate(yesterday)} className={chip(date === yesterday)}>Yesterday</button>
                <input
                    type="date"
                    min="2000-01-01"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="min-w-0 flex-1 rounded-xl bg-slate-100 px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-accent-600/40"
                />
            </div>

            {personal && !initial && (
                <div>
                    <p className="field-label">Repeat</p>
                    <div className="flex flex-wrap gap-2">
                        {REPEATS.map((r) => (
                            <button type="button" key={r.value} onClick={() => setRepeat(r.value)} className={chip(repeat === r.value)}>
                                {r.label}
                            </button>
                        ))}
                    </div>
                    {repeat !== 'none' && (
                        <p className="mt-1.5 text-xs text-slate-400">
                            Added {repeat} from {date}. Manage it under Recurring.
                        </p>
                    )}
                </div>
            )}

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
                    <button type="button" disabled={del.isPending} onClick={() => del.mutate(initial)} className="btn btn-danger">
                        Delete
                    </button>
                )}
                <button type="submit" disabled={save.isPending} className="btn btn-primary flex-1">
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