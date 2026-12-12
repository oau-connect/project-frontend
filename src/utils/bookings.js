import { getCurrentAccount } from './account'
const STORAGE_KEY = 'oau-connect-bookings'

// Each student account has its own bookings
function storageKey() {
    const account = getCurrentAccount('student')
    return account ? `${STORAGE_KEY}:${account.email}` : STORAGE_KEY
}

export function getBookings() {
    try {
        const bookings = JSON.parse(
            localStorage.getItem(storageKey())
        )

        return Array.isArray(bookings) ? bookings : []
    } catch {
        return []
    }
}

export function addBooking(booking) {
    const existingBookings = getBookings()

    const alreadyBooked = existingBookings.some(
        (item) => item.id === booking.id
    )

    if (alreadyBooked) {
        return false
    }

    const updatedBookings = [
        ...existingBookings,
        {
            ...booking,
            bookingId: `OC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
            bookedAt: new Date().toISOString(),
        },
    ]

    localStorage.setItem(
        storageKey(),
        JSON.stringify(updatedBookings)
    )

    return true
}

export function getBooking(id) {
    return getBookings().find(
        (booking) => booking.id === id
    )
}

export function clearBookings() {
    localStorage.removeItem(storageKey())
}