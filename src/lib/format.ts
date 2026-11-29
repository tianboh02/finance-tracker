import { endOfMonth, format, startOfMonth } from 'date-fns'

// Live binding: set once from the user's profile, read everywhere
export let HOME_CURRENCY = 'SGD'
export function setHomeCurrency(code: string) {
    HOME_CURRENCY = code
}

const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })
const cache = new Map<string, Intl.NumberFormat>()
const fmt = (code: string) => {
    let f = cache.get(code)
    if (!f) {
        f = new Intl.NumberFormat('en-SG', { style: 'currency', currency: code })
        cache.set(code, f)
    }
    return f
}

export const formatCurrency = (n: number, code: string) => {
    try {
        return fmt(code).format(n)
    } catch {
        return `${code} ${n.toFixed(2)}`
    }
}

// Always shows the 3-letter code, e.g. "SGD 20.00". Used where a bare symbol could be ambiguous.
export const formatWithCode = (n: number, code: string) => {
    try {
        return new Intl.NumberFormat('en-SG', {
            style: 'currency',
            currency: code,
            currencyDisplay: 'code',
        }).format(n)
    } catch {
        return `${code} ${n.toFixed(2)}`
    }
}

export const currencySymbol = (code: string) => {
    try {
        return fmt(code).formatToParts(0).find((p) => p.type === 'currency')?.value ?? code
    } catch {
        return code
    }
}

export const formatMoney = (n: number) => formatCurrency(n, HOME_CURRENCY)
export const formatShort = (n: number) => short.format(n)
export const formatCell = (n: number, code: string = HOME_CURRENCY) =>
    n >= 10000
        ? `${currencySymbol(code)}${short.format(n)}`
        : `${currencySymbol(code)}${n.toFixed(2)}`

// Always local dates (toISOString shifts to UTC and breaks dates)
export const toDateStr = (d: Date) => format(d, 'yyyy-MM-dd')
export const todayStr = () => toDateStr(new Date())
export const monthStart = (d: Date) => toDateStr(startOfMonth(d))
export const monthEnd = (d: Date) => toDateStr(endOfMonth(d))