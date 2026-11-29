import { useState } from 'react'
import { Link, Outlet, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getTrip } from '../api/trips'
import { tripRange } from '../lib/trip'
import { useTravel } from '../lib/travel'
import { useLayout } from '../lib/useLayout'
import type { TripCtx } from '../lib/useTripCtx'
import Icon from '../components/Icon'
import TripForm from '../components/TripForm'

export default function TripLayout() {
    const { id } = useParams()
    const { openSheet } = useLayout()
    const { tripId: travelId, setTripId } = useTravel()
    const q = useQuery({ queryKey: ['trip', id], queryFn: () => getTrip(id!), enabled: !!id })
    const [editing, setEditing] = useState(false)

    if (q.isLoading) return <p className="p-8 text-center text-sm text-slate-400">Loading…</p>
    if (!q.data) {
        return (
            <div className="p-8 text-center">
                <p className="font-semibold">Trip not found</p>
                <Link to="/trips" className="mt-2 inline-block text-sm font-medium text-accent-700">Back to trips</Link>
            </div>
        )
    }

    const trip = q.data
    const on = travelId === trip.id

    return (
        <div className="space-y-4 p-4">
            <Link to="/trips" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <Icon name="back" className="h-4 w-4" />
                All trips
            </Link>

            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <h2 className="font-display text-2xl font-semibold">{trip.flag} {trip.name}</h2>
                    <p className="text-sm text-slate-500">
                        {trip.country} · {tripRange(trip)} · {trip.home_currency} → {trip.currency}
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={() => setTripId(on ? null : trip.id)}
                        className={`rounded-lg px-3 py-2 text-sm font-medium transition ${on ? 'bg-accent-600 text-white' : 'border border-slate-200 text-slate-600'
                            }`}
                    >
                        {on ? 'Travel mode on' : 'Start travel mode'}
                    </button>
                    <button onClick={() => setEditing(true)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600">
                        Edit
                    </button>
                </div>
            </div>

            <Outlet context={{ trip, openSheet } satisfies TripCtx} />

            {editing && <TripForm initial={trip} onClose={() => setEditing(false)} />}
        </div>
    )
}