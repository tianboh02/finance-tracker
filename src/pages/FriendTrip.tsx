import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { sharedTripExpenses, sharedTripPlans, tripsSharedWithMe } from '../api/friends'
import { TRIP_LEVEL_LABEL } from '../lib/friendTypes'
import { formatCurrency } from '../lib/format'
import { stagger } from '../lib/stagger'
import { tripInfo, tripRange } from '../lib/trip'
import { planIcon } from '../types'
import AnimatedMoney from '../components/AnimatedMoney'
import CategoryBreakdown from '../components/CategoryBreakdown'
import FriendEntryList from '../components/FriendEntryList'
import HeroBar from '../components/HeroBar'
import Icon from '../components/Icon'

const live = { refetchOnWindowFocus: true, refetchInterval: 30_000 }

export default function FriendTrip() {
    const { id = '' } = useParams()
    const trips = useQuery({ queryKey: ['f', 'shared-trips'], queryFn: tripsSharedWithMe, ...live })
    const trip = trips.data?.find((t) => t.id === id)
    const full = trip?.level === 'full'

    const plans = useQuery({
        queryKey: ['f', 'trip-plans', id, trip?.level],
        queryFn: () => sharedTripPlans(id),
        enabled: !!trip,
        ...live,
    })
    const expenses = useQuery({
        queryKey: ['f', 'trip-expenses', id, trip?.level],
        queryFn: () => sharedTripExpenses(id),
        enabled: full,
        ...live,
    })

    const back = (
        <Link to="/friends" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Icon name="back" className="h-4 w-4" />
            Friends
        </Link>
    )

    if (trips.isLoading) return <p className="p-8 text-center text-sm text-slate-400">Loading…</p>
    if (trips.error) return <p className="p-8 text-center text-sm text-rose-600">{(trips.error as Error).message}</p>
    if (!trip) {
        return (
            <div className="mx-auto max-w-3xl space-y-4 p-4">
                {back}
                <div className="bg-card rounded-2xl p-8 text-center">
                    <p className="font-semibold">This trip isn't shared with you</p>
                    <p className="mt-1 text-sm text-slate-500">The owner may have stopped sharing it, or deleted it.</p>
                </div>
            </div>
        )
    }

    const cur = trip.currency
    const info = tripInfo({ ...trip, home_currency: cur, rate: null })
    const list = (expenses.data ?? []).map((e) => ({ ...e, currency: cur }))
    const spent = list.reduce((s, e) => s + e.amount, 0)
    const budget = trip.budget
    const left = budget === null ? null : budget - spent
    const pct = budget ? Math.min(100, (spent / budget) * 100) : 0

    const items = plans.data ?? []
    const groups: [string | null, typeof items][] = []
    for (const p of items) {
        const last = groups[groups.length - 1]
        if (last && last[0] === p.date) last[1].push(p)
        else groups.push([p.date, [p]])
    }

    const eyebrow =
        info.status === 'active'
            ? `Day ${info.dayNo} of ${info.totalDays}`
            : info.status === 'upcoming'
                ? `Starts in ${info.daysToStart} day${info.daysToStart === 1 ? '' : 's'}`
                : 'Trip ended'

    return (
        <div className="mx-auto max-w-3xl space-y-4 p-4">
            {back}

            <div className="rise" style={stagger(0)}>
                <h2 className="font-display text-2xl font-semibold">{trip.flag} {trip.name}</h2>
                <p className="text-sm text-slate-500">
                    {trip.owner_name} · {tripRange(trip)} · {cur} · {TRIP_LEVEL_LABEL[trip.level]} · view only
                </p>
            </div>

            {full && (
                <div className="rise rounded-2xl bg-hero p-5 text-white lg:p-6" style={stagger(1)}>
                    <div className="flex items-center justify-between text-sm text-white/70">
                        <span>{eyebrow}</span>
                        <span className="rounded-lg border border-white/25 px-3 py-1 text-xs font-medium">View only</span>
                    </div>
                    <p className="mt-4 text-sm text-white/70">
                        {left === null ? 'Spent so far' : left < 0 ? 'Over budget by' : 'Budget left'}
                    </p>
                    <AnimatedMoney
                        value={left === null ? spent : Math.abs(left)}
                        currency={cur}
                        className="font-display block text-5xl font-semibold tracking-tight tabular-nums"
                    />
                    {budget !== null && (
                        <>
                            <div className="mt-5">
                                <HeroBar pct={pct} pace={null} over={(left ?? 0) < 0} />
                            </div>
                            <div className="mt-2 flex justify-between text-xs text-white/70">
                                <span>Spent {formatCurrency(spent, cur)}</span>
                                <span>of {formatCurrency(budget, cur)}</span>
                            </div>
                        </>
                    )}
                </div>
            )}

            <section className="rise space-y-3" style={stagger(2)}>
                <h3 className="text-sm font-semibold text-slate-500">Itinerary</h3>
                {plans.isLoading && <p className="py-4 text-center text-sm text-slate-400">Loading…</p>}
                {plans.error && <p className="text-sm text-rose-600">{(plans.error as Error).message}</p>}
                {plans.data && items.length === 0 && <p className="text-sm text-slate-400">Nothing planned yet.</p>}

                {groups.map(([date, rows]) => {
                    const dayNo = date ? differenceInCalendarDays(parseISO(date), parseISO(trip.start_date)) + 1 : 0
                    const inRange = date !== null && date >= trip.start_date && date <= trip.end_date
                    return (
                        <div key={date ?? 'none'} className="space-y-2">
                            <h4 className="text-sm font-medium">
                                {date ? format(parseISO(date), 'EEEE d MMM') : 'Unscheduled'}
                                {inRange && <span className="ml-2 text-xs text-slate-400">Day {dayNo}</span>}
                            </h4>
                            <ul className="bg-card divide-y divide-slate-100 overflow-hidden rounded-2xl">
                                {rows.map((p) => (
                                    <li key={p.id} className="flex items-start gap-3 px-4 py-3">
                                        <span className={`min-w-0 flex-1 ${p.done ? 'opacity-60' : ''}`}>
                                            <span className={`block truncate font-medium ${p.done ? 'line-through' : ''}`}>
                                                {planIcon(p.kind)} {p.title}
                                            </span>
                                            <span className="block text-xs text-slate-400">
                                                {p.kind}
                                                {p.start_time && ` · ${p.start_time}`}
                                            </span>
                                            {p.notes && <span className="mt-1 block text-xs text-slate-500">{p.notes}</span>}
                                        </span>
                                        {p.cost !== null && (
                                            <span className="text-sm font-semibold tabular-nums">{formatCurrency(p.cost, cur)}</span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )
                })}
            </section>

            {full && (
                <>
                    <div className="rise" style={stagger(3)}>
                        <CategoryBreakdown
                            items={list.map((e) => ({ id: e.id, amount: e.amount, category: e.category, note: e.note, date: e.date }))}
                            currency={cur}
                        />
                    </div>
                    <section className="rise" style={stagger(4)}>
                        <h3 className="mb-2 text-sm font-semibold text-slate-500">Expenses</h3>
                        {expenses.isLoading && <p className="py-4 text-center text-sm text-slate-400">Loading…</p>}
                        {expenses.error && <p className="text-sm text-rose-600">{(expenses.error as Error).message}</p>}
                        {expenses.data && <FriendEntryList items={list} countedCurrency={cur} showDate />}
                    </section>
                </>
            )}

            <p className="pb-2 text-center text-xs text-slate-400">
                You are viewing {trip.owner_name}'s trip. You can't change anything here.
            </p>
        </div>
    )
}