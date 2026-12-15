import { readUserStorage, writeUserStorage } from '../../utils/scopedStorage.js'

export function readLocal(key, fallback, userId) {
    return readUserStorage(`tutor:${key}`, userId, fallback)
}

export function writeLocal(key, value, userId) {
    writeUserStorage(`tutor:${key}`, userId, value)
}
