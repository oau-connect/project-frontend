
import { tutors, classes } from '../data/tutorials'
import { useState } from 'react'
import { getBookings } from '../utils/bookings'
import { useAuth } from '../context/useAuth'
import './Tutorials.css'
import BottomNav, { BrandIcon } from '../components/BottomNav'
import { Link } from 'react-router'

const days = [
    { day: 'Sat', date: 13 },
    { day: 'Sun', date: 14 },
    { day: 'Mon', date: 15 },
    { day: 'Tue', date: 16 },
    { day: 'Wed', date: 17 },
]

function getClassLabel(date) {
    const count = classes.filter((item) => item.date === date).length

    if (count === 0) return 'No class'

    return `${count} ${count === 1 ? 'class' : 'classes'}`
}

function Tutorials() {
    const { user } = useAuth()
    const [searchOpen, setSearchOpen] = useState(false)
    const [searchTerm, setSearchTerm] = useState('')
    const [selectedDay, setSelectedDay] = useState(13)
    const [view, setView] = useState('Grid')
    const [filter, setFilter] = useState('All')
    const [sort, setSort] = useState('Soonest')
    const [notify, setNotify] = useState(false)

    const bookings = getBookings(user?.id)
    const bookedIds = bookings.map((booking) => booking.id)

    const filteredTutors = tutors.filter((tutor) => {
        const search = searchTerm.toLowerCase()

        return (
            tutor.name.toLowerCase().includes(search) ||
            tutor.course.toLowerCase().includes(search) ||
            tutor.time.toLowerCase().includes(search)
        )
    })

    const filteredClasses = classes.filter((item) => {
        const search = searchTerm.toLowerCase()

        return (
            item.course.toLowerCase().includes(search) ||
            item.title.toLowerCase().includes(search) ||
            item.tutor.toLowerCase().includes(search) ||
            item.venue.toLowerCase().includes(search)
        )
    })

    const selectedDayClasses = filteredClasses.filter(
        (item) => item.date === selectedDay
    )

    const visibleClasses = filteredClasses.filter((item) => {
        if (filter === 'For your courses') return ['CSC 201', 'MTH 201'].includes(item.course)
        if (filter === 'Under ₦5,000') return Number(item.price.replace(/[^0-9]/g, '')) < 5000
        if (filter === 'Online') return item.venue === 'Google Meet'
        if (filter === 'In person') return item.venue !== 'Google Meet'
        if (filter === 'This week') return item.date <= 14
        return true
    }).sort((first, second) => {
        if (sort === 'Price') return Number(first.price.replace(/[^0-9]/g, '')) - Number(second.price.replace(/[^0-9]/g, ''))
        return first.date - second.date || first.time.localeCompare(second.time)
    })

    const noResults = searchTerm.trim() && !filteredClasses.length && !filteredTutors.length

    return (
        <div className="tutorials-page">
            <div className="tutorial-desktop-bar">
                <strong>Tutorials</strong>
                <label>
                    <BrandIcon name="search" />
                    <input placeholder="Search tutorials, courses, tutors" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} />
                </label>
                <Link to="/#campus-news" aria-label="Campus updates"><BrandIcon name="bell" /></Link>
            </div>
            <main className={`tutorials-content ${view === 'Calendar' ? 'calendar-view' : ''} ${noResults ? 'no-results' : ''}`}>
                <header className="tutorials-header">
                    <h1>Tutorials</h1>

                    <button
                        className="search-button"
                        onClick={() => setSearchOpen(!searchOpen)}
                    >
                        <BrandIcon name="search" />
                    </button>
                </header>

                {searchOpen && (
                    <div className="tutorial-search">
                        <input
                            type="text"
                            placeholder="Search tutors, courses..."
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                        />

                        <button onClick={() => setSearchTerm('')}>
                            ✕
                        </button>
                    </div>
                )}

                <div className="tutorial-desktop-controls">
                    <p>{classes.length} tutorials open in December</p>
                    <div className="tutorial-view-switch">
                        {['Grid', 'Calendar'].map((option) => (
                            <button key={option} className={view === option ? 'selected' : ''} onClick={() => setView(option)}>{option}</button>
                        ))}
                    </div>
                </div>
                <div className={`tutorial-filters ${searchOpen ? 'search-active' : ''}`}>
                    {['All', 'For your courses', 'This week', 'Under ₦5,000', 'In person', 'Online'].map((option) => (
                        <button key={option} className={filter === option ? 'selected' : ''} onClick={() => setFilter(option)}>{option}</button>
                    ))}
                    <select aria-label="Sort tutorials" value={sort} onChange={(event) => setSort(event.target.value)}>
                        <option value="Soonest">Sort: Soonest</option>
                        <option value="Price">Sort: Price</option>
                    </select>
                </div>
                {noResults && (
                    <section className="tutorial-no-results">
                        <img src="/brand/illustrations/notebook.jpg" alt="Notebook illustration" />
                        <h2>No {searchTerm} tutorials yet</h2>
                        <p>You’ll be the first to know when a tutor opens one.</p>
                        <label><BrandIcon name="bell" /> Notify me <input type="checkbox" checked={notify} onChange={(event) => setNotify(event.target.checked)} /></label>
                        <h3>Close to {searchTerm}</h3>
                        <div className="tutorial-related">
                            {classes.map((item) => (
                                <Link key={item.id} to={`/tutorials/details?id=${item.id}&type=class`}>
                                    <small>{item.course}</small>
                                    <strong>{item.title}</strong>
                                    <span>{item.tutor}</span>
                                    <b>{item.time} · {item.price}</b>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
                <section className="tutorial-grid">
                    {visibleClasses.map((item) => {
                        const tutor = tutors.find((person) => person.id === item.tutorId)
                        return (
                            <Link className="tutorial-grid-card" key={item.id} to={`/tutorials/details?id=${item.id}&type=class`}>
                                <div className={`tutorial-grid-banner ${tutor?.color || 'light'}`}>
                                    <small>December · {item.date}</small>
                                    <h2>{item.course}</h2>
                                </div>
                                <div className="tutorial-grid-body">
                                    <h3>{item.title}</h3>
                                    <div className="tutorial-grid-tutor">
                                        {tutor?.image && <img src={tutor.image} alt="" />}
                                        <strong>{tutor?.name || item.tutor}</strong>
                                    </div>
                                    <p><BrandIcon name="clock" /> {item.time} <BrandIcon name="location" /> {item.venue}</p>
                                    <footer><strong>{item.price}</strong><span>{bookedIds.includes(item.id) ? 'Joined ✓' : item.seats}</span></footer>
                                </div>
                            </Link>
                        )
                    })}
                </section>
                <section className="date-selector">
                    {days.map((day) => (
                        <button
                            key={day.day}
                            className={`date-card ${selectedDay === day.date ? 'selected' : ''}`}
                            onClick={() => setSelectedDay(day.date)}
                        >
                            <span>{day.day}</span>
                            <strong>{day.date}</strong>
                            <small>{getClassLabel(day.date)}</small>
                        </button>
                    ))}
                </section>

                <section className="tutor-section">
                    <div className="tutor-heading">
                        <h2>For your courses</h2>
                        <span>CSC 201 · MTH 201</span>
                    </div>

                    <div className="tutor-list">
                        {filteredTutors.map((tutor) => {
                            // Find the scheduled class belonging to this tutor
                            const tutorClass = classes.find(
                                (item) => item.tutorId === tutor.id
                            )

                            return (
                                <article
                                    className={`tutor-card ${tutor.color}`}
                                    key={tutor.id}
                                >
                                    <div className="tutor-avatar">
                                        <img src={tutor.image} alt={tutor.name} />
                                    </div>

                                    <div className="tutor-info">
                                        <h3>{tutor.name}</h3>
                                        <p>{tutorClass?.course || tutor.course} · {tutorClass?.time || tutor.time}</p>
                                        <strong>{tutorClass?.price || tutor.price}</strong>
                                    </div>

                                    {tutorClass ? (
                                        <Link
                                            to={`/tutorials/details?id=${tutorClass.id}&type=class`}
                                            className="join-button"
                                        >
                                            Join
                                        </Link>
                                    ) : (
                                        <Link className="join-button" to={`/tutor/profile?id=${tutor.id}`}>
                                            View
                                        </Link>
                                    )}
                                </article>
                            )
                        })}
                    </div>

                    {filteredTutors.length === 0 && (
                        <p className="empty-message">
                            No tutors found.
                        </p>
                    )}
                </section>

                <section className="daily-classes">
                    <div className="daily-heading">
                        <h2>
                            {days.find((day) => day.date === selectedDay)?.day} {selectedDay} Dec
                        </h2>

                        <span>{getClassLabel(selectedDay)}</span>
                    </div>

                    <div className="class-list">
                        {selectedDayClasses.map((item) => {
                            const isJoined = bookedIds.includes(item.id)

                            return (
                                <Link
                                    to={`/tutorials/details?id=${item.id}&type=class`}
                                    className={`class-row ${isJoined ? 'joined' : ''}`}
                                    key={item.id}
                                >
                                    <div className="class-time">
                                        <strong>{item.time}</strong>
                                        <span>{item.duration}</span>
                                    </div>

                                    <div className="class-info">
                                        <h3>{item.title}</h3>
                                        <p>{item.tutor} · {item.venue}</p>
                                    </div>

                                    <div className="class-price">
                                        <strong>{item.price}</strong>
                                        <span>
                                            {isJoined ? 'Joined ✓' : item.seats}
                                        </span>
                                    </div>
                                </Link>
                            )
                        })}
                    </div>

                    {selectedDayClasses.length === 0 && (
                        <p className="empty-message">
                            No classes found for this day.
                        </p>
                    )}
                </section>
            </main>

            <BottomNav />
        </div>
    )
}

export default Tutorials
