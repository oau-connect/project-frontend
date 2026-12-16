import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { EmptyState, ErrorState, TutorialCardsSkeleton } from '../../components/AsyncState'
import IconButton from '../../components/IconButton'
import { useAsyncResource } from '../../hooks/useAsyncResource'
import { tutorialService } from '../../services/tutorials.js'
import { formatNaira } from '../../utils/tutorialCalendar.js'
import './TutorialManagement.css'

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function statusLabel(status) {
    if (status === 'published') return 'Published'
    if (status === 'closed') return 'Closed'
    return 'Draft'
}

function formatSchedule(slots) {
    if (!slots.length) return 'No schedule listed'
    return slots.map((slot) =>
        `${weekdays[slot.dayOfWeek] || 'Day unavailable'} ${slot.startTime}–${slot.endTime}`,
    ).join(' · ')
}

function TutorialDialog({
    tutorial,
    enrolmentCount,
    remainingCapacity,
    countAvailability,
    availabilityLoading,
    busy,
    error,
    notice,
    onClose,
    onEdit,
    onShare,
    onPublish,
    onCloseTutorial,
    payoutRequired,
}) {
    const dialogRef = useRef(null)
    const [confirmClose, setConfirmClose] = useState(false)
    const [previewing, setPreviewing] = useState(false)
    const published = tutorial.status === 'published'
    const draft = tutorial.status === 'draft'
    const venues = [...new Set(tutorial.scheduleSlots.map((slot) => slot.location).filter(Boolean))]

    useEffect(() => {
        const dialog = dialogRef.current
        if (dialog && !dialog.open) dialog.showModal()
        return () => {
            if (dialog?.open) dialog.close()
        }
    }, [])

    return (
        <dialog
            ref={dialogRef}
            className="tutorial-management-dialog motion-dialog"
            aria-labelledby="tutorial-management-title"
            onCancel={onClose}
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose()
            }}
        >
            <div className="tutorial-management-dialog__content">
                <header className="tutorial-management-dialog__header">
                    <div>
                        <span className={`tutorial-management-status tutorial-management-status--${tutorial.status}`}>
                            {statusLabel(tutorial.status)}
                        </span>
                        <h2 id="tutorial-management-title">{previewing ? 'Student preview' : tutorial.title}</h2>
                    </div>
                    <IconButton
                        label="Close tutorial management"
                        size="md"
                        className="tutorial-management-close"
                        onClick={onClose}
                    >
                        ×
                    </IconButton>
                </header>

                {previewing ? (
                    <section className="tutorial-management-preview">
                        <span className="tutorial-management-course">{tutorial.courseCode || 'Course not specified'}</span>
                        <h3>{tutorial.title}</h3>
                        <p>{tutorial.description}</p>
                        <p>{formatSchedule(tutorial.scheduleSlots)}</p>
                        <p>{venues.length ? venues.join(' · ') : 'Venue not listed'}</p>
                        <strong>{formatNaira(tutorial.priceKobo) || 'Price unavailable'}</strong>
                        <button className="tm-button tm-button--secondary" type="button" onClick={() => setPreviewing(false)}>
                            Back to management
                        </button>
                    </section>
                ) : (
                    <>
                        <section className="tutorial-management-facts" aria-label="Tutorial details">
                            <div>
                                <span>Course</span>
                                <strong>{tutorial.courseCode || 'Not specified'}</strong>
                            </div>
                            <div>
                                <span>Schedule</span>
                                <strong>{formatSchedule(tutorial.scheduleSlots)}</strong>
                            </div>
                            <div>
                                <span>Venue</span>
                                <strong>{venues.length ? venues.join(' · ') : 'Not listed'}</strong>
                            </div>
                            <div>
                                <span>Price</span>
                                <strong>{formatNaira(tutorial.priceKobo) || 'Price unavailable'}</strong>
                            </div>
                            <div>
                                <span>Active enrolments</span>
                                <strong>{countAvailability ? enrolmentCount : availabilityLoading ? 'Loading…' : 'Not available'}</strong>
                            </div>
                            <div>
                                <span>Remaining capacity</span>
                                <strong>{countAvailability ? remainingCapacity : availabilityLoading ? 'Loading…' : 'Not available'}</strong>
                            </div>
                        </section>

                        <p className="tutorial-management-access-note">
                            Closing a tutorial stops new enrolments. Existing paid access is unchanged.
                        </p>

                        {error && <p className="tutorial-management-feedback tutorial-management-feedback--error" role="alert">{error}</p>}
                        {payoutRequired && (
                            <Link
                                className="tutorial-management-payout-link"
                                to={`/tutor/payout?tutorialId=${encodeURIComponent(tutorial.id)}`}
                            >
                                Set up payout details
                            </Link>
                        )}
                        {notice && <p className="tutorial-management-feedback" role="status">{notice}</p>}

                        {confirmClose ? (
                            <div className="tutorial-management-confirm" role="alert">
                                <p>Close this tutorial to new enrolments? Existing paid access will remain active.</p>
                                <div>
                                    <button
                                        className="tm-button tm-button--danger"
                                        type="button"
                                        disabled={busy}
                                        onClick={onCloseTutorial}
                                    >
                                        {busy ? 'Closing…' : 'Confirm close'}
                                    </button>
                                    <button
                                        className="tm-button tm-button--secondary"
                                        type="button"
                                        disabled={busy}
                                        onClick={() => setConfirmClose(false)}
                                    >
                                        Keep open
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <footer className="tutorial-management-footer">
                                <div className="tutorial-management-actions">
                                    <button
                                        className="tm-button tm-button--secondary"
                                        type="button"
                                        onClick={() => onEdit(tutorial.id)}
                                    >
                                        Edit tutorial
                                    </button>
                                {published ? (
                                    <Link
                                        className="tm-button tm-button--secondary"
                                        to={`/tutorials/details?id=${encodeURIComponent(tutorial.id)}`}
                                    >
                                        Preview as student
                                    </Link>
                                ) : (
                                    <button
                                        className="tm-button tm-button--secondary"
                                        type="button"
                                        onClick={() => {
                                            setPreviewing(true)
                                        }}
                                    >
                                        Preview as student
                                    </button>
                                )}
                                <button
                                    className="tm-button tm-button--secondary"
                                    type="button"
                                    disabled={!published || busy}
                                    onClick={() => onShare(tutorial)}
                                >
                                    Share tutorial
                                </button>
                                {draft && (
                                    <button
                                        className="tm-button tm-button--primary"
                                        type="button"
                                        disabled={busy}
                                        onClick={onPublish}
                                    >
                                        {busy ? 'Publishing…' : 'Publish draft'}
                                    </button>
                                )}
                                {published && (
                                    <button
                                        className="tm-button tm-button--danger"
                                        type="button"
                                        disabled={busy}
                                        onClick={() => setConfirmClose(true)}
                                    >
                                        Close tutorial
                                    </button>
                                )}
                                <button
                                    className="tm-button tm-button--secondary"
                                    type="button"
                                    disabled
                                    title="Participant data is not available from the current backend API."
                                >
                                    Manage participants · upcoming
                                </button>
                                <button
                                    className="tm-button tm-button--secondary"
                                    type="button"
                                    disabled
                                    title="Tutorial analytics are not available from the current backend API."
                                >
                                    Analytics · upcoming
                                </button>
                                <button
                                    className="tm-button tm-button--secondary"
                                    type="button"
                                    disabled
                                    title="Attendance integration is not available in this batch."
                                >
                                    Check-in · upcoming
                                </button>
                                {draft && (
                                    <button
                                        className="tm-button tm-button--secondary"
                                        type="button"
                                        disabled
                                        title="The backend does not provide a tutorial deletion endpoint."
                                    >
                                        Delete draft · unavailable
                                    </button>
                                )}
                                </div>
                            </footer>
                        )}
                    </>
                )}
            </div>
        </dialog>
    )
}

export default function TutorialManagement() {
    const navigate = useNavigate()
    const [searchParams] = useSearchParams()
    const [search, setSearch] = useState(() => searchParams.get('search') || '')
    const [selectedId, setSelectedId] = useState(() => searchParams.get('manage'))
    const [busy, setBusy] = useState(false)
    const [actionError, setActionError] = useState('')
    const [payoutRequired, setPayoutRequired] = useState(false)
    const [notice, setNotice] = useState('')
    const loadMine = useCallback((signal) => tutorialService.listMine({ signal }), [])
    const loadPublished = useCallback((signal) => tutorialService.list({}, { signal }), [])
    const tutorialsResource = useAsyncResource(loadMine)
    const publishedResource = useAsyncResource(loadPublished)
    const tutorials = tutorialsResource.data || []
    const publishedById = useMemo(
        () => new Map((publishedResource.data || []).map((tutorial) => [tutorial.id, tutorial])),
        [publishedResource.data],
    )
    const selected = tutorials.find((tutorial) => tutorial.id === selectedId)
    const visible = tutorials.filter((tutorial) =>
        `${tutorial.title} ${tutorial.courseCode || ''} ${tutorial.status}`
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
    )
    const publishedSelection = selected?.status === 'published' ? publishedById.get(selected.id) : null
    const countAvailability = Boolean(publishedSelection)
    const availabilityLoading = selected?.status === 'published' && publishedResource.status === 'loading'
    const enrolmentCount = publishedSelection?.enrolledCount
    const remainingCapacity = publishedSelection?.remainingSeats === null
        ? 'No limit'
        : publishedSelection?.remainingSeats

    function openTutorial(tutorial) {
        setActionError('')
        setNotice('')
        setPayoutRequired(false)
        setSelectedId(tutorial.id)
    }

    function refreshTutorials() {
        tutorialsResource.retry()
        publishedResource.retry()
    }

    async function publishSelected() {
        if (!selected || busy) return
        setBusy(true)
        setActionError('')
        setNotice('')
        setPayoutRequired(false)
        try {
            await tutorialService.publishTutorial(selected.id)
            setNotice('Tutorial published.')
            refreshTutorials()
        } catch (error) {
            if (error?.code === 'PAYOUT_ACCOUNT_REQUIRED') {
                setPayoutRequired(true)
                setActionError('Add payout details before publishing this paid tutorial.')
            } else {
                setActionError(error?.message || 'Could not publish this tutorial.')
            }
        } finally {
            setBusy(false)
        }
    }

    async function closeSelected() {
        if (!selected || busy) return
        setBusy(true)
        setActionError('')
        setNotice('')
        try {
            await tutorialService.closeTutorial(selected.id)
            setNotice('Tutorial closed to new enrolments. Existing paid access is unchanged.')
            refreshTutorials()
        } catch (error) {
            setActionError(error?.message || 'Could not close this tutorial.')
        } finally {
            setBusy(false)
        }
    }

    async function shareTutorial(tutorial) {
        setActionError('')
        setNotice('')
        const url = new URL(`/tutorials/details?id=${encodeURIComponent(tutorial.id)}`, window.location.origin)
        try {
            if (navigator.share) {
                await navigator.share({ title: tutorial.title, url: url.href })
                setNotice('Tutorial share sheet opened.')
            } else if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(url.href)
                setNotice('Tutorial link copied.')
            } else {
                throw new Error('Sharing is not supported by this browser.')
            }
        } catch (error) {
            if (error?.name !== 'AbortError') {
                setActionError(error?.message || 'Could not share this tutorial.')
            }
        }
    }

    if (tutorialsResource.status === 'loading') {
        return <section className="tutorial-management"><TutorialCardsSkeleton count={4} /></section>
    }

    if (tutorialsResource.status === 'error') {
        return (
            <section className="tutorial-management">
                <ErrorState
                    title="Your tutorials could not be loaded"
                    message={tutorialsResource.error?.message}
                    onRetry={tutorialsResource.retry}
                />
            </section>
        )
    }

    return (
        <section className="tutorial-management">
            <header className="tutorial-management-heading">
                <div>
                    <h1>My tutorials</h1>
                    <p>Manage your published tutorials and drafts.</p>
                </div>
                <Link className="tm-button tm-button--primary" to="/tutor/create">New tutorial</Link>
            </header>

            <label className="tutorial-management-search">
                <span aria-hidden="true">⌕</span>
                <input
                    type="search"
                    aria-label="Search my tutorials"
                    placeholder="Search by title, course or status"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                />
            </label>

            {notice && <p className="tutorial-management-feedback" role="status">{notice}</p>}
            {publishedResource.status === 'error' && (
                <p className="tutorial-management-feedback tutorial-management-feedback--warning" role="status">
                    Availability counts are temporarily unavailable. Tutorial records are still shown.
                </p>
            )}
            {publishedResource.status === 'loading' && tutorials.some((tutorial) => tutorial.status === 'published') && (
                <p className="tutorial-management-feedback" role="status">Loading published tutorial availability…</p>
            )}

            {tutorials.length === 0 ? (
                <section className="tutorial-management-empty motion-card">
                    <img src="/brand/illustrations/notebook.jpg" alt="" />
                    <div>
                        <h2>No tutorials yet</h2>
                        <p>Set up a course, schedule and venue, then publish when you are ready.</p>
                        <div className="tutorial-management-empty__steps" aria-label="Getting started">
                            <span><b>1</b> Add course, day and room</span>
                            <span><b>2</b> Set price and seats</span>
                            <span><b>3</b> Share the published tutorial</span>
                        </div>
                        <Link className="tm-button tm-button--primary" to="/tutor/create">Create tutorial</Link>
                    </div>
                </section>
            ) : visible.length === 0 ? (
                <EmptyState title="No matching tutorials" message="Try a different title, course code or status." />
            ) : (
                <div className="tutorial-management-list">
                    {visible.map((tutorial) => (
                        <button
                            className="tutorial-management-card motion-card"
                            type="button"
                            key={tutorial.id}
                            onClick={() => openTutorial(tutorial)}
                        >
                            <span className={`tutorial-management-status tutorial-management-status--${tutorial.status}`}>
                                {statusLabel(tutorial.status)}
                            </span>
                            <div>
                                <span className="tutorial-management-course">{tutorial.courseCode || 'Course not specified'}</span>
                                <h2>{tutorial.title}</h2>
                                <p>{formatSchedule(tutorial.scheduleSlots)}</p>
                            </div>
                            <strong>{formatNaira(tutorial.priceKobo) || 'Price unavailable'}</strong>
                        </button>
                    ))}
                </div>
            )}

            {selected && (
                <TutorialDialog
                    tutorial={selected}
                    enrolmentCount={enrolmentCount}
                    remainingCapacity={remainingCapacity}
                    countAvailability={countAvailability}
                    availabilityLoading={availabilityLoading}
                    busy={busy}
                    error={actionError}
                    notice={notice}
                    payoutRequired={payoutRequired}
                    onClose={() => setSelectedId(null)}
                    onEdit={(id) => navigate(`/tutor/create?id=${encodeURIComponent(id)}`)}
                    onShare={shareTutorial}
                    onPublish={publishSelected}
                    onCloseTutorial={closeSelected}
                />
            )}
        </section>
    )
}
