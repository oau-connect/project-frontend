import { formatNaira } from '../utils/tutorialCalendar.js'
import './DesktopCheckout.css'

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function DesktopCheckout({ tutorial, disabled, buttonLabel, joining, onJoin }) {
    const firstSlot = tutorial.scheduleSlots[0]
    const details = [
        {
            icon: 'calendar',
            label: 'Weekly schedule',
            value: firstSlot ? weekdays[firstSlot.dayOfWeek] : 'Not listed',
        },
        {
            icon: 'clock',
            label: 'Class times',
            value: firstSlot ? `${firstSlot.startTime}–${firstSlot.endTime}` : 'Not listed',
        },
        {
            icon: 'location',
            label: 'Location',
            value: firstSlot?.location || 'Not listed',
        },
        {
            icon: 'seat',
            label: 'Availability',
            value: tutorial.remainingSeats === null
                ? 'No seat limit'
                : `${tutorial.remainingSeats} seats left`,
        },
    ]

    return (
        <aside className="desktop-checkout-card">
            <span>Tutorial price</span>
            <h2>{tutorial.priceKobo === 0 ? 'Free' : formatNaira(tutorial.priceKobo) || 'Price unavailable'}</h2>
            <p>{tutorial.billingPeriodDays} day access period</p>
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
            <button className="motion-button" disabled={disabled || joining} onClick={onJoin}>
                {joining ? 'Starting checkout…' : buttonLabel}
            </button>
            <div className="desktop-checkout-security">
                <img src="/brand/icons/lock.svg" alt="" />
                <p>
                    {tutorial.priceKobo === 0
                        ? 'Free enrolment is confirmed by the backend when a seat is available.'
                        : 'Enrolment becomes active only after the backend verifies payment.'}
                </p>
            </div>
        </aside>
    )
}

export default DesktopCheckout
