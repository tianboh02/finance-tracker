import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format, parseISO, startOfMonth, subMonths } from 'date-fns'
import { friendBudgets, friendEntries, friendTotals, listFriends } from '../api/friends'
import { describeShare } from '../lib/friendTypes'
import { friendMonthInfo, sumByCurrency, topCurrency } from '../lib/friendMonth'
import { formatCurrency, formatWithCode, monthEnd, monthStart } from '../lib/format'
import { stagger } from '../lib/stagger'
import type { Transaction } from '../types'
import AnimatedMoney from '../components/AnimatedMoney'
import CalendarGrid from '../components/CalendarGrid'
import CategoryBreakdown from '../components/CategoryBreakdown'
import FriendBudgetCard from '../components/FriendBudgetCard'
import FriendEntryList from '../components/FriendEntryList'
import Icon from '../components/Icon'
import MonthPicker from '../components/MonthPicker'

type Tab = 'overview' | 'calendar' | 'history'
const live = { refetchOnWindowFocus: true, refetchInterval: 30_000 }
const MONTHS = 12

export default function FriendView() {
    const { id = '' } = useParams()
    const [tab, setTab] = useState<Tab>('overview')
    const [month, setMonth] = useState(() => startOfMonth(new Date()))
    const [day, setDay] = useState<string | null>(null)

    const friends = useQuery({ queryKey: ['friends'], queryFn: listFriends, ...live })
    const friend = friends.data?.find((f) => f.id === id)
    const share = friend?.they_share ?? null
    const full = share?.level === 'full'
    const shareKey = share ? `${share.level}-${share.history}-${share.from_date}` : 'none'

    const nowKey = monthStart(new Date())
    const histFrom = monthStart(subMonths(new Date(), MONTHS - 1))
    const minKey = share ? monthStart(parseISO(share.from_date)) : nowKey
    const key = monthStart(month)

    const budgetsQ = useQuery({
        queryKey: ['f', id, 'budgets', shareKey],
        queryFn: () => friendBudgets(id),
        enabled: !!share,
        ...live,
    })
    const totalsQ = useQuery({
        queryKey: ['f', id, 'totals', shareKey],
        queryFn: () => friendTotals(id, histFrom, monthEnd(new Date())),
        enabled: !!share,
        ...live,
    })
    const entriesQ = useQuery({
        queryKey: ['f', id, 'entries', shareKey, key],
        queryFn: () => friendEntries(id, key, monthEnd(month)),
        enabled: full,
        ...live,
    })

    if (friends.isLoading) return <p className="p-8 text-center text-sm text-slate-400">Loading…</p>
    if (friends.error) {
        return <p className="p-8 text-center text-sm text-rose-600">{(friends.error as Error).message}</p>
    }
    if (!friend) {
        return (
            <div className="p-8 text-center">
                <p className="font-semibold">Friend not found</p>
                <Link to="/friends" className="mt-2 inline-block text-sm font-medium text-accent-700">Back to friends</Link>
            </div>
        )
    }

    const back = (
        <Link to="/friends" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Icon name="back" className="h-4 w-4" />
            All friends
        </Link>
    )

    if (!share) {
        return (
            <div className="mx-auto max-w-3xl space-y-4 p-4">
                {back}
                <div className="bg-card rounded-2xl p-8 text-center">
                    <p className="font-semibold">{friend.name} isn't sharing their spending with you</p>
                    <p className="mt-1 text-sm text-slate-500">
                        They may have turned sharing off. You can ask them to share it again.
                    </p>
                </div>
            </div>
        )
    }

    const budgets = [...(budgetsQ.data ?? [])].sort((a, b) => b.month.localeCompare(a.month))
    const rows = totalsQ.data ?? []

    const infoFor = (k: string) => {
        const r = rows.filter((x) => x.month === k)
        const info = friendMonthInfo(budgets, k, friend.currency, topCurrency(r))
        const counted = r.filter((x) => x.currency === info.currency)
        return {
            ...info,
            counted,
            spent: counted.reduce((s, x) => s + x.total, 0),
            others: sumByCurrency(r.filter((x) => x.currency !== info.currency)),
        }
    }

    const m = infoFor(key)
    const cur = m.currency

    // Category totals shaped like entries, so the shared breakdown component can draw them
    const byCat = new Map<string, number>()
    for (const r of m.counted) byCat.set(r.category, (byCat.get(r.category) ?? 0) + r.total)
    const categoryItems: Transaction[] = [...byCat].map(([category, amount]) => ({
        id: category, amount, category, note: null, date: key,
    }))

    const entries = entriesQ.data ?? []
    const dayTotals: Record<string, number> = {}
    for (const e of entries) {
        if (e.currency === cur) dayTotals[e.date] = (dayTotals[e.date] ?? 0) + e.amount
    }
    const selected = day && day >= key && day <= monthEnd(month) ? day : null

    const goTo = (d: Date) => {
        const k = monthStart(d)
        if (k > nowKey || k < minKey || k < histFrom) return
        setMonth(startOfMonth(d))
        setDay(null)
    }

    const active: Tab = tab === 'calendar' && !full ? 'overview' : tab
    const tabs: { id: Tab; label: string }[] = [
        { id: 'overview', label: 'Overview' },
        ...(full ? [{ id: 'calendar' as const, label: 'Calendar' }] : []),
        { id: 'history', label: 'History' },
    ]
    const seg = (t: Tab) =>
        `flex-1 rounded-lg py-2 text-sm font-medium transition ${active === t ? 'bg-accent-600 text-white' : 'text-slate-500'
        }`

    const notCounted = (list: [string, number][]) =>
        list.length > 0 && (
            <p className="rounded-xl bg-slate-100 px-4 py-3 text-xs text-slate-500">
                Also logged: {list.map(([c, t]) => formatWithCode(t, c)).join(', ')} (not counted in these totals)
            </p>
        )

    const historyMonths = Array.from({ length: MONTHS }, (_, i) => monthStart(subMonths(new Date(), i))).filter(
        (k) => k >= minKey
    )

    return (
        <div className="mx-auto max-w-3xl space-y-4 p-4">
            {back}

            <div className="rise" style={stagger(0)}>
                <h2 className="font-display text-2xl font-semibold">{friend.name}'s spending</h2>
                <p className="text-sm text-slate-500">
                    {describeShare(share.level, share.history, share.from_date)} · view only
                </p>
            </div>

            <div className="bg-card rise flex gap-1 rounded-xl p-1" style={stagger(1)}>
                {tabs.map((t) => (
                    <button key={t.id} className={seg(t.id)} onClick={() => setTab(t.id)}>
                        {t.label}
                    </button>
                ))}
            </div>

            {(totalsQ.error || budgetsQ.error || entriesQ.error) && (
                <p className="text-sm text-rose-600">
                    {((totalsQ.error || budgetsQ.error || entriesQ.error) as Error).message}
                </p>
            )}
            {totalsQ.isLoading && <p className="py-4 text-center text-sm text-slate-400">Loading…</p>}

            {active === 'overview' && (
                <div className="space-y-4">
                    <MonthPicker value={month} onChange={goTo} />
                    <FriendBudgetCard monthDate={month} spent={m.spent} currency={cur} budget={m.budget} />
                    {notCounted(m.others)}
                    <CategoryBreakdown items={categoryItems} currency={cur} />
                    {full && (
                        <section>
                            <h3 className="mb-2 text-sm font-semibold text-slate-500">Entries this month</h3>
                            <FriendEntryList items={entries.slice(0, 15)} countedCurrency={cur} showDate />
                        </section>
                    )}
                </div>
            )}

            {active === 'calendar' && full && (
                <div className="space-y-4">
                    <MonthPicker value={month} onChange={goTo} />
                    <div className="bg-card flex justify-between rounded-xl px-4 py-3 text-sm">
                        <span>Spent <AnimatedMoney value={m.spent} currency={cur} className="font-semibold" /></span>
                        {m.budget && (
                            <span className={m.budget.amount - m.spent < 0 ? 'text-rose-600' : 'text-accent-700'}>
                                {m.budget.amount - m.spent < 0 ? 'Over by ' : 'Left '}
                                <AnimatedMoney value={Math.abs(m.budget.amount - m.spent)} currency={cur} className="font-semibold" />
                            </span>
                        )}
                    </div>
                    {notCounted(m.others)}
                    <CalendarGrid monthDate={month} totals={dayTotals} selected={selected} onSelect={setDay} currency={cur} />
                    {selected && (
                        <section className="space-y-2">
                            <h3 className="font-medium">
                                {format(parseISO(selected), 'EEEE d MMM')} · {formatCurrency(dayTotals[selected] ?? 0, cur)}
                            </h3>
                            <FriendEntryList items={entries.filter((e) => e.date === selected)} countedCurrency={cur} />
                        </section>
                    )}
                </div>
            )}

            {active === 'history' && (
                <div className="grid gap-3 lg:grid-cols-2">
                    {historyMonths.map((k, i) => {
                        const h = infoFor(k)
                        const pct = h.budget && h.budget.amount > 0 ? Math.min(100, (h.spent / h.budget.amount) * 100) : 0
                        const left = h.budget ? h.budget.amount - h.spent : null
                        return (
                            <button
                                key={k}
                                onClick={() => {
                                    setMonth(parseISO(k))
                                    setDay(null)
                                    setTab('overview')
                                }}
                                style={stagger(i)}
                                className="bg-card rise w-full rounded-2xl p-4 text-left transition hover:border-slate-300"
                            >
                                <div className="flex items-baseline justify-between">
                                    <span className="font-medium">{format(parseISO(k), 'MMMM yyyy')}</span>
                                    <span className="font-semibold tabular-nums">{formatCurrency(h.spent, h.currency)}</span>
                                </div>
                                {h.budget && left !== null && (
                                    <>
                                        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                                            <div
                                                className={`anim-grow h-full rounded-full ${left < 0 ? 'bg-rose-500' : 'bg-accent-600'}`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                        <p className={`mt-1 text-xs ${left < 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                                            {left < 0
                                                ? `Over by ${formatCurrency(-left, h.currency)}`
                                                : `${formatCurrency(left, h.currency)} left`}{' '}
                                            of {formatCurrency(h.budget.amount, h.currency)}
                                        </p>
                                    </>
                                )}
                                {h.others.length > 0 && (
                                    <p className="mt-1 text-xs text-slate-400">
                                        Also logged: {h.others.map(([c, t]) => formatWithCode(t, c)).join(', ')} (not counted)
                                    </p>
                                )}
                            </button>
                        )
                    })}
                </div>
            )}

            <p className="pb-2 text-center text-xs text-slate-400">
                You are viewing {friend.name}'s spending. You can't change anything here.
            </p>
        </div>
    )
}