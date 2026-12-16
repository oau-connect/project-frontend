import { sessionAdapter } from '../auth/session-adapter.js'

export const revenuePeriods = ['Week', 'Month', 'Term']
const isCount = (value) => Number.isSafeInteger(value) && value >= 0
const isDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value))

function requireAnalytics(data) {
    const { revenue, metrics } = data ?? {}
    const attendance = metrics?.attendance
    const validAttendance = isDate(attendance?.date) && isCount(attendance.eligible) &&
        isCount(attendance.checkedIn) && attendance.checkedIn <= attendance.eligible &&
        attendance.ratePercent === (attendance.eligible
            ? Math.round(100 * attendance.checkedIn / attendance.eligible) : null)
    const validSeries = (series, length, isCurrentTotal) => (
        isDate(series?.currentDate) && isCount(series.totalKobo) &&
        Array.isArray(series.buckets) && series.buckets.length === length &&
        series.buckets.every((bucket, index) => isDate(bucket?.date) && isCount(bucket.amountKobo) &&
            (index === 0 || series.buckets[index - 1].date < bucket.date)) &&
        series.buckets.some(({ date }) => date === series.currentDate) &&
        series.totalKobo === series.buckets.reduce((sum, bucket) => (
            sum + (!isCurrentTotal || bucket.date === series.currentDate ? bucket.amountKobo : 0)
        ), 0)
    )
    if (data?.timeZone !== 'Africa/Lagos' || revenue?.currency !== 'NGN' ||
        !validSeries(revenue.week, 7, false) || !validSeries(revenue.month, 6, true) ||
        revenue.term?.status !== 'unavailable' || !validAttendance ||
        ![metrics.activeStudents, metrics.liveTutorials, metrics.publishedPosts].every(isCount)) {
        throw new TypeError('Unsupported tutor analytics response')
    }
    return data
}

export function getRevenueView(analytics, period) {
    const series = analytics.revenue[period.toLowerCase()]
    if (series.status === 'unavailable') return series
    const highest = Math.max(...series.buckets.map(({ amountKobo }) => amountKobo))
    return {
        ...series,
        buckets: series.buckets.map((bucket) => ({
            ...bucket,
            height: highest ? bucket.amountKobo / highest * 100 : 0,
        })),
    }
}

export function loadTutorAnalytics(signal, client = sessionAdapter) {
    return client.requestAuthenticated('/tutor/analytics', { signal }).then(requireAnalytics)
}
