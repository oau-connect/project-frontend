import assert from 'node:assert/strict'
import test from 'node:test'
import { createCheckinService } from './checkin.js'

function makeClient(response) {
    const calls = []
    return {
        calls,
        service: createCheckinService({
            requestAuthenticated: async (path, options) => {
                calls.push({ path, options })
                return typeof response === 'function' ? response(path, options) : response
            },
        }),
    }
}

const tutorialId = '11111111-1111-4111-8111-111111111111'
const student = { name: 'Ada Student', level: 200, department: 'Computer Science' }

test('QR check-in uses the authenticated endpoint and preserves a rejected HTTP-success result', async () => {
    const client = makeClient({ allowed: false, reason: 'EXPIRED', student })
    const result = await client.service.checkinWithCode({ code: 'signed-code', tutorialId })

    assert.deepEqual(client.calls[0], {
        path: '/checkin',
        options: { method: 'POST', body: { code: 'signed-code', tutorialId }, signal: undefined },
    })
    assert.equal(result.allowed, false)
    assert.equal(result.reason, 'EXPIRED')
})

test('manual check-in sends exactly one supported student identifier', async () => {
    const client = makeClient({ allowed: true, reason: null, student })
    const result = await client.service.checkinManually({ studentCode: 'OAUC-ABC123', tutorialId })

    assert.equal(result.allowed, true)
    assert.deepEqual(client.calls[0].options.body, { tutorialId, studentCode: 'OAUC-ABC123' })
})

test('manual participant check-in may use the backend-provided student ID', async () => {
    const client = makeClient({ allowed: false, reason: 'ALREADY_CHECKED_IN', student })
    await client.service.checkinManually({
        studentId: '22222222-2222-4222-8222-222222222222',
        tutorialId,
    })

    assert.deepEqual(client.calls[0].options.body, {
        tutorialId,
        studentId: '22222222-2222-4222-8222-222222222222',
    })
})

test('malformed success-shaped payloads never count as accepted check-ins', async () => {
    for (const payload of [
        { success: true },
        { allowed: true, reason: 'INVALID_CODE', student },
        { allowed: true, reason: null, student: null },
        { allowed: false, reason: 'UNSUPPORTED', student: null },
    ]) {
        const client = makeClient(payload)
        await assert.rejects(
            client.service.checkinWithCode({ code: 'signed-code', tutorialId }),
            TypeError,
        )
    }
})

test('participant roster uses the authenticated tutor-owned route and validates its response', async () => {
    const roster = {
        tutorialId,
        attendanceDate: '2026-12-16',
        totalEnrolled: 1,
        checkedInToday: 1,
        absentToday: 0,
        participants: [{
            studentId: '22222222-2222-4222-8222-222222222222',
            studentCode: 'OAUC-ABC123',
            fullName: 'Ada Student',
            level: 200,
            department: 'Computer Science',
            attendanceStatus: 'checked_in',
            attendanceHistory: [{ createdAt: '2026-12-15T23:20:00.000Z', method: 'qr' }],
        }],
    }
    const client = makeClient(roster)

    assert.equal(await client.service.getParticipants(tutorialId), roster)
    assert.equal(client.calls[0].path, `/tutor/tutorials/${tutorialId}/participants`)

    const malformed = makeClient({ ...roster, participants: [{ ...roster.participants[0], studentId: null }] })
    await assert.rejects(malformed.service.getParticipants(tutorialId), TypeError)
})
