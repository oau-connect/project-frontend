import assert from 'node:assert/strict'
import test from 'node:test'
import { getRevenueView, loadTutorAnalytics, revenuePeriods } from './tutorAnalytics.js'

function fixture() {
    const dates = ['23', '24', '25', '26', '27', '28', '29']
    const months = ['07', '08', '09', '10', '11', '12']
    return {
        timeZone: 'Africa/Lagos',
        revenue: {
            currency: 'NGN',
            week: {
                currentDate: '2026-12-25',
                totalKobo: 20000,
                buckets: dates.map((date) => ({ date: `2026-12-${date}`, amountKobo: date === '25' ? 20000 : 0 })),
            },
            month: {
                currentDate: '2026-12-01',
                totalKobo: 20000,
                buckets: months.map((month) => ({
                    date: `2026-${month}-01`, amountKobo: month === '11' ? 40000 : month === '12' ? 20000 : 0,
                })),
            },
            term: { status: 'unavailable', reason: 'ACADEMIC_CALENDAR_UNAVAILABLE' },
        },
        metrics: {
            activeStudents: 3, liveTutorials: 2, publishedPosts: 0,
            attendance: { date: '2026-12-25', eligible: 3, checkedIn: 0, ratePercent: 0 },
        },
    }
}

test('analytics uses the authenticated self-scoped request and preserves zero values', async () => {
    const signal = new AbortController().signal
    const data = await loadTutorAnalytics(signal, {
        requestAuthenticated(path, options) {
            assert.equal(path, '/tutor/analytics')
            assert.deepEqual(options, { signal })
            return Promise.resolve(fixture())
        },
    })
    assert.equal(data.metrics.publishedPosts, 0)
    assert.equal(data.metrics.attendance.ratePercent, 0)
})

test('filters select real buckets, scale from zero, and preserve the unavailable Term control', () => {
    const data = fixture()
    assert.deepEqual(revenuePeriods, ['Week', 'Month', 'Term'])
    const week = getRevenueView(data, 'Week')
    const month = getRevenueView(data, 'Month')
    assert.equal(week.currentDate, '2026-12-25')
    assert.deepEqual(week.buckets.map(({ height }) => height), [0, 0, 100, 0, 0, 0, 0])
    assert.deepEqual(month.buckets.map(({ height }) => height), [0, 0, 0, 0, 100, 50])
    assert.equal(month.totalKobo, 20000)
    assert.equal(getRevenueView(data, 'Term').status, 'unavailable')
    data.revenue.week.buckets[2].amountKobo = 0
    assert.ok(getRevenueView(data, 'Week').buckets.every(({ height }) => height === 0))
})

test('unavailable attendance remains null and malformed totals are rejected', async () => {
    const data = fixture()
    const client = { requestAuthenticated: async () => data }
    data.metrics.attendance.eligible = 0
    data.metrics.attendance.ratePercent = null
    assert.equal((await loadTutorAnalytics(undefined, client)).metrics.attendance.ratePercent, null)
    data.revenue.week.totalKobo = 0
    await assert.rejects(loadTutorAnalytics(undefined, client), TypeError)
})
