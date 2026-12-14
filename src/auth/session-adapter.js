import { ApiError, api } from '../services/api.js'

const SESSION_LOCK_NAME = 'oau-connect-auth-session'
const SESSION_CHANNEL_NAME = 'oau-connect-auth-events'

function createBrowserSessionChannel() {
    if (typeof window === 'undefined' || typeof globalThis.BroadcastChannel !== 'function') {
        return null
    }

    try {
        return new globalThis.BroadcastChannel(SESSION_CHANNEL_NAME)
    } catch {
        return null
    }
}

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isUnauthorized(error) {
    return error?.status === 401 ||
        ['UNAUTHORIZED', 'INVALID_TOKEN', 'INVALID_REFRESH_TOKEN'].includes(error?.code)
}

function requireSession(data) {
    if (!isRecord(data) || typeof data.token !== 'string' || !data.token || !isRecord(data.user)) {
        throw new TypeError('The authentication response did not contain a valid user and access token.')
    }

    return { token: data.token, user: normalizeUser(data.user) }
}

function normalizeProfile(profile, fields) {
    if (!isRecord(profile)) return null

    return Object.fromEntries(
        fields
            .filter((field) => Object.hasOwn(profile, field))
            .map((field) => [field, profile[field]]),
    )
}

export function normalizeUser(user) {
    if (!isRecord(user) ||
        typeof user.id !== 'string' ||
        typeof user.email !== 'string' ||
        typeof user.fullName !== 'string' ||
        !['student', 'tutor', 'admin'].includes(user.role)) {
        throw new TypeError('The API user response did not match the supported user structure.')
    }

    const studentProfile = normalizeProfile(user.studentProfile, [
        'userId', 'faculty', 'department', 'level', 'courses',
    ])
    const tutorProfile = normalizeProfile(user.tutorProfile, [
        'userId', 'displayName', 'bio', 'isVerified',
    ])
    const displayName = user.role === 'tutor' && tutorProfile?.displayName
        ? tutorProfile.displayName
        : user.fullName
    const [firstName = '', ...lastNameParts] = displayName.trim().split(/\s+/)

    return {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        name: displayName,
        firstName,
        lastName: lastNameParts.join(' '),
        phone: typeof user.phone === 'string' ? user.phone : null,
        role: user.role,
        matriculationNumber: typeof user.matriculationNumber === 'string'
            ? user.matriculationNumber
            : null,
        matric: typeof user.matriculationNumber === 'string'
            ? user.matriculationNumber
            : null,
        studentCode: typeof user.studentCode === 'string' ? user.studentCode : null,
        createdAt: typeof user.createdAt === 'string' ? user.createdAt : null,
        studentProfile,
        tutorProfile,
        faculty: studentProfile?.faculty ?? null,
        department: studentProfile?.department ?? tutorProfile?.department ?? null,
        level: typeof studentProfile?.level === 'number'
            ? `${studentProfile.level}L`
            : null,
        courses: Array.isArray(studentProfile?.courses) ? studentProfile.courses : [],
        bio: tutorProfile?.bio ?? null,
    }
}

function isCurrentOperation(version, signal, currentVersion) {
    return version === currentVersion() && !signal?.aborted
}

export function createSessionAdapter({
    apiClient = api,
    lockManager = globalThis.navigator?.locks,
    broadcastChannel = createBrowserSessionChannel(),
} = {}) {
    let accessToken = null
    let authenticatedUserId = null
    let sessionBlocked = false
    let generation = 0
    let fallbackQueue = Promise.resolve()
    let refreshFlight = null
    const sessionChangeListeners = new Set()

    function handleSessionMessage(event) {
        const type = event.data?.type
        if (type !== 'session-changed' && type !== 'logout') return

        generation += 1
        accessToken = null
        authenticatedUserId = null
        sessionBlocked = false
        refreshFlight = null
        sessionChangeListeners.forEach((listener) => listener(type))
    }

    broadcastChannel?.addEventListener?.('message', handleSessionMessage)

    function publishSessionChange(type) {
        broadcastChannel?.postMessage?.({ type })
    }

    function subscribeSessionChanges(listener) {
        if (typeof listener !== 'function') {
            throw new TypeError('A session change listener is required.')
        }
        sessionChangeListeners.add(listener)
        return () => sessionChangeListeners.delete(listener)
    }

    function withSessionLock(work) {
        if (typeof lockManager?.request === 'function') {
            return lockManager.request(SESSION_LOCK_NAME, work)
        }

        const result = fallbackQueue.then(work, work)
        fallbackQueue = result.then(() => undefined, () => undefined)
        return result
    }

    function readSession(path, token, signal) {
        return apiClient.get(path, {
            token,
            signal,
            credentials: 'include',
        })
    }

    async function revokeCookie() {
        await apiClient.post('/auth/logout', { credentials: 'include' })
    }

    function requestRefresh(expectedGeneration) {
        if (sessionBlocked) {
            return Promise.reject(new ApiError('The signed-in account changed in another tab. Please sign in again.', {
                kind: 'http',
                status: 401,
                code: 'SESSION_CHANGED',
            }))
        }
        if (refreshFlight?.generation === expectedGeneration) return refreshFlight.promise

        const promise = withSessionLock(async () => {
            if (generation !== expectedGeneration) return null
            const data = await apiClient.post('/auth/refresh', { credentials: 'include' })
            if (generation !== expectedGeneration) return null
            const session = requireSession(data)
            if (authenticatedUserId && session.user.id !== authenticatedUserId) {
                accessToken = null
                sessionBlocked = true
                throw new ApiError('The signed-in account changed in another tab. Please sign in again.', {
                    kind: 'http',
                    status: 401,
                    code: 'SESSION_CHANGED',
                })
            }
            return session
        })

        refreshFlight = { generation: expectedGeneration, promise }
        const clearFlight = () => {
            if (refreshFlight?.promise === promise) refreshFlight = null
        }
        void promise.then(clearFlight, clearFlight)
        return promise
    }

    async function restore({ signal } = {}) {
        const version = generation
        let session
        try {
            session = await requestRefresh(version)
        } catch (error) {
            if (isUnauthorized(error)) {
                if (generation === version) accessToken = null
                return null
            }
            throw error
        }

        if (!session || !isCurrentOperation(version, signal, () => generation)) return null
        accessToken = session.token
        authenticatedUserId = session.user.id

        try {
            const user = await readSession('/me', session.token, signal)
            if (!isCurrentOperation(version, signal, () => generation)) return null
            const normalizedUser = normalizeUser(user)
            if (normalizedUser.id !== authenticatedUserId) {
                accessToken = null
                sessionBlocked = true
                throw new ApiError('The signed-in account changed while the session was being restored.', {
                    kind: 'http',
                    status: 401,
                    code: 'SESSION_CHANGED',
                })
            }
            return normalizedUser
        } catch (error) {
            if (isUnauthorized(error)) {
                if (generation === version) {
                    accessToken = null
                    authenticatedUserId = null
                }
                return null
            }
            throw error
        }
    }

    async function authenticate(path, credentials, { signal } = {}) {
        const version = ++generation
        accessToken = null
        authenticatedUserId = null
        sessionBlocked = false

        return withSessionLock(async () => {
            if (!isCurrentOperation(version, signal, () => generation)) return null

            const data = await apiClient.post(path, {
                body: credentials,
                credentials: 'include',
            })
            let session
            try {
                session = requireSession(data)
            } catch (error) {
                await revokeCookie()
                throw error
            }

            if (!isCurrentOperation(version, signal, () => generation)) {
                await revokeCookie()
                return null
            }

            accessToken = session.token
            authenticatedUserId = session.user.id
            try {
                const user = await readSession('/me', session.token, signal)
                if (!isCurrentOperation(version, signal, () => generation)) {
                    if (generation === version) accessToken = null
                    if (signal?.aborted) await revokeCookie()
                    return null
                }
                const normalizedUser = normalizeUser(user)
                if (normalizedUser.id !== authenticatedUserId) {
                    accessToken = null
                    authenticatedUserId = null
                    sessionBlocked = true
                    throw new ApiError('The signed-in account changed during authentication.', {
                        kind: 'http',
                        status: 401,
                        code: 'SESSION_CHANGED',
                    })
                }
                publishSessionChange('session-changed')
                return normalizedUser
            } catch (error) {
                if (signal?.aborted && generation === version) {
                    accessToken = null
                    authenticatedUserId = null
                    await revokeCookie()
                } else if (isUnauthorized(error) && generation === version) {
                    accessToken = null
                    authenticatedUserId = null
                }
                throw error
            }
        })
    }

    async function requestAuthenticated(path, { method = 'GET', body, signal } = {}) {
        const version = generation
        let token = accessToken

        if (!token) {
            const session = await requestRefresh(version)
            if (!session || !isCurrentOperation(version, signal, () => generation)) {
                throw new ApiError('Your session has expired. Please log in again.', {
                    kind: 'http',
                    status: 401,
                    code: 'UNAUTHORIZED',
                })
            }
            token = session.token
            accessToken = token
        }

        const send = () => apiClient[method.toLowerCase()](path, {
            body,
            token,
            signal,
            credentials: 'include',
        })

        try {
            const result = await send()
            if (!isCurrentOperation(version, signal, () => generation)) {
                throw new ApiError('Your session changed while the request was in progress.', {
                    kind: 'http',
                    status: 401,
                    code: 'UNAUTHORIZED',
                })
            }
            return result
        } catch (error) {
            if (!isUnauthorized(error) || signal?.aborted ||
                !isCurrentOperation(version, signal, () => generation)) {
                throw error
            }

            let refreshed
            try {
                refreshed = await requestRefresh(version)
            } catch (refreshError) {
                if (isUnauthorized(refreshError)) {
                    if (generation === version) accessToken = null
                    throw refreshError
                }
                throw refreshError
            }

            if (!refreshed || !isCurrentOperation(version, signal, () => generation)) {
                throw error
            }

            token = refreshed.token
            accessToken = token
            const result = await send()
            if (!isCurrentOperation(version, signal, () => generation)) {
                throw new ApiError('Your session changed while the request was in progress.', {
                    kind: 'http',
                    status: 401,
                    code: 'UNAUTHORIZED',
                })
            }
            return result
        }
    }

    return Object.freeze({
        signup: (credentials, options) => authenticate('/auth/signup', credentials, options),
        authenticate: (credentials, options) => authenticate('/auth/login', credentials, options),
        restore,
        logout: async () => {
            generation += 1
            accessToken = null
            authenticatedUserId = null
            sessionBlocked = false
            try {
                await withSessionLock(revokeCookie)
            } finally {
                publishSessionChange('logout')
            }
        },
        updateProfile: (changes, { signal } = {}) => requestAuthenticated('/me/profile', {
            method: 'PATCH',
            body: changes,
            signal,
        }),
        getMe: ({ signal } = {}) => requestAuthenticated('/me', { signal }),
        requestAuthenticated,
        getAccessToken: () => accessToken,
        supportsCrossTabCoordination: () => typeof lockManager?.request === 'function',
        subscribeSessionChanges,
    })
}

export const sessionAdapter = createSessionAdapter()
