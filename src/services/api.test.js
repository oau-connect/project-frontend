import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { ApiError, API_BASE_URL, api } from './api.js'

const originalFetch = globalThis.fetch

afterEach(() => {
    globalThis.fetch = originalFetch
})

function jsonResponse(payload, status = 200) {
    return new Response(JSON.stringify(payload), {
        status,
        headers: { 'Content-Type': 'application/json' },
    })
}

test('GET resolves the configured local API URL and unwraps backend data', async () => {
    let requestUrl
    let requestInit
    globalThis.fetch = async (url, init) => {
        requestUrl = url
        requestInit = init
        return jsonResponse({ success: true, data: { status: 'ok' } })
    }

    const result = await api.get('/health')

    assert.equal(API_BASE_URL, 'http://localhost:3000/api/v1')
    assert.equal(requestUrl, `${API_BASE_URL}/health`)
    assert.equal(requestInit.method, 'GET')
    assert.equal(requestInit.headers.get('Accept'), 'application/json')
    assert.deepEqual(result, { status: 'ok' })
})

test('POST sends JSON and an optional Bearer token', async () => {
    let requestInit
    globalThis.fetch = async (_url, init) => {
        requestInit = init
        return jsonResponse({ success: true, data: { id: 'user-id' } }, 201)
    }

    await api.post('/auth/signup', {
        body: { email: 'student@example.com', password: 'example-password', full_name: 'Student', role: 'student' },
        token: 'test-token',
    })

    test('credentialed requests include browser-managed cookies', async () => {
        let requestInit
        globalThis.fetch = async (_url, init) => {
            requestInit = init
            return jsonResponse({ success: true, data: { loggedOut: true } })
        }

        await api.post('/auth/logout', { credentials: 'include' })

        assert.equal(requestInit.credentials, 'include')
    })

    assert.equal(requestInit.method, 'POST')
    assert.equal(requestInit.headers.get('Content-Type'), 'application/json')
    assert.equal(requestInit.headers.get('Authorization'), 'Bearer test-token')
    assert.deepEqual(JSON.parse(requestInit.body), {
        email: 'student@example.com',
        password: 'example-password',
        full_name: 'Student',
        role: 'student',
    })
})

test('PATCH and DELETE use their HTTP methods and DELETE accepts 204', async () => {
    const methods = []
    globalThis.fetch = async (_url, init) => {
        methods.push(init.method)
        return init.method === 'PATCH'
            ? jsonResponse({ success: true, data: { updated: true } })
            : new Response(null, { status: 204 })
    }

    const patched = await api.patch('/me/profile', { body: { level: 200 } })
    const deleted = await api.delete('/health')

    assert.deepEqual(methods, ['PATCH', 'DELETE'])
    assert.deepEqual(patched, { updated: true })
    assert.equal(deleted, undefined)
})

test('backend validation errors preserve the HTTP status, code, and message', async () => {
    globalThis.fetch = async () => jsonResponse({
        success: false,
        error: {
            code: 'VALIDATION_ERROR',
            message: 'Request validation failed',
            details: { fields: [{ path: 'price_kobo', message: 'Number must be greater than or equal to 0' }] },
        },
    }, 400)

    await assert.rejects(api.post('/auth/signup', { body: {} }), (error) => {
        assert.ok(error instanceof ApiError)
        assert.equal(error.kind, 'http')
        assert.equal(error.status, 400)
        assert.equal(error.code, 'VALIDATION_ERROR')
        assert.equal(error.message, 'Request validation failed')
        assert.deepEqual(error.details.fields, [{
            path: 'price_kobo',
            message: 'Number must be greater than or equal to 0',
        }])
        return true
    })
})

test('HTTP errors with a non-JSON body still expose the HTTP status', async () => {
    globalThis.fetch = async () => new Response('<html>Unavailable</html>', { status: 502 })

    await assert.rejects(api.get('/health'), (error) => {
        assert.ok(error instanceof ApiError)
        assert.equal(error.kind, 'http')
        assert.equal(error.status, 502)
        assert.equal(error.code, 'HTTP_ERROR')
        return true
    })
})

test('successful responses with invalid JSON or an invalid envelope are rejected', async (context) => {
    await context.test('invalid JSON', async () => {
        globalThis.fetch = async () => new Response('not json', { status: 200 })

        await assert.rejects(api.get('/health'), (error) => {
            assert.equal(error.kind, 'invalid-response')
            assert.equal(error.status, 200)
            return true
        })
    })

    await context.test('missing backend envelope', async () => {
        globalThis.fetch = async () => jsonResponse({ status: 'ok' })

        await assert.rejects(api.get('/health'), (error) => {
            assert.equal(error.kind, 'invalid-response')
            return true
        })
    })
})

test('network errors are normalized without exposing the underlying error', async () => {
    globalThis.fetch = async () => {
        throw new Error('network failure containing private request context')
    }

    await assert.rejects(api.get('/health'), (error) => {
        assert.ok(error instanceof ApiError)
        assert.equal(error.kind, 'network')
        assert.equal(error.message, 'Unable to reach the API. Check your connection and try again.')
        assert.equal(error.message.includes('private request context'), false)
        return true
    })
})

test('AbortSignal is forwarded and cancellation is not converted into a network error', async () => {
    const controller = new AbortController()
    const abortError = Object.assign(new Error('Aborted'), { name: 'AbortError' })
    let receivedSignal
    globalThis.fetch = async (_url, init) => {
        receivedSignal = init.signal
        throw abortError
    }

    await assert.rejects(api.get('/health', { signal: controller.signal }), (error) => error === abortError)
    assert.equal(receivedSignal, controller.signal)
})

test('API paths cannot escape the configured base URL or target another origin', async () => {
    await assert.rejects(api.get('https://example.com/health'), TypeError)
    await assert.rejects(api.get('../outside-api'), TypeError)
})
