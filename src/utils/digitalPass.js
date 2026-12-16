import { getLagosDateWindow, getTimetableSlotsForDate } from './tutorialCalendar.js'

function nextOccurrence(timetable, tutorialId, now) {
    const tutorialTimetable = timetable.map(({ dayOfWeek, slots }) => ({
        dayOfWeek,
        slots: slots.filter((slot) => slot.tutorialId === tutorialId),
    })).filter(({ slots }) => slots.length > 0)
    const currentTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Lagos',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).format(now)

    for (const date of getLagosDateWindow(now, 8)) {
        const slot = getTimetableSlotsForDate(tutorialTimetable, date)
            .find((item) => !date.isToday || item.startTime > currentTime)
        if (slot) return { date, slot }
    }

    return null
}

export function createPasses(passData, now = new Date()) {
    if (!passData || !Array.isArray(passData.timetable)) return []

    const tutorials = new Map()
    for (const day of passData.timetable) {
        for (const slot of day.slots) {
            const existing = tutorials.get(slot.tutorialId) || {
                id: slot.tutorialId,
                title: slot.tutorialTitle,
                scheduleSlots: [],
            }
            existing.scheduleSlots.push({ ...slot, dayOfWeek: day.dayOfWeek })
            tutorials.set(slot.tutorialId, existing)
        }
    }

    const reminderByTutorial = new Map(
        passData.reminders.map((reminder) => [reminder.tutorialId, reminder]),
    )

    return [...tutorials.values()]
        .map((tutorial) => {
            const occurrence = nextOccurrence(passData.timetable, tutorial.id, now)
            const reminder = reminderByTutorial.get(tutorial.id)
            const expiresAt = reminder ? new Date(reminder.paidUntil) : null

            return {
                ...tutorial,
                occurrence,
                expiresAt,
                status: expiresAt && expiresAt <= now ? 'expired' : 'active',
            }
        })
        .sort((first, second) => {
            if (!first.occurrence) return 1
            if (!second.occurrence) return -1
            return first.occurrence.date.dateKey.localeCompare(second.occurrence.date.dateKey) ||
                first.occurrence.slot.startTime.localeCompare(second.occurrence.slot.startTime)
        })
}

export function formatPassDate(date) {
    if (!date) return 'Schedule unavailable'
    return `${date.weekdayShort} ${date.day} ${date.monthShort}`
}

export function formatPassExpiry(value) {
    if (!(value instanceof Date) || Number.isNaN(value.getTime())) return null
    return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Africa/Lagos',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(value)
}
