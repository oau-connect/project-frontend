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

    assert.deepEqual(state, { status: AUTH_STATUS.authenticated, user: student })
})

test('a missing session transitions to unauthenticated and clears the user', () => {
    const authenticated = { status: AUTH_STATUS.authenticated, user: student }
    const state = authReducer(authenticated, { type: 'SESSION_UNAUTHENTICATED' })

    assert.deepEqual(state, { status: AUTH_STATUS.unauthenticated, user: null })
})

test('cancelling an authentication operation leaves loading in a settled state', () => {
    const state = authReducer(
        { status: AUTH_STATUS.loading, user: null },
        { type: 'AUTH_CANCELLED' },
    )

    assert.deepEqual(state, { status: AUTH_STATUS.unauthenticated, user: null })
})

test('a failed restoration can be retried from temporarily unavailable', () => {
    const unavailable = authReducer(initialAuthState, { type: 'SESSION_UNAVAILABLE' })
    const retrying = authReducer(unavailable, { type: 'RESTORE_STARTED' })

    assert.deepEqual(unavailable, { status: AUTH_STATUS.temporarilyUnavailable, user: null })
    assert.deepEqual(retrying, { status: AUTH_STATUS.loading, user: null })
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
