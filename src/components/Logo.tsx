const base = import.meta.env.BASE_URL

export default function Logo({ className = 'h-9 w-9', named = false }: { className?: string; named?: boolean }) {
    return (
        <img
            src={`${base}${named ? 'logo-name.svg' : 'logo.svg'}`}
            alt="Monovra"
            className={`${className} shrink-0`}
            draggable={false}
        />
    )
}