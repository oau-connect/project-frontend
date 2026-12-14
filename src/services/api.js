const DEFAULT_API_BASE_URL = 'http://localhost:3000/api/v1'
const configuredApiBaseUrl = typeof import.meta.env === 'undefined'
    ? undefined
    : import.meta.env.VITE_API_BASE_URL

function normalizeBaseUrl(value) {
    let url

    try {
        url = new URL(value || DEFAULT_API_BASE_URL)
    } catch {
        throw new TypeError('VITE_API_BASE_URL must be an absolute HTTP or HTTPS URL.')
    }

    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
        throw new TypeError('VITE_API_BASE_URL must be an absolute HTTP or HTTPS URL without credentials, query, or hash.')
    }

    return url.toString().replace(/\/+$/, '')
}

export const API_BASE_URL = normalizeBaseUrl(configuredApiBaseUrl)

export class ApiError extends Error {
    constructor(message, { kind, status = null, code = null, details = null }) {
        super(message)
        this.name = 'ApiError'
        this.kind = kind
        this.status = status
        this.code = code
        this.details = details
    }
}

function buildUrl(path) {
    if (typeof path !== 'string' || !path.trim() || path.startsWith('//') || /^[a-z][a-z\d+.-]*:/i.test(path)) {
        throw new TypeError('API paths must be non-empty paths relative to VITE_API_BASE_URL.')
    }

    const base = new URL(`${API_BASE_URL}/`)
    const url = new URL(path.replace(/^\/+/, ''), base)

    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) {
        throw new TypeError('API paths must remain within VITE_API_BASE_URL.')
    }

    return url.toString()
}

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isAbortError(error, signal) {
    return signal?.aborted || (isRecord(error) && error.name === 'AbortError')
}

function responseError(payload, status) {
    const backendError = isRecord(payload) && isRecord(payload.error) ? payload.error : {}
    return new ApiError(
        typeof backendError.message === 'string' && backendError.message
            ? backendError.message
            : `Request failed with status ${status}.`,
        {
            kind: 'http',
            status,
            code: typeof backendError.code === 'string' ? backendError.code : 'HTTP_ERROR',
            details: backendError.details ?? null,
        },
    )
}

async function request(path, { method = 'GET', body, token, signal, headers, credentials } = {}) {
    const url = buildUrl(path)
    const serializedBody = body === undefined ? undefined : JSON.stringify(body)
    if (body !== undefined && serializedBody === undefined) {
        throw new TypeError('Request bodies must be JSON serializable.')
    }

    const requestHeaders = new Headers(headers)
    requestHeaders.set('Accept', 'application/json')

    if (body !== undefined) {
        requestHeaders.set('Content-Type', 'application/json')
    }

    if (token !== undefined && token !== null && token !== '') {
        if (typeof token !== 'string') {
            throw new TypeError('The Bearer token must be a string.')
        }
        requestHeaders.set('Authorization', `Bearer ${token}`)
    }

    let response
    try {
        response = await fetch(url, {
            method,
            headers: requestHeaders,
            ...(serializedBody === undefined ? {} : { body: serializedBody }),
            signal,
            ...(credentials === undefined ? {} : { credentials }),
        })
    } catch (error) {
        if (isAbortError(error, signal)) {
            throw error
        }
        throw new ApiError('Unable to reach the API. Check your connection and try again.', {
            kind: 'network',
        })
    }

    if (response.status === 204) {
        return undefined
    }

    let responseText
    try {
        responseText = await response.text()
    } catch (error) {
        if (isAbortError(error, signal)) {
            throw error
        }
        throw new ApiError('The API response could not be read.', {
            kind: 'network',
            status: response.status,
        })
    }

    let payload = null
    if (responseText.trim()) {
        try {
            payload = JSON.parse(responseText)
        } catch {
            if (response.ok) {
                throw new ApiError('The API returned an invalid response.', {
                    kind: 'invalid-response',
                    status: response.status,
                })
            }
        }
    } else if (response.ok) {
        throw new ApiError('The API returned an empty response.', {
            kind: 'invalid-response',
            status: response.status,
        })
    }

    if (!response.ok || (isRecord(payload) && payload.success === false)) {
        throw responseError(payload, response.status)
    }

    if (!isRecord(payload) || payload.success !== true || !Object.hasOwn(payload, 'data')) {
        throw new ApiError('The API response did not match the expected format.', {
            kind: 'invalid-response',
            status: response.status,
        })
    }

    return payload.data
}

export const api = Object.freeze({
    get: (path, options) => request(path, { ...options, method: 'GET' }),
    post: (path, options) => request(path, { ...options, method: 'POST' }),
    patch: (path, options) => request(path, { ...options, method: 'PATCH' }),
    delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
})
