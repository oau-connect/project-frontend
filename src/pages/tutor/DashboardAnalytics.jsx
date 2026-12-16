import { useEffect, useState } from 'react'
import { InlineErrorState } from '../../components/AsyncState'
import { useAsyncResource } from '../../hooks/useAsyncResource'
import { getRevenueView, loadTutorAnalytics, revenuePeriods } from '../../services/tutorAnalytics.js'
import { formatNaira } from '../../utils/tutorialCalendar.js'

const dayLabel = new Intl.DateTimeFormat('en-NG', { timeZone: 'UTC', weekday: 'short' })
const monthLabel = new Intl.DateTimeFormat('en-NG', { timeZone: 'UTC', month: 'short' })
const fullDate = new Intl.DateTimeFormat('en-NG', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })
const fullMonth = new Intl.DateTimeFormat('en-NG', { timeZone: 'UTC', month: 'long', year: 'numeric' })

function RevenueChart({ series, period }) {
    const [tooltip, setTooltip] = useState(null)
    const activeTip = tooltip?.period === period ? tooltip : null

    return (
        <div className="tu-bars tu-revenue-bars" aria-label={period === 'Week' ? 'Revenue by day' : 'Revenue by month'}>
            {series.buckets.map(({ date, amountKobo, height }, index) => {
                const label = (period === 'Week' ? dayLabel : monthLabel).format(new Date(date))
                const detail = (period === 'Week' ? fullDate : fullMonth).format(new Date(date))
                const current = date === series.currentDate
                const isOpen = activeTip?.date === date
                return (
                    <button
                        type="button"
                        className={`tu-revenue-bar ${current ? 'is-current' : ''}`}
                        key={index}
                        aria-label={`${detail}: ${formatNaira(amountKobo)}`}
                        aria-pressed={Boolean(isOpen && activeTip.pinned)}
                        onPointerEnter={(event) => {
                            if (event.pointerType === 'mouse' && !activeTip?.pinned) setTooltip({ period, date })
                        }}
                        onPointerLeave={() => {
                            if (!activeTip?.pinned) setTooltip(null)
                        }}
                        onFocus={(event) => {
                            if (event.currentTarget.matches(':focus-visible')) setTooltip({ period, date })
                        }}
                        onBlur={() => setTooltip(null)}
                        onClick={() => setTooltip(isOpen && activeTip.pinned ? null : { period, date, pinned: true })}
                        onKeyDown={(event) => {
                            if (event.key === 'Escape') setTooltip(null)
                        }}
                    >
                        <span className="tu-revenue-track" aria-hidden="true">
                            <i style={{ height: `${height}%` }} />
                        </span>
                        <small aria-hidden="true">{label}</small>
                        {isOpen && <span className="tu-revenue-tooltip" aria-hidden="true">{detail} · {formatNaira(amountKobo)}</span>}
                    </button>
                )
            })}
        </div>
    )
}

function DashboardMetric({ value, label, note, icon, loading }) {
    return (
        <article>
            <img className="tu-icon" src={`/brand/icons/${icon}.svg`} alt="" />
            {loading
                ? <strong className="skeleton-shape tu-metric-skeleton" aria-hidden="true" />
                : <strong key={value} className="motion-page">{value}</strong>}
            <span>{label}</span>
            <small>{note}</small>
        </article>
    )
}

export default function DashboardAnalytics({ checkIn }) {
    const [period, setPeriod] = useState('Month')
    const { data, status, retry } = useAsyncResource(loadTutorAnalytics)
    const metrics = data?.metrics
    const loading = status === 'loading'
    const series = data && getRevenueView(data, period)
    const term = period === 'Term'
    const attendance = metrics?.attendance
    const attendanceNote = attendance?.eligible
        ? `${attendance.checkedIn} of ${attendance.eligible} · Classes in progress`
        : 'No eligible classes in progress'

    useEffect(() => {
        const refresh = () => {
            if (document.visibilityState === 'visible') retry()
        }
        const restorePage = (event) => {
            if (event.persisted) refresh()
        }
        window.addEventListener('focus', refresh)
        window.addEventListener('online', refresh)
        window.addEventListener('pageshow', restorePage)
        return () => {
            window.removeEventListener('focus', refresh)
            window.removeEventListener('online', refresh)
            window.removeEventListener('pageshow', restorePage)
        }
    }, [retry])

    return (
        <>
            <div className="tu-dashboard-grid">
                <section className="tu-earnings tu-revenue" aria-label="Revenue" aria-busy={loading && !term}>
                    <div className="tu-revenue-heading">
                        <span>
                            {series?.buckets ? (
                                period === 'Week' ? 'This week' : monthLabel.format(new Date(series.currentDate))
                            ) : 'Revenue'}
                        </span>
                        <div className="tu-tabs" role="group" aria-label="Revenue period">
                            {revenuePeriods.map((option) => (
                                <button
                                    type="button"
                                    key={option}
                                    className={period === option ? 'active' : ''}
                                    aria-pressed={period === option}
                                    onClick={() => setPeriod(option)}
                                >
                                    {option}
                                </button>
                            ))}
                        </div>
                    </div>
                    {term ? (
                        <p className="tu-revenue-state" role="status">Term revenue is unavailable until academic dates are set.</p>
                    ) : loading ? (
                        <div className="tu-revenue-state" role="status" aria-label="Loading revenue">
                            <span className="skeleton-shape tu-revenue-skeleton-value" aria-hidden="true" />
                            <span className="skeleton-shape tu-revenue-skeleton-chart" aria-hidden="true" />
                        </div>
                    ) : series ? (
                        <>
                            <div aria-live="polite">
                                <strong key={period} className="tu-revenue-value motion-page">{formatNaira(series.totalKobo)}</strong>
                            </div>
                            <RevenueChart series={series} period={period} />
                            <p className="tu-revenue-caption">{series.totalKobo === 0 ? 'No revenue collected this period.' : 'Gross collected · Not a payout balance'}</p>
                        </>
                    ) : (
                        <p className="tu-revenue-state">Revenue couldn’t be loaded.</p>
                    )}
                </section>

                {checkIn}

                <section className="tu-metrics" aria-label="Tutor analytics" aria-busy={loading}>
                    <DashboardMetric loading={loading} value={metrics?.activeStudents ?? '—'} label="Active students" icon="profile" note={metrics ? 'Current enrolments' : null} />
                    <DashboardMetric
                        loading={loading}
                        value={attendance?.ratePercent == null ? '—' : `${attendance.ratePercent}%`}
                        label="Attendance rate"
                        icon="clock"
                        note={attendance ? attendanceNote : null}
                    />
                    <DashboardMetric loading={loading} value={metrics?.liveTutorials ?? '—'} label="Live tutorials" icon="tutorials" note={metrics ? 'Published tutorials' : null} />
                    <DashboardMetric loading={loading} value={metrics?.publishedPosts ?? '—'} label="Published posts" icon="news" />
                </section>
            </div>
            {status === 'error' && (
                <InlineErrorState message="Couldn’t load dashboard analytics. Please try again." onRetry={retry} />
            )}
        </>
    )
}
