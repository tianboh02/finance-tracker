import { formatCurrency, HOME_CURRENCY } from '../lib/format'
import { useCountUp } from '../lib/useCountUp'

type Props = { value: number; currency?: string; className?: string }

export default function AnimatedMoney({ value, currency = HOME_CURRENCY, className }: Props) {
    const v = useCountUp(value)
    return <span className={className}>{formatCurrency(v, currency)}</span>
}