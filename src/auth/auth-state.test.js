import assert from 'node:assert/strict'
import test from 'node:test'
import {
    AUTH_STATUS,
    authReducer,
    getAuthAccessDecision,
    initialAuthState,
} from './auth-state.js'

const student = { id: 'student-id', role: 'student' }
const tutor = { id: 'tutor-id', role: 'tutor' }

test('authentication state transitions from loading to authenticated', () => {
    const state = authReducer(initialAuthState, { type: 'SESSION_AUTHENTICATED', user: student })

    assert.deepEqual(state, { status: AUTH_STATUS.authenticated, user: student, loadingReason: null })
})

test('a missing session transitions to unauthenticated and clears the user', () => {
    const authenticated = { status: AUTH_STATUS.authenticated, user: student }
    const state = authReducer(authenticated, { type: 'SESSION_UNAUTHENTICATED' })

    assert.deepEqual(state, { status: AUTH_STATUS.unauthenticated, user: null, loadingReason: null })
})

test('profile updates are ignored after the session is unauthenticated', () => {
    const state = { status: AUTH_STATUS.unauthenticated, user: null }

    assert.equal(
        authReducer(state, { type: 'SESSION_PROFILE_UPDATED', userId: student.id, profile: { bio: 'Updated' } }),
        state,
    )
})

test('student profile updates keep the normalized user in sync', () => {
    const state = authReducer(initialAuthState, {
        type: 'SESSION_AUTHENTICATED',
        user: { ...student, role: 'student', studentProfile: {}, courses: [] },
    })

    const updated = authReducer(state, {
        type: 'SESSION_PROFILE_UPDATED',
        userId: student.id,
        profile: { level: 300, courses: ['CSC 301'] },
    })

    assert.equal(updated.user.level, '300L')
    assert.deepEqual(updated.user.courses, ['CSC 301'])
})

test('session failures from a stale user cannot invalidate a newer authenticated user', () => {
    const current = authReducer(initialAuthState, {
        type: 'SESSION_AUTHENTICATED',
        user: { id: 'new-user', role: 'student' },
    })

    assert.equal(
        authReducer(current, { type: 'SESSION_INVALIDATED', userId: 'old-user' }),
        current,
    )
})

test('cancelling an authentication operation leaves loading in a settled state', () => {
    const state = authReducer(
        { status: AUTH_STATUS.loading, user: null },
        { type: 'AUTH_CANCELLED' },
    )

    assert.deepEqual(state, { status: AUTH_STATUS.unauthenticated, user: null, loadingReason: null })
})

test('a failed restoration can be retried from temporarily unavailable', () => {
    const unavailable = authReducer(initialAuthState, { type: 'SESSION_UNAVAILABLE' })
    const retrying = authReducer(unavailable, { type: 'RESTORE_STARTED' })

    assert.deepEqual(unavailable, { status: AUTH_STATUS.temporarilyUnavailable, user: null, loadingReason: null })
    assert.deepEqual(retrying, { status: AUTH_STATUS.loading, user: null, loadingReason: 'restore' })
})

test('authentication requests are distinguishable from session restoration', () => {
    const authenticating = authReducer(initialAuthState, { type: 'AUTHENTICATION_STARTED' })

    assert.deepEqual(authenticating, {
        status: AUTH_STATUS.loading,
        user: null,
        loadingReason: 'authentication',
    })
})

test('unknown state transitions fail explicitly', () => {
    assert.throws(() => authReducer(initialAuthState, { type: 'UNKNOWN' }), /Unknown authentication action/)
})

test('route access waits for session restoration and reports temporary unavailability', () => {
    assert.equal(getAuthAccessDecision(initialAuthState), 'loading')
    assert.equal(
        getAuthAccessDecision({ status: AUTH_STATUS.temporarilyUnavailable, user: null }),
        'temporarily-unavailable',
    )
})

test('unauthenticated users are redirected and authenticated users can access unrestricted routes', () => {
    assert.equal(
        getAuthAccessDecision({ status: AUTH_STATUS.unauthenticated, user: null }),
        'unauthenticated',
    )
    assert.equal(
        getAuthAccessDecision({ status: AUTH_STATUS.authenticated, user: student }),
        'allowed',
    )
})

test('role restrictions allow matching roles and deny other authenticated roles', () => {
    assert.equal(
        getAuthAccessDecision({ status: AUTH_STATUS.authenticated, user: student }, ['student']),
        'allowed',
    )
    assert.equal(
        getAuthAccessDecision({ status: AUTH_STATUS.authenticated, user: tutor }, ['student']),
        'forbidden',
    )
})

test('an invalid or missing authenticated user fails closed', () => {
    assert.equal(
        getAuthAccessDecision({ status: AUTH_STATUS.authenticated, user: null }),
        'unauthenticated',
    )
    assert.equal(
        getAuthAccessDecision({ status: AUTH_STATUS.authenticated, user: { id: 'unknown', role: 'guest' } }),
        'unauthenticated',
    )
})
