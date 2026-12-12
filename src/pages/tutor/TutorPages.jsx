import { useState, useEffect } from 'react'
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router'
import './TutorPages.css'
import './TutorFinish.css'
import { CheckIn, NewsManager, Account, TutorialList } from './TutorFinish'
import './TutorDashboard.css'
import Participants from './Participants'
import CreateTutorial from './CreateTutorial'
import { people, initialCheckins } from './participantData'

const initialTutorials = [
    { id: 'data-structures', course: 'CSC 201', title: 'Data Structures, exam revision', schedule: 'Sat 4–6 PM', room: 'ETF 2', sessions: '4 in December', price: '5000', seats: '16', status: 'Published' },
    { id: 'databases', course: 'CSC 205', title: 'Intro to Databases', schedule: 'Wed 17:00', room: 'ETF 2', price: '4000', seats: '20', status: 'Published' },
    { id: 'january', course: 'CSC 201', title: 'January revision', status: 'Draft' },
]

function read(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback
    } catch {
        return fallback
    }
}

function useStored(key, fallback) {
    const [value, setValue] = useState(() => read(key, fallback))
    function save(next) {
        localStorage.setItem(key, JSON.stringify(next))
        setValue(next)
    }
    return [value, save]
}

function Icon({ name }) {
    return <img className="tu-icon" src={`/brand/icons/${name}.svg`} alt="" />
}

function Layout({ title, children, back = false, dashboard = false }) {
    const [search, setSearch] = useState('')
    const navigate = useNavigate()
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
                    <NavLink key={path} to={path} aria-label={label} className={({ isActive }) => `${isActive || (icon === 'scan' && location.pathname === '/tutor/participants') ? 'active' : ''} ${icon === 'scan' ? 'tu-nav-scan' : ''} ${icon === 'profile' ? 'tu-nav-account' : ''}`}>
                        <Icon name={icon} />
                        <span className="tu-mobile-label">{label}</span>
                        <span className="tu-desktop-label">{label === 'Home' ? 'Dashboard' : label === 'Tutorials' ? 'My tutorials' : label}</span>
                    </NavLink>
                ))}
                <div className="tu-nav-classes">
                    <small>Your classes</small>
                    <Link to="/tutor/tutorials">CSC 201 · Sat</Link>
                    <Link to="/tutor/tutorials">CSC 205 · Wed</Link>
                </div>
                <Link className="tu-nav-profile" to="/tutor/account">
                    <span className="tu-avatar">D</span>
                    <div><strong>Dayo Bello</strong><small>Tutor · CSC 201, 205</small></div>
                    <Icon name="settings" />
                </Link>
            </nav>
            <main className="tu-main">
                <header className="tu-header">
                    {back && <button aria-label="Back" onClick={() => navigate(-1)}><Icon name="chevron-left" /></button>}
                    <strong>{title}</strong>
                    <span className="tu-header-role">Tutor</span>
                    <form className="tu-header-search" onSubmit={(event) => {
                        event.preventDefault()
                        navigate(`/tutor/tutorials?search=${encodeURIComponent(search)}`)
                    }}>
                        <Icon name="search" />
                        <input aria-label="Search tutorials" placeholder="Search tutorials, courses, tutors" value={search} onChange={(event) => setSearch(event.target.value)} />
                    </form>
                    <Link className="tu-header-bell" to="/tutor/news" aria-label="News and updates"><Icon name="bell" /></Link>
                </header>
                {children}
            </main>
        </div>
    )
}

function Action({ to, children }) {
    return <Link className="tu-action" to={to}>{children}</Link>
}

// Sample dashboard data, pending the backend payment API.
const waitingStudents = [
    { name: 'Kemi E.', status: 'Pending on Novac · 12 min' },
    { name: 'Ibrahim A.', status: 'Payment didn’t go through' },
]

const chartMonths = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const chartHeights = [28, 40, 36, 52, 66, 100]

export function TutorDashboard() {
    const [period, setPeriod] = useState('Month')
    const [tutorials] = useStored('oc-tutor-tutorials', initialTutorials)
    const [posts] = useStored('oc-tutor-posts', [])
    const [checked] = useStored('oc-tutor-checkins', initialCheckins)
    const [reminded, setReminded] = useState([])
    const metrics = [
        { value: '14/16', label: 'Students paid', icon: 'seat', path: 'participants' },
        { value: waitingStudents.length, label: 'Waiting to pay', icon: 'clock', path: 'participants' },
        { value: tutorials.filter(item => item.status === 'Published').length, label: 'Live tutorials', icon: 'tutorials', path: 'tutorials' },
        { value: posts.length, label: 'News posts', icon: 'news', path: 'news' },
    ]

    return (
        <Layout title="Dashboard" dashboard>
            <section className="tu-hero">
                <div className="tu-hero-top">
                    <span>Tutor</span>
                    <Link to="/tutor/account" aria-label="Tutor profile" className="tu-avatar">D</Link>
                </div>
                <small>Today · CSC 201 at 16:00 · ETF 2</small>
                <h1>Hi, Dayo</h1>
                <p className="tu-hero-summary">14 of 16 students have paid. Doors open at 15:45.</p>
                <div className="tu-desktop-actions">
                    <Link className="tu-action" to="/tutor/scanner">
                        <Icon name="scan" /> Start check-in
                    </Link>
                    <Link className="tu-new-button" to="/tutor/create">
                        <Icon name="plus" /> New tutorial
                    </Link>
                </div>
            </section>

            <div className="tu-dashboard-grid">
                <section className="tu-earnings">
                    <div className="tu-between">
                        <span>Collected · Dec</span>
                        <div className="tu-tabs">
                            {['Week', 'Month', 'Term'].map(item => (
                                <button key={item} className={period === item ? 'active' : ''} onClick={() => setPeriod(item)}>{item}</button>
                            ))}
                        </div>
                    </div>
                    <div className="tu-amount">
                        <h2>{period === 'Week' ? '₦10,000' : '₦70,000'}</h2>
                        <strong>⌃ ₦10,000 this week</strong>
                    </div>
                    <div className="tu-bars">
                        {chartMonths.map((month, index) => (
                            <div key={month}>
                                <i style={{ height: `${chartHeights[index]}%` }} />
                                <small>{month}</small>
                            </div>
                        ))}
                    </div>
                    <small className="tu-payout">Demo payout · Novac to GTBank ···· 4021 every Monday</small>
                </section>

                <Link className="tu-check-start" to="/tutor/scanner">
                    <span className="tu-scan-tile"><Icon name="scan" /></span>
                    <div>
                        <strong>Start check-in</strong>
                        <small>{checked.length} of 16 in · doors open 15:45</small>
                    </div>
                    <Icon name="chevron-right" />
                </Link>

                <div className="tu-metrics">
                    {metrics.map(metric => (
                        <Link key={metric.label} to={`/tutor/${metric.path}`}>
                            <strong>{metric.value}</strong>
                            <Icon name={metric.icon} />
                            <span>{metric.label}</span>
                        </Link>
                    ))}
                </div>
            </div>

            <div className="tu-dashboard-lists">
                <section>
                    <div className="tu-between">
                        <h3>Your tutorials</h3>
                        <Link to="/tutor/create">New tutorial</Link>
                    </div>
                    <div className="tu-list-card">
                        {tutorials.map(item => (
                            <Link className="tu-dashboard-row" key={item.id} to="/tutor/tutorials">
                                <span className="tu-course-chip">{item.course?.split(' ').pop()}</span>
                                <div>
                                    <strong>{item.title}</strong>
                                    <small>{item.schedule || 'Not scheduled yet'}{item.price && ` · ${item.seats} seats · ₦${Number(item.price).toLocaleString()}`}</small>
                                </div>
                                <span className={`tu-status ${item.status === 'Draft' ? 'tu-draft' : ''}`}>{item.status}</span>
                            </Link>
                        ))}
                    </div>
                </section>
                <section>
                    <div className="tu-between">
                        <h3>Waiting to pay</h3>
                        <small>CSC 201 · Sat</small>
                    </div>
                    <div className="tu-list-card">
                        {waitingStudents.map(student => (
                            <article className="tu-dashboard-row" key={student.name}>
                                <span className="tu-avatar">{student.name[0]}</span>
                                <div>
                                    <strong>{student.name}</strong>
                                    <small>{student.status}</small>
                                </div>
                                <button className="tu-remind" disabled={reminded.includes(student.name)} onClick={() => setReminded([...reminded, student.name])}>
                                    {reminded.includes(student.name) ? 'Demo saved' : 'Remind'}
                                </button>
                            </article>
                        ))}
                    </div>
                </section>
            </div>
        </Layout>
    )
}

export function TutorTutorials() {
    const [tutorials, save] = useStored('oc-tutor-tutorials', initialTutorials)
    return (
        <Layout title="My tutorials" back>
            <TutorialList tutorials={tutorials} save={save} />
        </Layout>
    )
}

export function TutorCreate() {
    const [tutorials, save] = useStored('oc-tutor-tutorials', initialTutorials)

    return (
        <Layout title="New tutorial">
            <CreateTutorial tutorials={tutorials} saveTutorials={save} />
        </Layout>
    )
}

function Person({ person, children }) {
    return <article className="tu-person"><span className="tu-avatar">{person.name[0]}</span><div><strong>{person.name}</strong><small>{person.course} · {person.id}</small></div>{children}</article>
}

export function TutorParticipants() {
    const [tutorials] = useStored('oc-tutor-tutorials', initialTutorials)

    return (
        <Layout title="Participants">
            <Participants tutorials={tutorials} />
        </Layout>
    )
}

export function TutorScanner() {
    return <Layout title="Check in"><CheckIn mode="scanner" /></Layout>
}

export function TutorManual() {
    return <Layout title="Check in by name"><CheckIn mode="manual" /></Layout>
}

export function TutorResult() {
    return <Layout title="Check in"><CheckIn mode="result" /></Layout>
}

export function TutorNews() {
    return <Layout title="News"><NewsManager /></Layout>
}

export function TutorAccount() {
    return <Layout title="Tutor profile"><Account /></Layout>
}
