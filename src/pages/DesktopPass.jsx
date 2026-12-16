import StudentCode from '../components/StudentCode'
import { Link } from 'react-router'
import { QRCodeSVG } from 'qrcode.react'
import { formatPassDate, formatPassExpiry } from '../utils/digitalPass.js'

function DesktopPass({ pass, identity, qrCode, online, now }) {
    const occurrence = pass.occurrence
    const expired = pass.status === 'expired' ||
        (pass.expiresAt && pass.expiresAt.getTime() <= now.getTime())

    return (
        <div className="desktop-live-pass">
            <section className="desktop-pass-info">
                <h1>Your pass</h1>
                <p>Show it at the door of {occurrence?.slot.location || 'your tutorial'}</p>
                <div className="desktop-pass-rows">
                    <div><img src="/brand/icons/clock.svg" alt="" />Class time<strong>{occurrence ? `${formatPassDate(occurrence.date)} · ${occurrence.slot.startTime}` : 'Not available'}</strong></div>
                    <div><img src="/brand/icons/lock.svg" alt="" />Code security<strong>Backend-signed</strong></div>
                    <div><img src="/brand/icons/seat.svg" alt="" />Access<strong>{expired ? 'Expired' : 'Active'}</strong></div>
                    {pass.expiresAt && <div>Enrolment expires<strong>{formatPassExpiry(pass.expiresAt)}</strong></div>}
                </div>
                <StudentCode studentCode={identity.studentCode} />
                <div className="desktop-phone-pass">
                    <img src="/brand/icons/pass.svg" alt="" />
                    <div>
                        <strong>Open it on your phone</strong>
                        <p>Show the QR code to your tutor for enrolment verification.</p>
                    </div>
                </div>
                <div className="desktop-pass-actions">
                    <button disabled>Add to Apple Wallet</button>
                    <button disabled>Send to my phone</button>
                </div>
                <Link to={`/tutorials/details?id=${encodeURIComponent(pass.id)}&type=class`}>View tutorial</Link>
            </section>
            <article className={`desktop-pass-card ${expired ? 'desktop-pass-expired' : ''}`}>
                <header>
                    <img src="/brand/logo/oau-connect-mark-white.svg" alt="" />
                    <strong>OAU Connect pass</strong>
                    <span>{expired ? 'Expired' : online ? 'Active' : 'Offline'}</span>
                </header>
                <div className="desktop-pass-body">
                    <div className="desktop-pass-meta">
                        <div><small>Tutorial</small><h2>{pass.title}</h2></div>
                        <div><small>Room</small><h2>{occurrence?.slot.location || 'Not available'}</h2></div>
                    </div>
                    <div className="desktop-pass-code">
                        {expired ? (
                            <>
                                <img src="/brand/badges/pass-expired.jpg" alt="" />
                                <strong>This pass has ended</strong>
                            </>
                        ) : online && qrCode ? (
                            <QRCodeSVG
                                value={qrCode}
                                size={228}
                                level="M"
                                marginSize={4}
                                title="Signed OAU Connect student pass QR code"
                            />
                        ) : (
                            <>
                                <img src="/brand/icons/pass.svg" alt="" />
                                <strong>Pass code unavailable offline</strong>
                            </>
                        )}
                    </div>
                    <div className="desktop-pass-meta">
                        <div><small>Student</small><span>{identity.fullName}</span></div>
                        <div><small>Next class</small><span>{occurrence ? `${formatPassDate(occurrence.date)} · ${occurrence.slot.startTime}` : 'Not available'}</span></div>
                        <div><small>Access</small><span>{expired ? 'Expired' : 'Active enrolment'}</span></div>
                    </div>
                </div>
            </article>
        </div>
    )
}

export default DesktopPass
