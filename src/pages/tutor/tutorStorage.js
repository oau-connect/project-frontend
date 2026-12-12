import { getCurrentAccount } from '../../utils/account'
import { getBookings } from '../../utils/bookings'
import { people } from './participantData'

export function readLocal(key, fallback) {
    try {
        return JSON.parse(localStorage.getItem(key)) ?? fallback
    } catch {
        return fallback
    }
}

export function getRoster(id) {
    const changes = readLocal('oc-roster-changes', {})[id] || {}
    const roster = id === 'data-structures' ? [...people] : []

    const student = getCurrentAccount('student')
    const hasBooked = getBookings().some((booking) => booking.id === id)
    const alreadyListed = people.some((person) => person.matric === student?.matric)

    if (student?.matric && hasBooked && !alreadyListed) {
        const name = `${student.firstName} ${student.lastName}`
        const course = `${student.level} ${student.department}`
        roster.unshift({ id: student.email, name, matric: student.matric, course, payment: 'Paid', paid: true })
    }

    return roster.filter(person => !changes[person.id]?.removed).map(person => ({ ...person, ...changes[person.id] }))
}
