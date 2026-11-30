import { CURRENCIES, currencyName } from '../types'

type Props = { value: string; onChange: (code: string) => void }

export default function CurrencyPicker({ value, onChange }: Props) {
    return (
        <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="field"
        >
            {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                    {c} · {currencyName(c)}
                </option>
            ))}
        </select>
    )
}