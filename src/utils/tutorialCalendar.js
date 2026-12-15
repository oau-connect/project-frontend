const LAGOS_TIME_ZONE = 'Africa/Lagos'
const DAY_MS = 24 * 60 * 60 * 1000

function getLagosCalendarDate(value) {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: LAGOS_TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
    }).formatToParts(value)
    const values = Object.fromEntries(parts.map(({ type, value: part }) => [type, part]))
    return {
        year: Number(values.year),
        month: Number(values.month),
        day: Number(values.day),
    }
}

export function getLagosDateWindow(now = new Date(), length = 5) {
    if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
        throw new TypeError('A valid reference date is required.')
    }
    if (!Number.isInteger(length) || length < 1) {
        throw new RangeError('The date window length must be a positive integer.')
    }

    const today = getLagosCalendarDate(now)
    const todayUtc = Date.UTC(today.year, today.month - 1, today.day)

    return Array.from({ length }, (_, offset) => {
        const date = new Date(todayUtc + offset * DAY_MS)
        const year = date.getUTCFullYear()
        const month = date.getUTCMonth() + 1
        const day = date.getUTCDate()
        const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        const dateAtNoon = new Date(Date.UTC(year, month - 1, day, 12))

        return {
            dateKey,
            dayOfWeek: date.getUTCDay(),
            weekdayShort: new Intl.DateTimeFormat('en-US', {
                timeZone: LAGOS_TIME_ZONE,
                weekday: 'short',
            }).format(dateAtNoon),
            weekday: new Intl.DateTimeFormat('en-US', {
                timeZone: LAGOS_TIME_ZONE,
                weekday: 'long',
            }).format(dateAtNoon),
            day,
            monthShort: new Intl.DateTimeFormat('en-US', {
                timeZone: LAGOS_TIME_ZONE,
                month: 'short',
            }).format(dateAtNoon),
            monthLong: new Intl.DateTimeFormat('en-US', {
                timeZone: LAGOS_TIME_ZONE,
                month: 'long',
            }).format(dateAtNoon),
            year,
            isToday: offset === 0,
        }
    })
}

export function getTutorialSlotsForDate(tutorials, date) {
    if (!Array.isArray(tutorials) || !date) return []

    return tutorials.flatMap((tutorial) =>
        (Array.isArray(tutorial.scheduleSlots) ? tutorial.scheduleSlots : [])
            .filter((slot) => slot.dayOfWeek === date.dayOfWeek)
            .map((slot) => ({ tutorial, slot })),
    ).sort((first, second) =>
        first.slot.startTime.localeCompare(second.slot.startTime),
    )
}

export function getTimetableSlotsForDate(timetable, date) {
    if (!Array.isArray(timetable) || !date) return []
    const day = timetable.find((item) => item.dayOfWeek === date.dayOfWeek)
    if (!Array.isArray(day?.slots)) return []
    return [...day.slots].sort((first, second) =>
        first.startTime.localeCompare(second.startTime),
    )
}

export function getNextTimetableSlot(timetable, dates, now = new Date()) {
    const currentTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: LAGOS_TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(now)

    for (const date of dates) {
        const nextSlot = getTimetableSlotsForDate(timetable, date)
            .find((slot) => !date.isToday || slot.startTime > currentTime)
        if (nextSlot) return { date, slot: nextSlot }
    }
    return null
}

export function getNextScheduleSortValue(tutorial, now = new Date()) {
    const today = getLagosCalendarDate(now)
    const dayOfWeek = new Date(Date.UTC(today.year, today.month - 1, today.day)).getUTCDay()
    const currentTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: LAGOS_TIME_ZONE,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(now)

    return (tutorial.scheduleSlots || []).reduce((soonest, slot) => {
        let dayOffset = (slot.dayOfWeek - dayOfWeek + 7) % 7
        if (dayOffset === 0 && slot.startTime <= currentTime) dayOffset = 7
        const [hour, minute] = slot.startTime.split(':').map(Number)
        return Math.min(soonest, dayOffset * 1440 + hour * 60 + minute)
    }, Number.POSITIVE_INFINITY)
}

export function normalizeCourseCode(value) {
    return typeof value === 'string'
        ? value.replace(/[^a-z\d]/gi, '').toUpperCase()
        : ''
}

export function formatNaira(priceKobo) {
    if (typeof priceKobo !== 'number' || !Number.isFinite(priceKobo)) return null
    return new Intl.NumberFormat('en-NG', {
        style: 'currency',
        currency: 'NGN',
        maximumFractionDigits: 2,
    }).format(priceKobo / 100)
}
