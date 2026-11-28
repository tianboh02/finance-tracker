import { useQuery } from '@tanstack/react-query'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { listTripExpenses } from '../api/trips'
import { formatCurrency } from '../lib/format'
import { useTripCtx } from '../lib/useTripCtx'
import type { Transaction } from '../types'
import TransactionList from '../components/TransactionList'

export default function TripExpenses() {
    const { trip, openSheet } = useTripCtx()
    const q = useQuery({ queryKey: ['trip-expenses', trip.id], queryFn: () => listTripExpenses(trip.id) })
    const list = q.data ?? []
    const total = list.reduce((s, t) => s + t.amount, 0)

    // list is newest first, so group consecutive rows by date
    const groups: [string, Transaction[]][] = []
    for (const t of list) {
        const last = groups[groups.length - 1]
        if (last && last[0] === t.date) last[1].push(t)
        else groups.push([t.date, [t]])
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="font-semibold">Expenses</h3>
                    <p className="text-sm text-slate-500">
                        {list.length} logged · {formatCurrency(total, trip.currency)}
                    </p>
                </div>
                <button onClick={() => openSheet()} className="rounded-xl bg-accent-600 px-4 py-2 text-sm font-semibold text-white">
                    + Add expense
                </button>
            </div>

            {q.isLoading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
            {q.error && <p className="text-sm text-rose-600">{(q.error as Error).message}</p>}
            {q.data && list.length === 0 && <p className="py-10 text-center text-sm text-slate-400">No expenses yet</p>}

            {groups.map(([date, items]) => {
                const dayNo = differenceInCalendarDays(parseISO(date), parseISO(trip.start_date)) + 1
                const inRange = date >= trip.start_date && date <= trip.end_date
                return (
                    <section key={date} className="space-y-2">
                        <div className="flex items-baseline justify-between text-sm">
                            <h4 className="font-medium">
                                {format(parseISO(date), 'EEE d MMM')}
                                {inRange && <span className="ml-2 text-xs text-slate-400">Day {dayNo}</span>}
                            </h4>
                            <span className="font-semibold tabular-nums">
                                {formatCurrency(items.reduce((s, t) => s + t.amount, 0), trip.currency)}
                            </span>
                        </div>
                        <TransactionList items={items} currency={trip.currency} onSelect={(t) => openSheet(t)} />
                    </section>
                )
            })}
        </div>
    )
}