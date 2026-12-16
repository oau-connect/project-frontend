import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ErrorState, LoadingState } from '../components/AsyncState'
import BottomNav from '../components/BottomNav'
import { useAsyncResource } from '../hooks/useAsyncResource'
import { useAuth } from '../context/useAuth'
import { digitalPassService } from '../services/digitalPass.js'
import { createPasses, formatPassDate, formatPassExpiry } from '../utils/digitalPass.js'
import DesktopPass from './DesktopPass'
import LivePass from './LivePass'
import './Pass.css'
import './MobilePass.css'

function Pass() {
    const { user } = useAuth()
    const [activeTab, setActiveTab] = useState('upcoming')
    const [selectedPass, setSelectedPass] = useState(null)
    const [online, setOnline] = useState(() => navigator.onLine)
    const [now, setNow] = useState(() => new Date())
    const lastRevalidationAt = useRef(0)
    const loadPassData = useCallback((signal) => {
        if (!user?.id) return Promise.reject(new Error('Sign in to view your passes.'))
        return digitalPassService.getStudentPassData({ signal })
    }, [user?.id])
    const resource = useAsyncResource(loadPassData)
    const retry = resource.retry

    useEffect(() => {
        lastRevalidationAt.current = Date.now()

        function revalidate() {
            const currentTime = Date.now()
            if (currentTime - lastRevalidationAt.current < 1500) return
            lastRevalidationAt.current = currentTime
            retry()
        }

        function updateOnlineStatus() {
            const isOnline = navigator.onLine
            setOnline(isOnline)
            if (isOnline) revalidate()
        }

        function revalidateWhenVisible() {
            if (document.visibilityState === 'visible' && navigator.onLine) revalidate()
        }

        window.addEventListener('online', updateOnlineStatus)
        window.addEventListener('offline', updateOnlineStatus)
        window.addEventListener('focus', revalidateWhenVisible)
        document.addEventListener('visibilitychange', revalidateWhenVisible)
        const clock = window.setInterval(() => setNow(new Date()), 30_000)

        return () => {
            window.removeEventListener('online', updateOnlineStatus)
            window.removeEventListener('offline', updateOnlineStatus)
            window.removeEventListener('focus', revalidateWhenVisible)
            document.removeEventListener('visibilitychange', revalidateWhenVisible)
            window.clearInterval(clock)
        }
    }, [retry])

    const passData = resource.status === 'success' ? resource.data : null
    const passes = useMemo(
        () => passData?.identity.status === 'active' ? createPasses(passData, now) : [],
        [now, passData],
    )
    const currentPasses = passes.filter((pass) => pass.status === 'active')
    const expiredPasses = passes.filter((pass) => pass.status === 'expired')
    const visiblePasses = activeTab === 'upcoming' ? currentPasses : expiredPasses
    const activeSelection = visiblePasses.find((pass) =>
        selectedPass?.userId === user?.id && pass.id === selectedPass.passId) || null
    const desktopPass = activeSelection || visiblePasses[0]

    if (resource.status === 'loading' && online) {
        return <LoadingState label="Loading your passes" variant="content" />
    }

    if (!online) {
        return (
            <div className="pass-page">
                <header className="desktop-page-bar">Pass</header>
                <main className="pass-content">
                    <PassHeading />
                    <section className="pass-empty" role="status">
                        <div className="pass-empty-icon">
                            <img src="/brand/badges/offline.jpg" alt="" />
                        </div>
                        <h2>You’re offline</h2>
                        <p>Reconnect to load and verify your current passes. Pass codes are not saved on this device.</p>
                    </section>
                </main>
                <BottomNav />
            </div>
        )
    }

    if (resource.status === 'error') {
        return (
            <ErrorState
                title="Your passes couldn’t be loaded"
                message="We couldn’t verify your current passes. Check your connection and try again."
                onRetry={resource.retry}
                retryLabel="Try again"
            />
        )
    }

    const identity = passData.identity
    const hasActiveIdentity = identity.status === 'active'

    return (
        <div className={`pass-page ${activeSelection ? 'mobile-ticket-open' : ''}`}>
            <header className="desktop-page-bar">Pass</header>
            {desktopPass && (
                <DesktopPass
                    pass={desktopPass}
                    identity={identity}
                    qrCode={identity.qrCode}
                    online={online}
                    now={now}
                />
            )}
            <main className="pass-content">
                <PassHeading />
                <div className="pass-tabs" role="tablist" aria-label="Pass status">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'upcoming'}
                        className={activeTab === 'upcoming' ? 'active' : ''}
                        onClick={() => setActiveTab('upcoming')}
                    >
                        Upcoming
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'past'}
                        className={activeTab === 'past' ? 'active' : ''}
                        onClick={() => setActiveTab('past')}
                    >
                        Past passes
                    </button>
                </div>

                <section className="pass-list" aria-live="polite">
                    {visiblePasses.length > 0 ? visiblePasses.map((pass) => (
                        <article className="ticket-card" key={pass.id}>
                            <div className="ticket-top">
                                <div>
                                    <span className={`ticket-status ${pass.status === 'expired' ? 'ticket-status-expired' : ''}`}>
                                        <span />
                                        {pass.status === 'expired' ? 'Expired' : 'Active enrolment'}
                                    </span>
                                    <h2>{pass.title}</h2>
                                    <p>{identity.fullName}{identity.department ? ` · ${identity.department}` : ''}</p>
                                </div>
                                {pass.expiresAt && (
                                    <div className="ticket-expiry">
                                        Expires {formatPassExpiry(pass.expiresAt)}
                                    </div>
                                )}
                            </div>

                            <div className="ticket-divider"><span /><span /></div>

                            <div className="ticket-details">
                                <div><span>DATE</span><strong>{formatPassDate(pass.occurrence?.date)}</strong></div>
                                <div><span>TIME</span><strong>{pass.occurrence?.slot.startTime || 'Not available'}</strong></div>
                                <div><span>LOCATION</span><strong>{pass.occurrence?.slot.location || 'Not available'}</strong></div>
                                <div><span>ACCESS</span><strong>{pass.status === 'expired' ? 'Expired' : 'Active'}</strong></div>
                            </div>

                            <div className="ticket-bottom">
                                <div className="ticket-code">
                                    <div className="ticket-code-pattern">
                                        <span className="desktop-ticket-mark">OC</span>
                                        <img className="mobile-ticket-mark" src="/brand/icons/pass.svg" alt="" />
                                    </div>
                                    <div>
                                        <strong>Digital pass</strong>
                                        <p>Signed student code</p>
                                    </div>
                                </div>
                                <Link
                                    to={`/tutorials/details?id=${encodeURIComponent(pass.id)}&type=class`}
                                    className="ticket-view desktop-ticket-link"
                                >
                                    View tutorial →
                                </Link>
                                <button
                                    className="ticket-view pass-details-button"
                                    type="button"
                                    onClick={() => setSelectedPass({ userId: user.id, passId: pass.id })}
                                >
                                    Show pass →
                                </button>
                                <button
                                    className="mobile-ticket-button"
                                    type="button"
                                    onClick={() => setSelectedPass({ userId: user.id, passId: pass.id })}
                                >
                                    Show details →
                                </button>
                            </div>
                        </article>
                    )) : (
                        <div className="pass-empty">
                            <div className="pass-empty-icon">▤</div>
                            <h2>
                                {activeTab === 'past'
                                    ? 'Pass history unavailable'
                                    : hasActiveIdentity ? 'No active tutorial passes' : 'No active passes'}
                            </h2>
                            <p>
                                {activeTab === 'past'
                                    ? 'Past enrolment history is not included in the available student pass services.'
                                    : hasActiveIdentity
                                        ? 'Your active enrolments do not currently have a scheduled tutorial pass.'
                                        : 'Active tutorial enrolments will appear here.'}
                            </p>
                            {activeTab === 'upcoming' && (
                                <Link to="/tutorials">Explore tutorials →</Link>
                            )}
                        </div>
                    )}
                </section>

                <div className="pass-help">
                    <span>Need a tutorial?</span>
                    <Link to="/tutorials">Find your next class →</Link>
                </div>
            </main>
            <BottomNav />
            {activeSelection && (
                <div className="mobile-live-wrapper">
                    <LivePass
                        booking={activeSelection}
                        identity={identity}
                        qrCode={identity.qrCode}
                        online={online}
                        now={now}
                        onClose={() => setSelectedPass(null)}
                    />
                </div>
            )}
        </div>
    )
}

function PassHeading() {
    return (
        <header className="pass-header">
            <div>
                <span className="pass-eyebrow">YOUR TICKETS</span>
                <h1>My passes</h1>
                <p>All your enrolled tutorials in one place.</p>
            </div>
        </header>
    )
}

export default Pass
