import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Utensils, LogOut, LayoutDashboard, Bell } from 'lucide-react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [notifications, setNotifications] = useState([]);
  const [readIds, setReadIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('readNotifIds') || '[]');
    } catch {
      return [];
    }
  });

  const syncReadIds = () => {
    try {
      setReadIds(JSON.parse(localStorage.getItem('readNotifIds') || '[]'));
    } catch {
      setReadIds([]);
    }
  };

  const fetchNotifications = async () => {
    if (!user) return;
    try {
      const { data } = await api.get('/listings/notifications');
      setNotifications(data.notifications || []);
    } catch {
      // Ignore silent background notification errors
    }
  };

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }
    fetchNotifications();
    syncReadIds();
    const timer = setInterval(fetchNotifications, 30000);
    window.addEventListener('notificationsUpdated', syncReadIds);
    return () => {
      clearInterval(timer);
      window.removeEventListener('notificationsUpdated', syncReadIds);
    };
  }, [user, location.pathname]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const dashboardPath = user?.role === 'donor' ? '/donor' : '/volunteer';
  const initial = user?.name ? user.name.trim().charAt(0).toUpperCase() : 'U';
  const roleLabel = user?.role === 'donor' ? 'Donor' : 'Volunteer';

  return (
    <nav className="navbar">
      <div className="container nav-inner">
        <Link to="/" className="brand">
          <Utensils size={22} />
          <span>MealBridge</span>
        </Link>

        <div className="nav-links">
          {user ? (
            <>
              <Link
                to="/notifications"
                className="notif-bell-btn"
                aria-label="Notifications"
                title="View Notifications"
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
              </Link>

              <Link to="/profile" className="nav-profile-link" title="View Profile & Badges">
                <span className="nav-avatar">{initial}</span>
                <span className="nav-profile-text">
                  <strong>{user.name}</strong>{' '}
                  <span className="nav-role-label">({roleLabel})</span>
                </span>
              </Link>
              <Link to={dashboardPath} className="btn btn-primary btn-sm">
                <LayoutDashboard size={16} />
                Dashboard
              </Link>
              <button onClick={handleLogout} className="btn btn-outline btn-sm">
                <LogOut size={16} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
