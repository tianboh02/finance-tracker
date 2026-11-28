export function PaceNote() {
    return (
        <p className="mt-3 flex items-center gap-2 text-[11px] text-white/50">
            <span className="inline-block h-3 w-0.5 rounded bg-white" />
            Where you'd be today if you spent evenly
        </p>
    )
}

export default function HeroBar({ pct, pace, over }: { pct: number; pace: number | null; over: boolean }) {
    return (
        <div className="relative h-2 rounded-full bg-white/15">
            <div
                className={`anim-grow h-full rounded-full ${over ? 'bg-[#f2a79e]' : 'bg-[#9be0c4]'}`}
                style={{ width: `${pct}%` }}
            />
            {pace !== null && (
                <div className="absolute -top-1 h-4 w-0.5 rounded bg-white" style={{ left: `${pace}%` }} />
            )}
        </div>
    )
}