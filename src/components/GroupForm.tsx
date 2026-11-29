import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '../auth/AuthProvider'
import { createGroup } from '../api/groups'
import { useHomeCurrency } from '../lib/homeCurrency'
import { greetingName } from '../lib/user'
import CurrencyPicker from './CurrencyPicker'
import Sheet from './Sheet'
import { MAX_GROUP_NAME, validateName } from '../lib/split'

const input = 'w-full rounded-xl bg-slate-100 px-4 py-3 outline-none'
const label = 'mb-1 block text-xs font-medium text-slate-500'

export default function GroupForm({ onClose }: { onClose: () => void }) {
    const { user } = useAuth()
    const { code: home } = useHomeCurrency()
    const navigate = useNavigate()
    const qc = useQueryClient()

    const [name, setName] = useState('')
    const [currency, setCurrency] = useState(home)
    const [me, setMe] = useState(greetingName(user))
    const [error, setError] = useState('')

    const create = useMutation({
        mutationFn: () => createGroup(name.trim(), currency, me.trim()),
        onSuccess: (id) => {
            qc.invalidateQueries({ queryKey: ['groups'] })
            onClose()
            navigate(`/groups/${id}`)
        },
        onError: (e: Error) => setError(e.message),
    })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        const groupError = validateName(name, [], 'Group name', MAX_GROUP_NAME)
        if (groupError) return setError(groupError)
        const meError = validateName(me, [], 'Your name')
        if (meError) return setError(meError)
        setError('')
        create.mutate()
    }

    return (
        <Sheet title="New group" onClose={onClose} onSubmit={submit}>
            <div>
                <label className={label}>Group name</label>
                <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="Friday dinner, Bali trip…" className={input} />
            </div>
            <div>
                <label className={label}>Currency</label>
                <CurrencyPicker value={currency} onChange={setCurrency} />
            </div>
            <div>
                <label className={label}>Your name in this group</label>
                <input value={me} onChange={(e) => setMe(e.target.value)} className={input} />
            </div>
            {error && <p className="text-sm text-rose-600">{error}</p>}
            <button
                type="submit"
                disabled={create.isPending}
                className="w-full rounded-xl bg-accent-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
            >
                {create.isPending ? 'Creating…' : 'Create group'}
            </button>
        </Sheet>
    )
}