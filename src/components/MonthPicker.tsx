import { addMonths, format, subMonths } from 'date-fns'
import Icon from './Icon'

type Props = { value: Date; onChange: (d: Date) => void }

export default function MonthPicker({ value, onChange }: Props) {
    const btn =
        'bg-card flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 active:scale-95'
    return (
        <div className="flex items-center justify-between">
            <button className={btn} onClick={() => onChange(subMonths(value, 1))} aria-label="Previous month">
                <Icon name="back" />
            </button>
            <span className="font-display text-lg font-semibold">{format(value, 'MMMM yyyy')}</span>
            <button className={btn} onClick={() => onChange(addMonths(value, 1))} aria-label="Next month">
                <Icon name="back" className="h-5 w-5 rotate-180" />
            </button>
        </div>
    )
}