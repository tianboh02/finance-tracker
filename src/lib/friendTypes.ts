import { format, parseISO } from 'date-fns'

export type Level = 'summary' | 'full'
export type History = 'from_now' | 'three_months' | 'all'

// What a friend shares with me (from_date = the earliest date I can see)
export type TheyShare = { level: Level; history: History; from_date: string }
// What I share with a friend
export type IShare = { level: Level; history: History; since: string }

export type Friend = {
    id: string
    name: string
    currency: string
    since: string
    they_share: TheyShare | null
    i_share: IShare | null
}

export type Invite = { id: string; code: string; expires_at: string; uses: number; max_uses: number }
export type InviteStatus = 'ok' | 'invalid' | 'expired' | 'used' | 'revoked' | 'self' | 'already_friends' | 'full'
export type InvitePreview = { status: InviteStatus; name: string | null }

export type FriendBudget = { month: string; amount: number; currency: string }
export type FriendEntry = {
    id: string
    amount: number
    category: string
    note: string | null
    date: string
    currency: string
}
export type FriendTotal = { month: string; currency: string; category: string; total: number }

export const LEVEL_OPTIONS: { value: Level; label: string; text: string }[] = [
    { value: 'summary', label: 'Summary', text: 'Budget, total spent and category totals. No individual entries.' },
    { value: 'full', label: 'Full', text: 'Every entry with its note, plus a daily calendar.' },
]

export const HISTORY_OPTIONS: { value: History; label: string; text: string }[] = [
    { value: 'from_now', label: 'From this month', text: 'This month onwards. Earlier history stays hidden.' },
    { value: 'three_months', label: 'Last 3 months', text: 'The current month and the two before it.' },
    { value: 'all', label: 'Everything', text: 'All history, including past months.' },
]

export function describeShare(level: Level, history: History, fromDate?: string): string {
    const l = level === 'full' ? 'Full' : 'Summary'
    const h =
        history === 'all'
            ? 'all history'
            : history === 'three_months'
                ? 'last 3 months'
                : fromDate
                    ? `from ${format(parseISO(fromDate), 'MMM yyyy')}`
                    : 'from this month'
    return `${l} · ${h}`
}