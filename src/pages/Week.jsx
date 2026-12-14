import { useState } from 'react'
import { Link } from 'react-router'
import { classes } from '../data/tutorials'
import { getBookings } from '../utils/bookings'
import { useAuth } from '../context/useAuth'
import BottomNav from '../components/BottomNav'
import './Week.css'

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function Week() {
    const { user } = useAuth()
    const [selectedDay, setSelectedDay] = useState(13)
    const bookings = getBookings(user?.id).filter((item) => item.status === 'Upcoming')
    const dailyClasses = bookings
        .filter((item) => Number(item.date) === selectedDay)
        .sort((a, b) => a.time.localeCompare(b.time))
    const suggested = classes.find((item) => !bookings.some((booking) => booking.id === item.id))

    return (
        <div className="week-page">
            <main className="week-content">
                <header className="week-header">
                    <h1>This week</h1>
                    <span>DEC 8–14</span>
                </header>
                <section className="week-date-selector">
                    {days.map((day, index) => (
                        <button
                            key={day}
                            className={`week-date ${selectedDay === index + 8 ? 'selected' : ''}`}
                            onClick={() => setSelectedDay(index + 8)}
                        >
                            <span>{day}</span>
                            <strong>{index + 8}</strong>
                        </button>
                    ))}
                </section>
                {dailyClasses.length ? (
                    <section className="week-schedule timeline">
                        {dailyClasses.map((item, index) => (
                            <div className="timeline-item" key={item.id}>
                                <span className="timeline-time">{item.time}</span>
                                <div className="timeline-marker"><span /></div>
                                <article className={`week-class-card ${index === 0 ? 'featured' : ''}`}>
                                    {index === 0 && <span className="next-label">Next class</span>}
                                    <h2>{item.course} · {item.title}</h2>
                                    <p>{item.time} · {item.venue} · {item.tutor}</p>
                                    <Link className="show-pass" to={`/pass?id=${item.id}`}>Show pass →</Link>
                                </article>
                            </div>
                        ))}
                    </section>
                ) : (
                    <section className="week-free">
                        <div className="week-illustration">
                            <img src="/brand/illustrations/campus.jpg" alt="Campus illustration" />
                            <div className="week-free-label">
                                <strong>{bookings.length ? 'Your day is free' : 'Your week is free'}</strong>
                                <span>0 classes · {bookings.length ? '1 day' : '7 days'}</span>
                            </div>
                        </div>
                        <h2>Fill your {days[selectedDay - 8]}</h2>
                        {suggested && (
                            <Link className="week-suggestion" to={`/tutorials/details?id=${suggested.id}&type=class`}>
                                <div>
                                    <strong>{suggested.title}</strong>
                                    <p>{suggested.price} · {suggested.seats}</p>
                                </div>
                                <span>+</span>
                            </Link>
                        )}
                        <Link className="week-find" to="/tutorials">+ Find something for the afternoon</Link>
                    </section>
                )}
            </main>
            <BottomNav />
        </div>
    )
}

export default Week
