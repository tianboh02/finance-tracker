import { NavLink } from 'react-router-dom'

const tab = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[11px] font-medium transition ${isActive ? 'text-accent-600' : 'text-slate-400'
    }`

const icon = (active: boolean) =>
    `flex h-8 w-14 items-center justify-center rounded-full text-lg transition ${active ? 'bg-accent-100' : ''
    }`

export default function BottomNav() {
    const items = [
        { to: '/', label: 'Home', emoji: '🏠', end: true },
        { to: '/calendar', label: 'Calendar', emoji: '📅', end: false },
        { to: '/history', label: 'History', emoji: '📊', end: false },
    ]
    return (
        <nav className="flex border-t border-slate-200/70 bg-card/80 px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] backdrop-blur">
            {items.map((i) => (
                <NavLink key={i.to} to={i.to} end={i.end} className={tab}>
                    {({ isActive }) => (
                        <>
                            <span className={icon(isActive)}>{i.emoji}</span>
                            {i.label}
                        </>
                    )}
                </NavLink>
            ))}
        </nav>
    )
}