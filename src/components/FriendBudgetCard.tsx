import { format, getDaysInMonth, isSameMonth } from 'date-fns'
import { formatCurrency } from '../lib/format'
import AnimatedMoney from './AnimatedMoney'
import HeroBar, { PaceNote } from './HeroBar'

type Props = {
    monthDate: Date
    spent: number
    currency: string
    budget: { amount: number; from: string } | null
}

export default function FriendBudgetCard({ monthDate, spent, currency, budget }: Props) {
    const now = new Date()
    const isCurrent = isSameMonth(monthDate, now)
    const amount = budget?.amount ?? 0
    const left = amount - spent
    const pct = amount > 0 ? Math.min(100, (spent / amount) * 100) : 0
    const pace = isCurrent ? (now.getDate() / getDaysInMonth(monthDate)) * 100 : null
    const onTrack = pct <= (pace ?? 100)
    const money = (n: number) => formatCurrency(n, currency)

    return (
        <div className="rounded-2xl bg-hero p-5 text-white lg:p-6">
            <div className="flex items-center justify-between text-sm text-white/70">
                <span>{format(monthDate, 'MMMM yyyy')}</span>
                <span className="rounded-lg border border-white/25 px-3 py-1 text-xs font-medium">View only</span>
            </div>

            {budget ? (
                <div>
                    <p className="mt-4 text-sm text-white/70">{left < 0 ? 'Over budget by' : 'Left this month'}</p>
                    <AnimatedMoney
                        value={Math.abs(left)}
                        currency={currency}
                        className="font-display block text-5xl font-semibold tracking-tight tabular-nums"
                    />
                    <div className="mt-5">
                        <HeroBar pct={pct} pace={pace} over={left < 0} />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-white/70">
                        <span>Spent {money(spent)}</span>
                        {isCurrent && (
                            <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-white">
                                {left < 0 ? 'Over budget' : onTrack ? 'On track' : 'Ahead of pace'}
                            </span>
                        )}
                        <span>of {money(amount)}</span>
                    </div>
                    {isCurrent && <PaceNote />}
                </div>
            ) : (
                <div>
                    <p className="mt-4 text-sm text-white/70">Spent this month</p>
                    <AnimatedMoney
                        value={spent}
                        currency={currency}
                        className="font-display block text-5xl font-semibold tracking-tight tabular-nums"
                    />
                    <p className="mt-3 text-sm text-white/60">No budget set for this month.</p>
                </div>
            )}
        </div>
    )
}