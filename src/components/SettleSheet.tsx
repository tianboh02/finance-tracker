import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { addSettlement } from '../api/groups'
import { currencySymbol, formatCurrency, todayStr } from '../lib/format'
import { fromCents, toCents, validateAmount, validateDate, type Transfer } from '../lib/split'
import type { Group } from '../types'
import Sheet from './Sheet'

type Props = { group: Group; transfer: Transfer; fromName: string; toName: string; onClose: () => void }

export default function SettleSheet({ group, transfer, fromName, toName, onClose }: Props) {
    const qc = useQueryClient()
    const [amount, setAmount] = useState(transfer.amount.toFixed(2))
    const [date, setDate] = useState(todayStr())
    const [error, setError] = useState('')

    const money = (n: number) => formatCurrency(n, group.currency)
    const owed = toCents(transfer.amount)
    const a = validateAmount(amount)
    const remaining = a.ok && a.cents < owed ? owed - a.cents : 0

    const refresh = () => qc.invalidateQueries({ queryKey: ['g', group.id] })
    const save = useMutation({
        mutationFn: addSettlement,
        onSuccess: () => {
            refresh()
            onClose()
        },
        onError: (e: Error) => {
            setError(e.message)
            refresh() // the balances may have changed since this screen opened
        },
    })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        if (a.ok === false) return setError(a.error)
        if (a.cents > owed) return setError(`That is more than the ${money(transfer.amount)} owed`)
        const dateError = validateDate(date, 1)
        if (dateError) return setError(dateError)
        setError('')
        save.mutate({
            group_id: group.id,
            from_member: transfer.from,
            to_member: transfer.to,
            amount: a.cents / 100,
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
                    maxLength={14}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="font-display w-full bg-transparent py-3 pl-2 text-4xl font-semibold tabular-nums outline-none"
                />
            </div>
            {remaining > 0 && <p className="text-sm text-slate-500">Still owed afterwards: {money(fromCents(remaining))}</p>}

            <input
                type="date"
                min="2000-01-01"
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