import { eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'
import { formatCell, toDateStr, todayStr } from '../lib/format'
import { stagger } from '../lib/stagger'

type Props = {
    monthDate: Date
    totals: Record<string, number>
    selected: string | null
    currency: string
    onSelect: (date: string) => void
}

const WEEK_STARTS_ON = 1
const HEADERS = WEEK_STARTS_ON === 1 ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export default function CalendarGrid({ monthDate, totals, selected, currency, onSelect }: Props) {
    const days = eachDayOfInterval({
        start: startOfWeek(startOfMonth(monthDate), { weekStartsOn: WEEK_STARTS_ON }),
        end: endOfWeek(endOfMonth(monthDate), { weekStartsOn: WEEK_STARTS_ON }),
    })
    const today = todayStr()
    const max = Math.max(0, ...Object.values(totals))

    return (
        <div className="bg-card rounded-2xl p-3 lg:p-4">
            <div className="grid grid-cols-7 pb-2 text-center text-xs font-medium text-slate-400">
                {HEADERS.map((h, i) => <div key={i}>{h}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1 lg:gap-1.5">
                {days.map((d, idx) => {
                    if (!isSameMonth(d, monthDate)) return <div key={d.toISOString()} />
                    const key = toDateStr(d)
                    const total = totals[key]
                    const isSel = key === selected
                    const ratio = total && max ? total / max : 0
                    const strong = !isSel && ratio > 0.6
                    const heat = !isSel && total ? { backgroundColor: `rgb(var(--heat) / ${0.12 + ratio * 0.65})` } : {}

                    return (
                        <button
                            key={key}
                            onClick={() => onSelect(key)}
                            style={{ ...heat, ...stagger(idx) }}
                            className={`anim-pop flex h-16 flex-col items-center justify-center gap-0.5 rounded-xl text-sm transition active:scale-95 lg:h-[4.5rem] ${isSel ? 'bg-accent-600 text-white' : strong ? 'text-white' : 'text-slate-800'
                                } ${key === today && !isSel ? 'ring-2 ring-accent-600' : ''}`}
                        >
                            <span className="font-semibold">{format(d, 'd')}</span>
                            <span
                                className={`text-[10px] leading-none font-medium ${isSel ? 'text-white/80' : strong ? 'text-white/90' : 'text-slate-500'
                                    }`}
                            >
                                {total ? formatCell(total, currency) : '·'}
                            </span>
                        </button>
                    )
                })}
            </div>
        </div>
    )
}