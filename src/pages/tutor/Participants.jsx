import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { initialCheckins } from './participantData'
import './Participants.css'
import { Modal } from './TutorFinish'
import { getRoster, readLocal } from './tutorStorage'

function Icon({ name }) {
    return <img className="pp-icon" src={`/brand/icons/${name}.svg`} alt="" />
}

function Avatar({ person }) {
    return <span className="pp-avatar">{person.name.split(' ').map(word => word[0]).slice(0, 2).join('')}</span>
}

export default function Participants({ tutorials }) {
    const [params] = useSearchParams()
    const id = params.get('id') || 'data-structures'
    const tutorial = tutorials.find(item => item.id === id)
    const [roster, setRoster] = useState(() => getRoster(id))
    const [selected, setSelected] = useState(null)
    const [action, setAction] = useState('')
    const [note, setNote] = useState('')

    function manage() {
        if (!note.trim()) return
        const changes = readLocal('oc-roster-changes', {})
        const previous = changes[id] || {}
        const patch = action === 'remove' ? { removed: true } : { paid: true, payment: 'Free', complimentary: true }
        localStorage.setItem('oc-roster-changes', JSON.stringify({ ...changes, [id]: { ...previous, [selected.id]: { ...previous[selected.id], ...patch } } }))
        const messages = readLocal('oc-student-notes', [])
        localStorage.setItem('oc-student-notes', JSON.stringify([...messages, { tutorialId: id, studentId: selected.id, action, note, createdAt: new Date().toISOString() }]))
        setRoster(getRoster(id))
        setSelected(null)
        setAction('')
        setNote('')
        setNotice('Change saved locally. Student notification not connected.')
    }
    const [tab, setTab] = useState('Students')
    const [search, setSearch] = useState('')
    const [notice, setNotice] = useState('')
    const [checked, setChecked] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem('oc-tutor-checkins')) || initialCheckins
        } catch {
            return initialCheckins
        }
    })
    const paid = roster.filter(person => person.paid)
    const waiting = roster.filter(person => !person.paid)
    const present = paid.filter(person => checked.includes(person.id))
    const price = Number(tutorial?.price || 0)
    const money = value => `₦${value.toLocaleString('en-NG')}`
    const title = `${tutorial?.course || 'Tutorial'} students`
    const matches = roster.filter(person => `${person.name} ${person.matric} ${person.id}`.toLowerCase().includes(search.trim().toLowerCase()))
    const ordered = [...matches].sort((a, b) => Number(checked.includes(b.id)) - Number(checked.includes(a.id)) || (b.time || '').localeCompare(a.time || ''))

    async function copyInvite() {
        try {
            const url = new URL('/tutorials/details', window.location.origin)
            url.searchParams.set('id', id)
            url.searchParams.set('type', 'class')
            await navigator.clipboard.writeText(url.href)
            setNotice('Invite link copied')
        } catch {
            setNotice('Could not copy the invite link.')
        }
    }

    function checkIn(person) {
        if (!person.paid || checked.includes(person.id)) return
        const next = [...checked, person.id]
        localStorage.setItem('oc-tutor-checkins', JSON.stringify(next))
        setChecked(next)
        setNotice(`${person.name} checked in (demo)`)
    }

    function remind(person) {
        setNotice(`Reminder preview for ${person.name}. Notifications are not connected.`)
    }

    function mobileRow(person) {
        return (
            <article className="pp-person" key={person.id}>
                <Avatar person={person} />
                <div className="pp-person-info">
                    <button className="tf-name" onClick={() => { setSelected(person); setAction(''); setNote('') }}>{person.name}</button>
                    <small>{person.paid ? `${person.course} · ${person.time || 'Not yet'}` : person.payment === 'Pending' ? 'Pending on Novac' : 'Payment didn’t go through'}</small>
                </div>
                {person.paid ? (
                    <div className="pp-paid"><strong>{money(person.complimentary ? 0 : price)}</strong><small>{person.payment}</small></div>
                ) : (
                    <button className="pp-outline" onClick={() => remind(person)}>Remind</button>
                )}
            </article>
        )
    }

    return (
        <div className="pp-page">
            <header className="pp-mobile-head">
                <Link to="/tutor/dashboard" aria-label="Back"><Icon name="chevron-left" /></Link>
                <h1>{title}</h1>
                <button onClick={copyInvite} aria-label="Copy invite link"><Icon name="link" /></button>
            </header>
            <div className="pp-desktop-head">
                <div>
                    <Link to="/tutor/dashboard">‹ Dashboard</Link>
                    <h1>{title}</h1>
                    <p>{tutorial?.title} · {id === 'data-structures' ? 'Sat 13 Dec · 16:00' : tutorial?.schedule} · {tutorial?.room}</p>
                </div>
                <div className="pp-actions">
                    <button onClick={copyInvite}><Icon name="link" /> Copy invite link</button>
                    <Link to={`/tutor/scanner?id=${id}`}><Icon name="scan" /> Start check-in</Link>
                </div>
            </div>
            <div className="pp-metrics">
                {[
                    [`${paid.length}/${tutorial?.seats || 0}`, 'Paid', 'seat'],
                    [present.length, 'Checked in', 'check'],
                    [waiting.length, 'Waiting to pay', 'clock'],
                    [money(paid.filter(person => !person.complimentary).length * price), 'Collected', 'cash'],
                ].map(([value, label, icon]) => (
                    <div key={label} className={`pp-metric ${icon === 'clock' ? 'pp-wait-metric' : ''}`}>
                        <strong>{value}</strong><Icon name={icon} /><small>{label}</small>
                    </div>
                ))}
            </div>
            <div className="pp-controls">
                <div className={`pp-tabs ${tab === 'Payments' ? 'pp-payments' : ''}`} role="group" aria-label="Participant view">
                    {['Students', 'Payments'].map(item => (
                        <button key={item} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>
                    ))}
                </div>
                <label className="pp-filter"><Icon name="search" /><input placeholder="Filter by name or matric" value={search} onChange={event => setSearch(event.target.value)} /></label>
                <span className="pp-count">{matches.length} students · sorted by check-in time</span>
            </div>
            <p className="pp-notice" role="status">{notice}</p>
            <section className="pp-mobile-list">
                <h2>Waiting to pay <span>{waiting.length}</span></h2>
                {matches.filter(person => !person.paid).map(mobileRow)}
                <h2>{tab === 'Payments' ? 'Payments received' : 'Checked in today'} <span>{tab === 'Payments' ? paid.length : `${present.length} of ${paid.length}`}</span></h2>
                {matches.filter(person => person.paid && (tab === 'Payments' || checked.includes(person.id))).map(mobileRow)}
                {!matches.length && <p>No students found.</p>}
            </section>
            <div className="pp-table-wrap">
                <table className="pp-table">
                    <thead><tr><th>Student</th><th>Matric number</th><th>Level</th><th>Payment</th><th>{tab === 'Payments' ? 'Amount received' : 'Checked in'}</th><th> </th></tr></thead>
                    <tbody>
                        {ordered.map(person => (
                            <tr key={person.id}>
                                <td><Avatar person={person} /> <button className="tf-name" onClick={() => { setSelected(person); setAction(''); setNote('') }}>{person.name}</button></td>
                                <td>{person.matric}</td><td>{person.course}</td>
                                <td><span className={`pp-status pp-${person.payment.toLowerCase()}`}>{person.payment}</span></td>
                                <td>{tab === 'Payments' ? money(person.paid && !person.complimentary ? price : 0) : checked.includes(person.id) ? `✓ ${person.time || 'Checked in'}` : person.paid ? 'Not yet' : '—'}</td>
                                <td>{!person.paid ? <button className="pp-outline" onClick={() => remind(person)}>Remind</button> : checked.includes(person.id) ? 'Checked in' : <button className="pp-outline" onClick={() => checkIn(person)}>Check in</button>}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {!matches.length && <p className="pp-empty">No students found.</p>}
            </div>
            {selected && <Modal title="Student information" close={() => setSelected(null)}>
                <div className="tf-author"><Avatar person={selected} /><div><h2>{selected.name}</h2><p>{selected.course}</p><p>{selected.matric}</p></div></div>
                <p>Payment: {selected.payment}</p>
                <p>{checked.includes(selected.id) ? 'Checked in' : 'Not checked in'}</p>
                {!action ? <div className="tf-edit"><button className="tf-primary" disabled={selected.paid} onClick={() => setAction('free')}>Grant free tutorial</button><button className="tf-danger" onClick={() => setAction('remove')}>Remove student</button></div> : <form className="tf-edit" onSubmit={event => { event.preventDefault(); manage() }}><h3>{action === 'remove' ? 'Confirm removal' : 'Confirm free access'}</h3><label>Note to student<textarea required value={note} onChange={event => setNote(event.target.value)} /></label><p>Saved locally; notification delivery requires the backend.</p><button className="tf-primary">Confirm</button><button type="button" onClick={() => setAction('')}>Cancel</button></form>}
            </Modal>}
            <div className="pp-bottom"><Link to={`/tutor/scanner?id=${id}`}>Check students in</Link></div>
        </div>
    )
}
