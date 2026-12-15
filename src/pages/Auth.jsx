import { useLocation } from 'react-router';
import { useAuth } from '../context/useAuth';
import { createLoginPayload, createSignupPayload, getAuthErrorMessage } from '../auth/auth-payloads';
import { getPostAuthDestination, getRoleHomePath } from '../auth/route-policy';
import { markIntroCompleted } from '../auth/intro-state';
import { LoadingState } from '../components/AsyncState';
import IconButton from '../components/IconButton';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import './Auth.css';
const campusImage = '/brand/photos/students-duo.jpg';
const tutorImage = '/brand/photos/tutor-whiteboard.jpg';

function AuthRestoreNotice({ status, retryRestore }) {
    if (status === 'temporarily-unavailable') {
        return (
            <div className="auth-message" role="alert">
                <p>Your saved session could not be checked. You can still continue with authentication.</p>
                <button className="motion-button" type="button" onClick={() => void retryRestore()}>
                    Retry session check
                </button>
            </div>
        )
    }

    return null
}
function Logo({ large = false, white = false }) {
    return <img className={`auth-logo ${large ? 'large' : ''}`} src={`/brand/logo/oau-connect-${large ? 'mark' : 'lockup'}${white ? '-white' : ''}.svg`} alt="OAU Connect" />;
}
export function Splash() {
    const navigate = useNavigate();
    useEffect(() => {
        const timer = setTimeout(() => {
            navigate('/intro', { replace: true });
        }, 1800);
        return () => clearTimeout(timer);
    }, [navigate]);
    return (<main className="splash-screen motion-page">
        <div className="splash-brand">
            <Logo large white />
            <h1>OAU
                <br />Connect
            </h1>
        </div>
        <p>Payments by Novac</p>
    </main>);
}
export function Welcome() {
    return (<main className="welcome-screen motion-page">
        <div className="welcome-hero" style={{ backgroundImage: `url(${campusImage})` }}>
            <div className="welcome-brand">
                <Logo />
            </div>
        </div>
        <section className="welcome-panel">
            <span className="welcome-eyebrow">
                Find · pay · show your pass
            </span>
            <h1>Your campus classes, sorted.</h1>
            <p>
                Find a tutorial for your course, pay through
                Novac, and walk in with your pass.
            </p>
            <div className="welcome-actions">
                <Link to="/signup" className="auth-primary-button motion-button">
                    Create account
                </Link>
                <Link to="/login" className="auth-text-button motion-button">
                    Log in
                </Link>
            </div>
            <small>Payments by Novac · Independent student project</small>
        </section>
    </main>);
}
export function Signup() {
    const navigate = useNavigate();
    const { signup, status, loadingReason, user, retryRestore } = useAuth();
    const [role, setRole] = useState('student');
    const [showPassword, setShowPassword] = useState(false);
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const operationController = useRef(null);

    useEffect(() => () => operationController.current?.abort(), []);

    if (status === 'loading' && loadingReason === 'restore') {
        return <LoadingState label="Checking your session" variant="auth" />;
    }
    if (status === 'authenticated' && !submitting) {
        return <Navigate to={getRoleHomePath(user.role)} replace />;
    }

    async function handleSignup(event) {
        event.preventDefault();
        if (submitting || operationController.current) return;

        const form = new FormData(event.currentTarget);
        const details = Object.fromEntries(form);
        const controller = new AbortController();
        operationController.current = controller;
        setSubmitting(true);
        setMessage('');

        try {
            const user = await signup(createSignupPayload({
                ...details,
                phone: String(details.phone || ''),
                matriculationNumber: String(details.matriculationNumber || ''),
                role,
            }), { signal: controller.signal });
            markIntroCompleted();
            navigate(user?.role === 'tutor' ? '/tutor-setup' : '/student-onboarding', { replace: true });
        } catch (error) {
            if (error?.name !== 'AbortError') setMessage(getAuthErrorMessage(error));
        } finally {
            if (operationController.current === controller) operationController.current = null;
            setSubmitting(false);
        }
    }
    return (<main className="auth-page motion-page">
        <header className="auth-page-header">
            <IconButton className="auth-back-button" onClick={() => navigate(-1)} label="Go back" size="lg">
                <img src="/brand/icons/chevron-left.svg" alt="" />
            </IconButton>
            <h1>Create your account</h1>
        </header>
        <p className="auth-intro">
            First, how will you use OAU Connect?
        </p>
        <div className="role-options">
            <button type="button" className={`role-card motion-card ${role === 'student' ? 'active' : ''}`} onClick={() => setRole('student')} style={{ backgroundImage: `url(${campusImage})` }}>
                {role === 'student' && <span className="role-check">✓</span>}
                <span className="role-card-caption">
                    <strong>I'm a student</strong>
                    <small>Find and join tutorials</small>
                </span>
            </button>
            <button type="button" className={`role-card motion-card ${role === 'tutor' ? 'active' : ''}`} onClick={() => setRole('tutor')} style={{ backgroundImage: `url(${tutorImage})` }}>
                {role === 'tutor' && <span className="role-check">✓</span>}
                <span className="role-card-caption">
                    <strong>I'm a tutor</strong>
                    <small>Run classes, get paid</small>
                </span>
            </button>
        </div>
        <form className="auth-form signup-form" onSubmit={handleSignup}>
            <div className="name-row">
            <label>
                First name
                <input name="firstName" type="text" placeholder="Tolu" required />
            </label>
            <label>
                Last name
                <input name="lastName" type="text" placeholder="Adeyemi" required />
            </label>
            </div>
            <label>
                Email

                <input name="email" type="email" placeholder="you@example.com" required />
            </label>
            <label>
                Matriculation number {role === 'tutor' && <span>(optional)</span>}

                <input
                    name="matriculationNumber"
                    type="text"
                    autoCapitalize="characters"
                    placeholder="e.g. CSC/2024/118"
                    required={role === 'student'}
                />
            </label>
            <label>
                Phone number

                <div className="phone-input">
                    <span>+234</span>
                    <input name="phone" type="tel" placeholder="801 234 5678" />
                </div>
            </label>
            <label>
                Password

                <div className="password-input">
                    <input name="password" type={showPassword ? 'text' : 'password'} placeholder="At least 8 characters" minLength={8} required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? 'Hide' : 'Show'}
                    </button>
                </div>
            </label>
            <AuthRestoreNotice status={status} retryRestore={retryRestore} />
            {message && <p className="auth-message" role="alert">{message}</p>}
            <button type="submit" className="auth-primary-button motion-button" disabled={submitting}>
                {submitting ? 'Creating account…' : 'Create account'}
            </button>
        </form>
        <p className="auth-switch">
            Already have one?
            <Link to="/login">Log in</Link>
        </p>
    </main>);
}
export function Login() {
    const navigate = useNavigate();
    const location = useLocation();
    const { authenticate, status, loadingReason, user: authUser, retryRestore } = useAuth();
    const [showPassword, setShowPassword] = useState(false);
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const operationController = useRef(null);

    useEffect(() => () => operationController.current?.abort(), []);

    if (status === 'loading' && loadingReason === 'restore') {
        return <LoadingState label="Checking your session" variant="auth" />;
    }
    if (status === 'authenticated' && !submitting) {
        return <Navigate to={getRoleHomePath(authUser.role)} replace />;
    }

    async function handleLogin(event) {
        event.preventDefault();
        if (submitting || operationController.current) return;

        const form = new FormData(event.currentTarget);
        const controller = new AbortController();
        operationController.current = controller;
        setSubmitting(true);
        setMessage('');

        try {
            const user = await authenticate(
                createLoginPayload(form.get('identifier'), form.get('password')),
                { signal: controller.signal },
            );
            if (user) {
                markIntroCompleted();
                navigate(getPostAuthDestination(user.role, location.state?.from), { replace: true });
            }
        } catch (error) {
            if (error?.name !== 'AbortError') setMessage(getAuthErrorMessage(error));
        } finally {
            if (operationController.current === controller) operationController.current = null;
            setSubmitting(false);
        }
    }
    return (<main className="auth-page login-page motion-page">
        <IconButton className="auth-back-button" onClick={() => navigate(-1)} label="Go back" size="lg">
            <img src="/brand/icons/chevron-left.svg" alt="" />
        </IconButton>
        <div className="login-heading">
            <Logo large />
            <h1>Welcome back</h1>
            <p>Log in to see your classes and your pass.</p>
        </div>
        <form className="auth-form login-form" onSubmit={handleLogin}>
            <label>
                Matriculation number or email

                <input name="identifier" type="text" autoCapitalize="characters" placeholder="CSC/2024/118 or you@example.com" required />
            </label>
            <label>
                Password

                <div className="password-input">
                    <input name="password" type={showPassword ? 'text' : 'password'} placeholder="Enter your password" required />
                    <button type="button" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? 'Hide' : 'Show'}
                    </button>
                </div>
            </label>
            <AuthRestoreNotice status={status} retryRestore={retryRestore} />
            <button type="button" className="forgot-password" onClick={() => setMessage('Password recovery will be connected later.')}>
                Forgot password?
            </button>
            {message && <p className="auth-message" role="alert">{message}</p>}
            <button type="submit" className="auth-primary-button motion-button" disabled={submitting}>
                {submitting ? 'Logging in…' : 'Log in'}
            </button>
        </form>
        <p className="auth-switch">
            New here?
            <Link to="/signup">Create an account</Link>
        </p>
    </main>);
}
const faculties = [
    'Faculty of Science',
    'Faculty of Technology',
    'Faculty of Arts',
    'Faculty of Social Sciences',
    'Faculty of Administration',
    'Faculty of Education',
    'Faculty of Law',
    'Faculty of Agriculture',
    'Faculty of Environmental Design and Management',
    'Faculty of Pharmacy',
    'Faculty of Clinical Sciences',
    'Faculty of Basic Medical Sciences',
    'Faculty of Dentistry',
];
const departments = {
    'Faculty of Science': [
        'Computer Science',
        'Applied Geophysics',
        'Mathematics',
        'Physics',
        'Chemistry',
        'Statistics',
        'Microbiology',
        'Zoology',
        'Botany',
    ],
    'Faculty of Technology': [
        'Computer Engineering',
        'Civil Engineering',
        'Mechanical Engineering',
        'Electrical and Electronics Engineering',
    ],
    'Faculty of Arts': [
        'English',
        'History',
        'Philosophy',
        'Linguistics',
    ],
    'Faculty of Social Sciences': [
        'Economics',
        'Political Science',
        'Psychology',
        'Sociology and Anthropology',
    ],
};
const courseOptions = [
    'CSC 201', 'CSC 203', 'CSC 205', 'CSC 207',
    'MTH 201', 'MTH 202', 'PHY 201', 'PHY 203',
    'GEO 201', 'GEO 203', 'GST 201', 'GST 203',
];
export function StudentOnboarding() {
    const navigate = useNavigate();
    const { updateProfile } = useAuth();
    const [step, setStep] = useState(1);
    const [faculty, setFaculty] = useState('');
    const [department, setDepartment] = useState('');
    const [level, setLevel] = useState('');
    const [selectedCourses, setSelectedCourses] = useState([]);
    const [search, setSearch] = useState('');
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const availableDepartments = departments[faculty] || [
        'Other / Not listed',
    ];
    const filteredFaculties = faculties.filter((item) => item.toLowerCase().includes(search.toLowerCase()));
    const filteredDepartments = availableDepartments.filter((item) => item.toLowerCase().includes(search.toLowerCase()));
    const filteredCourses = courseOptions.filter((item) => item.toLowerCase().includes(search.toLowerCase()));
    function toggleCourse(course) {
        setSelectedCourses((current) => current.includes(course)
            ? current.filter((item) => item !== course)
            : [...current, course]);
    }
    async function continueStep() {
        if (step === 1 && faculty) {
            setSearch('');
            setStep(2);
        }
        else if (step === 2 && department && level) {
            setSearch('');
            setStep(3);
        }
        else if (step === 3) {
            setSaving(true);
            setMessage('');
            try {
                await updateProfile({
                    faculty,
                    department,
                    level: Number.parseInt(level, 10),
                    courses: selectedCourses,
                });
                navigate('/notifications-setup');
            } catch (error) {
                setMessage(getAuthErrorMessage(error));
            } finally {
                setSaving(false);
            }
        }
    }
    return (<main className="onboarding-page motion-page">
        <header className="onboarding-top">
            <IconButton className="auth-back-button" onClick={() => {
                if (step === 1)
                    navigate('/signup');
                else
                    setStep(step - 1);
            }} label="Go back" size="lg">
                <img src="/brand/icons/chevron-left.svg" alt="" />
            </IconButton>
            <div className="onboarding-progress">
                {[1, 2, 3].map((number) => (<span key={number} className={step >= number ? 'completed' : ''} />))}
            </div>
            <small>{step} / 3</small>
        </header>
        {step === 1 && (<section className="onboarding-content">
            <div className="onboarding-heading">
                <span className="onboarding-illustration">
                    <span className="auth-drawn-icon drawn-faculty" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                    </span>
                </span>
                <h1>Which faculty are you in?</h1>
                <p>
                    We'll show news and tutorials for your faculty first.
                </p>
            </div>
            <input className="onboarding-search" placeholder="⌕  Search faculties" value={search} onChange={(event) => setSearch(event.target.value)} />
            <div className="onboarding-options motion-dropdown">
                {filteredFaculties.map((item) => (<button key={item} className={`onboarding-option ${faculty === item ? 'selected' : ''}`} onClick={() => { setFaculty(item); setDepartment(''); setSelectedCourses([]); }}>
                    {item}
                    <span>{faculty === item ? '✓' : '○'}</span>
                </button>))}
            </div>
        </section>)}
        {step === 2 && (<section className="onboarding-content">
            <div className="onboarding-heading">
                <span className="onboarding-illustration">
                    <span className="auth-drawn-icon drawn-department" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                    </span>
                </span>
                <h1>Your department and level</h1>
                <p>{faculty}</p>
            </div>
            <input className="onboarding-search" placeholder="⌕  Search departments" value={search} onChange={(event) => setSearch(event.target.value)} />
            <div className="onboarding-options motion-dropdown">
                {filteredDepartments.map((item) => (<button key={item} className={`onboarding-option ${department === item ? 'selected' : ''}`} onClick={() => setDepartment(item)}>
                    {item}
                    <span>{department === item ? '✓' : '○'}</span>
                </button>))}
            </div>
            <h3 className="onboarding-label">Level</h3>
            <div className="level-options">
                {['100L', '200L', '300L', '400L', '500L'].map((item) => (<button key={item} className={level === item ? 'selected' : ''} onClick={() => setLevel(item)}>
                    {item}
                </button>))}
            </div>
        </section>)}
        {step === 3 && (<section className="onboarding-content">
            <div className="onboarding-heading">
                <span className="onboarding-illustration">
                    <span className="auth-drawn-icon drawn-courses" aria-hidden="true">
                        <i />
                        <i />
                        <i />
                    </span>
                </span>
                <h1>Pick your courses</h1>
                <p>
                    {level} {department} · first semester
                </p>
            </div>
            <input className="onboarding-search" placeholder="⌕  Search by course code" value={search} onChange={(event) => setSearch(event.target.value)} />
            <p className="course-selection-count">
                {selectedCourses.length} selected
            </p>
            <div className="course-options">
                {filteredCourses.map((course) => (<button key={course} className={selectedCourses.includes(course) ? 'selected' : ''} onClick={() => toggleCourse(course)}>
                    {course}
                    {selectedCourses.includes(course) && ' ✓'}
                </button>))}
            </div>
            {selectedCourses.length > 0 && (<div className="selected-courses">
                {selectedCourses.map((course) => (<button key={course} onClick={() => toggleCourse(course)}>
                    {course} ×
                </button>))}
            </div>)}
            {message && <p className="auth-message" role="alert">{message}</p>}
            <button className="onboarding-skip" onClick={continueStep}>
                Skip for now
            </button>
        </section>)}
        <footer className="onboarding-footer">
            <button className="auth-primary-button motion-button" disabled={saving || (step === 1 && !faculty) ||
                (step === 2 && (!department || !level))} onClick={continueStep}>
                {saving ? 'Saving…' : step === 3 ? 'Finish' : 'Continue'}
            </button>
        </footer>
    </main>);
}
export function TutorSetup() {
    const navigate = useNavigate();
    const { user, updateProfile } = useAuth();
    const [photo, setPhoto] = useState('');
    const [name, setName] = useState(null);
    const [department, setDepartment] = useState('');
    const [courses, setCourses] = useState(['CSC 201', 'CSC 205']);
    const [courseInput, setCourseInput] = useState('');
    const [message, setMessage] = useState('');
    const [saving, setSaving] = useState(false);
    const displayName = name ?? user?.tutorProfile?.displayName ?? user?.fullName ?? '';
    const [bio, setBio] = useState('');
    function addCourse() {
        const course = courseInput.trim().toUpperCase();
        if (course && !courses.includes(course)) {
            setCourses([...courses, course]);
            setCourseInput('');
        }
    }
    function removeCourse(course) {
        setCourses(courses.filter((item) => item !== course));
    }
    async function saveTutorProfile(event) {
        event.preventDefault();
        setSaving(true);
        setMessage('');
        try {
            await updateProfile({ display_name: displayName.trim(), bio });
            navigate('/notifications-setup', { state: { role: 'tutor' } });
        } catch (error) {
            setMessage(getAuthErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }
    return (<main className="auth-page tutor-setup-page motion-page">
        <IconButton className="auth-back-button" onClick={() => navigate('/signup')} label="Go to signup" size="lg">
            <img src="/brand/icons/chevron-left.svg" alt="" />
        </IconButton>
        <p className="tutor-setup-eyebrow">TUTOR PROFILE</p>
        <h1>Tell students who's teaching</h1>
        <p className="auth-intro">Display name and bio sync to your account. Department, courses and photo are not supported by the current profile API yet.</p>
        <form className="auth-form" onSubmit={saveTutorProfile}>
            <div className="tutor-photo">
                <img src={photo || '/brand/logo/app-icon.svg'} alt="Tutor profile" />
                <div>
                    <label className="photo-picker">Change photo
                        <input type="file" accept="image/*" onChange={event => {
                            const file = event.target.files?.[0]; if (file)
                                setPhoto(URL.createObjectURL(file));
                        }} />
                    </label>
                    <small>Students see this on your tutorials.</small>
                </div>
            </div>
            <label>
                Display name

                <input value={displayName} onChange={(event) => setName(event.target.value)} placeholder="Your teaching name" required />
            </label>
            <label>
                Department and level

                <input value={department} onChange={(event) => setDepartment(event.target.value)} placeholder="e.g. Computer Science · 400L" />
            </label>
            <label>
                Courses you teach

                <div className="add-course-input">
                    <input value={courseInput} onChange={(event) => setCourseInput(event.target.value)} placeholder="e.g. CSC 201" />
                    <button type="button" onClick={addCourse}>
                        Add
                    </button>
                </div>
            </label>
            <div className="selected-courses">
                {courses.map((course) => (<button type="button" key={course} onClick={() => removeCourse(course)}>
                    {course} ×
                </button>))}
            </div>
            <label>
                Short bio

                <textarea value={bio} onChange={(event) => setBio(event.target.value)} maxLength={160} placeholder="Tell students about your teaching style..." rows={4} required />
                <small className="bio-counter">{bio.length}/160</small>
            </label>
            {message && <p className="auth-message" role="alert">{message}</p>}
            <button className="auth-primary-button" type="submit" disabled={saving}>
                {saving ? 'Saving…' : 'Save and continue'}
            </button>
        </form>
    </main>);
}
const introSlides = [
    ['find', 'Find the right tutor for every course', "Search your course code and see who's teaching, when and where."],
    ['pay', 'Pay once through Novac, nothing hidden', 'One clear price. Your seat is confirmed the moment Novac says yes.'],
    ['pass', 'Walk in with a pass the door can trust', "A live pass on your phone that a screenshot can't copy."],
    ['tutors', 'Teach your class and get paid on time', 'Collect through Novac and check students in with one scan.'],
];
function IntroArtwork({ step }) {
    const photos = ['campus-walkway', 'students-duo', 'students-bench', 'tutor-whiteboard'];
    return <div className={`intro-scene scene-${step}`} style={{ backgroundImage: `url(/brand/photos/${photos[step]}.jpg)` }}>
        {step === 0 && <div className="intro-tutor-list">{[
            ['Amaka N.', 'MTH 201 · Tue 5 PM', '₦4,000'],
            ['Femi O.', 'CSC 201 · Sun 2 PM', '₦3,000'],
            ['Dayo Bello', 'CSC 201 · Sat 4 PM · ETF 2', '₦5,000']
        ].map(([name, detail, price], i) => <div className={`intro-person person-${i}`} key={name}>
            <span className="intro-person-avatar">{name[0]}</span>
            <div>
                <b>{name}</b>
                <small>{detail}</small>
                <strong>{price}</strong>
            </div>
            <span className="intro-join">Join</span>
        </div>)}</div>}
        {step === 1 && <div className="intro-payment-stack">
            <div className="intro-receipt">
                <small>Novac
                    <span>Ref 7Q2K-0913</span>
                </small>
                <b>● Payment successful</b>
                <strong>₦5,000.00</strong>
            </div>
            <div className="intro-checkout">
                <small>CSC 201 · 4 sessions
                    <span>December</span>
                </small>
                <strong>₦5,000</strong>
                <div>Continue to Novac →</div>
            </div>
        </div>}
        {step === 2 && <div className="intro-ticket-stack">
            <div className="intro-ticket-back">
                <b>Tolu A.{'\u3000'} MTH 201</b>
                <small>17:00{'\u3000'} Room 12</small>
                <div className="intro-barcode" />
            </div>
            <div className="intro-ticket-front">
                <header>
                    <b>Tolu A.{'\u3000'} CSC 201</b>
                    <small>Sat 16:00{'\u3000'} ETF 2</small>
                </header>
                <div className="intro-code" aria-label="Decorative pass preview">{Array.from({ length: 121 }, (_, i) => <i key={i} style={{ background: ((i * 17 + i % 7 * 3) % 11) < 5 ? '#12142a' : 'white' }} />)}</div>
            </div>
        </div>}
        {step === 3 && <div className="intro-earnings-stack">
            <div className="intro-earnings">
                <small>Collected in December</small>
                <strong>₦70,000</strong>
                <div className="intro-bars">{[24, 38, 32, 48, 70, 94].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div>
            </div>
            <div className="intro-attendance">
                <span>● ● ●</span>
                <div>
                    <b>10 of 16 checked in</b>
                    <small>CSC 201 · today 16:00</small>
                </div>
            </div>
        </div>}
    </div>;
}
export function Intro() {
    const navigate = useNavigate();
    const [step, setStep] = useState(0);
    const [, title, description] = introSlides[step];
    function finishIntro() {
        markIntroCompleted();
        navigate('/welcome', { replace: true });
    }
    return <main className="intro-page">
        <div className="intro-art">
            <IntroArtwork step={step} />
            <button className="motion-button" onClick={finishIntro}>Skip</button>
        </div>
        <section className="intro-copy">
            <div className="intro-dots">{introSlides.map((slide, i) => <button key={slide[0]} aria-label={`Slide ${i + 1}`} className={step === i ? 'active' : ''} onClick={() => setStep(i)} />)}</div>
            <h1>{title}</h1>
            <p>{description}</p>
        </section>
        <button className="auth-primary-button motion-button" onClick={() => step === 3 ? finishIntro() : setStep(step + 1)}>{step === 3 ? 'Get started' : 'Continue'}</button>
    </main>;
}
export function NotificationSetup() {
    const navigate = useNavigate();
    const location = useLocation();
    const home = location.state?.role === 'tutor' ? '/tutor/dashboard' : '/';
    async function enableNotifications() {
        if ('Notification' in window) {
            try {
                await Notification.requestPermission();
            }
            catch (error) {
                console.error(error);
            }
        }
        navigate(home);
    }
    return (<main className="notification-screen motion-page">
        <header className="notification-topbar">
            <div className="notification-progress">
                {[1, 2, 3, 4].map((item) => (<span key={item} />))}
            </div>
            <button className="notification-not-now" onClick={() => navigate(home)}>
                Not now
            </button>
        </header>
        <section className="notification-visual">
            <img className="notification-photo" src="/brand/illustrations/campus.jpg" alt="Campus illustration" />
            <div className="notification-stack">{[
                ['now', 'Room changed: ETF 2', 'Dayo moved Saturday’s CSC 201 class next door. Same time.'],
                ['2m ago', 'Payment confirmed', 'You’re in for CSC 201. Your pass is ready.'],
                ['15:00', 'Starts in 1 hour', 'CSC 201 · 16:00 · ETF 2']
            ].map(([time, title, body], i) => <article className={`notification-example motion-notification example-${i}`} key={title}>
                <img src="/brand/logo/app-icon.svg" alt="" />
                <div>
                    <small>OAU CONNECT
                        <span>{time}</span>
                    </small>
                    <b>{title}</b>
                    <p>{body}</p>
                </div>
            </article>)}</div>
        </section>
        <section className="notification-message">
            <h1>Know the moment something changes</h1>
            <p>
                Room moves, payment results and class reminders.
                Nothing else, and you can change it any time.
            </p>
        </section>
        <footer className="notification-actions">
            <button className="notification-enable" onClick={enableNotifications}>
                Turn on notifications
            </button>
        </footer>
    </main>);
}
