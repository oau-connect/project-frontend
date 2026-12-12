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
    return (id === 'data-structures' ? people : []).filter(person => !changes[person.id]?.removed).map(person => ({ ...person, ...changes[person.id] }))
}
