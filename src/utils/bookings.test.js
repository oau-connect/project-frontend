import assert from 'node:assert/strict'
import test from 'node:test'
import { addBooking, clearBookings, getBookings } from './bookings.js'

function createStorage() {
    const values = new Map()
    return {
        getItem(key) {
            return values.has(key) ? values.get(key) : null
        },
        setItem(key, value) {
            values.set(key, value)
        },
        removeItem(key) {
            values.delete(key)
        },
    }
}

test('bookings are isolated by backend user id and cannot use unscoped legacy data', () => {
    const storage = createStorage()
    storage.setItem('oau-connect-bookings', JSON.stringify([{ id: 'legacy' }]))
    addBooking('student-a', { id: 'class-a' }, storage)
    addBooking('student-b', { id: 'class-b' }, storage)

    assert.deepEqual(getBookings('student-a', storage).map((booking) => booking.id), ['class-a'])
    assert.deepEqual(getBookings('student-b', storage).map((booking) => booking.id), ['class-b'])
    assert.deepEqual(getBookings(null, storage), [])

    clearBookings('student-a', storage)
    assert.deepEqual(getBookings('student-a', storage), [])
    assert.deepEqual(getBookings('student-b', storage).map((booking) => booking.id), ['class-b'])
})

test('adding a booking requires an authenticated backend user id', () => {
    assert.throws(() => addBooking(null, { id: 'class-a' }), /authenticated user/)
})
