import assert from 'node:assert/strict'
import test from 'node:test'
import { getPostAuthDestination, getRootRouteDecision, getRoleHomePath } from './route-policy.js'

test('root routing waits for restoration and directs each known state safely', () => {
    assert.equal(getRootRouteDecision({ status: 'loading', user: null }, false), 'loading')
    assert.equal(getRootRouteDecision({ status: 'temporarily-unavailable', user: null }, false), 'temporarily-unavailable')
    assert.equal(getRootRouteDecision({ status: 'unauthenticated', user: null }, false), 'intro')
    assert.equal(getRootRouteDecision({ status: 'unauthenticated', user: null }, true), 'welcome')
    assert.equal(getRootRouteDecision({ status: 'authenticated', user: { role: 'student' } }, true), 'student')
    assert.equal(getRootRouteDecision({ status: 'authenticated', user: { role: 'tutor' } }, true), 'tutor')
    assert.equal(getRootRouteDecision({ status: 'authenticated', user: { role: 'admin' } }, true), 'unsupported-role')
})

test('post-login routing preserves role-compatible protected destinations', () => {
    assert.deepEqual(
        getPostAuthDestination('student', { pathname: '/payment/status', search: '?reference=payment-reference-123456&status=failed' }),
        { pathname: '/payment/status', search: '?reference=payment-reference-123456&status=failed', hash: '' },
    )
    assert.deepEqual(
        getPostAuthDestination('student', { pathname: '/tutorials/details', search: '?id=one', hash: '#schedule' }),
        { pathname: '/tutorials/details', search: '?id=one', hash: '#schedule' },
    )
    assert.deepEqual(
        getPostAuthDestination('tutor', { pathname: '/tutor/participants', search: '?id=class' }),
        { pathname: '/tutor/participants', search: '?id=class', hash: '' },
    )
    assert.deepEqual(
        getPostAuthDestination('tutor', { pathname: '/notifications-setup' }),
        { pathname: '/notifications-setup', search: '', hash: '' },
    )
})

test('return destinations reject external, auth-entry and cross-role paths', () => {
    assert.equal(getPostAuthDestination('student', { pathname: '//attacker.example' }), '/')
    assert.equal(getPostAuthDestination('student', { pathname: '/tutor/dashboard' }), '/')
    assert.equal(getPostAuthDestination('student', { pathname: '/tutor' }), '/')
    assert.equal(getPostAuthDestination('student', { pathname: '/login' }), '/')
})

test('tutors can return to shared tutorial routes they are authorized to use', () => {
    assert.deepEqual(
        getPostAuthDestination('tutor', { pathname: '/tutorials' }),
        { pathname: '/tutorials', search: '', hash: '' },
    )
})

test('authenticated home paths follow the server role', () => {
    assert.equal(getRoleHomePath('student'), '/')
    assert.equal(getRoleHomePath('tutor'), '/tutor/dashboard')
})
