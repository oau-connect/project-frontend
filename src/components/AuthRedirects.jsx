import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import Home from '../pages/Home'
import { getRootRouteDecision, getRoleHomePath } from '../auth/route-policy'
import { hasCompletedIntro } from '../auth/intro-state'
import { getAuthErrorMessage } from '../auth/auth-payloads'
import { useAuth } from '../context/useAuth'
import { ErrorState, LoadingState } from './AsyncState'

export function RootRoute() {
    const { status, user, retryRestore } = useAuth()
    const decision = getRootRouteDecision({ status, user }, hasCompletedIntro())

    if (decision === 'loading') {
        return <LoadingState label="Checking your session" variant="dashboard" />
    }

    if (decision === 'temporarily-unavailable') {
        return (
            <ErrorState
                title="We could not check your session"
                message="Reconnect and retry to continue. We will not redirect you until your session check finishes."
                onRetry={retryRestore}
            />
        )
    }

    if (decision === 'intro' || decision === 'welcome') {
        return <Navigate to={`/${decision}`} replace />
    }

    if (decision === 'tutor') {
        return <Navigate to="/tutor/dashboard" replace />
    }

    if (decision === 'unsupported-role') {
        return <UnsupportedRole />
    }

    return <Home />
}

export function PublicOnly({ children }) {
    const { status, loadingReason, user } = useAuth()
    const location = useLocation()

    if (status === 'loading' && loadingReason === 'restore') {
        return <LoadingState label="Checking your session" variant="auth" />
    }

    if (status === 'authenticated') {
        return <Navigate to={getRoleHomePath(user.role)} replace />
    }

    if (location.pathname === '/intro' && hasCompletedIntro()) {
        return <Navigate to="/welcome" replace />
    }

    return children
}

function UnsupportedRole() {
    const { logout } = useAuth()
    const navigate = useNavigate()
    const [error, setError] = useState('')

    async function handleLogout() {
        setError('')
        try {
            await logout()
            navigate('/login', { replace: true })
        } catch (logoutError) {
            setError(`Could not close the session on the server. ${getAuthErrorMessage(logoutError)}`)
        }
    }

    return (
        <main className="async-state motion-page">
            <section className="async-message motion-card" role="status">
                <h1>Dashboard not available</h1>
                <p>This account role does not have a frontend dashboard yet.</p>
                {error && <p role="alert">{error}</p>}
                <button className="motion-button" type="button" onClick={() => void handleLogout()}>
                    Log out
                </button>
            </section>
        </main>
    )
}
