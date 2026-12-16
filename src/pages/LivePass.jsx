import StudentCode from '../components/StudentCode'
import { Link } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import BottomNav from '../components/BottomNav'
import IconButton from '../components/IconButton'
import { formatPassDate, formatPassExpiry } from '../utils/digitalPass.js'
import './LivePass.css'

function TicketField({ label, value }) {
    return (
        <div className="live-field">
            <span>{label}</span>
            <strong>{value || 'Not available'}</strong>
        </div>
    )
}

function LivePass({ booking, identity, qrCode, online, now, onClose }) {
    const expiresAt = booking.expiresAt
    const expired = booking.status === 'expired' ||
        (expiresAt && expiresAt.getTime() <= now.getTime())
    const status = expired ? 'Expired' : online ? 'Active' : 'Offline'
    const occurrence = booking.occurrence
    const studentDetails = [
        identity.level !== null ? `${identity.level}L` : null,
        identity.department,
    ].filter(Boolean).join(' · ')

    return (
        <div className="live-page">
            <header className="live-topbar">
                <IconButton className="live-pass-back" onClick={onClose} label="Back to my passes">×</IconButton>
                <strong>Your pass</strong>
            </header>

            <main className="live-layout">
                <aside className="live-support">
                    <h1>Your pass</h1>
                    <p>Show it at the door of {occurrence?.slot.location || 'your tutorial'}</p>
                    <div className="live-support-box">
                        <TicketField label="Class time" value={occurrence ? `${formatPassDate(occurrence.date)} · ${occurrence.slot.startTime}` : null} />
                        <TicketField label="Code security" value="Backend-signed student code" />
                        <TicketField label="Access" value={status} />
                        {expiresAt && <TicketField label="Expires" value={formatPassExpiry(expiresAt)} />}
                    </div>
                    <div className="live-support-box">
                        <h3>Open it on your phone</h3>
                        <p>Show this pass to your tutor for enrolment verification.</p>
                    </div>
                    <div className="live-wallet-actions">
                        <button disabled>Add to Apple Wallet</button>
                        <button disabled>Send to my phone</button>
                    </div>
                </aside>

                <section className="live-ticket-column">
                    {!online && (
                        <div className="live-offline" role="status">
                            <img src="/brand/badges/offline.jpg" alt="" />
                            <p><strong>You’re offline.</strong> Reconnect to load and verify your pass.</p>
                        </div>
                    )}
                    <article className={`live-ticket ${expired ? 'live-expired' : ''}`}>
                        <header className="live-ticket-head">
                            <img src="/brand/logo/oau-connect-lockup-white.svg" alt="OAU Connect" />
                            <TicketField label="Tutorial" value={booking.title} />
                        </header>
                        <div className="live-student">
                            <h2>{identity.fullName}</h2>
                            <p>{studentDetails || 'Student'}</p>
                        </div>
                        <div className="live-fields">
                            <TicketField label="Date" value={formatPassDate(occurrence?.date)} />
                            <TicketField label="Time" value={occurrence?.slot.startTime} />
                            <TicketField label="Room" value={occurrence?.slot.location} />
                            <TicketField label="Access" value={status} />
                            {expiresAt && <TicketField label="Valid until" value={formatPassExpiry(expiresAt)} />}
                        </div>
                        <div className="live-code-area">
                            {expired ? (
                                <div className="live-code-placeholder" role="status">
                                    <img src="/brand/badges/pass-expired.jpg" alt="" />
                                    <strong>This pass has ended</strong>
                                    <small>Access is no longer active</small>
                                </div>
                            ) : online && qrCode ? (
                                <div className="live-qr-code">
                                    <QRCodeSVG
                                        value={qrCode}
                                        size={224}
                                        level="M"
                                        marginSize={4}
                                        title="Signed OAU Connect student pass QR code"
                                    />
                                </div>
                            ) : (
                                <div className="live-code-placeholder" role="status">
                                    <img src="/brand/icons/pass.svg" alt="" />
                                    <strong>Pass code unavailable offline</strong>
                                    <small>Your signed code is not saved on this device</small>
                                </div>
                            )}
                            <p className="live-clock">{status}</p>
                            <StudentCode studentCode={identity.studentCode} />
                        </div>
                        <footer className="live-ticket-footer">
                            <TicketField label="Student" value={identity.fullName} />
                            <TicketField label="Tutorial" value={booking.title} />
                        </footer>
                    </article>
                    <p className="live-caption">
                        {expired
                            ? 'This enrolment has expired. Renew access through the tutorial page.'
                            : 'Your signed student code is checked against your active tutorial enrolment.'}
                    </p>
                    {expired && (
                        <Link className="live-renew" to={`/tutorials/details?id=${encodeURIComponent(booking.id)}&type=class`}>
                            View tutorial
                        </Link>
                    )}
                </section>
            </main>
            <div className="live-desktop-nav"><BottomNav /></div>
        </div>
    )
}

export default LivePass
