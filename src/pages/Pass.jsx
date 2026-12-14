import { useState } from 'react'
import { Link } from 'react-router'
import { getBookings } from '../utils/bookings'
import { useAuth } from '../context/useAuth'
import BottomNav from '../components/BottomNav'
import './Pass.css'
import DesktopPass from './DesktopPass'
import LivePass from './LivePass'
import './MobilePass.css'

function Pass() {
    const { user } = useAuth()
    const [activeTab, setActiveTab] = useState('upcoming')
    const [passes] = useState(() => getBookings(user?.id))
    const [selectedPass, setSelectedPass] = useState(null)

    const visiblePasses = passes.filter((pass) =>
        activeTab === 'upcoming'
            ? pass.status === 'Upcoming'
            : pass.status === 'Completed'
    )

    return (
        <div className={`pass-page ${selectedPass ? 'mobile-ticket-open' : ''}`}>
            <header className="desktop-page-bar">Pass</header>
            {passes.some((pass) => pass.status === 'Upcoming') && (
                <DesktopPass pass={passes.find((pass) => pass.status === 'Upcoming')} />
            )}
            <main className="pass-content">

                <header className="pass-header">
                    <div>
                        <span className="pass-eyebrow">
                            YOUR TICKETS
                        </span>

                        <h1>My passes</h1>

                        <p>
                            All your tutorial bookings in one place.
                        </p>
                    </div>
                </header>

                <div className="pass-tabs">
                    <button
                        className={activeTab === 'upcoming' ? 'active' : ''}
                        onClick={() => setActiveTab('upcoming')}
                    >
                        Upcoming
                    </button>

                    <button
                        className={activeTab === 'past' ? 'active' : ''}
                        onClick={() => setActiveTab('past')}
                    >
                        Past passes
                    </button>
                </div>

                <section className="pass-list">
                    {visiblePasses.length > 0 ? (
                        visiblePasses.map((pass) => (
                            <article
                                className="ticket-card"
                                key={pass.id}
                            >
                                <div className="ticket-top">
                                    <div>
                                        <span className="ticket-status">
                                            <span />
                                            {pass.status}
                                        </span>

                                        <h2>{pass.title}</h2>

                                        <p>
                                            {pass.course} · {pass.tutor}
                                        </p>
                                    </div>

                                    <div className="ticket-price">
                                        {pass.price}
                                    </div>
                                </div>

                                <div className="ticket-divider">
                                    <span />
                                    <span />
                                </div>

                                <div className="ticket-details">
                                    <div>
                                        <span>DATE</span>
                                        <strong>{pass.date}</strong>
                                    </div>

                                    <div>
                                        <span>TIME</span>
                                        <strong>{pass.time}</strong>
                                    </div>

                                    <div>
                                        <span>LOCATION</span>
                                        <strong>{pass.venue}</strong>
                                    </div>

                                    <div>
                                        <span>BOOKING ID</span>
                                        <strong>
                                            {pass.bookingId || pass.id}
                                        </strong>
                                    </div>
                                </div>

                                <div className="ticket-bottom">
                                    <div className="ticket-code">
                                        <div className="ticket-code-pattern">
                                            <span className="desktop-ticket-mark">OC</span>
                                            <img className="mobile-ticket-mark" src="/brand/icons/pass.svg" alt="" />
                                        </div>

                                        <div>
                                            <strong>Digital pass</strong>

                                            <p>
                                                {pass.demo
                                                    ? 'Demo ticket'
                                                    : 'Booking ticket'}
                                            </p>
                                        </div>
                                    </div>

                                    <Link
                                        to={`/tutorials/details?id=${pass.id}&type=class`}
                                        className="ticket-view desktop-ticket-link"
                                    >
                                        View details →
                                    </Link>
                                    <button
                                        className="mobile-ticket-button"
                                        onClick={() => setSelectedPass(pass)}
                                    >
                                        Show details →
                                    </button>
                                </div>
                            </article>
                        ))
                    ) : (
                        <div className="pass-empty">
                            <div className="pass-empty-icon">
                                ▤
                            </div>

                            <h2>
                                {activeTab === 'upcoming'
                                    ? 'No upcoming passes'
                                    : 'No past passes yet'}
                            </h2>

                            <p>
                                {activeTab === 'upcoming'
                                    ? 'Your booked tutorials will appear here.'
                                    : 'Your completed tutorial bookings will appear here.'}
                            </p>

                            <Link to="/tutorials">
                                Explore tutorials →
                            </Link>
                        </div>
                    )}
                </section>

                <div className="pass-help">
                    <span>Need a tutorial?</span>

                    <Link to="/tutorials">
                        Find your next class →
                    </Link>
                </div>
            </main>

            <BottomNav />
            {selectedPass && (
                <div className="mobile-live-wrapper">
                    <LivePass
                        booking={selectedPass}
                        onClose={() => setSelectedPass(null)}
                    />
                </div>
            )}
        </div>
    )
}

export default Pass