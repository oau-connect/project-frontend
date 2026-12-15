import { useCallback } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { EmptyState, ErrorState, TutorProfileSkeleton } from '../components/AsyncState'
import BottomNav from '../components/BottomNav'
import IconButton from '../components/IconButton'
import { useAsyncResource } from '../hooks/useAsyncResource'
import { tutorialService } from '../services/tutorials.js'
import { formatNaira } from '../utils/tutorialCalendar.js'
import './TutorProfile.css'

function tutorInitials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?'
}

function TutorProfile() {
    const [searchParams] = useSearchParams()
    const navigate = useNavigate()
    const selectedId = searchParams.get('id')
    const loadTutor = useCallback(
        (signal) => tutorialService.getTutorProfile(selectedId, { signal }),
        [selectedId],
    )
    const resource = useAsyncResource(loadTutor)

    if (!selectedId) {
        return (
            <div className="tutor-profile-page">
                <EmptyState
                    title="Tutor profile unavailable"
                    message="Open a tutor profile from a published tutorial."
                    action={<Link to="/tutorials">Browse tutorials</Link>}
                />
                <BottomNav />
            </div>
        )
    }

    if (resource.status === 'loading') return <TutorProfileSkeleton />

    if (resource.status === 'error') {
        return (
            <>
                <ErrorState
                    title="Tutor profile could not be loaded"
                    message={resource.error?.message}
                    onRetry={resource.retry}
                />
                <BottomNav />
            </>
        )
    }

    const tutor = resource.data
    const courses = [...new Set(tutor.tutorials.map((item) => item.courseCode).filter(Boolean))]
    const activeEnrolments = tutor.tutorials.reduce((sum, item) => sum + item.enrolledCount, 0)

    return (
        <div className="tutor-profile-page motion-page">
            <header className="profile-page-header">
                <IconButton
                    className="circle-button"
                    label="Go back"
                    onClick={() => navigate(-1)}
                >
                    ‹
                </IconButton>
                <h2>Tutor Profile</h2>
            </header>

            <section className="profile-hero">
                <div className="tutor-profile-avatar" aria-hidden="true">{tutorInitials(tutor.displayName)}</div>
                <h1>{tutor.displayName}</h1>
                <p>{courses.length ? courses.join(' · ') : 'Tutor on OAU Connect'}</p>
                <span>{tutor.isVerified ? 'Verified tutor' : 'Tutor profile'}</span>
            </section>

            <section className="profile-about">
                <h2>About {tutor.displayName}</h2>
                <p>{tutor.bio || 'This tutor has not added a bio yet.'}</p>
            </section>

            <section className="profile-stats" aria-label="Tutor profile summary">
                <article>
                    <h3>{tutor.tutorials.length}</h3>
                    <p>Published tutorials</p>
                </article>
                <article>
                    <h3>{courses.length}</h3>
                    <p>Courses</p>
                </article>
                <article>
                    <h3>{activeEnrolments}</h3>
                    <p>Active enrolments</p>
                </article>
            </section>

            <section className="profile-classes">
                <h2>Published tutorials</h2>
                {tutor.tutorials.length ? (
                    <div className="profile-tutorial-list">
                        {tutor.tutorials.map((item) => {
                            const firstSlot = item.scheduleSlots[0]
                            return (
                                <article className="motion-card" key={item.id}>
                                    <Link to={`/tutorials/details?id=${encodeURIComponent(item.id)}`}>
                                        <h3>{item.title}</h3>
                                        <p>
                                            {item.courseCode || 'Course not listed'}
                                            {firstSlot ? ` · ${firstSlot.startTime} · ${firstSlot.location}` : ''}
                                        </p>
                                        <strong>{formatNaira(item.priceKobo) || 'Price unavailable'}</strong>
                                    </Link>
                                </article>
                            )
                        })}
                    </div>
                ) : (
                    <EmptyState
                        title="No published tutorials"
                        message="This tutor has not published tutorials yet."
                        action={<Link to="/tutorials">Browse other tutorials</Link>}
                    />
                )}
            </section>

            <BottomNav />
        </div>
    )
}

export default TutorProfile
