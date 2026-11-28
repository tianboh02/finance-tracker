import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { listTrips, tripTotals } from '../api/trips'
import { formatCurrency } from '../lib/format'
import { tripInfo, tripRange } from '../lib/trip'
import { useTravel } from '../lib/travel'
import { stagger } from '../lib/stagger'
import type { Trip } from '../types'
import TripForm from '../components/TripForm'

function TripCard({ trip, spent, on, onToggle }: { trip: Trip; spent: number; on: boolean; onToggle: () => void }) {
    const info = tripInfo(trip)
    const status =
        info.status === 'active'
            ? `Day ${info.dayNo} of ${info.totalDays}`
            : info.status === 'upcoming'
                ? `In ${info.daysToStart} day${info.daysToStart === 1 ? '' : 's'}`
                : 'Ended'
    const pct = trip.budget ? Math.min(100, (spent / trip.budget) * 100) : 0

    return (
        <div className="bg-card relative rounded-2xl p-4 transition hover:border-slate-300">
            <Link to={`/trips/${trip.id}`} aria-label={trip.name} className="absolute inset-0 rounded-2xl" />
            <div className="flex items-start gap-3">
                <span className="text-4xl leading-none">{trip.flag}</span>
                <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{trip.name}</p>
                    <p className="text-xs text-slate-500">{tripRange(trip)}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">{status}</span>
            </div>

            <div className="mt-4">
                {trip.budget ? (
                    <>
                        <div className="h-1.5 rounded-full bg-slate-100">
                            <div
                                className={`anim-grow h-full rounded-full ${spent > trip.budget ? 'bg-rose-500' : 'bg-accent-600'}`}
                                style={{ width: `${pct}%` }}
                            />
                        </div>
                        <p className="mt-1.5 text-xs text-slate-500">
                            {formatCurrency(spent, trip.currency)} of {formatCurrency(trip.budget, trip.currency)}
                        </p>
                    </>
                ) : (
                    <p className="text-xs text-slate-500">Spent {formatCurrency(spent, trip.currency)} · no budget set</p>
                )}
            </div>

            <button
                onClick={onToggle}
                className={`relative z-10 mt-3 w-full rounded-lg py-2 text-sm font-medium transition ${on ? 'bg-accent-600 text-white' : 'border border-slate-200 text-slate-600'
                    }`}
            >
                {on ? 'Travel mode on' : 'Start travel mode'}
            </button>
        </div>
    )
}

export default function Trips() {
    const { tripId: travelId, setTripId } = useTravel()
    const trips = useQuery({ queryKey: ['trips'], queryFn: listTrips })
    const totals = useQuery({ queryKey: ['trip-totals'], queryFn: tripTotals })
    const [creating, setCreating] = useState(false)

    const all = (trips.data ?? []).map((t) => ({ t, info: tripInfo(t) }))
    const sections: [string, Trip[]][] = [
        ['Current', all.filter((x) => x.info.status === 'active').map((x) => x.t)],
        ['Upcoming', all.filter((x) => x.info.status === 'upcoming').map((x) => x.t).reverse()],
        ['Past', all.filter((x) => x.info.status === 'past').map((x) => x.t)],
    ]

    return (
        <div className="space-y-6 p-4">
            <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl font-semibold">Trips</h2>
                <button onClick={() => setCreating(true)} className="rounded-xl bg-accent-600 px-4 py-2 text-sm font-semibold text-white">
                    + New trip
                </button>
            </div>

            {trips.isLoading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
            {trips.error && <p className="text-sm text-rose-600">{(trips.error as Error).message}</p>}

            {trips.data?.length === 0 && (
                <div className="bg-card rounded-2xl p-8 text-center">
                    <p className="text-3xl">🧳</p>
                    <p className="mt-2 font-semibold">No trips yet</p>
                    <p className="mt-1 text-sm text-slate-500">Add a trip to plan an itinerary, set a budget and log what you spend.</p>
                    <button onClick={() => setCreating(true)} className="mt-4 rounded-xl bg-accent-600 px-4 py-2 text-sm font-semibold text-white">
                        Plan your first trip
                    </button>
                </div>
            )}

            {sections.map(
                ([title, list]) =>
                    list.length > 0 && (
                        <section key={title}>
                            <h3 className="mb-2 text-sm font-semibold text-slate-500">{title}</h3>
                            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                                {list.map((t, i) => (
                                    <div key={t.id} className="rise" style={stagger(i)}>
                                        <TripCard
                                            trip={t}
                                            spent={totals.data?.[t.id] ?? 0}
                                            on={travelId === t.id}
                                            onToggle={() => setTripId(travelId === t.id ? null : t.id)}
                                        />
                                    </div>
                                ))}
                            </div>
                        </section>
                    ),
            )}

            {creating && <TripForm onClose={() => setCreating(false)} />}
        </div>
    )
}