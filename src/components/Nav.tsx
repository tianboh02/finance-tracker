import { NavLink, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Icon, { type IconName } from './Icon'
import Logo from './Logo'
import { getTrip } from '../api/trips'
import { setMode, useTheme, type Mode } from '../lib/theme'

type Item = { to: string; label: string; icon: IconName; end?: boolean; also?: string[] }

const personalItems: Item[] = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/calendar', label: 'Calendar', icon: 'calendar' },
    { to: '/history', label: 'History', icon: 'chart' },
    { to: '/groups', label: 'People', icon: 'users', also: ['/friends', '/join', '/friend-invite'] },
]

const tripItems = (id: string): Item[] => [
    { to: `/trips/${id}`, label: 'Overview', icon: 'globe', end: true },
    { to: `/trips/${id}/expenses`, label: 'Expenses', icon: 'list' },
    { to: `/trips/${id}/plans`, label: 'Plans', icon: 'check' },
]

export function BottomNav({ tripId }: { tripId: string | null }) {
    const { pathname } = useLocation()
    const items: Item[] = tripId
        ? [...tripItems(tripId), { to: '/', label: 'Home', icon: 'home', end: true }]
        : personalItems

    const tab = (on: boolean) =>
        `flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium transition ${on ? 'text-accent-700' : 'text-slate-400'
        }`

    return (
        <nav className="flex border-t border-slate-200 bg-[var(--color-card)] px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] lg:hidden">
            {items.map((i) => (
                <NavLink
                    key={i.to + i.label}
                    to={i.to}
                    end={i.end}
                    className={({ isActive }) => tab(isActive || !!i.also?.some((p) => pathname.startsWith(p)))}
                >
                    <Icon name={i.icon} />
                    {i.label}
                </NavLink>
            ))}
        </nav>
    )
}

const THEMES: { value: Mode; icon: IconName; label: string }[] = [
    { value: 'system', icon: 'monitor', label: 'System' },
    { value: 'light', icon: 'sun', label: 'Light' },
    { value: 'dark', icon: 'moon', label: 'Dark' },
]

type SidebarProps = { tripId: string | null; addLabel: string; onAdd: () => void; canAdd: boolean }

export function Sidebar({ tripId, addLabel, onAdd, canAdd }: SidebarProps) {
    const { mode } = useTheme()
    const trip = useQuery({ queryKey: ['trip', tripId], queryFn: () => getTrip(tripId!), enabled: !!tripId })

    const link = ({ isActive }: { isActive: boolean }) =>
        `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-accent-50 text-accent-700' : 'text-slate-500 hover:bg-slate-100'
        }`
    const heading = 'mt-6 mb-1 px-3 text-[11px] font-semibold tracking-wider text-slate-400 uppercase'
    const ic = 'h-[18px] w-[18px]'

    return (
        <aside className="hidden h-full w-60 shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-[var(--color-card)] px-4 py-6 lg:flex">
            <div className="flex items-center gap-2.5 px-1">
                <Logo className="h-9 w-9 rounded-[22%]" />
                <span className="font-display text-lg font-semibold">Monovra</span>
            </div>

            {canAdd && (
                <button
                    onClick={onAdd}
                    className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-accent-600 py-2.5 text-sm font-semibold text-white transition active:scale-[0.98]"
                >
                    <Icon name="plus" className="h-4 w-4" />
                    {addLabel}
                </button>
            )}

            <p className={heading}>Personal</p>
            <nav className="space-y-0.5">
                <NavLink to="/" end className={link}><Icon name="home" className={ic} />Home</NavLink>
                <NavLink to="/calendar" className={link}><Icon name="calendar" className={ic} />Calendar</NavLink>
                <NavLink to="/history" className={link}><Icon name="chart" className={ic} />History</NavLink>
                <NavLink to="/presets" className={link}><Icon name="star" className={ic} />Presets</NavLink>
                <NavLink to="/recurring" className={link}><Icon name="repeat" className={ic} />Recurring</NavLink>
            </nav>

            <p className={heading}>Social</p>
            <nav className="space-y-0.5">
                <NavLink to="/groups" className={link}><Icon name="users" className={ic} />Groups</NavLink>
                <NavLink to="/friends" className={link}><Icon name="userCheck" className={ic} />Friends</NavLink>
            </nav>

            <p className={heading}>Travel</p>
            <nav className="space-y-0.5">
                <NavLink to="/trips" end className={link}><Icon name="globe" className={ic} />All trips</NavLink>
                {tripId && trip.data && (
                    <>
                        <p className="truncate px-3 pt-3 pb-1 text-xs font-medium text-slate-500">
                            {trip.data.flag} {trip.data.name}
                        </p>
                        {tripItems(tripId).map((i) => (
                            <NavLink key={i.to} to={i.to} end={i.end} className={link}>
                                <Icon name={i.icon} className={ic} />
                                {i.label}
                            </NavLink>
                        ))}
                    </>
                )}
            </nav>

            <div className="mt-auto space-y-3 pt-6">
                <div className="flex rounded-lg bg-slate-100 p-0.5">
                    {THEMES.map((t) => (
                        <button
                            key={t.value}
                            onClick={() => setMode(t.value)}
                            aria-label={t.label}
                            className={`flex flex-1 items-center justify-center rounded-md py-1.5 transition ${mode === t.value ? 'bg-[var(--color-card)] text-slate-900 shadow-sm' : 'text-slate-400'
                                }`}
                        >
                            <Icon name={t.icon} className="h-4 w-4" />
                        </button>
                    ))}
                </div>
                <NavLink to="/settings" className={link}>
                    <Icon name="settings" className={ic} />Settings
                </NavLink>
            </div>
        </aside>
    )
}