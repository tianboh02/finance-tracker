import { CURRENCIES, currencyName } from '../types'

type Props = { value: string; onChange: (code: string) => void }

export default function CurrencyPicker({ value, onChange }: Props) {
    return (
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-xl bg-slate-100 px-4 py-3 outline-none"
        >
            {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                    {c} · {currencyName(c)}
                </option>
            ))}
        </select>
    )
}