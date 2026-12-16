import assert from 'node:assert/strict'
import test from 'node:test'
import { createDigitalPassService } from './digitalPass.js'

const identity = {
    fullName: 'Ada Student',
    studentCode: 'student-code',
    qrCode: 'student-code.signature',
    status: 'active',
    department: 'Computer Science',
    level: 200,
    paidUntil: '2099-12-31T00:00:00.000Z',
}

const timetable = [{
    dayOfWeek: 2,
    slots: [{
        tutorialId: 'tutorial-1',
        tutorialTitle: 'CSC 201',
        startTime: '10:00',
        endTime: '12:00',
        location: 'ETF 2',
    }],
}]

test('digital pass uses the authenticated identity, timetable and reminder contracts', async () => {
    const calls = []
    const signal = new AbortController().signal
    const service = createDigitalPassService({
        requestAuthenticated: async (path, options) => {
            calls.push({ path, options })
            if (path === '/me/id') return identity
            if (path === '/me/timetable') return timetable
            return [{
                enrolmentId: 'enrolment-1',
                tutorialId: 'tutorial-1',
                tutorialTitle: 'CSC 201',
                paidUntil: '2026-12-20T10:00:00.000Z',
            }]
        },
    })

    const result = await service.getStudentPassData({ signal })

    assert.deepEqual(calls.map(({ path }) => path).sort(), [
        '/me/id',
        '/me/reminders',
        '/me/timetable',
    ])
    assert.ok(calls.every(({ options }) => options.signal === signal))
    assert.deepEqual(result.identity, {
        fullName: 'Ada Student',
        studentCode: 'student-code',
        qrCode: 'student-code.signature',
        status: 'active',
        department: 'Computer Science',
        level: 200,
    })
    assert.deepEqual(result.timetable, timetable)
    assert.equal(result.reminders[0].tutorialId, 'tutorial-1')
})

test('digital pass rejects malformed identity, schedule and expiry contracts', async (t) => {
    const valid = {
        '/me/id': identity,
        '/me/timetable': timetable,
        '/me/reminders': [],
    }

    for (const [path, response, message] of [
        ['/me/id', { ...identity, qrCode: '' }, /student identity response/],
        ['/me/timetable', [{ dayOfWeek: 8, slots: [] }], /timetable response/],
        ['/me/reminders', [{
            enrolmentId: 'enrolment-1',
            tutorialId: 'tutorial-1',
            tutorialTitle: 'CSC 201',
            paidUntil: 'not-a-date',
        }], /reminders response/],
    ]) {
        await t.test(path, async () => {
            const service = createDigitalPassService({
                requestAuthenticated: async (requestedPath) =>
                    requestedPath === path ? response : valid[requestedPath],
            })
            await assert.rejects(service.getStudentPassData(), message)
        })
    }
})
