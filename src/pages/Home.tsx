import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLayout } from '../lib/useLayout'
import { listTransactions } from '../api/transactions'
import { listBudgets, monthInfo, setBudget } from '../api/budgets'
import { HOME_CURRENCY, monthEnd, monthStart, toDateStr, todayStr } from '../lib/format'
import { stagger } from '../lib/stagger'
import AnimatedMoney from '../components/AnimatedMoney'
import BudgetCard from '../components/BudgetCard'
import CategoryBreakdown from '../components/CategoryBreakdown'
import TransactionList from '../components/TransactionList'
import TravelBanner from '../components/TravelBanner'

export default function Home() {
    const { openSheet } = useLayout()
    const qc = useQueryClient()

    const now = new Date()
    const from = monthStart(now)
    const to = monthEnd(now)

    const txs = useQuery({ queryKey: ['transactions', from, to], queryFn: () => listTransactions(from, to) })
    const budgets = useQuery({ queryKey: ['budgets'], queryFn: listBudgets })
    const saveBudget = useMutation({
        mutationFn: (n: number) => setBudget(from, n, HOME_CURRENCY),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
    })

    const list = txs.data ?? []
    const info = monthInfo(budgets.data ?? [], from)
    const counted = list.filter((t) => (t.currency ?? info.currency) === info.currency)
    const excluded = list.length - counted.length

    const spent = counted.reduce((s, t) => s + t.amount, 0)
    const todaySpent = counted.filter((t) => t.date === todayStr()).reduce((s, t) => s + t.amount, 0)

    const dayOfMonth = now.getDate()
    const avg = spent / dayOfMonth
    const spendDays = new Set(counted.map((t) => t.date))
    let noSpend = 0
    for (let d = 1; d < dayOfMonth; d++) {
        if (!spendDays.has(toDateStr(new Date(now.getFullYear(), now.getMonth(), d)))) noSpend++
    }

    const tile = 'bg-card rounded-xl p-3'

    return (
        <div className="space-y-4 p-4">
            <TravelBanner />

            <div className="grid gap-4 lg:grid-cols-3">
                <div className="space-y-4 lg:col-span-2">
                    <div className="rise" style={stagger(0)}>
                        <BudgetCard
                            monthDate={now}
                            spent={spent}
                            budget={info.budget}
                            onSave={(n) => saveBudget.mutateAsync(n)}
                        />
                    </div>

                    {excluded > 0 && (
                        <p className="rise rounded-xl bg-slate-100 px-4 py-3 text-xs text-slate-500" style={stagger(1)}>
                            {excluded} {excluded === 1 ? 'entry' : 'entries'} this month {excluded === 1 ? 'is' : 'are'} in
                            another currency and not counted in these totals. They are still listed below.
                        </p>
                    )}

                    <div className="rise grid grid-cols-3 gap-3" style={stagger(1)}>
                        <div className={tile}>
                            <p className="text-[11px] text-slate-400">Today</p>
                            <AnimatedMoney value={todaySpent} className="mt-0.5 block text-base font-bold tabular-nums" />
                        </div>
                        <div className={tile}>
                            <p className="text-[11px] text-slate-400">Daily avg</p>
                            <AnimatedMoney value={avg} className="mt-0.5 block text-base font-bold tabular-nums" />
                        </div>
                        <div className={tile}>
                            <p className="text-[11px] text-slate-400">No-spend days</p>
                            <p className="mt-0.5 text-base font-bold tabular-nums">{noSpend}</p>
                        </div>
                    </div>

                    <section className="rise" style={stagger(2)}>
                        <div className="mb-2 flex items-center justify-between">
                            <h2 className="text-sm font-semibold text-slate-500">Recent</h2>
                            <div className="flex items-center gap-4">
                                <Link to="/recurring" className="text-xs font-medium text-accent-700">Recurring</Link>
                                <Link to="/presets" className="text-xs font-medium text-accent-700">Presets</Link>
                            </div>
                        </div>
                        {txs.isLoading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
                        {txs.error && <p className="text-sm text-rose-600">{(txs.error as Error).message}</p>}
                        {txs.data && (
                            <TransactionList
                                items={list.slice(0, 10)}
                                countedCurrency={info.currency}
                                showDate
                                onSelect={(t) => openSheet(t)}
                            />
                        )}
                    </section>
                </div>

                <div className="rise" style={stagger(3)}>
                    <CategoryBreakdown items={counted} currency={info.currency} />
                </div>
            </div>
        </div>
    )
}