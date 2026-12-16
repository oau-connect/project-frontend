import assert from 'node:assert/strict'
import test from 'node:test'
import {
    claimCheckoutAutoRedirect,
    clearCheckoutAutoRedirect,
    getPaymentReference,
    isPaymentConfirmed,
    pollPaymentStatus,
} from './paymentFlow.js'

test('payment return uses only the reference and ignores a forged status query', () => {
    const params = new URLSearchParams('reference=valid-payment-reference-123&status=successful')
    assert.equal(getPaymentReference(params), 'valid-payment-reference-123')
    assert.equal(params.get('status'), 'successful')
})

test('payment references outside the backend contract are rejected', () => {
    assert.equal(getPaymentReference(new URLSearchParams('reference=short')), null)
    assert.equal(getPaymentReference(new URLSearchParams(`reference=${'a'.repeat(51)}`)), null)
})

test('a successful payment is confirmed only when its enrolment is active', () => {
    assert.equal(isPaymentConfirmed({ paymentStatus: 'successful', enrolmentStatus: 'active' }), true)
    assert.equal(isPaymentConfirmed({ paymentStatus: 'successful', enrolmentStatus: 'pending' }), false)
    assert.equal(isPaymentConfirmed({ paymentStatus: 'failed', enrolmentStatus: 'active' }), false)
})

test('checkout auto-redirection runs once per tab and can be reset for a new attempt', () => {
    const values = new Map()
    const storage = {
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => values.set(key, value),
        removeItem: (key) => values.delete(key),
    }

    assert.equal(claimCheckoutAutoRedirect(storage), true)
    assert.equal(claimCheckoutAutoRedirect(storage), false)
    clearCheckoutAutoRedirect(storage)
    assert.equal(claimCheckoutAutoRedirect(storage), true)
})

test('bounded polling stops on a terminal payment and requests an initial verification', async () => {
    const requests = []
    const states = []
    const result = await pollPaymentStatus({
        reference: 'valid-payment-reference-123',
        getStatus: async (reference, options) => {
            requests.push({ reference, recheck: options.recheck })
            return { paymentStatus: 'successful', enrolmentStatus: 'active' }
        },
        onStatus: (payment) => states.push(payment),
        onError: assert.fail,
        delays: [100],
        wait: async () => {},
    })

    assert.equal(result, 'terminal')
    assert.deepEqual(requests, [{ reference: 'valid-payment-reference-123', recheck: true }])
    assert.equal(states.length, 1)
})

test('pending and network failures retry only through the bounded schedule', async () => {
    let requests = 0
    let failures = 0
    const result = await pollPaymentStatus({
        reference: 'valid-payment-reference-123',
        getStatus: async () => {
            requests += 1
            if (requests === 1) throw new Error('network unavailable')
            return { paymentStatus: 'verification_pending', enrolmentStatus: 'pending' }
        },
        onStatus: () => {},
        onError: () => { failures += 1 },
        delays: [10, 20],
        wait: async () => {},
    })

    assert.equal(result, 'exhausted')
    assert.equal(requests, 3)
    assert.equal(failures, 1)
})

test('polling cancellation prevents another status request', async () => {
    const controller = new AbortController()
    let requests = 0
    const result = await pollPaymentStatus({
        reference: 'valid-payment-reference-123',
        getStatus: async () => {
            requests += 1
            return { paymentStatus: 'pending', enrolmentStatus: 'pending' }
        },
        onStatus: () => {},
        onError: assert.fail,
        signal: controller.signal,
        delays: [10],
        wait: async () => controller.abort(),
    })

    assert.equal(result, 'aborted')
    assert.equal(requests, 1)
})
