import { useCallback, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ErrorState, LoadingState } from '../../components/AsyncState'
import IconButton from '../../components/IconButton'
import { useAsyncResource } from '../../hooks/useAsyncResource'
import { tutorialService } from '../../services/tutorials.js'
import { buildTutorialPayload, validateTutorialForm } from '../../utils/tutorialPayload.js'
import './TutorialForm.css'

const days = [
    ['0', 'Sunday'],
    ['1', 'Monday'],
    ['2', 'Tuesday'],
    ['3', 'Wednesday'],
    ['4', 'Thursday'],
    ['5', 'Friday'],
    ['6', 'Saturday'],
]

const emptyForm = {
    title: '',
    description: '',
    courseCode: '',
    priceNaira: '',
    billingPeriodDays: '',
    capacity: '',
    scheduleSlots: [],
}

function fromTutorial(tutorial) {
    return {
        title: tutorial.title || '',
        description: tutorial.description || '',
        courseCode: tutorial.courseCode || '',
        priceNaira: String((tutorial.priceKobo || 0) / 100),
        billingPeriodDays: String(tutorial.billingPeriodDays || 30),
        capacity: tutorial.capacity === null ? '' : String(tutorial.capacity),
        scheduleSlots: tutorial.scheduleSlots.map((slot) => ({
            dayOfWeek: String(slot.dayOfWeek),
            startTime: slot.startTime,
            endTime: slot.endTime,
            location: slot.location,
        })),
    }
}

export default function TutorialForm() {
    const [searchParams] = useSearchParams()
    const tutorialId = searchParams.get('id')
    const loadTutorials = useCallback(
        (signal) => tutorialId
            ? tutorialService.listMine({ signal })
            : Promise.resolve([]),
        [tutorialId],
    )
    const resource = useAsyncResource(loadTutorials)

    if (!tutorialId) return <TutorialEditor key="new" />
    if (resource.status === 'loading') {
        return <LoadingState label="Loading tutorial for editing" variant="content" />
    }
    if (resource.status === 'error') {
        return (
            <ErrorState
                title="Tutorial could not be loaded"
                message={resource.error?.message}
                onRetry={resource.retry}
            />
        )
    }

    const tutorial = resource.data.find((item) => item.id === tutorialId)
    if (!tutorial) {
        return <ErrorState title="Tutorial unavailable" message="This tutorial could not be found in your account." />
    }
    return <TutorialEditor key={tutorial.id} tutorial={tutorial} />
}

function TutorialEditor({ tutorial }) {
    const navigate = useNavigate()
    const tutorialId = tutorial?.id
    const [form, setForm] = useState(() => tutorial ? fromTutorial(tutorial) : emptyForm)
    const [formError, setFormError] = useState('')
    const [saving, setSaving] = useState(false)

    function update(key, value) {
        setForm((current) => ({ ...current, [key]: value }))
        setFormError('')
    }

    function updateSlot(index, key, value) {
        setForm((current) => ({
            ...current,
            scheduleSlots: current.scheduleSlots.map((slot, slotIndex) =>
                slotIndex === index ? { ...slot, [key]: value } : slot),
        }))
        setFormError('')
    }

    function addSlot() {
        setForm((current) => ({
            ...current,
            scheduleSlots: [
                ...current.scheduleSlots,
                { dayOfWeek: '', startTime: '', endTime: '', location: '' },
            ],
        }))
    }

    function removeSlot(index) {
        setForm((current) => ({
            ...current,
            scheduleSlots: current.scheduleSlots.filter((_, slotIndex) => slotIndex !== index),
        }))
    }

    async function save(event) {
        event.preventDefault()
        if (saving) return
        const validationError = validateTutorialForm(form)
        if (validationError) {
            setFormError(validationError)
            return
        }

        const payload = buildTutorialPayload(form, Boolean(tutorialId))

        setSaving(true)
        setFormError('')
        try {
            if (tutorialId) await tutorialService.updateTutorial(tutorialId, payload)
            else await tutorialService.createTutorial(payload)
            navigate('/tutor/tutorials', { replace: true })
        } catch (error) {
            setFormError(error?.message || 'Could not save this tutorial. Please try again.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <section className="tutorial-form-page">
            <header className="tutorial-form-heading">
                <IconButton
                    label="Back to my tutorials"
                    className="tutorial-form-back"
                    onClick={() => navigate('/tutor/tutorials')}
                >
                    <img src="/brand/icons/chevron-left.svg" alt="" />
                </IconButton>
                <div>
                    <h1>{tutorialId ? 'Edit tutorial' : 'New tutorial'}</h1>
                    <p>Changes are saved to your tutor account.</p>
                </div>
            </header>

            <form className="tutorial-form" onSubmit={save}>
                <label>
                    Tutorial title
                    <input
                        required
                        maxLength={200}
                        value={form.title}
                        onChange={(event) => update('title', event.target.value)}
                    />
                </label>
                <label>
                    Description
                    <textarea
                        required
                        value={form.description}
                        onChange={(event) => update('description', event.target.value)}
                    />
                </label>
                <div className="tutorial-form-grid">
                    <label>
                        Course code (optional)
                        <input
                            maxLength={30}
                            value={form.courseCode}
                            onChange={(event) => update('courseCode', event.target.value)}
                        />
                    </label>
                    <label>
                        Price (NGN)
                        <input
                            required
                            type="number"
                            min="0"
                            step="0.01"
                            value={form.priceNaira}
                            onChange={(event) => update('priceNaira', event.target.value)}
                        />
                    </label>
                    <label>
                        Access period (days)
                        <input
                            required
                            type="number"
                            min="1"
                            step="1"
                            value={form.billingPeriodDays}
                            onChange={(event) => update('billingPeriodDays', event.target.value)}
                        />
                    </label>
                    <label>
                        Capacity (blank for no limit)
                        <input
                            type="number"
                            min="1"
                            step="1"
                            value={form.capacity}
                            onChange={(event) => update('capacity', event.target.value)}
                        />
                    </label>
                </div>

                <section className="tutorial-form-schedules">
                    <div className="tutorial-form-schedules__heading">
                        <div>
                            <h2>Weekly schedule</h2>
                            <p>These are recurring slots. One-off class dates are not supported by the current API.</p>
                        </div>
                        <button className="tm-button tm-button--secondary" type="button" onClick={addSlot}>
                            Add schedule
                        </button>
                    </div>
                    {form.scheduleSlots.length === 0 && (
                        <p className="tutorial-form-no-schedule">No schedule added.</p>
                    )}
                    {form.scheduleSlots.map((slot, index) => (
                        <fieldset className="tutorial-form-slot" key={index}>
                            <legend>Schedule {index + 1}</legend>
                            <label>
                                Day
                                <select
                                    value={slot.dayOfWeek}
                                    onChange={(event) => updateSlot(index, 'dayOfWeek', event.target.value)}
                                >
                                    <option value="" disabled>Select a day</option>
                                    {days.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
                                </select>
                            </label>
                            <label>
                                Starts
                                <input
                                    type="time"
                                    step="1800"
                                    value={slot.startTime}
                                    onChange={(event) => updateSlot(index, 'startTime', event.target.value)}
                                />
                            </label>
                            <label>
                                Ends
                                <input
                                    type="time"
                                    step="1800"
                                    value={slot.endTime}
                                    onChange={(event) => updateSlot(index, 'endTime', event.target.value)}
                                />
                            </label>
                            <label>
                                Venue
                                <input
                                    maxLength={500}
                                    value={slot.location}
                                    onChange={(event) => updateSlot(index, 'location', event.target.value)}
                                />
                            </label>
                            <button
                                className="tutorial-form-remove"
                                type="button"
                                onClick={() => removeSlot(index)}
                            >
                                Remove schedule
                            </button>
                        </fieldset>
                    ))}
                </section>

                {formError && <p className="tutorial-form-error" role="alert">{formError}</p>}
                <footer className="tutorial-form-actions">
                    <button className="tm-button tm-button--secondary" type="button" onClick={() => navigate('/tutor/tutorials')}>
                        Cancel
                    </button>
                    <button className="tm-button tm-button--primary" type="submit" disabled={saving}>
                        {saving ? 'Saving…' : tutorialId ? 'Save changes' : 'Create draft'}
                    </button>
                </footer>
            </form>
        </section>
    )
}
