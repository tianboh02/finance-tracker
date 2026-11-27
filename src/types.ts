export type Transaction = {
    id: string
    amount: number
    category: string
    note: string | null
    date: string // 'YYYY-MM-DD'
}

export type TransactionInput = Omit<Transaction, 'id'> & { id?: string }

export type Budget = {
    month: string // 'YYYY-MM-01'
    amount: number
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