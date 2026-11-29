import { supabase } from '../lib/supabase'
import type { Transaction, TransactionInput } from '../types'
import { usualKey } from '../types'
import { differenceInCalendarDays, parseISO, subDays } from 'date-fns'
import { HOME_CURRENCY, toDateStr } from '../lib/format'

export async function listTransactions(from: string, to: string): Promise<Transaction[]> {
    const { data, error } = await supabase
        .from('transactions')
        .select('id, amount, category, note, date, currency, is_private')
        .gte('date', from)
        .lte('date', to)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []).map((t) => ({ ...t, amount: Number(t.amount), currency: t.currency as string }))
}

export async function saveTransaction(t: TransactionInput) {
    const { id, ...fields } = t
    const { error } = id
        ? await supabase.from('transactions').update(fields).eq('id', id)
        : await supabase.from('transactions').insert(fields)
    if (error) throw error
}

export async function deleteTransaction(id: string) {
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) throw error
}

export async function monthlyTotals(): Promise<{ month: string; currency: string; total: number }[]> {
    const { data, error } = await supabase.from('monthly_totals').select('month, currency, total')
    if (error) throw error
    return (data ?? []).map((r) => ({
        month: r.month as string,
        currency: r.currency as string,
        total: Number(r.total),
    }))
}

export type Suggestion = {
    key: string
    name: string
    amount: number
    category: string
    note: string | null
    count: number
}

export async function suggestedUsuals(): Promise<Suggestion[]> {
    const since = toDateStr(subDays(new Date(), 90))
    const { data, error } = await supabase
        .from('transactions')
        .select('amount, category, note, date, created_at')
        .eq('currency', HOME_CURRENCY)
        .gte('date', since)
        .order('date', { ascending: false })
        .limit(500)
    if (error) throw error

    const now = new Date()
    const hour = now.getHours()

    type Group = {
        key: string
        category: string
        note: string | null
        amounts: Map<number, number>
        lastAmount: number
        count: number
        score: number
    }
    const groups = new Map<string, Group>()

    for (const r of data ?? []) {
        const amount = Number(r.amount)
        const note = (r.note as string | null)?.trim() || null
        const key = usualKey(r.category as string, note, amount)

        // recency: weight halves every 30 days
        let weight = Math.pow(0.5, differenceInCalendarDays(now, parseISO(r.date as string)) / 30)
        // time of day: boost entries logged within 2 hours of right now
        const h = new Date(r.created_at as string).getHours()
        const gap = Math.abs(h - hour)
        if (Math.min(gap, 24 - gap) <= 2) weight *= 1.5

        const g = groups.get(key)
        if (g) {
            g.count++
            g.score += weight
            g.amounts.set(amount, (g.amounts.get(amount) ?? 0) + 1)
        } else {
            // rows arrive newest first, so the first one seen is the latest
            groups.set(key, {
                key,
                category: r.category as string,
                note,
                amounts: new Map([[amount, 1]]),
                lastAmount: amount,
                count: 1,
                score: weight,
            })
        }
    }

    return [...groups.values()]
        .filter((g) => g.count >= 2)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
        .map((g) => {
            const amount = [...g.amounts.entries()].sort(
                (a, b) => b[1] - a[1] || (a[0] === g.lastAmount ? -1 : 1)
            )[0][0]
            return { key: g.key, name: g.note ?? g.category, amount, category: g.category, note: g.note, count: g.count }
        })
}
