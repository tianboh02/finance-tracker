import { formatMoney } from '../lib/format'
import { useCountUp } from '../lib/useCountUp'

export default function AnimatedMoney({ value, className }: { value: number; className?: string }) {
    const v = useCountUp(value)
    return <span className={className}>{formatMoney(v)}</span>
}