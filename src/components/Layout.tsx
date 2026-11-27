import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import BottomNav from './BottomNav'
import AddTransaction from './AddTransaction'
import type { Transaction } from '../types'
import type { LayoutContext } from '../lib/useLayout'

type Sheet = { open: boolean; tx?: Transaction; date?: string }

export default function Layout() {
    const [sheet, setSheet] = useState<Sheet>({ open: false })

    const openSheet: LayoutContext['openSheet'] = (tx, date) => setSheet({ open: true, tx, date })

    return (
        <div className="relative mx-auto flex h-full max-w-md flex-col bg-app">
            <main className="flex-1 overflow-y-auto pb-28">
                <Outlet context={{ openSheet } satisfies LayoutContext} />
            </main>

            <button
                onClick={() => openSheet()}
                aria-label="Add transaction"
                className="absolute right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-fuchsia-600 text-3xl text-white shadow-lg shadow-indigo-500/40 active:scale-95">
                +
            </button>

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