import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { listPlans, setPlanDone } from '../api/trips'
import { formatCurrency } from '../lib/format'
import { useTripCtx } from '../lib/useTripCtx'
import { planIcon, type TripPlan } from '../types'
import Icon from '../components/Icon'
import PlanForm from '../components/PlanForm'

export default function TripPlans() {
    const { trip } = useTripCtx()
    const qc = useQueryClient()
    const q = useQuery({ queryKey: ['trip-plans', trip.id], queryFn: () => listPlans(trip.id) })
    const toggle = useMutation({
        mutationFn: ({ id, done }: { id: string; done: boolean }) => setPlanDone(id, done),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['trip-plans'] }),
    })
    const [form, setForm] = useState<{ open: boolean; plan?: TripPlan }>({ open: false })

    const plans = q.data ?? []
    const planned = plans.reduce((s, p) => s + (p.cost ?? 0), 0)

    // query is date-ordered (undated last), so group consecutive rows
    const groups: [string | null, TripPlan[]][] = []
    for (const p of plans) {
        const last = groups[groups.length - 1]
        if (last && last[0] === p.date) last[1].push(p)
        else groups.push([p.date, [p]])
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="font-semibold">Itinerary</h3>
                    <p className="text-sm text-slate-500">
                        {plans.length} plan{plans.length === 1 ? '' : 's'}
                        {planned > 0 && ` · planned ${formatCurrency(planned, trip.currency)}`}
                        {planned > 0 && trip.budget !== null && ` of ${formatCurrency(trip.budget, trip.currency)}`}
                    </p>
                </div>
                <button onClick={() => setForm({ open: true })} className="rounded-xl bg-accent-600 px-4 py-2 text-sm font-semibold text-white">
                    + Add plan
                </button>
            </div>

            {q.isLoading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
            {q.error && <p className="text-sm text-rose-600">{(q.error as Error).message}</p>}
            {q.data && plans.length === 0 && (
                <p className="py-10 text-center text-sm text-slate-400">Add flights, stays and things you want to do.</p>
            )}

            {groups.map(([date, items]) => {
                const dayNo = date ? differenceInCalendarDays(parseISO(date), parseISO(trip.start_date)) + 1 : 0
                const inRange = date !== null && date >= trip.start_date && date <= trip.end_date
                return (
                    <section key={date ?? 'none'} className="space-y-2">
                        <h4 className="text-sm font-medium">
                            {date ? format(parseISO(date), 'EEEE d MMM') : 'Unscheduled'}
                            {inRange && <span className="ml-2 text-xs text-slate-400">Day {dayNo}</span>}
                        </h4>
                        <ul className="bg-card divide-y divide-slate-100 overflow-hidden rounded-2xl">
                            {items.map((p) => (
                                <li key={p.id} className="flex items-start gap-3 px-4 py-3">
                                    <button
                                        onClick={() => toggle.mutate({ id: p.id, done: !p.done })}
                                        aria-label={p.done ? 'Mark as not done' : 'Mark as done'}
                                        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${p.done ? 'border-accent-600 bg-accent-600 text-white' : 'border-slate-300 text-transparent'
                                            }`}
                                    >
                                        <Icon name="tick" className="h-3.5 w-3.5" />
                                    </button>
                                    <button onClick={() => setForm({ open: true, plan: p })} className="min-w-0 flex-1 text-left">
                                        <span className={`block truncate font-medium ${p.done ? 'text-slate-400 line-through' : ''}`}>
                                            {planIcon(p.kind)} {p.title}
                                        </span>
                                        <span className="block text-xs text-slate-400">
                                            {p.kind}
                                            {p.start_time && ` · ${p.start_time}`}
                                        </span>
                                        {p.notes && <span className="mt-1 block text-xs text-slate-500">{p.notes}</span>}
                                    </button>
                                    {p.cost !== null && (
                                        <span className="text-sm font-semibold tabular-nums">{formatCurrency(p.cost, trip.currency)}</span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </section>
                )
            })}

            {form.open && <PlanForm trip={trip} initial={form.plan} onClose={() => setForm({ open: false })} />}
        </div>
    )
}