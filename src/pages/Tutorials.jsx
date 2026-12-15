import { useCallback, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
    CalendarCountSkeleton,
    EmptyState,
    ErrorState,
    TutorialCardsSkeleton,
} from '../components/AsyncState'
import BottomNav, { BrandIcon } from '../components/BottomNav'
import { useAuth } from '../context/useAuth'
import { useAsyncResource } from '../hooks/useAsyncResource'
import { tutorialService } from '../services/tutorials.js'
import {
    formatNaira,
    getLagosDateWindow,
    getNextScheduleSortValue,
    getTutorialSlotsForDate,
    normalizeCourseCode,
} from '../utils/tutorialCalendar.js'
import './Tutorials.css'

const filters = [
    { value: 'all', label: 'All' },
    { value: 'courses', label: 'For your courses' },
    { value: 'week', label: 'Next five days' },
    { value: 'price', label: 'Under ₦5,000' },
]

const weekdayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function tutorDisplayName(tutorial) {
    return tutorial.tutor?.tutorProfile?.displayName || tutorial.tutor?.fullName || 'Tutor'
}

function availabilityLabel(tutorial) {
    if (tutorial.enrolmentStatus === 'active') return 'Enrolled'
    if (tutorial.enrolmentStatus === 'pending') return 'Payment pending'
    if (tutorial.enrolmentStatus === 'expired') return 'Renewal needed'
    if (tutorial.remainingSeats === 0) return 'Full'
    return tutorial.remainingSeats === null ? 'No seat limit' : `${tutorial.remainingSeats} left`
}

function Tutorials() {
    const [searchParams] = useSearchParams()
    const { user } = useAuth()
    const [searchOpen, setSearchOpen] = useState(false)
    const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '')
    const [selectedDateKey, setSelectedDateKey] = useState(null)
    const [view, setView] = useState('Grid')
    const [filter, setFilter] = useState('all')
    const [sort, setSort] = useState('Soonest')
    const [now] = useState(() => new Date())
    const dates = useMemo(() => getLagosDateWindow(now), [now])
    const selectedDate = dates.find((date) => date.dateKey === selectedDateKey) || dates[0]
    const requestFilters = useMemo(() => ({
        search: searchTerm,
        ...(filter === 'price' ? { maxPrice: 500000 } : {}),
    }), [filter, searchTerm])
    const loadTutorials = useCallback(
        (signal) => tutorialService.list(requestFilters, { signal }),
        [requestFilters],
    )
    const catalogue = useAsyncResource(loadTutorials)
    const tutorials = catalogue.data || []
    const courseCodes = new Set((user?.courses || []).map(normalizeCourseCode).filter(Boolean))
    const matchingTutorials = tutorials.filter((tutorial) => {
        if (filter === 'courses' && !courseCodes.has(normalizeCourseCode(tutorial.courseCode))) return false
        if (filter === 'week' && !tutorial.scheduleSlots?.some((slot) =>
            dates.some((date) => date.dayOfWeek === slot.dayOfWeek))) return false
        return true
    })
    const visibleTutorials = [...matchingTutorials].sort((first, second) => {
        if (sort === 'Price') return first.priceKobo - second.priceKobo
        return getNextScheduleSortValue(first, now) - getNextScheduleSortValue(second, now)
    })
    const selectedDayClasses = getTutorialSlotsForDate(visibleTutorials, selectedDate)
    const tutors = [...new Map(visibleTutorials.map((tutorial) => [
        tutorial.tutor.id,
        tutorial.tutor,
    ])).values()]

    if (catalogue.status === 'error') {
        return (
            <>
                <ErrorState
                    title="Tutorials could not be loaded"
                    message={catalogue.error?.message}
                    onRetry={catalogue.retry}
                />
                <BottomNav />
            </>
        )
    }

    return (
        <div className={`tutorials-page motion-page ${view === 'Calendar' ? 'calendar-view' : ''}`}>
            <div className="tutorial-desktop-bar">
                <strong>Tutorials</strong>
                <label>
                    <BrandIcon name="search" />
                    <input
                        aria-label="Search tutorials"
                        placeholder="Search tutorials, courses, tutors or locations"
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                    />
                </label>
                <Link to="/#campus-news" aria-label="Campus updates"><BrandIcon name="bell" /></Link>
            </div>
            <main className="tutorials-content">
                <header className="tutorials-header">
                    <h1>Tutorials</h1>
                    <button
                        type="button"
                        className="search-button"
                        aria-label={searchOpen ? 'Close search' : 'Open search'}
                        aria-expanded={searchOpen}
                        onClick={() => setSearchOpen((open) => !open)}
                    >
                        <BrandIcon name="search" />
                    </button>
                </header>

                {searchOpen && (
                    <div className="tutorial-search">
                        <input
                            type="search"
                            aria-label="Search tutorials, courses, tutors or locations"
                            placeholder="Search tutorials, courses, tutors or locations"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                        />
                        {searchTerm && (
                            <button type="button" aria-label="Clear search" onClick={() => setSearchTerm('')}>×</button>
                        )}
                    </div>
                )}

                <div className="tutorial-desktop-controls">
                    <p>{catalogue.status === 'loading' ? 'Loading published tutorials…' : `${tutorials.length} published tutorials`}</p>
                    <div className="tutorial-view-switch" aria-label="Tutorial view">
                        {['Grid', 'Calendar'].map((option) => (
                            <button
                                type="button"
                                key={option}
                                className={view === option ? 'selected' : ''}
                                aria-pressed={view === option}
                                onClick={() => setView(option)}
                            >
                                {option}
                            </button>
                        ))}
                    </div>
                </div>

                <div className={`tutorial-filters ${searchOpen ? 'search-active' : ''}`} aria-label="Filter tutorials">
                    {filters.map((option) => (
                        <button
                            type="button"
                            key={option.value}
                            className={filter === option.value ? 'selected' : ''}
                            aria-pressed={filter === option.value}
                            onClick={() => setFilter(option.value)}
                        >
                            {option.label}
                        </button>
                    ))}
                    <select aria-label="Sort tutorials" value={sort} onChange={(event) => setSort(event.target.value)}>
                        <option value="Soonest">Sort: Soonest</option>
                        <option value="Price">Sort: Price</option>
                    </select>
                </div>

                <section className="tutorial-grid" aria-label="Published tutorials">
                    {catalogue.status === 'loading' ? (
                        <TutorialCardsSkeleton count={6} />
                    ) : visibleTutorials.map((item, index) => {
                        const tutorName = tutorDisplayName(item)
                        const firstSlot = item.scheduleSlots[0]
                        return (
                            <Link
                                className="tutorial-grid-card motion-card"
                                key={item.id}
                                to={`/tutorials/details?id=${encodeURIComponent(item.id)}`}
                            >
                                <div className={`tutorial-grid-banner ${index % 2 ? 'medium' : ''}`}>
                                    <small>{firstSlot ? `${weekdayNames[firstSlot.dayOfWeek]} schedule` : 'Schedule not listed'}</small>
                                    <h2>{item.courseCode || item.title}</h2>
                                </div>
                                <div className="tutorial-grid-body">
                                    <h3>{item.title}</h3>
                                    <div className="tutorial-grid-tutor">
                                        <span className="tutorial-avatar-placeholder" aria-hidden="true">
                                            {tutorName.trim()[0]?.toUpperCase() || '?'}
                                        </span>
                                        <strong>{tutorName}</strong>
                                    </div>
                                    <p>
                                        {firstSlot
                                            ? `${weekdayNames[firstSlot.dayOfWeek]} · ${firstSlot.startTime} · ${firstSlot.location}`
                                            : 'Schedule details unavailable'}
                                    </p>
                                    <footer>
                                        <strong>{formatNaira(item.priceKobo) || 'Price unavailable'}</strong>
                                        <span>{availabilityLabel(item)}</span>
                                    </footer>
                                    <span className="tutorial-card-view">View details</span>
                                </div>
                            </Link>
                        )
                    })}
                </section>

                {catalogue.status === 'success' && !visibleTutorials.length && (
                    <EmptyState
                        title={tutorials.length ? 'No tutorials match this filter' : 'No published tutorials yet'}
                        message={tutorials.length
                            ? 'Try another filter or search term.'
                            : 'Published tutorials will appear here when tutors make them available.'}
                        action={filter !== 'all'
                            ? <button className="motion-button" type="button" onClick={() => setFilter('all')}>Show all tutorials</button>
                            : null}
                    />
                )}

                <section className="date-selector" aria-label="Select a tutorial date">
                    {dates.map((date) => {
                        const count = catalogue.status === 'success'
                            ? getTutorialSlotsForDate(visibleTutorials, date).length
                            : 0
                        return (
                            <button
                                type="button"
                                key={date.dateKey}
                                className={`date-card ${selectedDate.dateKey === date.dateKey ? 'selected' : ''}`}
                                aria-pressed={selectedDate.dateKey === date.dateKey}
                                onClick={() => setSelectedDateKey(date.dateKey)}
                            >
                                <span>{date.isToday ? 'Today' : date.weekdayShort}</span>
                                <strong>{date.day}</strong>
                                <small>{date.monthShort}</small>
                                {catalogue.status === 'loading'
                                    ? <CalendarCountSkeleton />
                                    : <small>{count} {count === 1 ? 'class' : 'classes'}</small>}
                            </button>
                        )
                    })}
                </section>

                <section className="tutor-section">
                    <div className="tutor-heading">
                        <h2>{filter === 'courses' ? 'Tutors for your courses' : 'Tutors with published tutorials'}</h2>
                        <span>{courseCodes.size ? user.courses.slice(0, 2).join(' · ') : ''}</span>
                    </div>
                    {catalogue.status === 'loading' ? (
                        <TutorialCardsSkeleton count={2} />
                    ) : tutors.length ? (
                        <div className="tutor-list">
                            {tutors.map((tutor, index) => {
                                const tutorTutorials = visibleTutorials.filter((item) => item.tutor.id === tutor.id)
                                const tutorName = tutor.tutorProfile?.displayName || tutor.fullName
                                const featured = tutorTutorials[0]
                                return (
                                    <article className={`tutor-card ${['light', 'medium', 'dark'][index % 3]} motion-card`} key={tutor.id}>
                                        <div className="tutor-avatar" aria-hidden="true">
                                            {tutorName.trim()[0]?.toUpperCase() || '?'}
                                        </div>
                                        <div className="tutor-info">
                                            <h3>{tutorName}</h3>
                                            <p>{featured.courseCode || featured.title} · {tutorTutorials.length} published</p>
                                        </div>
                                        <Link className="join-button motion-button" to={`/tutor/profile?id=${encodeURIComponent(tutor.id)}`}>View</Link>
                                    </article>
                                )
                            })}
                        </div>
                    ) : catalogue.status === 'success' ? (
                        <p className="empty-message">No tutor profiles match the published tutorials.</p>
                    ) : null}
                </section>

                <section className="daily-classes">
                    <div className="daily-heading">
                        <h2>{selectedDate.weekday} {selectedDate.day} {selectedDate.monthLong}</h2>
                        {catalogue.status === 'success' && (
                            <span>{selectedDayClasses.length} scheduled</span>
                        )}
                    </div>
                    {catalogue.status === 'loading' ? (
                        <TutorialCardsSkeleton count={2} />
                    ) : selectedDayClasses.length ? (
                        <div className="class-list">
                            {selectedDayClasses.map(({ tutorial, slot }) => (
                                <Link
                                    to={`/tutorials/details?id=${encodeURIComponent(tutorial.id)}`}
                                    className="class-row motion-card"
                                    key={`${tutorial.id}-${slot.id}`}
                                >
                                    <div className="class-time">
                                        <strong>{slot.startTime}</strong>
                                        <span>{slot.endTime}</span>
                                    </div>
                                    <div className="class-info">
                                        <h3>{tutorial.title}</h3>
                                        <p>{tutorDisplayName(tutorial)} · {slot.location}</p>
                                    </div>
                                    <div className="class-price">
                                        <strong>{formatNaira(tutorial.priceKobo) || 'Price unavailable'}</strong>
                                        <span>{availabilityLabel(tutorial)}</span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    ) : catalogue.status === 'success' ? (
                        <EmptyState
                            title="No published tutorials scheduled for this date"
                            message="Choose another date to see its actual tutorial schedule."
                        />
                    ) : null}
                </section>
            </main>
            <BottomNav />
        </div>
    )
}

export default Tutorials
