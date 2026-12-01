import { addDays, differenceInCalendarDays, getDaysInMonth, parseISO, startOfDay, subDays } from 'date-fns'
import { supabase } from '../lib/supabase'
import { HOME_CURRENCY, toDateStr } from '../lib/format'

export type Frequency = 'weekly' | 'monthly' | 'yearly'

export const FREQUENCY_LABEL: Record<Frequency, string> = {
    weekly: 'Weekly',
    monthly: 'Monthly',
    yearly: 'Yearly',
}

export type Recurring = {
    id: string
    amount: number
    currency: string
    category: string
    note: string | null
    is_private: boolean
    frequency: Frequency
    start_date: string
    end_date: string | null
    active: boolean
    last_generated: string | null
}

export type RecurringInput = {
    amount: number
    category: string
    note: string | null
    is_private: boolean
    frequency: Frequency
    start_date: string
    end_date: string | null
}

const COLS =
    'id, amount, currency, category, note, is_private, frequency, start_date, end_date, active, last_generated'

function fail(e: { message: string }): never {
    const m = e.message.toLowerCase()
    if (m.includes('failed to fetch') || m.includes('networkerror')) {
        throw new Error('Network problem. Check your connection and try again.')
    }
    throw new Error(e.message)
}

export async function listRecurring(): Promise<Recurring[]> {
    const { data, error } = await supabase
        .from('recurring_expenses')
        .select(COLS)
        .order('created_at', { ascending: true })
    if (error) fail(error)
    return ((data ?? []) as (Omit<Recurring, 'amount'> & { amount: string | number })[]).map((r) => ({
        ...r,
        amount: Number(r.amount),
    }))
}

type Extra = { currency?: string; active?: boolean; last_generated?: string | null }

export async function createRecurring(input: RecurringInput, extra: Extra = {}) {
    const { error } = await supabase
        .from('recurring_expenses')
        .insert({ currency: HOME_CURRENCY, ...input, ...extra })
    if (error) fail(error)
}

export async function updateRecurring(id: string, input: RecurringInput) {
    const { error } = await supabase.from('recurring_expenses').update(input).eq('id', id)
    if (error) fail(error)
}

// Resuming skips the paused period, so old entries are not backfilled
export async function setRecurringActive(id: string, active: boolean) {
    const patch = active
        ? { active, last_generated: toDateStr(subDays(new Date(), 1)) }
        : { active }
    const { error } = await supabase.from('recurring_expenses').update(patch).eq('id', id)
    if (error) fail(error)
}

export async function deleteRecurring(id: string) {
    const { error } = await supabase.from('recurring_expenses').delete().eq('id', id)
    if (error) fail(error)
}

// Adds every due entry that is missing. Returns how many were added.
export async function runRecurring(): Promise<number> {
    const { data, error } = await supabase.rpc('run_recurring')
    if (error) fail(error)
    return Number(data ?? 0)
}

const clampDate = (y: number, m: number, d: number) => {
    const first = new Date(y, m, 1)
    return new Date(first.getFullYear(), first.getMonth(), Math.min(d, getDaysInMonth(first)))
}

// The next date after today when this rule will add an expense (null if it has ended)
export function nextDue(r: Pick<Recurring, 'frequency' | 'start_date' | 'end_date'>): Date | null {
    const start = parseISO(r.start_date)
    const tomorrow = addDays(startOfDay(new Date()), 1)
    const base = start > tomorrow ? start : tomorrow

    let next: Date
    if (r.frequency === 'weekly') {
        next = addDays(start, Math.ceil(differenceInCalendarDays(base, start) / 7) * 7)
    } else if (r.frequency === 'monthly') {
        next = clampDate(base.getFullYear(), base.getMonth(), start.getDate())
        if (next < base) next = clampDate(base.getFullYear(), base.getMonth() + 1, start.getDate())
    } else {
        next = clampDate(base.getFullYear(), start.getMonth(), start.getDate())
        if (next < base) next = clampDate(base.getFullYear() + 1, start.getMonth(), start.getDate())
    }
    return r.end_date && toDateStr(next) > r.end_date ? null : next
}

export function monthlyEquivalent(r: Pick<Recurring, 'frequency' | 'amount'>): number {
    if (r.frequency === 'weekly') return (r.amount * 52) / 12
    if (r.frequency === 'yearly') return r.amount / 12
    return r.amount
}