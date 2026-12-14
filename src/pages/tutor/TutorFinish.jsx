import './ScannerDialogs.css'
import './NewsManager.css'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { initialCheckins } from './participantData'
import { readLocal, writeLocal, getRoster } from './tutorStorage'
import { useAuth } from '../../context/useAuth'
import { getAuthErrorMessage } from '../../auth/auth-payloads'


function useLocal(key, fallback) {
    const { user } = useAuth()
    const [value, setValue] = useState(() => readLocal(key, fallback, user?.id))
    function save(next) {
        writeLocal(key, next, user?.id)
        setValue(next)
    }
    return [value, save]
}

export function Icon({ name }) {
    return <img className="tf-icon" src={`/brand/icons/${name}.svg`} alt="" />
}

export function Modal({ children, close, title }) {
    const ref = useRef(null)
    useEffect(() => {
        const dialog = ref.current
        dialog.showModal()
        return () => dialog.close()
    }, [])
    return (
        <dialog className="tf-dialog oc-centered-dialog motion-dialog" ref={ref} onCancel={close} onClick={event => {
            if (event.target === event.currentTarget) close()
        }}>
            <div className="tf-dialog-inner">
                <header className="tf-row"><h2>{title}</h2><button onClick={close} aria-label="Close">×</button></header>
                {children}
            </div>
        </dialog>
    )
}

export function TutorialList({ tutorials, save }) {
    const [params] = useSearchParams()
    const [search, setSearch] = useState(params.get('search') || '')
    const [selected, setSelected] = useState(null)
    const visible = tutorials.filter(item => `${item.title} ${item.course}`.toLowerCase().includes(search.toLowerCase()))
    return (
        <section className="tf-page tf-tutorials">
            <label className="tf-search"><Icon name="search" /><input placeholder="Search my tutorials" value={search} onChange={event => setSearch(event.target.value)} /></label>
            {!tutorials.length ? (
                <div className="tf-empty">
                    <img src="/brand/photos/tutor-whiteboard.jpg" alt="Tutor teaching" />
                    <h1>No tutorials yet</h1>
                    <p>Set one up in a few minutes. Students who take the course see it on their Home and pay through Novac.</p>
                    <div className="tf-card"><p>1. Add course, day and room</p><p>2. Set price and seats</p><p>3. Share the link</p></div>
                </div>
            ) : (
                <div className="tf-card">
                    {visible.map(item => (
                        <button className="tf-tutorial-row" key={item.id} onClick={() => setSelected(item)}>
                            <div><small>{item.course}</small><h3>{item.title}</h3><p>{item.schedule || 'Not scheduled yet'} {item.price ? `· ₦${Number(item.price).toLocaleString()}` : ''}</p></div>
                            <span className={`tf-status ${item.status === 'Draft' ? 'draft' : ''}`}>{item.status}</span>
                        </button>
                    ))}
                    {!visible.length && <p>No matching tutorials.</p>}
                </div>
            )}
            <p className="tf-muted">Drafts are only visible to you.</p>
            <Link className="tf-primary tf-bottom" to="/tutor/create">{tutorials.length ? 'New tutorial' : 'Create a tutorial'}</Link>
            {selected && <Modal title={selected.title} close={() => setSelected(null)}>
                <p>{selected.course} · {selected.schedule || 'Not scheduled yet'}</p>
                {selected.status === 'Draft' ? <><Link className="tf-primary" to="/tutor/create">Open My drafts to edit</Link><button className="tf-danger" onClick={() => { if (window.confirm('Delete this draft?')) { save(tutorials.filter(item => item.id !== selected.id)); setSelected(null) } }}>Delete draft</button></> : <Link className="tf-primary" to={`/tutor/participants?id=${selected.id}`}>Participants</Link>}
            </Modal>}
        </section>
    )
}


export function CheckIn({ mode }) {
    const { user } = useAuth()
    const [params] = useSearchParams()
    const [desktop, setDesktop] = useState(() => window.innerWidth >= 1000)
    useEffect(() => {
        const media = window.matchMedia('(min-width: 1000px)')
        const change = () => setDesktop(media.matches)
        media.addEventListener('change', change)
        return () => media.removeEventListener('change', change)
    }, [])
    const navigate = useNavigate()
    const tutorialId = params.get('tutorial') || (mode === 'scanner' ? params.get('id') : null) || 'data-structures'
    const tutorial = readLocal('oc-tutor-tutorials', [], user?.id).find(item => item.id === tutorialId)
    const course = tutorial?.course || 'CSC 201'
    const roster = getRoster(tutorialId, user?.id)
    const [checked, save] = useLocal('oc-tutor-checkins', initialCheckins)
    const [search, setSearch] = useState('')
    const [blocked, setBlocked] = useState(false)
    const [stream, setStream] = useState(null)
    const [torch, setTorch] = useState(false)
    const [cameraNotice, setCameraNotice] = useState('')

    async function toggleTorch() {
        const track = stream?.getVideoTracks()[0]
        if (!track?.getCapabilities?.().torch) {
            setCameraNotice('Torch unavailable on this camera. Start the camera first.')
            return
        }
        try {
            await track.applyConstraints({ advanced: [{ torch: !torch }] })
            setTorch(!torch)
            setCameraNotice('')
        } catch {
            setCameraNotice('Unable to change the torch setting.')
        }
    }
    const video = useRef(null)
    const active = useRef(true)
    useEffect(() => { active.current = true; return () => { active.current = false } }, [])
    useEffect(() => {
        if (video.current && stream) video.current.srcObject = stream
        return () => stream?.getTracks().forEach(track => track.stop())
    }, [stream])
    async function start() {
        try {
            const media = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
            if (!active.current) { media.getTracks().forEach(track => track.stop()); return }
            setStream(media)
            setBlocked(false)
        } catch { setBlocked(true) }
    }
    const manual = `/tutor/manual?tutorial=${encodeURIComponent(tutorialId)}`
    const scanner = `/tutor/scanner?id=${encodeURIComponent(tutorialId)}`
    const close = () => navigate(`/tutor/participants?id=${encodeURIComponent(tutorialId)}`)
    const count = roster.filter(person => checked.includes(person.id)).length
    const person = roster.find(item => item.id === params.get('id'))
    const allowed = Boolean(person?.paid && checked.includes(person.id) && params.get('accepted') === 'yes')
    function check(student) {
        const accepted = student.paid && !checked.includes(student.id)
        if (accepted) save([...checked, student.id])
        navigate(`/tutor/result?tutorial=${encodeURIComponent(tutorialId)}&id=${encodeURIComponent(student.id)}&accepted=${accepted ? 'yes' : 'no'}`)
    }
    const matches = roster.filter(item => `${item.name} ${item.matric}`.toLowerCase().includes(search.toLowerCase()))
    const result = (
        <div className="tf-result">
            <img src={allowed ? '/brand/illustrations/handshake.jpg' : '/brand/badges/door-closed.jpg'} alt="" />
            <h1>{allowed ? 'Let them in' : 'Don’t let them in yet'}</h1>
            <p>{allowed ? 'Paid and booked for today · demo' : 'Payment incomplete, already checked in or pass not recognized.'}</p>
            {person && <div className="tf-card"><strong>{person.name}</strong><p>{person.course} · {person.matric}</p></div>}
            <progress value={count} max={roster.length || 1} />
            <Link className="tf-primary" to={scanner}>Scan next</Link>
            <Link to={manual}>Check in by name</Link>
        </div>
    )
    const manualContent = (
        <div className="tf-manual">
            <div className="tf-manual-title">
                <h2>Check in by name</h2>
                <p>{course} · {tutorial?.schedule || 'Sat 16:00'} · {count} of {tutorial?.seats || roster.length} in</p>
            </div>

            <label className="tf-search">
                <Icon name="search" />
                <input placeholder="Name or matric number" value={search} onChange={event => setSearch(event.target.value)} />
            </label>
            <p className="tf-muted">{matches.length} students match</p>

            <div className="tf-card">
                {matches.map(student => {
                    const isCheckedIn = checked.includes(student.id)
                    let label = student.paid ? 'Check in' : 'Not paid'
                    if (isCheckedIn) label = 'Checked in'

                    return (
                        <div className="tf-person" key={student.id}>
                            <span className="tf-avatar">{student.name[0]}</span>
                            <div>
                                <strong>{student.name}</strong>
                                <small>{student.course} · {student.matric}</small>
                            </div>
                            <button className={label === 'Not paid' ? 'not-paid' : ''} disabled={isCheckedIn} onClick={() => check(student)}>
                                {label}
                            </button>
                        </div>
                    )
                })}
            </div>

            <p className="tf-muted">Ask to see their student ID if the face doesn’t match.</p>
        </div>
    )
    const blockedContent = (
        <div className="tf-result"><img src="/brand/badges/camera-blocked.jpg" alt="" /><h1>Camera access is off</h1><p>OAU Connect needs the camera to scan passes. Nothing is recorded.</p><div className="tf-card"><p>1. Tap the lock icon next to the web address.</p><p>2. Open Permissions, then Camera.</p><p>3. Choose Allow, then come back and tap Try again.</p></div><button className="tf-primary" onClick={start}>Try again</button><Link to={manual}>Check in by name instead</Link></div>
    )
    const content = mode === 'manual' ? manualContent : mode === 'result' ? result : blockedContent
    if (mode !== 'scanner' || blocked) return <section className="tf-check-page">{desktop ? <Modal title={course} close={close}>{content}</Modal> : <><button className="tf-back" onClick={close} aria-label="Back"><Icon name="chevron-left" /></button>{content}</>}</section>
    return (
        <section className="tf-scanner">
            <div className="tf-camera">
                {stream ? <video ref={video} autoPlay muted playsInline /> : <img src="/brand/photos/campus-walkway.jpg" alt="Campus preview, camera off" />}
                <div className="tf-camera-top">
                    <button onClick={close} aria-label="Back">
                        <Icon name="chevron-left" />
                    </button>
                    <span>
                        {course} · {tutorial?.schedule || 'Sat 16:00'}
                        <small>{count} of {tutorial?.seats || roster.length} checked in</small>
                    </span>
                    <button onClick={toggleTorch} aria-label="Toggle torch" aria-pressed={torch}>
                        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8">
                            <path d="M7 3h10l-2 7v11H9V10Z M9 10h6" />
                        </svg>
                    </button>
                </div>
                <div className="tf-frame"><i /><i /><i /><i /></div>
                {!stream && <span className="tf-camera-label">Camera off · preview</span>}
            </div>
            <div className="tf-scan-panel">
                <div className="tf-mobile-scanner-copy">
                    <h2>Point at the student’s pass</h2>
                    <p>Camera preview only. Pass verification is not connected.</p>
                </div>
                <div className="tf-desktop-scanner-status">
                    <span className="tf-status">Camera preview</span>
                    <Icon name="scan" />
                    <h2>Ready to check in</h2>
                    <p>Start the webcam or check in by name. Secure pass verification is not connected.</p>
                    <div className="tf-row">
                        <progress value={count} max={roster.length || 1} />
                        <strong>{count} / {roster.length} in</strong>
                    </div>
                </div>
                {cameraNotice && <p role="status">{cameraNotice}</p>}
                <button className="tf-primary tf-camera-start" onClick={stream ? () => setStream(null) : start}>
                    {stream ? 'Stop camera' : 'Scan'}
                </button>
                <div className="tf-desktop-roster">
                    <header className="tf-row">
                        <h3>Checked in</h3>
                        <Link to={`/tutor/participants?id=${encodeURIComponent(tutorialId)}`}>All students</Link>
                    </header>
                    <div className="tf-roster-card">
                        {roster.filter(item => checked.includes(item.id)).slice(0, 3).map(item => (
                            <div className="tf-person" key={item.id}>
                                <span className="tf-avatar">{item.name[0]}</span>
                                <strong>{item.name}</strong>
                                <span>{item.time || 'Today'}</span>
                            </div>
                        ))}
                    </div>
                </div>
                <Link className="tf-manual-link" to={manual}>Check in by name or matric number</Link>
            </div>
        </section>
    )
}

const blankPost = { title: '', body: '', audience: 'CSC 201', pin: true, notify: true, attachment: '' }

export function NewsManager() {
    const { user } = useAuth()
    const [posts, save] = useLocal('oc-tutor-posts', [])
    const [form, setForm] = useState(blankPost)
    const [editing, setEditing] = useState(null)
    const [tab, setTab] = useState('Published')
    const [showPosts, setShowPosts] = useState(false)
    const [addingLink, setAddingLink] = useState(false)
    const [notice, setNotice] = useState('')
    const courses = [...new Set(['CSC 201', 'CSC 205', ...readLocal('oc-tutor-courses', [], user?.id)])]
    function update(key, value) {
        setForm(old => ({ ...old, [key]: value }))
    }
    function store(status) {
        if (status === 'Published' && (!form.title.trim() || !form.body.trim())) {
            setNotice('Enter a title and update before publishing.')
            return
        }
        const id = editing || globalThis.crypto?.randomUUID?.() || `post-${Date.now()}`
        const post = { ...form, id, status, updatedAt: new Date().toISOString() }
        save([post, ...posts.filter(item => item.id !== id)])
        setTab(status)
        setEditing(null)
        setForm(blankPost)
        setNotice(status === 'Draft' ? 'Draft saved' : 'Post saved locally')
    }
    function edit(post) {
        setEditing(post.id)
        setShowPosts(false)
        setForm({ ...blankPost, ...post })
    }
    return (
        <section className={`tf-news oc-news-editor ${showPosts ? 'tf-show-posts' : ''}`}>
            <form className="tf-compose" onSubmit={event => { event.preventDefault(); store('Published') }}>
                <header className="tf-row"><Link to="/tutor/dashboard" aria-label="Back"><Icon name="chevron-left" /></Link><h2>{editing ? 'Edit post' : 'New post'}</h2><button className="tf-primary">Post</button></header>
                <div className="tf-author">
                    {readLocal('oc-tutor-account', {}, user?.id).photo ? (
                        <img className="tf-avatar" src={readLocal('oc-tutor-account', {}, user?.id).photo} alt="" />
                    ) : <span className="tf-avatar">{user?.firstName?.[0] || 'T'}</span>}
                    <strong>{user?.name || 'Tutor'} <span>→ {form.audience}</span></strong>
                </div>
                <input className="tf-post-title" placeholder="Post title" value={form.title} onChange={event => update('title', event.target.value)} />
                <textarea className="tf-post-body" placeholder="Write your update…" value={form.body} onChange={event => update('body', event.target.value)} />
                <div className="tf-attachments">
                    <label aria-label="Attach image">
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="16" rx="1"/><path d="m3 16 6-6 4 4 3-3 5 5"/></svg>
                        <input type="file" accept="image/*" onChange={event => update('attachment', event.target.files[0]?.name || '')} />
                    </label>
                    <label aria-label="Attach document">
                        <Icon name="document" />
                        <input type="file" onChange={event => update('attachment', event.target.files[0]?.name || '')} />
                    </label>
                    <button type="button" aria-label="Add link" onClick={() => setAddingLink(!addingLink)}><Icon name="link" /></button>
                </div>
                {addingLink && <input className="tf-link-input" type="url" placeholder="https://" value={form.link || ''} onChange={event => update('link', event.target.value)} />}
                {form.attachment && <p>{form.attachment} (name only)</p>}
                <div className="tf-card tf-options">
                    <label><Icon name="tutorials" /> <span>Audience</span><select value={form.audience} onChange={event => update('audience', event.target.value)}>{courses.map(course => <option key={course}>{course}</option>)}</select></label>
                    <label><Icon name="location" /><span>Pin to the top<small>Stays first in students’ feed</small></span><input type="checkbox" checked={form.pin} onChange={event => update('pin', event.target.checked)} /></label>
                    <label><Icon name="bell" /><span>Notify students<small>Notification preference</small></span><input type="checkbox" checked={form.notify} onChange={event => update('notify', event.target.checked)} /></label>
                </div>
                <button type="button" className="tf-outline" onClick={() => store('Draft')}>Save draft</button>
                <button type="button" className="tf-posts-toggle" onClick={() => setShowPosts(true)}>My posts and drafts</button>
                <p className="tf-muted" role="status">{notice || 'Posts are stored locally. Student delivery is not connected.'}</p>
            </form>
            <aside className="tf-posts"><button className="tf-posts-toggle" onClick={() => setShowPosts(false)}>Back to composer</button><h2>My posts</h2><div className="tf-tabs">{['Published', 'Draft'].map(item => <button key={item} className={tab === item ? 'active' : ''} onClick={() => setTab(item)}>{item === 'Draft' ? 'My drafts' : item}</button>)}</div>
                {posts.filter(item => (item.status || 'Published') === tab).map(post => <article className="tf-card" key={post.id}><small>{post.audience} · {post.status || 'Published'}</small><h3>{post.title || 'Untitled draft'}</h3><p>{post.body}</p><p className="tf-muted">{post.updatedAt ? new Date(post.updatedAt).toLocaleString() : 'Saved locally'} · Delivery analytics unavailable</p><div className="tf-row"><button onClick={() => edit(post)}>Edit</button><button className="tf-danger" onClick={() => { if (window.confirm('Delete this post?')) save(posts.filter(item => item.id !== post.id)) }}>Delete</button></div></article>)}
                {!posts.some(item => (item.status || 'Published') === tab) && <p>No {tab.toLowerCase()} posts yet.</p>}
            </aside>
        </section>
    )
}

export function Account() {
    const { user, updateProfile, logout } = useAuth()
    const navigate = useNavigate()
    const [notifications, setNotifications] = useState(true)
    const profile = {
        name: user?.name || 'Tutor',
        bio: user?.bio || '',
        notifications,
    }

    async function save(changes) {
        const updated = { ...changes, name: changes.name.trim() }
        try {
            await updateProfile({ display_name: updated.name, bio: updated.bio })
            setNotice('Profile saved')
        } catch (error) {
            setNotice(getAuthErrorMessage(error))
        }
    }
    const [editing, setEditing] = useState(false)
    const [draft, setDraft] = useState(profile)
    const [notice, setNotice] = useState('')
    const courses = [...new Set([...(profile.courses || ['CSC 201', 'CSC 205']), ...readLocal('oc-tutor-courses', [], user?.id)])]
    return (
        <section className="tf-account">
            <div className="tf-author"><span className="tf-avatar">{profile.name[0] || 'T'}</span><div><h1>{profile.name}</h1><p>{user?.department || 'Tutor'}</p></div></div>
            <div className="tf-chips">{courses.map(course => <span key={course}>{course}</span>)}</div>
            <div className="tf-card"><small>Bio</small><p>{profile.bio}</p></div>
            <div className="tf-card tf-options">
                <button onClick={() => { setDraft(profile); setEditing(true) }}>Edit profile <Icon name="chevron-right" /></button>
                <button onClick={() => setNotice('Novac account connection is not available yet.')}>Payments <span>Via Novac</span><Icon name="chevron-right" /></button>
                <button onClick={() => setNotifications(current => !current)}>Notifications <span>{notifications ? 'On' : 'Off'}</span><Icon name="chevron-right" /></button>
                <button onClick={() => setNotice('Support contact has not been configured.')}>Help and support <Icon name="chevron-right" /></button>
                <button type="button" className="tf-danger" onClick={async () => {
                    try {
                        await logout()
                        navigate('/login', { replace: true })
                    } catch (error) {
                        setNotice(`Your session could not be closed on the server. ${getAuthErrorMessage(error)}`)
                    }
                }}>Log out <Icon name="chevron-right" /></button>
            </div>
            <p role="status">{notice}</p>
            {editing && <Modal title="Edit profile" close={() => setEditing(false)}><form className="tf-edit" onSubmit={event => { event.preventDefault(); void save(draft); setEditing(false) }}><label>Name<input required value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label><label>Bio<textarea value={draft.bio} onChange={event => setDraft({ ...draft, bio: event.target.value })} /></label><small>Profile photos are not supported by the current profile API.</small><button className="tf-primary">Save profile</button></form></Modal>}
        </section>
    )
}
