import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ErrorState, LoadingState } from '../../components/AsyncState'
import IconButton from '../../components/IconButton'
import { useAsyncResource } from '../../hooks/useAsyncResource'
import { useAuth } from '../../context/useAuth'
import { tutorialService } from '../../services/tutorials.js'
import { buildTutorialPayload, validateTutorialForm } from '../../utils/tutorialPayload.js'
import { formatNaira } from '../../utils/tutorialCalendar.js'
import './TutorialForm.css'

const days = [
    { value: '0', label: 'Sunday' },
    { value: '1', label: 'Monday' },
    { value: '2', label: 'Tuesday' },
    { value: '3', label: 'Wednesday' },
    { value: '4', label: 'Thursday' },
    { value: '5', label: 'Friday' },
    { value: '6', label: 'Saturday' },
]

const times = Array.from({ length: 48 }, (_, index) =>
    `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`,
)
const defaultCover = '/brand/photos/tutor-whiteboard.jpg'
const blankSlot = () => ({ dayOfWeek: '', startTime: '', endTime: '', location: '' })
const emptyForm = {
    title: '',
    description: '',
    courseCode: '',
    tutorialType: 'free',
    priceNaira: '0',
    billingPeriodDays: '',
    capacity: '',
    scheduleSlots: [],
}

function icon(name) {
    return <img className="ct-icon" src={`/brand/icons/${name}.svg`} alt="" />
}

function displayPrice(form) {
    if (form.tutorialType === 'free') return 'Free'
    return formatNaira(Math.round(Number(form.priceNaira) * 100)) || 'Set price'
}

function getValidationMessages(error) {
    const fields = error?.details?.fields
    if (!Array.isArray(fields)) return []

    return fields.map(({ path, message }) => {
        const [field, index, nestedField] = String(path || '').split('.')
        const labels = {
            title: 'Title',
            description: 'Description',
            course_code: 'Course',
            price_kobo: 'Price',
            billing_period_days: 'Access period',
            capacity: 'Capacity',
            day_of_week: 'Day',
            start_time: 'Start time',
            end_time: 'End time',
            location: 'Venue',
            schedule_slots: 'Schedule',
        }
        const label = field === 'schedule_slots' && /^\d+$/.test(index || '')
            ? `Schedule ${Number(index) + 1} ${labels[nestedField] || ''}`.trim()
            : labels[field] || field
        return `${label}: ${message}`
    })
}

function scheduleLabel(slots) {
    if (!slots.length) return 'Add weekly schedule'
    const format = (slot) => {
        const day = days.find((item) => item.value === slot.dayOfWeek)?.label
        if (!day || !slot.startTime || !slot.endTime) return 'Complete schedule'
        return `${day.slice(0, 3)} · ${slot.startTime}–${slot.endTime}`
    }
    return slots.length === 1
        ? format(slots[0])
        : `${format(slots[0])} + ${slots.length - 1} more`
}

function Field({ iconName, label, value, note, onClick }) {
    return (
        <button type="button" className="ct-field motion-button" onClick={onClick}>
            {icon(iconName)}
            <span className="ct-label">{label}{note && <small>{note}</small>}</span>
            <span className="ct-value">{value}</span>
            {icon('chevron-right')}
        </button>
    )
}

function Preview({ form, user }) {
    const slot = form.scheduleSlots.find((item) => item.dayOfWeek && item.startTime && item.endTime)
    const day = days.find((item) => item.value === slot?.dayOfWeek)?.label
    const tutorName = user?.name || user?.fullName || 'Your tutor profile'

    return (
        <article className="ct-preview-card motion-card">
            <div className="ct-banner">
                <small>{slot && day ? `${day}s · ${slot.startTime}` : 'Weekly schedule not set'}</small>
                <h2>{form.courseCode || 'Course not selected'}</h2>
            </div>
            <div className="ct-preview-body">
                <h3>{form.title.trim() || 'Tutorial title'}</h3>
                {form.description.trim() && <p className="ct-preview-description">{form.description}</p>}
                <p className="ct-tutor">
                    <span>{tutorName.trim().charAt(0).toUpperCase() || 'T'}</span>
                    {tutorName}
                </p>
                <p>
                    {slot?.startTime && slot?.endTime
                        ? `${slot.startTime}–${slot.endTime}`
                        : 'Time not set'}
                    {' · '}
                    {slot?.location || 'Venue not set'}
                </p>
                <footer>
                    <strong>{displayPrice(form)}</strong>
                    <span>{form.capacity ? `${form.capacity} seats` : 'Unlimited seats'}</span>
                </footer>
            </div>
        </article>
    )
}

function fromTutorial(tutorial) {
    return {
        title: tutorial.title || '',
        description: tutorial.description || '',
        courseCode: tutorial.courseCode || '',
        tutorialType: tutorial.priceKobo > 0 ? 'paid' : 'free',
        priceNaira: String((tutorial.priceKobo || 0) / 100),
        billingPeriodDays: String(tutorial.billingPeriodDays || ''),
        capacity: tutorial.capacity === null ? '' : String(tutorial.capacity ?? ''),
        scheduleSlots: (tutorial.scheduleSlots || []).map((slot) => ({
            dayOfWeek: String(slot.dayOfWeek),
            startTime: slot.startTime || '',
            endTime: slot.endTime || '',
            location: slot.location || '',
        })),
    }
}

export default function TutorialForm() {
    const [searchParams] = useSearchParams()
    const tutorialId = searchParams.get('id')
    const loadTutorials = useCallback((signal) => tutorialService.listMine({ signal }), [])
    const resource = useAsyncResource(loadTutorials)

    if (resource.status === 'loading') {
        return <LoadingState label="Loading your tutorials" variant="content" />
    }
    if (resource.status === 'error') {
        return (
            <ErrorState
                title="Your tutorials could not be loaded"
                message={resource.error?.message}
                onRetry={resource.retry}
            />
        )
    }

    const tutorials = resource.data
    if (tutorialId) {
        const tutorial = tutorials.find((item) => item.id === tutorialId)
        if (!tutorial) {
            return <ErrorState title="Tutorial unavailable" message="This tutorial could not be found in your account." />
        }
        return <TutorialEditor key={tutorial.id} initialTutorial={tutorial} initialTutorials={tutorials} />
    }

    return <TutorialEditor key="new-tutorial" initialTutorials={tutorials} />
}

function TutorialEditor({ initialTutorial = null, initialTutorials }) {
    const navigate = useNavigate()
    const { user } = useAuth()
    const [form, setForm] = useState(() => initialTutorial ? fromTutorial(initialTutorial) : emptyForm)
    const [tutorial, setTutorial] = useState(initialTutorial)
    const [tutorials, setTutorials] = useState(initialTutorials)
    const [editor, setEditor] = useState('')
    const [activeSlot, setActiveSlot] = useState(0)
    const [customCourse, setCustomCourse] = useState('')
    const [capacitySpecific, setCapacitySpecific] = useState(Boolean(initialTutorial?.capacity))
    const [error, setError] = useState('')
    const [fieldErrors, setFieldErrors] = useState([])
    const [notice, setNotice] = useState('')
    const [saving, setSaving] = useState(false)
    const [payoutRequired, setPayoutRequired] = useState(false)
    const dialogRef = useRef(null)

    const courses = useMemo(() => [...new Set(
        [...tutorials.map((item) => item.courseCode), form.courseCode].filter(Boolean),
    )].sort((a, b) => a.localeCompare(b)), [tutorials, form.courseCode])
    const drafts = tutorials.filter((item) => item.status === 'draft')
    const currentSlot = form.scheduleSlots[activeSlot] || blankSlot()
    const canPublish = !tutorial || tutorial.status === 'draft'

    useEffect(() => {
        const dialog = dialogRef.current
        if (!dialog) return
        if (editor && !dialog.open) dialog.showModal()
        if (!editor && dialog.open) dialog.close()
        if (editor && dialog.open) {
            dialog.querySelector('input, select, textarea, button:not([disabled])')?.focus()
        }
    }, [editor])

    function update(key, value) {
        setForm((current) => ({ ...current, [key]: value }))
        setError('')
        setFieldErrors([])
        setNotice('')
        setPayoutRequired(false)
    }

    function updateSlot(index, key, value) {
        setForm((current) => ({
            ...current,
            scheduleSlots: current.scheduleSlots.map((slot, slotIndex) =>
                slotIndex === index ? { ...slot, [key]: value } : slot),
        }))
        setError('')
        setFieldErrors([])
        setNotice('')
    }

    function ensureSchedule() {
        if (!form.scheduleSlots.length) {
            setForm((current) => ({ ...current, scheduleSlots: [blankSlot()] }))
            setActiveSlot(0)
        }
    }

    function openEditor(name) {
        setError('')
        setFieldErrors([])
        setNotice('')
        if (name === 'Day and time' || name === 'Room') ensureSchedule()
        setEditor(name)
    }

    function addSchedule() {
        setForm((current) => ({ ...current, scheduleSlots: [...current.scheduleSlots, blankSlot()] }))
        setActiveSlot(form.scheduleSlots.length)
    }

    function removeSchedule(index) {
        setForm((current) => ({
            ...current,
            scheduleSlots: current.scheduleSlots.filter((_, slotIndex) => slotIndex !== index),
        }))
        setActiveSlot((current) => Math.max(0, Math.min(current, form.scheduleSlots.length - 2)))
    }

    function applyCustomCourse() {
        const code = customCourse.trim().toUpperCase().replace(/\s+/g, ' ')
        if (!code || code.length > 30) {
            setError('Enter a course code of up to 30 characters.')
            return
        }
        update('courseCode', code)
        setCustomCourse('')
        setEditor('')
    }

    function setTutorialType(type) {
        update('tutorialType', type)
        if (type === 'free') {
            setForm((current) => ({ ...current, tutorialType: 'free', priceNaira: '0' }))
        } else if (Number(form.priceNaira) <= 0) {
            setForm((current) => ({ ...current, tutorialType: 'paid', priceNaira: '' }))
        }
    }

    function validate() {
        if (capacitySpecific && !form.capacity) return 'Enter a positive seat limit or choose unlimited seats.'
        return validateTutorialForm(form)
    }

    function upsertTutorial(saved) {
        setTutorial(saved)
        setTutorials((current) => [
            saved,
            ...current.filter((item) => item.id !== saved.id),
        ])
    }

    async function persistForm() {
        const message = validate()
        if (message) {
            setError(message)
            return null
        }
        const payload = buildTutorialPayload(form, Boolean(tutorial))
        const saved = tutorial
            ? await tutorialService.updateTutorial(tutorial.id, payload)
            : await tutorialService.createTutorial(payload)
        upsertTutorial(saved)
        return saved
    }

    async function saveDraft() {
        if (saving) return
        setSaving(true)
        setError('')
        setFieldErrors([])
        setNotice('')
        setPayoutRequired(false)
        try {
            const saved = await persistForm()
            if (!saved) return
            setNotice('Draft saved to your tutor account.')
            if (saved.status === 'draft') setEditor('My drafts')
        } catch (saveError) {
            setFieldErrors(getValidationMessages(saveError))
            setError(saveError?.message || 'Could not save this tutorial. Please try again.')
        } finally {
            setSaving(false)
        }
    }

    async function publishTutorial() {
        if (saving) return
        setSaving(true)
        setError('')
        setFieldErrors([])
        setNotice('')
        setPayoutRequired(false)
        let savedTutorial
        try {
            savedTutorial = await persistForm()
            if (!savedTutorial) return
            if (savedTutorial.status !== 'draft') {
                setError('Only a draft tutorial can be published from this form.')
                return
            }
            const published = await tutorialService.publishTutorial(savedTutorial.id)
            setTutorial(published)
            navigate(`/tutor/tutorials?manage=${encodeURIComponent(published.id)}`, { replace: true })
        } catch (publishError) {
            setFieldErrors(getValidationMessages(publishError))
            if (publishError?.code === 'PAYOUT_ACCOUNT_REQUIRED' && savedTutorial?.id) {
                setTutorial(savedTutorial)
                setPayoutRequired(true)
                setError('Add payout details before publishing this paid tutorial. Your draft is saved.')
            } else {
                setError(publishError?.message || 'Could not publish this tutorial. Please try again.')
            }
        } finally {
            setSaving(false)
        }
    }

    function loadDraft(draft) {
        setTutorial(draft)
        const draftForm = fromTutorial(draft)
        setForm(draftForm)
        setCapacitySpecific(Boolean(draftForm.capacity))
        setError('')
        setFieldErrors([])
        setNotice('')
        setPayoutRequired(false)
        setEditor('')
        navigate(`/tutor/create?id=${encodeURIComponent(draft.id)}`, { replace: true })
    }

    const courseValue = form.courseCode || 'Select course'
    const scheduleValue = scheduleLabel(form.scheduleSlots)
    const sessionsValue = form.scheduleSlots.length
        ? `${form.scheduleSlots.length} weekly ${form.scheduleSlots.length === 1 ? 'slot' : 'slots'}`
        : 'Set recurring weekly sessions'
    const capacityValue = form.capacity ? `${form.capacity} seats` : 'Unlimited'
    const pageTitle = tutorial ? (tutorial.status === 'draft' ? 'Edit draft' : 'Edit tutorial') : 'New tutorial'
    const saveLabel = tutorial?.status === 'draft' ? 'Save draft' : tutorial ? 'Save changes' : 'Save draft'

    return (
        <div className="ct-page motion-page">
            <div className="ct-left">
                <header className="ct-desktop-heading">
                    <h1>{pageTitle}</h1>
                    <p>Set up your tutorial details and preview the student view.</p>
                </header>

                <div className="ct-cover">
                    <img src={defaultCover} alt="" />
                    {!tutorial && (
                        <IconButton
                            className="ct-close"
                            label="Close tutorial editor"
                            onClick={() => navigate('/tutor/tutorials')}
                        >
                            ×
                        </IconButton>
                    )}
                    {tutorial && <span className={`ct-status ct-status--${tutorial.status}`}>{tutorial.status}</span>}
                    <button
                        type="button"
                        className="ct-change motion-button"
                        onClick={() => setNotice('Cover image changes are not supported yet. This brand cover is used for preview.')}
                    >
                        Change cover · unavailable
                    </button>
                </div>

                <div className="ct-sheet motion-bottom-sheet">
                    <label className="ct-title-label" htmlFor="ct-title">
                        <span>Title</span>
                        <small>{tutorial ? 'Edit tutorial' : 'New tutorial'}</small>
                    </label>
                    <input
                        id="ct-title"
                        className="ct-title"
                        maxLength={200}
                        placeholder="Tutorial title"
                        value={form.title}
                        onChange={(event) => update('title', event.target.value)}
                    />
                    <label className="ct-description-label" htmlFor="ct-description">Description</label>
                    <textarea
                        id="ct-description"
                        className="ct-description"
                        placeholder="Tell students what this tutorial covers."
                        value={form.description}
                        onChange={(event) => update('description', event.target.value)}
                    />

                    <p className="ct-section-label">Schedule</p>
                    <section className="ct-group">
                        <Field iconName="document" label="Course" value={courseValue} onClick={() => openEditor('Course')} />
                        <Field iconName="calendar" label="Day and time" value={scheduleValue} onClick={() => openEditor('Day and time')} />
                        <Field iconName="clock" label="Sessions" value={sessionsValue} onClick={() => openEditor('Sessions')} />
                        <Field
                            iconName="location"
                            label="Room"
                            value={form.scheduleSlots[0]?.location || 'Set room'}
                            onClick={() => openEditor('Room')}
                        />
                    </section>

                    <p className="ct-section-label">Tutorial type</p>
                    <section className="ct-type-selector" aria-label="Tutorial type">
                        <button
                            type="button"
                            className={form.tutorialType === 'free' ? 'active' : ''}
                            aria-pressed={form.tutorialType === 'free'}
                            onClick={() => setTutorialType('free')}
                        >
                            <strong>Free tutorial</strong>
                            <small>No payment required</small>
                        </button>
                        <button
                            type="button"
                            className={form.tutorialType === 'paid' ? 'active' : ''}
                            aria-pressed={form.tutorialType === 'paid'}
                            onClick={() => setTutorialType('paid')}
                        >
                            <strong>Paid tutorial</strong>
                            <small>Payment through checkout</small>
                        </button>
                    </section>

                    <p className="ct-section-label">Price and seats</p>
                    <section className="ct-group">
                        {form.tutorialType === 'paid' && (
                            <Field
                                iconName="cash"
                                label="Price per student"
                                note="Payment is confirmed by the backend"
                                value={displayPrice(form)}
                                onClick={() => openEditor('Price')}
                            />
                        )}
                        <Field iconName="seat" label="Seats" value={capacityValue} onClick={() => openEditor('Seats')} />
                    </section>

                    {error && (
                        <div role="alert" className="ct-error">
                            <p>{error}</p>
                            {fieldErrors.length > 0 && (
                                <ul>{fieldErrors.map((message, index) => <li key={`${index}-${message}`}>{message}</li>)}</ul>
                            )}
                        </div>
                    )}
                    {notice && <p role="status" className="ct-notice-inline">{notice}</p>}
                    {payoutRequired && tutorial?.id && (
                        <Link className="ct-payout-link" to={`/tutor/payout?tutorialId=${encodeURIComponent(tutorial.id)}`}>
                            Set up payout details
                        </Link>
                    )}
                </div>
            </div>

            <aside className="ct-right">
                <div className="ct-desktop-preview">
                    <p className="ct-section-label">Preview as a student</p>
                    <Preview form={form} user={user} />
                    <p className="ct-notice">
                        {icon('news')}
                        This preview updates from the current form values. Only backend-supported fields are saved.
                    </p>
                </div>
                <div className="ct-actions">
                    <button type="button" className="ct-drafts" onClick={() => openEditor('My drafts')}>
                        My drafts ({drafts.length})
                    </button>
                    <button type="button" className="ct-save motion-button" onClick={saveDraft} disabled={saving}>
                        {saving ? 'Saving…' : saveLabel}
                    </button>
                    {canPublish && (
                        <button type="button" className="ct-publish motion-button" onClick={publishTutorial} disabled={saving}>
                            {saving ? 'Saving…' : 'Publish tutorial'}
                        </button>
                    )}
                    <button type="button" className="ct-mobile-preview" onClick={() => openEditor('Preview as a student')}>
                        Preview as a student
                    </button>
                </div>
            </aside>

            <dialog
                ref={dialogRef}
                className="ct-dialog motion-dialog"
                aria-labelledby="ct-dialog-title"
                onCancel={() => setEditor('')}
                onClick={(event) => {
                    if (event.target === dialogRef.current) setEditor('')
                }}
            >
                <div className="ct-dialog-inner">
                    <header>
                        <h2 id="ct-dialog-title">{editor}</h2>
                        <IconButton label="Close dialog" size="sm" onClick={() => setEditor('')}>×</IconButton>
                    </header>

                    {editor === 'Course' && (
                        <>
                            {courses.length ? (
                                <label>
                                    Course
                                    <select value={form.courseCode} onChange={(event) => update('courseCode', event.target.value)}>
                                        <option value="">No course selected</option>
                                        {courses.map((course) => <option key={course} value={course}>{course}</option>)}
                                    </select>
                                </label>
                            ) : (
                                <p className="ct-dialog-help">No course codes are present in your saved tutorials. Enter one for this tutorial below.</p>
                            )}
                            <label>
                                Add a course code
                                <input
                                    value={customCourse}
                                    maxLength={30}
                                    placeholder="Enter a course code"
                                    onChange={(event) => setCustomCourse(event.target.value)}
                                />
                            </label>
                            <button type="button" className="ct-save" onClick={applyCustomCourse}>Use course code</button>
                            <p className="ct-dialog-help">Custom codes apply to this tutorial only; the backend has no course catalogue.</p>
                        </>
                    )}

                    {editor === 'Day and time' && (
                        <>
                            {form.scheduleSlots.length > 1 && (
                                <div className="ct-schedule-tabs" aria-label="Select schedule slot">
                                    {form.scheduleSlots.map((slot, index) => (
                                        <button
                                            type="button"
                                            key={`${slot.dayOfWeek}-${index}`}
                                            className={activeSlot === index ? 'active' : ''}
                                            onClick={() => setActiveSlot(index)}
                                        >
                                            Schedule {index + 1}
                                        </button>
                                    ))}
                                </div>
                            )}
                            <label>
                                Day
                                <select value={currentSlot.dayOfWeek} onChange={(event) => updateSlot(activeSlot, 'dayOfWeek', event.target.value)}>
                                    <option value="">Select a day</option>
                                    {days.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}
                                </select>
                            </label>
                            <label>
                                Start time
                                <select value={currentSlot.startTime} onChange={(event) => updateSlot(activeSlot, 'startTime', event.target.value)}>
                                    <option value="">Select a time</option>
                                    {times.map((time) => <option key={time} value={time}>{time}</option>)}
                                </select>
                            </label>
                            <label>
                                End time
                                <select value={currentSlot.endTime} onChange={(event) => updateSlot(activeSlot, 'endTime', event.target.value)}>
                                    <option value="">Select a time</option>
                                    {times.map((time) => <option key={time} value={time}>{time}</option>)}
                                </select>
                            </label>
                            <div className="ct-dialog-actions">
                                <button type="button" className="ct-save" onClick={addSchedule}>Add weekly slot</button>
                                {form.scheduleSlots.length > 0 && (
                                    <button type="button" className="ct-remove" onClick={() => removeSchedule(activeSlot)}>
                                        Remove this slot
                                    </button>
                                )}
                            </div>
                            <p className="ct-dialog-help">Schedules repeat weekly. Specific dates and semester week selection are not supported.</p>
                        </>
                    )}

                    {editor === 'Sessions' && (
                        <>
                            <div className="ct-recurring-note">
                                {icon('calendar')}
                                <div>
                                    <strong>Weekly recurring sessions</strong>
                                    <p>{form.scheduleSlots.length ? scheduleLabel(form.scheduleSlots) : 'Add a day and time to set your weekly schedule.'}</p>
                                </div>
                            </div>
                            <p className="ct-dialog-help">
                                The current backend stores recurring weekday/time slots only. Semester selection, selected weeks and one-off class dates are not available.
                            </p>
                            <label>
                                Access period (days)
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={form.billingPeriodDays}
                                    onChange={(event) => update('billingPeriodDays', event.target.value)}
                                />
                                <small>Required by the tutorial API; paid enrolments use this period.</small>
                            </label>
                        </>
                    )}

                    {editor === 'Room' && (
                        <>
                            {form.scheduleSlots.length > 1 && (
                                <label>
                                    Schedule
                                    <select value={activeSlot} onChange={(event) => setActiveSlot(Number(event.target.value))}>
                                        {form.scheduleSlots.map((_, index) => (
                                            <option key={index} value={index}>Schedule {index + 1}</option>
                                        ))}
                                    </select>
                                </label>
                            )}
                            <label>
                                Room or venue
                                <input
                                    maxLength={500}
                                    value={currentSlot.location}
                                    placeholder="Enter a room or venue"
                                    onChange={(event) => updateSlot(activeSlot, 'location', event.target.value)}
                                />
                            </label>
                        </>
                    )}

                    {editor === 'Price' && (
                        <>
                            <div className="ct-type-selector ct-type-selector--dialog">
                                <button type="button" className="active" aria-pressed="true" disabled>
                                    <strong>Paid tutorial</strong>
                                    <small>Set the student price</small>
                                </button>
                            </div>
                            <label>
                                Custom price (NGN)
                                <input
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    value={form.priceNaira === '0' ? '' : form.priceNaira}
                                    placeholder="Enter a price"
                                    onChange={(event) => update('priceNaira', event.target.value)}
                                />
                            </label>
                            <label>
                                Access period (days)
                                <input
                                    type="number"
                                    min="1"
                                    step="1"
                                    value={form.billingPeriodDays}
                                    onChange={(event) => update('billingPeriodDays', event.target.value)}
                                />
                            </label>
                            <p className="ct-dialog-help">Any payment is confirmed by the backend. The platform fee is not displayed or set here.</p>
                        </>
                    )}

                    {editor === 'Seats' && (
                        <>
                            <label>
                                Capacity
                                <select
                                value={capacitySpecific ? 'specific' : 'unlimited'}
                                onChange={(event) => {
                                    const specific = event.target.value === 'specific'
                                    setCapacitySpecific(specific)
                                    if (!specific) update('capacity', '')
                                }}
                                >
                                    <option value="specific">Specific number</option>
                                    <option value="unlimited">Unlimited seats</option>
                                </select>
                            </label>
                            {capacitySpecific && (
                                <label>
                                    Number of seats
                                    <input
                                        type="number"
                                        min="1"
                                        step="1"
                                        value={form.capacity}
                                        onChange={(event) => update('capacity', event.target.value)}
                                    />
                                </label>
                            )}
                            <p className="ct-dialog-help">Leave capacity blank for unlimited seats, or enter a positive whole number.</p>
                        </>
                    )}

                    {editor === 'My drafts' && (
                        drafts.length ? (
                            <div className="ct-draft-list">
                                {drafts.map((draft) => (
                                    <button type="button" key={draft.id} onClick={() => loadDraft(draft)}>
                                        <span>{draft.courseCode || 'Course not specified'}</span>
                                        <strong>{draft.title}</strong>
                                        <small>{scheduleLabel(draft.scheduleSlots || [])} · {draft.priceKobo > 0 ? 'Paid' : 'Free'}</small>
                                    </button>
                                ))}
                            </div>
                        ) : <p className="ct-dialog-help">No saved drafts yet.</p>
                    )}

                    {editor === 'Preview as a student' && <Preview form={form} user={user} />}
                    {error && (
                        <div role="alert" className="ct-error">
                            <p>{error}</p>
                            {fieldErrors.length > 0 && (
                                <ul>{fieldErrors.map((message, index) => <li key={`${index}-${message}`}>{message}</li>)}</ul>
                            )}
                        </div>
                    )}
                    {notice && <p role="status" className="ct-notice-inline">{notice}</p>}
                    <button type="button" className="ct-publish" onClick={() => setEditor('')}>Done</button>
                </div>
            </dialog>
        </div>
    )
}
