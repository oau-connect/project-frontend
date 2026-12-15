import { useNavigate, useSearchParams } from 'react-router'
import IconButton from '../components/IconButton'
import { tutors, classes } from '../data/tutorials'
import './Payment.css'
import TutorialDetails from './TutorialDetails'

function Payment() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()

    const id = searchParams.get('id')

    const selectedClass = classes.find(
        (item) => item.id === id
    )

    const selectedTutor = tutors.find(
        (tutor) => tutor.id === selectedClass?.tutorId
    )

    if (!selectedClass) return null

    const tutorName =
        selectedTutor?.name || selectedClass.tutor

    const details = [
        {
            icon: 'calendar',
            label: 'Schedule',
            value: 'Saturdays · 16:00 to 18:00',
        },
        {
            icon: 'location',
            label: 'Room',
            value: selectedClass.venue,
        },
        {
            icon: 'seat',
            label: 'Seats left',
            value: '4 of 16',
        },
        {
            icon: 'cash',
            label: 'Novac fee',
            value: 'Shown on Novac before you pay',
        },
    ]

    return (
        <>
        <div className="desktop-payment-view">
            <TutorialDetails checkoutId={id} />
        </div>
        <div className="checkout-page">

            <header className="checkout-header">
                <IconButton
                    className="checkout-back"
                    onClick={() => navigate(-1)}
                    label="Go back"
                >
                    <img
                        src="/brand/icons/chevron-left.svg"
                        alt=""
                    />
                </IconButton>

                <h2>Confirm payment</h2>
            </header>

            <div className="checkout-tutor">
                <img
                    src={selectedTutor?.image}
                    alt={tutorName}
                />

                <div>
                    <h3>{selectedClass.title}</h3>
                    <p>{tutorName} · {selectedClass.course}</p>
                </div>
            </div>

            <section className="checkout-price">
                <span>You pay</span>
                <h1>{selectedClass.price}</h1>
                <p>For 4 sessions in December</p>
            </section>

            <section className="checkout-details">

                {details.map((detail) => (
                    <div
                        className="checkout-detail-row"
                        key={detail.label}
                    >
                        <div className="checkout-icon">
                            <img
                                src={`/brand/icons/${detail.icon}.svg`}
                                alt=""
                            />
                        </div>

                        <div>
                            <span>{detail.label}</span>
                            <strong>{detail.value}</strong>
                        </div>
                    </div>
                ))}

            </section>

            <div className="checkout-security">
                <img
                    src="/brand/icons/lock.svg"
                    alt=""
                />

                <p>
                    You’ll pay on Novac’s secure page. Your
                    seat is confirmed only when Novac says
                    the payment went through.
                </p>
            </div>

            <footer className="checkout-footer">
                <button
                    className="checkout-primary"
                    onClick={() =>
                        navigate(`/payment/handoff?id=${id}`)
                    }
                >
                    Continue to Novac
                    <span>→</span>
                </button>

                <p>You’ll come back here after paying</p>
            </footer>

        </div>
        </>
    )
}

export default Payment