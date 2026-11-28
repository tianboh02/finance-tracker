import { endOfMonth, format, startOfMonth } from 'date-fns'

export const HOME_CURRENCY = 'SGD' // change if you like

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
export const currencySymbol = (code: string) => {
    try {
        return fmt(code).formatToParts(0).find((p) => p.type === 'currency')?.value ?? code
    } catch {
        return code
    }
}

export const formatMoney = (n: number) => formatCurrency(n, HOME_CURRENCY)
export const formatShort = (n: number) => short.format(n)
export const formatCell = (n: number) => (n >= 10000 ? `$${short.format(n)}` : `$${n.toFixed(2)}`)

// Always local dates (toISOString shifts to UTC and breaks dates)
export const toDateStr = (d: Date) => format(d, 'yyyy-MM-dd')
export const todayStr = () => toDateStr(new Date())
export const monthStart = (d: Date) => toDateStr(startOfMonth(d))
export const monthEnd = (d: Date) => toDateStr(endOfMonth(d))