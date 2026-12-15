import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { EmptyState, ErrorState, LoadingState } from '../components/AsyncState'
import BottomNav from '../components/BottomNav'
import { useAsyncResource } from '../hooks/useAsyncResource'
import { tutorialService } from '../services/tutorials.js'
import { getLagosDateWindow, getTimetableSlotsForDate } from '../utils/tutorialCalendar.js'
import './Week.css'

function Week() {
    const [selectedDateKey, setSelectedDateKey] = useState(null)
    const dates = useMemo(() => getLagosDateWindow(), [])
    const selectedDate = dates.find((date) => date.dateKey === selectedDateKey) || dates[0]
    const loadTimetable = useCallback(
        (signal) => tutorialService.getStudentTimetable({ signal }),
        [],
    )
    const timetable = useAsyncResource(loadTimetable)
    const dailyClasses = getTimetableSlotsForDate(timetable.data, selectedDate)
    const weekClassCount = dates.reduce(
        (count, date) => count + getTimetableSlotsForDate(timetable.data, date).length,
        0,
    )
    const lastDate = dates[dates.length - 1]

    if (timetable.status === 'loading') {
        return <LoadingState label="Loading your enrolled tutorial schedule" variant="content" />
    }

    if (timetable.status === 'error') {
        return (
            <ErrorState
                title="Your timetable could not be loaded"
                message={timetable.error?.message}
                onRetry={timetable.retry}
            />
        )
    }

    return (
        <div className="week-page motion-page">
            <main className="week-content">
                <header className="week-header">
                    <h1>My week</h1>
                    <span>
                        {dates[0].day} {dates[0].monthShort} – {lastDate.day} {lastDate.monthShort}
                    </span>
                </header>
                <section className="week-date-selector" aria-label="Select a date">
                    {dates.map((date) => {
                        const count = getTimetableSlotsForDate(timetable.data, date).length
                        return (
                            <button
                                key={date.dateKey}
                                className={`week-date ${selectedDate.dateKey === date.dateKey ? 'selected' : ''}`}
                                onClick={() => setSelectedDateKey(date.dateKey)}
                                aria-pressed={selectedDate.dateKey === date.dateKey}
                            >
                                <span>{date.isToday ? 'Today' : date.weekdayShort}</span>
                                <strong>{date.day}</strong>
                                <small>{date.monthShort}</small>
                                <small>{count} {count === 1 ? 'class' : 'classes'}</small>
                            </button>
                        )
                    })}
                </section>
                <header className="week-day-heading">
                    <h2>{selectedDate.weekday}, {selectedDate.day} {selectedDate.monthLong}</h2>
                    <span>{dailyClasses.length} {dailyClasses.length === 1 ? 'class' : 'classes'}</span>
                </header>
                {dailyClasses.length > 0 ? (
                    <section className="week-schedule timeline" aria-label="Enrolled tutorial schedule">
                        {dailyClasses.map((item, index) => (
                            <div className="timeline-item" key={`${item.tutorialId}-${item.startTime}`}>
                                <span className="timeline-time">{item.startTime}</span>
                                <div className="timeline-marker"><span /></div>
                                <article className={`week-class-card ${index === 0 ? 'featured' : ''}`}>
                                    {index === 0 && <span className="next-label">Scheduled</span>}
                                    <h2>{item.tutorialTitle}</h2>
                                    <p>{item.startTime}–{item.endTime} · {item.location}</p>
                                </article>
                            </div>
                        ))}
                    </section>
                ) : (
                    <EmptyState
                        title={weekClassCount ? 'No enrolled tutorials on this day' : 'No enrolled tutorials this week'}
                        message={`There are no active tutorial schedules for ${selectedDate.weekday}, ${selectedDate.day} ${selectedDate.monthLong}.`}
                        action={<Link className="week-find" to="/tutorials">Explore published tutorials</Link>}
                    />
                )}
            </main>
            <BottomNav />
        </div>
    )
}

export default Week
