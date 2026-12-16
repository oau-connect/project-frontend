import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ErrorState, LoadingState } from '../components/AsyncState'
import { paymentService } from '../services/payments.js'
import { getPaymentReference, isPaymentConfirmed, pollPaymentStatus, shouldPollPayment } from '../utils/paymentFlow.js'
import { formatNaira } from '../utils/tutorialCalendar.js'
import './PaymentStatus.css'
import TutorialDetails from './TutorialDetails'

function PaymentStatus() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const reference = getPaymentReference(searchParams)
    const [paymentState, setPaymentState] = useState(null)
    const [errorState, setErrorState] = useState(null)
    const [exhaustedReference, setExhaustedReference] = useState(null)
    const [retry, setRetry] = useState(0)
    const payment = paymentState?.reference === reference ? paymentState.data : null
    const error = errorState?.reference === reference ? errorState.error : null

    useEffect(() => {
        if (!reference) return undefined

        const controller = new AbortController()
        void pollPaymentStatus({
            reference,
            signal: controller.signal,
            getStatus: (paymentReference, options) => paymentService.getStatus(paymentReference, options),
            onStatus: (result) => {
                setPaymentState({ reference, data: result })
                setErrorState(null)
                if (isPaymentConfirmed(result) || !shouldPollPayment(result)) {
                    navigate(`/payment/result?reference=${encodeURIComponent(reference)}`, { replace: true })
                }
            },
            onError: (requestError) => setErrorState({ reference, error: requestError }),
        }).then((result) => {
            if (result === 'exhausted' && !controller.signal.aborted) {
                setExhaustedReference(reference)
            }
        })

        return () => controller.abort()
    }, [navigate, reference, retry])

    function recheck() {
        setErrorState(null)
        setExhaustedReference(null)
        setRetry((value) => value + 1)
    }

    if (!reference) {
        return (
            <section>
                <ErrorState
                    title="Payment reference is missing or invalid"
                    message="Return to your tutorial or contact support if you already completed a payment."
                />
                <div className="checkout-recovery-link"><Link to="/tutorials">Browse tutorials</Link></div>
            </section>
        )
    }

    if (!payment && (error || exhaustedReference === reference)) {
        return (
            <section>
                <ErrorState
                    title="We could not check payment status"
                    message="There was a problem reaching the payment service. Your payment has not been confirmed. Try checking again; do not start another payment."
                    onRetry={recheck}
                    retryLabel="Check again"
                />
                <div className="checkout-recovery-link"><Link to="/tutorials">Back to tutorials</Link></div>
            </section>
        )
    }

    if (!payment) {
        return <LoadingState label="Checking payment" variant="content" />
    }

    const tutorial = payment.tutorial
    const title = tutorial.courseCode
        ? `${tutorial.courseCode} · ${tutorial.title}`
        : tutorial.title
    const confirmedAt = payment.paidUntil
        ? new Date(payment.paidUntil).toLocaleDateString('en-NG')
        : null
    const pending = shouldPollPayment(payment)
    const accessConfirmed = isPaymentConfirmed(payment)
    const reservationExpired = payment.reservationExpired

    return (
        <>
            <div className="desktop-status-background" inert>
                <TutorialDetails checkoutId={tutorial.id} background />
            </div>
            <div className="checking-overlay">
                <div className="checking-page" role="dialog" aria-label="Payment status">
                    <header className="checking-header">
                        <h2>Payment status</h2>
                        <button type="button" onClick={() => navigate('/tutorials')}>Done</button>
                    </header>

                    <div className="checking-tutor">
                        <span className="checking-tutor-avatar" aria-hidden="true">
                            {title.trim().charAt(0).toUpperCase() || 'T'}
                        </span>
                        <div>
                            <h3>{title}</h3>
                            <p>{formatNaira(payment.amountKobo) || 'Amount unavailable'} · NGN</p>
                        </div>
                    </div>

                    <div className="checking-reference">
                        <span>Reference</span>
                        <strong>{reference}</strong>
                    </div>

                    {error && (
                        <p role="status" className="checking-poll-error">
                            We could not reach the payment service. We’ll retry without starting another payment.
                        </p>
                    )}
                    <section className="checking-timeline" aria-live="polite">
                        <div className="checking-step complete">
                            <div className="checking-indicator" />
                            <div className="checking-step-text">
                                <h3>Back from Novac</h3>
                                <p>Your return is being checked against the provider.</p>
                            </div>
                        </div>
                        <div className={`checking-step ${accessConfirmed ? 'complete' : pending ? 'current' : 'waiting'}`}>
                            <div className="checking-indicator" />
                            <div className="checking-step-text">
                                <h3>{accessConfirmed ? 'Payment confirmed' : pending ? 'Confirming with Novac' : 'Payment needs attention'}</h3>
                                <p>
                                    {accessConfirmed
                                        ? `Access is active${confirmedAt ? ` until ${confirmedAt}` : ''}.`
                                        : pending
                                            ? exhaustedReference === reference
                                                ? reservationExpired
                                                    ? 'The seat hold ended, but Novac has not sent a final result. Do not pay again; check this reference again.'
                                                    : 'Still waiting for a final result. You can safely check again.'
                                                : 'Waiting for the backend to verify the payment with Novac.'
                                            : 'The backend has not confirmed active access for this payment.'}
                                </p>
                            </div>
                        </div>
                        <div className={`checking-step ${accessConfirmed ? 'complete' : 'waiting'}`}>
                            <div className="checking-indicator" />
                            <div className="checking-step-text">
                                <h3>Enrolment</h3>
                                <p>{accessConfirmed ? 'Your enrolment is active.' : 'It activates only after a verified payment.'}</p>
                            </div>
                        </div>
                    </section>

                    <div className="checking-notice">
                        <img src="/brand/icons/lock.svg" alt="" />
                        <p>
                            {accessConfirmed
                                ? 'Your enrolment is confirmed by OAU Connect.'
                                : 'Don’t pay again while this reference is unresolved. If Novac took the money, keep this reference.'}
                        </p>
                    </div>

                    <footer className="checking-footer">
                        <button type="button" onClick={accessConfirmed
                            ? () => navigate('/week', { replace: true })
                            : recheck}>
                            {accessConfirmed
                                ? 'See my week'
                                : exhaustedReference === reference
                                    ? 'Check status again'
                                    : 'Check status now'}
                        </button>
                        <p>{accessConfirmed ? 'Your timetable will reload from your account.' : 'This only checks the existing payment; it does not start another charge.'}</p>
                    </footer>
                </div>
            </div>
        </>
    )
}

export default PaymentStatus
