import { useNavigate, useSearchParams } from 'react-router'
import IconButton from '../components/IconButton'
import { classes, tutors } from '../data/tutorials'
import { getBooking } from '../utils/bookings'
import { useAuth } from '../context/useAuth'
import './PaymentResult.css'

function PaymentResult() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const { user } = useAuth()

    const id = searchParams.get('id')
    const status = searchParams.get('status')

    const selectedClass = classes.find(
        (item) => item.id === id
    )

    const selectedTutor = tutors.find(
        (tutor) => tutor.id === selectedClass?.tutorId
    )

    const booking = getBooking(id, user?.id)

    if (!selectedClass) {
        return null
    }

    const tutorName =
        selectedTutor?.name || selectedClass.tutor

    const tutorialName =
        `${selectedClass.course} · ${tutorName}`

    const shortTutorName =
        tutorName === 'Dayo Bello' ? 'Dayo B.' : tutorName

    const shortTutorialName =
        `${selectedClass.course} · ${shortTutorName}`

    const price = selectedClass.price

    const formattedPrice =
        String(price).includes('.') ? price : `${price}.00`

    const reference = '7Q2K-0913'

    function renderSummary(successful = false) {
        return (
            <div className="pr-summary">
                <div className="pr-summary-row">
                    <span>Tutorial</span>
                    <strong>
                        {successful
                            ? tutorialName
                            : shortTutorialName}
                    </strong>
                </div>

                <div className="pr-summary-row">
                    <span>{successful ? 'Paid' : 'Amount'}</span>
                    <span>{formattedPrice}</span>
                </div>

                <div className="pr-summary-row">
                    <span>Reference</span>
                    <span>{reference}</span>
                </div>
            </div>
        )
    }

    // S08 — You're in
    if (status === 'success' && booking) {
        return (
            <div className="pr-page pr-success">

                <img
                    className="pr-handshake"
                    src="/brand/illustrations/handshake.jpg"
                    alt=""
                />

                <main className="pr-content">

                    <div className="pr-confirmed">
                        ✓ Payment confirmed
                    </div>

                    <h1>You’re in.</h1>

                    <p className="pr-description">
                        See you Saturday at 4:00 PM in ETF 2.
                    </p>

                    {renderSummary(true)}

                </main>

                <footer className="pr-footer">
                    <button
                        className="pr-button pr-clay"
                        onClick={() => navigate('/pass')}
                    >
                        Show my pass
                    </button>

                    <button
                        className="pr-link"
                        onClick={() => navigate('/week')}
                    >
                        See my week
                    </button>
                </footer>

            </div>
        )
    }

    // S09 — Payment failed
    if (status === 'failed') {
        return (
            <div className="pr-page pr-failed">

                <header className="pr-header">
                    <IconButton
                        className="pr-back"
                        label="Go back"
                        onClick={() => navigate(-1)}
                    >
                        ‹
                    </IconButton>

                    <span>
                        {selectedClass.course} · {price}
                    </span>
                </header>

                <main className="pr-content">

                    <img
                        className="pr-badge-image pr-failed-image"
                        src="/brand/badges/payment-failed.png"
                        alt=""
                    />

                    <span className="pr-failed-label">
                        Payment failed
                    </span>

                    <h1>It didn’t go through</h1>

                    <p className="pr-description">
                        Novac says this payment failed, so your seat
                        isn’t booked yet. You can try again now.
                    </p>

                    {renderSummary()}

                </main>

                <footer className="pr-footer">
                    <button
                        className="pr-button"
                        onClick={() => navigate(`/payment?id=${id}`)}
                    >
                        Try again
                    </button>

                    <button
                        className="pr-link"
                        onClick={() => navigate('/tutorials')}
                    >
                        Choose another tutorial
                    </button>

                    <p className="pr-footer-note">
                        Keep the reference if you contact support.
                    </p>
                </footer>

            </div>
        )
    }

    // S10 — Payment pending
    if (status === 'pending') {
        return (
            <div className="pr-page pr-pending">

                <div className="pr-waiting-hero">
                    <img
                        src="/brand/illustrations/waiting.jpg"
                        alt=""
                    />

                    <IconButton
                        className="pr-close"
                        label="Close"
                        onClick={() => navigate('/')}
                    >
                        ×
                    </IconButton>
                </div>

                <section className="pr-pending-panel">

                    <h1>Waiting on your bank…</h1>

                    <div className="pr-progress">
                        <span />
                        <span />
                        <span />
                    </div>

                    <p className="pr-description">
                        Novac has your payment. Your bank is
                        confirming it, then your seat and pass
                        are ready.
                    </p>

                    <div className="pr-pending-details">
                        <div className="pr-summary-row">
                            <span>{tutorialName}</span>
                            <strong>{price}</strong>
                        </div>

                        <div className="pr-summary-row">
                            <span>Reference</span>
                            <strong>{reference}</strong>
                        </div>
                    </div>

                    <p className="pr-pending-note">
                        <strong>Don’t pay again.</strong>
                        {' '}We’ll notify you when it clears.
                    </p>

                    <footer className="pr-footer">
                        <button
                            className="pr-button"
                            onClick={() => navigate('/')}
                        >
                            Back to Home
                        </button>
                    </footer>

                </section>

            </div>
        )
    }

    // S11 — Timed out
    if (status === 'timeout') {
        return (
            <div className="pr-page pr-timeout">

                <header className="pr-header">
                    <IconButton
                        className="pr-back"
                        label="Go back"
                        onClick={() => navigate(-1)}
                    >
                        ‹
                    </IconButton>
                </header>

                <main className="pr-content">

                    <img
                        className="pr-badge-image pr-timeout-image"
                        src="/brand/badges/timed-out.jpg"
                        alt=""
                    />

                    <h1>
                        We couldn’t confirm it in time
                    </h1>

                    <p className="pr-description">
                        Novac hasn’t sent us a final answer.
                        Don’t pay again. If the payment went through,
                        your pass will appear and we’ll tell you.
                    </p>

                    {renderSummary()}

                </main>

                <footer className="pr-footer">

                    <button
                        className="pr-button"
                        onClick={() => {
                            console.info('Payment reference:', reference)
                        }}
                    >
                        Contact support
                    </button>

                    <button
                        className="pr-link"
                        onClick={() => navigate('/')}
                    >
                        Back to Home
                    </button>
                </footer>

            </div>
        )
    }

    return null
}

export default PaymentResult