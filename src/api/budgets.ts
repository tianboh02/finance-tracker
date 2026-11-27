import { supabase } from '../lib/supabase'
import type { Budget } from '../types'

export async function listBudgets(): Promise<Budget[]> {
    const { data, error } = await supabase
        .from('budgets')
        .select('month, amount')
        .order('month', { ascending: false })
    if (error) throw error
    return (data ?? []).map((b) => ({ month: b.month, amount: Number(b.amount) }))
}

export async function setBudget(month: string, amount: number) {
    const { error } = await supabase
        .from('budgets')
        .upsert({ month, amount }, { onConflict: 'user_id,month' })
    if (error) throw error
}

// A month with no budget of its own inherits the most recent earlier one,
// so you don't have to re-enter it every month. `budgets` must be sorted newest first.
export function budgetFor(budgets: Budget[], month: string) {
    const b = budgets.find((x) => x.month <= month)
    return b ? { amount: b.amount, from: b.month } : null
}