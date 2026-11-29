import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthProvider'
import { groupPreview, joinGroup } from '../api/groups'
import { greetingName } from '../lib/user'
import { validateName } from '../lib/split'

export default function JoinGroup() {
    const { code = '' } = useParams()
    const { user } = useAuth()
    const navigate = useNavigate()
    const qc = useQueryClient()

    const preview = useQuery({ queryKey: ['join', code], queryFn: () => groupPreview(code) })
    const [name, setName] = useState(greetingName(user))
    const [claim, setClaim] = useState<string | null>(null)
    const [error, setError] = useState('')

    const join = useMutation({
        mutationFn: () => joinGroup(code, claim, name.trim()),
        onSuccess: (id) => {
            qc.invalidateQueries({ queryKey: ['groups'] })
            navigate(`/groups/${id}`, { replace: true })
        },
        onError: (e: Error) => setError(e.message),
    })

    if (preview.isLoading) return <p className="p-8 text-center text-sm text-slate-400">Loading…</p>

    if (!preview.data) {
        return (
            <div className="mx-auto max-w-md p-8 text-center">
                <p className="font-semibold">This invite link is not valid</p>
                <p className="mt-1 text-sm text-slate-500">Ask the group for a new link.</p>
                <Link to="/groups" className="mt-3 inline-block text-sm font-medium text-accent-700">Back to groups</Link>
            </div>
        )
    }

    const p = preview.data
    if (p.member) return <Navigate to={`/groups/${p.id}`} replace />

    const option = (on: boolean) =>
        `flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm transition ${on ? 'bg-accent-600 text-white' : 'bg-slate-100 text-slate-700'
        }`

    return (
        <div className="mx-auto max-w-md p-4">
            <form
                onSubmit={(e) => {
                    e.preventDefault()
                    const nameError = validateName(name, [], 'Your name')
                    if (nameError) return setError(nameError)
                    setError('')
                    join.mutate()
                }}
                className="bg-card space-y-4 rounded-2xl p-5"
            >
                <div>
                    <p className="text-xs text-slate-400">You are invited to join</p>
                    <h2 className="font-display text-2xl font-semibold">{p.name}</h2>
                    <p className="text-sm text-slate-500">Amounts in {p.currency}</p>
                </div>

                <div>
                    <label className="mb-1 block text-xs font-medium text-slate-500">Your name</label>
                    <input value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl bg-slate-100 px-4 py-3 outline-none" />
                </div>

                {p.guests.length > 0 && (
                    <div>
                        <p className="mb-1.5 text-xs font-medium text-slate-500">
                            Did someone already add you? Pick yourself to keep your existing expenses.
                        </p>
                        <div className="space-y-2">
                            <button type="button" onClick={() => setClaim(null)} className={option(claim === null)}>
                                No, I am new here
                            </button>
                            {p.guests.map((g) => (
                                <button type="button" key={g.id} onClick={() => setClaim(g.id)} className={option(claim === g.id)}>
                                    I am {g.name}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {error && <p className="text-sm text-rose-600">{error}</p>}

                <button
                    type="submit"
                    disabled={join.isPending}
                    className="w-full rounded-xl bg-accent-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
                >
                    {join.isPending ? 'Joining…' : 'Join group'}
                </button>
            </form>
        </div>
    )
}