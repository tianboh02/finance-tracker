import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { format, parseISO, subDays } from 'date-fns'
import {
    createRecurring, deleteRecurring, FREQUENCY_LABEL, nextDue, runRecurring, updateRecurring,
    type Frequency, type Recurring,
} from '../api/recurring'
import { currencySymbol, HOME_CURRENCY, todayStr, toDateStr } from '../lib/format'
import { useToast } from '../lib/toast'
import { MAX_NOTE, validateAmount, validateDate } from '../lib/validate'
import { CATEGORIES } from '../types'
import Sheet from './Sheet'

const FREQUENCIES = Object.keys(FREQUENCY_LABEL) as Frequency[]
const KEYS = ['recurring', 'transactions', 'monthly', 'usuals']

export default function RecurringForm({ initial, onClose }: { initial?: Recurring; onClose: () => void }) {
    const qc = useQueryClient()
    const toast = useToast()

    const [amount, setAmount] = useState(initial ? initial.amount.toFixed(2) : '')
    const [note, setNote] = useState(initial?.note ?? '')
    const [category, setCategory] = useState(initial?.category ?? 'Bills')
    const [frequency, setFrequency] = useState<Frequency>(initial?.frequency ?? 'monthly')
    const [start, setStart] = useState(initial?.start_date ?? todayStr())
    const [end, setEnd] = useState(initial?.end_date ?? '')
    const [isPrivate, setIsPrivate] = useState(initial?.is_private ?? false)
    const [error, setError] = useState('')

    const code = initial?.currency ?? HOME_CURRENCY
    const refresh = () => {
        for (const k of KEYS) qc.invalidateQueries({ queryKey: [k] })
    }

    const startOk = validateDate(start, 1830) === null
    const next = startOk ? nextDue({ frequency, start_date: start, end_date: end || null }) : null

    const save = useMutation({
        mutationFn: async (input: Parameters<typeof createRecurring>[0]) => {
            if (initial) await updateRecurring(initial.id, input)
            else await createRecurring(input)
            await runRecurring()
        },
        onSuccess: () => {
            refresh()
            toast.show(initial ? 'Recurring expense updated' : 'Recurring expense added')
            onClose()
        },
        onError: (e: Error) => setError(e.message),
    })

    const del = useMutation({
        mutationFn: async (r: Recurring) => {
            await deleteRecurring(r.id)
            return r
        },
        onSuccess: (r) => {
            refresh()
            onClose()
            toast.show('Recurring expense deleted', {
                action: {
                    label: 'Undo',
                    run: async () => {
                        await createRecurring(
                            {
                                amount: r.amount,
                                category: r.category,
                                note: r.note,
                                is_private: r.is_private,
                                frequency: r.frequency,
                                start_date: r.start_date,
                                end_date: r.end_date,
                            },
                            { currency: r.currency, active: r.active, last_generated: r.last_generated }
                        )
                        refresh()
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
        const startError = validateDate(start, 1830)
        if (startError) return setError(`Start date: ${startError}`)
        if (!initial && start < toDateStr(subDays(new Date(), 366))) {
            return setError('The start date can be at most a year back')
        }
        if (end) {
            const endError = validateDate(end, 1830)
            if (endError) return setError(`End date: ${endError}`)
            if (end < start) return setError('The end date is before the start date')
        }
        setError('')
        save.mutate({
            amount: a.cents / 100,
            category,
            note: note.trim() || null,
            is_private: isPrivate,
            frequency,
            start_date: start,
            end_date: end || null,
        })
    }

    const chip = (on: boolean) =>
        `rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-95 ${on ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
        }`

    return (
        <Sheet title={initial ? 'Edit recurring expense' : 'New recurring expense'} onClose={onClose} onSubmit={submit}>
            <div className="flex items-center rounded-xl bg-slate-100 px-4 focus-within:ring-2 focus-within:ring-accent-600/40">
                <span className="font-display text-2xl text-slate-400">{currencySymbol(code)}</span>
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
                placeholder="What is it? e.g. Rent, Netflix, Phone plan"
                maxLength={MAX_NOTE}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="field"
            />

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

            <div>
                <p className="field-label">Repeats</p>
                <div className="flex gap-2">
                    {FREQUENCIES.map((f) => (
                        <button type="button" key={f} onClick={() => setFrequency(f)} className={chip(frequency === f)}>
                            {FREQUENCY_LABEL[f]}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="field-label">{initial ? 'Started' : 'Starts'}</label>
                    <input
                        type="date"
                        min="2000-01-01"
                        value={start}
                        disabled={!!initial}
                        onChange={(e) => setStart(e.target.value)}
                        className="field disabled:opacity-60"
                    />
                </div>
                <div>
                    <label className="field-label">Ends (optional)</label>
                    <input type="date" min={start} value={end} onChange={(e) => setEnd(e.target.value)} className="field" />
                </div>
            </div>

            {!initial && start < todayStr() && (
                <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-500">
                    This starts in the past, so the missed expenses are added straight away.
                </p>
            )}
            {next && (
                <p className="text-xs text-slate-400">Next expense: {format(parseISO(toDateStr(next)), 'EEE d MMM yyyy')}</p>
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
                    <span className="block text-xs text-slate-400">Hidden from friends who can see your spending.</span>
                </span>
            </label>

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
            {initial && (
                <p className="text-center text-xs text-slate-400">
                    Changes apply to future expenses. Ones already added stay as they are.
                </p>
            )}
        </Sheet>
    )
}