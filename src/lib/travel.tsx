import { createContext, useCallback, useContext, useState } from 'react'

const KEY = 'travelTrip'

type TravelState = { tripId: string | null; setTripId: (id: string | null) => void }
const Ctx = createContext<TravelState | null>(null)

export function TravelProvider({ children }: { children: React.ReactNode }) {
    const [tripId, set] = useState<string | null>(() => {
        try {
            return localStorage.getItem(KEY)
        } catch {
            return null
        }
    })

    const setTripId = useCallback((id: string | null) => {
        set(id)
        try {
            if (id) localStorage.setItem(KEY, id)
            else localStorage.removeItem(KEY)
        } catch {
            // storage unavailable: travel mode just won't persist
        }
    }, [])

    return <Ctx.Provider value={ { tripId, setTripId } }> { children } </Ctx.Provider>
}

export function useTravel() {
    const c = useContext(Ctx)
    if (!c) throw new Error('useTravel must be used inside TravelProvider')
    return c
}