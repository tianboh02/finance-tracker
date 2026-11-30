import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deletePlan, savePlan } from '../api/trips'
import { currencySymbol, todayStr } from '../lib/format'
import { MAX_PLAN_NOTES, MAX_TITLE, validateDate, validateOptionalAmount, validateText } from '../lib/validate'
import { PLAN_KINDS, type Trip, type TripPlan } from '../types'
import Sheet from './Sheet'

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
        const titleError = validateText(title, MAX_TITLE, 'Title')
        if (titleError) return setError(titleError)
        if (notes.length > MAX_PLAN_NOTES) return setError(`Notes must be ${MAX_PLAN_NOTES} characters or fewer`)
        if (date) {
            const dateError = validateDate(date, 1830)
            if (dateError) return setError(dateError)
        }
        const c = validateOptionalAmount(cost, true)
        if (c.ok === false) return setError(`Cost: ${c.error}`)
        setError('')
        save.mutate({
            id: initial?.id,
            trip_id: trip.id,
            kind,
            title: title.trim(),
            date: date || null,
            start_time: time || null,
            cost: c.value,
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
            <input
                autoFocus
                value={title}
                maxLength={MAX_TITLE}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Flight SQ638, teamLab, Hotel check-in"
                className="field"
            />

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
                <input type="date" min="2000-01-01" value={date} onChange={(e) => setDate(e.target.value)} className="field" />
                <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="field" />
            </div>

            <div className="flex items-center rounded-xl bg-slate-100 px-4 focus-within:ring-2 focus-within:ring-accent-600/40">
                <span className="text-slate-400">{currencySymbol(trip.currency)}</span>
                <input
                    inputMode="decimal"
                    maxLength={14}
                    value={cost}
                    onChange={(e) => setCost(e.target.value)}
                    placeholder="Planned cost (optional)"
                    className="w-full bg-transparent py-3 pl-2 outline-none"
                />
            </div>

            <textarea
                value={notes}
                maxLength={MAX_PLAN_NOTES}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes: booking ref, address, opening hours…"
                rows={3}
                className="field"
            />

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <div className="flex gap-2">
                {initial && (
                    <button
                        type="button"
                        disabled={del.isPending}
                        onClick={() => confirm('Delete this plan?') && del.mutate(initial.id)}
                        className="btn btn-danger"
                    >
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