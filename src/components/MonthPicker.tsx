import { addMonths, format, subMonths } from 'date-fns'

type Props = { value: Date; onChange: (d: Date) => void }

export default function MonthPicker({ value, onChange }: Props) {
    const btn = 'flex h-10 w-10 items-center justify-center rounded-full bg-card text-lg shadow-sm active:scale-95'
    return (
        <div className="flex items-center justify-between">
            <button className={btn} onClick={() => onChange(subMonths(value, 1))} aria-label="Previous month">‹</button>
            <span className="text-lg font-semibold">{format(value, 'MMMM yyyy')}</span>
            <button className={btn} onClick={() => onChange(addMonths(value, 1))} aria-label="Next month">›</button>
        </div>
    )
}