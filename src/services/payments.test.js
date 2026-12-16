import assert from 'node:assert/strict'
import test from 'node:test'
import { createPaymentService } from './payments.js'

const payment = {
    paymentStatus: 'pending',
    enrolmentStatus: 'pending',
    paidUntil: null,
    amountKobo: 250000,
    currency: 'NGN',
    reservationExpiresAt: '2026-12-15T12:00:00.000Z',
    reservationExpired: false,
    tutorial: { id: 'tutorial-id', title: 'PHY 101', courseCode: 'PHY101' },
}

test('payment status uses the authenticated owner-scoped endpoint', async () => {
    const calls = []
    const service = createPaymentService({
        requestAuthenticated: async (path, options) => {
            calls.push({ path, options })
            return payment
        },
    })

    assert.deepEqual(await service.getStatus('payment-reference-123456'), payment)
    assert.equal(calls[0].path, '/payments/payment-reference-123456/status')
})

test('manual payment rechecks use the same authenticated status endpoint', async () => {
    const calls = []
    const service = createPaymentService({
        requestAuthenticated: async (path, options) => {
            calls.push({ path, options })
            return payment
        },
    })

    await service.getStatus('payment-reference-123456', { recheck: true })

    assert.equal(calls[0].path, '/payments/payment-reference-123456/status?recheck=true')
    assert.equal(calls[0].options.signal, undefined)
})

test('payment status rejects invalid references and malformed amounts or currencies', async () => {
    const service = createPaymentService({
        requestAuthenticated: async () => payment,
    })
    await assert.rejects(service.getStatus('short'), /valid payment reference/)

    const malformed = createPaymentService({
        requestAuthenticated: async () => ({ ...payment, amountKobo: '250000' }),
    })
    await assert.rejects(
        malformed.getStatus('payment-reference-123456'),
        /supported API structure/,
    )
})

test('payment status accepts explicit reconciliation-required outcomes', async () => {
    const service = createPaymentService({
        requestAuthenticated: async () => ({ ...payment, paymentStatus: 'reconciliation_required' }),
    })
    assert.equal(
        (await service.getStatus('payment-reference-123456')).paymentStatus,
        'reconciliation_required',
    )
})
