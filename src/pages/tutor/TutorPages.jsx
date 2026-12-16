import { useCallback, useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { EmptyState, InlineErrorState, TutorialCardsSkeleton } from '../../components/AsyncState'
import IconButton from '../../components/IconButton'
import { useAsyncResource } from '../../hooks/useAsyncResource'
import { useAuth } from '../../context/useAuth'
import { tutorialService } from '../../services/tutorials.js'
import { formatNaira } from '../../utils/tutorialCalendar.js'
import './TutorPages.css'
import './TutorFinish.css'
import './TutorDashboard.css'
import { Account, NewsManager } from './TutorFinish'
import TutorialForm from './TutorialForm'
import TutorialManagement from './TutorialManagement'
import PayoutSettings from './PayoutSettings'

function Icon({ name }) {
    return <img className="tu-icon" src={`/brand/icons/${name}.svg`} alt="" />
}

function Layout({ title, children, back = false, dashboard = false }) {
    const [search, setSearch] = useState('')
    const navigate = useNavigate()
    const { user } = useAuth()
    const tutorName = user?.firstName || user?.name?.split(/\s+/)[0] || 'Tutor'
    const links = [
        ['Home', 'home', '/tutor/dashboard'],
        ['Tutorials', 'tutorials', '/tutor/tutorials'],
        ['Check-in', 'scan', '/tutor/scanner'],
        ['News', 'news', '/tutor/news'],
        ['Me', 'profile', '/tutor/account'],
    ]

    return (
        <div className={`tu-shell ${dashboard ? 'tu-dashboard-shell' : ''}`}>
            <nav className="tu-nav">
                <img className="tu-logo" src="/brand/logo/oau-connect-lockup.svg" alt="OAU Connect" />
                <small className="tu-nav-caption">Teach</small>
                {links.map(([label, icon, path]) => (
                    <NavLink
                        key={path}
                        to={path}
                        aria-label={label}
                        className={({ isActive }) =>
                            `${isActive || (icon === 'scan' && location.pathname === '/tutor/participants') ? 'active' : ''} ${icon === 'scan' ? 'tu-nav-scan' : ''} ${icon === 'profile' ? 'tu-nav-account' : ''}`
                        }
                    >
                        <Icon name={icon} />
                        <span className="tu-mobile-label">{label}</span>
                        <span className="tu-desktop-label">{label === 'Home' ? 'Dashboard' : label === 'Tutorials' ? 'My tutorials' : label}</span>
                    </NavLink>
                ))}
                <Link className="tu-nav-profile" to="/tutor/account">
                    <span className="tu-avatar">{tutorName[0]?.toUpperCase() || 'T'}</span>
                    <div><strong>{tutorName}</strong><small>Tutor</small></div>
                    <Icon name="settings" />
                </Link>
            </nav>
            <main className="tu-main">
                <header className="tu-header">
                    {back && (
                        <IconButton
                            label="Go back"
                            className="tu-header-back"
                            onClick={() => navigate(-1)}
                        >
                            <Icon name="chevron-left" />
                        </IconButton>
                    )}
                    <strong>{title}</strong>
                    <span className="tu-header-role">Tutor</span>
                    <form
                        className="tu-header-search"
                        onSubmit={(event) => {
                            event.preventDefault()
                            navigate(`/tutor/tutorials?search=${encodeURIComponent(search)}`)
                        }}
                    >
                        <Icon name="search" />
                        <input
                            aria-label="Search tutorials"
                            placeholder="Search my tutorials"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </form>
                    <Link className="tu-header-bell" to="/tutor/news" aria-label="News and updates">
                        <Icon name="bell" />
                    </Link>
                </header>
                {children}
            </main>
        </div>
    )
}

function DashboardMetric({ value, label, note }) {
    return (
        <article>
            <strong>{value}</strong>
            <span>{label}</span>
            <small>{note}</small>
        </article>
    )
}

export function TutorDashboard() {
    const { user } = useAuth()
    const [revenuePeriod, setRevenuePeriod] = useState('Month')
    const loadTutorials = useCallback((signal) => tutorialService.listMine({ signal }), [])
    const resource = useAsyncResource(loadTutorials)
    const tutorials = resource.data || []
    const liveCount = tutorials.filter((tutorial) => tutorial.status === 'published').length
    const displayName = user?.firstName || user?.name?.split(/\s+/)[0] || 'Tutor'

    return (
        <Layout title="Dashboard" dashboard>
            <section className="tu-hero">
                <div className="tu-hero-top">
                    <span>Tutor</span>
                    <Link to="/tutor/account" aria-label="Tutor profile" className="tu-avatar">
                        {displayName[0]?.toUpperCase() || 'T'}
                    </Link>
                </div>
                <h1>Hi, {displayName}</h1>
                <p className="tu-hero-summary">Manage your tutorials and check-in availability.</p>
                <div className="tu-desktop-actions">
                    <Link className="tu-new-button" to="/tutor/create">
                        <Icon name="plus" /> New tutorial
                    </Link>
                    <Link className="tu-action" to="/tutor/tutorials">
                        <Icon name="tutorials" /> My tutorials
                    </Link>
                </div>
            </section>

            <div className="tu-dashboard-grid">
                <section className="tu-earnings tu-revenue-placeholder">
                    <div className="tu-revenue-heading">
                        <span>Revenue</span>
                        <div className="tu-tabs" aria-label="Revenue period">
                            {['Week', 'Month', 'Term'].map((period) => (
                                <button
                                    type="button"
                                    key={period}
                                    className={revenuePeriod === period ? 'active' : ''}
                                    aria-pressed={revenuePeriod === period}
                                    onClick={() => setRevenuePeriod(period)}
                                >
                                    {period}
                                </button>
                            ))}
                        </div>
                    </div>
                    <strong className="tu-revenue-value">Unavailable</strong>
                    <div className="tu-bars tu-bars--unavailable" aria-label="Revenue chart unavailable">
                        {[1, 2, 3, 4, 5, 6].map((month) => (
                            <div key={month}><i /><small aria-hidden="true">—</small></div>
                        ))}
                    </div>
                    <p>Revenue appears here after verified payment analytics are available.</p>
                </section>

                <section className="tu-metrics" aria-label="Tutor analytics">
                    <DashboardMetric value="—" label="Active students" note="Unavailable" />
                    <DashboardMetric value="—" label="Attendance rate" note="Unavailable" />
                    <DashboardMetric
                        value={resource.status === 'loading' ? '…' : resource.status === 'error' ? '—' : liveCount}
                        label="Live tutorials"
                        note={resource.status === 'error' ? 'Could not load tutorial data' : 'Published tutorials'}
                    />
                    <DashboardMetric value="—" label="Published posts" note="Unavailable" />
                </section>
            </div>

            <Link className="tu-check-start" to="/tutor/scanner">
                <span className="tu-scan-tile"><Icon name="scan" /></span>
                <div>
                    <strong>Start check-in</strong>
                    <small>Scanner available after attendance integration</small>
                </div>
                <span aria-hidden="true">›</span>
            </Link>

            {resource.status === 'error' && (
                <InlineErrorState message={resource.error?.message} onRetry={resource.retry} />
            )}

            <section className="tu-dashboard-lists tu-dashboard-tutorials">
                <div className="tu-between">
                    <h2>Your tutorials</h2>
                    <Link to="/tutor/tutorials">Manage all</Link>
                </div>
                {resource.status === 'loading' ? (
                    <TutorialCardsSkeleton count={3} />
                ) : tutorials.length ? (
                    <div className="tu-list-card">
                        {tutorials.slice(0, 5).map((tutorial) => (
                            <Link
                                className="tu-dashboard-row"
                                key={tutorial.id}
                                to="/tutor/tutorials"
                            >
                                <span className="tu-course-chip">{tutorial.courseCode || 'Tutorial'}</span>
                                <div>
                                    <strong>{tutorial.title}</strong>
                                    <small>
                                        {tutorial.scheduleSlots.length
                                            ? tutorial.scheduleSlots.map((slot) => `${slot.startTime} · ${slot.location}`).join(' / ')
                                            : 'No schedule listed'}
                                        {' · '}{formatNaira(tutorial.priceKobo) || 'Price unavailable'}
                                    </small>
                                </div>
                                <span className={`tu-status tu-status--${tutorial.status}`}>
                                    {tutorial.status}
                                </span>
                            </Link>
                        ))}
                    </div>
                ) : resource.status === 'success' ? (
                    <EmptyState
                        title="No tutorials yet"
                        message="Create a draft to start setting up a tutorial."
                        action={<Link className="tm-button tm-button--primary" to="/tutor/create">New tutorial</Link>}
                    />
                ) : null}
            </section>
        </Layout>
    )
}

export function TutorTutorials() {
    return (
        <Layout title="My tutorials" back>
            <TutorialManagement />
        </Layout>
    )
}

export function TutorCreate() {
    return (
        <Layout title="Tutorial setup" back>
            <TutorialForm />
        </Layout>
    )
}

function UpcomingTutorFeature({ title, message }) {
    return (
        <Layout title={title}>
            <section className="tu-upcoming-feature">
                <EmptyState title={`${title} is not connected yet`} message={message} />
            </section>
        </Layout>
    )
}

export function TutorParticipants() {
    return (
        <UpcomingTutorFeature
            title="Participant management"
            message="A tutor-owned participant listing and management API is required before this page can show or change student records."
        />
    )
}

export function TutorScanner() {
    return (
        <Layout title="Check-in">
            <section className="tu-scanner-placeholder" aria-label="Check-in scanner preview">
                <div className="tu-scanner-camera">
                    <div className="tu-scanner-camera-top">
                        <IconButton label="Go back" size="sm" onClick={() => globalThis.history?.back()}>
                            <Icon name="chevron-left" />
                        </IconButton>
                        <span>Check-in</span>
                        <IconButton label="Scanner options unavailable" size="sm" disabled>
                            <Icon name="settings" />
                        </IconButton>
                    </div>
                    <img src="/brand/photos/students-duo.jpg" alt="" />
                    <div className="tu-scanner-frame" aria-hidden="true">
                        <i /><i /><i /><i />
                    </div>
                </div>
                <div className="tu-scanner-panel">
                    <span className="tu-scanner-status">Attendance integration pending</span>
                    <h1>Point at a student's pass</h1>
                    <p>The pass scanner will be available when attendance integration is ready. No check-ins are recorded here.</p>
                    <button className="tu-action" type="button" disabled>Scanner unavailable</button>
                    <button className="tu-manual-link" type="button" disabled>Check in by name or matric number — unavailable</button>
                </div>
            </section>
        </Layout>
    )
}

export function TutorManual() {
    return <TutorScanner />
}

export function TutorResult() {
    return <TutorScanner />
}

export function TutorNews() {
    return <Layout title="News"><NewsManager /></Layout>
}

export function TutorAccount() {
    return <Layout title="Tutor profile"><Account /></Layout>
}

export function TutorPayout() {
    return <Layout title="Payout settings" back><PayoutSettings /></Layout>
}
