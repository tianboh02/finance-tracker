import type { GExpense, Settlement } from '../types'

// Validators live in validate.ts. They are re-exported so older imports keep working.
export {
    MAX_AMOUNT, MAX_NAME, MAX_GROUP_NAME, MAX_NOTE, MAX_MEMBERS,
    validateAmount, parseShareCents, validateDate, validateName,
} from './validate'
export type { Parsed } from './validate'

export const toCents = (n: number) => Math.round(n * 100)
export const fromCents = (c: number) => c / 100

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

// Largest-remainder allocation: whole cents that always add up exactly to the total
export function allocate(totalCents: number, weights: Record<string, number>): Record<string, number> {
    const entries = Object.entries(weights).filter(([, w]) => w > 0)
    const sum = entries.reduce((s, [, w]) => s + w, 0)
    const out: Record<string, number> = {}
    if (entries.length === 0 || sum <= 0) return out

    const parts = entries.map(([id, w]) => {
        const exact = (totalCents * w) / sum
        const base = Math.floor(exact)
        return { id, base, frac: exact - base }
    })
    let left = totalCents - parts.reduce((s, p) => s + p.base, 0)
    const order = [...parts].sort((a, b) => b.frac - a.frac)
    for (const p of order) {
        if (left <= 0) break
        p.base += 1
        left--
    }
    if (left > 0) parts[0].base += left
    for (const p of parts) out[p.id] = p.base
    return out
}

// A percentage or share count. Blank means 0 (not involved). Returns null if invalid.
export function parseWeight(input: string, max = 10000): number | null {
    const s = input.trim().replace(/^(\d+),(\d{1,2})$/, '$1.$2')
    if (s === '') return 0
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return null
    const n = Number(s)
    return n > max ? null : n
}

// Display only: "jennie" becomes "Jennie". Names that already have capitals are left as typed.
export function titleName(name: string): string {
    const n = name.trim()
    if (n !== n.toLowerCase()) return n
    return n.replace(/(^|[\s'-])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase())
}

export const capFirst = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)