import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { format, startOfMonth, subMonths } from 'date-fns'
import { monthlyTotals } from '../api/transactions'
import { budgetFor, listBudgets } from '../api/budgets'
import { formatMoney, monthStart } from '../lib/format'
import { stagger } from '../lib/stagger'
import AnimatedMoney from '../components/AnimatedMoney'

const MONTHS_SHOWN = 12

export default function Month() {
    const navigate = useNavigate()
    const totals = useQuery({ queryKey: ['monthly'], queryFn: monthlyTotals })
    const budgets = useQuery({ queryKey: ['budgets'], queryFn: listBudgets })

    const spentBy = new Map((totals.data ?? []).map((r) => [r.month, r.total]))
    const months = Array.from({ length: MONTHS_SHOWN }, (_, i) => subMonths(startOfMonth(new Date()), i))

    return (
        <div className="space-y-3 p-4">
            <h2 className="rise font-display text-2xl font-semibold" style={stagger(0)}>History</h2>
            {totals.error && <p className="text-sm text-rose-600">{(totals.error as Error).message}</p>}

            <div className="grid gap-3 lg:grid-cols-2">
                {months.map((d, i) => {
                    const key = monthStart(d)
                    const spent = spentBy.get(key) ?? 0
                    const budget = budgetFor(budgets.data ?? [], key)
                    const pct = budget && budget.amount > 0 ? Math.min(100, (spent / budget.amount) * 100) : 0
                    const left = budget ? budget.amount - spent : null
                    return (
                        <button
                            key={key}
                            onClick={() => navigate(`/calendar?m=${key}`)}
                            style={stagger(i + 1)}
                            className="bg-card rise w-full rounded-2xl p-4 text-left transition hover:border-slate-300 active:bg-slate-50"
                        >
                            <div className="flex items-baseline justify-between">
                                <span className="font-medium">{format(d, 'MMMM yyyy')}</span>
                                <AnimatedMoney value={spent} className="font-semibold tabular-nums" />
                            </div>
                            {budget && left !== null && (
                                <>
                                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className={`anim-grow h-full rounded-full ${left < 0 ? 'bg-rose-500' : 'bg-accent-600'}`}
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                    <p className={`mt-1 text-xs ${left < 0 ? 'text-rose-600' : 'text-slate-500'}`}>
                                        {left < 0 ? `Over by ${formatMoney(-left)}` : `${formatMoney(left)} left`} of {formatMoney(budget.amount)}
                                    </p>
                                </>
                            )}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}