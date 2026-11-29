import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addSettlement } from '../api/groups'
import { currencySymbol, formatCurrency, todayStr } from '../lib/format'
import type { Transfer } from '../lib/split'
import type { Group } from '../types'
import Sheet from './Sheet'

type Props = { group: Group; transfer: Transfer; fromName: string; toName: string; onClose: () => void }

export default function SettleSheet({ group, transfer, fromName, toName, onClose }: Props) {
    const qc = useQueryClient()
    const [amount, setAmount] = useState(String(transfer.amount))
    const [date, setDate] = useState(todayStr())
    const [error, setError] = useState('')

    const money = (n: number) => formatCurrency(n, group.currency)
    const n = parseFloat(amount)
    const remaining = n > 0 && n < transfer.amount ? Math.round((transfer.amount - n) * 100) / 100 : 0

    const save = useMutation({
        mutationFn: addSettlement,
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ['g', group.id] })
            onClose()
        },
        onError: (e: Error) => setError(e.message),
    })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!(n > 0)) return setError('Enter an amount above 0')
        if (n > transfer.amount + 0.001) return setError(`That is more than the ${money(transfer.amount)} owed`)
        setError('')
        save.mutate({
            group_id: group.id,
            from_member: transfer.from,
            to_member: transfer.to,
            amount: Math.round(n * 100) / 100,
            date,
        })
    }

    return (
        <Sheet title="Mark payment received" subtitle={`${fromName} → ${toName}`} onClose={onClose} onSubmit={submit}>
            <p className="text-sm text-slate-600">
                {fromName} currently owes {toName} <b>{money(transfer.amount)}</b>. Enter what was actually paid. A
                smaller amount is fine, and the rest stays owed.
            </p>

            <div className="flex items-center rounded-xl bg-slate-100 px-4">
                <span className="font-display text-2xl text-slate-400">{currencySymbol(group.currency)}</span>
                <input
                    autoFocus
                    inputMode="decimal"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="font-display w-full bg-transparent py-3 pl-2 text-4xl font-semibold tabular-nums outline-none"
                />
            </div>
            {remaining > 0 && <p className="text-sm text-slate-500">Still owed afterwards: {money(remaining)}</p>}

            <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl bg-slate-100 px-4 py-3 outline-none"
            />

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <button
                type="submit"
                disabled={save.isPending}
                className="w-full rounded-xl bg-accent-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
            >
                {save.isPending ? 'Saving…' : 'Mark received'}
            </button>
        </Sheet>
    )
}