import assert from 'node:assert/strict'
import test from 'node:test'
import { ApiError } from '../services/api.js'
import { createSessionAdapter } from './session-adapter.js'

function userResponse(overrides = {}) {
    return {
        id: 'user-1',
        email: 'student@example.com',
        fullName: 'Ada Student',
        phone: null,
        role: 'student',
        matriculationNumber: 'CSC/2024/118',
        studentCode: 'OAUC-ABC123',
        createdAt: '2025-01-01T00:00:00.000Z',
        studentProfile: {
            userId: 'user-1',
            faculty: 'Faculty of Science',
            department: 'Computer Science',
            level: 200,
            courses: ['CSC 201'],
            accountNumber: 'must-not-be-exposed',
        },
        tutorProfile: null,
        passwordHash: 'must-not-be-exposed',
        ...overrides,
    }
}

function makeApi({ onPost, onGet, onPatch } = {}) {
    return {
        post: onPost || (async () => ({ user: userResponse(), token: 'access-token' })),
        get: onGet || (async () => userResponse()),
        patch: onPatch || (async () => ({ userId: 'user-1', faculty: 'Faculty of Science' })),
    }
}

function makeBroadcastChannelPair() {
    const listeners = [new Set(), new Set()]
    return [0, 1].map((index) => ({
        addEventListener(type, listener) {
            if (type === 'message') listeners[index].add(listener)
        },
        postMessage(data) {
            queueMicrotask(() => {
                listeners[1 - index].forEach((listener) => listener({ data }))
            })
        },
    }))
}

test('signup uses credentialed backend requests and retains only safe normalized user data', async () => {
    const calls = []
    const adapter = createSessionAdapter({
        lockManager: null,
        apiClient: makeApi({
            onPost: async (path, options) => {
                calls.push({ path, options })
                return { user: userResponse(), token: 'access-token' }
            },
            onGet: async (path, options) => {
                calls.push({ path, options })
                return userResponse()
            },
        }),
    })

    const user = await adapter.signup({
        email: 'student@example.com',
        password: 'secure-password',
        full_name: 'Ada Student',
        role: 'student',
        matriculation_number: 'CSC/2024/118',
    })

    assert.deepEqual(calls.map(({ path }) => path), ['/auth/signup', '/me'])
    assert.equal(calls[0].options.credentials, 'include')
    assert.equal(calls[1].options.credentials, 'include')
    assert.equal(calls[1].options.token, 'access-token')
    assert.equal(user.name, 'Ada Student')
    assert.equal(user.level, '200L')
    assert.deepEqual(user.courses, ['CSC 201'])
    assert.equal('passwordHash' in user, false)
    assert.equal('accountNumber' in user.studentProfile, false)
    assert.equal(adapter.getAccessToken(), 'access-token')
})

test('login sends identifier-based credentials and does not expose the access token', async () => {
    let request
    const adapter = createSessionAdapter({
        lockManager: null,
        apiClient: makeApi({
            onPost: async (path, options) => {
                request = { path, options }
                return { user: userResponse(), token: 'memory-only-token' }
            },
        }),
    })

    const user = await adapter.authenticate({
        identifier: 'CSC/2024/118',
        password: 'secure-password',
    })

    assert.equal(request.path, '/auth/login')
    assert.deepEqual(request.options.body, {
        identifier: 'CSC/2024/118',
        password: 'secure-password',
    })
    assert.equal(request.options.credentials, 'include')
    assert.equal(user.id, 'user-1')
    assert.equal(Object.hasOwn(user, 'token'), false)
})

test('restore rotates the cookie then loads the authoritative GET /me profile', async () => {
    const calls = []
    const adapter = createSessionAdapter({
        lockManager: null,
        apiClient: {
            post: async (path, options) => {
                calls.push({ path, options })
                return { user: userResponse(), token: 'restored-token' }
            },
            get: async (path, options) => {
                calls.push({ path, options })
                return userResponse()
            },
        },
    })

    const user = await adapter.restore()

    assert.deepEqual(calls.map(({ path }) => path), ['/auth/refresh', '/me'])
    assert.equal(calls[0].options.credentials, 'include')
    assert.equal(calls[1].options.token, 'restored-token')
    assert.equal(user.matriculationNumber, 'CSC/2024/118')
    assert.equal(user.studentCode, 'OAUC-ABC123')
})

test('simultaneous protected requests share one refresh-token rotation', async () => {
    let refreshCalls = 0
    const adapter = createSessionAdapter({
        lockManager: null,
        apiClient: {
            post: async () => {
                refreshCalls += 1
                await new Promise((resolve) => setTimeout(resolve, 5))
                return { user: userResponse(), token: 'refreshed-token' }
            },
            get: async (path, options) => {
                assert.equal(path, '/resource')
                assert.equal(options.token, 'refreshed-token')
                return { ok: true }
            },
        },
    })

    const results = await Promise.all([
        adapter.requestAuthenticated('/resource'),
        adapter.requestAuthenticated('/resource'),
    ])

    assert.equal(refreshCalls, 1)
    assert.deepEqual(results, [{ ok: true }, { ok: true }])
})

test('refresh requests from separate adapters use the shared browser lock when available', async () => {
    let queue = Promise.resolve()
    let activeRefreshes = 0
    let maximumConcurrentRefreshes = 0
    let refreshes = 0
    const lockNames = []
    const lockManager = {
        request(name, callback) {
            lockNames.push(name)
            const result = queue.then(callback, callback)
            queue = result.then(() => undefined, () => undefined)
            return result
        },
    }
    const apiClient = {
        post: async () => {
            activeRefreshes += 1
            maximumConcurrentRefreshes = Math.max(maximumConcurrentRefreshes, activeRefreshes)
            refreshes += 1
            await new Promise((resolve) => setTimeout(resolve, 5))
            activeRefreshes -= 1
            return { user: userResponse(), token: `token-${refreshes}` }
        },
        get: async () => userResponse(),
    }
    const firstTab = createSessionAdapter({ apiClient, lockManager })
    const secondTab = createSessionAdapter({ apiClient, lockManager })

    await Promise.all([firstTab.restore(), secondTab.restore()])

    assert.equal(refreshes, 2)
    assert.equal(maximumConcurrentRefreshes, 1)
    assert.deepEqual(lockNames, ['oau-connect-auth-session', 'oau-connect-auth-session'])
})

test('a stale signup cannot overwrite a newer login session', async () => {
    let releaseSignup
    const signupStarted = new Promise((resolve) => { releaseSignup = resolve })
    let finishSignup
    const signupResponse = new Promise((resolve) => { finishSignup = resolve })
    const calls = []
    const adapter = createSessionAdapter({
        lockManager: null,
        apiClient: {
            post: async (path) => {
                calls.push(path)
                if (path === '/auth/signup') {
                    releaseSignup()
                    return signupResponse
                }
                if (path === '/auth/logout') return { loggedOut: true }
                return { user: userResponse(), token: 'new-login-token' }
            },
            get: async () => userResponse(),
        },
    })

    const oldSignup = adapter.signup({ email: 'old@example.com' })
    await signupStarted
    const newLogin = adapter.authenticate({ identifier: 'new@example.com', password: 'password' })
    finishSignup({ user: userResponse(), token: 'stale-signup-token' })

    assert.equal(await oldSignup, null)
    assert.equal((await newLogin).id, 'user-1')
    assert.deepEqual(calls, ['/auth/signup', '/auth/logout', '/auth/login'])
    assert.equal(adapter.getAccessToken(), 'new-login-token')
})

test('authenticated responses arriving after logout cannot be returned as current data', async () => {
    let resourceStarted
    const started = new Promise((resolve) => { resourceStarted = resolve })
    let finishResource
    const resourceResponse = new Promise((resolve) => { finishResource = resolve })
    const adapter = createSessionAdapter({
        lockManager: null,
        apiClient: {
            post: async () => ({ user: userResponse(), token: 'access-token' }),
            get: async (path) => {
                if (path === '/me') return userResponse()
                resourceStarted()
                return resourceResponse
            },
        },
    })

    await adapter.authenticate({ identifier: 'student@example.com', password: 'password' })
    const request = adapter.requestAuthenticated('/resource')
    await started
    await adapter.logout()
    finishResource({ privateData: true })

    await assert.rejects(request, /session changed/)
    assert.equal(adapter.getAccessToken(), null)
})

test('cancelling signup after cookie issuance revokes the cookie and leaves no access token', async () => {
    let finishSignup
    const signupResponse = new Promise((resolve) => { finishSignup = resolve })
    const calls = []
    const controller = new AbortController()
    const adapter = createSessionAdapter({
        lockManager: null,
        apiClient: {
            post: async (path) => {
                calls.push(path)
                if (path === '/auth/signup') return signupResponse
                return { loggedOut: true }
            },
            get: async () => userResponse(),
        },
    })

    const signup = adapter.signup({ email: 'student@example.com' }, { signal: controller.signal })
    await new Promise((resolve) => setTimeout(resolve, 0))
    controller.abort()
    finishSignup({ user: userResponse(), token: 'cancelled-token' })

    assert.equal(await signup, null)
    assert.deepEqual(calls, ['/auth/signup', '/auth/logout'])
    assert.equal(adapter.getAccessToken(), null)
})

test('logout clears the in-memory token and uses the credentialed logout endpoint', async () => {
    let logoutRequest
    const adapter = createSessionAdapter({
        lockManager: null,
        apiClient: makeApi({
            onPost: async (path, options) => {
                if (path === '/auth/logout') logoutRequest = { path, options }
                return { user: userResponse(), token: 'access-token' }
            },
        }),
    })

    await adapter.authenticate({ identifier: 'student@example.com', password: 'password' })
    await adapter.logout()

    assert.equal(adapter.getAccessToken(), null)
    assert.equal(logoutRequest.path, '/auth/logout')
    assert.equal(logoutRequest.options.credentials, 'include')
})

test('logout surfaces server failures after clearing the in-memory token', async () => {
    const adapter = createSessionAdapter({
        lockManager: null,
        apiClient: makeApi({
            onPost: async (path) => {
                if (path === '/auth/logout') {
                    throw new ApiError('Logout unavailable', { kind: 'network' })
                }
                return { user: userResponse(), token: 'access-token' }
            },
        }),
    })

    await adapter.authenticate({ identifier: 'student@example.com', password: 'password' })
    await assert.rejects(adapter.logout(), /Logout unavailable/)
    assert.equal(adapter.getAccessToken(), null)
})

test('profile updates use the supported backend fields and refresh after an expired access token', async () => {
    const calls = []
    let firstPatch = true
    const adapter = createSessionAdapter({
        lockManager: null,
        apiClient: {
            post: async (path, options) => {
                calls.push({ path, options })
                return { user: userResponse(), token: 'refreshed-token' }
            },
            patch: async (path, options) => {
                calls.push({ path, options })
                if (firstPatch) {
                    firstPatch = false
                    throw new ApiError('Expired', { kind: 'http', status: 401, code: 'INVALID_TOKEN' })
                }
                return { userId: 'user-1', faculty: 'Faculty of Science', level: 300 }
            },
        },
    })

    const profile = await adapter.updateProfile({ faculty: 'Faculty of Science', level: 300 })

    assert.deepEqual(calls.map(({ path }) => path), ['/auth/refresh', '/me/profile', '/auth/refresh', '/me/profile'])
    assert.deepEqual(calls[1].options.body, { faculty: 'Faculty of Science', level: 300 })
    assert.equal(calls[3].options.token, 'refreshed-token')
    assert.equal(profile.level, 300)
})

test('switching accounts replaces the in-memory access token and user identity', async () => {
    const usersByToken = new Map()
    let tokenSequence = 0
    const adapter = createSessionAdapter({
        lockManager: null,
        broadcastChannel: null,
        apiClient: {
            post: async (_path, options) => {
                tokenSequence += 1
                const user = options.body.identifier === 'second@example.com'
                    ? userResponse({ id: 'user-2', email: 'second@example.com', fullName: 'Second User' })
                    : userResponse()
                const token = `access-token-${tokenSequence}`
                usersByToken.set(token, user)
                return { user, token }
            },
            get: async (path, options) => path === '/me'
                ? usersByToken.get(options.token)
                : { requestedWith: options.token },
        },
    })

    await adapter.authenticate({ identifier: 'student@example.com', password: 'password' })
    const switchedUser = await adapter.authenticate({ identifier: 'second@example.com', password: 'password' })
    const result = await adapter.requestAuthenticated('/private')

    assert.equal(switchedUser.id, 'user-2')
    assert.equal(adapter.getAccessToken(), 'access-token-2')
    assert.deepEqual(result, { requestedWith: 'access-token-2' })
})

test('refresh refuses to use a different account returned by a shared browser cookie', async () => {
    let resourceCalls = 0
    const adapter = createSessionAdapter({
        lockManager: null,
        broadcastChannel: null,
        apiClient: {
            post: async (path) => path === '/auth/refresh'
                ? { user: userResponse({ id: 'user-2', email: 'other@example.com' }), token: 'other-user-token' }
                : { user: userResponse(), token: 'user-one-token' },
            get: async (path) => {
                if (path === '/me') return userResponse()
                resourceCalls += 1
                throw new ApiError('Expired', { kind: 'http', status: 401, code: 'INVALID_TOKEN' })
            },
        },
    })

    await adapter.authenticate({ identifier: 'student@example.com', password: 'password' })
    await assert.rejects(adapter.requestAuthenticated('/private'), /account changed in another tab/)
    await assert.rejects(adapter.requestAuthenticated('/private'), /account changed in another tab/)

    assert.equal(resourceCalls, 1)
    assert.equal(adapter.getAccessToken(), null)
})

test('session changes and logout are broadcast without sharing access tokens', async () => {
    const [firstChannel, secondChannel] = makeBroadcastChannelPair()
    const secondAdapter = createSessionAdapter({
        lockManager: null,
        broadcastChannel: secondChannel,
        apiClient: makeApi(),
    })
    const firstAdapter = createSessionAdapter({
        lockManager: null,
        broadcastChannel: firstChannel,
        apiClient: makeApi(),
    })
    const events = []
    secondAdapter.subscribeSessionChanges((type) => events.push(type))

    await secondAdapter.authenticate({ identifier: 'student@example.com', password: 'password' })
    await new Promise((resolve) => setTimeout(resolve, 0))
    assert.equal(secondAdapter.getAccessToken(), 'access-token')

    await firstAdapter.authenticate({ identifier: 'student@example.com', password: 'password' })
    await new Promise((resolve) => setTimeout(resolve, 0))
    assert.equal(secondAdapter.getAccessToken(), null)
    await firstAdapter.logout()
    await new Promise((resolve) => setTimeout(resolve, 0))

    assert.deepEqual(events, ['session-changed', 'logout'])
    assert.equal(secondAdapter.getAccessToken(), null)
})
