import { readUserStorage, writeUserStorage } from '../../utils/scopedStorage.js'

export function readLocal(key, fallback, userId) {
    return readUserStorage(`tutor:${key}`, userId, fallback)
}

export function writeLocal(key, value, userId) {
    writeUserStorage(`tutor:${key}`, userId, value)
}

export function getRoster(id, tutorId) {
    const changes = readLocal('oc-roster-changes', {}, tutorId)[id] || {}
    const roster = readLocal(`oc-roster:${id}`, [], tutorId)
    if (!Array.isArray(roster)) return []

    return roster
        .filter((person) => !changes[person.id]?.removed)
        .map((person) => ({ ...person, ...changes[person.id] }))
}
