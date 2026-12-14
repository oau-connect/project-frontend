const STORAGE_PREFIX = 'oau-connect:user'

function getStorage(storage) {
    if (storage) return storage
    try {
        return globalThis.localStorage
    } catch {
        return null
    }
}

export function getUserStorageKey(key, userId) {
    if (typeof userId !== 'string' || !userId.trim()) return null
    if (typeof key !== 'string' || !key.trim()) {
        throw new TypeError('A storage key is required.')
    }
    return `${STORAGE_PREFIX}:${encodeURIComponent(userId)}:${key}`
}

export function readUserStorage(key, userId, fallback, storage) {
    const scopedKey = getUserStorageKey(key, userId)
    const target = getStorage(storage)
    if (!scopedKey || !target) return fallback

    try {
        const value = target.getItem(scopedKey)
        return value === null ? fallback : JSON.parse(value)
    } catch {
        return fallback
    }
}

export function writeUserStorage(key, userId, value, storage) {
    const scopedKey = getUserStorageKey(key, userId)
    if (!scopedKey) throw new Error('An authenticated user is required to save this data.')
    const target = getStorage(storage)
    if (!target) throw new Error('Browser storage is unavailable.')

    target.setItem(scopedKey, JSON.stringify(value))
}

export function removeUserStorage(key, userId, storage) {
    const scopedKey = getUserStorageKey(key, userId)
    if (!scopedKey) throw new Error('An authenticated user is required to remove this data.')
    const target = getStorage(storage)
    if (!target) throw new Error('Browser storage is unavailable.')

    target.removeItem(scopedKey)
}
