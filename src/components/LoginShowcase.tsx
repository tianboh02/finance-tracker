import { useEffect, useRef, useState, type ReactNode } from 'react'

type Slide = {
    key: string
    tab: string
    title: string
    text: string
    visual: (on: boolean) => ReactNode
}

const bar = 'h-2 rounded-full bg-white/15'
const INTERVAL = 3400
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

export const SLIDES: Slide[] = [
    {
        key: 'budget',
        tab: 'Budget',
        title: 'Always know what is left',
        text: 'A monthly budget with a pace marker.',
        visual: (on) => (
            <>
                <p className="text-xs text-white/60">Left this month</p>
                <p className="font-display whitespace-nowrap text-4xl font-semibold tabular-nums xl:text-5xl">
                    $198.28
                </p>
                <div className={`relative mt-5 ${bar}`}>
                    <div
                        className="h-full rounded-full bg-[#9be0c4] transition-[width] duration-700 ease-out"
                        style={{ width: on ? '43%' : '0%' }}
                    />
                    <div className="absolute -top-1 left-[62%] h-4 w-0.5 rounded bg-white" />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 text-xs text-white/60">
                    <span className="truncate">Spent $151.72</span>
                    <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 font-medium text-white">
                        On track
                    </span>
                </div>
            </>
        ),
    },
    {
        key: 'quick',
        tab: 'Quick log',
        title: 'Log a spend in two taps',
        text: 'Presets and smart suggestions.',
        visual: (on) => (
            <>
                <div className="flex flex-wrap gap-1.5 text-xs">
                    {['★ 🍜 Kopi', '★ 🚌 MRT', '🍜 Lunch'].map((c, i) => (
                        <span
                            key={c}
                            className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 transition-all duration-300 ${i === 0 && on
                                    ? 'bg-[#9be0c4] font-semibold text-[#17372f]'
                                    : 'bg-white/10 text-white/90'
                                }`}
                        >
                            {c}
                        </span>
                    ))}
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 rounded-xl bg-white/10 px-3.5 py-3 xl:px-4 xl:py-3.5">
                    <span className="font-display whitespace-nowrap text-3xl font-semibold tabular-nums xl:text-4xl">
                        $1.50
                    </span>
                    <span className="shrink-0 rounded-lg bg-white px-3.5 py-1.5 text-xs font-semibold text-[#17372f] xl:px-4 xl:py-2 xl:text-sm">
                        Save
                    </span>
                </div>
                <p className="mt-3 text-xs text-white/50">Late entry? Pick any date.</p>
            </>
        ),
    },
    {
        key: 'trips',
        tab: 'Trips',
        title: 'Plan trips with travel mode',
        text: 'Own budget, currency and itinerary.',
        visual: (on) => (
            <>
                <div className="flex items-center gap-3">
                    <span className="shrink-0 text-4xl xl:text-5xl">🇯🇵</span>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-base font-semibold xl:text-lg">Tokyo in December</p>
                        <p className="truncate text-xs text-white/60">Day 3 of 7 · ≈ S$ 380 spent</p>
                    </div>
                </div>
                <span className="mt-3.5 inline-block self-start rounded-full bg-[#9be0c4] px-2.5 py-1 text-xs font-semibold text-[#17372f]">
                    Travel mode on
                </span>
                <div className={`mt-4 ${bar}`}>
                    <div
                        className="h-full rounded-full bg-[#9be0c4] transition-[width] duration-700 ease-out"
                        style={{ width: on ? '35%' : '0%' }}
                    />
                </div>
                <p className="mt-2.5 text-xs text-white/60">¥42,000 of ¥120,000</p>
            </>
        ),
    },
    {
        key: 'breakdown',
        tab: 'Breakdown',
        title: 'See where it went',
        text: 'Category breakdown, every month.',
        visual: (on) => {
            const rows = [
                ['🍜', 'Food', 52, '#f97316'],
                ['🚌', 'Transport', 28, '#0ea5e9'],
                ['🎮', 'Fun', 20, '#8b5cf6'],
            ] as const
            return (
                <>
                    <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-white/10">
                        {rows.map(([, , p, c]) => (
                            <div
                                key={c}
                                className="transition-[width] duration-700 ease-out"
                                style={{ width: on ? `${p}%` : '0%', background: c }}
                            />
                        ))}
                    </div>
                    <ul className="mt-5 space-y-3 text-sm">
                        {rows.map(([i, n, p]) => (
                            <li key={n} className="flex items-center gap-3">
                                <span className="text-lg">{i}</span>
                                <span className="flex-1 text-white/90">{n}</span>
                                <span className="tabular-nums text-white/60">{p}%</span>
                            </li>
                        ))}
                    </ul>
                </>
            )
        },
    },
]

/* Tablet & Desktop (sm+): 2x2 feature grid */
export function FeatureGrid() {
    const [on, setOn] = useState(false)
    useEffect(() => {
        const t = setTimeout(() => setOn(true), 350)
        return () => clearTimeout(t)
    }, [])

    return (
        <div className="grid grid-cols-2 gap-3.5 text-left md:gap-4 xl:gap-5">
            {SLIDES.map((s, i) => (
                <div
                    key={s.key}
                    className="rise flex flex-col rounded-2xl border border-white/10 bg-white/[0.07] p-4 md:p-5 xl:p-6"
                    style={{ ['--i' as string]: 3 + i }}
                >
                    <p className="text-sm font-semibold md:text-base">{s.title}</p>
                    <p className="mb-4 text-xs text-white/60">{s.text}</p>
                    <div className="flex flex-1 flex-col justify-center">{s.visual(on)}</div>
                </div>
            ))}
        </div>
    )
}

/* Phone (< sm): tabbed + swipeable, auto-rotating showcase */
export default function LoginShowcase() {
    const [idx, setIdx] = useState(0)
    const [drag, setDrag] = useState<number | null>(null)
    const startX = useRef(0)
    const n = SLIDES.length
    const go = (i: number) => setIdx(((i % n) + n) % n)

    useEffect(() => {
        if (drag !== null || reduced()) return
        const t = setTimeout(() => setIdx((i) => (i + 1) % n), INTERVAL)
        return () => clearTimeout(t)
    }, [idx, drag, n])

    const end = (dx: number) => {
        if (Math.abs(dx) > 45) go(idx + (dx < 0 ? 1 : -1))
        setDrag(null)
    }

    return (
        <div className="mx-auto w-full max-w-md select-none">
            {/* Interactive feature tabs */}
            <div
                role="tablist"
                aria-label="App features"
                className="mb-2.5 grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-white/[0.06] p-1"
            >
                {SLIDES.map((s, i) => (
                    <button
                        key={s.key}
                        type="button"
                        role="tab"
                        aria-selected={i === idx}
                        onClick={() => go(i)}
                        className={`truncate rounded-lg px-1 py-1.5 text-[11px] font-medium transition-all duration-200 min-[390px]:text-xs ${i === idx
                                ? 'bg-[#9be0c4] font-semibold text-[#17372f]'
                                : 'text-white/70 hover:text-white'
                            }`}
                    >
                        {s.tab}
                    </button>
                ))}
            </div>

            {/* Swipeable preview card */}
            <div
                className="touch-pan-y overflow-hidden"
                onPointerDown={(e) => {
                    startX.current = e.clientX
                    setDrag(0)
                    e.currentTarget.setPointerCapture(e.pointerId)
                }}
                onPointerMove={(e) => drag !== null && setDrag(e.clientX - startX.current)}
                onPointerUp={(e) => end(e.clientX - startX.current)}
                onPointerCancel={() => end(0)}
            >
                <div
                    className={`flex ${drag === null ? 'transition-transform duration-[350ms] ease-[cubic-bezier(0.32,0.72,0,1)]' : ''}`}
                    style={{ transform: `translateX(calc(${-idx * 100}% + ${drag ?? 0}px))` }}
                >
                    {SLIDES.map((s, i) => (
                        <div
                            key={s.key}
                            className="flex w-full shrink-0 flex-col pr-px text-left"
                            aria-hidden={i !== idx}
                        >
                            <div className="flex min-h-[13.5rem] flex-col rounded-2xl border border-white/10 bg-white/[0.07] p-4 min-[390px]:p-5">
                                <p className="text-sm font-semibold min-[390px]:text-base">{s.title}</p>
                                <p className="mb-3.5 text-xs text-white/60">{s.text}</p>
                                <div className="flex flex-1 flex-col justify-center">{s.visual(i === idx)}</div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}