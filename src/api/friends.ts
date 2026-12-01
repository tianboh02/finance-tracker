import { supabase } from '../lib/supabase'
import type {
    Friend, FriendBudget, FriendEntry, FriendTotal, History, Invite, InvitePreview, Level,
    SharedPlan, SharedTrip, TripShareLevel,
} from '../lib/friendTypes'

async function call<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
    const { data, error } = await supabase.rpc(fn, args)
    if (error) {
        const m = error.message.toLowerCase()
        if (m.includes('failed to fetch') || m.includes('networkerror')) {
            throw new Error('Network problem. Check your connection and try again.')
        }
        throw new Error(error.message)
    }
    return data as T
}

export const syncProfile = (name: string, currency: string) =>
    call<void>('set_my_profile', { p_name: name, p_currency: currency })

export const listFriends = async () => (await call<Friend[] | null>('list_friends')) ?? []
export const getInvite = () => call<Invite | null>('my_invite')
export const createInvite = (regenerate = false) => call<Invite>('get_invite', { p_regenerate: regenerate })
export const revokeInvite = (id: string) => call<void>('revoke_invite', { p_id: id })
export const invitePreview = (code: string) => call<InvitePreview>('invite_preview', { p_code: code })

export const acceptInvite = (code: string, level: Level | null, history: History) =>
    call<string>('accept_invite', { p_code: code, p_level: level, p_history: history })

export const setShare = (viewer: string, level: Level, history: History) =>
    call<void>('set_share', { p_viewer: viewer, p_level: level, p_history: history })

export const clearShare = (viewer: string) => call<void>('clear_share', { p_viewer: viewer })
export const removeFriend = (friend: string) => call<void>('remove_friend', { p_friend: friend })

export async function friendBudgets(owner: string): Promise<FriendBudget[]> {
    const rows = await call<{ month: string; amount: number | string; currency: string }[] | null>(
        'friend_budgets',
        { p_owner: owner }
    )
    return (rows ?? []).map((r) => ({ month: r.month, amount: Number(r.amount), currency: r.currency }))
}

export async function friendEntries(owner: string, from: string, to: string): Promise<FriendEntry[]> {
    const rows = await call<(Omit<FriendEntry, 'amount'> & { amount: number | string })[] | null>(
        'friend_entries',
        { p_owner: owner, p_from: from, p_to: to }
    )
    return (rows ?? []).map((r) => ({ ...r, amount: Number(r.amount) }))
}

export async function friendTotals(owner: string, from: string, to: string): Promise<FriendTotal[]> {
    const rows = await call<(Omit<FriendTotal, 'total'> & { total: number | string })[] | null>(
        'friend_totals',
        { p_owner: owner, p_from: from, p_to: to }
    )
    return (rows ?? []).map((r) => ({ ...r, total: Number(r.total) }))
}

export const setTripShare = (viewer: string, trip: string, level: TripShareLevel) =>
    call<void>('set_trip_share', { p_viewer: viewer, p_trip: trip, p_level: level })

export const clearTripShare = (viewer: string, trip: string) =>
    call<void>('clear_trip_share', { p_viewer: viewer, p_trip: trip })

export async function myTripShares(trip: string): Promise<Record<string, TripShareLevel>> {
    const rows = await call<{ viewer: string; level: TripShareLevel }[] | null>('my_trip_shares', { p_trip: trip })
    return Object.fromEntries((rows ?? []).map((r) => [r.viewer, r.level]))
}

export async function tripsSharedWithMe(): Promise<SharedTrip[]> {
    const rows = await call<(Omit<SharedTrip, 'budget'> & { budget: number | string | null })[] | null>(
        'trips_shared_with_me'
    )
    return (rows ?? []).map((r) => ({ ...r, budget: r.budget === null ? null : Number(r.budget) }))
}

export async function sharedTripPlans(trip: string): Promise<SharedPlan[]> {
    const rows = await call<(Omit<SharedPlan, 'cost'> & { cost: number | string | null })[] | null>(
        'shared_trip_plans',
        { p_trip: trip }
    )
    return (rows ?? []).map((r) => ({ ...r, cost: r.cost === null ? null : Number(r.cost) }))
}

export async function sharedTripExpenses(trip: string): Promise<Omit<FriendEntry, 'currency'>[]> {
    const rows = await call<{ id: string; amount: number | string; category: string; note: string | null; date: string }[] | null>(
        'shared_trip_expenses',
        { p_trip: trip }
    )
    return (rows ?? []).map((r) => ({ ...r, amount: Number(r.amount) }))
}