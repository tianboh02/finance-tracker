import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { listPlans, listTripExpenses } from '../api/trips'
import { formatCurrency, todayStr } from '../lib/format'
import { tripInfo } from '../lib/trip'
import { useTripCtx } from '../lib/useTripCtx'
import { stagger } from '../lib/stagger'
import { planIcon } from '../types'
import AnimatedMoney from '../components/AnimatedMoney'
import CategoryBreakdown from '../components/CategoryBreakdown'
import HeroBar, { PaceNote } from '../components/HeroBar'
import TransactionList from '../components/TransactionList'

export default function TripOverview() {
    const { trip, openSheet } = useTripCtx()
    const expenses = useQuery({ queryKey: ['trip-expenses', trip.id], queryFn: () => listTripExpenses(trip.id) })
    const plans = useQuery({ queryKey: ['trip-plans', trip.id], queryFn: () => listPlans(trip.id) })

    const cur = trip.currency
    const list = expenses.data ?? []
    const spent = list.reduce((s, t) => s + t.amount, 0)
    const info = tripInfo(trip)
    const today = todayStr()
    const todaySpent = list.filter((t) => t.date === today).reduce((s, t) => s + t.amount, 0)

    const budget = trip.budget
    const left = budget === null ? null : budget - spent
    const pct = budget ? Math.min(100, (spent / budget) * 100) : 0
    const pace = info.status === 'active' ? (info.dayNo / info.totalDays) * 100 : null
    const allowance = budget ? budget / info.totalDays : null
    const avg = info.dayNo > 0 ? spent / info.dayNo : 0

    const bigValue = left === null ? spent : Math.abs(left)
    const bigLabel = left === null ? 'Spent so far' : left < 0 ? 'Over budget by' : 'Budget left'
    const home = (n: number) =>
        trip.rate ? `≈ ${formatCurrency(n / trip.rate, trip.home_currency)}` : null

    const eyebrow =
        info.status === 'active'
            ? `Day ${info.dayNo} of ${info.totalDays}`
            : info.status === 'upcoming'
                ? `Starts in ${info.daysToStart} day${info.daysToStart === 1 ? '' : 's'}`
                : 'Trip ended'

    const next = (plans.data ?? []).filter((p) => !p.done && (p.date === null || p.date >= today)).slice(0, 4)
    const tile = 'bg-card rounded-xl p-3'

    return (
        <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
                <div className="rise rounded-2xl bg-hero p-5 text-white lg:p-6" style={stagger(0)}>
                    <div className="flex items-center justify-between text-sm text-white/70">
                        <span>{eyebrow}</span>
                        <span>{cur}</span>
                    </div>
                    <p className="mt-4 text-sm text-white/70">{bigLabel}</p>
                    <AnimatedMoney
                        value={bigValue}
                        currency={cur}
                        className="font-display block text-5xl font-semibold tracking-tight tabular-nums"
                    />
                    {home(bigValue) && <p className="mt-1 text-sm text-white/60">{home(bigValue)}</p>}

                    {budget !== null ? (
                        <>
                            <div className="mt-5">
                                <HeroBar pct={pct} pace={pace} over={(left ?? 0) < 0} />
                            </div>
                            <div className="mt-2 flex justify-between text-xs text-white/70">
                                <span>Spent {formatCurrency(spent, cur)}</span>
                                <span>of {formatCurrency(budget, cur)}</span>
                            </div>
                            {pace !== null && <PaceNote />}
                        </>
                    ) : (
                        <p className="mt-4 text-sm text-white/60">No budget yet. Use Edit to set one.</p>
                    )}
                </div>

                <div className="rise grid grid-cols-3 gap-3" style={stagger(1)}>
                    <div className={tile}>
                        <p className="text-[11px] text-slate-400">Today</p>
                        <p className="mt-0.5 text-base font-bold tabular-nums">{formatCurrency(todaySpent, cur)}</p>
                    </div>
                    <div className={tile}>
                        <p className="text-[11px] text-slate-400">Daily allowance</p>
                        <p className="mt-0.5 text-base font-bold tabular-nums">{allowance === null ? '–' : formatCurrency(allowance, cur)}</p>
                    </div>
                    <div className={tile}>
                        <p className="text-[11px] text-slate-400">Avg per day</p>
                        <p className="mt-0.5 text-base font-bold tabular-nums">{formatCurrency(avg, cur)}</p>
                    </div>
                </div>

                <section className="rise" style={stagger(2)}>
                    <div className="mb-2 flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-slate-500">Recent expenses</h3>
                        <Link to={`/trips/${trip.id}/expenses`} className="text-xs font-medium text-accent-700">See all</Link>
                    </div>
                    {list.length === 0 && !expenses.isLoading ? (
                        <button
                            onClick={() => openSheet()}
                            className="bg-card w-full rounded-2xl p-6 text-sm text-slate-500"
                        >
                            No expenses yet. Tap <b>+</b> to log the first one.
                        </button>
                    ) : (
                        <TransactionList items={list.slice(0, 5)} currency={cur} showDate onSelect={(t) => openSheet(t)} />
                    )}
                </section>
            </div>

            <div className="space-y-4">
                <section className="bg-card rise rounded-2xl p-4" style={stagger(3)}>
                    <div className="mb-3 flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-slate-500">Next up</h3>
                        <Link to={`/trips/${trip.id}/plans`} className="text-xs font-medium text-accent-700">Itinerary</Link>
                    </div>
                    {next.length === 0 ? (
                        <p className="text-sm text-slate-400">Nothing planned yet.</p>
                    ) : (
                        <ul className="space-y-3">
                            {next.map((p) => (
                                <li key={p.id} className="flex items-start gap-3 text-sm">
                                    <span className="text-lg">{planIcon(p.kind)}</span>
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-medium">{p.title}</span>
                                        <span className="block text-xs text-slate-400">
                                            {p.date ? format(parseISO(p.date), 'EEE d MMM') : 'Unscheduled'}
                                            {p.start_time && ` · ${p.start_time}`}
                                        </span>
                                    </span>
                                    {p.cost !== null && <span className="text-xs tabular-nums text-slate-500">{formatCurrency(p.cost, cur)}</span>}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <div className="rise" style={stagger(4)}>
                    <CategoryBreakdown items={list} currency={cur} />
                </div>
            </div>
        </div>
    )
}