import { supabase } from '../lib/supabase'
import { HOME_CURRENCY, monthStart } from '../lib/format'
import type { Budget } from '../types'

export async function listBudgets(): Promise<Budget[]> {
    const { data, error } = await supabase
        .from('budgets')
        .select('month, amount, currency')
        .order('month', { ascending: false })
    if (error) throw error
    return (data ?? []).map((b) => ({
        month: b.month as string,
        amount: Number(b.amount),
        currency: b.currency as string,
    }))
}

export async function setBudget(month: string, amount: number, currency: string) {
    const { error } = await supabase
        .from('budgets')
        .upsert({ month, amount, currency }, { onConflict: 'user_id,month' })
    if (error) throw error
}

// The currency used the most among a list of entries
export function dominantCurrency(items: { currency?: string }[]): string | undefined {
    const n = new Map<string, number>()
    for (const i of items) if (i.currency) n.set(i.currency, (n.get(i.currency) ?? 0) + 1)
    return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
}

// Which currency a month is measured in, and its budget (if any).
// `budgets` must be sorted newest first.
export function monthInfo(budgets: Budget[], month: string, hint?: string) {
    const carried = budgets.find((b) => b.month <= month)
    const asBudget = (b: Budget | undefined | null) =>
        b ? { amount: b.amount, from: b.month } : null

    // Current and future months always use the main currency
    if (month >= monthStart(new Date())) {
        return {
            currency: HOME_CURRENCY,
            budget: carried && carried.currency === HOME_CURRENCY ? asBudget(carried) : null,
        }
    }

    // Past months keep the currency they were budgeted (or mostly logged) in
    const own = budgets.find((b) => b.month === month)
    const b = own ?? carried ?? null
    return { currency: b?.currency ?? hint ?? HOME_CURRENCY, budget: asBudget(b) }
}