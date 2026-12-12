import { useNavigate } from 'react-router'
import './DesktopCheckout.css'

function DesktopCheckout({ selectedClass, joined, background }) {
    const navigate = useNavigate()

    if (!selectedClass) return null

    const isDataStructures = selectedClass.id === 'data-structures'
    const details = [
        { icon: 'calendar', label: 'Schedule', value: isDataStructures ? 'Saturdays · 16:00 to 18:00' : `${selectedClass.date} Dec · ${selectedClass.time}` },
        { icon: 'location', label: 'Room', value: selectedClass.venue },
        { icon: 'seat', label: 'Seats left', value: isDataStructures ? '4 of 16' : selectedClass.seats },
        { icon: 'cash', label: 'Novac fee', value: 'Shown on Novac before you pay' },
    ]

    return (
        <aside className="desktop-checkout-card">
            <span>You pay</span>
            <h2>{selectedClass.price}</h2>
            <p>{isDataStructures ? 'For 4 sessions in December' : selectedClass.duration}</p>
            <div className="desktop-checkout-rows">
                {details.map((detail) => (
                    <div key={detail.label} className="desktop-checkout-row">
                        <img src={`/brand/icons/${detail.icon}.svg`} alt="" />
                        <div>
                            <small>{detail.label}</small>
                            <strong>{detail.value}</strong>
                        </div>
                    </div>
                ))}
            </div>
            <button
                disabled={joined || background}
                onClick={() => navigate(`/payment/handoff?id=${selectedClass.id}`)}
            >
                {joined ? 'Joined ✓' : 'Continue to Novac →'}
            </button>
            <div className="desktop-checkout-security">
                <img src="/brand/icons/lock.svg" alt="" />
                <p>You’ll pay on Novac’s secure page. Your seat is confirmed only when Novac says the payment went through.</p>
            </div>
        </aside>
    )
}

export default DesktopCheckout
