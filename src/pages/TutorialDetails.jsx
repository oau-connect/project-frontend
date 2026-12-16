import { useCallback, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ErrorState, TutorialDetailsSkeleton } from '../components/AsyncState'
import BottomNav from '../components/BottomNav'
import IconButton from '../components/IconButton'
import { useAuth } from '../context/useAuth'
import { useAsyncResource } from '../hooks/useAsyncResource'
import { tutorialService } from '../services/tutorials.js'
import { formatNaira } from '../utils/tutorialCalendar.js'
import './TutorialDetails.css'
import DesktopCheckout from './DesktopCheckout'

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?'
}

function enrolmentLabel(tutorial) {
    if (tutorial.enrolmentStatus === 'active') return 'Enrolled'
    if (tutorial.enrolmentStatus === 'pending') return 'Payment pending'
    if (tutorial.enrolmentStatus === 'expired') return 'Renewal needed'
    if (tutorial.enrolmentStatus === 'refunded') return 'Refunded'
    if (tutorial.enrolmentStatus === 'cancelled') return 'Cancelled'
    if (tutorial.remainingSeats === 0) return 'Full'
    return 'Available'
}

function TutorialDetails({ checkoutId, paymentCheckout = false, initialTutorial = null }) {
    const [searchParams] = useSearchParams()
    const selectedId = checkoutId || searchParams.get('id')
    const navigate = useNavigate()
    const { user } = useAuth()
    const [joining, setJoining] = useState(false)
    const [joinError, setJoinError] = useState('')
    const loadTutorial = useCallback(
        (signal) => initialTutorial?.id === selectedId
            ? Promise.resolve(initialTutorial)
            : tutorialService.getDetails(selectedId, { signal }),
        [initialTutorial, selectedId],
    )
    const resource = useAsyncResource(loadTutorial)

    async function joinTutorial() {
        if (!resource.data || joining) return
        setJoining(true)
        setJoinError('')
        if (resource.data.priceKobo > 0) {
            const route = paymentCheckout ? '/payment/handoff' : '/payment'
            navigate(`${route}?id=${encodeURIComponent(resource.data.id)}`, {
                state: { tutorial: resource.data },
            })
            setJoining(false)
            return
        }
        try {
            const enrolment = await tutorialService.startEnrolment(resource.data.id)
            if (enrolment.paymentRequired) {
                navigate(`/payment?id=${encodeURIComponent(resource.data.id)}`)
                return
            }
            navigate('/week', { replace: true })
        } catch (error) {
            setJoinError(error?.message || 'We could not start enrolment. Please try again.')
            if (['FULL_CAPACITY', 'ALREADY_ACTIVE', 'TUTORIAL_NOT_FOUND'].includes(error?.code)) {
                resource.retry()
            }
        } finally {
            setJoining(false)
        }
    }

    if (resource.status === 'loading') {
        return <TutorialDetailsSkeleton />
    }

    if (resource.status === 'error') {
        return (
            <>
                <ErrorState
                    title="Tutorial details are unavailable"
                    message={resource.error?.message}
                    onRetry={resource.retry}
                />
                <BottomNav />
            </>
        )
    }

    const tutorial = resource.data
    const tutor = tutorial.tutor
    const tutorName = tutor?.tutorProfile?.displayName || tutor?.fullName || 'Tutor'
    const active = tutorial.enrolmentStatus === 'active'
    const unavailableEnrolment = ['cancelled', 'refunded'].includes(tutorial.enrolmentStatus)
    const full = tutorial.remainingSeats === 0
    const isStudent = user?.role === 'student'
    const buttonLabel = active
        ? 'Enrolled'
        : tutorial.enrolmentStatus === 'pending'
            ? 'Continue to payment'
            : tutorial.enrolmentStatus === 'expired'
                ? 'Renew enrolment'
                : unavailableEnrolment
                    ? 'Unavailable'
                    : full
                        ? 'Full'
                        : paymentCheckout && tutorial.priceKobo > 0
                            ? 'Continue to Novac'
                        : isStudent
                            ? 'Join tutorial'
                            : 'Student enrolment only'
    const disabled = !isStudent || active || unavailableEnrolment || full

    return (
        <div className="details-page motion-page">
            <div className="desktop-detail-nav"><BottomNav /></div>
            <header className="desktop-page-bar">Tutorial</header>
            <div className="desktop-breadcrumb">
                <Link to="/tutorials">‹ Tutorials</Link> / {tutorial.courseCode || 'Tutorial'}
            </div>
            <div className="desktop-detail-grid">
                <div className="desktop-detail-main">
                    <section className="detail-hero">
                        <div className="hero-controls">
                            <IconButton className="circle-button" label="Go back" onClick={() => navigate(-1)}>
                                <span aria-hidden="true">‹</span>
                            </IconButton>
                            <div>
                                <IconButton
                                    className="circle-button"
                                    label="Share tutorial"
                                    onClick={() => {
                                        if (navigator.share) {
                                            void navigator.share({
                                                title: tutorial.title,
                                                text: `View ${tutorial.title} on OAU Connect.`,
                                                url: window.location.href,
                                            })
                                        } else {
                                            void navigator.clipboard.writeText(window.location.href)
                                        }
                                    }}
                                    aria-label="Share tutorial"
                                >
                                    <span aria-hidden="true">↗</span>
                                </IconButton>
                            </div>
                        </div>
                        <img
                            className="detail-hero-image"
                            src="/brand/photos/tutor-whiteboard.jpg"
                            alt=""
                        />
                    </section>

                    <main className="details-content">
                        <span className="course-tag">{tutorial.courseCode || 'Published tutorial'}</span>
                        <h1>{tutorial.title}</h1>

                        <section className="tutor-profile">
                            <span className="detail-avatar-placeholder" aria-hidden="true">{initials(tutorName)}</span>
                            <div>
                                <h2>{tutorName}</h2>
                                <p>{tutor?.tutorProfile?.isVerified ? 'Verified tutor' : 'Tutor'}</p>
                            </div>
                            {tutor?.id && (
                                <Link to={`/tutor/profile?id=${encodeURIComponent(tutor.id)}`} className="profile-link">
                                    Profile
                                </Link>
                            )}
                        </section>

                        <section className="detail-stats">
                            <article>
                                <span className="detail-stat-label">Weekly schedule</span>
                                <h3>{tutorial.scheduleSlots.length || 'Not listed'}</h3>
                                <p>{tutorial.scheduleSlots.length === 1 ? 'class time' : 'class times'}</p>
                            </article>
                            <article>
                                <span className="detail-stat-label">Availability</span>
                                <h3>{tutorial.remainingSeats === null ? 'No limit' : tutorial.remainingSeats}</h3>
                                <p>{tutorial.remainingSeats === null ? 'seat limit listed' : 'seats remaining'}</p>
                            </article>
                            <article className="desktop-only-detail">
                                <span className="detail-stat-label">Enrolled</span>
                                <h3>{tutorial.enrolledCount}</h3>
                                <p>active enrolments</p>
                            </article>
                            <article>
                                <span className="detail-stat-label">Status</span>
                                <h3>{enrolmentLabel(tutorial)}</h3>
                                <p>{tutorial.billingPeriodDays} day access period</p>
                            </article>
                        </section>

                        <section className="joined-info">
                            <p><strong>{tutorial.enrolledCount}</strong> active enrolments</p>
                        </section>

                        <section className="coverage-section">
                            <h2>About this tutorial</h2>
                            <p>{tutorial.description}</p>
                        </section>

                        <section className="tutorial-schedule-detail">
                            <h2>Weekly schedule</h2>
                            {tutorial.scheduleSlots.length ? (
                                <ul>
                                    {tutorial.scheduleSlots.map((slot) => (
                                        <li key={slot.id}>
                                            <strong>{weekdays[slot.dayOfWeek]}</strong>
                                            <span>{slot.startTime}–{slot.endTime}</span>
                                            <span>{slot.location}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p>The tutor has not listed a schedule.</p>
                            )}
                        </section>
                    </main>
                </div>

                <div className="desktop-checkout-slot">
                    <DesktopCheckout
                        tutorial={tutorial}
                        disabled={disabled}
                        buttonLabel={buttonLabel}
                        joining={joining}
                        onJoin={joinTutorial}
                    />
                    {joinError && <p className="join-error" role="alert">{joinError}</p>}
                </div>
            </div>

            <footer className="join-footer">
                <div>
                    <h2>{formatNaira(tutorial.priceKobo) || 'Price unavailable'}</h2>
                    <p>{tutorial.billingPeriodDays} day access · {enrolmentLabel(tutorial)}</p>
                </div>
                <button
                    className="motion-button"
                    type="button"
                    onClick={joinTutorial}
                    disabled={disabled || joining}
                >
                    {joining ? 'Starting…' : buttonLabel}
                </button>
            </footer>
            {joinError && <p className="join-error join-error-mobile" role="alert">{joinError}</p>}
        </div>
    )
}

export default TutorialDetails
