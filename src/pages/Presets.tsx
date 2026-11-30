import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { addPreset, deletePreset, listPresets } from '../api/presets'
import { suggestedUsuals } from '../api/transactions'
import { formatMoney, HOME_CURRENCY } from '../lib/format'
import { stagger } from '../lib/stagger'
import { MAX_NAME, validateOptionalAmount, validateText } from '../lib/validate'
import { CATEGORIES, categoryIcon, usualKey } from '../types'
import Icon from '../components/Icon'

const MAX_PRESETS = 50

export default function Presets() {
    const navigate = useNavigate()
    const qc = useQueryClient()
    const nameRef = useRef<HTMLInputElement>(null)
    const presets = useQuery({ queryKey: ['presets', HOME_CURRENCY], queryFn: listPresets })
    const usuals = useQuery({ queryKey: ['usuals', HOME_CURRENCY], queryFn: suggestedUsuals })

    const refresh = () => qc.invalidateQueries({ queryKey: ['presets'] })
    const add = useMutation({ mutationFn: addPreset, onSuccess: refresh })
    const remove = useMutation({ mutationFn: deletePreset, onSuccess: refresh })

    const [name, setName] = useState('')
    const [amount, setAmount] = useState('')
    const [category, setCategory] = useState('Food')
    const [error, setError] = useState('')

    const list = presets.data ?? []
    const taken = (n: string) => list.some((p) => p.name.trim().toLowerCase() === n.trim().toLowerCase())

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        if (list.length >= MAX_PRESETS) return setError(`You can have at most ${MAX_PRESETS} presets`)
        const nameError = validateText(name, MAX_NAME, 'Name')
        if (nameError) return setError(nameError)
        if (taken(name)) return setError('You already have a preset with that name')
        const a = validateOptionalAmount(amount)
        if (a.ok === false) return setError(a.error)
        setError('')
        add.mutate(
            { name: name.trim(), amount: a.value, category, note: name.trim() },
            {
                onSuccess: () => {
                    setName('')
                    setAmount('')
                    nameRef.current?.focus()
                },
            }
        )
    }

    const pinned = new Set(list.map((p) => usualKey(p.category, p.note, p.amount)))
    const suggestions = (usuals.data ?? []).filter((u) => !pinned.has(u.key) && !taken(u.name.slice(0, MAX_NAME)))

    return (
        <div className="mx-auto max-w-xl space-y-5 p-4">
            <header className="rise flex items-center gap-3" style={stagger(0)}>
                <button
                    onClick={() => navigate(-1)}
                    aria-label="Back"
                    className="bg-card flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100"
                >
                    <Icon name="back" />
                </button>
                <h2 className="font-display text-2xl font-semibold">Presets</h2>
            </header>

            <section className="rise space-y-2" style={stagger(1)}>
                <h3 className="text-sm font-semibold text-slate-500">Your presets</h3>
                {presets.data?.length === 0 && <p className="text-sm text-slate-400">None yet. Add one below.</p>}
                <ul className="bg-card divide-y divide-slate-100 overflow-hidden rounded-2xl">
                    {list.map((p) => (
                        <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                            <span className="text-xl">{categoryIcon(p.category)}</span>
                            <span className="flex-1 truncate font-medium">{p.name}</span>
                            <span className="text-sm tabular-nums text-slate-500">
                                {p.amount !== null ? formatMoney(p.amount) : 'any amount'}
                            </span>
                            <button
                                onClick={() => confirm(`Delete "${p.name}"?`) && remove.mutate(p.id)}
                                className="text-slate-400 transition hover:text-slate-600"
                                aria-label={`Delete ${p.name}`}
                            >
                                <Icon name="close" className="h-4 w-4" />
                            </button>
                        </li>
                    ))}
                </ul>
            </section>

            <form onSubmit={submit} className="bg-card rise space-y-3 rounded-2xl p-4" style={stagger(2)}>
                <h3 className="text-sm font-semibold text-slate-500">New preset</h3>
                <input
                    ref={nameRef}
                    placeholder="Name, e.g. Kopi, Lunch, MRT"
                    maxLength={MAX_NAME}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="field"
                />
                <input
                    inputMode="decimal"
                    placeholder="Amount (leave blank if it varies)"
                    maxLength={14}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="field"
                />
                <div className="grid grid-cols-4 gap-2">
                    {CATEGORIES.map((c) => (
                        <button
                            type="button"
                            key={c.name}
                            onClick={() => setCategory(c.name)}
                            className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[11px] font-medium transition active:scale-95 ${category === c.name ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
                                }`}
                        >
                            <span className="text-lg">{c.icon}</span>
                            {c.name}
                        </button>
                    ))}
                </div>
                {(error || add.error) && <p className="text-sm text-rose-600">{error || (add.error as Error).message}</p>}
                <button type="submit" disabled={add.isPending} className="btn btn-primary w-full">
                    {add.isPending ? 'Adding…' : 'Add preset'}
                </button>
            </form>

            {suggestions.length > 0 && (
                <section className="rise space-y-2" style={stagger(3)}>
                    <h3 className="text-sm font-semibold text-slate-500">Suggested from your history</h3>
                    <ul className="bg-card divide-y divide-slate-100 overflow-hidden rounded-2xl">
                        {suggestions.map((u) => (
                            <li key={u.key} className="flex items-center gap-3 px-4 py-3">
                                <span className="text-xl">{categoryIcon(u.category)}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium">{u.name}</span>
                                    <span className="text-xs text-slate-400">{u.count}× in the last 90 days</span>
                                </span>
                                <span className="text-sm tabular-nums text-slate-500">{formatMoney(u.amount)}</span>
                                <button
                                    onClick={() =>
                                        add.mutate({
                                            name: u.name.slice(0, MAX_NAME),
                                            amount: u.amount,
                                            category: u.category,
                                            note: u.note,
                                        })
                                    }
                                    disabled={add.isPending || list.length >= MAX_PRESETS}
                                    className="btn btn-sm bg-accent-50 text-accent-700"
                                >
                                    Pin
                                </button>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    )
}