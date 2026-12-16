import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { ErrorState, LoadingState } from '../components/AsyncState'
import { useAsyncResource } from '../hooks/useAsyncResource'
import { tutorialService } from '../services/tutorials.js'
import { claimCheckoutAutoRedirect } from '../utils/paymentFlow.js'
import { formatNaira } from '../utils/tutorialCalendar.js'
import './PaymentHandoff.css'

function PaymentHandoff() {
    const navigate = useNavigate()
    const location = useLocation()
    const [searchParams] = useSearchParams()
    const tutorialId = searchParams.get('id')
    const [retry, setRetry] = useState(0)
    const [checkoutError, setCheckoutError] = useState(null)
    const [checkout, setCheckout] = useState(null)
    const loadTutorial = useCallback(
        (signal) => {
            const navigationTutorial = location.state?.tutorial
            if (navigationTutorial?.id === tutorialId) return Promise.resolve(navigationTutorial)
            return tutorialId
                ? tutorialService.getDetails(tutorialId, { signal })
                : Promise.reject(new Error('Choose a tutorial before continuing.'))
        },
        [location.state, tutorialId],
    )
    const resource = useAsyncResource(loadTutorial)
    const checkoutResult = resource.status === 'success' && checkout?.tutorialId === resource.data.id
        ? checkout.result
        : null

    useEffect(() => {
        if (checkoutResult?.checkoutUrl && claimCheckoutAutoRedirect()) {
            window.location.assign(checkoutResult.checkoutUrl)
        }
    }, [checkoutResult])

    useEffect(() => {
        if (resource.status !== 'success') return undefined

        const controller = new AbortController()
        let current = true
        tutorialService.startEnrolment(resource.data.id, { signal: controller.signal })
            .then((result) => {
                if (!current) return
                if (!result.paymentRequired) {
                    navigate('/week', { replace: true })
                    return
                }
                setCheckout({ tutorialId: resource.data.id, result })
            })
            .catch((error) => {
                if (current && !controller.signal.aborted) {
                    setCheckoutError({ tutorialId: resource.data.id, error })
                }
            })

        return () => {
            current = false
            controller.abort()
        }
    }, [navigate, resource.data, resource.status, retry])

    if (resource.status === 'loading') {
        return <LoadingState label="Loading checkout" variant="content" />
    }
    if (resource.status === 'error') {
        return (
            <section>
                <ErrorState
                    title="Checkout could not be prepared"
                    message={resource.error?.message}
                    onRetry={resource.retry}
                />
                <div className="checkout-recovery-link"><Link to="/tutorials">Back to tutorials</Link></div>
            </section>
        )
    }

    const tutorial = resource.data
    const tutorName = tutorial.tutor?.tutorProfile?.displayName || tutorial.tutor?.fullName || 'Tutor'
    const checkoutFailure = checkoutError?.tutorialId === tutorial.id ? checkoutError.error : null
    const unresolvedReference = checkoutFailure?.details?.reference
    function openCheckout() {
        if (checkoutResult?.checkoutUrl) window.location.assign(checkoutResult.checkoutUrl)
    }
    function retryCheckout() {
        setCheckoutError(null)
        setCheckout(null)
        setRetry((value) => value + 1)
    }

    return (
        <div className="handoff-page motion-page">
            <main className="handoff-main">
                <div className="handoff-loader" aria-hidden="true">
                    <div className="handoff-spinner" />
                    <svg viewBox="0 0 64 36" className="handoff-mark">
                        <rect width="64" height="36" rx="18" fill="#2a2e9e" />
                        <path d="M32 0 V6 C42 6 42 16 32 16 C22 16 22 27 32 27 V36" fill="none" stroke="white" strokeWidth="4" />
                    </svg>
                </div>
                <h1>{checkoutFailure ? 'Checkout needs another try' : checkoutResult ? 'Secure checkout is ready' : 'Preparing secure checkout'}</h1>
                <p>
                    {checkoutFailure
                        ? checkoutFailure.message || 'We could not prepare checkout. Your seat has not been confirmed.'
                        : checkoutResult
                            ? 'The server calculated this amount and created your payment reference. Your enrolment activates only after the backend verifies payment.'
                            : 'The server is preparing your checkout. Your enrolment becomes active only after payment verification.'}
                </p>
                {checkoutFailure && !unresolvedReference && (
                    <button className="handoff-retry motion-button" type="button" onClick={retryCheckout}>
                        Try again
                    </button>
                )}
            </main>
            <footer className="handoff-footer">
                <div className="handoff-summary">
                    <div>
                        <span>Tutorial</span>
                        <strong>{tutorial.courseCode ? `${tutorial.courseCode} · ` : ''}{tutorName} — {tutorial.title}</strong>
                    </div>
                    <div>
                        <span>Amount</span>
                        <strong>
                            {checkoutResult
                                ? `${formatNaira(checkoutResult.amountKobo) || 'Amount unavailable'} ${checkoutResult.currency}`
                                : 'Preparing…'}
                        </strong>
                    </div>
                </div>
                {checkoutResult && <p className="handoff-reference">Payment reference: <strong>{checkoutResult.reference}</strong></p>}
                <button className="handoff-primary" type="button" disabled={!checkoutResult} onClick={openCheckout}>
                    {checkoutResult ? 'Not moving? Tap to open Novac' : 'Preparing secure checkout'}
                </button>
                {checkoutResult && (
                    <Link to={`/payment/status?reference=${encodeURIComponent(checkoutResult.reference)}`}>
                        Already paid? Check status
                    </Link>
                )}
                {unresolvedReference && (
                    <Link to={`/payment/status?reference=${encodeURIComponent(unresolvedReference)}`}>
                        Check the existing payment
                    </Link>
                )}
                <button className="handoff-secondary" type="button" onClick={() => navigate(`/payment?id=${encodeURIComponent(tutorial.id)}`)}>
                    Return to tutorial checkout
                </button>
                <Link to="/tutorials">Choose another tutorial</Link>
            </footer>
        </div>
    )
}

export default PaymentHandoff
