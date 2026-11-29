import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addPreset, deletePreset, listPresets } from '../api/presets'
import { suggestedUsuals } from '../api/transactions'
import { formatMoney, HOME_CURRENCY } from '../lib/format'
import { CATEGORIES, categoryIcon, usualKey } from '../types'

export default function Presets() {
    const navigate = useNavigate()
    const qc = useQueryClient()
    const presets = useQuery({ queryKey: ['presets', HOME_CURRENCY], queryFn: listPresets })
    const usuals = useQuery({ queryKey: ['usuals', HOME_CURRENCY], queryFn: suggestedUsuals })

    const refresh = () => qc.invalidateQueries({ queryKey: ['presets'] })
    const add = useMutation({ mutationFn: addPreset, onSuccess: refresh })
    const remove = useMutation({ mutationFn: deletePreset, onSuccess: refresh })

    const [name, setName] = useState('')
    const [amount, setAmount] = useState('')
    const [category, setCategory] = useState('Food')
    const [error, setError] = useState('')

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim()) return setError('Give it a name')
        const n = amount.trim() === '' ? null : parseFloat(amount)
        if (n !== null && !(n > 0)) return setError('Amount must be above 0, or leave it blank')
        setError('')
        add.mutate(
            { name: name.trim(), amount: n === null ? null : Math.round(n * 100) / 100, category, note: name.trim() },
            { onSuccess: () => { setName(''); setAmount('') } }
        )
    }

    const pinned = new Set((presets.data ?? []).map((p) => usualKey(p.category, p.note, p.amount)))
    const suggestions = (usuals.data ?? []).filter((u) => !pinned.has(u.key))

    return (
        <div className="space-y-5 p-4 mx-auto max-w-xl">
            <header className="flex items-center gap-3">
                <button onClick={() => navigate(-1)} className="flex h-10 w-10 items-center justify-center rounded-full bg-card shadow-sm">‹</button>
                <h1 className="text-xl font-bold">Presets</h1>
            </header>

            <section className="space-y-2">
                <h2 className="text-sm font-semibold text-slate-500">Your presets</h2>
                {presets.data?.length === 0 && <p className="text-sm text-slate-400">None yet. Add one below.</p>}
                <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-card shadow-sm">
                    {presets.data?.map((p) => (
                        <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                            <span className="text-xl">{categoryIcon(p.category)}</span>
                            <span className="flex-1 font-medium">{p.name}</span>
                            <span className="text-sm tabular-nums text-slate-500">
                                {p.amount !== null ? formatMoney(p.amount) : 'any amount'}
                            </span>
                            <button
                                onClick={() => confirm(`Delete "${p.name}"?`) && remove.mutate(p.id)}
                                className="px-1 text-slate-400"
                                aria-label="Delete preset"
                            >
                                ✕
                            </button>
                        </li>
                    ))}
                </ul>
            </section>

            <form onSubmit={submit} className="space-y-3 rounded-2xl bg-card p-4 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-500">New preset</h2>
                <input
                    placeholder="Name, e.g. Kopi, Lunch, MRT"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-2xl bg-slate-100 px-4 py-3 outline-none"
                />
                <input
                    inputMode="decimal"
                    placeholder="Amount (leave blank if it varies)"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full rounded-2xl bg-slate-100 px-4 py-3 outline-none"
                />
                <div className="grid grid-cols-4 gap-2">
                    {CATEGORIES.map((c) => (
                        <button
                            type="button"
                            key={c.name}
                            onClick={() => setCategory(c.name)}
                            className={`flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-medium ${category === c.name ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
                                }`}
                        >
                            <span className="text-lg">{c.icon}</span>
                            {c.name}
                        </button>
                    ))}
                </div>
                {(error || add.error) && <p className="text-sm text-rose-600">{error || (add.error as Error).message}</p>}
                <button
                    type="submit"
                    disabled={add.isPending}
                    className="w-full rounded-2xl bg-accent-600 py-3 font-semibold text-white disabled:opacity-50"
                >
                    Add preset
                </button>
            </form>

            {suggestions.length > 0 && (
                <section className="space-y-2">
                    <h2 className="text-sm font-semibold text-slate-500">Suggested from your history</h2>
                    <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-card shadow-sm">
                        {suggestions.map((u) => (
                            <li key={u.key} className="flex items-center gap-3 px-4 py-3">
                                <span className="text-xl">{categoryIcon(u.category)}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium">{u.name}</span>
                                    <span className="text-xs text-slate-400">{u.count}× in the last 90 days</span>
                                </span>
                                <span className="text-sm tabular-nums text-slate-500">{formatMoney(u.amount)}</span>
                                <button
                                    onClick={() => add.mutate({ name: u.name, amount: u.amount, category: u.category, note: u.note })}
                                    className="rounded-full bg-accent-50 px-3 py-1 text-xs font-semibold text-accent-700"
                                >
                                    + Pin
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    )
}