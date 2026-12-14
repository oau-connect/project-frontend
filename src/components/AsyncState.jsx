import { useState } from 'react'
import './AsyncState.css'

function SkeletonShape({ className }) {
    return <span aria-hidden="true" className={`skeleton-shape ${className}`} />
}

function SkeletonLayout({ variant }) {
    if (variant === 'auth') {
        return (
            <div className="skeleton-layout skeleton-layout-auth" aria-hidden="true">
                <SkeletonShape className="skeleton-auth-mark" />
                <SkeletonShape className="skeleton-title" />
                <SkeletonShape className="skeleton-copy" />
                <SkeletonShape className="skeleton-field" />
                <SkeletonShape className="skeleton-field" />
                <SkeletonShape className="skeleton-action" />
            </div>
        )
    }

    return (
        <div className={`skeleton-layout skeleton-layout-${variant}`} aria-hidden="true">
            <div className="skeleton-heading">
                <SkeletonShape className="skeleton-title" />
                <SkeletonShape className="skeleton-copy" />
            </div>
            <div className="skeleton-card-grid">
                {Array.from({ length: variant === 'dashboard' ? 4 : 3 }, (_, index) => (
                    <article className="skeleton-card" key={index}>
                        <SkeletonShape className="skeleton-avatar" />
                        <div className="skeleton-card-copy">
                            <SkeletonShape className="skeleton-card-title" />
                            <SkeletonShape className="skeleton-card-line" />
                            <SkeletonShape className="skeleton-card-line skeleton-card-line-short" />
                        </div>
                    </article>
                ))}
            </div>
        </div>
    )
}

export function LoadingState({ label = 'Loading', variant = 'content' }) {
    return (
        <main className="async-state motion-page" aria-busy="true">
            <span className="visually-hidden" role="status" aria-live="polite">{label}</span>
            <SkeletonLayout variant={variant} />
        </main>
    )
}

export function ErrorState({
    title = 'Something went wrong',
    message = 'We could not load this information. Please try again.',
    onRetry,
    retryLabel = 'Try again',
}) {
    const [retrying, setRetrying] = useState(false)
    const [retryError, setRetryError] = useState('')

    async function retry() {
        if (!onRetry || retrying) return
        setRetrying(true)
        setRetryError('')
        try {
            await onRetry()
        } catch (error) {
            setRetryError(error?.message || 'The retry failed. Please try again.')
        } finally {
            setRetrying(false)
        }
    }

    return (
        <main className="async-state motion-page">
            <section className="async-message motion-card" role="alert">
                <h1>{title}</h1>
                <p>{retryError || message}</p>
                {onRetry && (
                    <button className="motion-button" type="button" onClick={() => void retry()} disabled={retrying}>
                        {retrying ? 'Retrying…' : retryLabel}
                    </button>
                )}
            </section>
        </main>
    )
}

export function EmptyState({ title, message, action }) {
    return (
        <section className="async-empty motion-card">
            <h2>{title}</h2>
            {message && <p>{message}</p>}
            {action}
        </section>
    )
}
