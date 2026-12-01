export type Transaction = {
    id: string
    amount: number
    currency?: string // set on personal entries; trip expenses use the trip's currency
    is_private?: boolean // true = hidden from friends
    category: string
    note: string | null
    date: string // 'YYYY-MM-DD'
}

export type TransactionInput = Omit<Transaction, 'id'> & { id?: string }

export type Budget = {
    month: string // 'YYYY-MM-01'
    amount: number
    currency: string
}

export const CATEGORIES = [
    { name: 'Food', icon: '🍜', color: '#f97316' },
    { name: 'Transport', icon: '🚌', color: '#0ea5e9' },
    { name: 'Shopping', icon: '🛍️', color: '#ec4899' },
    { name: 'Bills', icon: '🧾', color: '#64748b' },
    { name: 'Entertainment', icon: '🎮', color: '#8b5cf6' },
    { name: 'Health', icon: '💊', color: '#10b981' },
    { name: 'Other', icon: '📦', color: '#a1a1aa' },
]

export const categoryIcon = (name: string) =>
    CATEGORIES.find((c) => c.name === name)?.icon ?? '📦'

export const categoryColor = (name: string) =>
    CATEGORIES.find((c) => c.name === name)?.color ?? '#a1a1aa'

// Identifies a "habit" so presets and suggestions can be matched up
export const usualKey = (category: string, note: string | null, amount: number | null) =>
    note?.trim() ? `${category}|${note.trim().toLowerCase()}` : `${category}|#${amount}`

export type TripExpense = Transaction

export type Trip = {
    id: string
    home_currency: string // the main currency this trip's rate is measured against
    name: string
    country: string
    flag: string
    currency: string
    rate: number | null // units of trip currency per 1 unit of home currency
    start_date: string
    end_date: string
    budget: number | null // in trip currency
}
export type TripInput = Omit<Trip, 'id'> & { id?: string }

export type PlanInput = {
    id?: string
    trip_id: string
    kind: string
    title: string
    date: string | null
    start_time: string | null
    cost: number | null
    notes: string | null
}
export type TripPlan = PlanInput & { id: string; done: boolean }

export const PLAN_KINDS = [
    { name: 'Flight', icon: '✈️' },
    { name: 'Stay', icon: '🏨' },
    { name: 'Activity', icon: '🎟️' },
    { name: 'Food', icon: '🍜' },
    { name: 'Transport', icon: '🚆' },
    { name: 'Other', icon: '📌' },
]
export const planIcon = (kind: string) => PLAN_KINDS.find((k) => k.name === kind)?.icon ?? '📌'

// [country, flag, currency]
export const DESTINATIONS: [string, string, string][] = [
    ['Japan', '🇯🇵', 'JPY'], ['South Korea', '🇰🇷', 'KRW'], ['China', '🇨🇳', 'CNY'],
    ['Hong Kong', '🇭🇰', 'HKD'], ['Taiwan', '🇹🇼', 'TWD'], ['Thailand', '🇹🇭', 'THB'],
    ['Vietnam', '🇻🇳', 'VND'], ['Malaysia', '🇲🇾', 'MYR'], ['Indonesia', '🇮🇩', 'IDR'],
    ['Philippines', '🇵🇭', 'PHP'], ['Cambodia', '🇰🇭', 'KHR'], ['India', '🇮🇳', 'INR'],
    ['Sri Lanka', '🇱🇰', 'LKR'], ['Maldives', '🇲🇻', 'MVR'], ['Nepal', '🇳🇵', 'NPR'],
    ['United Arab Emirates', '🇦🇪', 'AED'], ['Turkey', '🇹🇷', 'TRY'], ['Egypt', '🇪🇬', 'EGP'],
    ['South Africa', '🇿🇦', 'ZAR'], ['United Kingdom', '🇬🇧', 'GBP'], ['Ireland', '🇮🇪', 'EUR'],
    ['France', '🇫🇷', 'EUR'], ['Germany', '🇩🇪', 'EUR'], ['Italy', '🇮🇹', 'EUR'],
    ['Spain', '🇪🇸', 'EUR'], ['Portugal', '🇵🇹', 'EUR'], ['Netherlands', '🇳🇱', 'EUR'],
    ['Switzerland', '🇨🇭', 'CHF'], ['Austria', '🇦🇹', 'EUR'], ['Czech Republic', '🇨🇿', 'CZK'],
    ['Greece', '🇬🇷', 'EUR'], ['Iceland', '🇮🇸', 'ISK'], ['Norway', '🇳🇴', 'NOK'],
    ['Sweden', '🇸🇪', 'SEK'], ['Denmark', '🇩🇰', 'DKK'], ['Finland', '🇫🇮', 'EUR'],
    ['United States', '🇺🇸', 'USD'], ['Canada', '🇨🇦', 'CAD'], ['Mexico', '🇲🇽', 'MXN'],
    ['Brazil', '🇧🇷', 'BRL'], ['Australia', '🇦🇺', 'AUD'], ['New Zealand', '🇳🇿', 'NZD'],
    ['Singapore', '🇸🇬', 'SGD'], ['Brunei', '🇧🇳', 'BND'], ['Laos', '🇱🇦', 'LAK'],
    ['Poland', '🇵🇱', 'PLN'], ['Hungary', '🇭🇺', 'HUF'], ['Morocco', '🇲🇦', 'MAD'],
]

export const COUNTRIES = [...DESTINATIONS].sort((a, b) => a[0].localeCompare(b[0]))

export const CURRENCIES = [...new Set(DESTINATIONS.map((d) => d[2]))].sort()

export const currencyName = (code: string) => {
    try {
        return new Intl.DisplayNames(['en'], { type: 'currency' }).of(code) ?? code
    } catch {
        return code
    }
}


export type Group = {
    id: string
    name: string
    currency: string
    invite_code: string
    created_by: string
    members: number
}
export type Member = { id: string; user_id: string | null; name: string }
export type GShare = { member_id: string; share: number }
export type GExpense = {
    id: string
    paid_by: string
    amount: number
    note: string | null
    date: string
    shares: GShare[]
}
export type Settlement = {
    id: string
    from_member: string
    to_member: string
    amount: number
    date: string
    created_by?: string | null
}

export type GroupExpenseInput = {
    id?: string
    group_id: string
    paid_by: string
    amount: number
    note: string | null
    date: string
    shares: Record<string, number>
}
export type Preview = {
    id: string
    name: string
    currency: string
    member: boolean
    guests: { id: string; name: string }[]
}