import { useEffect, useRef, useState } from 'react'

export function useCountUp(target: number, duration = 700) {
    const [value, setValue] = useState(0)
    const from = useRef(0)

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            from.current = target
            setValue(target)
            return
        }
        const startVal = from.current
        const start = performance.now()
        let raf = 0
        const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration)
            const eased = 1 - Math.pow(1 - t, 3)
            const v = startVal + (target - startVal) * eased
            from.current = v
            setValue(v)
            if (t < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(raf)
    }, [target, duration])

    return value
}