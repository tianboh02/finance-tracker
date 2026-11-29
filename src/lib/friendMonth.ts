import { monthStart } from './format'
import type { FriendBudget } from './friendTypes'

// Same rules as monthInfo() in api/budgets.ts, but for someone else's data.
// `budgets` must be sorted newest first.
export function friendMonthInfo(budgets: FriendBudget[], month: string, home: string, hint?: string) {
    const carried = budgets.find((b) => b.month <= month)
    const asBudget = (b?: FriendBudget) => (b ? { amount: b.amount, from: b.month } : null)

    // The current month is always measured in their main currency
    if (month >= monthStart(new Date())) {
        return { currency: home, budget: carried && carried.currency === home ? asBudget(carried) : null }
    }

    // Past months keep the currency they were budgeted (or mostly spent) in
    const b = budgets.find((x) => x.month === month) ?? carried
    return { currency: b?.currency ?? hint ?? home, budget: asBudget(b) }
}

export function sumByCurrency(rows: { currency: string; total: number }[]): [string, number][] {
    const m = new Map<string, number>()
    for (const r of rows) m.set(r.currency, (m.get(r.currency) ?? 0) + r.total)
    return [...m.entries()]
}

// The currency with the largest total
export function topCurrency(rows: { currency: string; total: number }[]): string | undefined {
    return sumByCurrency(rows).sort((a, b) => b[1] - a[1])[0]?.[0]
}