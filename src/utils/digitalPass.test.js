import assert from 'node:assert/strict'
import test from 'node:test'
import { createPasses, formatPassDate, formatPassExpiry } from './digitalPass.js'

const data = {
    identity: {
        fullName: 'Ada Student',
        status: 'active',
        paidUntil: '2026-12-17T00:00:00.000Z',
    },
    timetable: [
        {
            dayOfWeek: 2,
            slots: [
                { tutorialId: 'tutorial-1', tutorialTitle: 'CSC 201', startTime: '10:00', endTime: '12:00', location: 'ETF 2' },
                { tutorialId: 'tutorial-2', tutorialTitle: 'MTH 202', startTime: '13:00', endTime: '14:00', location: 'ODLT' },
            ],
        },
        {
            dayOfWeek: 4,
            slots: [
                { tutorialId: 'tutorial-1', tutorialTitle: 'CSC 201', startTime: '09:00', endTime: '10:00', location: 'ETF 3' },
            ],
        },
    ],
    reminders: [{
        enrolmentId: 'enrolment-1',
        tutorialId: 'tutorial-2',
        tutorialTitle: 'MTH 202',
        paidUntil: '2026-12-20T10:00:00.000Z',
    }],
}

test('pass data groups repeated schedule slots by tutorial and keeps expiry tutorial-scoped', () => {
    const now = new Date('2026-12-15T08:00:00.000Z')
    const passes = createPasses(data, now)
    const first = passes.find(({ id }) => id === 'tutorial-1')
    const second = passes.find(({ id }) => id === 'tutorial-2')

    assert.equal(passes.length, 2)
    assert.equal(first.scheduleSlots.length, 2)
    assert.equal(first.expiresAt, null)
    assert.equal(second.expiresAt.toISOString(), '2026-12-20T10:00:00.000Z')
    assert.equal(first.occurrence.slot.location, 'ETF 2')
    assert.equal(first.occurrence.slot.startTime, '10:00')
})

test('pass expiry is derived only from a matching reminder, never the global digital ID expiry', () => {
    const withoutReminder = createPasses({
        ...data,
        reminders: [],
    }, new Date('2026-12-15T08:00:00.000Z'))

    assert.ok(withoutReminder.every(({ expiresAt, status }) => expiresAt === null && status === 'active'))
})

test('pass date and expiry formatting use a stable human-readable date', () => {
    const pass = createPasses(data, new Date('2026-12-15T08:00:00.000Z'))[0]
    assert.match(formatPassDate(pass.occurrence.date), /Tue 15 Dec/)
    assert.equal(formatPassExpiry(new Date('2026-12-20T10:00:00.000Z')), '20 Dec 2026')
    assert.equal(formatPassExpiry(null), null)
})
