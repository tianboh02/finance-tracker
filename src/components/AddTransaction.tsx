import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { subDays } from 'date-fns'
import { deleteTransaction, saveTransaction, suggestedUsuals } from '../api/transactions'
import { addPreset, listPresets } from '../api/presets'
import { formatMoney, todayStr, toDateStr } from '../lib/format'
import { CATEGORIES, categoryIcon, usualKey, type Transaction, type TransactionInput } from '../types'

type Props = { initial?: Transaction; defaultDate?: string; onClose: () => void }

type Chip = { id: string; label: string; amount: number | null; category: string; note: string | null; pinned: boolean }

export default function AddTransaction({ initial, defaultDate, onClose }: Props) {
    const qc = useQueryClient()
    const navigate = useNavigate()
    const amountRef = useRef<HTMLInputElement>(null)

    const [amount, setAmount] = useState(initial ? String(initial.amount) : '')
    const [category, setCategory] = useState(initial?.category ?? 'Food')
    const [note, setNote] = useState(initial?.note ?? '')
    const [date, setDate] = useState(initial?.date ?? defaultDate ?? todayStr())
    const [asPreset, setAsPreset] = useState(false)
    const [error, setError] = useState('')

    const presets = useQuery({ queryKey: ['presets'], queryFn: listPresets, enabled: !initial })
    const usuals = useQuery({ queryKey: ['usuals'], queryFn: suggestedUsuals, enabled: !initial })

    const pinned = new Set((presets.data ?? []).map((p) => usualKey(p.category, p.note, p.amount)))
    const chips: Chip[] = [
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
        for (const k of ['transactions', 'monthly', 'presets', 'usuals']) qc.invalidateQueries({ queryKey: [k] })
        onClose()
    }

    const save = useMutation({
        mutationFn: async ({ tx, asPreset }: { tx: TransactionInput; asPreset: boolean }) => {
            await saveTransaction(tx)
            if (asPreset) {
                await addPreset({ name: tx.note || tx.category, amount: tx.amount, category: tx.category, note: tx.note })
            }
        },
        onSuccess: done,
        onError: (e: Error) => setError(e.message),
    })
    const del = useMutation({ mutationFn: deleteTransaction, onSuccess: done, onError: (e: Error) => setError(e.message) })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        const n = parseFloat(amount)
        if (!(n > 0)) return setError('Enter an amount above 0')
        if (!date) return setError('Pick a date')
        save.mutate({
            tx: { id: initial?.id, amount: Math.round(n * 100) / 100, category, note: note.trim() || null, date },
            asPreset: asPreset && !initial,
        })
    }

    const yesterday = toDateStr(subDays(new Date(), 1))
    const chip = (active: boolean) =>
        `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
        }`

    return (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm anim-fade" onClick={onClose}>
            <form
                onSubmit={submit}
                onClick={(e) => e.stopPropagation()}
                className="mx-auto max-h-[92vh] w-full max-w-md space-y-4 overflow-y-auto rounded-t-[2rem] bg-card p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl anim-sheet"
            >
                <div className="mx-auto h-1.5 w-10 rounded-full bg-slate-200" />
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold">{initial ? 'Edit transaction' : 'New expense'}</h2>
                    <button type="button" onClick={onClose} className="text-slate-400">✕</button>
                </div>

                {!initial && (
                    <div>
                        <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-400">
                            <span>Quick add</span>
                            <button
                                type="button"
                                onClick={() => { onClose(); navigate('/presets') }}
                                className="text-indigo-600"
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
                                        className={`shrink-0 rounded-2xl px-3 py-2 text-left text-sm active:scale-95 ${c.pinned
                                            ? 'bg-indigo-50 text-indigo-900'
                                            : 'border border-dashed border-slate-300 text-slate-600'
                                            }`}
                                    >
                                        {c.pinned ? '★ ' : ''}{categoryIcon(c.category)} {c.label}
                                        <span className="ml-1.5 font-semibold">{c.amount !== null ? formatMoney(c.amount) : ''}</span>
                                    </button>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400">Presets and your frequent items will show up here.</p>
                        )}
                    </div>
                )}

                <div className="flex items-center rounded-2xl bg-slate-100 px-4">
                    <span className="text-3xl font-semibold text-slate-400">$</span>
                    <input
                        ref={amountRef}
                        autoFocus
                        inputMode="decimal"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full bg-transparent py-3 pl-2 text-4xl font-bold tabular-nums outline-none"
                    />
                </div>

                <div className="grid grid-cols-4 gap-2">
                    {CATEGORIES.map((c) => (
                        <button
                            type="button"
                            key={c.name}
                            onClick={() => setCategory(c.name)}
                            className={`flex flex-col items-center gap-1 rounded-2xl py-2.5 text-[11px] font-medium transition active:scale-95 ${category === c.name ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/30' : 'bg-slate-100 text-slate-600'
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
                    className="w-full rounded-2xl bg-slate-100 px-4 py-3 outline-none"
                />

                <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setDate(todayStr())} className={chip(date === todayStr())}>Today</button>
                    <button type="button" onClick={() => setDate(yesterday)} className={chip(date === yesterday)}>Yesterday</button>
                    <input
                        type="date"
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="min-w-0 flex-1 rounded-2xl bg-slate-100 px-3 py-1.5 text-sm outline-none"
                    />
                </div>

                {!initial && (
                    <label className="flex items-center gap-2 text-sm text-slate-500">
                        <input
                            type="checkbox"
                            checked={asPreset}
                            onChange={(e) => setAsPreset(e.target.checked)}
                            className="h-4 w-4 accent-indigo-600"
                        />
                        ☆ Also save as a preset
                    </label>
                )}

                {error && <p className="text-sm text-rose-600">{error}</p>}

                <div className="flex gap-2">
                    {initial && (
                        <button
                            type="button"
                            disabled={del.isPending}
                            onClick={() => confirm('Delete this transaction?') && del.mutate(initial.id)}
                            className="rounded-2xl border border-rose-200 px-4 py-3.5 font-semibold text-rose-600"
                        >
                            Delete
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={save.isPending}
                        className="flex-1 rounded-2xl bg-gradient-to-r from-indigo-600 to-fuchsia-600 py-3.5 font-semibold text-white shadow-lg shadow-indigo-500/30 active:scale-[0.98] disabled:opacity-50"
                    >
                        {save.isPending ? 'Saving…' : 'Save'}
                    </button>
                </div>
            </form>
        </div>
    )
}