import { createContext, useCallback, useContext, useState } from 'react'

const KEY = 'travelTrip'

type TravelState = {
    tripId: string | null
    setTripId: (id: string | null) => void
    /** True right after travel mode is switched on, so the top bar can point it out */
    hint: boolean
    dismissHint: () => void
}
const Ctx = createContext<TravelState | null>(null)

export function TravelProvider({ children }: { children: React.ReactNode }) {
    const [tripId, set] = useState<string | null>(() => {
        try {
            return localStorage.getItem(KEY)
        } catch {
            return null
        }
    })
    const [hint, setHint] = useState(false)

    const setTripId = useCallback((id: string | null) => {
        set(id)
        setHint(!!id)
        try {
            if (id) localStorage.setItem(KEY, id)
            else localStorage.removeItem(KEY)
        } catch {
            // storage unavailable: travel mode just won't persist
        }
    }, [])

    const dismissHint = useCallback(() => setHint(false), [])

    return <Ctx.Provider value={{ tripId, setTripId, hint, dismissHint }}>{children}</Ctx.Provider>
}

export function useTravel() {
    const c = useContext(Ctx)
    if (!c) throw new Error('useTravel must be used inside TravelProvider')
    return c
}