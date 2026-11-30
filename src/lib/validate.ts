import { toDateStr } from './format'

export const MAX_AMOUNT = 1_000_000_000
export const MAX_NAME = 40
export const MAX_GROUP_NAME = 60
export const MAX_NOTE = 200
export const MAX_MEMBERS = 30
export const MAX_TRIP_NAME = 80
export const MAX_COUNTRY = 60
export const MAX_TITLE = 120
export const MAX_PLAN_NOTES = 1000
export const MAX_TRIP_DAYS = 365

export type Parsed = { ok: true; cents: number } | { ok: false; error: string }
export type Optional = { ok: true; value: number | null } | { ok: false; error: string }

// "12,50" is read as 12.50, so comma-decimal keyboards are not blocked
const tidy = (s: string) => s.trim().replace(/^(\d+),(\d{1,2})$/, '$1.$2')

// Strict money input: digits with an optional dot and up to 2 decimals
export function validateAmount(input: string, allowZero = false): Parsed {
    const s = tidy(input)
    if (s === '') return { ok: false, error: 'Enter an amount' }
    if (!/^\d+(\.\d+)?$/.test(s)) return { ok: false, error: 'Use digits and a dot, like 12.50' }
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return { ok: false, error: 'Use at most 2 decimal places' }
    const cents = Math.round(Number(s) * 100)
    if (cents === 0 && !allowZero) return { ok: false, error: 'Amount must be above 0' }
    if (cents > MAX_AMOUNT * 100) return { ok: false, error: 'That amount is too large' }
    return { ok: true, cents }
}

// Blank is allowed and means "none"
export function validateOptionalAmount(input: string, allowZero = false): Optional {
    if (input.trim() === '') return { ok: true, value: null }
    const r = validateAmount(input, allowZero)
    if ('error' in r) return { ok: false, error: r.error }
    return { ok: true, value: r.cents / 100 }
}

// Exchange rates need more decimals than money
export function validateRate(input: string): Optional {
    const s = tidy(input)
    if (s === '') return { ok: true, value: null }
    if (!/^\d+(\.\d{1,6})?$/.test(s)) return { ok: false, error: 'Rate: use digits and a dot, up to 6 decimals' }
    const n = Number(s)
    if (!(n > 0)) return { ok: false, error: 'Rate must be above 0' }
    if (n > MAX_AMOUNT) return { ok: false, error: 'Rate is too large' }
    return { ok: true, value: n }
}

// One person's share: blank means 0 (not involved). Returns cents, or null if invalid.
export function parseShareCents(input: string): number | null {
    const s = tidy(input)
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

export function validateText(input: string, max: number, label: string): string | null {
    const n = input.trim()
    if (!n) return `${label} can't be empty`
    if (n.length > max) return `${label} must be ${max} characters or fewer`
    return null
}

export function validateName(input: string, existing: string[], label = 'Name', max = MAX_NAME): string | null {
    const err = validateText(input, max, label)
    if (err) return err
    const n = input.trim().toLowerCase()
    if (existing.some((e) => e.trim().toLowerCase() === n)) return 'Someone in this group already has that name'
    return null
}