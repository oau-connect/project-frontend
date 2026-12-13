import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react'
import {
    AUTH_STATUS,
    authReducer,
    initialAuthState,
    isAuthUser,
} from '../auth/auth-state'
import {
    cancelOperationOnSignal,
    createAuthOperationManager,
} from '../auth/auth-operations'
import { AuthContext } from './auth-context'

function isAbortError(error) {
    return error?.name === 'AbortError'
}

function isUnauthorizedError(error) {
    return error?.status === 401 || ['UNAUTHORIZED', 'INVALID_TOKEN'].includes(error?.code)
}

function isTemporaryFailure(error) {
    return error?.kind === 'network' ||
        error?.status === 408 ||
        error?.status === 429 ||
        (typeof error?.status === 'number' && error.status >= 500)
}

function requireUser(user) {
    if (!isAuthUser(user)) {
        throw new TypeError('The session adapter must return a user with an id and a supported role.')
    }
    return user
}

/**
 * Provides one UI session. The injected adapter owns credentials and returns
 * only a normalized user; no token or cookie value is exposed through context.
 */
export function AuthProvider({ children, sessionAdapter = null }) {
    const [state, dispatch] = useReducer(authReducer, initialAuthState)
    const operationManagerRef = useRef(null)
    const getOperationManager = useCallback(() => {
        if (operationManagerRef.current === null) {
            operationManagerRef.current = createAuthOperationManager()
        }
        return operationManagerRef.current
    }, [])

    const restoreSession = useCallback(async () => {
        const operationManager = getOperationManager()
        const operation = operationManager.start()

        if (typeof sessionAdapter?.restore !== 'function') {
            dispatch({ type: 'SESSION_UNAUTHENTICATED' })
            operationManager.finish(operation)
            return
        }

        dispatch({ type: 'RESTORE_STARTED' })
        try {
            const user = await sessionAdapter.restore({ signal: operation.controller.signal })
            if (!operationManager.isCurrent(operation)) return

            if (user == null) {
                dispatch({ type: 'SESSION_UNAUTHENTICATED' })
            } else {
                dispatch({ type: 'SESSION_AUTHENTICATED', user: requireUser(user) })
            }
        } catch (error) {
            if (!operationManager.isCurrent(operation)) return
            if (operation.controller.signal.aborted || isAbortError(error)) {
                operationManager.cancel(operation)
                dispatch({ type: 'AUTH_CANCELLED' })
                return
            }
            dispatch({
                type: isUnauthorizedError(error) ? 'SESSION_UNAUTHENTICATED' : 'SESSION_UNAVAILABLE',
            })
        } finally {
            operationManager.finish(operation)
        }
    }, [getOperationManager, sessionAdapter])

    useEffect(() => {
        void restoreSession()
        return () => {
            getOperationManager().cancelActive()
        }
    }, [getOperationManager, restoreSession])

    const authenticate = useCallback(async (credentials, { signal } = {}) => {
        if (typeof sessionAdapter?.authenticate !== 'function') {
            throw new Error('No authentication adapter has been configured.')
        }

        const operationManager = getOperationManager()
        const operation = operationManager.start()
        dispatch({ type: 'RESTORE_STARTED' })
        const removeCallerAbortListener = cancelOperationOnSignal(
            operationManager,
            operation,
            signal,
            () => dispatch({ type: 'AUTH_CANCELLED' }),
        )

        try {
            if (!operationManager.isCurrent(operation)) return null
            const user = requireUser(await sessionAdapter.authenticate(
                credentials,
                { signal: operation.controller.signal },
            ))
            if (!operationManager.isCurrent(operation)) return null
            dispatch({ type: 'SESSION_AUTHENTICATED', user })
            return user
        } catch (error) {
            if (operationManager.isCurrent(operation) &&
                (operation.controller.signal.aborted || isAbortError(error))) {
                operationManager.cancel(operation)
                dispatch({ type: 'AUTH_CANCELLED' })
            } else if (operationManager.isCurrent(operation)) {
                dispatch({
                    type: isTemporaryFailure(error) ? 'SESSION_UNAVAILABLE' : 'SESSION_UNAUTHENTICATED',
                })
            }
            throw error
        } finally {
            removeCallerAbortListener()
            operationManager.finish(operation)
        }
    }, [getOperationManager, sessionAdapter])

    const logout = useCallback(async () => {
        const operationManager = getOperationManager()
        const operation = operationManager.start()
        dispatch({ type: 'SESSION_UNAUTHENTICATED' })

        try {
            if (typeof sessionAdapter?.logout === 'function') {
                await sessionAdapter.logout({ signal: operation.controller.signal })
            }
        } finally {
            operationManager.finish(operation)
        }
    }, [getOperationManager, sessionAdapter])

    const value = useMemo(() => ({
        ...state,
        isAuthenticated: state.status === AUTH_STATUS.authenticated,
        authenticate,
        logout,
        retryRestore: restoreSession,
    }), [state, authenticate, logout, restoreSession])

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
