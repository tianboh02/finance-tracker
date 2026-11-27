import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { format, isValid, parseISO, startOfMonth } from 'date-fns'
import { useLayout } from '../lib/useLayout'
import { listTransactions } from '../api/transactions'
import { budgetFor, listBudgets } from '../api/budgets'
import { formatMoney, monthEnd, monthStart, todayStr } from '../lib/format'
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
    const totals = useMemo(() => {
        const m: Record<string, number> = {}
        for (const t of list) m[t.date] = (m[t.date] ?? 0) + t.amount
        return m
    }, [list])

    const monthTotal = list.reduce((s, t) => s + t.amount, 0)
    const budget = budgetFor(budgets.data ?? [], from)
    const day = selected && selected >= from && selected <= to ? selected : null
    const dayItems = list.filter((t) => t.date === day)

    const goTo = (d: Date) => {
        setParams({ m: monthStart(d) }, { replace: true })
        setSelected(null)
    }

    return (
        <div className="space-y-4 p-4">
            <MonthPicker value={monthDate} onChange={goTo} />

            <div className="flex justify-between rounded-2xl bg-card px-4 py-3 text-sm shadow-sm">
                <span>Spent <b>{formatMoney(monthTotal)}</b></span>
                {budget && (
                    <span className={budget.amount - monthTotal < 0 ? 'text-red-600' : 'text-emerald-600'}>
                        {budget.amount - monthTotal < 0 ? 'Over by ' : 'Left '}
                        <b>{formatMoney(Math.abs(budget.amount - monthTotal))}</b>
                    </span>
                )}
            </div>

            <CalendarGrid monthDate={monthDate} totals={totals} selected={day} onSelect={setSelected} />

            {day && (
                <section className="space-y-2">
                    <div className="flex items-center justify-between">
                        <h2 className="font-medium">
                            {format(parseISO(day), 'EEEE d MMM')} · {formatMoney(totals[day] ?? 0)}
                        </h2>
                        <button
                            onClick={() => openSheet(undefined, day)}
                            className="rounded-full bg-indigo-600 px-3 py-1 text-sm text-white"
                        >
                            + Add
                        </button>
                    </div>
                    <TransactionList items={dayItems} onSelect={(t) => openSheet(t)} />
                </section>
            )}
        </div>
    )
}