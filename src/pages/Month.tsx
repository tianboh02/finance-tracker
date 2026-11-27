import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { format, startOfMonth, subMonths } from 'date-fns'
import { monthlyTotals } from '../api/transactions'
import { budgetFor, listBudgets } from '../api/budgets'
import { formatMoney, monthStart } from '../lib/format'

const MONTHS_SHOWN = 12

export default function Month() {
    const navigate = useNavigate()
    const totals = useQuery({ queryKey: ['monthly'], queryFn: monthlyTotals })
    const budgets = useQuery({ queryKey: ['budgets'], queryFn: listBudgets })

    const spentBy = new Map((totals.data ?? []).map((r) => [r.month, r.total]))
    const months = Array.from({ length: MONTHS_SHOWN }, (_, i) => subMonths(startOfMonth(new Date()), i))

    return (
        <div className="space-y-3 p-4">
            <h1 className="text-xl font-semibold">History</h1>
            {totals.error && <p className="text-sm text-red-600">{(totals.error as Error).message}</p>}

            {months.map((d) => {
                const key = monthStart(d)
                const spent = spentBy.get(key) ?? 0
                const budget = budgetFor(budgets.data ?? [], key)
                const pct = budget && budget.amount > 0 ? Math.min(100, (spent / budget.amount) * 100) : 0
                const left = budget ? budget.amount - spent : null
                return (
                    <button
                        key={key}
                        onClick={() => navigate(`/calendar?m=${key}`)}
                        className="w-full rounded-2xl bg-card p-4 text-left shadow-sm active:bg-slate-50"
                    >
                        <div className="flex items-baseline justify-between">
                            <span className="font-medium">{format(d, 'MMMM yyyy')}</span>
                            <span className="font-semibold">{formatMoney(spent)}</span>
                        </div>
                        {budget && (
                            <>
                                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                                    <div
                                        className={`h-full ${left! < 0 ? 'bg-red-500' : 'bg-emerald-500'}`}
                                        style={{ width: `${pct}%` }}
                                    />
                                </div>
                                <p className={`mt-1 text-xs ${left! < 0 ? 'text-red-600' : 'text-slate-500'}`}>
                                    {left! < 0 ? `Over by ${formatMoney(-left!)}` : `${formatMoney(left!)} left`} of{' '}
                                    {formatMoney(budget.amount)}
                                </p>
                            </>
                        )}
                    </button>
                )
            })}
        </div>
    )
}