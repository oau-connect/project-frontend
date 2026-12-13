export const AUTH_STATUS = Object.freeze({
    loading: 'loading',
    authenticated: 'authenticated',
    unauthenticated: 'unauthenticated',
    temporarilyUnavailable: 'temporarily-unavailable',
})

export const initialAuthState = Object.freeze({
    status: AUTH_STATUS.loading,
    user: null,
})

const validRoles = new Set(['student', 'tutor', 'admin'])

export function isAuthUser(user) {
    return Boolean(
        user &&
        typeof user.id === 'string' &&
        user.id.length > 0 &&
        validRoles.has(user.role),
    )
}

export function authReducer(state, action) {
    switch (action.type) {
        case 'RESTORE_STARTED':
            return { status: AUTH_STATUS.loading, user: null }
        case 'SESSION_AUTHENTICATED':
            return { status: AUTH_STATUS.authenticated, user: action.user }
        case 'AUTH_CANCELLED':
        case 'SESSION_UNAUTHENTICATED':
            return { status: AUTH_STATUS.unauthenticated, user: null }
        case 'SESSION_UNAVAILABLE':
            return { status: AUTH_STATUS.temporarilyUnavailable, user: null }
        default:
            throw new Error(`Unknown authentication action: ${action.type}`)
    }
}

export function getAuthAccessDecision({ status, user }, allowedRoles) {
    if (status === AUTH_STATUS.loading) return 'loading'
    if (status === AUTH_STATUS.temporarilyUnavailable) return 'temporarily-unavailable'
    if (status !== AUTH_STATUS.authenticated || !isAuthUser(user)) return 'unauthenticated'
    if (allowedRoles == null) return 'allowed'
    return allowedRoles.includes(user.role) ? 'allowed' : 'forbidden'
}
