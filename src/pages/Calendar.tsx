import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { format, isValid, parseISO, startOfMonth } from 'date-fns'
import { useLayout } from '../lib/useLayout'
import { listTransactions } from '../api/transactions'
import { dominantCurrency, listBudgets, monthInfo } from '../api/budgets'
import { formatCurrency, monthEnd, monthStart, todayStr } from '../lib/format'
import { stagger } from '../lib/stagger'
import AnimatedMoney from '../components/AnimatedMoney'
import MonthPicker from '../components/MonthPicker'
import CalendarGrid from '../components/CalendarGrid'
import TransactionList from '../components/TransactionList'

export default function Calendar() {
    const [params, setParams] = useSearchParams()
    const { openSheet } = useLayout()
    const [selected, setSelected] = useState<string | null>(todayStr())

    const raw = params.get('m')
    const parsed = raw ? parseISO(raw) : new Date()
    const monthDate = startOfMonth(isValid(parsed) ? parsed : new Date())
    const from = monthStart(monthDate)
    const to = monthEnd(monthDate)

    const txs = useQuery({ queryKey: ['transactions', from, to], queryFn: () => listTransactions(from, to) })
    const budgets = useQuery({ queryKey: ['budgets'], queryFn: listBudgets })

    const list = txs.data ?? []
    const info = monthInfo(budgets.data ?? [], from, dominantCurrency(list))
    const cur = info.currency
    const counted = useMemo(() => list.filter((t) => (t.currency ?? cur) === cur), [list, cur])
    const excluded = list.length - counted.length

    const totals = useMemo(() => {
        const m: Record<string, number> = {}
        for (const t of counted) m[t.date] = (m[t.date] ?? 0) + t.amount
        return m
    }, [counted])

    const monthTotal = counted.reduce((s, t) => s + t.amount, 0)
    const budget = info.budget
    const day = selected && selected >= from && selected <= to ? selected : null
    const dayItems = list.filter((t) => t.date === day)

    const goTo = (d: Date) => {
        setParams({ m: monthStart(d) }, { replace: true })
        setSelected(null)
    }

    return (
        <div className="space-y-4 p-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6 lg:space-y-0">
            <div className="space-y-4">
                <div className="rise" style={stagger(0)}>
                    <MonthPicker value={monthDate} onChange={goTo} />
                </div>

                <div className="bg-card rise flex justify-between rounded-xl px-4 py-3 text-sm" style={stagger(1)}>
                    <span>Spent <AnimatedMoney value={monthTotal} currency={cur} className="font-semibold" /></span>
                    {budget && (
                        <span className={budget.amount - monthTotal < 0 ? 'text-rose-600' : 'text-accent-700'}>
                            {budget.amount - monthTotal < 0 ? 'Over by ' : 'Left '}
                            <AnimatedMoney value={Math.abs(budget.amount - monthTotal)} currency={cur} className="font-semibold" />
                        </span>
                    )}
                </div>

                {excluded > 0 && (
                    <p className="rounded-xl bg-slate-100 px-4 py-3 text-xs text-slate-500">
                        {excluded} {excluded === 1 ? 'entry' : 'entries'} in another currency {excluded === 1 ? 'is' : 'are'} not
                        counted in this month's totals. Open a day to see them.
                    </p>
                )}

                <div className="rise" style={stagger(2)}>
                    <CalendarGrid monthDate={monthDate} totals={totals} selected={day} onSelect={setSelected} currency={cur} />
                </div>
            </div>

            {day && (
                <section className="rise space-y-2 lg:sticky lg:top-4" style={stagger(3)}>
                    <div className="flex items-center justify-between">
                        <h2 className="font-medium">
                            {format(parseISO(day), 'EEEE d MMM')} · {formatCurrency(totals[day] ?? 0, cur)}
                        </h2>
                        <button
                            onClick={() => openSheet(undefined, day)}
                            className="rounded-full bg-accent-600 px-3 py-1 text-sm font-medium text-white"
                        >
                            + Add
                        </button>
                    </div>
                    <TransactionList items={dayItems} countedCurrency={cur} onSelect={(t) => openSheet(t)} />
                </section>
            )}
        </div>
    )
}