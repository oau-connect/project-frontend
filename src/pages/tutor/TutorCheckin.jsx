import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { EmptyState, InlineErrorState } from '../../components/AsyncState'
import IconButton from '../../components/IconButton'
import { useAsyncResource } from '../../hooks/useAsyncResource'
import { checkinService } from '../../services/checkin.js'
import { tutorialService } from '../../services/tutorials.js'
import './TutorCheckin.css'

const checkinMessages = {
    INVALID_CODE: ['Invalid pass', 'This pass could not be verified. Ask the student to open their current OAU Connect pass.'],
    NOT_YOUR_TUTORIAL: ['Tutorial unavailable', 'This tutorial is not available for check-in from your account.'],
    NOT_ENROLLED: ['Not enrolled', 'The student does not have an active enrolment in this tutorial.'],
    EXPIRED: ['Access expired', 'The student’s access to this tutorial has expired.'],
    ALREADY_CHECKED_IN: ['Already checked in', 'Attendance has already been recorded for this student today.'],
}

function useOnlineStatus() {
    const [online, setOnline] = useState(() => globalThis.navigator?.onLine ?? true)

    useEffect(() => {
        const update = () => setOnline(globalThis.navigator?.onLine ?? true)
        globalThis.addEventListener?.('online', update)
        globalThis.addEventListener?.('offline', update)
        return () => {
            globalThis.removeEventListener?.('online', update)
            globalThis.removeEventListener?.('offline', update)
        }
    }, [])

    return online
}

function useTutorTutorials() {
    const loadTutorials = useCallback((signal) => tutorialService.listMine({ signal }), [])
    return useAsyncResource(loadTutorials)
}

function TutorialSelect({ tutorials, selectedId, onChange, disabled = false }) {
    if (!tutorials.length) return null

    return (
        <label className="tc-tutorial-select">
            <span>Tutorial</span>
            <select
                aria-label="Select tutorial"
                value={selectedId}
                disabled={disabled}
                onChange={(event) => onChange(event.target.value)}
            >
                {tutorials.map((tutorial) => (
                    <option key={tutorial.id} value={tutorial.id}>{tutorial.title}</option>
                ))}
            </select>
        </label>
    )
}

function tutorialSelection(resource, retry, tutorials, selectedId, onChange) {
    if (resource.status === 'loading') {
        return <p className="tc-feedback" role="status">Loading your tutorials…</p>
    }
    if (resource.status === 'error') {
        return <InlineErrorState message={resource.error?.message} onRetry={retry} />
    }
    if (!tutorials.length) {
        return (
            <EmptyState
                title="No tutorials available"
                message="Create a tutorial before starting attendance check-in."
                action={<Link className="tf-primary" to="/tutor/create">Create tutorial</Link>}
            />
        )
    }
    return <TutorialSelect tutorials={tutorials} selectedId={selectedId} onChange={onChange} />
}

function cameraErrorMessage(error) {
    if (['NotAllowedError', 'PermissionDeniedError', 'SecurityError'].includes(error?.name)) {
        return 'Camera permission was denied. Allow camera access in your browser settings, or use manual student-code entry.'
    }
    if (['NotFoundError', 'DevicesNotFoundError', 'OverconstrainedError'].includes(error?.name)) {
        return 'No usable camera is available on this device. Use manual student-code entry instead.'
    }
    return error?.message || 'The camera could not be started. You can use manual student-code entry instead.'
}

function CheckinOutcome({ result }) {
    if (!result) return null
    const [title, message] = result.allowed
        ? ['Attendance recorded', 'The backend confirmed this student’s check-in.']
        : checkinMessages[result.reason] || ['Check-in not accepted', 'The backend did not accept this check-in.']
    const student = result.student

    return (
        <section className={`tc-outcome ${result.allowed ? 'tc-outcome--success' : 'tc-outcome--rejected'}`} role="status">
            <span className="tc-outcome-mark" aria-hidden="true">{result.allowed ? '✓' : '!'}</span>
            <div>
                <h2>{title}</h2>
                <p>{message}</p>
                {student && (
                    <p className="tc-outcome-student">
                        {student.name}
                        {student.level ? ` · ${student.level} level` : ''}
                        {student.department ? ` · ${student.department}` : ''}
                    </p>
                )}
            </div>
        </section>
    )
}

function TutorialPicker({ tutorials, selectedId, selectTutorial }) {
    return (
        <div className="tc-tutorial-picker">
            {tutorialSelection(
                tutorials.resource,
                tutorials.retry,
                tutorials.items,
                selectedId,
                selectTutorial,
            )}
        </div>
    )
}

export function TutorScannerExperience() {
    const tutorialsResource = useTutorTutorials()
    const tutorials = useMemo(() => tutorialsResource.data || [], [tutorialsResource.data])
    const [searchParams, setSearchParams] = useSearchParams()
    const selectedId = searchParams.get('tutorialId') || ''
    const selectedTutorial = tutorials.find(({ id }) => id === selectedId)
    const videoRef = useRef(null)
    const controlsRef = useRef(null)
    const readerRef = useRef(null)
    const readerTypeRef = useRef(null)
    const operationRef = useRef(0)
    const submissionLock = useRef(false)
    const navigate = useNavigate()
    const online = useOnlineStatus()
    const [cameraState, setCameraState] = useState('idle')
    const [cameraError, setCameraError] = useState('')
    const [cameraNotice, setCameraNotice] = useState('')
    const [devices, setDevices] = useState([])
    const [cameraId, setCameraId] = useState('')

    useEffect(() => {
        if (tutorialsResource.status !== 'success') return
        if (tutorials.some(({ id }) => id === selectedId)) return
        setSearchParams(tutorials[0] ? { tutorialId: tutorials[0].id } : {}, { replace: true })
    }, [selectedId, setSearchParams, tutorials, tutorialsResource.status])

    const stopCamera = useCallback((updateState = true) => {
        operationRef.current += 1
        controlsRef.current?.stop()
        controlsRef.current = null
        const stream = videoRef.current?.srcObject
        stream?.getTracks?.().forEach((track) => track.stop())
        if (videoRef.current) videoRef.current.srcObject = null
        if (updateState) setCameraState('idle')
    }, [])

    useEffect(() => () => stopCamera(false), [stopCamera])

    async function submitCode(code) {
        if (!selectedId || submissionLock.current || !online) return
        submissionLock.current = true
        stopCamera()
        setCameraState('submitting')
        try {
            const result = await checkinService.checkinWithCode({ code, tutorialId: selectedId })
            navigate('/tutor/result', { state: { result, tutorialId: selectedId, tutorialTitle: selectedTutorial?.title } })
        } catch (error) {
            navigate('/tutor/result', {
                state: {
                    error: error?.message || 'The check-in could not be confirmed.',
                    tutorialId: selectedId,
                    tutorialTitle: selectedTutorial?.title,
                    networkFailure: error?.kind === 'network',
                },
            })
        }
    }

    async function startCamera(deviceId) {
        if (!selectedId || !online) return
        if (!globalThis.navigator?.mediaDevices?.getUserMedia || !videoRef.current) {
            setCameraError('Camera access is unavailable in this browser. Use manual student-code entry instead.')
            setCameraState('error')
            return
        }

        const operation = ++operationRef.current
        controlsRef.current?.stop()
        controlsRef.current = null
        videoRef.current.srcObject?.getTracks?.().forEach((track) => track.stop())
        videoRef.current.srcObject = null
        setCameraError('')
        setCameraNotice('')
        setCameraState('starting')

        try {
            const readerType = readerTypeRef.current || (
                readerTypeRef.current = (await import('@zxing/browser')).BrowserQRCodeReader
            )
            if (operation !== operationRef.current) return
            const reader = readerRef.current || (readerRef.current = new readerType())
            const video = videoRef.current
            const constraints = {
                audio: false,
                video: deviceId
                    ? { deviceId: { exact: deviceId } }
                    : { facingMode: { ideal: 'environment' } },
            }
            const controls = await reader.decodeFromConstraints(
                constraints,
                video,
                (result) => {
                    if (!result || submissionLock.current || operation !== operationRef.current) return
                    const code = result.getText()
                    if (code) void submitCode(code)
                },
            )
            if (operation !== operationRef.current) {
                controls.stop()
                return
            }
            controlsRef.current = controls
            setCameraState('active')
            try {
                const available = await readerType.listVideoInputDevices()
                setDevices(available)
                const activeDeviceId = video.srcObject?.getVideoTracks?.()[0]?.getSettings?.().deviceId
                const activeDevice = available.find(({ deviceId: id }) => id === activeDeviceId)
                const rearCamera = available.find(({ label }) => /back|rear|environment/i.test(label))
                setCameraId(activeDevice?.deviceId || rearCamera?.deviceId || available[0]?.deviceId || '')
            } catch {
                setDevices([])
                setCameraNotice('Camera scanning is active, but the camera switcher could not be loaded.')
            }
        } catch (error) {
            if (operation === operationRef.current) {
                setCameraError(cameraErrorMessage(error))
                setCameraState('error')
            }
        }
    }

    function selectTutorial(id) {
        stopCamera()
        setCameraError('')
        setSearchParams(id ? { tutorialId: id } : {})
    }

    function cameraSelectionChanged(event) {
        const id = event.target.value
        setCameraId(id)
        if (id) void startCamera(id)
    }

    const cameraLabel = cameraState === 'active'
        ? 'Camera ready · point at the student’s pass'
        : cameraState === 'starting'
            ? 'Starting camera…'
            : cameraState === 'submitting'
                ? 'Verifying check-in…'
                : 'Camera off'

    return (
        <section className="tf-scanner tf-check-page tc-scanner" aria-label="Tutor QR check-in">
            <div className="tf-camera">
                <video
                    ref={videoRef}
                    className={cameraState === 'active' || cameraState === 'starting' ? '' : 'tc-video-hidden'}
                    autoPlay
                    muted
                    playsInline
                    aria-label="Live camera preview"
                />
                {cameraState === 'active' || cameraState === 'starting' ? (
                    null
                ) : <img src="/brand/photos/students-duo.jpg" alt="" />}
                <div className="tf-camera-top">
                    <IconButton
                        label="Go back"
                        size="sm"
                        onClick={() => navigate(-1)}
                    >
                        <img className="tf-icon" src="/brand/icons/chevron-left.svg" alt="" />
                    </IconButton>
                    <span>{cameraLabel}</span>
                    <label className="tc-camera-control">
                        <span className="visually-hidden">Select camera</span>
                        <select
                            aria-label="Select camera"
                            value={cameraId}
                            onChange={cameraSelectionChanged}
                            disabled={devices.length < 2 || cameraState !== 'active'}
                        >
                            {devices.length > 1
                                ? devices.map((device, index) => (
                                    <option key={device.deviceId} value={device.deviceId}>
                                        {device.label || `Camera ${index + 1}`}
                                    </option>
                                ))
                                : <option value="">Camera</option>}
                        </select>
                    </label>
                </div>
                <div className="tf-frame" aria-hidden="true"><i /><i /><i /><i /></div>
                <span className="tf-camera-label" aria-live="polite">{cameraLabel}</span>
            </div>

            <aside className="tf-scan-panel">
                <div className="tf-mobile-scanner-copy">
                    <h2>Point at a student’s pass</h2>
                    <p>Attendance is recorded only when the backend verifies the pass and enrolment.</p>
                </div>

                <TutorialPicker
                    tutorials={{
                        resource: tutorialsResource,
                        retry: tutorialsResource.retry,
                        items: tutorials,
                    }}
                    selectedId={selectedId}
                    selectTutorial={selectTutorial}
                />

                <div className="tf-desktop-scanner-status">
                    <h2>Check-in scanner</h2>
                    <p>{cameraLabel}</p>
                    {cameraError && <p className="tc-feedback tc-feedback--error" role="alert">{cameraError}</p>}
                    {cameraNotice && <p className="tc-feedback" role="status">{cameraNotice}</p>}
                    {!online && <p className="tc-feedback tc-feedback--error" role="alert">You’re offline. Reconnect before scanning a pass.</p>}
                    {devices.length > 1 && cameraState === 'active' && (
                        <label className="tc-desktop-camera-select">
                            Camera
                            <select aria-label="Select camera" value={cameraId} onChange={cameraSelectionChanged}>
                                {devices.map((device, index) => (
                                    <option key={device.deviceId} value={device.deviceId}>
                                        {device.label || `Camera ${index + 1}`}
                                    </option>
                                ))}
                            </select>
                        </label>
                    )}
                    <div className="tf-row">
                        {cameraState === 'active' ? (
                            <button className="tf-outline" type="button" onClick={() => stopCamera()}>Stop camera</button>
                        ) : (
                            <button
                                className="tf-primary"
                                type="button"
                                disabled={!selectedId || cameraState === 'starting' || cameraState === 'submitting' || !online}
                                onClick={() => void startCamera(cameraId || undefined)}
                            >
                                {cameraState === 'starting' ? 'Starting…' : cameraState === 'submitting' ? 'Verifying…' : 'Start camera'}
                            </button>
                        )}
                    </div>
                </div>

                {cameraError && <p className="tc-feedback tc-feedback--error tc-mobile-error" role="alert">{cameraError}</p>}
                {!online && <p className="tc-feedback tc-feedback--error tc-mobile-error" role="alert">You’re offline. Reconnect before scanning a pass.</p>}
                {cameraState === 'error' && (
                    <button className="tf-outline" type="button" onClick={() => void startCamera(cameraId || undefined)} disabled={!online}>
                        Try camera again
                    </button>
                )}
                {cameraState === 'idle' && (
                    <button className="tf-primary tc-mobile-start" type="button" onClick={() => void startCamera(cameraId || undefined)} disabled={!selectedId || !online}>
                        Start camera
                    </button>
                )}
                {cameraState === 'active' && (
                    <button className="tf-outline tc-mobile-stop" type="button" onClick={() => stopCamera()}>
                        Stop camera
                    </button>
                )}
                {cameraNotice && <p className="tc-feedback tc-mobile-error" role="status">{cameraNotice}</p>}
                <Link
                    className="tf-outline tf-manual-link"
                    to={`/tutor/manual${selectedId ? `?tutorialId=${encodeURIComponent(selectedId)}` : ''}`}
                >
                    Enter student code manually
                </Link>
                {selectedId && (
                    <Link className="tc-roster-link" to={`/tutor/participants?id=${encodeURIComponent(selectedId)}`}>
                        View participants and today’s attendance
                    </Link>
                )}
            </aside>
        </section>
    )
}

function ResultPage() {
    const location = useLocation()
    const navigate = useNavigate()
    const { error, networkFailure, result, tutorialId, tutorialTitle } = location.state || {}

    return (
        <section className="tf-check-page tc-result-page">
            <header className="tc-subpage-header">
                <IconButton label="Go back" onClick={() => navigate(-1)}>‹</IconButton>
                <span>Check-in result</span>
            </header>
            <div className="tf-result">
                <img src="/brand/photos/students-duo.jpg" alt="" />
                {tutorialTitle && <p className="tc-result-tutorial">{tutorialTitle}</p>}
                {result ? (
                    <CheckinOutcome result={result} />
                ) : error ? (
                    <section className="tc-outcome tc-outcome--rejected" role="alert">
                        <span className="tc-outcome-mark" aria-hidden="true">!</span>
                        <div>
                            <h2>{networkFailure ? 'Connection problem' : 'Check-in not confirmed'}</h2>
                            <p>{networkFailure
                                ? 'The server could not be reached. The check-in may have been received; check the participant list before trying again.'
                                : error}</p>
                        </div>
                    </section>
                ) : (
                    <EmptyState
                        title="No recent check-in result"
                        message="Results are shown immediately after the backend responds."
                    />
                )}
                <div className="tc-result-actions">
                    <button
                        className="tf-primary"
                        type="button"
                        onClick={() => navigate(`/tutor/scanner${tutorialId ? `?tutorialId=${encodeURIComponent(tutorialId)}` : ''}`)}
                    >
                        Scan another pass
                    </button>
                    {tutorialId && (
                        <Link className="tf-outline" to={`/tutor/participants?id=${encodeURIComponent(tutorialId)}`}>
                            View participants
                        </Link>
                    )}
                </div>
            </div>
        </section>
    )
}

export function TutorCheckinResult() {
    return <ResultPage />
}

export function TutorManualExperience() {
    const tutorialsResource = useTutorTutorials()
    const tutorials = useMemo(() => tutorialsResource.data || [], [tutorialsResource.data])
    const [searchParams, setSearchParams] = useSearchParams()
    const selectedId = searchParams.get('tutorialId') || ''
    const selectedTutorial = tutorials.find(({ id }) => id === selectedId)
    const [studentCode, setStudentCode] = useState('')
    const [busy, setBusy] = useState(false)
    const navigate = useNavigate()
    const online = useOnlineStatus()

    useEffect(() => {
        if (tutorialsResource.status !== 'success') return
        if (tutorials.some(({ id }) => id === selectedId)) return
        setSearchParams(tutorials[0] ? { tutorialId: tutorials[0].id } : {}, { replace: true })
    }, [selectedId, setSearchParams, tutorials, tutorialsResource.status])

    async function submit(event) {
        event.preventDefault()
        if (!selectedId || !studentCode.trim() || busy || !online) return
        setBusy(true)
        try {
            const result = await checkinService.checkinManually({
                studentCode: studentCode.trim(),
                tutorialId: selectedId,
            })
            navigate('/tutor/result', { state: { result, tutorialId: selectedId, tutorialTitle: selectedTutorial?.title } })
        } catch (requestError) {
            navigate('/tutor/result', {
                state: {
                    error: requestError?.message || 'The check-in could not be confirmed.',
                    tutorialId: selectedId,
                    tutorialTitle: selectedTutorial?.title,
                    networkFailure: requestError?.kind === 'network',
                },
            })
        } finally {
            setBusy(false)
        }
    }

    return (
        <section className="tf-check-page tf-manual tc-manual-page">
            <header className="tc-subpage-header tc-manual-back">
                <IconButton label="Go back" onClick={() => navigate(-1)}>‹</IconButton>
            </header>
            <header className="tf-manual-title">
                <h2>Check in manually</h2>
                <p>Enter the student code shown on their OAU Connect pass.</p>
            </header>
            <TutorialPicker
                tutorials={{
                    resource: tutorialsResource,
                    retry: tutorialsResource.retry,
                    items: tutorials,
                }}
                selectedId={selectedId}
                selectTutorial={(id) => setSearchParams(id ? { tutorialId: id } : {})}
            />
            {!online && <p className="tc-feedback tc-feedback--error" role="alert">You’re offline. Reconnect before recording attendance.</p>}
            <form className="tf-edit tc-manual-form" onSubmit={(event) => void submit(event)}>
                <label htmlFor="manual-student-code">Student code</label>
                <input
                    id="manual-student-code"
                    name="studentCode"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck="false"
                    value={studentCode}
                    onChange={(event) => setStudentCode(event.target.value)}
                    placeholder="Enter student code"
                    required
                />
                <button className="tf-primary" type="submit" disabled={!selectedId || !online || busy}>
                    {busy ? 'Verifying…' : 'Verify and check in'}
                </button>
            </form>
            {selectedId && (
                <Link className="tc-roster-link" to={`/tutor/participants?id=${encodeURIComponent(selectedId)}`}>
                    Search the active participant list instead
                </Link>
            )}
        </section>
    )
}

function formatAttendanceTime(value) {
    const date = new Date(value)
    if (!Number.isFinite(date.getTime())) return 'Time unavailable'
    return new Intl.DateTimeFormat('en-NG', {
        dateStyle: 'medium',
        timeStyle: 'short',
        timeZone: 'Africa/Lagos',
    }).format(date)
}

function ParticipantRoster({ tutorialId, tutorialTitle }) {
    const online = useOnlineStatus()
    const loadParticipants = useCallback(
        (signal) => checkinService.getParticipants(tutorialId, { signal }),
        [tutorialId],
    )
    const resource = useAsyncResource(loadParticipants)
    const [search, setSearch] = useState('')
    const [busyStudentId, setBusyStudentId] = useState('')
    const [actionError, setActionError] = useState('')
    const navigate = useNavigate()
    const roster = resource.data
    const visibleParticipants = useMemo(() => {
        if (!roster) return []
        const query = search.trim().toLowerCase()
        if (!query) return roster.participants
        return roster.participants.filter((participant) =>
            `${participant.fullName} ${participant.studentCode || ''}`.toLowerCase().includes(query))
    }, [roster, search])

    async function checkInParticipant(participant) {
        if (busyStudentId || !online) return
        setBusyStudentId(participant.studentId)
        setActionError('')
        try {
            const result = await checkinService.checkinManually({
                studentId: participant.studentId,
                tutorialId,
            })
            navigate('/tutor/result', { state: { result, tutorialId, tutorialTitle } })
        } catch (error) {
            setActionError(error?.message || 'The check-in could not be confirmed.')
        } finally {
            setBusyStudentId('')
        }
    }

    if (resource.status === 'loading') {
        return <div className="tc-roster-loading" role="status" aria-busy="true">Loading participants…</div>
    }
    if (resource.status === 'error') {
        return <InlineErrorState message={resource.error?.message} onRetry={resource.retry} />
    }
    if (!roster) return null

    return (
        <section className="tc-roster">
            <div className="tu-metrics tu-participant-metrics tc-roster-metrics" aria-label="Attendance summary">
                <div><strong>{roster.totalEnrolled}</strong><span>Active students</span></div>
                <div><strong>{roster.checkedInToday}</strong><span>Checked in today · {roster.attendanceDate}</span></div>
                <div><strong>{roster.absentToday}</strong><span>Not checked in today</span></div>
            </div>
            {actionError && <p className="tc-feedback tc-feedback--error" role="alert">{actionError}</p>}
            {!online && <p className="tc-feedback tc-feedback--error" role="alert">You’re offline. Attendance actions are unavailable.</p>}
            <label className="tf-search tc-search">
                <span className="visually-hidden">Search by name or student code</span>
                <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search name or student code"
                />
            </label>
            {!roster.participants.length ? (
                <EmptyState title="No active students" message="This tutorial has no active enrolments to display." />
            ) : !visibleParticipants.length ? (
                <EmptyState title="No matching students" message="Try a different name or student code." />
            ) : (
                <div className="tc-participant-list">
                    {visibleParticipants.map((participant) => (
                        <article className="tf-person tc-participant" key={participant.studentId}>
                            <span className="tf-avatar" aria-hidden="true">{participant.fullName.slice(0, 1).toUpperCase()}</span>
                            <div className="tc-participant-details">
                                <strong>{participant.fullName}</strong>
                                <small>
                                    {participant.studentCode || 'Student code not available'}
                                    {participant.level ? ` · ${participant.level} level` : ''}
                                    {participant.department ? ` · ${participant.department}` : ''}
                                </small>
                                <span className={`tc-attendance tc-attendance--${participant.attendanceStatus}`}>
                                    {participant.attendanceStatus === 'checked_in' ? 'Checked in today' : 'Not checked in today'}
                                </span>
                                {participant.attendanceHistory.length > 0 && (
                                    <details className="tc-history">
                                        <summary>Recent attendance ({participant.attendanceHistory.length})</summary>
                                        <ul>
                                            {participant.attendanceHistory.map((entry, index) => (
                                                <li key={`${entry.createdAt}-${index}`}>
                                                    {formatAttendanceTime(entry.createdAt)} · {entry.method}
                                                </li>
                                            ))}
                                        </ul>
                                    </details>
                                )}
                            </div>
                            <button
                                type="button"
                                className={participant.attendanceStatus === 'checked_in' ? 'tc-already-checked' : ''}
                                disabled={busyStudentId !== '' || !online || participant.attendanceStatus === 'checked_in'}
                                onClick={() => void checkInParticipant(participant)}
                            >
                                {busyStudentId === participant.studentId
                                    ? 'Verifying…'
                                    : participant.attendanceStatus === 'checked_in'
                                        ? 'Checked in'
                                        : 'Check in'}
                            </button>
                        </article>
                    ))}
                </div>
            )}
        </section>
    )
}

export function TutorParticipantsExperience() {
    const tutorialsResource = useTutorTutorials()
    const tutorials = useMemo(() => tutorialsResource.data || [], [tutorialsResource.data])
    const [searchParams, setSearchParams] = useSearchParams()
    const navigate = useNavigate()
    const selectedId = searchParams.get('id') || ''
    const selectedTutorial = tutorials.find(({ id }) => id === selectedId)

    useEffect(() => {
        if (tutorialsResource.status !== 'success') return
        if (tutorials.some(({ id }) => id === selectedId)) return
        setSearchParams(tutorials[0] ? { id: tutorials[0].id } : {}, { replace: true })
    }, [selectedId, setSearchParams, tutorials, tutorialsResource.status])

    return (
        <section className="tf-check-page tc-participants-page">
            <header className="tc-subpage-header">
                <IconButton label="Go back" onClick={() => navigate(-1)}>‹</IconButton>
                <span>Participants</span>
            </header>
            <header className="tc-page-heading">
                <h1>Participants</h1>
                <p>Active enrolments and attendance for your tutorials.</p>
            </header>
            <TutorialPicker
                tutorials={{
                    resource: tutorialsResource,
                    retry: tutorialsResource.retry,
                    items: tutorials,
                }}
                selectedId={selectedId}
                selectTutorial={(id) => setSearchParams(id ? { id } : {})}
            />
            {selectedTutorial && (
                <>
                    <div className="tc-roster-heading">
                        <h2>{selectedTutorial.title}</h2>
                        <Link className="tf-outline" to={`/tutor/scanner?tutorialId=${encodeURIComponent(selectedId)}`}>
                            Open scanner
                        </Link>
                    </div>
                    <ParticipantRoster
                        key={selectedId}
                        tutorialId={selectedId}
                        tutorialTitle={selectedTutorial.title}
                    />
                </>
            )}
        </section>
    )
}
