import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { acceptInvite, invitePreview } from '../api/friends'
import type { InviteStatus } from '../lib/friendTypes'
import SharingOptions, { type ShareValue } from '../components/SharingOptions'

const CODE = /^[a-f0-9]{32}$/

const PROBLEM: Record<Exclude<InviteStatus, 'ok' | 'already_friends'>, string> = {
    invalid: "This invite link isn't valid.",
    expired: 'This invite has expired. Ask for a new link.',
    used: 'You already used this invite, and the connection has since been removed. Ask for a new link.',
    revoked: 'This invite was cancelled. Ask for a new link.',
    self: "This is your own invite link. Send it to other people, and don't open it yourself.",
    full: 'This invite has reached its limit of people. Ask for a new link.',
}

export default function FriendInvite() {
    const { code = '' } = useParams()
    const navigate = useNavigate()
    const qc = useQueryClient()
    const valid = CODE.test(code)

    const preview = useQuery({
        queryKey: ['invite', code],
        queryFn: () => invitePreview(code),
        enabled: valid,
        retry: false,
    })

    const [shareBack, setShareBack] = useState(false)
    const [opts, setOpts] = useState<ShareValue>({ level: 'summary', history: 'from_now' })
    const [error, setError] = useState('')

    const accept = useMutation({
        mutationFn: () => acceptInvite(code, shareBack && opts.level !== 'off' ? opts.level : null, opts.history),
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['friends'] })
            navigate('/friends', { replace: true })
        },
        onError: (e: Error) => {
            setError(e.message)
            preview.refetch()
        },
    })

    const box = 'bg-card mx-auto max-w-md space-y-4 rounded-2xl p-5'

    if (!valid) {
        return (
            <div className="p-4">
                <div className={`${box} text-center`}>
                    <p className="font-semibold">{PROBLEM.invalid}</p>
                    <Link to="/friends" className="inline-block text-sm font-medium text-accent-700">Go to Friends</Link>
                </div>
            </div>
        )
    }

    if (preview.isLoading) return <p className="p-8 text-center text-sm text-slate-400">Loading…</p>

    if (preview.error || !preview.data) {
        return (
            <div className="p-4">
                <div className={`${box} text-center`}>
                    <p className="font-semibold">Could not load this invite</p>
                    <p className="text-sm text-slate-500">{(preview.error as Error | null)?.message ?? 'Try again.'}</p>
                    <button onClick={() => preview.refetch()} className="text-sm font-medium text-accent-700">Try again</button>
                </div>
            </div>
        )
    }

    const { status, name } = preview.data

    if (status === 'already_friends') {
        return (
            <div className="p-4">
                <div className={`${box} text-center`}>
                    <h2 className="font-display text-2xl font-semibold">
                        You're already connected{name ? ` with ${name}` : ''}
                    </h2>
                    <p className="text-sm text-slate-500">
                        Nothing more to do here. You can choose what you share on the Friends page.
                    </p>
                    <Link
                        to="/friends"
                        className="inline-block rounded-xl bg-accent-600 px-5 py-3 text-sm font-semibold text-white"
                    >
                        Open Friends
                    </Link>
                </div>
            </div>
        )
    }

    if (status !== 'ok') {
        return (
            <div className="p-4">
                <div className={`${box} text-center`}>
                    <p className="font-semibold">{PROBLEM[status]}</p>
                    <Link to="/friends" className="inline-block text-sm font-medium text-accent-700">Go to Friends</Link>
                </div>
            </div>
        )
    }

    const who = name ?? 'This person'

    return (
        <div className="p-4">
            <form
                onSubmit={(e) => {
                    e.preventDefault()
                    setError('')
                    accept.mutate()
                }}
                className={box}
            >
                <div>
                    <p className="text-xs text-slate-400">Friend invite</p>
                    <h2 className="font-display text-2xl font-semibold">{who} wants to connect</h2>
                    <p className="mt-1 text-sm text-slate-500">
                        {who} can choose to let you view their spending. You can only look, never edit. Nothing of yours is
                        shared unless you turn it on below.
                    </p>
                </div>

                <label className="flex items-center gap-3 rounded-xl bg-slate-100 px-4 py-3 text-sm">
                    <input
                        type="checkbox"
                        checked={shareBack}
                        onChange={(e) => setShareBack(e.target.checked)}
                        className="h-4 w-4 accent-[var(--color-accent-600)]"
                    />
                    Also share my spending with {who}
                </label>

                {shareBack && <SharingOptions value={opts} onChange={setOpts} name={who} allowOff={false} />}

                {error && <p className="text-sm text-rose-600">{error}</p>}

                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => navigate('/friends')}
                        className="rounded-xl border border-slate-200 px-4 py-3 font-semibold text-slate-600"
                    >
                        Not now
                    </button>
                    <button
                        type="submit"
                        disabled={accept.isPending}
                        className="flex-1 rounded-xl bg-accent-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
                    >
                        {accept.isPending ? 'Connecting…' : 'Accept'}
                    </button>
                </div>
            </form>
        </div>
    )
}