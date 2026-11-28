import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getTrip } from '../api/trips'
import { useTravel } from './travel'

// The trip travel mode is currently on for (or null)
export function useTravelTrip() {
    const { tripId, setTripId } = useTravel()
    const q = useQuery({ queryKey: ['trip', tripId], queryFn: () => getTrip(tripId!), enabled: !!tripId })

    // The trip was deleted (maybe on another device): switch travel mode off
    useEffect(() => {
        if (tripId && q.isSuccess && !q.data) setTripId(null)
    }, [tripId, q.isSuccess, q.data, setTripId])

    return { tripId, setTripId, trip: tripId ? (q.data ?? null) : null }
}