import { Link } from 'react-router'
import { useAuth } from '../context/useAuth'

function DesktopPass({ pass }) {
    const { user } = useAuth()
    return (
        <div className="desktop-live-pass">
            <section className="desktop-pass-info">
                <h1>Your pass</h1>
                <p>Show it at the door of {pass.venue}</p>
                <div className="desktop-pass-rows">
                    <div><img src="/brand/icons/clock.svg" alt="" />Opens at the door<strong>Not confirmed</strong></div>
                    <div><img src="/brand/icons/lock.svg" alt="" />Code refreshes<strong>Not connected</strong></div>
                    <div><img src="/brand/icons/seat.svg" alt="" />Sessions left<strong>Not confirmed</strong></div>
                </div>
                <div className="desktop-phone-pass">
                    <img src="/brand/icons/pass.svg" alt="" />
                    <div>
                        <strong>Open it on your phone</strong>
                        <p>Phone transfer is not available yet.</p>
                    </div>
                </div>
                <div className="desktop-pass-actions">
                    <button disabled>Add to Apple Wallet</button>
                    <button disabled>Send to my phone</button>
                </div>
                <Link to={`/tutorials/details?id=${pass.id}&type=class`}>View tutorial</Link>
            </section>
            <article className="desktop-pass-card">
                <header>
                    <img src="/brand/logo/oau-connect-mark-white.svg" alt="" />
                    <strong>OAU Connect pass</strong>
                    <span>{pass.demo ? 'Demo' : 'Unverified'}</span>
                </header>
                <div className="desktop-pass-body">
                    <div className="desktop-pass-meta">
                        <div><small>Tutorial</small><h2>{pass.course}</h2></div>
                        <div><small>Room</small><h2>{pass.venue}</h2></div>
                    </div>
                    <div className="desktop-pass-code">
                        <img src="/brand/icons/pass.svg" alt="" />
                        <strong>Pass preview</strong>
                        <p>Live code not available</p>
                    </div>
                    <div className="desktop-pass-meta">
                        <div><small>Student</small><span>{user?.name || 'Student'}</span></div>
                        <div><small>Date</small><span>{pass.date} Dec · {pass.time}</span></div>
                        <div><small>{pass.demo ? 'Demo amount' : 'Amount'}</small><span>{pass.price}</span></div>
                    </div>
                </div>
            </article>
        </div>
    )
}

export default DesktopPass
