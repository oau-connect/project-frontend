export const PAYMENT_POLL_DELAYS = [1500, 3000, 6000, 10000, 10000]

const pollingStatuses = new Set(['initiated', 'pending', 'verification_pending'])
const checkoutRedirectKey = 'oau-connect:novac-auto-redirected'

function waitForPoll(delay, signal) {
    return new Promise((resolve) => {
        if (signal?.aborted) {
            resolve()
            return
        }
        const timer = setTimeout(finish, delay)
        function finish() {
            clearTimeout(timer)
            signal?.removeEventListener('abort', finish)
            resolve()
        }
        signal?.addEventListener('abort', finish, { once: true })
    })
}

export function getPaymentReference(searchParams) {
    const reference = searchParams.get('reference')
    return typeof reference === 'string' && reference.length >= 16 && reference.length <= 50
        ? reference
        : null
}

export function isPaymentConfirmed(payment) {
    return payment?.paymentStatus === 'successful' && payment?.enrolmentStatus === 'active'
}

export function claimCheckoutAutoRedirect(storage) {
    try {
        const sessionStorage = storage || globalThis.sessionStorage
        if (sessionStorage.getItem(checkoutRedirectKey)) return false
        sessionStorage.setItem(checkoutRedirectKey, 'true')
        return true
    } catch {
        return true
    }
}

export function clearCheckoutAutoRedirect(storage) {
    try {
        const sessionStorage = storage || globalThis.sessionStorage
        sessionStorage.removeItem(checkoutRedirectKey)
    } catch {
        return
    }
}

export function shouldPollPayment(payment) {
    return pollingStatuses.has(payment?.paymentStatus)
}

export async function pollPaymentStatus({
    reference,
    getStatus,
    onStatus,
    onError,
    signal,
    delays = PAYMENT_POLL_DELAYS,
    wait = waitForPoll,
}) {
    for (let attempt = 0; attempt <= delays.length; attempt += 1) {
        if (signal?.aborted) return 'aborted'
        if (attempt > 0) {
            await wait(delays[attempt - 1], signal)
            if (signal?.aborted) return 'aborted'
        }

        try {
            const payment = await getStatus(reference, {
                signal,
                recheck: attempt === 0,
            })
            if (signal?.aborted) return 'aborted'
            onStatus(payment)
            if (!shouldPollPayment(payment)) return 'terminal'
        } catch (error) {
            if (signal?.aborted || error?.name === 'AbortError') return 'aborted'
            onError(error)
        }
    }

    return 'exhausted'
}
