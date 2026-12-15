import assert from 'node:assert/strict'
import test from 'node:test'
import {
    getLagosDateWindow,
    getNextTimetableSlot,
    getNextScheduleSortValue,
    getTimetableSlotsForDate,
    getTutorialSlotsForDate,
    normalizeCourseCode,
} from './tutorialCalendar.js'

test('calendar dates use Africa/Lagos and cross month and year boundaries', () => {
    const dates = getLagosDateWindow(new Date('2026-12-31T23:30:00.000Z'))

    assert.deepEqual(dates.map(({ dateKey }) => dateKey), [
        '2027-01-01',
        '2027-01-02',
        '2027-01-03',
        '2027-01-04',
        '2027-01-05',
    ])
    assert.equal(dates[0].isToday, true)
    assert.equal(dates[0].dayOfWeek, 5)
})

test('calendar weekday matches the Lagos-local date around midnight', () => {
    const dates = getLagosDateWindow(new Date('2026-12-14T23:30:00.000Z'))

    assert.equal(dates[0].dateKey, '2026-12-15')
    assert.equal(dates[0].weekday, 'Tuesday')
})

test('tutorial slots are selected by actual weekly schedule and sorted by time', () => {
    const tutorials = [
        { id: 'later', scheduleSlots: [{ dayOfWeek: 3, startTime: '13:00' }] },
        { id: 'other-day', scheduleSlots: [{ dayOfWeek: 4, startTime: '08:00' }] },
        { id: 'earlier', scheduleSlots: [{ dayOfWeek: 3, startTime: '09:00' }] },
    ]

    assert.deepEqual(
        getTutorialSlotsForDate(tutorials, { dayOfWeek: 3 }).map(({ tutorial }) => tutorial.id),
        ['earlier', 'later'],
    )
})

test('timetable selects only matching enrolled schedule slots', () => {
    const timetable = [
        { dayOfWeek: 1, slots: [{ tutorialId: 'monday', startTime: '09:00' }] },
        { dayOfWeek: 2, slots: [{ tutorialId: 'tuesday', startTime: '10:00' }] },
    ]

    assert.deepEqual(
        getTimetableSlotsForDate(timetable, { dayOfWeek: 2 }).map(({ tutorialId }) => tutorialId),
        ['tuesday'],
    )
})

test('next enrolled slot excludes already-started schedules today', () => {
    const now = new Date('2026-12-15T10:00:00.000Z')
    const dates = getLagosDateWindow(now)
    const timetable = [
        { dayOfWeek: dates[0].dayOfWeek, slots: [
            { tutorialId: 'past', startTime: '10:30' },
            { tutorialId: 'upcoming', startTime: '12:00' },
        ] },
    ]

    assert.equal(getNextTimetableSlot(timetable, dates, now)?.slot.tutorialId, 'upcoming')
})

test('schedule sorting finds the next weekly occurrence using Lagos time', () => {
    const now = new Date('2026-12-15T10:00:00.000Z')

    assert.ok(getNextScheduleSortValue({
        scheduleSlots: [{ dayOfWeek: 2, startTime: '12:00' }],
    }, now) < getNextScheduleSortValue({
        scheduleSlots: [{ dayOfWeek: 3, startTime: '09:00' }],
    }, now))
    assert.ok(Number.isFinite(getNextScheduleSortValue({
        scheduleSlots: [{ dayOfWeek: 2, startTime: '10:00' }],
    }, now)))
})

test('course codes compare without formatting differences', () => {
    assert.equal(normalizeCourseCode('csc 201'), 'CSC201')
    assert.equal(normalizeCourseCode('PHY-102'), 'PHY102')
    assert.equal(normalizeCourseCode(null), '')
})
