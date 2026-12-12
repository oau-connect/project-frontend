import { Link, useSearchParams, useNavigate } from 'react-router'
import { tutors, classes } from '../data/tutorials'
import './TutorProfile.css'
import BottomNav from '../components/BottomNav'

function TutorProfile() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const selectedId = searchParams.get('id')
  const selectedTutor = tutors.find(
    (tutor) => tutor.id === selectedId
  ) || tutors.find((tutor) => tutor.id === 'dayo')

  return (
    <div className="tutor-profile-page">
      <header className="profile-page-header">
        <button
          type="button"
          className="circle-button"
          aria-label="Go back"
          onClick={() => navigate(-1)}
        >
          ‹
        </button>
        <h2>Tutor Profile</h2>
      </header>

      <section className="profile-hero">
        <img
          src={selectedTutor.image}
          alt={selectedTutor.name}
        />

        <h1>{selectedTutor.name}</h1>
        <p>{selectedTutor.course} · Obafemi Awolowo University</p>
        <span>{selectedTutor.course} Tutor</span>
      </section>

      <section className="profile-about">
        <h2>About {selectedTutor.name}</h2>
        <p>{selectedTutor.bio}</p>
      </section>

      <section className="profile-stats">
        <article>
          <h3>{selectedTutor.rating}</h3>
          <p>Rating</p>
        </article>

        <article>
          <h3>{selectedTutor.studentsTaught}</h3>
          <p>Students taught</p>
        </article>

        <article>
          <h3>{selectedTutor.experience}</h3>
          <p>Experience</p>
        </article>
      </section>

      <section className="profile-classes">
        <h2>Upcoming tutorials</h2>
        {classes.filter((item) => item.tutorId === selectedTutor.id).map((item) => (
          <article key={item.id}>
            <Link to={`/tutorials/details?id=${item.id}&type=class`}>
              <h3>{item.title}</h3>
              <p>{item.course} · {item.time}</p>
              <strong>{item.price}</strong>
            </Link>
          </article>
        ))}
      </section>

      <BottomNav />
    </div>
  )
}

export default TutorProfile
