import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { format, startOfMonth, subMonths } from 'date-fns'
import { monthlyTotals } from '../api/transactions'
import { listBudgets, monthInfo } from '../api/budgets'
import { formatCurrency, monthStart } from '../lib/format'
import { stagger } from '../lib/stagger'
import AnimatedMoney from '../components/AnimatedMoney'

const MONTHS_SHOWN = 12

export default function History() {
    const navigate = useNavigate()
    const totals = useQuery({ queryKey: ['monthly'], queryFn: monthlyTotals })
    const budgets = useQuery({ queryKey: ['budgets'], queryFn: listBudgets })

    const rowsBy = new Map<string, { currency: string; total: number }[]>()
    for (const r of totals.data ?? []) rowsBy.set(r.month, [...(rowsBy.get(r.month) ?? []), r])
    const months = Array.from({ length: MONTHS_SHOWN }, (_, i) => subMonths(startOfMonth(new Date()), i))

    return (
        <div className="space-y-3 p-4">
            <h2 className="rise font-display text-2xl font-semibold" style={stagger(0)}>History</h2>
            {totals.error && <p className="text-sm text-rose-600">{(totals.error as Error).message}</p>}

            <div className="grid gap-3 lg:grid-cols-2">
                {months.map((d, i) => {
                    const key = monthStart(d)
                    const rows = rowsBy.get(key) ?? []
                    const hint = [...rows].sort((a, b) => b.total - a.total)[0]?.currency
                    const info = monthInfo(budgets.data ?? [], key, hint)
                    const cur = info.currency
                    const budget = info.budget
                    const spent = rows.find((r) => r.currency === cur)?.total ?? 0
                    const others = rows.filter((r) => r.currency !== cur)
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
                                <AnimatedMoney value={spent} currency={cur} className="font-semibold tabular-nums" />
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
                                        {left < 0
                                            ? `Over by ${formatCurrency(-left, cur)}`
                                            : `${formatCurrency(left, cur)} left`}{' '}
                                        of {formatCurrency(budget.amount, cur)}
                                    </p>
                                </>
                            )}
                            {others.length > 0 && (
                                <p className="mt-1 text-xs text-slate-400">
                                    Also logged: {others.map((o) => formatCurrency(o.total, o.currency)).join(', ')} (not counted)
                                </p>
                            )}
                        </button>
                    )
                })}
            </div>
        </div>
    )
}