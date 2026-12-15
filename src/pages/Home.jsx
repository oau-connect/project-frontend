import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  CalendarCountSkeleton,
  EmptyState,
  InlineErrorState,
  TutorialCardsSkeleton,
} from '../components/AsyncState'
import BottomNav, { BrandIcon } from '../components/BottomNav'
import { useAuth } from '../context/useAuth'
import { useAsyncResource } from '../hooks/useAsyncResource'
import PostDetail from './PostDetail'
import { tutorialService } from '../services/tutorials.js'
import {
  formatNaira,
  getLagosDateWindow,
  getNextTimetableSlot,
  getTutorialSlotsForDate,
  normalizeCourseCode,
} from '../utils/tutorialCalendar.js'
import './Home.css'

const news = [
  ['CSC 201 · Dayo · 2h ago', 'Saturday’s class moves to ETF 2'],
  ['Faculty of Science · 5h ago', 'Week 6 lecture notes are up'],
  ['Student Union · Yesterday', 'Exam timetable is out'],
]

function tutorDisplayName(tutorial) {
  return tutorial.tutor?.tutorProfile?.displayName || tutorial.tutor?.fullName || 'Tutor'
}

function tutorialAvailability(tutorial) {
  if (tutorial.enrolmentStatus === 'active') return 'Enrolled'
  if (tutorial.enrolmentStatus === 'pending') return 'Payment pending'
  if (tutorial.enrolmentStatus === 'expired') return 'Renewal needed'
  if (tutorial.remainingSeats === 0) return 'Full'
  return tutorial.remainingSeats === null ? 'Available' : `${tutorial.remainingSeats} left`
}

function Home() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [welcome, setWelcome] = useState(() => {
    try {
      return !sessionStorage.getItem(`oc-home-welcome:${user?.id}`)
    } catch {
      return false
    }
  })
  const [filter, setFilter] = useState('For you')
  const [selectedDateKey, setSelectedDateKey] = useState(null)
  const [search, setSearch] = useState('')
  const [now] = useState(() => new Date())
  const dates = useMemo(() => getLagosDateWindow(now), [now])
  const selectedDate = dates.find((date) => date.dateKey === selectedDateKey) || dates[0]
  const loadTutorials = useCallback((signal) => tutorialService.list({}, { signal }), [])
  const loadTimetable = useCallback(
    (signal) => tutorialService.getStudentTimetable({ signal }),
    [],
  )
  const catalogue = useAsyncResource(loadTutorials)
  const timetable = useAsyncResource(loadTimetable)
  const tutorials = catalogue.data || []
  const activeTimetable = timetable.data || []
  const dailyTutorials = getTutorialSlotsForDate(tutorials, selectedDate)
  const nextClass = getNextTimetableSlot(activeTimetable, dates, now)
  const nextTutorial = tutorials.find((item) => item.id === nextClass?.slot.tutorialId)
  const enrolledClassCount = dates.reduce((count, date) => {
    const day = activeTimetable.find((item) => item.dayOfWeek === date.dayOfWeek)
    return count + (Array.isArray(day?.slots) ? day.slots.length : 0)
  }, 0)
  const profileName = user?.firstName || user?.fullName?.split(/\s+/)[0] || ''
  const courseCodes = new Set((user?.courses || []).map(normalizeCourseCode).filter(Boolean))
  const recommendations = tutorials
    .filter((tutorial) => courseCodes.has(normalizeCourseCode(tutorial.courseCode)))
    .slice(0, 3)
  const courseLabel = user?.courses?.slice(0, 2).join(' · ')

  function handleSearch(event) {
    event.preventDefault()
    const query = search.trim()
    navigate(query ? `/tutorials?search=${encodeURIComponent(query)}` : '/tutorials')
  }

  function dismissWelcome() {
    try {
      sessionStorage.setItem(`oc-home-welcome:${user?.id}`, '1')
    } catch {
      // The welcome notice is optional when browser storage is unavailable.
    }
    setWelcome(false)
  }

  return (
    <div className="home-page oc-home motion-page">
      <header className="oc-home-header">
        <Link to="/">
          <img className="oc-home-mark" src="/brand/logo/oau-connect-mark.svg" alt="OAU Connect" />
        </Link>
        <Link className="oc-home-avatar" to="/profile" aria-label="Open profile">
          {profileName[0]?.toUpperCase() || '?'}
        </Link>
        <div className="oc-home-desktop-bar">
          <strong>Home</strong>
          <form onSubmit={handleSearch}>
            <BrandIcon name="search" />
            <input
              aria-label="Search tutorials"
              placeholder="Search tutorials, courses, tutors"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </form>
          <Link to="/#campus-news" aria-label="Campus updates"><BrandIcon name="bell" /></Link>
        </div>
      </header>

      <main className="oc-home-content">
        <div className="oc-home-main">
          <h1>Hi{profileName ? `, ${profileName}` : ''}</h1>
          <p className="oc-home-date">
            {dates[0].weekday}, {dates[0].day} {dates[0].monthLong} · {enrolledClassCount} enrolled classes in the next five days
          </p>

          {welcome && (
            <div className="oc-welcome-toast motion-notification">
              <img src="/brand/logo/oau-connect-mark-white.svg" alt="" />
              <div>
                <strong>Welcome{profileName ? `, ${profileName}` : ''}</strong>
                <p>{user?.courses?.length || 0} courses saved to your profile.</p>
              </div>
              <button type="button" aria-label="Dismiss welcome" onClick={dismissWelcome}>×</button>
            </div>
          )}

          {timetable.status === 'loading' ? (
            <section className="oc-next-pass" aria-busy="true">
              <CalendarCountSkeleton />
              <p>Loading your enrolled schedule</p>
            </section>
          ) : timetable.status === 'error' ? (
            <InlineErrorState message={timetable.error?.message} onRetry={timetable.retry} />
          ) : nextClass ? (
            <section className="oc-next-pass motion-card">
              <div className="oc-pass-top">
                <span>Next enrolled tutorial</span>
                <span>{nextClass.date.weekdayShort} {nextClass.date.day} {nextClass.date.monthShort}</span>
              </div>
              <div className="oc-pass-body">
                <div>
                  <h2>{nextTutorial?.courseCode || nextClass.slot.tutorialTitle}</h2>
                  <p>{nextClass.slot.tutorialTitle} · {nextClass.slot.location}</p>
                  <p>{nextClass.slot.startTime}–{nextClass.slot.endTime}</p>
                </div>
              </div>
              <Link className="oc-home-next-link" to="/week">View my timetable</Link>
            </section>
          ) : (
            <section className="oc-empty-pass">
              <div>
                <p>{enrolledClassCount ? 'No scheduled class in the next five days' : 'No active tutorial enrolments'}</p>
                <h2>Your timetable will show active, paid tutorial schedules here.</h2>
                <Link to="/tutorials">Explore published tutorials</Link>
              </div>
            </section>
          )}

          <div className="oc-quick-actions">
            <Link to="/tutorials"><BrandIcon name="search" />Find tutorials</Link>
            <Link to="/week"><BrandIcon name="calendar" />My week</Link>
          </div>

          <section className="oc-home-week">
            <div className="oc-home-heading">
              <h2>Next five days</h2>
              <Link to="/tutorials">Browse all tutorials</Link>
            </div>
            <div className="oc-week-days" aria-label="Select a date">
              {dates.map((date) => {
                const count = catalogue.status === 'success'
                  ? getTutorialSlotsForDate(tutorials, date).length
                  : 0
                return (
                  <button
                    key={date.dateKey}
                    type="button"
                    className={selectedDate.dateKey === date.dateKey ? 'selected' : ''}
                    aria-pressed={selectedDate.dateKey === date.dateKey}
                    onClick={() => setSelectedDateKey(date.dateKey)}
                  >
                    {date.isToday ? 'Today' : date.weekdayShort}
                    <strong>{date.day}</strong>
                    {catalogue.status === 'loading'
                      ? <CalendarCountSkeleton />
                      : <small>{count} {count === 1 ? 'class' : 'classes'}</small>}
                  </button>
                )
              })}
            </div>
            <div className="oc-home-heading">
              <h2>{selectedDate.weekday} {selectedDate.day} {selectedDate.monthShort}</h2>
              {catalogue.status === 'success' && <span>{dailyTutorials.length} scheduled</span>}
            </div>
            {catalogue.status === 'loading' ? (
              <TutorialCardsSkeleton count={2} />
            ) : catalogue.status === 'error' ? (
              <InlineErrorState message={catalogue.error?.message} onRetry={catalogue.retry} />
            ) : dailyTutorials.length ? (
              <div className="oc-schedule">
                {dailyTutorials.map(({ tutorial, slot }) => (
                  <Link key={`${tutorial.id}-${slot.id}`} to={`/tutorials/details?id=${encodeURIComponent(tutorial.id)}`}>
                    <div>{slot.startTime}–{slot.endTime}</div>
                    <div>
                      <strong>{tutorial.title}</strong>
                      <small>{tutorDisplayName(tutorial)} · {slot.location}</small>
                    </div>
                    <strong>{tutorialAvailability(tutorial)}</strong>
                  </Link>
                ))}
              </div>
            ) : catalogue.status === 'success' ? (
              <EmptyState title="No published tutorials scheduled for this date" />
            ) : null}
          </section>
        </div>

        <aside className="oc-home-side">
          <section className="oc-desktop-recommend">
            <div className="oc-home-heading">
              <h2>For your courses</h2>
              <span>{courseLabel || 'No courses selected'}</span>
            </div>
            {catalogue.status === 'loading' ? (
              <TutorialCardsSkeleton count={3} />
            ) : catalogue.status === 'error' ? (
              <InlineErrorState message={catalogue.error?.message} onRetry={catalogue.retry} />
            ) : recommendations.length ? (
              <div className="oc-tutor-stack">
                {recommendations.map((tutorial) => (
                  <article key={tutorial.id}>
                    <span className="oc-tutor-initial" aria-hidden="true">
                      {tutorDisplayName(tutorial).trim()[0]?.toUpperCase() || '?'}
                    </span>
                    <div>
                      <strong>{tutorDisplayName(tutorial)}</strong>
                      <small>{tutorial.courseCode || 'Tutorial'} · {tutorial.title}</small>
                      <b>{formatNaira(tutorial.priceKobo) || 'Price unavailable'}</b>
                    </div>
                    <Link to={`/tutor/profile?id=${encodeURIComponent(tutorial.tutor.id)}`}>View</Link>
                  </article>
                ))}
              </div>
            ) : catalogue.status === 'success' ? (
              <EmptyState
                title={courseCodes.size ? 'No matching tutorials yet' : 'Add courses to your profile'}
                message={courseCodes.size ? 'Published tutorials matching your courses will appear here.' : 'Course recommendations use the courses saved in your student profile.'}
              />
            ) : null}
          </section>

          <section id="campus-news" className="oc-home-news">
            <div className="oc-home-heading">
              <h2>Campus news</h2>
              <div className="oc-news-filters">
                {['For you', 'Courses'].map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={filter === item ? 'selected' : ''}
                    onClick={() => setFilter(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
            <div className="oc-news-list">
              {news.map(([meta, title], index) => (
                <article
                  key={title}
                  className={`${index === 2 ? 'oc-news-desktop-only' : ''} ${index === 1 ? 'oc-news-first-hidden' : ''}`}
                  hidden={filter === 'Courses' && index !== 0}
                >
                  <p>{meta}</p>
                  <h3>{index === 0 ? <Link to="/?post=room-change">{title}</Link> : title}</h3>
                </article>
              ))}
            </div>
          </section>

          {catalogue.status === 'success' && recommendations[0] && (
            <section className="oc-mobile-recommend">
              <div>
                <p>For your courses</p>
                <h3>{recommendations[0].courseCode || 'Tutorial'} · {recommendations[0].title}</h3>
                <span>{formatNaira(recommendations[0].priceKobo) || 'Price unavailable'}</span>
              </div>
              <Link to={`/tutorials/details?id=${encodeURIComponent(recommendations[0].id)}`}>View</Link>
            </section>
          )}
        </aside>
      </main>

      <BottomNav />
      <PostDetail />
    </div>
  )
}

export default Home
