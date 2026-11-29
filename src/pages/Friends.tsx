import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { createInvite, listFriends, listInvites, removeFriend, revokeInvite } from '../api/friends'
import { describeShare, type Friend, type Invite } from '../lib/friendTypes'
import { stagger } from '../lib/stagger'
import PeopleTabs from '../components/PeopleTabs'
import ShareSheet from '../components/ShareSheet'

const live = { refetchOnWindowFocus: true, refetchInterval: 30_000 }
const inviteLink = (code: string) =>
    `${window.location.origin}${import.meta.env.BASE_URL}friend-invite/${code}`

export default function Friends() {
    const qc = useQueryClient()
    const friends = useQuery({ queryKey: ['friends'], queryFn: listFriends, ...live })
    const invites = useQuery({ queryKey: ['friend-invites'], queryFn: listInvites, ...live })

    const [managing, setManaging] = useState<Friend | null>(null)
    const [copied, setCopied] = useState<string | null>(null)
    const [error, setError] = useState('')

    const refreshInvites = () => qc.invalidateQueries({ queryKey: ['friend-invites'] })
    const onError = (e: Error) => setError(e.message)

    const create = useMutation({
        mutationFn: createInvite,
        onSuccess: () => { setError(''); refreshInvites() },
        onError,
    })
    const revoke = useMutation({ mutationFn: revokeInvite, onSuccess: refreshInvites, onError })
    const remove = useMutation({
        mutationFn: removeFriend,
        onSuccess: () => {
            setError('')
            qc.invalidateQueries({ queryKey: ['friends'] })
            qc.removeQueries({ queryKey: ['f'] })
        },
        onError,
    })

    const copy = async (i: Invite) => {
        try {
            await navigator.clipboard.writeText(inviteLink(i.code))
            setCopied(i.id)
            setTimeout(() => setCopied(null), 1800)
        } catch {
            setError('Could not copy. Select the link and copy it by hand.')
        }
    }

    const card = 'bg-card rise rounded-2xl'

    return (
        <div className="mx-auto max-w-3xl space-y-5 p-4">
            <PeopleTabs />
            <div className="rise" style={stagger(0)}>
                <h2 className="font-display text-2xl font-semibold">Friends</h2>
                <p className="text-sm text-slate-500">
                    Let someone you trust see your spending. They can only look, never edit.
                </p>
            </div>

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <section className={`${card} space-y-3 p-4`} style={stagger(1)}>
                <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-slate-500">Invite a friend</h3>
                    <button
                        onClick={() => create.mutate()}
                        disabled={create.isPending}
                        className="rounded-xl bg-accent-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                    >
                        {create.isPending ? 'Creating…' : 'Create invite link'}
                    </button>
                </div>
                <p className="text-xs text-slate-400">
                    Each link works once and expires in 7 days. Only send it to the person you want to connect with.
                </p>

                {invites.data && invites.data.length > 0 && (
                    <ul className="space-y-3 border-t border-slate-100 pt-3">
                        {invites.data.map((i) => (
                            <li key={i.id} className="space-y-1.5">
                                <div className="flex gap-2">
                                    <input
                                        readOnly
                                        value={inviteLink(i.code)}
                                        onFocus={(e) => e.currentTarget.select()}
                                        className="min-w-0 flex-1 rounded-xl bg-slate-100 px-3 py-2.5 text-xs outline-none"
                                    />
                                    <button
                                        onClick={() => copy(i)}
                                        className="shrink-0 rounded-xl bg-accent-600 px-4 text-sm font-semibold text-white"
                                    >
                                        {copied === i.id ? 'Copied' : 'Copy'}
                                    </button>
                                </div>
                                <div className="flex items-center justify-between text-xs text-slate-400">
                                    <span>Expires {format(parseISO(i.expires_at), 'd MMM yyyy')}</span>
                                    <button
                                        onClick={() => confirm('Cancel this invite link?') && revoke.mutate(i.id)}
                                        className="font-medium text-slate-500"
                                    >
                                        Cancel link
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <section className="space-y-3">
                <h3 className="rise text-sm font-semibold text-slate-500" style={stagger(2)}>
                    Your friends {friends.data ? `(${friends.data.length})` : ''}
                </h3>

                {friends.isLoading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
                {friends.error && <p className="text-sm text-rose-600">{(friends.error as Error).message}</p>}

                {friends.data?.length === 0 && (
                    <div className={`${card} p-8 text-center`} style={stagger(2)}>
                        <p className="font-semibold">No friends yet</p>
                        <p className="mt-1 text-sm text-slate-500">
                            Create an invite link above and send it to a partner, family member or close friend.
                        </p>
                    </div>
                )}

                {friends.data?.map((f, i) => (
                    <div key={f.id} className={`${card} space-y-3 p-4`} style={stagger(i + 3)}>
                        <div>
                            <p className="font-semibold">{f.name}</p>
                            <p className="text-xs text-slate-400">Friends since {format(parseISO(f.since), 'd MMM yyyy')}</p>
                        </div>

                        <div className="space-y-2 text-sm">
                            <div className="flex items-center justify-between gap-3">
                                <span className="min-w-0 text-slate-500">
                                    You share:{' '}
                                    <b className="font-medium text-slate-800">
                                        {f.i_share ? describeShare(f.i_share.level, f.i_share.history, f.i_share.since) : 'Nothing'}
                                    </b>
                                </span>
                                <button onClick={() => setManaging(f)} className="shrink-0 text-xs font-semibold text-accent-700">
                                    {f.i_share ? 'Manage' : 'Share'}
                                </button>
                            </div>
                            <div className="flex items-center justify-between gap-3">
                                <span className="min-w-0 text-slate-500">
                                    Shared with you:{' '}
                                    <b className="font-medium text-slate-800">
                                        {f.they_share
                                            ? describeShare(f.they_share.level, f.they_share.history, f.they_share.from_date)
                                            : 'Nothing'}
                                    </b>
                                </span>
                                {f.they_share && (
                                    <Link to={`/friends/${f.id}`} className="shrink-0 text-xs font-semibold text-accent-700">
                                        View
                                    </Link>
                                )}
                            </div>
                        </div>

                        <div className="border-t border-slate-100 pt-3">
                            <button
                                onClick={() =>
                                    confirm(
                                        `Remove ${f.name}?\n\nYou will both stop seeing each other's spending. To reconnect later you need a new invite link.`
                                    ) && remove.mutate(f.id)
                                }
                                className="text-xs font-semibold text-rose-600"
                            >
                                Remove friend
                            </button>
                        </div>
                    </div>
                ))}
            </section>

            {managing && <ShareSheet friend={managing} onClose={() => setManaging(null)} />}
        </div>
    )
}