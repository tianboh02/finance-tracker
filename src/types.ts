export type Transaction = {
    id: string
    amount: number
    category: string
    note: string | null
    date: string // 'YYYY-MM-DD'
}

export type Budget = {
    month: string // 'YYYY-MM-01'
    amount: number
}