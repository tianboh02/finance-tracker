import { format, parseISO } from 'date-fns'
import { formatCurrency, formatWithCode } from '../lib/format'
import type { FriendEntry } from '../lib/friendTypes'
import { stagger } from '../lib/stagger'
import { categoryColor, categoryIcon } from '../types'

type Props = { items: FriendEntry[]; countedCurrency: string; showDate?: boolean }

export default function FriendEntryList({ items, countedCurrency, showDate = false }: Props) {
    if (items.length === 0) {
        return <p className="py-6 text-center text-sm text-slate-400">No entries</p>
    }
    return (
        <ul className="bg-card divide-y divide-slate-100 overflow-hidden rounded-2xl">
            {items.map((t, i) => {
                const foreign = t.currency !== countedCurrency
                return (
                    <li
                        key={t.id}
                        className={`rise flex items-center gap-3 px-4 py-3 ${foreign ? 'opacity-70' : ''}`}
                        style={stagger(i)}
                    >
                        <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg"
                            style={{ background: categoryColor(t.category) + '22' }}
                        >
                            {categoryIcon(t.category)}
                        </span>
                        <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-slate-800">{t.note || t.category}</span>
                            <span className="block text-xs text-slate-400">
                                {t.category}
                                {showDate && ` · ${format(parseISO(t.date), 'EEE d MMM')}`}
                                {foreign && (
                                    <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-500">
                                        Not counted
                                    </span>
                                )}
                            </span>
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900">
                            {foreign ? formatWithCode(t.amount, t.currency) : formatCurrency(t.amount, t.currency)}
                        </span>
                    </li>
                )
            })}
        </ul>
    )
}