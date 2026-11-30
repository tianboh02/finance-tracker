import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { listTrips } from '../api/trips'
import { tripInfo } from '../lib/trip'
import { useTravelTrip } from '../lib/useTravelTrip'
import Icon from './Icon'

export default function TravelBanner() {
    const { trip, setTripId } = useTravelTrip()
    const trips = useQuery({ queryKey: ['trips'], queryFn: listTrips })
    const [dismissed, setDismissed] = useState(false)

    if (trip) {
        const info = tripInfo(trip)
        return (
            <div className="bg-card flex items-center gap-3 rounded-xl p-3">
                <span className="text-2xl">{trip.flag}</span>
                <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">Travel mode · {trip.name}</p>
                    <p className="text-xs text-slate-500">
                        {info.status === 'active'
                            ? `Day ${info.dayNo} of ${info.totalDays}`
                            : info.status === 'upcoming'
                                ? `Starts in ${info.daysToStart} day${info.daysToStart === 1 ? '' : 's'}`
                                : 'Trip has ended'}
                    </p>
                </div>
                <Link to={`/trips/${trip.id}`} className="btn btn-primary btn-sm">
                    Open trip
                </Link>
                <button onClick={() => setTripId(null)} className="btn btn-secondary btn-sm">
                    Turn off
                </button>
            </div>
        )
    }

    const current = (trips.data ?? []).find((t) => tripInfo(t).status === 'active')
    if (!current || dismissed) return null

    return (
        <div className="bg-card flex items-center gap-3 rounded-xl p-3">
            <span className="text-2xl">{current.flag}</span>
            <p className="min-w-0 flex-1 text-sm">
                You're on <b>{current.name}</b>. Turn on travel mode?
            </p>
            <button onClick={() => setTripId(current.id)} className="btn btn-primary btn-sm">
                Turn on
            </button>
            <button
                onClick={() => setDismissed(true)}
                aria-label="Dismiss"
                className="text-slate-400 transition hover:text-slate-600"
            >
                <Icon name="close" className="h-4 w-4" />
            </button>
        </div>
    )
}