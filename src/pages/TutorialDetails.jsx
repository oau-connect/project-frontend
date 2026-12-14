
import { Link, useSearchParams, useNavigate } from 'react-router'
import { tutors, classes } from '../data/tutorials'
import { useState } from 'react'
import { getBookings } from '../utils/bookings'
import { useAuth } from '../context/useAuth'
import './TutorialDetails.css'
import BottomNav from '../components/BottomNav'
import DesktopCheckout from './DesktopCheckout'

// Draws an icon from the brand pack in the current text colour
function BrandIcon({ name }) {
    const style = { '--icon': `url(/brand/icons/${name}.svg)` }
    return <span className="brand-icon" style={style} aria-hidden="true" />
}

function TutorialDetails({ checkoutId, background = false }) {
    const [searchParams] = useSearchParams()

    const selectedId = checkoutId || searchParams.get('id')
    const selectedType = searchParams.get('type')
    const isClass = Boolean(checkoutId) || selectedType === 'class'
    const navigate = useNavigate()
    const { user } = useAuth()

    // Find the selected class directly, or find a class belonging
    // to the selected tutor.
    const selectedClass = isClass
        ? classes.find((item) => item.id === selectedId)
        : classes.find((item) => item.tutorId === selectedId)

    // Find the tutor connected to that class.
    const selectedTutor = tutors.find(
        (tutor) => tutor.id === (selectedClass?.tutorId || selectedId)
    ) || tutors.find((tutor) => tutor.id === 'dayo')

    const displayTitle = isClass
        ? selectedClass?.title
        : selectedTutor.name

    const displayCourse = selectedClass?.course || selectedTutor.course

    const displayPrice = selectedClass?.price || selectedTutor.price

    // Check whether this class has already been booked.
    const joined =
        selectedClass
            ? getBookings(user?.id).some(
                (booking) => booking.id === selectedClass.id
            )
            : false

    const [saved, setSaved] = useState(false)

    function handleJoin() {
    if (!selectedClass || joined) return

    navigate(`/payment?id=${selectedClass.id}`)
}

    return (
        <div className="details-page">
            <div className="desktop-detail-nav"><BottomNav /></div>
            <header className="desktop-page-bar">Tutorial</header>
            <div className="desktop-breadcrumb">
                <Link to="/tutorials">‹ Tutorials</Link> / {displayCourse}
            </div>
            <div className="desktop-detail-grid">
            <div className="desktop-detail-main">
            <section className="detail-hero">
                <div className="hero-controls">
                    <button
                        className="circle-button"
                        onClick={() => navigate(-1)}
                    >
                        <BrandIcon name="chevron-left" />
                    </button>

                    <div>
                        <button
                            className="circle-button"
                            onClick={() => {
                                if (navigator.share) {
                                    navigator.share({
                                        title: displayTitle,
                                        text: `Check out this ${displayCourse} tutorial on OAU Connect.`,
                                        url: window.location.href,
                                    })
                                } else {
                                    navigator.clipboard.writeText(
                                        window.location.href
                                    ).then(() => alert('Link copied!'))
                                }
                            }}
                            aria-label="Share tutorial"
                        >
                            <BrandIcon name="share" />
                        </button>

                        <button
                            className="circle-button"
                            onClick={() => setSaved(!saved)}
                            aria-label="Save tutorial"
                        >
                            {saved ? '♥' : <BrandIcon name="heart" />}
                        </button>
                    </div>
                </div>

                <img
                    className="detail-hero-image"
                    src="/brand/photos/tutor-whiteboard.jpg"
                    alt="University students in a learning environment"
                />
            </section>

            <main className="details-content">
                <span className="course-tag">
                    {displayCourse} · For your course
                </span>

                <h1>{selectedClass?.longTitle || displayTitle}</h1>

                <section className="tutor-profile">
                    <img
                        className="detail-avatar"
                        src={selectedTutor.image}
                        alt={selectedTutor.name}
                    />

                    <div>
                        <h2>{selectedTutor.name}</h2>
                        <p>{selectedTutor.level || selectedTutor.course} · tutor</p>
                    </div>

                    <Link
                        to={`/tutor/profile?id=${selectedTutor.id}`}
                        className="profile-link"
                    >
                        Profile
                    </Link>
                </section>

                <section className="detail-stats">
                    <article>
                        <BrandIcon name="calendar" />
                        <h3>{selectedClass?.sessions || selectedClass?.duration || '4 sessions'}</h3>
                        <p>{selectedClass?.sessionDays || `${selectedClass?.date || 13} Dec`}</p>
                    </article>

                    <article>
                        <BrandIcon name="clock" />
                        <h3>{selectedClass?.timeRange || selectedClass?.time || '4–6 PM'}</h3>
                        <p>
                            <span className="mobile-only-detail">{selectedClass?.venue || 'ETF 2'}</span>
                            <span className="desktop-only-detail">{selectedClass?.duration || '2 hrs'} each</span>
                        </p>
                    </article>

                    {/* Only the desktop design has a separate room card */}
                    <article className="desktop-only-detail">
                        <BrandIcon name="location" />
                        <h3>{selectedClass?.venue || 'ETF 2'}</h3>
                        <p>{selectedClass?.faculty || 'Room'}</p>
                    </article>

                    <article>
                        <BrandIcon name="seat" />
                        <h3>{selectedClass?.seats || '4 left'}</h3>
                        <p>{selectedClass?.totalSeats ? `of ${selectedClass.totalSeats} seats` : 'Available seats'}</p>
                    </article>
                </section>

                <div className="joined-info">
                    <div className="joined-avatars">
                        <span>A</span>
                        <span>M</span>
                        <span>F</span>
                        <span>S</span>
                    </div>

                    <p>
                        <strong>{joined ? 13 : 12} joined</strong>
                        {' '}· starts Sat 13 Dec
                    </p>
                </div>

                <section className="coverage-section">
                    <h2>What you'll cover</h2>

                    <ul>
                        <li>Linked lists, stacks and queues</li>
                        <li>Trees and how to traverse them</li>
                        <li className="desktop-only-detail">Sorting, searching and Big-O</li>
                        <li>Past questions that keep coming back</li>
                    </ul>
                </section>
            </main>
            </div>
            <div className="desktop-checkout-slot">
                <DesktopCheckout selectedClass={selectedClass} joined={joined} background={background} />
            </div>
            </div>

            <footer className="join-footer">
                <div>
                    <h2>{displayPrice}</h2>
                    <p>
                        {selectedClass && !selectedClass.sessions
                            ? `${selectedClass.duration} session`
                            : 'for 4 sessions'}
                        {' '}· Novac fee at checkout
                    </p>
                </div>

                <button
                    onClick={handleJoin}
                    disabled={!selectedClass || joined}
                >
                    {!selectedClass
                        ? 'Unavailable'
                        : joined
                            ? 'Joined ✓'
                            : 'Join'}
                </button>
            </footer>
        </div>
    )
}

export default TutorialDetails
