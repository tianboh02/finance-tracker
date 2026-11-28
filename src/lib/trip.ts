import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { todayStr } from './format'
import type { Trip } from '../types'

export function tripInfo(t: Trip) {
    const today = todayStr()
    const totalDays = differenceInCalendarDays(parseISO(t.end_date), parseISO(t.start_date)) + 1
    const status: 'upcoming' | 'active' | 'past' =
        today < t.start_date ? 'upcoming' : today > t.end_date ? 'past' : 'active'
    const dayNo =
        status === 'active'
            ? differenceInCalendarDays(new Date(), parseISO(t.start_date)) + 1
            : status === 'past'
                ? totalDays
                : 0
    const daysToStart =
        status === 'upcoming' ? differenceInCalendarDays(parseISO(t.start_date), new Date()) : 0
    return { totalDays, status, dayNo, daysToStart }
}

export function tripRange(t: Pick<Trip, 'start_date' | 'end_date'>) {
    const s = parseISO(t.start_date)
    const e = parseISO(t.end_date)
    const sameYear = s.getFullYear() === e.getFullYear()
    return `${format(s, sameYear ? 'd MMM' : 'd MMM yyyy')} – ${format(e, 'd MMM yyyy')}`
}