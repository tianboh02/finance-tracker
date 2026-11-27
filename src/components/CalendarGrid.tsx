import { eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, startOfMonth, startOfWeek } from 'date-fns'
import { formatCell, toDateStr, todayStr } from '../lib/format'
import { stagger } from '../lib/stagger'

type Props = {
    monthDate: Date
    totals: Record<string, number>
    selected: string | null
    onSelect: (date: string) => void
}

const WEEK_STARTS_ON = 1
const HEADERS = WEEK_STARTS_ON === 1 ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export default function CalendarGrid({ monthDate, totals, selected, onSelect }: Props) {
    const days = eachDayOfInterval({
        start: startOfWeek(startOfMonth(monthDate), { weekStartsOn: WEEK_STARTS_ON }),
        end: endOfWeek(endOfMonth(monthDate), { weekStartsOn: WEEK_STARTS_ON }),
    })
    const today = todayStr()
    const max = Math.max(0, ...Object.values(totals))

    return (
        <div className="rounded-3xl bg-card p-3 shadow-sm">
            <div className="grid grid-cols-7 pb-2 text-center text-xs font-medium text-slate-400">
                {HEADERS.map((h, i) => <div key={i}>{h}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
                {days.map((d, idx) => {
                    if (!isSameMonth(d, monthDate)) return <div key={d.toISOString()} />
                    const key = toDateStr(d)
                    const total = totals[key]
                    const isSel = key === selected
                    const ratio = total && max ? total / max : 0
                    const dark = !isSel && ratio > 0.6
                    const heat = !isSel && total ? { backgroundColor: `rgba(99,102,241,${0.1 + ratio * 0.65})` } : {}

                    return (
                        <button
                            key={key}
                            onClick={() => onSelect(key)}
                            style={{ ...heat, ...stagger(idx) }}
                            className={`anim-pop flex h-16 flex-col items-center justify-center gap-0.5 rounded-2xl text-sm transition active:scale-95 ${isSel ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/40' : dark ? 'text-white' : 'text-slate-800'
                                } ${key === today && !isSel ? 'ring-2 ring-indigo-500' : ''}`}
                        >
                            <span className="font-semibold">{format(d, 'd')}</span>
                            <span
                                className={`text-[10px] leading-none font-medium ${isSel ? 'text-indigo-100' : dark ? 'text-white/90' : 'text-slate-500'
                                    }`}
                            >
                                {total ? formatCell(total) : '·'}
                            </span>
                        </button>
                    )
                })}
            </div>
        </div>
    )
}