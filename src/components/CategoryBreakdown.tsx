import { formatCurrency, HOME_CURRENCY } from '../lib/format'
import { categoryColor, categoryIcon, type Transaction } from '../types'

export default function CategoryBreakdown({ items, currency = HOME_CURRENCY }: { items: Transaction[]; currency?: string }) {
    const total = items.reduce((s, t) => s + t.amount, 0)
    if (!total) return null

    const by = new Map<string, number>()
    for (const t of items) by.set(t.category, (by.get(t.category) ?? 0) + t.amount)
    const rows = [...by.entries()].sort((a, b) => b[1] - a[1])

    return (
        <section className="bg-card rounded-2xl p-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-500">Where it went</h2>
            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className="anim-reveal flex h-full gap-0.5">
                    {rows.map(([c, v]) => (
                        <div key={c} style={{ width: `${(v / total) * 100}%`, background: categoryColor(c) }} />
                    ))}
                </div>
            </div>
            <ul className="mt-4 space-y-3">
                {rows.map(([c, v]) => (
                    <li key={c} className="flex items-center gap-3 text-sm">
                        <span
                            className="flex h-9 w-9 items-center justify-center rounded-full text-base"
                            style={{ background: categoryColor(c) + '22' }}
                        >
                            {categoryIcon(c)}
                        </span>
                        <span className="flex-1 font-medium text-slate-700">{c}</span>
                        <span className="text-slate-400">{Math.round((v / total) * 100)}%</span>
                        <span className="min-w-20 text-right font-semibold tabular-nums">{formatCurrency(v, currency)}</span>
                    </li>
                ))}
            </ul>
        </section>
    )
}