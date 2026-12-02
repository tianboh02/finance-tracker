import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { listGroups } from '../api/groups'
import { stagger } from '../lib/stagger'
import GroupForm from '../components/GroupForm'
import Icon from '../components/Icon'
import PeopleTabs from '../components/PeopleTabs'

// Accepts a full invite link, a link with other text around it, or just the code
// (older groups have 12 characters, newer ones have 32)
function parseInvite(input: string): string | null {
    const s = input.trim()
    const fromLink = s.match(/\/join\/([a-f0-9]{12,32})(?![a-f0-9])/i)
    const code = fromLink ? fromLink[1] : /^[a-f0-9]{12,32}$/i.test(s) ? s : null
    return code ? code.toLowerCase() : null
}

const BAD_INVITE = "That doesn't look like an invite link or code. Ask for the link again."

export default function Groups() {
    const navigate = useNavigate()
    const q = useQuery({ queryKey: ['groups'], queryFn: listGroups })
    const [creating, setCreating] = useState(false)
    const [code, setCode] = useState('')
    const [joinError, setJoinError] = useState('')

    const join = (e: React.FormEvent) => {
        e.preventDefault()
        const c = parseInvite(code)
        if (!c) return setJoinError(BAD_INVITE)
        setJoinError('')
        navigate(`/join/${c}`)
    }

    const paste = async () => {
        try {
            const text = await navigator.clipboard.readText()
            setCode(text)
            setJoinError(text.trim() && !parseInvite(text) ? BAD_INVITE : '')
        } catch {
            setJoinError("Couldn't read the clipboard. Paste it into the box instead.")
        }
    }

    return (
        <div className="mx-auto max-w-3xl space-y-5 p-4">
            <PeopleTabs />

            <div className="rise flex items-center justify-between" style={stagger(0)}>
                <h2 className="font-display text-2xl font-semibold">Groups</h2>
                <button onClick={() => setCreating(true)} className="btn btn-primary btn-sm">
                    New group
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

            <form onSubmit={join} className="bg-card rise space-y-3 rounded-2xl p-4" style={stagger(5)}>
                <div>
                    <h3 className="text-sm font-semibold text-slate-500">Have an invite?</h3>
                    <p className="mt-1 text-xs text-slate-400">
                        Paste an invite link or code. You can also scan a group's QR code with your phone's camera.
                    </p>
                </div>

                <div className="flex gap-2">
                    <input
                        value={code}
                        onChange={(e) => {
                            setCode(e.target.value)
                            if (joinError) setJoinError('')
                        }}
                        placeholder="Invite link or code"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        aria-invalid={!!joinError}
                        className="field min-w-0 flex-1"
                    />
                    <button type="button" onClick={paste} className="btn btn-secondary shrink-0">
                        Paste
                    </button>
                </div>

                {joinError && (
                    <p role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs text-rose-600">
                        {joinError}
                    </p>
                )}

                <button type="submit" disabled={!code.trim()} className="btn btn-primary w-full">
                    Join group
                </button>
            </form>

            {creating && <GroupForm onClose={() => setCreating(false)} />}
        </div>
    )
}