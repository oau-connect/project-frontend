import { sessionAdapter } from '../auth/session-adapter.js'

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requirePayoutAccount(data) {
    if (!isRecord(data) ||
        typeof data.configured !== 'boolean' ||
        !(typeof data.bankCode === 'string' || data.bankCode === null) ||
        !(typeof data.accountNumberMasked === 'string' || data.accountNumberMasked === null) ||
        !(typeof data.accountName === 'string' || data.accountName === null) ||
        data.verificationStatus !== 'unsupported' ||
        typeof data.splitPaymentsEnabled !== 'boolean' ||
        typeof data.splitConfigured !== 'boolean') {
        throw new TypeError('The payout-account response did not match the supported API structure.')
    }
    return data
}

export function createPayoutService(client = sessionAdapter) {
    return Object.freeze({
        async getAccount({ signal } = {}) {
            return requirePayoutAccount(await client.requestAuthenticated(
                '/tutor/payout-account',
                { signal },
            ))
        },

        async saveAccount(input, { signal } = {}) {
            if (!input || typeof input.bank_code !== 'string' ||
                typeof input.account_number !== 'string' ||
                typeof input.account_name !== 'string') {
                throw new TypeError('Bank code, account number and account name are required.')
            }
            return requirePayoutAccount(await client.requestAuthenticated('/tutor/payout-account', {
                method: 'POST',
                body: input,
                signal,
            }))
        },
    })
}

export const payoutService = createPayoutService()
