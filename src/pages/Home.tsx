import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthProvider'
import { useLayout } from '../lib/useLayout'
import { listTransactions } from '../api/transactions'
import { budgetFor, listBudgets, setBudget } from '../api/budgets'
import { formatMoney, monthEnd, monthStart, toDateStr, todayStr } from '../lib/format'
import BudgetCard from '../components/BudgetCard'
import CategoryBreakdown from '../components/CategoryBreakdown'
import TransactionList from '../components/TransactionList'
import { Link } from 'react-router-dom'
import { useTheme } from '../lib/theme'

const greeting = () => {
    const h = new Date().getHours()
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function Home() {
    const { user, signOut } = useAuth()
    const { openSheet } = useLayout()
    const qc = useQueryClient()
    const { mode, cycle } = useTheme()

    const now = new Date()
    const from = monthStart(now)
    const to = monthEnd(now)

    const txs = useQuery({ queryKey: ['transactions', from, to], queryFn: () => listTransactions(from, to) })
    const budgets = useQuery({ queryKey: ['budgets'], queryFn: listBudgets })
    const saveBudget = useMutation({
        mutationFn: (n: number) => setBudget(from, n),
        onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
    })

    const list = txs.data ?? []
    const spent = list.reduce((s, t) => s + t.amount, 0)
    const todaySpent = list.filter((t) => t.date === todayStr()).reduce((s, t) => s + t.amount, 0)

    const dayOfMonth = now.getDate()
    const avg = spent / dayOfMonth
    const spendDays = new Set(list.map((t) => t.date))
    let noSpend = 0
    for (let d = 1; d < dayOfMonth; d++) {
        if (!spendDays.has(toDateStr(new Date(now.getFullYear(), now.getMonth(), d)))) noSpend++
    }

    const firstName = (user?.user_metadata?.full_name as string | undefined)?.split(' ')[0] ?? 'there'
    const tile = 'rounded-2xl bg-card p-3 shadow-sm'

    return (
        <div className="space-y-4 p-4">
            <header className="flex items-center justify-between">
                <div>
                    <p className="text-sm text-slate-400">{greeting()}</p>
                    <h1 className="text-2xl font-extrabold tracking-tight">{firstName} 👋</h1>
                </div>
                <div className="flex items-center gap-2">
                    <Link to="/presets" className="rounded-full bg-card px-3 py-1.5 text-xs font-medium text-slate-500 shadow-sm">
                        ★ Presets
                    </Link>
                    <button
                        onClick={cycle}
                        aria-label="Change theme"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-card text-sm shadow-sm"
                    >
                        {mode === 'system' ? '🌓' : mode === 'light' ? '☀️' : '🌙'}
                    </button>
                    <button onClick={signOut} className="rounded-full bg-card px-3 py-1.5 text-xs font-medium text-slate-500 shadow-sm">
                        Sign out
                    </button>
                </div>
            </header>

            <BudgetCard
                monthDate={now}
                spent={spent}
                budget={budgetFor(budgets.data ?? [], from)}
                onSave={(n) => saveBudget.mutateAsync(n)}
            />

            <div className="grid grid-cols-3 gap-3">
                <div className={tile}>
                    <p className="text-[11px] text-slate-400">Today</p>
                    <p className="mt-0.5 text-base font-bold tabular-nums">{formatMoney(todaySpent)}</p>
                </div>
                <div className={tile}>
                    <p className="text-[11px] text-slate-400">Daily avg</p>
                    <p className="mt-0.5 text-base font-bold tabular-nums">{formatMoney(avg)}</p>
                </div>
                <div className={tile}>
                    <p className="text-[11px] text-slate-400">No-spend days</p>
                    <p className="mt-0.5 text-base font-bold">🌿 {noSpend}</p>
                </div>
            </div>

            <CategoryBreakdown items={list} />

            <section>
                <h2 className="mb-2 text-sm font-semibold text-slate-500">Recent</h2>
                {txs.isLoading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
                {txs.error && <p className="text-sm text-rose-600">{(txs.error as Error).message}</p>}
                {txs.data && <TransactionList items={list.slice(0, 10)} showDate onSelect={(t) => openSheet(t)} />}
            </section>
        </div>
    )
}