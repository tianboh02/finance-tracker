import { createContext, Fragment, useContext } from 'react'
import { useAuth } from '../auth/AuthProvider'
import { supabase } from './supabase'
import { setHomeCurrency } from './format'

type State = {
    code: string
    chosen: boolean // false until the user has picked one (first sign-in)
    save: (code: string) => Promise<string | null> // returns an error message, or null
}
const Ctx = createContext<State | null>(null)

export function HomeCurrencyProvider({ children }: { children: React.ReactNode }) {
    const { user } = useAuth()
    const stored = user?.user_metadata?.home_currency as string | undefined
    const valid = !!stored && /^[A-Z]{3}$/.test(stored)
    const code = valid ? stored! : 'SGD'

    // Set before children render so every formatter sees the right currency
    setHomeCurrency(code)

    const save = async (c: string) => {
        const { error } = await supabase.auth.updateUser({ data: { home_currency: c } })
        return error ? error.message : null
    }

    // key: when the currency changes, the screens below redraw with the new one
    return (
        <Ctx.Provider value={{ code, chosen: valid, save }}>
            <Fragment key={code}>{children}</Fragment>
        </Ctx.Provider>
    )
}

export function useHomeCurrency() {
    const c = useContext(Ctx)
    if (!c) throw new Error('useHomeCurrency must be used inside HomeCurrencyProvider')
    return c
}