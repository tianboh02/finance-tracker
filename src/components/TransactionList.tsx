import { format, parseISO } from 'date-fns'
import { formatCurrency, HOME_CURRENCY } from '../lib/format'
import { stagger } from '../lib/stagger'
import { categoryColor, categoryIcon, type Transaction } from '../types'

type Props = {
    items: Transaction[]
    currency?: string
    showDate?: boolean
    onSelect: (t: Transaction) => void
}

export default function TransactionList({ items, currency = HOME_CURRENCY, showDate = false, onSelect }: Props) {
    if (items.length === 0) {
        return <p className="py-6 text-center text-sm text-slate-400">No transactions</p>
    }
    return (
        <ul className="bg-card divide-y divide-slate-100 overflow-hidden rounded-2xl">
            {items.map((t, i) => (
                <li key={t.id} className="rise" style={stagger(i)}>
                    <button
                        onClick={() => onSelect(t)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-slate-50 active:bg-slate-50"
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
                            </span>
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900">{formatCurrency(t.amount, currency)}</span>
                    </button>
                </li>
            ))}
        </ul>
    )
}