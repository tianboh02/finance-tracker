import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import BottomNav from './BottomNav'
import AddTransaction from './AddTransaction'
import { useAuth } from '../auth/AuthProvider'
import { greeting } from '../lib/greeting'
import { greetingName } from '../lib/user'
import { useTheme } from '../lib/theme'
import type { Transaction } from '../types'
import type { LayoutContext } from '../lib/useLayout'

type Sheet = { open: boolean; tx?: Transaction; date?: string }

export default function Layout() {
    const { user } = useAuth()
    const { mode, cycle } = useTheme()
    const location = useLocation()
    const [sheet, setSheet] = useState<Sheet>({ open: false })

    const openSheet: LayoutContext['openSheet'] = (tx, date) => setSheet({ open: true, tx, date })

    const pill =
        'flex h-9 items-center justify-center rounded-full bg-card text-sm shadow-sm transition active:scale-95'

    return (
        <div className="relative mx-auto flex h-full max-w-md flex-col bg-app">
            <header className="flex items-center justify-between gap-2 px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
                <div className="min-w-0">
                    <p className="text-xs text-slate-400">{greeting()}</p>
                    <h1 className="truncate text-xl font-extrabold tracking-tight">{greetingName(user)} 👋</h1>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                    <Link to="/presets" className={`${pill} px-3 text-xs font-medium text-slate-500`}>
                        ★ Presets
                    </Link>
                    <button onClick={cycle} aria-label="Change theme" className={`${pill} w-9`}>
                        {mode === 'system' ? '🌓' : mode === 'light' ? '☀️' : '🌙'}
                    </button>
                    <Link to="/settings" aria-label="Settings" className={`${pill} w-9`}>
                        ⚙️
                    </Link>
                </div>
            </header>

            <main className="flex-1 overflow-y-auto pb-28">
                <div key={location.pathname} className="anim-page">
                    <Outlet context={{ openSheet } satisfies LayoutContext} />
                </div>
            </main>

            {location.pathname !== '/settings' && (
                <button
                    onClick={() => openSheet()}
                    aria-label="Add transaction"
                    className="anim-pop absolute right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-3xl text-white shadow-lg shadow-indigo-500/40 transition active:scale-90"
                >
                    +
                </button>
            )}

            <BottomNav />

            {sheet.open && (
                <AddTransaction
                    initial={sheet.tx}
                    defaultDate={sheet.date}
                    onClose={() => setSheet({ open: false })}
                />
            )}
        </div>
    )
}