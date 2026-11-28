import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deletePlan, savePlan } from '../api/trips'
import { currencySymbol, todayStr } from '../lib/format'
import { PLAN_KINDS, type Trip, type TripPlan } from '../types'
import Sheet from './Sheet'

const input = 'w-full rounded-xl bg-slate-100 px-4 py-3 outline-none'

export default function PlanForm({ trip, initial, onClose }: { trip: Trip; initial?: TripPlan; onClose: () => void }) {
    const qc = useQueryClient()
    const inRange = todayStr() >= trip.start_date && todayStr() <= trip.end_date

    const [title, setTitle] = useState(initial?.title ?? '')
    const [kind, setKind] = useState(initial?.kind ?? 'Activity')
    const [date, setDate] = useState(initial ? (initial.date ?? '') : inRange ? todayStr() : trip.start_date)
    const [time, setTime] = useState(initial?.start_time ?? '')
    const [cost, setCost] = useState(initial?.cost != null ? String(initial.cost) : '')
    const [notes, setNotes] = useState(initial?.notes ?? '')
    const [error, setError] = useState('')

    const done = () => {
        qc.invalidateQueries({ queryKey: ['trip-plans'] })
        onClose()
    }
    const save = useMutation({ mutationFn: savePlan, onSuccess: done, onError: (e: Error) => setError(e.message) })
    const del = useMutation({ mutationFn: deletePlan, onSuccess: done, onError: (e: Error) => setError(e.message) })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!title.trim()) return setError('Give the plan a title')
        const c = cost.trim() === '' ? null : parseFloat(cost)
        if (c !== null && !(c >= 0)) return setError('Cost must be a number')
        save.mutate({
            id: initial?.id,
            trip_id: trip.id,
            kind,
            title: title.trim(),
            date: date || null,
            start_time: time || null,
            cost: c,
            notes: notes.trim() || null,
        })
    }

    return (
        <Sheet
            title={initial ? 'Edit plan' : 'New plan'}
            subtitle={`${trip.flag} ${trip.name}`}
            onClose={onClose}
            onSubmit={submit}
        >
            <input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Flight SQ638, teamLab, Hotel check-in" className={input} />

            <div className="grid grid-cols-3 gap-2">
                {PLAN_KINDS.map((k) => (
                    <button
                        type="button"
                        key={k.name}
                        onClick={() => setKind(k.name)}
                        className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-medium transition active:scale-95 ${kind === k.name ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}
                    >
                        <span>{k.icon}</span>
                        {k.name}
                    </button>
                ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={input} />
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={input} />
            </div>

            <div className="flex items-center rounded-xl bg-slate-100 px-4">
                <span className="text-slate-400">{currencySymbol(trip.currency)}</span>
                <input
                    inputMode="decimal"
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    placeholder="Planned cost (optional)"
                    className="w-full bg-transparent py-3 pl-2 outline-none"
                />
            </div>

            <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes: booking ref, address, opening hours…"
                rows={3}
                className={input}
            />

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <div className="flex gap-2">
                {initial && (
                    <button
                        type="button"
                        disabled={del.isPending}
                        onClick={() => confirm('Delete this plan?') && del.mutate(initial.id)}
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