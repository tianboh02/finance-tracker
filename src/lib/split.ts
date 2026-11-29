import { toDateStr } from './format'
import type { GExpense, Settlement } from '../types'

export const MAX_AMOUNT = 1_000_000_000
export const MAX_NAME = 40
export const MAX_GROUP_NAME = 60
export const MAX_NOTE = 200
export const MAX_MEMBERS = 30

export const toCents = (n: number) => Math.round(n * 100)
export const fromCents = (c: number) => c / 100

export type Parsed = { ok: true; cents: number } | { ok: false; error: string }

// Strict money input: digits with an optional dot and up to 2 decimals
export function validateAmount(input: string): Parsed {
    const s = input.trim()
    if (s === '') return { ok: false, error: 'Enter an amount' }
    if (!/^\d+(\.\d+)?$/.test(s)) return { ok: false, error: 'Use digits and a dot, like 12.50' }
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return { ok: false, error: 'Use at most 2 decimal places' }
    const cents = Math.round(Number(s) * 100)
    if (cents <= 0) return { ok: false, error: 'Amount must be above 0' }
    if (cents > MAX_AMOUNT * 100) return { ok: false, error: 'That amount is too large' }
    return { ok: true, cents }
}

// One person's share: blank means 0 (not involved). Returns cents, or null if invalid.
export function parseShareCents(input: string): number | null {
    const s = input.trim()
    if (s === '') return 0
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
    const c = Math.round(Number(s) * 100)
    return c > MAX_AMOUNT * 100 ? null : c
}

export function validateDate(d: string, futureDays = 366): string | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return 'Pick a valid date'
    const t = new Date(`${d}T00:00:00`)
    if (Number.isNaN(t.getTime()) || toDateStr(t) !== d) return 'Pick a valid date'
    if (d < '2000-01-01') return 'That date is too far in the past'
    const max = new Date()
    max.setDate(max.getDate() + futureDays)
    if (d > toDateStr(max)) return futureDays <= 1 ? "The date can't be in the future" : 'That date is too far ahead'
    return null
}

export function validateName(input: string, existing: string[], label = 'Name', max = MAX_NAME): string | null {
    const n = input.trim()
    if (!n) return `${label} can't be empty`
    if (n.length > max) return `${label} must be ${max} characters or fewer`
    if (existing.some((e) => e.trim().toLowerCase() === n.toLowerCase())) {
        return 'Someone in this group already has that name'
    }
    return null
}

// Even split to the cent. Leftover cents go to the first people in the list.
export function splitEven(amount: number, ids: string[]): Record<string, number> {
    const out: Record<string, number> = {}
    if (ids.length === 0) return out
    const total = toCents(amount)
    const base = Math.floor(total / ids.length)
    let extra = total - base * ids.length
    for (const id of ids) {
        out[id] = fromCents(base + (extra > 0 ? 1 : 0))
        if (extra > 0) extra--
    }
    return out
}

// True if the shares are an even split (they differ by at most one cent)
export function isEvenSplit(shares: { share: number }[]): boolean {
    if (shares.length <= 1) return true
    const c = shares.map((s) => toCents(s.share))
    return Math.max(...c) - Math.min(...c) <= 1
}

// Net position per member in cents: positive = is owed money, negative = owes money
export function netBalances(memberIds: string[], expenses: GExpense[], settlements: Settlement[]) {
    const net: Record<string, number> = Object.fromEntries(memberIds.map((id) => [id, 0]))
    const add = (id: string, c: number) => {
        net[id] = (net[id] ?? 0) + c
    }
    for (const e of expenses) {
        add(e.paid_by, toCents(e.amount))
        for (const s of e.shares) add(s.member_id, -toCents(s.share))
    }
    for (const s of settlements) {
        add(s.from_member, toCents(s.amount))
        add(s.to_member, -toCents(s.amount))
    }
    return net
}

export type Transfer = { from: string; to: string; amount: number }

// Fewest transfers that settle everyone
export function suggestTransfers(net: Record<string, number>): Transfer[] {
    const debtors = Object.entries(net)
        .filter(([, c]) => c < 0)
        .map(([id, c]) => ({ id, c: -c }))
        .sort((a, b) => b.c - a.c)
    const creditors = Object.entries(net)
        .filter(([, c]) => c > 0)
        .map(([id, c]) => ({ id, c }))
        .sort((a, b) => b.c - a.c)

    const out: Transfer[] = []
    let i = 0
    let j = 0
    while (i < debtors.length && j < creditors.length) {
        const pay = Math.min(debtors[i].c, creditors[j].c)
        out.push({ from: debtors[i].id, to: creditors[j].id, amount: fromCents(pay) })
        debtors[i].c -= pay
        creditors[j].c -= pay
        if (debtors[i].c === 0) i++
        if (creditors[j].c === 0) j++
    }
    return out
}