import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router'
import { useAuth } from '../../context/useAuth'
import { readLocal, writeLocal } from './tutorStorage'
import './CreateTutorial.css'

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const weeks = Array.from({ length: 15 }, (_, index) => index + 1)
const times = Array.from({ length: 48 }, (_, index) => `${String(Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`)
const defaultCover = '/brand/photos/tutor-whiteboard.jpg'
const emptyForm = {
    title: '', course: 'CSC 201', day: 'Saturday', start: '16:00', end: '18:00',
    semester: 'Harmattan', frequency: 'all', weeks: [], room: '', price: '5000',
    seats: '16', cover: defaultCover,
}

function Icon({ name }) {
    return <img className="ct-icon" src={`/brand/icons/${name}.svg`} alt="" />
}

function money(value) {
    return Number(value) === 0 ? 'Free' : `₦${Number(value).toLocaleString('en-NG')}`
}

function Field({ icon, label, value, note, onClick }) {
    return (
        <button type="button" className="ct-field" onClick={onClick}>
            <Icon name={icon} />
            <span className="ct-label">{label}{note && <small>{note}</small>}</span>
            <span className="ct-value">{value}</span>
            <Icon name="chevron-right" />
        </button>
    )
}

function Preview({ form }) {
    const { user } = useAuth()
    return (
        <article className="ct-preview-card">
            <div className="ct-banner">
                <small>{form.day}s · {form.semester}</small>
                <h2>{form.course}</h2>
            </div>
            <div className="ct-preview-body">
                <h3>{form.title || 'Tutorial title'}</h3>
                <p className="ct-tutor"><span>{user?.firstName?.[0] || 'T'}</span> {user?.name || 'Tutor'}</p>
                <p>{form.start}–{form.end} · {form.room || 'Room not set'}</p>
                <footer><strong>{money(form.price)}</strong><span>{form.seats === 'unlimited' ? 'Unlimited seats' : `${form.seats} seats`}</span></footer>
            </div>
        </article>
    )
}

export default function CreateTutorial({ tutorials, saveTutorials }) {
    const navigate = useNavigate()
    const { user } = useAuth()
    const [form, setForm] = useState(emptyForm)
    const [draftId, setDraftId] = useState(null)
    const [editor, setEditor] = useState('')
    const [error, setError] = useState('')
    const [custom, setCustom] = useState('')
    const [newCourse, setNewCourse] = useState('')
    const [courses, setCourses] = useState(() => {
        const saved = readLocal('oc-tutor-courses', [], user?.id)
        return Array.isArray(saved) ? saved : []
    })
    const courseOptions = [...new Set([
        'CSC 201', 'CSC 205', ...courses,
        ...tutorials.map(item => item.course).filter(Boolean), form.course
    ])]
    const [prices, setPrices] = useState(() => {
        const saved = readLocal('oc-custom-prices', [], user?.id)
        return Array.isArray(saved) ? saved : []
    })
    const dialog = useRef(null)
    const upload = useRef(null)
    const drafts = tutorials.filter(item => item.status === 'Draft')
    const schedule = `${form.day.slice(0, 3)} · ${form.start}–${form.end}`
    const sessions = form.frequency === 'all' ? `Every week · ${form.semester}` : `${form.weeks.length} weeks · ${form.semester}`

    useEffect(() => {
        if (editor && !dialog.current.open) dialog.current.showModal()
        if (!editor && dialog.current.open) dialog.current.close()
    }, [editor])

    function update(key, value) {
        setForm(previous => ({ ...previous, [key]: value }))
        setError('')
    }

    function openEditor(name) {
        setError('')
        setEditor(name)
    }

    function save(status) {
        if (status === 'Published' && (!form.title.trim() || !form.room.trim() || form.end <= form.start || (form.frequency === 'selected' && !form.weeks.length) || (form.seats !== 'unlimited' && (!Number.isInteger(Number(form.seats)) || Number(form.seats) < 1)))) {
            setError('Enter a title, room, valid time, sessions and seat capacity before publishing.')
            return
        }
        const id = draftId || globalThis.crypto?.randomUUID?.() || `draft-${Date.now()}-${Math.random().toString(36).slice(2)}`
        const record = {
            ...form,
            id,
            schedule,
            sessions,
            status,
            title: form.title.trim() || 'Untitled draft',
        }
        try {
            saveTutorials([...tutorials.filter(item => item.id !== id), record])
            if (status === 'Draft') {
                setDraftId(id)
                setEditor('My drafts')
                setError('')
            } else {
                navigate('/tutor/tutorials')
            }
        } catch {
            setError('Could not save. Try a smaller cover image.')
        }
    }

    function loadDraft(draft) {
        setForm({ ...emptyForm, ...draft })
        setDraftId(draft.id)
        setEditor('')
    }

    function changeCover(event) {
        const file = event.target.files?.[0]
        if (!file) return
        if (!file.type.startsWith('image/') || file.size > 1000000) {
            setError('Choose an image smaller than 1 MB.')
            return
        }
        const reader = new FileReader()
        reader.onload = () => update('cover', reader.result)
        reader.readAsDataURL(file)
    }

    function addCourse() {
        const code = newCourse.trim().toUpperCase().replace(/\s+/g, ' ')
        if (!code || code.length > 30) {
            setError('Enter a course code of up to 30 characters.')
            return
        }
        const existing = courseOptions.find(course =>
            course.replace(/\s/g, '').toUpperCase() === code.replace(/\s/g, '')
        )
        const selected = existing || code
        const next = [...new Set([...courses, selected])]
        try {
            writeLocal('oc-tutor-courses', next, user?.id)
            setCourses(next)
            update('course', selected)
            setNewCourse('')
            setEditor('Course')
        } catch {
            setError('Could not save the course.')
        }
    }

    function addPrice() {
        const amount = Number(custom)
        if (!Number.isSafeInteger(amount) || amount < 1) return
        const next = [...new Set([...prices, amount])]
        try {
            writeLocal('oc-custom-prices', next, user?.id)
            setPrices(next)
            update('price', String(amount))
            setCustom('')
        } catch { setError('Could not save custom price.') }
    }

    return (
        <div className="ct-page">
            <div className="ct-left">
                <header className="ct-desktop-heading">
                    <h1>New tutorial</h1>
                    <p>Students taking the course see it on Home and pay through Novac.</p>
                </header>
                <div className="ct-cover">
                    <img src={form.cover} alt="Tutorial cover" />
                    <button type="button" className="ct-close" aria-label="Close" onClick={() => navigate('/tutor/tutorials')}>×</button>
                    <button type="button" className="ct-change" onClick={() => upload.current.click()}>Change cover</button>
                    <input ref={upload} type="file" accept="image/*" hidden onChange={changeCover} />
                </div>
                <div className="ct-sheet motion-bottom-sheet">
                    <label className="ct-title-label" htmlFor="ct-title"><span>Title</span><small>New tutorial</small></label>
                    <input id="ct-title" className="ct-title" placeholder="Tutorial title" value={form.title} onChange={event => update('title', event.target.value)} />
                    <p className="ct-section-label">Schedule</p>
                    <section className="ct-group">
                        <Field icon="document" label="Course" value={form.course} onClick={() => openEditor('Course')} />
                        <Field icon="calendar" label="Day and time" value={schedule} onClick={() => openEditor('Day and time')} />
                        <Field icon="clock" label="Sessions" value={sessions} onClick={() => openEditor('Sessions')} />
                        <Field icon="location" label="Room" value={form.room || 'Set room'} onClick={() => openEditor('Room')} />
                    </section>
                    <p className="ct-section-label">Price and seats</p>
                    <section className="ct-group">
                        <Field icon="cash" label="Price per student" note="Novac’s fee is shown at checkout" value={money(form.price)} onClick={() => openEditor('Price')} />
                        <Field icon="seat" label="Seats" value={form.seats === 'unlimited' ? 'Unlimited' : form.seats} onClick={() => openEditor('Seats')} />
                    </section>
                    {error && <p role="alert" className="ct-error">{error}</p>}
                </div>
            </div>
            <aside className="ct-right">
                <div className="ct-desktop-preview">
                    <p className="ct-section-label">Preview as a student</p>
                    <Preview form={form} />
                    <p className="ct-notice"><Icon name="news" /> Publishing saves this tutorial locally. Student notifications require the backend.</p>
                </div>
                <div className="ct-actions">
                    <button type="button" className="ct-drafts" onClick={() => openEditor('My drafts')}>My drafts ({drafts.length})</button>
                    <button type="button" className="ct-save" onClick={() => save('Draft')}>Save draft</button>
                    <button type="button" className="ct-publish" onClick={() => save('Published')}>Publish tutorial</button>
                    <button type="button" className="ct-mobile-preview" onClick={() => openEditor('Preview as a student')}>Preview as a student</button>
                </div>
            </aside>
            <dialog ref={dialog} className="ct-dialog motion-dialog" onCancel={() => setEditor('')} onClick={event => { if (event.target === dialog.current) setEditor('') }}>
                <div className="ct-dialog-inner">
                    <header><h2>{editor}</h2><button type="button" aria-label="Close" onClick={() => setEditor('')}>×</button></header>
                    {editor === 'Course' && (
                        <>
                            <label>
                                Course
                                <select value={form.course} onChange={event => update('course', event.target.value)}>
                                    {courseOptions.map(course => (
                                        <option key={course}>{course}</option>
                                    ))}
                                </select>
                            </label>
                            <button type="button" className="ct-save" onClick={() => openEditor('Add new course')}>
                                + Add new course
                            </button>
                        </>
                    )}
                    {editor === 'Add new course' && (
                        <>
                            <label>
                                Course code
                                <input value={newCourse} maxLength={30} placeholder="e.g. MTH 202" onChange={event => setNewCourse(event.target.value)} />
                            </label>
                            <button type="button" className="ct-save" onClick={addCourse}>
                                Save course
                            </button>
                        </>
                    )}
                    {editor === 'Day and time' && <>
                        <label>Day<select value={form.day} onChange={event => update('day', event.target.value)}>{days.map(day => <option key={day}>{day}</option>)}</select></label>
                        {['start', 'end'].map(key => <label key={key}>{key === 'start' ? 'Start time' : 'End time'}<select value={form[key]} onChange={event => update(key, event.target.value)}>{times.map(time => <option key={time}>{time}</option>)}</select></label>)}
                    </>}
                    {editor === 'Sessions' && <>
                        <label>Semester<select value={form.semester} onChange={event => update('semester', event.target.value)}><option>Harmattan</option><option>Rain</option></select></label>
                        <label>Frequency<select value={form.frequency} onChange={event => update('frequency', event.target.value)}><option value="all">Every week</option><option value="selected">Selected weeks</option></select></label>
                        {form.frequency === 'selected' && <div className="ct-weeks">{weeks.map(week => <button type="button" key={week} aria-pressed={form.weeks.includes(week)} onClick={() => update('weeks', form.weeks.includes(week) ? form.weeks.filter(item => item !== week) : [...form.weeks, week])}>{week}</button>)}</div>}
                    </>}
                    {editor === 'Room' && <label>Room<input value={form.room} onChange={event => update('room', event.target.value)} placeholder="e.g. ETF 2" /></label>}
                    {editor === 'Price' && <>
                        <label>Price<select value={form.price} onChange={event => update('price', event.target.value)}>{[...new Set([0, 1000, 2000, 3000, 4000, 5000, ...prices, Number(form.price)])].sort((a,b) => a-b).map(price => <option key={price} value={price}>{money(price)}</option>)}</select></label>
                        <label>Custom price (₦)<input type="number" min="1" step="1" value={custom} onChange={event => setCustom(event.target.value)} /></label>
                        <button type="button" className="ct-save" onClick={addPrice}>Save custom price</button>
                    </>}
                    {editor === 'Seats' && <>
                        <label>Capacity<select value={form.seats === 'unlimited' ? 'unlimited' : 'specific'} onChange={event => update('seats', event.target.value === 'unlimited' ? 'unlimited' : '16')}><option value="specific">Specific number</option><option value="unlimited">Unlimited</option></select></label>
                        {form.seats !== 'unlimited' && <label>Number of seats<input type="number" min="1" step="1" value={form.seats} onChange={event => update('seats', event.target.value)} /></label>}
                    </>}
                    {editor === 'My drafts' && (drafts.length ? drafts.map(draft => <button type="button" className="ct-save" key={draft.id} onClick={() => loadDraft(draft)}>{draft.title} · {draft.course}</button>) : <p>No saved drafts yet.</p>)}
                    {editor === 'Preview as a student' && <Preview form={form} />}
                    {error && <p role="alert" className="ct-error">{error}</p>}
                    <button type="button" className="ct-publish" onClick={() => setEditor(editor === 'Add new course' ? 'Course' : '')}>{editor === 'Add new course' ? 'Back' : 'Done'}</button>
                </div>
            </dialog>
        </div>
    )
}
