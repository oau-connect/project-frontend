import { Navigate, useLocation } from 'react-router'
import { getAuthAccessDecision } from '../auth/auth-state'
import { getRoleHomePath } from '../auth/route-policy'
import { useAuth } from '../context/useAuth'
import { ErrorState, LoadingState } from './AsyncState'

export default function RequireAuth({
    children,
    allowedRoles,
    loadingFallback,
    unavailableFallback,
    forbiddenFallback,
}) {
    const { status, user, retryRestore } = useAuth()
    const location = useLocation()
    const decision = getAuthAccessDecision({ status, user }, allowedRoles)

    if (decision === 'loading') {
        return loadingFallback ?? <LoadingState label="Checking your session" variant="dashboard" />
    }

    if (decision === 'temporarily-unavailable') {
        return unavailableFallback ?? (
            <ErrorState
                title="Your session could not be checked"
                message="Check your connection, then retry. Protected content will remain hidden until your session is verified."
                onRetry={retryRestore}
            />
        )
    }

    if (decision === 'unauthenticated') {
        return <Navigate to="/login" replace state={{ from: location }} />
    }

    if (decision === 'forbidden') {
        return forbiddenFallback ?? <Navigate to={getRoleHomePath(user.role)} replace />
    }

    return children
}
