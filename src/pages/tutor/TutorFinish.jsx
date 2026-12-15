import './ScannerDialogs.css'
import './NewsManager.css'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import IconButton from '../../components/IconButton'
import { readLocal, writeLocal } from './tutorStorage'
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
                <header className="tf-row">
                    <h2>{title}</h2>
                    <IconButton label="Close dialog" size="sm" onClick={close}>×</IconButton>
                </header>
                {children}
            </div>
        </dialog>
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
                <header className="tf-row"><Link className="icon-button icon-button--md" to="/tutor/dashboard" aria-label="Back"><Icon name="chevron-left" /></Link><h2>{editing ? 'Edit post' : 'New post'}</h2><button className="tf-primary">Post</button></header>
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
