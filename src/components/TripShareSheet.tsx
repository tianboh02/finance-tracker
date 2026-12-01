import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { clearTripShare, listFriends, myTripShares, setTripShare } from '../api/friends'
import type { TripShareLevel } from '../lib/friendTypes'
import type { Trip } from '../types'
import Sheet from './Sheet'

type Lvl = 'off' | TripShareLevel

const OPTIONS: { value: Lvl; label: string }[] = [
    { value: 'off', label: 'Not shared' },
    { value: 'summary', label: 'Itinerary' },
    { value: 'full', label: 'Itinerary + expenses' },
]

export default function TripShareSheet({ trip, onClose }: { trip: Trip; onClose: () => void }) {
    const qc = useQueryClient()
    const friends = useQuery({ queryKey: ['friends'], queryFn: listFriends })
    const shares = useQuery({ queryKey: ['trip-shares', trip.id], queryFn: () => myTripShares(trip.id) })

    const [edits, setEdits] = useState<Record<string, Lvl>>({})
    const [error, setError] = useState('')

    const server = shares.data ?? {}
    const levelOf = (id: string): Lvl => edits[id] ?? server[id] ?? 'off'
    const changed = (friends.data ?? []).filter((f) => levelOf(f.id) !== (server[f.id] ?? 'off'))

    const save = useMutation({
        mutationFn: async () => {
            await Promise.all(
                changed.map((f) => {
                    const lvl = levelOf(f.id)
                    return lvl === 'off' ? clearTripShare(f.id, trip.id) : setTripShare(f.id, trip.id, lvl)
                })
            )
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['trip-shares', trip.id] })
            qc.invalidateQueries({ queryKey: ['f'] })
            onClose()
        },
        onError: (e: Error) => setError(e.message),
    })

    const chip = (on: boolean) =>
        `rounded-full px-3 py-1.5 text-xs font-medium transition active:scale-95 ${on ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-600'
        }`

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        save.mutate()
    }

    return (
        <Sheet title="Share this trip" subtitle={`${trip.flag} ${trip.name}`} onClose={onClose} onSubmit={submit}>
            <p className="text-sm text-slate-500">
                Friends see a read-only copy. Expenses are shown in {trip.currency}. You can change or stop this at any
                time.
            </p>

            {(friends.isLoading || shares.isLoading) && <p className="py-4 text-center text-sm text-slate-400">Loading…</p>}
            {(friends.error || shares.error) && (
                <p className="text-sm text-rose-600">{((friends.error || shares.error) as Error).message}</p>
            )}

            {friends.data?.length === 0 && (
                <p className="rounded-xl bg-slate-100 p-4 text-sm text-slate-500">
                    You have no friends yet.{' '}
                    <Link to="/friends" onClick={onClose} className="font-medium text-accent-700">
                        Add a friend first
                    </Link>
                    .
                </p>
            )}

            <ul className="space-y-4">
                {friends.data?.map((f) => (
                    <li key={f.id}>
                        <p className="mb-1.5 text-sm font-medium">{f.name}</p>
                        <div className="flex flex-wrap gap-2">
                            {OPTIONS.map((o) => (
                                <button
                                    type="button"
                                    key={o.value}
                                    onClick={() => setEdits((e) => ({ ...e, [f.id]: o.value }))}
                                    className={chip(levelOf(f.id) === o.value)}
                                >
                                    {o.label}
                                </button>
                            ))}
                        </div>
                    </li>
                ))}
            </ul>

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <button type="submit" disabled={save.isPending || changed.length === 0} className="btn btn-primary w-full">
                {save.isPending ? 'Saving…' : 'Save'}
            </button>
        </Sheet>
    )
}