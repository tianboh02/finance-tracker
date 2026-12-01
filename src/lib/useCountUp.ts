import { useEffect, useRef, useState } from 'react'

// Numbers count up once, when the app first opens. After that, screens show their
// values straight away, so moving between pages never replays the animation.
let booted = false
if (typeof window !== 'undefined') {
    setTimeout(() => {
        booted = true
    }, 1800)
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useCountUp(target: number, duration = 700) {
    const skip = booted || reduced()
    const [value, setValue] = useState(skip ? target : 0)
    const from = useRef(skip ? target : 0)

    useEffect(() => {
        const startVal = from.current
        // Snap when nothing changes, when motion is reduced, or when a screen's data
        // simply arrives after the first few seconds of the session
        if (reduced() || target === startVal || (booted && startVal === 0)) {
            from.current = target
            setValue(target)
            return
        }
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