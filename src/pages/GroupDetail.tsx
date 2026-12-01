import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { useAuth } from '../auth/AuthProvider'
import {
    addGuest, deleteGroup, deleteSettlement, getGroup, leaveGroup, listExpenses, listMembers,
    listSettlements, removeMember, renameMember, resetGroupInvite,
} from '../api/groups'
import { formatCurrency } from '../lib/format'
import {
    capFirst, fromCents, isEvenSplit, MAX_MEMBERS, netBalances, suggestTransfers, titleName, validateName,
    type Transfer,
} from '../lib/split'
import { stagger } from '../lib/stagger'
import type { GExpense, Member, Settlement } from '../types'
import Icon from '../components/Icon'
import GroupExpenseForm from '../components/GroupExpenseForm'
import SettleSheet from '../components/SettleSheet'

type Tab = 'settle' | 'expenses' | 'members'
// Other members edit too, so refresh in the background
const live = { refetchOnWindowFocus: true, refetchInterval: 20_000 }

export default function GroupDetail() {
    const { id = '' } = useParams()
    const { user } = useAuth()
    const navigate = useNavigate()
    const qc = useQueryClient()

    const [tab, setTab] = useState<Tab>('settle')
    const [sheet, setSheet] = useState<{ open: boolean; expense?: GExpense }>({ open: false })
    const [settle, setSettle] = useState<Transfer | null>(null)
    const [guest, setGuest] = useState('')
    const [copied, setCopied] = useState(false)
    const [error, setError] = useState('')

    const group = useQuery({ queryKey: ['g', id, 'group'], queryFn: () => getGroup(id) })
    const members = useQuery({ queryKey: ['g', id, 'members'], queryFn: () => listMembers(id), ...live })
    const expenses = useQuery({ queryKey: ['g', id, 'expenses'], queryFn: () => listExpenses(id), ...live })
    const settlements = useQuery({ queryKey: ['g', id, 'settlements'], queryFn: () => listSettlements(id), ...live })

    const count = members.data?.length ?? 0

    const openAdd = () => {
        if (count < 2) {
            setTab('members')
            setError('Add at least one more person before logging an expense.')
            return
        }
        setError('')
        setSheet({ open: true })
    }

    // The "+" button in the layout adds an expense to this group
    useEffect(() => {
        const open = () => openAdd()
        window.addEventListener('group:add', open)
        return () => window.removeEventListener('group:add', open)
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [count])

    const refresh = () => qc.invalidateQueries({ queryKey: ['g', id] })
    const fail = (e: Error) => setError(e.message)

    const add = useMutation({
        mutationFn: (n: string) => addGuest(id, n),
        onSuccess: () => { setGuest(''); setError(''); refresh() },
        onError: fail,
    })
    const rename = useMutation({
        mutationFn: ({ mid, name }: { mid: string; name: string }) => renameMember(mid, name),
        onSuccess: () => { setError(''); refresh() },
        onError: fail,
    })
    const remove = useMutation({
        mutationFn: removeMember,
        onSuccess: () => { setError(''); refresh() },
        onError: fail,
    })
    const undo = useMutation({ mutationFn: deleteSettlement, onSuccess: refresh, onError: fail })
    const drop = useMutation({
        mutationFn: () => deleteGroup(id),
        onSuccess: () => { qc.invalidateQueries({ queryKey: ['groups'] }); navigate('/groups') },
        onError: fail,
    })
    const leave = useMutation({
        mutationFn: () => leaveGroup(id),
        onSuccess: () => {
            qc.removeQueries({ queryKey: ['g', id] })
            qc.invalidateQueries({ queryKey: ['groups'] })
            navigate('/groups')
        },
        onError: fail,
    })
    const reset = useMutation({
        mutationFn: () => resetGroupInvite(id),
        onSuccess: () => { setError(''); refresh() },
        onError: fail,
    })

    if (group.isLoading || members.isLoading) return <p className="p-8 text-center text-sm text-slate-400">Loading…</p>
    if (!group.data || !members.data) {
        return (
            <div className="p-8 text-center">
                <p className="font-semibold">Group not found</p>
                <Link to="/groups" className="mt-2 inline-block text-sm font-medium text-accent-700">Back to groups</Link>
            </div>
        )
    }

    const g = group.data
    const list = members.data
    const exps = expenses.data ?? []
    const setts = settlements.data ?? []
    const me = list.find((m) => m.user_id === user?.id)
    const isCreator = g.created_by === user?.id
    const money = (n: number) => formatCurrency(n, g.currency)
    const nameOf = (mid: string) => {
        const m = list.find((x) => x.id === mid)
        return !m ? 'Someone' : m.id === me?.id ? 'You' : titleName(m.name)
    }

    const net = netBalances(list.map((m) => m.id), exps, setts)
    const transfers = suggestTransfers(net)
    const myNet = me ? (net[me.id] ?? 0) : 0
    const total = exps.reduce((s, e) => s + e.amount, 0)
    const inviteLink = `${window.location.origin}${import.meta.env.BASE_URL}join/${g.invite_code}`

    // "Everyone", "You & Jennie", "3 people"
    const forWhom = (e: GExpense) => {
        const ids = e.shares.map((s) => s.member_id)
        if (ids.length === list.length) return 'Everyone'
        if (ids.length === 1) return `Only ${nameOf(ids[0])}`
        if (ids.length === 2) return ids.map(nameOf).join(' & ')
        return `${ids.length} people`
    }
    const splitLine = (e: GExpense) =>
        e.shares.length === 1
            ? forWhom(e)
            : `${isEvenSplit(e.shares) ? 'Equal split' : 'Custom split'} · ${forWhom(e)}`

    // Expenses arrive newest first, so group consecutive rows by day
    const days: [string, GExpense[]][] = []
    for (const e of exps) {
        const last = days[days.length - 1]
        if (last && last[0] === e.date) last[1].push(e)
        else days.push([e.date, [e]])
    }

    // Matches the database rule: the person who recorded it, the receiver, or the group creator
    const canUndo = (s: Settlement) => {
        const to = list.find((m) => m.id === s.to_member)
        return s.created_by === user?.id || (!!to && to.user_id === user?.id) || isCreator
    }

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(inviteLink)
            setCopied(true)
            setTimeout(() => setCopied(false), 1800)
        } catch {
            setError('Could not copy. Select the link and copy it by hand.')
        }
    }

    const submitGuest = (e: React.FormEvent) => {
        e.preventDefault()
        if (list.length >= MAX_MEMBERS) return setError(`A group can have at most ${MAX_MEMBERS} people`)
        const err = validateName(guest, list.map((m) => m.name))
        if (err) return setError(err)
        setError('')
        add.mutate(guest.trim())
    }

    const doRename = (m: Member) => {
        const n = prompt('Rename', m.name)
        if (n === null || n.trim() === m.name) return
        const err = validateName(n, list.filter((x) => x.id !== m.id).map((x) => x.name))
        if (err) return setError(err)
        setError('')
        rename.mutate({ mid: m.id, name: n.trim() })
    }

    const onLeave = () => {
        const lastOne = list.filter((m) => m.user_id && m.user_id !== user?.id).length === 0
        const balance =
            myNet === 0
                ? ''
                : `\n\nYou ${myNet > 0 ? 'are still owed' : 'still owe'} ${money(fromCents(Math.abs(myNet)))}. After you leave, the others can still record payments for you.`
        const text = lastOne
            ? 'You are the last person with an account in this group, so leaving deletes it for everyone. Continue?'
            : `Leave "${g.name}"?\n\nYour past expenses stay, and your name is kept as a guest.${balance}`
        if (confirm(text)) leave.mutate()
    }

    const seg = (t: Tab) =>
        `flex-1 rounded-lg py-2 text-sm font-medium transition ${tab === t ? 'bg-accent-600 text-white' : 'text-slate-500'
        }`
    const card = 'bg-card rise rounded-2xl'

    return (
        <div className="mx-auto max-w-3xl space-y-4 p-4">
            <Link to="/groups" className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <Icon name="back" className="h-4 w-4" />
                All groups
            </Link>

            <div className="rise" style={stagger(0)}>
                <h2 className="font-display text-2xl font-semibold">{g.name}</h2>
                <p className="text-sm text-slate-500">
                    {list.length} {list.length === 1 ? 'person' : 'people'} · {g.currency} · {money(total)} spent
                </p>
            </div>

            <div className="bg-card rise flex gap-1 rounded-xl p-1" style={stagger(1)}>
                <button className={seg('settle')} onClick={() => setTab('settle')}>Settle up</button>
                <button className={seg('expenses')} onClick={() => setTab('expenses')}>Expenses</button>
                <button className={seg('members')} onClick={() => setTab('members')}>Members</button>
            </div>

            {error && <p className="text-sm text-rose-600">{error}</p>}

            {tab === 'settle' && (
                <div className="space-y-4">
                    {list.length < 2 && (
                        <p className="rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-500">
                            You are the only person here. Add friends in the Members tab to start splitting.
                        </p>
                    )}

                    <section className={`${card} p-5`} style={stagger(2)}>
                        <p className="text-xs text-slate-400">Your position</p>
                        <p className="font-display mt-1 text-3xl font-semibold tabular-nums">
                            {myNet === 0 ? 'All settled' : `${myNet > 0 ? 'You are owed ' : 'You owe '}${money(fromCents(Math.abs(myNet)))}`}
                        </p>
                    </section>

                    <section className={`${card} p-4`} style={stagger(3)}>
                        <h3 className="mb-3 text-sm font-semibold text-slate-500">Who pays whom</h3>
                        {transfers.length === 0 ? (
                            <p className="text-sm text-slate-400">
                                {exps.length === 0 ? 'Add an expense to get started.' : 'Everyone is settled up.'}
                            </p>
                        ) : (
                            <ul className="divide-y divide-slate-100">
                                {transfers.map((t) => {
                                    const toMember = list.find((m) => m.id === t.to)
                                    const canConfirm = !!toMember && (toMember.user_id === null || toMember.id === me?.id)
                                    return (
                                        <li key={`${t.from}-${t.to}`} className="flex flex-wrap items-center gap-3 py-3">
                                            <div className="min-w-0 flex-1">
                                                <p className="font-medium">
                                                    {nameOf(t.from)} <span className="text-slate-400">→</span> {nameOf(t.to)}
                                                </p>
                                                {!canConfirm && (
                                                    <p className="text-xs text-slate-400">
                                                        {t.from === me?.id
                                                            ? `Transfer to ${nameOf(t.to)}, then they mark it received`
                                                            : `Waiting for ${nameOf(t.to)} to confirm`}
                                                    </p>
                                                )}
                                            </div>
                                            <span className="font-semibold tabular-nums">{money(t.amount)}</span>
                                            {canConfirm && (
                                                <button onClick={() => setSettle(t)} className="btn btn-primary btn-sm">
                                                    Mark received
                                                </button>
                                            )}
                                        </li>
                                    )
                                })}
                            </ul>
                        )}
                    </section>

                    <section className={`${card} p-4`} style={stagger(4)}>
                        <h3 className="mb-3 text-sm font-semibold text-slate-500">Balances</h3>
                        <ul className="space-y-2.5">
                            {list.map((m) => {
                                const c = net[m.id] ?? 0
                                return (
                                    <li key={m.id} className="flex items-center justify-between text-sm">
                                        <span>{nameOf(m.id)}</span>
                                        <span className={c > 0 ? 'text-accent-700' : c < 0 ? 'text-rose-600' : 'text-slate-400'}>
                                            {c === 0 ? 'Settled' : `${c > 0 ? 'Gets back' : 'Owes'} ${money(fromCents(Math.abs(c)))}`}
                                        </span>
                                    </li>
                                )
                            })}
                        </ul>
                    </section>

                    {setts.length > 0 && (
                        <section className={`${card} p-4`} style={stagger(5)}>
                            <h3 className="mb-3 text-sm font-semibold text-slate-500">Payments received</h3>
                            <ul className="divide-y divide-slate-100">
                                {setts.map((s) => (
                                    <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm">
                                        <span className="min-w-0 flex-1">
                                            {nameOf(s.from_member)} <span className="text-slate-400">→</span> {nameOf(s.to_member)}
                                            <span className="block text-xs text-slate-400">{format(parseISO(s.date), 'd MMM yyyy')}</span>
                                        </span>
                                        <span className="font-semibold tabular-nums">{money(s.amount)}</span>
                                        {canUndo(s) && (
                                            <button
                                                onClick={() => confirm('Undo this payment? The amount will be owed again.') && undo.mutate(s.id)}
                                                aria-label="Undo payment"
                                                className="text-slate-400 transition hover:text-slate-600"
                                            >
                                                <Icon name="close" className="h-4 w-4" />
                                            </button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            )}

            {tab === 'expenses' && (
                <div className="space-y-5">
                    <button onClick={openAdd} className="btn btn-primary w-full">
                        Add expense
                    </button>

                    {exps.length === 0 && <p className="py-8 text-center text-sm text-slate-400">No expenses yet</p>}

                    {days.map(([date, rows], di) => (
                        <section key={date} className="rise space-y-2" style={stagger(di)}>
                            <div className="flex items-baseline justify-between gap-3 px-1">
                                <h3 className="text-sm font-semibold text-slate-600">{format(parseISO(date), 'EEEE d MMM')}</h3>
                                <span className="text-sm font-semibold tabular-nums text-slate-500">
                                    {money(rows.reduce((s, e) => s + e.amount, 0))}
                                </span>
                            </div>
                            <ul className="bg-card divide-y divide-slate-100 overflow-hidden rounded-2xl">
                                {rows.map((e) => (
                                    <li key={e.id}>
                                        <button
                                            onClick={() => setSheet({ open: true, expense: e })}
                                            className="flex w-full items-start gap-3 px-4 py-3.5 text-left transition hover:bg-slate-50"
                                        >
                                            <span className="min-w-0 flex-1">
                                                <span className="block truncate font-medium">{e.note ? capFirst(e.note) : 'Expense'}</span>
                                                <span className="mt-0.5 block text-xs text-slate-500">{nameOf(e.paid_by)} paid</span>
                                                <span className="block text-xs text-slate-400">{splitLine(e)}</span>
                                            </span>
                                            <span className="font-semibold tabular-nums">{money(e.amount)}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            )}

            {tab === 'members' && (
                <div className="space-y-4">
                    <section className={`${card} space-y-3 p-4`} style={stagger(2)}>
                        <h3 className="text-sm font-semibold text-slate-500">Invite friends who use Monovra</h3>
                        <p className="text-xs text-slate-400">
                            Anyone with this link can join the group, so only share it with people in it.
                        </p>
                        <div className="flex gap-2">
                            <input readOnly value={inviteLink} onFocus={(e) => e.currentTarget.select()} className="min-w-0 flex-1 rounded-xl bg-slate-100 px-3 py-2.5 text-xs outline-none" />
                            <button onClick={copy} className="btn btn-primary shrink-0">
                                {copied ? 'Copied' : 'Copy'}
                            </button>
                        </div>
                        <div className="flex items-center justify-between text-xs text-slate-400">
                            <span>Or share the code <b className="text-slate-600">{g.invite_code}</b></span>
                            {isCreator && (
                                <button
                                    onClick={() =>
                                        confirm('Reset the invite link?\n\nThe current link and code stop working straight away. People already in the group stay.') &&
                                        reset.mutate()
                                    }
                                    disabled={reset.isPending}
                                    className="font-medium text-slate-500 disabled:opacity-50"
                                >
                                    Reset link
                                </button>
                            )}
                        </div>
                    </section>

                    <section className={`${card} p-4`} style={stagger(3)}>
                        <h3 className="mb-3 text-sm font-semibold text-slate-500">People ({list.length}/{MAX_MEMBERS})</h3>
                        <ul className="divide-y divide-slate-100">
                            {list.map((m) => {
                                const mine = m.id === me?.id
                                return (
                                    <li key={m.id} className="flex items-center gap-2 py-2.5 text-sm">
                                        <span className="min-w-0 flex-1 truncate font-medium">{titleName(m.name)}</span>
                                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                                            {mine ? 'You' : m.user_id ? 'Monovra user' : 'Guest'}
                                        </span>
                                        {(mine || !m.user_id) && (
                                            <button onClick={() => doRename(m)} className="px-1 text-xs font-medium text-accent-700">
                                                Rename
                                            </button>
                                        )}
                                        {!m.user_id && (
                                            <button
                                                onClick={() => confirm(`Remove ${m.name}?`) && remove.mutate(m.id)}
                                                aria-label={`Remove ${m.name}`}
                                                className="text-slate-400 transition hover:text-slate-600"
                                            >
                                                <Icon name="close" className="h-4 w-4" />
                                            </button>
                                        )}
                                    </li>
                                )
                            })}
                        </ul>

                        <form onSubmit={submitGuest} className="mt-4 flex gap-2">
                            <input
                                value={guest}
                                maxLength={40}
                                onChange={(e) => setGuest(e.target.value)}
                                placeholder="Add a friend without the app"
                                className="field min-w-0 flex-1 text-sm"
                            />
                            <button type="submit" disabled={add.isPending} className="btn btn-secondary">
                                Add
                            </button>
                        </form>
                    </section>

                    <div className="space-y-2">
                        <button onClick={onLeave} disabled={leave.isPending} className="btn btn-secondary w-full">
                            {leave.isPending ? 'Leaving…' : 'Leave group'}
                        </button>
                        {isCreator && (
                            <button
                                onClick={() => confirm('Delete this group and all its expenses for everyone?') && drop.mutate()}
                                className="btn btn-danger w-full"
                            >
                                Delete group
                            </button>
                        )}
                    </div>
                </div>
            )}

            {sheet.open && (
                <GroupExpenseForm
                    group={g}
                    members={list}
                    meId={me?.id}
                    initial={sheet.expense}
                    onClose={() => setSheet({ open: false })}
                />
            )}
            {settle && (
                <SettleSheet
                    group={g}
                    transfer={settle}
                    fromName={nameOf(settle.from)}
                    toName={nameOf(settle.to)}
                    onClose={() => setSettle(null)}
                />
            )}
        </div>
    )
}