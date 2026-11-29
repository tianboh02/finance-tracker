import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { listGroups } from '../api/groups'
import { stagger } from '../lib/stagger'
import PeopleTabs from '../components/PeopleTabs'
import GroupForm from '../components/GroupForm'
import Icon from '../components/Icon'

export default function Groups() {
    const navigate = useNavigate()
    const q = useQuery({ queryKey: ['groups'], queryFn: listGroups })
    const [creating, setCreating] = useState(false)
    const [code, setCode] = useState('')
    const [joinError, setJoinError] = useState('')

    const join = (e: React.FormEvent) => {
        e.preventDefault()
        // accepts a bare code or a pasted invite link
        const raw = code.trim().split(/[?#]/)[0].split('/').filter(Boolean).pop()?.toLowerCase() ?? ''
        if (!/^[a-f0-9]{12}$/.test(raw)) {
            return setJoinError("That doesn't look like an invite link or code. Ask for the link again.")
        }
        setJoinError('')
        navigate(`/join/${raw}`)
    }

    return (
        <div className="mx-auto max-w-3xl space-y-5 p-4">
            <PeopleTabs />
            <div className="rise flex items-center justify-between" style={stagger(0)}>
                <h2 className="font-display text-2xl font-semibold">Groups</h2>
                <button onClick={() => setCreating(true)} className="rounded-xl bg-accent-600 px-4 py-2 text-sm font-semibold text-white">
                    + New group
                </button>
            </div>

            {q.isLoading && <p className="py-6 text-center text-sm text-slate-400">Loading…</p>}
            {q.error && <p className="text-sm text-rose-600">{(q.error as Error).message}</p>}

            {q.data?.length === 0 && (
                <div className="bg-card rise rounded-2xl p-8 text-center" style={stagger(1)}>
                    <p className="text-3xl">🍻</p>
                    <p className="mt-2 font-semibold">No groups yet</p>
                    <p className="mt-1 text-sm text-slate-500">
                        Create a group for a dinner or trip, log who paid what, and see exactly who should pay whom.
                    </p>
                </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
                {q.data?.map((g, i) => (
                    <Link
                        key={g.id}
                        to={`/groups/${g.id}`}
                        style={stagger(i + 1)}
                        className="bg-card rise flex items-center gap-3 rounded-2xl p-4 transition hover:border-slate-300"
                    >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-50 text-accent-700">
                            <Icon name="users" />
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">{g.name}</span>
                            <span className="block text-xs text-slate-500">
                                {g.members} {g.members === 1 ? 'person' : 'people'} · {g.currency}
                            </span>
                        </span>
                    </Link>
                ))}
            </div>

            <form onSubmit={join} className="bg-card rise rounded-2xl p-4" style={stagger(5)}>
                <p className="mb-2 text-sm font-semibold text-slate-500">Have an invite?</p>
                <div className="flex gap-2">
                    <input
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder="Paste the invite link or code"
                        className="min-w-0 flex-1 rounded-xl bg-slate-100 px-4 py-3 outline-none"
                    />
                    {joinError && <p className="mt-2 text-sm text-rose-600">{joinError}</p>}
                    <button type="submit" className="rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600">
                        Join
                    </button>
                </div>
            </form>

            {creating && <GroupForm onClose={() => setCreating(false)} />}
        </div>
    )
}