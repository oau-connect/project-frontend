import { useCallback, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ErrorState, LoadingState } from '../components/AsyncState'
import IconButton from '../components/IconButton'
import TutorialDetails from './TutorialDetails'
import { useAsyncResource } from '../hooks/useAsyncResource'
import { tutorialService } from '../services/tutorials.js'
import { clearCheckoutAutoRedirect } from '../utils/paymentFlow.js'
import { formatNaira } from '../utils/tutorialCalendar.js'
import './Payment.css'

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function tutorDisplayName(tutorial) {
    return tutorial.tutor?.tutorProfile?.displayName ||
        tutorial.tutor?.fullName ||
        'Tutor'
}

function Payment() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const id = searchParams.get('id')
    const [starting, setStarting] = useState(false)
    const loadTutorial = useCallback(
        (signal) => id ? tutorialService.getDetails(id, { signal }) : Promise.reject(new Error('Choose a tutorial before continuing.')),
        [id],
    )
    const resource = useAsyncResource(loadTutorial)

    function continueToCheckout() {
        if (!resource.data || starting) return
        if (resource.data.enrolmentStatus === 'active') {
            navigate('/week')
            return
        }
        setStarting(true)
        clearCheckoutAutoRedirect()
        navigate(`/payment/handoff?id=${encodeURIComponent(resource.data.id)}`, {
            state: { tutorial: resource.data },
        })
    }

    if (resource.status === 'loading') {
        return <LoadingState label="Loading checkout details" variant="content" />
    }
    if (resource.status === 'error') {
        return (
            <section>
                <ErrorState
                    title="Checkout details are unavailable"
                    message={resource.error?.message}
                    onRetry={resource.retry}
                />
                <div className="checkout-recovery-link"><Link to="/tutorials">Back to tutorials</Link></div>
            </section>
        )
    }

    const tutorial = resource.data
    const slot = tutorial.scheduleSlots[0]
    const tutorName = tutorDisplayName(tutorial)
    const active = tutorial.enrolmentStatus === 'active'
    const full = tutorial.remainingSeats === 0 && tutorial.enrolmentStatus !== 'pending'
    const buttonLabel = active
        ? 'Already enrolled'
        : full
            ? 'Tutorial full'
            : tutorial.priceKobo === 0
                ? 'Join free tutorial'
                : tutorial.enrolmentStatus === 'pending'
                    ? 'Continue to payment'
                    : 'Continue to Novac'
    const disabled = full || ['cancelled', 'refunded'].includes(tutorial.enrolmentStatus)

    return (
        <>
            <div className="desktop-payment-view">
                <TutorialDetails checkoutId={tutorial.id} paymentCheckout initialTutorial={tutorial} />
            </div>
            <div className="checkout-page">
                <header className="checkout-header">
                    <IconButton
                        className="checkout-back"
                        onClick={() => navigate(-1)}
                        label="Go back"
                    >
                        <img src="/brand/icons/chevron-left.svg" alt="" />
                    </IconButton>
                    <h2>{tutorial.priceKobo === 0 ? 'Join tutorial' : 'Confirm payment'}</h2>
                </header>

                <div className="checkout-tutor">
                    <span className="checkout-tutor-avatar" aria-hidden="true">
                        {tutorName.trim().charAt(0).toUpperCase() || 'T'}
                    </span>
                    <div>
                        <h3>{tutorial.title}</h3>
                        <p>{tutorName}{tutorial.courseCode ? ` · ${tutorial.courseCode}` : ''}</p>
                    </div>
                </div>

                <section className="checkout-price">
                    <span>{tutorial.priceKobo === 0 ? 'Tutorial price' : 'You pay'}</span>
                    <h1>{tutorial.priceKobo === 0 ? 'Free' : formatNaira(tutorial.priceKobo) || 'Price unavailable'}</h1>
                    <p>{tutorial.billingPeriodDays} day access period</p>
                </section>

                <section className="checkout-details">
                    {[
                        {
                            icon: 'calendar',
                            label: 'Weekly schedule',
                            value: slot ? weekdays[slot.dayOfWeek] : 'Not listed',
                        },
                        {
                            icon: 'clock',
                            label: 'Class times',
                            value: slot ? `${slot.startTime}–${slot.endTime}` : 'Not listed',
                        },
                        {
                            icon: 'location',
                            label: 'Location',
                            value: slot?.location || 'Not listed',
                        },
                        {
                            icon: 'seat',
                            label: 'Availability',
                            value: tutorial.remainingSeats === null
                                ? 'No seat limit'
                                : `${tutorial.remainingSeats} seats left`,
                        },
                    ].map((detail) => (
                        <div className="checkout-detail-row" key={detail.label}>
                            <div className="checkout-icon">
                                <img src={`/brand/icons/${detail.icon}.svg`} alt="" />
                            </div>
                            <div>
                                <span>{detail.label}</span>
                                <strong>{detail.value}</strong>
                            </div>
                        </div>
                    ))}
                </section>

                <div className="checkout-security">
                    <img src="/brand/icons/lock.svg" alt="" />
                    <p>
                        {tutorial.priceKobo === 0
                            ? 'Your free enrolment becomes active when the server confirms your available seat.'
                            : 'You’ll pay on Novac’s secure page. Enrolment becomes active only after the backend verifies payment.'}
                    </p>
                </div>

                <footer className="checkout-footer">
                    <button className="checkout-primary" onClick={continueToCheckout} disabled={disabled || starting}>
                        {starting ? 'Preparing…' : buttonLabel}
                        {!starting && <span aria-hidden="true">→</span>}
                    </button>
                    <p>{tutorial.priceKobo === 0 ? 'No payment checkout is created for free tutorials.' : 'Your amount and payment reference are generated by the backend.'}</p>
                </footer>
            </div>
        </>
    )
}

export default Payment
