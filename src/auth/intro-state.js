export const INTRO_COMPLETED_KEY = 'oau-connect-intro-completed'

function browserStorage() {
    try {
        return globalThis.localStorage
    } catch {
        return null
    }
}

export function hasCompletedIntro(storage = browserStorage()) {
    try {
        return storage?.getItem(INTRO_COMPLETED_KEY) === '1'
    } catch {
        return false
    }
}

export function markIntroCompleted(storage = browserStorage()) {
    try {
        storage?.setItem(INTRO_COMPLETED_KEY, '1')
        return Boolean(storage)
    } catch {
        return false
    }
}
