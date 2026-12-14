import { readUserStorage, removeUserStorage, writeUserStorage } from './scopedStorage.js'

export function getBookings(userId, storage) {
    const bookings = readUserStorage('bookings', userId, [], storage)
    return Array.isArray(bookings) ? bookings : []
}

export function addBooking(userId, booking, storage) {
    if (!userId) throw new Error('An authenticated user is required to add a booking.')
    const existingBookings = getBookings(userId, storage)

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

    writeUserStorage('bookings', userId, updatedBookings, storage)

    return true
}

export function getBooking(id, userId, storage) {
    return getBookings(userId, storage).find(
        (booking) => booking.id === id
    )
}

export function clearBookings(userId, storage) {
    removeUserStorage('bookings', userId, storage)
}