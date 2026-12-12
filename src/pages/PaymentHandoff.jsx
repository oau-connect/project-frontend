import { useNavigate, useSearchParams } from 'react-router'
import { useEffect } from 'react'
import { classes, tutors } from '../data/tutorials'
import './PaymentHandoff.css'

function PaymentHandoff() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()

    const id = searchParams.get('id')

    const selectedClass = classes.find(
        (item) => item.id === id
    )

    const selectedTutor = tutors.find(
        (tutor) => tutor.id === selectedClass?.tutorId
    )

    useEffect(() => {
        if (!selectedClass || !import.meta.env.DEV) return

        const timer = setTimeout(() => {
            navigate(`/payment/status?id=${id}`, {
                replace: true,
            })
        }, 2500)

        return () => clearTimeout(timer)
    }, [id, navigate, selectedClass])

    if (!selectedClass) return null

    const tutorName =
        selectedTutor?.name || selectedClass.tutor

    const shortTutorName =
        tutorName === 'Dayo Bello' ? 'Dayo B.' : tutorName

    return (
        <div className="handoff-page">

            <main className="handoff-main">

                <div className="handoff-loader">

                    <div className="handoff-spinner" />

                    <svg
                        viewBox="0 0 64 36"
                        className="handoff-mark"
                        aria-hidden="true"
                    >
                        <rect
                            width="64"
                            height="36"
                            rx="18"
                            fill="#2a2e9e"
                        />

                        <path
                            d="M32 0 V6 C42 6 42 16 32 16 C22 16 22 27 32 27 V36"
                            fill="none"
                            stroke="white"
                            strokeWidth="4"
                        />
                    </svg>

                </div>

                <h1>Taking you to Novac</h1>

                <p>
                    You’ll pay on Novac’s secure page,
                    then come straight back here.
                </p>

            </main>

            <footer className="handoff-footer">

                <div className="handoff-summary">

                    <div>
                        <span>Tutorial</span>
                        <strong>
                            {selectedClass.course} · {shortTutorName}
                        </strong>
                    </div>

                    <div>
                        <span>Amount</span>
                        <strong>{selectedClass.price}.00</strong>
                    </div>

                </div>

                <button
                    onClick={() => {
                        if (import.meta.env.DEV) {
                            navigate(`/payment/status?id=${id}`)
                        }
                    }}
                >
                    Not moving? Tap to open Novac
                </button>

            </footer>

        </div>
    )
}

export default PaymentHandoff