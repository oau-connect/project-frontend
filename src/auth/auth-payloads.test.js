import assert from 'node:assert/strict'
import test from 'node:test'
import {
    createLoginPayload,
    createSignupPayload,
    getAuthErrorMessage,
} from './auth-payloads.js'

test('student signup sends matriculation number using the backend field name', () => {
    assert.deepEqual(createSignupPayload({
        firstName: '  Ada ',
        lastName: ' Okafor ',
        email: ' ada@example.com ',
        phone: '',
        password: 'secure-password',
        matriculationNumber: ' CSC/2024/118 ',
        role: 'student',
    }), {
        email: 'ada@example.com',
        password: 'secure-password',
        full_name: 'Ada Okafor',
        role: 'student',
        matriculation_number: 'CSC/2024/118',
    })
})

test('tutor signup omits optional phone and matriculation fields when blank', () => {
    assert.deepEqual(createSignupPayload({
        firstName: 'Sam',
        lastName: 'Tutor',
        email: 'tutor@example.com',
        phone: '',
        password: 'secure-password',
        matriculationNumber: '',
        role: 'tutor',
    }), {
        email: 'tutor@example.com',
        password: 'secure-password',
        full_name: 'Sam Tutor',
        role: 'tutor',
    })
})

test('identifier login uses the backend contract and trims the identifier', () => {
    assert.deepEqual(createLoginPayload('  CSC/2024/118 ', 'secure-password'), {
        identifier: 'CSC/2024/118',
        password: 'secure-password',
    })
})

test('authentication errors distinguish rate limiting, credentials and network failures', () => {
    assert.match(getAuthErrorMessage({ status: 429 }), /Too many attempts/)
    assert.match(getAuthErrorMessage({ status: 401 }), /incorrect/)
    assert.match(getAuthErrorMessage({ kind: 'network' }), /connection/)
})
