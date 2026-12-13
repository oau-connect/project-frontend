import { Navigate, useLocation } from 'react-router'
import { getAuthAccessDecision } from '../auth/auth-state'
import { useAuth } from '../context/useAuth'

function DefaultLoadingState() {
    return <div role="status" aria-live="polite">Checking your session…</div>
}

function DefaultUnavailableState({ retry }) {
    return (
        <section role="alert">
            <p>Your session could not be checked. Check your connection and try again.</p>
            <button type="button" onClick={() => void retry()}>Try again</button>
        </section>
    )
}

function DefaultForbiddenState() {
    return <div role="alert">You do not have access to this page.</div>
}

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
        return loadingFallback ?? <DefaultLoadingState />
    }

    if (decision === 'temporarily-unavailable') {
        return unavailableFallback ?? <DefaultUnavailableState retry={retryRestore} />
    }

    if (decision === 'unauthenticated') {
        return <Navigate to="/login" replace state={{ from: location }} />
    }

    if (decision === 'forbidden') {
        return forbiddenFallback ?? <DefaultForbiddenState />
    }

    return children
}
