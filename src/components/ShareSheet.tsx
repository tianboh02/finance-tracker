import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { clearShare, setShare } from '../api/friends'
import type { Friend } from '../lib/friendTypes'
import SharingOptions, { type ShareValue } from './SharingOptions'
import Sheet from './Sheet'

export default function ShareSheet({ friend, onClose }: { friend: Friend; onClose: () => void }) {
    const qc = useQueryClient()
    const start: ShareValue = friend.i_share
        ? { level: friend.i_share.level, history: friend.i_share.history }
        : { level: 'off', history: 'from_now' }
    const [value, setValue] = useState<ShareValue>(start)
    const [error, setError] = useState('')

    const changed = value.level !== start.level || (value.level !== 'off' && value.history !== start.history)

    const save = useMutation({
        mutationFn: async (v: ShareValue) => {
            if (v.level === 'off') return clearShare(friend.id)
            return setShare(friend.id, v.level, v.history)
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['friends'] })
            onClose()
        },
        onError: (e: Error) => setError(e.message),
    })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        save.mutate(value)
    }

    return (
        <Sheet title={`What ${friend.name} can see`} subtitle="Your spending" onClose={onClose} onSubmit={submit}>
            <SharingOptions value={value} onChange={setValue} name={friend.name} />
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <button
                type="submit"
                disabled={save.isPending || !changed}
                className="w-full rounded-xl bg-accent-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-40"
            >
                {save.isPending ? 'Saving…' : 'Save'}
            </button>
        </Sheet>
    )
}