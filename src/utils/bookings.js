const STORAGE_KEY = 'oau-connect-bookings'

export function getBookings() {
    try {
        const bookings = JSON.parse(
            localStorage.getItem(STORAGE_KEY)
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
        STORAGE_KEY,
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
    localStorage.removeItem(STORAGE_KEY)
}