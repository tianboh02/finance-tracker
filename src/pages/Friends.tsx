import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import {
    createInvite, getInvite, listFriends, removeFriend, revokeInvite, tripsSharedWithMe,
} from '../api/friends'
import { describeShare, TRIP_LEVEL_LABEL, type Friend } from '../lib/friendTypes'
import { tripRange } from '../lib/trip'
import { stagger } from '../lib/stagger'
import InviteRow from '../components/InviteRow'
import PeopleTabs from '../components/PeopleTabs'
import ShareSheet from '../components/ShareSheet'

const live = { refetchOnWindowFocus: true, refetchInterval: 30_000 }

export default function Friends() {
    const qc = useQueryClient()
    const friends = useQuery({ queryKey: ['friends'], queryFn: listFriends, ...live })
    const invite = useQuery({ queryKey: ['friend-invite'], queryFn: getInvite, ...live })
    const sharedTrips = useQuery({ queryKey: ['f', 'shared-trips'], queryFn: tripsSharedWithMe, ...live })

    const [managing, setManaging] = useState<Friend | null>(null)
    const [freshId, setFreshId] = useState<string | null>(null)
    const [error, setError] = useState('')

    const refreshInvite = () => qc.invalidateQueries({ queryKey: ['friend-invite'] })
    const onError = (e: Error) => setError(e.message)

    const create = useMutation({
        mutationFn: (regenerate: boolean) => createInvite(regenerate),
        onSuccess: (inv) => {
            setError('')
            setFreshId(inv.id)
            refreshInvite()
        },
        onError,
    })
    const revoke = useMutation({
        mutationFn: revokeInvite,
        onSuccess: () => {
            setError('')
            setFreshId(null)
            refreshInvite()
        },
        onError,
    })
    const remove = useMutation({
        mutationFn: removeFriend,
        onSuccess: () => {
            setError('')
            qc.invalidateQueries({ queryKey: ['friends'] })
            qc.removeQueries({ queryKey: ['f'] })
        },
        onError,
    })

    const card = 'bg-card rise rounded-2xl'
    const link = invite.data

    return (
        <div className="mx-auto max-w-3xl space-y-5 p-4">
            <PeopleTabs />

            <div className="rise" style={stagger(0)}>
                <h2 className="font-display text-2xl font-semibold">Friends</h2>
                <p className="text-sm text-slate-500">
                    Let someone you trust see your spending or a trip. They can only look, never edit.
                </p>
            </div>

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <section className={`${card} space-y-3 p-4`} style={stagger(1)}>
                <h3 className="text-sm font-semibold text-slate-500">Your invite link</h3>
                <p className="text-xs text-slate-400">
                    One link for everyone you want to add. It works for up to 25 people and expires after 7 days, or when
                    you stop sharing it. Joining doesn't share anything of yours until you choose to.
                </p>

                {invite.isLoading && <p className="py-3 text-center text-sm text-slate-400">Loading…</p>}
                {invite.error && <p className="text-sm text-rose-600">{(invite.error as Error).message}</p>}

                {!invite.isLoading && !link && (
                    <button onClick={() => create.mutate(false)} disabled={create.isPending} className="btn btn-primary w-full">
                        {create.isPending ? 'Creating…' : 'Create invite link'}
                    </button>
                )}

                {link && (
                    <InviteRow
                        key={link.id}
                        invite={link}
                        defaultQr={link.id === freshId}
                        busy={create.isPending || revoke.isPending}
                        onRevoke={() => revoke.mutate(link.id)}
                        onRegenerate={() => create.mutate(true)}
                    />
                )}
            </section>

            {sharedTrips.data && sharedTrips.data.length > 0 && (
                <section className="space-y-3">
                    <h3 className="rise text-sm font-semibold text-slate-500" style={stagger(2)}>
                        Trips shared with you ({sharedTrips.data.length})
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {sharedTrips.data.map((t, i) => (
                            <Link
                                key={t.id}
                                to={`/friend-trips/${t.id}`}
                                style={stagger(i + 3)}
                                className="bg-card rise flex items-center gap-3 rounded-2xl p-4 transition hover:border-slate-300"
                            >
                                <span className="text-3xl leading-none">{t.flag}</span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate font-semibold">{t.name}</span>
                                    <span className="block truncate text-xs text-slate-500">
                                        {t.owner_name} · {tripRange(t)}
                                    </span>
                                    <span className="block text-xs text-slate-400">{TRIP_LEVEL_LABEL[t.level]}</span>
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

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
                            Create your invite link above and send it to a partner, family member or close friend.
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
                                        `Remove ${f.name}?\n\nYou will both stop seeing each other's spending and trips. To reconnect later you need a new invite link.`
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