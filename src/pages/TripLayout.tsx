import { useState } from 'react'
import { Link, Outlet, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { getTrip } from '../api/trips'
import { tripRange } from '../lib/trip'
import { useTravel } from '../lib/travel'
import { useLayout } from '../lib/useLayout'
import { stagger } from '../lib/stagger'
import type { TripCtx } from '../lib/useTripCtx'
import Icon from '../components/Icon'
import TripForm from '../components/TripForm'
import TripShareSheet from '../components/TripShareSheet'

export default function TripLayout() {
    const { id } = useParams()
    const { openSheet } = useLayout()
    const { tripId: travelId, setTripId } = useTravel()
    const q = useQuery({ queryKey: ['trip', id], queryFn: () => getTrip(id!), enabled: !!id })
    const [editing, setEditing] = useState(false)
    const [sharing, setSharing] = useState(false)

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
            <Link
                to="/trips"
                className="rise inline-flex items-center gap-1 text-xs font-medium text-slate-500"
                style={stagger(0)}
            >
                <Icon name="back" className="h-4 w-4" />
                All trips
            </Link>

            <div className="rise flex flex-wrap items-start justify-between gap-3" style={stagger(1)}>
                <div className="min-w-0">
                    <h2 className="font-display text-2xl font-semibold">{trip.flag} {trip.name}</h2>
                    <p className="text-sm text-slate-500">
                        {trip.country} · {tripRange(trip)} · {trip.home_currency} → {trip.currency}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => setTripId(on ? null : trip.id)}
                        className={`btn btn-sm ${on ? 'btn-primary' : 'btn-secondary'}`}
                    >
                        {on ? 'Travel mode on' : 'Start travel mode'}
                    </button>
                    <button onClick={() => setSharing(true)} className="btn btn-secondary btn-sm">
                        Share
                    </button>
                    <button onClick={() => setEditing(true)} className="btn btn-secondary btn-sm">
                        Edit
                    </button>
                </div>
            </div>

            <Outlet context={{ trip, openSheet } satisfies TripCtx} />

            {editing && <TripForm initial={trip} onClose={() => setEditing(false)} />}
            {sharing && <TripShareSheet trip={trip} onClose={() => setSharing(false)} />}
        </div>
    )
}