import { useEffect, useState } from 'react'
import { Link, Outlet, matchPath, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import { syncProfile } from '../api/friends'
import { BottomNav, Sidebar } from './Nav'
import AddTransaction from './AddTransaction'
import Icon from './Icon'
import { greeting } from '../lib/greeting'
import { useHomeCurrency } from '../lib/homeCurrency'
import { useTravel } from '../lib/travel'
import { currentName, greetingName } from '../lib/user'
import { useTravelTrip } from '../lib/useTravelTrip'
import { useRecurringSync } from '../lib/useRecurringSync'
import type { Transaction } from '../types'
import type { LayoutContext } from '../lib/useLayout'

type Sheet = { open: boolean; tx?: Transaction; date?: string; tripId?: string | null }

const pill =
    'flex h-9 items-center justify-center rounded-full border border-slate-200 bg-[var(--color-card)] text-xs font-medium text-slate-500'

export default function Layout() {
    const { user } = useAuth()
    const { code: homeCode } = useHomeCurrency()
    const { trip: travel, tripId: travelId } = useTravelTrip()
    const { hint, dismissHint } = useTravel()
    const { pathname } = useLocation()
    const navigate = useNavigate()
    const [sheet, setSheet] = useState<Sheet>({ open: false })
    useRecurringSync()

    const urlTripId = matchPath('/trips/:id/*', pathname)?.params.id ?? null
    const groupId = matchPath('/groups/:id', pathname)?.params.id ?? null
    const inTrips = pathname.startsWith('/trips')
    const inFriendView = pathname.startsWith('/friends/')
    const showAdd = !(
        ['/settings', '/trips', '/presets', '/groups'].includes(pathname) ||
        pathname.startsWith('/join') ||
        pathname.startsWith('/friend')
    )

    // Keep your public name and currency up to date for friends (best effort)
    const uid = user?.id
    const displayName = (currentName(user) || greetingName(user)).slice(0, 40)
    useEffect(() => {
        if (!uid) return
        syncProfile(displayName, homeCode).catch((e) => console.warn('Profile sync failed', e))
    }, [uid, displayName, homeCode])

    // Travel mode: the first screen of a session opens straight into the trip
    useEffect(() => {
        let first = true
        try {
            first = !sessionStorage.getItem('launched')
            sessionStorage.setItem('launched', '1')
        } catch {
            // ignore
        }
        if (first && travelId && pathname === '/') navigate(`/trips/${travelId}`, { replace: true })
        // intentionally runs once per app launch
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // The tip that points at the Home | trip switch closes itself after a few seconds
    useEffect(() => {
        if (!hint) return
        const t = setTimeout(dismissHint, 9000)
        return () => clearTimeout(t)
    }, [hint, dismissHint])

    // The + button adds to whichever area you're in
    const openSheet: LayoutContext['openSheet'] = (tx, date) =>
        groupId
            ? window.dispatchEvent(new Event('group:add'))
            : setSheet({ open: true, tx, date, tripId: urlTripId })

    const seg = (on: boolean) =>
        `rounded-full px-3 py-1.5 text-xs font-medium transition ${on ? 'bg-accent-600 text-white' : 'text-slate-500'}`

    return (
        <div className="flex h-full bg-app">
            <Sidebar
                tripId={urlTripId ?? travel?.id ?? null}
                addLabel={groupId ? 'New group expense' : urlTripId ? 'New trip expense' : 'New expense'}
                onAdd={() => openSheet()}
                canAdd={!inFriendView}
            />

            <div className="relative flex min-w-0 flex-1 flex-col">
                <header className="px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 lg:px-8 lg:pt-6">
                    <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p className="text-xs text-slate-400">{greeting()}</p>
                            <h1 className="font-display truncate text-xl font-semibold tracking-tight lg:text-2xl">
                                {greetingName(user)}
                            </h1>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                            {travel ? (
                                <div className="relative">
                                    {hint && (
                                        <span className="pointer-events-none absolute -inset-1 animate-pulse rounded-full ring-2 ring-accent-600" />
                                    )}
                                    <div className="relative flex items-center rounded-full border border-slate-200 bg-[var(--color-card)] p-0.5">
                                        <Link to="/" onClick={dismissHint} className={seg(!inTrips)}>Home</Link>
                                        <Link
                                            to={`/trips/${travel.id}`}
                                            onClick={dismissHint}
                                            className={`${seg(inTrips)} max-w-[8rem] truncate`}
                                        >
                                            {travel.flag} {travel.name}
                                        </Link>
                                    </div>

                                    {hint && (
                                        <div
                                            role="status"
                                            className="anim-fade absolute top-full right-0 z-30 mt-3 w-60 rounded-xl bg-hero p-3 text-xs text-white shadow-lg"
                                        >
                                            <span className="absolute -top-1.5 right-10 h-3 w-3 rotate-45 bg-hero" />
                                            <p className="font-semibold">Travel mode is on</p>
                                            <p className="mt-0.5 text-white/80">
                                                Use this switch to jump between Home and {travel.flag} {travel.name} any time.
                                            </p>
                                            <button onClick={dismissHint} className="mt-2 font-semibold text-[#9be0c4]">
                                                Got it
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <Link to="/trips" className={`${pill} gap-1.5 px-3`}>
                                    <Icon name="globe" className="h-4 w-4" />
                                    Trips
                                </Link>
                            )}
                            <Link to="/settings" aria-label="Settings" className={`${pill} w-9 lg:hidden`}>
                                <Icon name="settings" className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>
                </header>

                <main className="flex-1 overflow-y-auto pb-28 lg:pb-10">
                    <div key={pathname} className="anim-page mx-auto w-full max-w-5xl lg:px-4">
                        <Outlet context={{ openSheet } satisfies LayoutContext} />
                    </div>
                </main>

                {showAdd && (
                    <button
                        onClick={() => openSheet()}
                        aria-label="Add expense"
                        className="anim-pop absolute right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] flex h-14 w-14 items-center justify-center rounded-full bg-accent-600 text-white shadow-lg shadow-black/20 transition active:scale-90 lg:hidden"
                    >
                        <Icon name="plus" className="h-7 w-7" />
                    </button>
                )}

                <BottomNav tripId={urlTripId} />
            </div>

            {sheet.open && (
                <AddTransaction
                    initial={sheet.tx}
                    defaultDate={sheet.date}
                    tripId={sheet.tripId ?? undefined}
                    onClose={() => setSheet({ open: false })}
                />
            )}
        </div>
    )
}