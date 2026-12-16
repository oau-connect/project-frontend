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
import DashboardAnalytics from './DashboardAnalytics'
import {
    TutorCheckinResult,
    TutorManualExperience,
    TutorParticipantsExperience,
    TutorScannerExperience,
} from './TutorCheckin'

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

export function TutorDashboard() {
    const { user } = useAuth()
    const loadTutorials = useCallback((signal) => tutorialService.listMine({ signal }), [])
    const resource = useAsyncResource(loadTutorials)
    const tutorials = resource.data || []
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
                    <Link className="tu-action tu-desktop-checkin" to="/tutor/scanner">
                        <Icon name="scan" /> Start check-in
                    </Link>
                    <Link className="tu-new-button" to="/tutor/create">
                        <Icon name="plus" /> New tutorial
                    </Link>
                    <Link className="tu-action" to="/tutor/tutorials">
                        <Icon name="tutorials" /> My tutorials
                    </Link>
                </div>
            </section>

            <DashboardAnalytics key={user?.id} checkIn={(
                <Link className="tu-check-start" to="/tutor/scanner">
                    <span className="tu-scan-tile"><Icon name="scan" /></span>
                    <div>
                        <strong>Start check-in</strong>
                        <small>Scan a student pass or enter their code</small>
                    </div>
                    <span aria-hidden="true">›</span>
                </Link>
            )} />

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

export function TutorParticipants() {
    return (
        <Layout title="Participants" back>
            <TutorParticipantsExperience />
        </Layout>
    )
}

export function TutorScanner() {
    return (
        <Layout title="Check-in" back>
            <TutorScannerExperience />
        </Layout>
    )
}

export function TutorManual() {
    return (
        <Layout title="Check-in" back>
            <TutorManualExperience />
        </Layout>
    )
}

export function TutorResult() {
    return (
        <Layout title="Check-in" back>
            <TutorCheckinResult />
        </Layout>
    )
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
