import { useNavigate, useSearchParams } from 'react-router'
import { useEffect } from 'react'
import { tutors, classes } from '../data/tutorials'
import { addBooking } from '../utils/bookings'
import { useAuth } from '../context/useAuth'
import './PaymentStatus.css'
import TutorialDetails from './TutorialDetails'

function PaymentStatus() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const { user } = useAuth()

    const id = searchParams.get('id')

    const selectedClass = classes.find(
        (item) => item.id === id
    )

    const selectedTutor = tutors.find(
        (tutor) => tutor.id === selectedClass?.tutorId
    )

    useEffect(() => {
        if (!import.meta.env.DEV || !selectedClass) return

        window.simulatePayment = (status) => {
            const allowedStatuses = [
                'success',
                'pending',
                'failed',
                'timeout',
            ]

            if (!allowedStatuses.includes(status)) return

            if (status === 'success') {
                addBooking(user?.id, {
                    id: selectedClass.id,
                    title: selectedClass.title,
                    course: selectedClass.course,
                    tutor: selectedTutor?.name || selectedClass.tutor,
                    date: selectedClass.date,
                    time: selectedClass.time,
                    venue: selectedClass.venue,
                    price: selectedClass.price,
                    status: 'Upcoming',
                    demo: true,
                })
            }

            navigate(
                `/payment/result?id=${id}&status=${status}`
            )
        }

        return () => {
            delete window.simulatePayment
        }
    }, [id, navigate, selectedClass, selectedTutor, user?.id])

    if (!selectedClass) return null

    const reference = '7Q2K-0913'

    return (
        <>
        <div className="desktop-status-background" inert>
            <TutorialDetails checkoutId={id} background />
        </div>
        <div className="checking-overlay">
        <div className="checking-page" role="dialog" aria-label="Payment status">

            <header className="checking-header">
                <h2>Payment status</h2>

                <button onClick={() => navigate('/tutorials')}>
                    Done
                </button>
            </header>

            <div className="checking-tutor">

                <img
                    src={selectedTutor?.image}
                    alt=""
                />

                <div>
                    <h3>
                        {selectedClass.course} ·{' '}
                        {selectedTutor?.name || selectedClass.tutor}
                    </h3>

                    <p>
                        {selectedClass.price} · 4 sessions in December
                    </p>
                </div>

            </div>

            <div className="checking-reference">
                <span>Reference</span>

                <button
                    onClick={() =>
                        navigator.clipboard.writeText(reference)
                    }
                    aria-label="Copy payment reference"
                >
                    <strong>{reference}</strong>

                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                    >
                        <rect
                            x="8"
                            y="8"
                            width="12"
                            height="12"
                            rx="2"
                        />

                        <path d="M16 5V4H4V16H5" />
                    </svg>
                </button>
            </div>

            <section className="checking-timeline">

                <div className="checking-step complete">

                    <div className="checking-indicator">
                        <img
                            src="/brand/icons/check.svg"
                            alt=""
                        />
                    </div>

                    <div className="checking-step-text">
                        <h3>Back from Novac</h3>
                        <p>You finished on Novac’s page</p>
                    </div>

                    <span className="checking-time">15:58</span>

                </div>

                <div className="checking-step current">

                    <div className="checking-indicator" />

                    <div className="checking-step-text">
                        <h3>Confirming with Novac</h3>
                        <p>This usually takes a few seconds</p>
                    </div>

                    <span className="checking-time">now</span>

                </div>

                <div className="checking-step waiting">

                    <div className="checking-indicator" />

                    <div className="checking-step-text">
                        <h3>Seat and pass</h3>
                        <p>Your pass appears here when it’s done</p>
                    </div>

                </div>

            </section>

            <div className="checking-notice">

                <img
                    src="/brand/icons/lock.svg"
                    alt=""
                />

                <p>
                    Don’t pay again. If Novac took the money,
                    your seat is safe.
                </p>

            </div>

            <footer className="checking-footer">
                <button className="desktop-status-close" onClick={() => navigate('/tutorials')}>
                    Close
                </button>

                <button
                    onClick={() => navigate('/tutorials')}
                >
                    Show me when it’s done
                </button>

                <p>
                    You can leave this screen. We’ll notify you.
                </p>

            </footer>

        </div>
        </div>
        </>
    )
}

export default PaymentStatus