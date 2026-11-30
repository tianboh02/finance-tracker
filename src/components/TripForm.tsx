import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { differenceInCalendarDays, parseISO } from 'date-fns'
import { deleteTrip, fetchRate, saveTrip } from '../api/trips'
import { todayStr } from '../lib/format'
import { useHomeCurrency } from '../lib/homeCurrency'
import { useTravel } from '../lib/travel'
import {
    MAX_COUNTRY, MAX_TRIP_DAYS, MAX_TRIP_NAME, validateDate, validateOptionalAmount, validateRate, validateText,
} from '../lib/validate'
import { COUNTRIES, DESTINATIONS, type Trip } from '../types'
import Sheet from './Sheet'

const OTHER = '__other'

export default function TripForm({ initial, onClose }: { initial?: Trip; onClose: () => void }) {
    const qc = useQueryClient()
    const navigate = useNavigate()
    const { tripId: travelId, setTripId } = useTravel()
    const { code: home } = useHomeCurrency()

    const knownAtStart = initial ? DESTINATIONS.some(([c]) => c === initial.country) : true
    const [other, setOther] = useState(!knownAtStart)
    const [homeCur, setHomeCur] = useState(initial?.home_currency ?? home)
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
    const stale = homeCur !== home // trip was made under a different main currency

    const pickCountry = (v: string) => {
        if (v === OTHER) {
            setOther(true)
            setCountry('')
            setCurrency('')
            setFlag('🌍')
            return
        }
        const d = DESTINATIONS.find(([c]) => c === v)
        if (!d) return
        setOther(false)
        setCountry(d[0])
        setFlag(d[1])
        setCurrency(d[2])
        if (!name.trim()) setName(`${d[0]} trip`)
    }

    // The end date never falls behind the start date
    const changeStart = (v: string) => {
        setStart(v)
        if (end < v) setEnd(v)
    }

    const getRate = async () => {
        if (!/^[A-Z]{3}$/.test(code)) return setError('Choose a destination or enter a 3-letter currency code first')
        setFetching(true)
        setError('')
        try {
            const r = await fetchRate(homeCur, code)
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
        const countryError = validateText(country, MAX_COUNTRY, 'Destination')
        if (countryError) return setError(countryError)
        const nameError = validateText(name, MAX_TRIP_NAME, 'Trip name')
        if (nameError) return setError(nameError)
        if (!/^[A-Z]{3}$/.test(code)) return setError('Currency must be a 3-letter code, like JPY')
        const flagText = flag.trim()
        if (!flagText || flagText.length > 16) return setError('Flag must be a single emoji')

        const startError = validateDate(start, 1830)
        if (startError) return setError(`Start date: ${startError}`)
        const endError = validateDate(end, 1830)
        if (endError) return setError(`End date: ${endError}`)
        if (end < start) return setError('The end date is before the start date')
        if (differenceInCalendarDays(parseISO(end), parseISO(start)) + 1 > MAX_TRIP_DAYS) {
            return setError(`A trip can be at most ${MAX_TRIP_DAYS} days`)
        }

        const b = validateOptionalAmount(budget, true)
        if (b.ok === false) return setError(`Budget: ${b.error}`)
        const r = code === homeCur ? ({ ok: true, value: null } as const) : validateRate(rate)
        if (r.ok === false) return setError(r.error)

        setError('')
        save.mutate({
            id: initial?.id,
            name: name.trim(),
            country: country.trim(),
            flag: flagText,
            currency: code,
            home_currency: homeCur,
            rate: r.value,
            start_date: start,
            end_date: end,
            budget: b.value,
        })
    }

    return (
        <Sheet title={initial ? 'Edit trip' : 'New trip'} onClose={onClose} onSubmit={submit}>
            <div>
                <label className="field-label">Destination</label>
                <select value={other ? OTHER : country} onChange={(e) => pickCountry(e.target.value)} className="field">
                    <option value="" disabled>Choose a country…</option>
                    {COUNTRIES.map(([c, f, cur]) => (
                        <option key={c} value={c}>{f} {c} · {cur}</option>
                    ))}
                    <option value={OTHER}>🌍 Other (enter manually)</option>
                </select>
            </div>

            {other && (
                <div className="grid grid-cols-[1fr_6rem] gap-3">
                    <div>
                        <label className="field-label">Country or region</label>
                        <input
                            value={country}
                            maxLength={MAX_COUNTRY}
                            onChange={(e) => setCountry(e.target.value)}
                            placeholder="e.g. Bhutan"
                            className="field"
                        />
                    </div>
                    <div>
                        <label className="field-label">Flag</label>
                        <input value={flag} maxLength={16} onChange={(e) => setFlag(e.target.value)} className="field text-center" />
                    </div>
                </div>
            )}

            <div>
                <label className="field-label">Trip name</label>
                <input
                    value={name}
                    maxLength={MAX_TRIP_NAME}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Tokyo in December"
                    className="field"
                />
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="field-label">Start</label>
                    <input type="date" min="2000-01-01" value={start} onChange={(e) => changeStart(e.target.value)} className="field" />
                </div>
                <div>
                    <label className="field-label">End</label>
                    <input type="date" min={start} value={end} onChange={(e) => setEnd(e.target.value)} className="field" />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="field-label">Currency</label>
                    {other ? (
                        <input
                            value={currency}
                            maxLength={3}
                            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                            placeholder="e.g. BTN"
                            className="field"
                        />
                    ) : (
                        <div className="flex items-center justify-between rounded-xl bg-slate-100 px-4 py-3">
                            <span className="font-medium text-slate-700">{currency || '–'}</span>
                            <span className="text-xs text-slate-400">auto</span>
                        </div>
                    )}
                </div>
                <div>
                    <label className="field-label">Total budget {code && `(${code})`}</label>
                    <input
                        inputMode="decimal"
                        maxLength={14}
                        value={budget}
                        onChange={(e) => setBudget(e.target.value)}
                        placeholder="Optional"
                        className="field"
                    />
                </div>
            </div>

            {/^[A-Z]{3}$/.test(code) && code !== homeCur && (
                <div>
                    <label className="field-label">Exchange rate (optional, shows your {homeCur} equivalent)</label>
                    <div className="flex items-center gap-2">
                        <span className="shrink-0 text-sm text-slate-500">1 {homeCur} =</span>
                        <input
                            inputMode="decimal"
                            maxLength={16}
                            value={rate}
                            onChange={(e) => setRate(e.target.value)}
                            placeholder="0"
                            className="field"
                        />
                        <span className="shrink-0 text-sm text-slate-500">{code}</span>
                    </div>
                    <button type="button" onClick={getRate} disabled={fetching} className="mt-2 text-sm font-medium text-accent-700">
                        {fetching ? 'Fetching…' : "Get today's rate"}
                    </button>
                </div>
            )}

            {stale && (
                <p className="rounded-xl bg-slate-100 p-3 text-xs text-slate-500">
                    This trip was set up with {homeCur} as your main currency. Your main currency is now {home}.{' '}
                    <button
                        type="button"
                        onClick={() => {
                            setHomeCur(home)
                            setRate('')
                        }}
                        className="font-medium text-accent-700"
                    >
                        Switch to {home}
                    </button>{' '}
                    (you'll need to re-enter the rate).
                </p>
            )}

            {error && <p className="text-sm text-rose-600">{error}</p>}

            <div className="flex gap-2">
                {initial && (
                    <button
                        type="button"
                        disabled={del.isPending}
                        onClick={() => confirm('Delete this trip and all its expenses and plans?') && del.mutate(initial.id)}
                        className="btn btn-danger"
                    >
                        Delete
                    </button>
                )}
                <button type="submit" disabled={save.isPending} className="btn btn-primary flex-1">
                    {save.isPending ? 'Saving…' : initial ? 'Save trip' : 'Create trip'}
                </button>
            </div>
        </Sheet>
    )
}