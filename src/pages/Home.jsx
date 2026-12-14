import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../context/useAuth'
import BottomNav, { BrandIcon } from '../components/BottomNav'
import { getBookings } from '../utils/bookings'
import { tutors, classes } from '../data/tutorials'
import PostDetail from './PostDetail'
import './Home.css'


// Campus news data

const news = [
  [
    'CSC 201 · Dayo · 2h ago',
    'Saturday’s class moves to ETF 2',
  ],
  [
    'Faculty of Science · 5h ago',
    'Week 6 lecture notes are up',
  ],
  [
    'Student Union · Yesterday',
    'Exam timetable is out',
  ],
]


// Calendar data

const shortDays = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
]

const fullDays = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]


// Retrieve the student's saved profile



function Home() {

  const navigate = useNavigate()


  // Student information and bookings

  const { user } = useAuth()
  const [bookings] = useState(() => getBookings(user?.id))
  const profile = user || { firstName: '', courses: [] }

  const booking = bookings.find(
    (item) => item.status === 'Upcoming'
  )

  const welcomeKey = `oc-home-welcome:${user?.id || 'anonymous'}`

  // Homepage states

  const [welcome, setWelcome] = useState(
    () => !sessionStorage.getItem(welcomeKey)
  )

  const [filter, setFilter] = useState('For you')
  const [day, setDay] = useState(13)
  const [search, setSearch] = useState('')


  // Student's selected course

  const course = profile.courses?.[0] || 'CSC 201'


  // Find a recommended tutorial

  const recommended = classes.find(
    (item) => item.course === 'PHY 102'
  )


  // Generate a tutorial details URL

  function detail(selectedClass) {
    return `/tutorials/details?id=${encodeURIComponent(selectedClass.id)}&type=class`
  }


  // Find the tutor for the student's booking

  const tutor = tutors.find(
    (item) => item.name === booking?.tutor
  )


  // Find classes for the selected calendar day

  const daily = classes.filter(
    (item) => Number(item.date) === day
  )


  // Handle desktop search submission

  function handleSearch(event) {
    event.preventDefault()
    navigate('/tutorials')
  }


  // Dismiss the first-visit welcome message

  function dismissWelcome() {
    sessionStorage.setItem(welcomeKey, '1')
    setWelcome(false)
  }


  return (
    <div className="home-page oc-home motion-page">

      {/* Homepage header */}

      <header className="oc-home-header">

        <Link to="/">
          <img
            className="oc-home-mark"
            src="/brand/logo/oau-connect-mark.svg"
            alt="OAU Connect"
          />
        </Link>

        <Link
          className="oc-home-avatar"
          to="/profile"
        >
          {profile.firstName[0]}
        </Link>


        {/* Desktop top navigation */}

        <div className="oc-home-desktop-bar">

          <strong>Home</strong>

          <form onSubmit={handleSearch}>

            <BrandIcon name="search" />

            <input
              aria-label="Search tutorials"
              placeholder="Search tutorials, courses, tutors"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />

          </form>

          <Link
            to="/#campus-news"
            aria-label="Campus updates"
          >
            <BrandIcon name="bell" />
          </Link>

        </div>

      </header>


      {/* Main homepage content */}

      <main className="oc-home-content">

        <div className="oc-home-main">

          {/* Student greeting */}

          <h1>
            {booking
              ? `Good afternoon, ${profile.firstName}`
              : `Hi, ${profile.firstName}`}
          </h1>

          <p className="oc-home-date">
            Saturday, 13 December · {bookings.length} classes this week
          </p>


          {/* First-visit welcome message */}

          {!booking && welcome && (

            <div className="oc-welcome-toast motion-notification">

              <img
                src="/brand/logo/oau-connect-mark-white.svg"
                alt=""
              />

              <div>

                <strong>Welcome, {profile.firstName}</strong>

                <p>
                  You’re set up with {profile.courses?.length || 0} courses.
                </p>

              </div>

              <button
                aria-label="Dismiss welcome"
                onClick={dismissWelcome}
              >
                ×
              </button>

            </div>

          )}


          {/* Display a pass if the student has a booking */}

          {booking ? (

            <section className="oc-next-pass">

              <div className="oc-pass-top">

                <span>Next class</span>

                <span>
                  {booking.demo
                    ? 'Demo booking'
                    : 'Pass ready'}
                </span>

              </div>


              {/* Booked tutorial information */}

              <div className="oc-pass-body">

                <div>

                  <h2>{booking.course}</h2>

                  <p>
                    {booking.title} · {booking.venue}
                  </p>

                  <p className="oc-pass-tutor">

                    {tutor?.image && (
                      <img
                        src={tutor.image}
                        alt=""
                      />
                    )}

                    with {booking.tutor}

                  </p>

                  <p>{booking.time}</p>

                </div>


                {/* Pass preview */}

                <Link
                  to="/pass"
                  className="oc-pass-preview"
                >

                  <BrandIcon name="pass" />

                  <small>
                    {booking.demo
                      ? 'Demo pass'
                      : 'View pass'}
                  </small>

                </Link>

              </div>


              {/* Mobile pass button */}

              <Link
                className="oc-pass-mobile-action"
                to="/pass"
              >
                Tap to show your pass
              </Link>


              {/* Desktop pass button */}

              <div className="oc-pass-desktop-actions">

                <Link to="/pass">
                  Show my pass
                </Link>

              </div>

            </section>

          ) : (

            /* Empty state for students without bookings */

            <section className="oc-empty-pass">

              <img
                src="/brand/illustrations/waiting.jpg"
                alt="Student waiting on campus"
              />

              <div>

                <p>No classes yet</p>

                <h2>
                  Your pass shows up here once you join a tutorial.
                </h2>

                <Link to="/tutorials">
                  Find tutorials for {course}
                </Link>

              </div>

            </section>

          )}


          {/* Mobile quick actions */}

          {booking && (

            <div className="oc-quick-actions">

              <Link to="/tutorials">

                <BrandIcon name="search" />

                Find tutorials

              </Link>

              <Link to="/week">

                <BrandIcon name="calendar" />

                My week

              </Link>

            </div>

          )}


          {/* Desktop weekly calendar */}

          <section className="oc-home-week">

            <div className="oc-home-heading">

              <h2>This week</h2>

              <Link to="/tutorials">
                Find more tutorials
              </Link>

            </div>


            {/* Calendar day selection */}

            <div className="oc-week-days">

              {shortDays.map((dayName, index) => {

                const date = index + 8

                const count = classes.filter(
                  (item) => Number(item.date) === date
                ).length

                return (

                  <button
                    key={dayName}
                    className={
                      day === date ? 'selected' : ''
                    }
                    onClick={() => setDay(date)}
                  >

                    {dayName}

                    <strong>{date}</strong>

                    <small>
                      {count
                        ? `${count} ${count === 1 ? 'class' : 'classes'}`
                        : 'no class'}
                    </small>

                  </button>

                )

              })}

            </div>


            {/* Selected day heading */}

            <div className="oc-home-heading">

              <h2>
                {fullDays[day - 8]} {day}
              </h2>

              <span>
                {daily.length} classes
              </span>

            </div>


            {/* Selected day's tutorial schedule */}

            <div className="oc-schedule">

              {daily.map((selectedClass) => (

                <Link
                  key={selectedClass.id}
                  to={detail(selectedClass)}
                >

                  <div>
                    {selectedClass.time}
                  </div>

                  <div>

                    <strong>
                      {selectedClass.title}
                    </strong>

                    <small>
                      {selectedClass.tutor} · {selectedClass.venue}
                    </small>

                  </div>

                  <strong>

                    {bookings.some(
                      (item) => item.id === selectedClass.id
                    )
                      ? 'Booked'
                      : selectedClass.price}

                  </strong>

                </Link>

              ))}

              {!daily.length && (
                <p>No classes</p>
              )}

            </div>

          </section>

        </div>


        {/* Desktop right column */}

        <aside className="oc-home-side">

          {/* Recommended tutors */}

          <section className="oc-desktop-recommend">

            <div className="oc-home-heading">

              <h2>For your courses</h2>

              <span>
                {profile.courses?.slice(0, 2).join(' · ')
                  || 'CSC 201 · MTH 201'}
              </span>

            </div>


            {/* Stacked tutor cards */}

            <div className="oc-tutor-stack">

              {tutors.slice(0, 3).map((selectedTutor) => {

                const selectedClass = classes.find(
                  (item) => item.tutorId === selectedTutor.id
                )

                return (

                  <article key={selectedTutor.id}>

                    {selectedTutor.image ? (

                      <img
                        src={selectedTutor.image}
                        alt=""
                      />

                    ) : (

                      <span className="oc-tutor-initial">
                        {selectedTutor.name[0]}
                      </span>

                    )}

                    <div>

                      <strong>
                        {selectedTutor.name}
                      </strong>

                      <small>
                        {selectedClass?.course || selectedTutor.course}
                        {' · '}
                        {selectedClass
                          ? `${fullDays[selectedClass.date - 8]} ${selectedClass.time}`
                          : selectedTutor.time}
                      </small>

                      <b>
                        {selectedClass?.price || selectedTutor.price}
                      </b>

                    </div>

                    <Link
                      to={
                        selectedClass
                          ? detail(selectedClass)
                          : `/tutor/profile?id=${selectedTutor.id}`
                      }
                    >
                      {selectedClass ? 'Join' : 'View'}
                    </Link>

                  </article>

                )

              })}

            </div>

          </section>


          {/* Campus news section */}

          <section
            id="campus-news"
            className="oc-home-news"
          >

            <div className="oc-home-heading">

              <h2>Campus news</h2>


              {/* News filters */}

              <div className="oc-news-filters">

                {['For you', 'Courses'].map((item) => (

                  <button
                    key={item}
                    className={
                      filter === item ? 'selected' : ''
                    }
                    onClick={() => setFilter(item)}
                  >
                    {item}
                  </button>

                ))}

              </div>

            </div>


            {/* News articles */}

            <div className="oc-news-list">

              {news.map(([meta, title], index) => (

                <article
                  key={title}
                  className={`
                                        ${index === 2 ? 'oc-news-desktop-only' : ''}
                                        ${!booking && index === 1 ? 'oc-news-first-hidden' : ''}
                                    `}
                  hidden={
                    filter === 'Courses' && index !== 0
                  }
                >

                  <p>{meta}</p>

                  <h3>

                    {index === 0 ? (

                      <Link to="/?post=room-change">
                        {title}
                      </Link>

                    ) : (

                      title

                    )}

                  </h3>

                </article>

              ))}

            </div>

          </section>


          {/* Mobile recommended tutorial */}

          <section className="oc-mobile-recommend">

            <div>

              <p>For your courses</p>

              <h3>PHY 102 weekend tutorial</h3>

              <span>₦3,500 · 6 seats left</span>

            </div>

            <Link
              to={
                recommended
                  ? detail(recommended)
                  : '/tutorials'
              }
            >
              View
            </Link>

          </section>

        </aside>

      </main>


      {/* Mobile navigation and desktop sidebar */}

      <BottomNav />


      {/* S02 - Post Detail bottom sheet */}

      <PostDetail />

    </div>
  )
}

export default Home