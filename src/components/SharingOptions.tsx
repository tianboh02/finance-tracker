import { HISTORY_OPTIONS, LEVEL_OPTIONS, type History, type Level } from '../lib/friendTypes'

export type ShareValue = { level: Level | 'off'; history: History }

type Props = {
    value: ShareValue
    onChange: (v: ShareValue) => void
    name: string
    allowOff?: boolean
}

export default function SharingOptions({ value, onChange, name, allowOff = true }: Props) {
    const off = value.level === 'off'
    const card = (on: boolean) =>
        `w-full rounded-xl border px-4 py-3 text-left transition active:scale-[0.99] ${on ? 'border-accent-600 bg-accent-50' : 'border-slate-200'
        }`

    const levels = [
        ...(allowOff
            ? [{ value: 'off' as const, label: 'Not shared', text: `${name} can't see your spending.` }]
            : []),
        ...LEVEL_OPTIONS,
    ]

    return (
        <div className="space-y-5">
            <div role="radiogroup" aria-label={`What ${name} can see`} className="space-y-2">
                <p className="text-xs font-medium text-slate-500">What {name} can see</p>
                {levels.map((o) => (
                    <button
                        type="button"
                        role="radio"
                        aria-checked={value.level === o.value}
                        key={o.value}
                        onClick={() => onChange({ ...value, level: o.value })}
                        className={card(value.level === o.value)}
                    >
                        <span className="block text-sm font-semibold">{o.label}</span>
                        <span className="block text-xs text-slate-500">{o.text}</span>
                    </button>
                ))}
            </div>

            <div
                role="radiogroup"
                aria-label="How far back"
                className={`space-y-2 transition ${off ? 'pointer-events-none opacity-40' : ''}`}
            >
                <p className="text-xs font-medium text-slate-500">How far back</p>
                {HISTORY_OPTIONS.map((o) => (
                    <button
                        type="button"
                        role="radio"
                        aria-checked={value.history === o.value}
                        disabled={off}
                        key={o.value}
                        onClick={() => onChange({ ...value, history: o.value })}
                        className={card(value.history === o.value)}
                    >
                        <span className="block text-sm font-semibold">{o.label}</span>
                        <span className="block text-xs text-slate-500">{o.text}</span>
                    </button>
                ))}
            </div>

            <p className="text-xs text-slate-400">
                Expenses you mark Private are never shown, at either level. Changes apply straight away.
            </p>
        </div>
    )
}