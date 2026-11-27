export function greeting(d: Date = new Date()) {
    const h = d.getHours()
    if (h < 6) return 'Good night'
    if (h < 12) return 'Good morning'
    if (h < 18) return 'Good afternoon'
    return 'Good evening'
}