import { supabase } from '../lib/supabase'
import type { PlanInput, Transaction, TransactionInput, Trip, TripInput, TripPlan } from '../types'

type TripRow = Omit<Trip, 'rate' | 'budget'> & { rate: string | number | null; budget: string | number | null }
const num = (v: string | number | null) => (v === null ? null : Number(v))
const toTrip = (r: TripRow): Trip => ({ ...r, rate: num(r.rate), budget: num(r.budget) })

const TRIP_COLS = 'id, name, country, flag, currency, home_currency, rate, start_date, end_date, budget'

export async function listTrips(): Promise<Trip[]> {
    const { data, error } = await supabase
        .from('trips')
        .select(TRIP_COLS)
        .order('start_date', { ascending: false })
    if (error) throw error
    return (data ?? []).map(toTrip)
}

export async function getTrip(id: string): Promise<Trip | null> {
    const { data, error } = await supabase.from('trips').select(TRIP_COLS).eq('id', id).maybeSingle()
    if (error) throw error
    return data ? toTrip(data) : null
}

export async function saveTrip(t: TripInput): Promise<string> {
    const { id, ...fields } = t
    if (id) {
        const { error } = await supabase.from('trips').update(fields).eq('id', id)
        if (error) throw error
        return id
    }
    const { data, error } = await supabase.from('trips').insert(fields).select('id').single()
    if (error) throw error
    return data.id as string
}

export async function deleteTrip(id: string) {
    const { error } = await supabase.from('trips').delete().eq('id', id)
    if (error) throw error
}

export async function tripTotals(): Promise<Record<string, number>> {
    const { data, error } = await supabase.from('trip_totals').select('trip_id, total')
    if (error) throw error
    return Object.fromEntries((data ?? []).map((r) => [r.trip_id as string, Number(r.total)]))
}

export async function listTripExpenses(tripId: string): Promise<Transaction[]> {
    const { data, error } = await supabase
        .from('trip_expenses')
        .select('id, amount, category, note, date')
        .eq('trip_id', tripId)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []).map((t) => ({ ...t, amount: Number(t.amount) }))
}

export async function saveTripExpense(t: TransactionInput & { trip_id: string }) {
    const { id, ...fields } = t
    const { error } = id
        ? await supabase.from('trip_expenses').update(fields).eq('id', id)
        : await supabase.from('trip_expenses').insert(fields)
    if (error) throw error
}

export async function deleteTripExpense(id: string) {
    const { error } = await supabase.from('trip_expenses').delete().eq('id', id)
    if (error) throw error
}

export async function listPlans(tripId: string): Promise<TripPlan[]> {
    const { data, error } = await supabase
        .from('trip_plans')
        .select('id, trip_id, kind, title, date, start_time, cost, notes, done')
        .eq('trip_id', tripId)
        .order('date', { ascending: true, nullsFirst: false })
        .order('start_time', { ascending: true, nullsFirst: true })
    if (error) throw error
    return (data ?? []).map((p) => ({ ...p, cost: p.cost === null ? null : Number(p.cost) }))
}

export async function savePlan(p: PlanInput) {
    const { id, ...fields } = p
    const { error } = id
        ? await supabase.from('trip_plans').update(fields).eq('id', id)
        : await supabase.from('trip_plans').insert(fields)
    if (error) throw error
}

export async function setPlanDone(id: string, done: boolean) {
    const { error } = await supabase.from('trip_plans').update({ done }).eq('id', id)
    if (error) throw error
}

export async function deletePlan(id: string) {
    const { error } = await supabase.from('trip_plans').delete().eq('id', id)
    if (error) throw error
}

// Optional helper for the "Get today's rate" button (units of `to` per 1 `from`)
async function getJson(url: string) {
    const r = await fetch(url, { signal: AbortSignal.timeout(6000) })
    if (!r.ok) throw new Error(String(r.status))
    return r.json()
}

const sources: ((from: string, to: string) => Promise<number>)[] = [
    async (from, to) => Number((await getJson(`https://open.er-api.com/v6/latest/${from}`))?.rates?.[to]),
    async (from, to) =>
        Number((await getJson(`https://api.frankfurter.dev/v1/latest?base=${from}&symbols=${to}`))?.rates?.[to]),
    async (from, to) =>
        Number(
            (await getJson(
                `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${from.toLowerCase()}.json`
            ))?.[from.toLowerCase()]?.[to.toLowerCase()]
        ),
]

// Units of `to` per 1 `from`, trying each source until one answers
export async function fetchRate(from: string, to: string): Promise<number> {
    for (const source of sources) {
        try {
            const v = await source(from, to)
            if (v > 0) return v
        } catch {
            // try the next source
        }
    }
    throw new Error('rate lookup failed')
}