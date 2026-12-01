import { supabase } from '../lib/supabase'
import type { GExpense, Group, GroupExpenseInput, Member, Preview, Settlement } from '../types'

function friendly(message: string, rls: string): string {
    const m = message.toLowerCase()
    if (m.includes('failed to fetch') || m.includes('networkerror')) {
        return 'Network problem. Check your connection and try again.'
    }
    if (m.includes('group_members_name_uq')) return 'Someone in this group already has that name.'
    if (m.includes('members_name_len')) return 'Names can be at most 40 characters.'
    if (m.includes('groups_name_len')) return 'Group name must be 1 to 60 characters.'
    if (m.includes('foreign key')) return "That person is used in expenses or payments, so they can't be removed."
    if (m.includes('row-level security') || m.includes('permission denied')) return rls
    return message
}

function fail(e: { message: string }, rls = "You don't have permission to do that."): never {
    throw new Error(friendly(e.message, rls))
}

const COLS = 'id, name, currency, invite_code, created_by'

type GroupRow = Omit<Group, 'members'> & { group_members: { count: number }[] }

export async function listGroups(): Promise<Group[]> {
    const { data, error } = await supabase
        .from('groups')
        .select(`${COLS}, group_members(count)`)
        .order('created_at', { ascending: false })
    if (error) fail(error)
    return ((data ?? []) as unknown as GroupRow[]).map(({ group_members, ...g }) => ({
        ...g,
        members: group_members?.[0]?.count ?? 0,
    }))
}

export async function getGroup(id: string): Promise<Group | null> {
    const { data, error } = await supabase.from('groups').select(COLS).eq('id', id).maybeSingle()
    if (error) fail(error)
    return data ? { ...(data as Omit<Group, 'members'>), members: 0 } : null
}

export async function createGroup(name: string, currency: string, myName: string): Promise<string> {
    const { data, error } = await supabase.rpc('create_group', {
        p_name: name,
        p_currency: currency,
        p_my_name: myName,
    })
    if (error) fail(error)
    return data as string
}

export async function deleteGroup(id: string) {
    const { error } = await supabase.from('groups').delete().eq('id', id)
    if (error) fail(error, 'Only the person who created the group can delete it.')
}

export async function listMembers(groupId: string): Promise<Member[]> {
    const { data, error } = await supabase
        .from('group_members')
        .select('id, user_id, name')
        .eq('group_id', groupId)
        .order('created_at', { ascending: true })
    if (error) fail(error)
    return (data ?? []) as Member[]
}

export async function addGuest(groupId: string, name: string) {
    const { error } = await supabase.from('group_members').insert({ group_id: groupId, name, user_id: null })
    if (error) fail(error)
}

export async function renameMember(id: string, name: string) {
    const { error } = await supabase.from('group_members').update({ name }).eq('id', id)
    if (error) fail(error, 'You can only rename yourself and guests.')
}

export async function removeMember(id: string) {
    const { error } = await supabase.from('group_members').delete().eq('id', id)
    if (error) fail(error, 'Only guests can be removed.')
}

type ExpenseRow = Omit<GExpense, 'shares' | 'amount'> & {
    amount: string | number
    group_expense_shares: { member_id: string; share: string | number }[]
}

export async function listExpenses(groupId: string): Promise<GExpense[]> {
    const { data, error } = await supabase
        .from('group_expenses')
        .select('id, paid_by, amount, note, date, group_expense_shares(member_id, share)')
        .eq('group_id', groupId)
        .order('date', { ascending: false })
        .order('created_at', { ascending: false })
    if (error) fail(error)
    return ((data ?? []) as unknown as ExpenseRow[]).map((e) => ({
        id: e.id,
        paid_by: e.paid_by,
        note: e.note,
        date: e.date,
        amount: Number(e.amount),
        shares: e.group_expense_shares.map((s) => ({ member_id: s.member_id, share: Number(s.share) })),
    }))
}

export async function saveExpense(e: GroupExpenseInput) {
    const { error } = await supabase.rpc('save_group_expense', {
        p_id: e.id ?? null,
        p_group: e.group_id,
        p_paid_by: e.paid_by,
        p_amount: e.amount,
        p_note: e.note,
        p_date: e.date,
        p_shares: Object.entries(e.shares).map(([member_id, share]) => ({ member_id, share })),
    })
    if (error) fail(error)
}

export async function deleteExpense(id: string) {
    const { error } = await supabase.from('group_expenses').delete().eq('id', id)
    if (error) fail(error)
}

export async function listSettlements(groupId: string): Promise<Settlement[]> {
    const { data, error } = await supabase
        .from('group_settlements')
        .select('id, from_member, to_member, amount, date, created_by')        .eq('group_id', groupId)
        .order('created_at', { ascending: false })
    if (error) fail(error)
    return (data ?? []).map((s) => ({ ...s, amount: Number(s.amount) })) as Settlement[]
}

export async function addSettlement(s: Omit<Settlement, 'id'> & { group_id: string }) {
    const { error } = await supabase.rpc('record_settlement', {
        p_group: s.group_id,
        p_from: s.from_member,
        p_to: s.to_member,
        p_amount: s.amount,
        p_date: s.date,
    })
    if (error) fail(error, 'Only the person receiving the payment can mark it received.')
}

export async function deleteSettlement(id: string) {
    const { error } = await supabase.from('group_settlements').delete().eq('id', id)
    if (error) fail(error)
}

export async function groupPreview(code: string): Promise<Preview | null> {
    const { data, error } = await supabase.rpc('group_preview', { p_code: code })
    if (error) fail(error)
    return (data as Preview | null) ?? null
}

export async function joinGroup(code: string, claim: string | null, name: string): Promise<string> {
    const { data, error } = await supabase.rpc('join_group', { p_code: code, p_claim: claim, p_name: name })
    if (error) fail(error)
    return data as string
}

export async function leaveGroup(id: string): Promise<'left' | 'deleted'> {
    const { data, error } = await supabase.rpc('leave_group', { p_group: id })
    if (error) fail(error)
    return data as 'left' | 'deleted'
}

export async function resetGroupInvite(id: string): Promise<string> {
    const { data, error } = await supabase.rpc('reset_group_invite', { p_group: id })
    if (error) fail(error, 'Only the person who created the group can reset the invite link.')
    return data as string
}