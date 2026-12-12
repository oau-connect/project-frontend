import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import BottomNav from '../components/BottomNav'
import './LivePass.css'

function readProfile() {
    try {
        return JSON.parse(localStorage.getItem('oau-connect-student-profile')) || {}
    } catch {
        return {}
    }
}

function TicketField({ label, value }) {
    return (
        <div className="live-field">
            <span>{label}</span>
            <strong>{value || 'Not available'}</strong>
        </div>
    )
}

function LivePass({ booking, onClose }) {
    const [profile] = useState(readProfile)
    const [online, setOnline] = useState(navigator.onLine)
    const [now, setNow] = useState(() => new Date())
    const name = profile.name || 'Tolu Adeyemi'
    const expired = booking.status === 'Completed' || (
        booking.expiresAt && Date.parse(booking.expiresAt) <= now.getTime()
    )

    // Keep the display clock and connection status current.
    useEffect(() => {
        function updateConnection() {
            setOnline(navigator.onLine)
        }

        function handleKey(event) {
            if (event.key === 'Escape') onClose()
        }

        const timer = window.setInterval(() => setNow(new Date()), 1000)
        window.addEventListener('online', updateConnection)
        window.addEventListener('offline', updateConnection)
        window.addEventListener('keydown', handleKey)

        return () => {
            window.clearInterval(timer)
            window.removeEventListener('online', updateConnection)
            window.removeEventListener('offline', updateConnection)
            window.removeEventListener('keydown', handleKey)
        }
    }, [onClose])

    const status = expired ? 'Expired' : online ? 'Preview' : 'Offline'

    return (
        <div className="live-page">
            <header className="live-topbar">
                <button onClick={onClose} aria-label="Back to my passes">×</button>
                <strong>Your pass</strong>
            </header>

            <main className="live-layout">
                <aside className="live-support">
                    <h1>Your pass</h1>
                    <p>Show it at the door of {booking.venue}</p>
                    <div className="live-support-box">
                        <TicketField label="Class time" value={booking.time} />
                        <TicketField label="Code verification" value="Not connected" />
                        <TicketField label="Sessions left" value={booking.sessionsLeft} />
                    </div>
                    <div className="live-support-box">
                        <h3>Open it on your phone</h3>
                        <p>Phone transfer will be available when ticket verification is connected.</p>
                    </div>
                    <div className="live-wallet-actions">
                        <button disabled>Add to Apple Wallet</button>
                        <button disabled>Send to my phone</button>
                    </div>
                </aside>

                <section className="live-ticket-column">
                    {!online && (
                        <div className="live-offline">
                            <img src="/brand/badges/offline.jpg" alt="" />
                            <p><strong>You're offline.</strong> Saved booking details only.</p>
                        </div>
                    )}
                    <article className={`live-ticket ${expired ? 'live-expired' : ''}`}>
                        <header className="live-ticket-head">
                            <img src="/brand/logo/oau-connect-lockup-white.svg" alt="OAU Connect" />
                            <TicketField label="Tutorial" value={booking.course} />
                        </header>
                        <div className="live-student">
                            <h2>{name}</h2>
                            <p>{[profile.level, profile.department].filter(Boolean).join(' · ') || 'Student'}</p>
                        </div>
                        <div className="live-fields">
                            <TicketField label="Date" value={`${booking.date} Dec`} />
                            <TicketField label="Time" value={booking.time} />
                            <TicketField label="Room" value={booking.venue} />
                            <TicketField label="Tutor" value={booking.tutor} />
                            <TicketField label="Session" value={booking.session} />
                            <TicketField label="Status" value={status} />
                        </div>
                        <div className="live-code-area">
                            <div className="live-code-placeholder">
                                <img src={expired ? '/brand/badges/pass-expired.jpg' : '/brand/icons/pass.svg'} alt="" />
                                <strong>{expired ? 'This pass has ended' : 'Scanning code unavailable'}</strong>
                                <small>{expired ? 'Expired ticket' : 'Preview only · Not valid for entry'}</small>
                            </div>
                            <p className="live-clock">{status} <strong>{now.toLocaleTimeString('en-GB')}</strong></p>
                        </div>
                        <footer className="live-ticket-footer">
                            <TicketField label="Student" value={name} />
                            <TicketField label="Booking" value={booking.bookingId || booking.id} />
                            <TicketField label="Amount" value={booking.price} />
                        </footer>
                    </article>
                    <p className="live-caption">
                        {expired ? 'This booking is no longer active.' : 'The ticking time is a display preview. Entry requires a verified scanning code.'}
                    </p>
                    {expired && <Link className="live-renew" to="/tutorials">Find tutorials</Link>}
                </section>
            </main>
            <div className="live-desktop-nav"><BottomNav /></div>
        </div>
    )
}

export default LivePass
