import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
export default function NavBar() {
  const { user, role, logout } = useAuth(); const navigate = useNavigate(); const location = useLocation();
  const signOut = () => { logout(); navigate('/'); };
  return <header className="navbar"><Link className="brand" to={user ? (role === 'doctor' ? '/doctor' : '/book') : '/'}><span className="brand-mark">M</span><span>MediSlot<small>CARE, CONNECTED.</small></span></Link>
    <nav>{user && <><span className="nav-user">{user.name}</span>{role === 'doctor' ? <Link className={location.pathname === '/doctor' ? 'active' : ''} to="/doctor">Dashboard</Link> : <><Link className={location.pathname === '/book' ? 'active' : ''} to="/book">Book visit</Link><Link className={location.pathname === '/my-appointments' ? 'active' : ''} to="/my-appointments">My appointments</Link></>}<button className="logout-button" onClick={signOut}>Log out</button></>}</nav>
  </header>;
}
