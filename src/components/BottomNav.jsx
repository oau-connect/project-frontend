import { useAuth } from '../context/useAuth';
import { NavLink, Link } from 'react-router';
import './BottomNav.css';
const items = [['Home', 'home', '/'], ['Tutorials', 'tutorials', '/tutorials'], ['Week', 'calendar', '/week'], ['Pass', 'pass', '/pass'], ['Me', 'profile', '/profile']];
export function BrandIcon({ name }) { return <img className="oc-nav-icon" src={`/brand/icons/${name}.svg`} alt="" />; }
export default function BottomNav() {
    const { user } = useAuth()
    const name = user?.name || 'Profile'
    const level = user?.level || ''
    const department = user?.department || ''

    return <nav className="bottom-nav" aria-label="Main navigation">
        <Link className="oc-sidebar-logo" to="/">
            <img src="/brand/logo/oau-connect-lockup.svg" alt="OAU Connect" />
        </Link>
        <span className="oc-sidebar-label">Learn</span>
        {items.map(([label, icon, path]) => <NavLink key={path} to={path} end={path === '/'} className={({ isActive }) => `nav-item motion-nav-indicator ${isActive ? 'active' : ''} ${label === 'Me' ? 'oc-profile-link' : ''}`}>
            <span className="nav-icon">
                <BrandIcon name={icon} />
            </span>
            <span className="oc-mobile-label">{label}</span>
            <span className="oc-desktop-label">{label === 'Week' ? 'My week' : label === 'Me' ? name : label}</span>
            {label === 'Me' && <small className="oc-desktop-label">{[level, department].filter(Boolean).join(' ')}</small>}
        </NavLink>)}
        <div className="oc-campus-links">
            <span className="oc-sidebar-label">Campus</span>
            <Link to="/#campus-news">
                <BrandIcon name="news" />News
            </Link>
            <Link to="/#campus-news">
                <BrandIcon name="document" />Faculty of Science
            </Link>
        </div>
    </nav>;
}
