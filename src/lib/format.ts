import { endOfMonth, format, startOfMonth } from 'date-fns'

const CURRENCY = 'SGD' // change if you like

const money = new Intl.NumberFormat('en-SG', { style: 'currency', currency: CURRENCY })
const short = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 })

export const formatMoney = (n: number) => money.format(n)
export const formatShort = (n: number) => short.format(n)

// Compact but readable amount for small calendar cells: $129.30, $1234.50, $12.3K
export const formatCell = (n: number) =>
    n >= 10000 ? `$${short.format(n)}` : `$${n.toFixed(2)}`

// Always local dates (never toISOString, which shifts to UTC and breaks dates)
export const toDateStr = (d: Date) => format(d, 'yyyy-MM-dd')
export const todayStr = () => toDateStr(new Date())
export const monthStart = (d: Date) => toDateStr(startOfMonth(d))
export const monthEnd = (d: Date) => toDateStr(endOfMonth(d))