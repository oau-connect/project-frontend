export const AUTH_STATUS = Object.freeze({
    loading: 'loading',
    authenticated: 'authenticated',
    unauthenticated: 'unauthenticated',
    temporarilyUnavailable: 'temporarily-unavailable',
})

export const initialAuthState = Object.freeze({
    status: AUTH_STATUS.loading,
    user: null,
    loadingReason: 'restore',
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
            return { status: AUTH_STATUS.loading, user: null, loadingReason: 'restore' }
        case 'AUTHENTICATION_STARTED':
            return { status: AUTH_STATUS.loading, user: null, loadingReason: 'authentication' }
        case 'SESSION_AUTHENTICATED':
            return { status: AUTH_STATUS.authenticated, user: action.user, loadingReason: null }
        case 'SESSION_PROFILE_UPDATED':
            if (state.status !== AUTH_STATUS.authenticated ||
                state.user.id !== action.userId ||
                !action.profile) return state
            if (state.user.role === 'student') {
                return {
                    ...state,
                    user: {
                        ...state.user,
                        studentProfile: { ...state.user.studentProfile, ...action.profile },
                        faculty: action.profile.faculty ?? state.user.faculty,
                        department: action.profile.department ?? state.user.department,
                        level: typeof action.profile.level === 'number'
                            ? `${action.profile.level}L`
                            : state.user.level,
                        courses: action.profile.courses ?? state.user.courses,
                    },
                }
            }
            if (state.user.role === 'tutor') {
                const tutorProfile = { ...state.user.tutorProfile, ...action.profile }
                const displayName = tutorProfile.displayName || state.user.fullName
                const [firstName = '', ...lastNameParts] = displayName.trim().split(/\s+/)
                return {
                    ...state,
                    user: {
                        ...state.user,
                        tutorProfile,
                        name: displayName,
                        firstName,
                        lastName: lastNameParts.join(' '),
                        bio: tutorProfile.bio ?? state.user.bio,
                    },
                }
            }
            return state
        case 'AUTH_CANCELLED':
        case 'SESSION_UNAUTHENTICATED':
            return { status: AUTH_STATUS.unauthenticated, user: null, loadingReason: null }
        case 'SESSION_UNAVAILABLE':
            return { status: AUTH_STATUS.temporarilyUnavailable, user: null, loadingReason: null }
        case 'SESSION_INVALIDATED':
            if (state.user?.id !== action.userId) return state
            return { status: AUTH_STATUS.unauthenticated, user: null, loadingReason: null }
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
