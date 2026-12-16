import { sessionAdapter } from '../auth/session-adapter.js'

const paymentStatuses = new Set([
    'initiated',
    'pending',
    'verification_pending',
    'successful',
    'failed',
    'abandoned',
    'expired',
    'reversed',
    'reconciliation_required',
])

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDateOrNull(value) {
    return value === null || (typeof value === 'string' && Number.isFinite(Date.parse(value)))
}

export function createPaymentService(client = sessionAdapter) {
    async function getStatus(reference, { signal, recheck = false } = {}) {
        if (typeof reference !== 'string' || reference.length < 16 || reference.length > 50) {
            throw new TypeError('A valid payment reference is required.')
        }
        const query = recheck ? '?recheck=true' : ''
        const data = await client.requestAuthenticated(
            `/payments/${encodeURIComponent(reference)}/status${query}`,
            { signal },
        )
        if (!isRecord(data) ||
            !paymentStatuses.has(data.paymentStatus) ||
            !Number.isSafeInteger(data.amountKobo) ||
            data.amountKobo < 0 ||
            data.currency !== 'NGN' ||
            typeof data.reservationExpired !== 'boolean' ||
            !isDateOrNull(data.paidUntil) ||
            !isDateOrNull(data.reservationExpiresAt) ||
            !isRecord(data.tutorial) ||
            typeof data.tutorial.id !== 'string' ||
            typeof data.tutorial.title !== 'string') {
            throw new TypeError('The payment status response did not match the supported API structure.')
        }
        return data
    }

    return Object.freeze({ getStatus })
}

export const paymentService = createPaymentService()
