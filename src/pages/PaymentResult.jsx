import { useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ErrorState, LoadingState } from '../components/AsyncState'
import { useAsyncResource } from '../hooks/useAsyncResource'
import { paymentService } from '../services/payments.js'
import { clearCheckoutAutoRedirect, isPaymentConfirmed } from '../utils/paymentFlow.js'
import { formatNaira } from '../utils/tutorialCalendar.js'
import './PaymentResult.css'

function PaymentResult() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const reference = searchParams.get('reference')
    const loadStatus = useCallback(
        (signal) => reference
            ? paymentService.getStatus(reference, { signal })
            : Promise.reject(new Error('The payment reference is missing.')),
        [reference],
    )
    const resource = useAsyncResource(loadStatus)

    if (resource.status === 'loading') {
        return <LoadingState label="Loading verified payment result" variant="content" />
    }
    if (resource.status === 'error') {
        return (
            <section>
                <ErrorState
                    title="Payment result is unavailable"
                    message={resource.error?.message}
                    onRetry={resource.retry}
                />
                <div className="checkout-recovery-link"><Link to="/tutorials">Back to tutorials</Link></div>
            </section>
        )
    }

    const payment = resource.data
    const status = payment.paymentStatus
    const tutorial = payment.tutorial
    const tutorialName = tutorial.courseCode
        ? `${tutorial.courseCode} · ${tutorial.title}`
        : tutorial.title
    const amount = formatNaira(payment.amountKobo) || 'Amount unavailable'
    const reservationExpired = payment.reservationExpired

    function renderSummary(paid = false) {
        return (
            <div className="pr-summary">
                <div className="pr-summary-row">
                    <span>Tutorial</span>
                    <strong>{tutorialName}</strong>
                </div>
                <div className="pr-summary-row">
                    <span>{paid ? 'Paid' : 'Amount'}</span>
                    <span>{amount} NGN</span>
                </div>
                <div className="pr-summary-row">
                    <span>Reference</span>
                    <span>{reference}</span>
                </div>
            </div>
        )
    }

    function retryCheckout() {
        clearCheckoutAutoRedirect()
        navigate(`/payment/handoff?id=${encodeURIComponent(tutorial.id)}`)
    }

    if (isPaymentConfirmed(payment)) {
        const accessUntil = payment.paidUntil
            ? new Date(payment.paidUntil).toLocaleDateString('en-NG')
            : null
        return (
            <div className="pr-page pr-success">
                <img className="pr-handshake" src="/brand/illustrations/handshake.jpg" alt="" />
                <main className="pr-content">
                    <div className="pr-confirmed">✓ Payment confirmed</div>
                    <h1>You’re in.</h1>
                    <p className="pr-description">
                        Your enrolment is active{accessUntil ? ` until ${accessUntil}` : ''}.
                    </p>
                    {renderSummary(true)}
                </main>
                <footer className="pr-footer">
                    <button className="pr-button pr-clay" onClick={() => navigate('/week')}>See my week</button>
                    <button className="pr-link" onClick={() => navigate('/tutorials')}>Browse tutorials</button>
                </footer>
            </div>
        )
    }

    if (status === 'failed' || status === 'abandoned' || status === 'expired') {
        const abandoned = status === 'abandoned'
        const expired = status === 'expired'
        return (
            <div className="pr-page pr-failed">
                <header className="pr-header">
                    <button className="pr-back" type="button" onClick={() => navigate('/tutorials')} aria-label="Back to tutorials">‹</button>
                    <span>{tutorialName}</span>
                </header>
                <main className="pr-content">
                    <img className="pr-badge-image pr-failed-image" src="/brand/badges/payment-failed.png" alt="" />
                    <span className="pr-failed-label">
                        {expired ? 'Checkout expired' : abandoned ? 'Checkout not completed' : 'Payment failed'}
                    </span>
                    <h1>{abandoned ? 'You left checkout' : expired ? 'This checkout expired' : 'It didn’t go through'}</h1>
                    <p className="pr-description">
                        {abandoned || expired
                            ? 'No enrolment was activated. You can return to checkout when you are ready.'
                            : 'The backend did not verify a successful payment. Your enrolment is not active.'}
                    </p>
                    {renderSummary()}
                </main>
                <footer className="pr-footer">
                    <button className="pr-button" onClick={retryCheckout}>
                        Try checkout again
                    </button>
                    <button className="pr-link" onClick={() => navigate(`/payment/status?reference=${encodeURIComponent(reference)}`)}>
                        Check payment status before retrying
                    </button>
                    <button className="pr-link" onClick={() => navigate('/tutorials')}>Choose another tutorial</button>
                </footer>
            </div>
        )
    }

    if (status === 'reconciliation_required') {
        return (
            <div className="pr-page pr-pending">
                <section className="pr-pending-panel">
                    <h1>We’re checking your payment</h1>
                    <p className="pr-description">
                        We received a payment result that needs review. Access has not been activated. Please keep this reference and do not pay again.
                    </p>
                    {renderSummary()}
                    <footer className="pr-footer">
                        <button className="pr-button" onClick={() => navigate(`/payment/status?reference=${encodeURIComponent(reference)}`)}>
                            Check latest payment status
                        </button>
                        <button className="pr-link" onClick={() => navigate('/tutorials')}>Back to tutorials</button>
                    </footer>
                </section>
            </div>
        )
    }

    if (status === 'reversed') {
        return (
            <div className="pr-page pr-failed">
                <main className="pr-content">
                    <span className="pr-failed-label">Payment reversed</span>
                    <h1>Access is no longer active</h1>
                    <p className="pr-description">The backend recorded a verified reversal for this payment.</p>
                    {renderSummary()}
                </main>
                <footer className="pr-footer">
                    <button className="pr-button" onClick={() => navigate('/tutorials')}>Back to tutorials</button>
                </footer>
            </div>
        )
    }

    return (
        <div className="pr-page pr-pending">
            <div className="pr-waiting-hero">
                <img src="/brand/illustrations/waiting.jpg" alt="" />
            </div>
            <section className="pr-pending-panel">
                <h1>
                    {status === 'successful'
                        ? 'Confirming your enrolment'
                        : reservationExpired
                            ? 'We couldn’t confirm it in time'
                            : 'Waiting on your bank…'}
                </h1>
                <p className="pr-description">
                    {status === 'successful'
                        ? 'The payment is verified, but your enrolment is not active yet. We will not show access until the backend confirms it.'
                        : reservationExpired
                            ? 'The seat hold has ended, but Novac has not sent a final result. Do not pay again; recheck this reference or contact support.'
                            : 'The backend has no final verified result yet. Do not start another payment while this reference is pending.'}
                </p>
                {renderSummary()}
                <footer className="pr-footer">
                    <button className="pr-button" onClick={() => navigate(`/payment/status?reference=${encodeURIComponent(reference)}`)}>
                        Recheck payment and enrolment
                    </button>
                    <button className="pr-link" onClick={() => navigate('/tutorials')}>Back to tutorials</button>
                </footer>
            </section>
        </div>
    )
}

export default PaymentResult
