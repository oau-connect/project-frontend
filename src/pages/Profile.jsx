import StudentCode from '../components/StudentCode'
import { Link, useNavigate } from 'react-router'
import { getBookings } from '../utils/bookings'
import { useAuth } from '../context/useAuth'
import { getAuthErrorMessage } from '../auth/auth-payloads'
import { useState } from 'react'
import BottomNav from '../components/BottomNav'
import './Profile.css'


function Profile() {
    const navigate = useNavigate()
    const { user, logout } = useAuth()
    const [message, setMessage] = useState('')
    const [loggingOut, setLoggingOut] = useState(false)
    const profile = user || { name: 'Student', firstName: 'S', courses: [], level: null, department: null, matric: null }
    const bookings = getBookings(user?.id)
    const name = profile.name
    const total = bookings.reduce((sum, item) => sum + (Number(String(item.price).replace(/[^0-9.]/g, '')) || 0), 0)
    const rows = [
        { icon: 'document', title: 'My courses', value: profile.courses?.join(', ') || 'Not set', to: '/student-onboarding' },
        { icon: 'cash', title: 'Payments', value: String(bookings.length), to: '/pass' },
        { icon: 'bell', title: 'Notifications', to: '/notifications-setup' },
        { icon: 'lock', title: 'Login and security' },
    ]
    async function handleLogout() {
        setLoggingOut(true)
        setMessage('')
        try {
            await logout()
            navigate('/login', { replace: true })
        } catch (error) {
            setMessage(`Your session could not be closed on the server. ${getAuthErrorMessage(error)}`)
        } finally {
            setLoggingOut(false)
        }
    }

    return (
        <div className="profile-page student-profile motion-page">
            <main className="profile-content">
                <header className="student-identity">
                    <div className="profile-user-avatar">{name.charAt(0)}</div>
                    <h1>{name}</h1>
                    <p>{[`${profile.level || ''} ${profile.department || ''}`.trim(), profile.matric].filter(Boolean).join(' · ')}</p>
                </header>
                <Link className="student-pass-link" to="/pass">Show my pass</Link>
                <StudentCode studentCode={profile.studentCode} />
                <section className="student-stats">
                    <div><span>Tutorials joined</span><strong>{bookings.length}</strong></div>
                    <div><span>Paid this term</span><strong>₦{total.toLocaleString('en-NG')}</strong></div>
                </section>
                <section className="profile-section">
                    <h3>Account</h3>
                    <div className="student-menu">
                        {rows.map((row) => (
                            <button
                                key={row.title}
                                className="profile-menu-item"
                                disabled={!row.to}
                                onClick={() => navigate(row.to)}
                            >
                                <img src={`/brand/icons/${row.icon}.svg`} alt="" />
                                <strong>{row.title}</strong>
                                <span>{row.value}</span>
                                <img src="/brand/icons/chevron-right.svg" alt="" />
                            </button>
                        ))}
                    </div>
                </section>
                <section className="profile-section">
                    <h3>Support</h3>
                    <div className="student-menu">
                        <button className="profile-menu-item" disabled>Help and feedback</button>
                        <button className="profile-menu-item student-logout" onClick={handleLogout} disabled={loggingOut}>
                            {loggingOut ? 'Logging out…' : 'Log out'}
                        </button>
                    </div>
                </section>
                {message && <p role="alert">{message}</p>}
            </main>
            <BottomNav />
        </div>
    )
}

export default Profile
