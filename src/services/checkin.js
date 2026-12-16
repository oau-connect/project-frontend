import { sessionAdapter } from '../auth/session-adapter.js'

const checkinReasons = new Set([
    'INVALID_CODE',
    'NOT_YOUR_TUTORIAL',
    'NOT_ENROLLED',
    'EXPIRED',
    'ALREADY_CHECKED_IN',
])

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isStudentSummary(value) {
    return value === null || (isRecord(value) &&
        typeof value.name === 'string' &&
        (value.level === null || Number.isFinite(value.level)) &&
        (value.department === null || typeof value.department === 'string'))
}

function requireCheckinResult(data) {
    if (!isRecord(data) || typeof data.allowed !== 'boolean' || !isStudentSummary(data.student)) {
        throw new TypeError('The check-in response did not match the supported API structure.')
    }

    if (data.allowed) {
        if (data.reason !== null || !isRecord(data.student)) {
            throw new TypeError('The API did not confirm an accepted check-in.')
        }
    } else if (typeof data.reason !== 'string' || !checkinReasons.has(data.reason)) {
        throw new TypeError('The API returned an unsupported check-in result.')
    }

    return data
}

function requireParticipants(data) {
    if (!isRecord(data) || typeof data.tutorialId !== 'string' ||
        typeof data.attendanceDate !== 'string' ||
        !Number.isInteger(data.totalEnrolled) ||
        !Number.isInteger(data.checkedInToday) ||
        !Number.isInteger(data.absentToday) ||
        !Array.isArray(data.participants)) {
        throw new TypeError('The participant response did not match the supported API structure.')
    }

    const validParticipants = data.participants.every((participant) => (
        isRecord(participant) &&
        typeof participant.studentId === 'string' &&
        (participant.studentCode === null || typeof participant.studentCode === 'string') &&
        typeof participant.fullName === 'string' &&
        (participant.level === null || Number.isFinite(participant.level)) &&
        (participant.department === null || typeof participant.department === 'string') &&
        ['checked_in', 'absent'].includes(participant.attendanceStatus) &&
        Array.isArray(participant.attendanceHistory) &&
        participant.attendanceHistory.every((entry) =>
            isRecord(entry) &&
            typeof entry.createdAt === 'string' &&
            typeof entry.method === 'string')
    ))
    if (!validParticipants) {
        throw new TypeError('The participant response contains unsupported student or attendance data.')
    }

    return data
}

export function createCheckinService(client = sessionAdapter) {
    return Object.freeze({
        checkinWithCode({ code, tutorialId }, { signal } = {}) {
            if (typeof code !== 'string' || !code || typeof tutorialId !== 'string' || !tutorialId) {
                throw new TypeError('A signed student code and tutorial ID are required.')
            }
            return client.requestAuthenticated('/checkin', {
                method: 'POST',
                body: { code, tutorialId },
                signal,
            }).then(requireCheckinResult)
        },

        checkinManually({ studentCode, studentId, tutorialId }, { signal } = {}) {
            const hasStudentCode = typeof studentCode === 'string' && studentCode.length > 0
            const hasStudentId = typeof studentId === 'string' && studentId.length > 0
            if (typeof tutorialId !== 'string' || !tutorialId ||
                (studentCode !== undefined && !hasStudentCode) ||
                (studentId !== undefined && !hasStudentId) ||
                (hasStudentCode === hasStudentId)) {
                throw new TypeError('Provide exactly one student code or student ID and a tutorial ID.')
            }
            const body = { tutorialId }
            if (hasStudentCode) body.studentCode = studentCode
            if (hasStudentId) body.studentId = studentId
            return client.requestAuthenticated('/checkin/manual', {
                method: 'POST',
                body,
                signal,
            }).then(requireCheckinResult)
        },

        getParticipants(tutorialId, { signal } = {}) {
            if (typeof tutorialId !== 'string' || !tutorialId) {
                throw new TypeError('A tutorial ID is required.')
            }
            return client.requestAuthenticated(
                `/tutor/tutorials/${encodeURIComponent(tutorialId)}/participants`,
                { signal },
            ).then(requireParticipants)
        },
    })
}

export const checkinService = createCheckinService()
