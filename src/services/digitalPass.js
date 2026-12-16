import { sessionAdapter } from '../auth/session-adapter.js'

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDateString(value) {
    return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

function requireDigitalId(data) {
    if (!isRecord(data) ||
        typeof data.fullName !== 'string' ||
        typeof data.studentCode !== 'string' ||
        typeof data.qrCode !== 'string' ||
        !data.qrCode ||
        !['active', 'inactive'].includes(data.status) ||
        !(data.department === null || typeof data.department === 'string') ||
        !(data.level === null || Number.isInteger(data.level))) {
        throw new TypeError('The student identity response did not match the supported API structure.')
    }

    return {
        fullName: data.fullName,
        studentCode: data.studentCode,
        qrCode: data.qrCode,
        status: data.status,
        department: data.department,
        level: data.level,
    }
}

function requireTimetable(data) {
    if (!Array.isArray(data) || data.some((day) =>
        !isRecord(day) ||
        !Number.isInteger(day.dayOfWeek) ||
        day.dayOfWeek < 0 ||
        day.dayOfWeek > 6 ||
        !Array.isArray(day.slots) ||
        day.slots.some((slot) =>
            !isRecord(slot) ||
            typeof slot.tutorialId !== 'string' ||
            typeof slot.tutorialTitle !== 'string' ||
            typeof slot.startTime !== 'string' ||
            typeof slot.endTime !== 'string' ||
            typeof slot.location !== 'string'))) {
        throw new TypeError('The timetable response did not match the supported API structure.')
    }

    return data
}

function requireReminders(data) {
    if (!Array.isArray(data) || data.some((reminder) =>
        !isRecord(reminder) ||
        typeof reminder.enrolmentId !== 'string' ||
        typeof reminder.tutorialId !== 'string' ||
        typeof reminder.tutorialTitle !== 'string' ||
        !isDateString(reminder.paidUntil))) {
        throw new TypeError('The reminders response did not match the supported API structure.')
    }

    return data.map(({ enrolmentId, tutorialId, tutorialTitle, paidUntil }) => ({
        enrolmentId,
        tutorialId,
        tutorialTitle,
        paidUntil,
    }))
}

export function createDigitalPassService(client = sessionAdapter) {
    async function getStudentPassData({ signal } = {}) {
        const [identity, timetable, reminders] = await Promise.all([
            client.requestAuthenticated('/me/id', { signal }),
            client.requestAuthenticated('/me/timetable', { signal }),
            client.requestAuthenticated('/me/reminders', { signal }),
        ])

        return {
            identity: requireDigitalId(identity),
            timetable: requireTimetable(timetable),
            reminders: requireReminders(reminders),
        }
    }

    return Object.freeze({ getStudentPassData })
}

export const digitalPassService = createDigitalPassService()
