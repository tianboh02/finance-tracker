import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { deleteTrip, fetchRate, saveTrip } from '../api/trips'
import { HOME_CURRENCY, todayStr } from '../lib/format'
import { useTravel } from '../lib/travel'
import { DESTINATIONS, type Trip } from '../types'
import Sheet from './Sheet'

const input = 'w-full rounded-xl bg-slate-100 px-4 py-3 outline-none'
const label = 'mb-1 block text-xs font-medium text-slate-500'

export default function TripForm({ initial, onClose }: { initial?: Trip; onClose: () => void }) {
    const qc = useQueryClient()
    const navigate = useNavigate()
    const { tripId: travelId, setTripId } = useTravel()

    const [name, setName] = useState(initial?.name ?? '')
    const [country, setCountry] = useState(initial?.country ?? '')
    const [flag, setFlag] = useState(initial?.flag ?? '🌍')
    const [currency, setCurrency] = useState(initial?.currency ?? '')
    const [start, setStart] = useState(initial?.start_date ?? todayStr())
    const [end, setEnd] = useState(initial?.end_date ?? todayStr())
    const [rate, setRate] = useState(initial?.rate ? String(initial.rate) : '')
    const [budget, setBudget] = useState(initial?.budget != null ? String(initial.budget) : '')
    const [fetching, setFetching] = useState(false)
    const [error, setError] = useState('')

    const code = currency.trim().toUpperCase()
    const known = DESTINATIONS.find(([c]) => c.toLowerCase() === country.trim().toLowerCase())
    const locked = !!known && currency === known[2]

    const pickCountry = (v: string) => {
        setCountry(v)
        const d = DESTINATIONS.find(([c]) => c.toLowerCase() === v.trim().toLowerCase())
        if (d) {
            setFlag(d[1])
            setCurrency(d[2])
            if (!name.trim()) setName(`${d[0]} trip`)
        }
    }

    const getRate = async () => {
        if (code.length !== 3) return setError('Enter a 3-letter currency code first')
        setFetching(true)
        setError('')
        try {
            const r = await fetchRate(HOME_CURRENCY, code)
            setRate(String(Math.round(r * 10000) / 10000))
        } catch {
            setError("Couldn't fetch the rate. Enter it by hand.")
        } finally {
            setFetching(false)
        }
    }

    const refresh = () => {
        for (const k of ['trips', 'trip', 'trip-totals']) qc.invalidateQueries({ queryKey: [k] })
    }

    const save = useMutation({
        mutationFn: saveTrip,
        onSuccess: (id) => {
            refresh()
            onClose()
            if (!initial) navigate(`/trips/${id}`)
        },
        onError: (e: Error) => setError(e.message),
    })
    const del = useMutation({
        mutationFn: deleteTrip,
        onSuccess: () => {
            if (initial && travelId === initial.id) setTripId(null)
            refresh()
            onClose()
            navigate('/trips')
        },
        onError: (e: Error) => setError(e.message),
    })

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        if (!name.trim() || !country.trim()) return setError('Add a trip name and destination')
        if (code.length !== 3) return setError('Currency must be a 3-letter code, e.g. JPY')
        if (end < start) return setError('End date is before the start date')
        const b = budget.trim() === '' ? null : parseFloat(budget)
        if (b !== null && !(b >= 0)) return setError('Budget must be a number')
        const r = rate.trim() === '' || code === HOME_CURRENCY ? null : parseFloat(rate)
        if (r !== null && !(r > 0)) return setError('Exchange rate must be above 0')
        setError('')
        save.mutate({
            id: initial?.id,
            name: name.trim(),
            country: country.trim(),
            flag,
            currency: code,
            rate: r,
            start_date: start,
            end_date: end,
            budget: b,
        })
    }

    return (
        <Sheet title={initial ? 'Edit trip' : 'New trip'} onClose={onClose} onSubmit={submit}>
            <div>
                <label className={label}>Destination</label>
                <input
                    list="destinations"
                    value={country}
                    onChange={(e) => pickCountry(e.target.value)}
                    placeholder="e.g. Japan"
                    className={input}
                />
                <datalist id="destinations">
                    {DESTINATIONS.map(([c]) => <option key={c} value={c} />)}
                </datalist>
            </div>

            <div>
                <label className={label}>Trip name</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tokyo in December" className={input} />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className={label}>Start</label>
                    <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={input} />
                </div>
                <div>
                    <label className={label}>End</label>
                    <input type="date" value={end} min={start} onChange={(e) => setEnd(e.target.value)} className={input} />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className={label}>Currency</label>
                    {locked ? (
                        <div className="flex items-center justify-between rounded-xl bg-slate-100 px-4 py-3">
                            <span className="font-medium text-slate-700">{currency}</span>
                            <span className="text-xs text-slate-400">auto</span>
                        </div>
                    ) : (
                        <input
                            value={currency}
                            maxLength={3}
                            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                            placeholder="e.g. JPY"
                            className={input}
                        />
                    )}
                </div>
                <div>
                    <label className={label}>Total budget {code && `(${code})`}</label>
                    <input inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="Optional" className={input} />
                </div>
            </div>

            {code.length === 3 && code !== HOME_CURRENCY && (
                <div>
                    <label className={label}>Exchange rate (optional, shows your home-currency equivalent)</label>
                    <div className="flex items-center gap-2">
                        <span className="shrink-0 text-sm text-slate-500">1 {HOME_CURRENCY} =</span>
                        <input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="0" className={input} />
                        <span className="shrink-0 text-sm text-slate-500">{code}</span>
                    </div>
                    <button type="button" onClick={getRate} disabled={fetching} className="mt-2 text-sm font-medium text-accent-700">
                        {fetching ? 'Fetching…' : "Get today's rate"}
                    </button>
                </div>
            )}

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <div className="flex gap-2">
                {initial && (
                    <button
                        type="button"
                        disabled={del.isPending}
                        onClick={() =>
                            confirm('Delete this trip and all its expenses and plans?') && del.mutate(initial.id)
                        }
                        className="rounded-xl border border-rose-300 px-4 py-3 font-semibold text-rose-600"
                    >
                        Delete
                    </button>
                )}
                <button
                    type="submit"
                    disabled={save.isPending}
                    className="flex-1 rounded-xl bg-accent-600 py-3 font-semibold text-white transition active:scale-[0.98] disabled:opacity-50"
                >
                    {save.isPending ? 'Saving…' : initial ? 'Save trip' : 'Create trip'}
                </button>
            </div>
        </Sheet>
    )
}