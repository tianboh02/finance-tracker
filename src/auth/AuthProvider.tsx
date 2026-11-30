import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { Session, User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

type AuthState = {
    user: User | null
    session: Session | null
    loading: boolean
    signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const qc = useQueryClient()
    const [session, setSession] = useState<Session | null>(null)
    const [loading, setLoading] = useState(true)
    const lastUser = useRef<string | null>(null)

    useEffect(() => {
        // restore the saved session on app start
        supabase.auth.getSession().then(({ data }) => {
            lastUser.current = data.session?.user.id ?? null
            setSession(data.session)
            setLoading(false)
        })

        // react to sign in / sign out / token refresh
        const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
            const id = s?.user.id ?? null
            const switched = !!lastUser.current && !!id && id !== lastUser.current
            if (event === 'SIGNED_OUT' || switched) {
                // Never let the next person on this device see the previous person's cached data
                qc.clear()
                try {
                    localStorage.removeItem('travelTrip')
                    sessionStorage.removeItem('launched')
                } catch {
                    // storage unavailable
                }
            }
            lastUser.current = id
            setSession(s)
        })
        return () => sub.subscription.unsubscribe()
    }, [qc])

    const signOut = async () => {
        await supabase.auth.signOut()
    }

    return (
        <AuthContext.Provider value={{ user: session?.user ?? null, session, loading, signOut }}>
            {children}
        </AuthContext.Provider>
    )
}

export function useAuth() {
    const ctx = useContext(AuthContext)
    if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
    return ctx
}